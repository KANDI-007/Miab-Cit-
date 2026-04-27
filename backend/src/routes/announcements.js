import { Router } from 'express';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import crypto from 'crypto';
import { fileURLToPath } from 'url';
import { query } from '../config/db.js';
import { authMiddleware, requireRole } from '../middleware/auth.js';
import { ROLES } from '../config/constants.js';

const __dirnameAnn = path.dirname(fileURLToPath(import.meta.url));
const annUploadDir = path.join(__dirnameAnn, '..', '..', 'uploads', 'announcements');
fs.mkdirSync(annUploadDir, { recursive: true });

const ANN_MIME = new Set(['image/jpeg', 'image/png', 'image/gif', 'image/webp']);
const annStorage = multer.diskStorage({
  destination: (_r, _f, cb) => cb(null, annUploadDir),
  filename: (_r, file, cb) => {
    const ext = path.extname(file.originalname || '').replace(/[^a-zA-Z0-9.]/g, '').slice(0, 8).toLowerCase();
    const safe = ['.jpg', '.jpeg', '.png', '.gif', '.webp'].includes(ext) ? ext : '.jpg';
    cb(null, `ann-${crypto.randomBytes(14).toString('hex')}${safe}`);
  },
});

const uploadAnn = multer({
  storage: annStorage,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    if (ANN_MIME.has(file.mimetype)) return cb(null, true);
    cb(new Error('Image requise (JPG, PNG, GIF, WebP)'));
  },
});

function handleAnnUpload(req, res, next) {
  uploadAnn.single('image')(req, res, (err) => {
    if (err) {
      if (err.code === 'LIMIT_FILE_SIZE') {
        return res.status(400).json({ error: 'Image trop volumineuse (max. 5 Mo)' });
      }
      return res.status(400).json({ error: err.message || 'Fichier invalide' });
    }
    next();
  });
}

const router = Router();

// Image annonce (authentifié : résidents + admins)
router.get('/files/:name', authMiddleware, (req, res) => {
  const name = path.basename(req.params.name || '');
  if (!name || !/^ann-[a-f0-9]+\.(jpe?g|png|gif|webp)$/i.test(name)) {
    return res.status(400).json({ error: 'Nom invalide' });
  }
  const dir = path.resolve(annUploadDir);
  const fp = path.resolve(annUploadDir, name);
  if (!fp.startsWith(dir)) return res.status(403).end();
  if (!fs.existsSync(fp)) return res.status(404).end();
  res.sendFile(fp);
});

// Fil d'actualité (résident + admin en lecture)
router.get('/', authMiddleware, async (req, res) => {
  try {
    const { type, limit = 20, offset = 0 } = req.query;
    let sql = `SELECT a.id, a.title, a.content, a.type, a.image_url, a.event_date, a.is_pinned, a.created_at,
               u.first_name AS author_first_name, u.last_name AS author_last_name
               FROM announcements a
               JOIN users u ON u.id = a.author_id
               WHERE 1=1`;
    const params = [];
    if (type) {
      sql += ` AND a.type = ?`;
      params.push(type);
    }
    sql += ` ORDER BY a.is_pinned DESC, a.created_at DESC LIMIT ? OFFSET ?`;
    params.push(parseInt(limit, 10), parseInt(offset, 10));
    const rows = await query(sql, params);
    res.json(
      rows.map((r) => ({
        id: r.id,
        title: r.title,
        content: r.content,
        type: r.type,
        imageUrl: r.image_url,
        eventDate: r.event_date,
        isPinned: !!r.is_pinned,
        createdAt: r.created_at,
        authorName: `${r.author_first_name} ${r.author_last_name}`,
      }))
    );
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Erreur serveur' });
  }
});

function parseBodyFields(req) {
  const b = req.body || {};
  return {
    title: typeof b.title === 'string' ? b.title.trim() : '',
    content: typeof b.content === 'string' ? b.content.trim() : '',
    type: typeof b.type === 'string' && b.type ? b.type : 'announcement',
    eventDate: b.eventDate && String(b.eventDate).trim() ? String(b.eventDate).trim() : null,
    isPinned: b.isPinned === true || b.isPinned === 'true' || b.isPinned === '1',
  };
}

