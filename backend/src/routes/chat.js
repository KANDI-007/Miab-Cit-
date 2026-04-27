import { Router } from 'express';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import crypto from 'crypto';
import { fileURLToPath } from 'url';
import { query } from '../config/db.js';
import { authMiddleware, requireRole } from '../middleware/auth.js';
import { ROLES } from '../config/constants.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const chatUploadDir = path.join(__dirname, '..', '..', 'uploads', 'chat');
fs.mkdirSync(chatUploadDir, { recursive: true });

const ANONYMOUS_NAMES = ['Aigle Sage', 'Lion Brave', 'Renard Malin', 'Ours Calme', 'Loup Agile', 'Cerf Prudent', 'Abeille Laborieuse', 'Dauphin Joyeux'];

function randomAnonymousName() {
  return ANONYMOUS_NAMES[Math.floor(Math.random() * ANONYMOUS_NAMES.length)];
}

const ALLOWED_MIME = new Set([
  'image/jpeg', 'image/png', 'image/gif', 'image/webp',
  'application/pdf',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.ms-excel',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  'application/vnd.ms-powerpoint',
  'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  'audio/webm',
  'audio/ogg',
  'audio/mpeg',
  'audio/wav',
  'audio/mp4',
  'audio/x-ms-wma',
  'video/webm',
]);

function chatFileFilter(_req, file, cb) {
  if (ALLOWED_MIME.has(file.mimetype)) return cb(null, true);
  cb(new Error('Type de fichier non autorisé'));
}

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, chatUploadDir),
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname || '').replace(/[^a-zA-Z0-9.]/g, '').slice(0, 12) || '';
    cb(null, `${crypto.randomBytes(16).toString('hex')}${ext}`);
  },
});

const uploadFile = multer({
  storage,
  limits: { fileSize: 12 * 1024 * 1024 },
  fileFilter: chatFileFilter,
});

function handleUploadMaybe(req, res, next) {
  const ct = req.headers['content-type'] || '';
  if (ct.includes('multipart/form-data')) {
    return uploadFile.single('file')(req, res, (err) => {
      if (err) {
        const msg = err.message || '';
        if (msg.includes('File too large')) {
          return res.status(400).json({ error: 'Fichier trop volumineux (max. 12 Mo)' });
        }
        return res.status(400).json({ error: msg.includes('non autorisé') ? msg : 'Fichier invalide' });
      }
      next();
    });
  }
  next();
}

function mapMessageRow(r, reqUserId) {
  return {
    id: r.id,
    userId: r.user_id,
    isAnonymous: !!r.is_anonymous,
    displayName: r.display_name || (r.is_anonymous ? 'Anonyme' : null),
    body: r.body ?? '',
    messageType: r.message_type || 'text',
    mediaUrl: r.media_url || null,
    mediaMime: r.media_mime || null,
    mediaFilename: r.media_filename || null,
    createdAt: r.created_at,
    isOwn: r.user_id === reqUserId,
  };
}

const router = Router();

// Téléchargement / affichage des pièces jointes (authentifié)
router.get('/files/:name', authMiddleware, (req, res) => {
  const name = path.basename(req.params.name || '');
  if (!name || !/^[a-zA-Z0-9._-]+$/.test(name)) {
    return res.status(400).json({ error: 'Nom invalide' });
  }
  const dir = path.resolve(chatUploadDir);
  const fp = path.resolve(chatUploadDir, name);
  if (!fp.startsWith(dir)) return res.status(403).end();
  if (!fs.existsSync(fp)) return res.status(404).end();
  res.sendFile(fp);
});

// Liste des salons
router.get('/rooms', authMiddleware, async (req, res) => {
  try {
    const rows = await query('SELECT id, name, slug, is_anonymous_allowed, is_active FROM chat_rooms WHERE is_active = 1');
    res.json(rows.map((r) => ({ id: r.id, name: r.name, slug: r.slug, isAnonymousAllowed: !!r.is_anonymous_allowed })));
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Erreur serveur' });
  }
});

// Messages d'un salon
router.get('/rooms/:slug/messages', authMiddleware, async (req, res) => {
  try {
    const { limit = 50, before } = req.query;
    const [room] = await query('SELECT id FROM chat_rooms WHERE slug = ? AND is_active = 1', [req.params.slug]);
    if (!room) return res.status(404).json({ error: 'Salon non trouvé' });
    let sql = `SELECT m.id, m.user_id, m.is_anonymous, m.display_name, m.body,
               m.message_type, m.media_url, m.media_mime, m.media_filename, m.created_at
               FROM chat_messages m WHERE m.room_id = ?`;
    const params = [room.id];
    if (before) {
      sql += ' AND m.id < ?';
      params.push(before);
    }
    sql += ' ORDER BY m.id DESC LIMIT ?';
    params.push(parseInt(limit, 10));
    const rows = await query(sql, params);
    res.json(rows.reverse().map((r) => mapMessageRow(r, req.user.id)));
  } catch (err) {
    console.error(err);
    if (err.code === 'ER_BAD_FIELD_ERROR') {
      return res.status(503).json({
        error: 'Migration requise : exécutez backend/database/migration_chat_messages_media.sql',
      });
    }
    res.status(500).json({ error: 'Erreur serveur' });
  }
});

// Envoyer un message (JSON texte ou multipart avec fichier / vocal)
router.post(
  '/rooms/:slug/messages',
  authMiddleware,
  requireRole(ROLES.RESIDENT),
  handleUploadMaybe,
  async (req, res) => {
    try {
      let body = typeof req.body.body === 'string' ? req.body.body : '';
      if (body == null) body = '';
      const isAnonymous = req.body.isAnonymous === true || req.body.isAnonymous === 'true';
      let messageType = String(req.body.messageType || 'text').toLowerCase();
      if (!['text', 'image', 'file', 'audio'].includes(messageType)) messageType = 'text';

      const [room] = await query(
        'SELECT id, is_anonymous_allowed FROM chat_rooms WHERE slug = ? AND is_active = 1',
        [req.params.slug]
      );
      if (!room) return res.status(404).json({ error: 'Salon non trouvé' });
      const anonymous = room.is_anonymous_allowed && isAnonymous;
      let displayName = null;
      if (anonymous) {
        let customPseudo = null;
        try {
          const [u] = await query('SELECT chat_pseudo FROM users WHERE id = ? LIMIT 1', [req.user.id]);
          customPseudo = u?.chat_pseudo != null ? String(u.chat_pseudo).trim() : '';
        } catch (e) {
          if (e.code !== 'ER_BAD_FIELD_ERROR') throw e;
        }
        displayName =
          customPseudo && customPseudo.length >= 2
            ? customPseudo.slice(0, 32)
            : randomAnonymousName();
      }

      let mediaUrl = null;
      let mediaMime = null;
      let mediaFilename = null;

      if (req.file) {
        mediaUrl = `/api/chat/files/${req.file.filename}`;
        mediaMime = req.file.mimetype;
        mediaFilename = (req.file.originalname && String(req.file.originalname).slice(0, 255)) || req.file.filename;
        if (messageType === 'text') {
          if (req.file.mimetype.startsWith('image/')) messageType = 'image';
          else if (req.file.mimetype.startsWith('audio/') || req.file.mimetype === 'video/webm') messageType = 'audio';
          else messageType = 'file';
        }
      }

      if (!req.file && messageType !== 'text') {
        return res.status(400).json({ error: 'Fichier requis pour ce type de message' });
      }
      if (!req.file && !body.trim()) {
        return res.status(400).json({ error: 'Message vide' });
      }

      const bodyTrim = body.trim();
      if (req.file && !bodyTrim) body = '';

      const [result] = await query(
        `INSERT INTO chat_messages (room_id, user_id, is_anonymous, display_name, body, message_type, media_url, media_mime, media_filename)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          room.id,
          req.user.id,
          anonymous ? 1 : 0,
          displayName,
          bodyTrim || '',
          messageType,
          mediaUrl,
          mediaMime,
          mediaFilename,
        ]
      );

      res.status(201).json({
        id: result.insertId,
        body: bodyTrim || '',
        messageType,
        mediaUrl,
        mediaMime,
        mediaFilename,
        isAnonymous: anonymous,
        displayName,
        createdAt: new Date(),
      });
    } catch (err) {
      console.error(err);
      if (err.code === 'ER_BAD_FIELD_ERROR') {
        return res.status(503).json({
          error: 'Migration requise : exécutez backend/database/migration_chat_messages_media.sql',
        });
      }
      res.status(500).json({ error: 'Erreur serveur' });
    }
  }
);

// Signalement d'un message
router.post('/messages/:id/report', authMiddleware, requireRole(ROLES.RESIDENT), async (req, res) => {
  try {
    const { reason } = req.body;
    await query('INSERT INTO message_reports (message_id, reporter_id, reason) VALUES (?, ?, ?)', [
      req.params.id,
      req.user.id,
      reason || null,
    ]);
    res.status(201).json({ message: 'Signalement enregistré' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Erreur serveur' });
  }
});

export default router;