// Admin : créer (JSON ou multipart + image)
router.post(
  '/',
  authMiddleware,
  requireRole(ROLES.SUPER_ADMIN, ROLES.CONCIERGE),
  (req, res, next) => {
    const ct = req.headers['content-type'] || '';
    if (ct.includes('multipart/form-data')) return handleAnnUpload(req, res, next);
    next();
  },
  async (req, res) => {
    try {
      const { title, content, type, eventDate, isPinned } = parseBodyFields(req);
      if (!title || !content) return res.status(400).json({ error: 'Titre et contenu requis' });
      let imageUrl = null;
      if (req.file) {
        imageUrl = `/api/announcements/files/${req.file.filename}`;
      } else if (req.body?.imageUrl && String(req.body.imageUrl).trim()) {
        imageUrl = String(req.body.imageUrl).trim().slice(0, 500);
      }
      const [result] = await query(
        'INSERT INTO announcements (author_id, title, content, type, image_url, event_date, is_pinned) VALUES (?, ?, ?, ?, ?, ?, ?)',
        [req.user.id, title, content, type || 'announcement', imageUrl, eventDate || null, isPinned ? 1 : 0]
      );
      res.status(201).json({
        id: result.insertId,
        title,
        content,
        type: type || 'announcement',
        imageUrl,
        message: 'Publication enregistrée.',
      });
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: 'Erreur serveur' });
    }
  }
);

// Admin : modifier / supprimer
router.patch(
  '/:id',
  authMiddleware,
  requireRole(ROLES.SUPER_ADMIN, ROLES.CONCIERGE),
  (req, res, next) => {
    const ct = req.headers['content-type'] || '';
    if (ct.includes('multipart/form-data')) return handleAnnUpload(req, res, next);
    next();
  },
  async (req, res) => {
    try {
      const b = req.body || {};
      const updates = [];
      const params = [];
      if (b.title !== undefined) {
        const t = String(b.title).trim();
        if (!t) return res.status(400).json({ error: 'Titre vide' });
        updates.push('title = ?');
        params.push(t);
      }
      if (b.content !== undefined) {
        const c = String(b.content).trim();
        if (!c) return res.status(400).json({ error: 'Contenu vide' });
        updates.push('content = ?');
        params.push(c);
      }
      if (b.type !== undefined) {
        if (!['announcement', 'event', 'classified'].includes(b.type)) {
          return res.status(400).json({ error: 'Type invalide' });
        }
        updates.push('type = ?');
        params.push(b.type);
      }
      if (b.eventDate !== undefined) {
        if (b.eventDate === null || b.eventDate === '') {
          updates.push('event_date = NULL');
        } else {
          updates.push('event_date = ?');
          params.push(String(b.eventDate).trim());
        }
      }
      if (b.isPinned !== undefined) {
        const pin = b.isPinned === true || b.isPinned === 'true' || b.isPinned === '1';
        updates.push('is_pinned = ?');
        params.push(pin ? 1 : 0);
      }
      if (req.file) {
        const newUrl = `/api/announcements/files/${req.file.filename}`;
        const [oldRow] = await query('SELECT image_url FROM announcements WHERE id = ?', [req.params.id]);
        updates.push('image_url = ?');
        params.push(newUrl);
        if (oldRow?.image_url && oldRow.image_url.includes('/api/announcements/files/')) {
          const oldName = path.basename(oldRow.image_url.split('/api/announcements/files/').pop() || '');
          const fp = path.join(annUploadDir, oldName);
          try {
            if (fs.existsSync(fp)) fs.unlinkSync(fp);
          } catch (_) {}
        }
      } else if (b.imageUrl !== undefined) {
        if (b.imageUrl === null || b.imageUrl === '') {
          const [oldRow] = await query('SELECT image_url FROM announcements WHERE id = ?', [req.params.id]);
          updates.push('image_url = NULL');
          if (oldRow?.image_url && oldRow.image_url.includes('/api/announcements/files/')) {
            const oldName = path.basename(oldRow.image_url.split('/api/announcements/files/').pop() || '');
            const fp = path.join(annUploadDir, oldName);
            try {
              if (fs.existsSync(fp)) fs.unlinkSync(fp);
            } catch (_) {}
          }
        } else {
          updates.push('image_url = ?');
          params.push(String(b.imageUrl).trim().slice(0, 500));
        }
      }
      if (updates.length === 0) return res.status(400).json({ error: 'Aucune modification' });
      params.push(req.params.id);
      await query(`UPDATE announcements SET ${updates.join(', ')} WHERE id = ?`, params);
      res.json({ message: 'Mis à jour' });
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: 'Erreur serveur' });
    }
  }
);

router.delete('/:id', authMiddleware, requireRole(ROLES.SUPER_ADMIN, ROLES.CONCIERGE), async (req, res) => {
  try {
    const [row] = await query('SELECT image_url FROM announcements WHERE id = ?', [req.params.id]);
    await query('DELETE FROM announcements WHERE id = ?', [req.params.id]);
    if (row?.image_url && row.image_url.includes('/api/announcements/files/')) {
      const oldName = path.basename(row.image_url.split('/api/announcements/files/').pop() || '');
      const fp = path.join(annUploadDir, oldName);
      try {
        if (fs.existsSync(fp)) fs.unlinkSync(fp);
      } catch (_) {}
    }
    res.json({ message: 'Supprimé' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Erreur serveur' });
  }
});

export default router;
