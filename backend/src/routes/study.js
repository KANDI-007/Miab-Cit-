import { Router } from 'express';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import crypto from 'crypto';
import { fileURLToPath } from 'url';
import { query } from '../config/db.js';
import { authMiddleware, requireRole } from '../middleware/auth.js';
import { ROLES } from '../config/constants.js';

const __dirnameStudy = path.dirname(fileURLToPath(import.meta.url));
const studyUploadDir = path.join(__dirnameStudy, '..', '..', 'uploads', 'study');
fs.mkdirSync(studyUploadDir, { recursive: true });

const RESIDENT_OR_ADMIN = [ROLES.RESIDENT, ROLES.SUPER_ADMIN, ROLES.CONCIERGE];

const STUDY_MIME = new Set([
  'application/pdf',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'image/jpeg',
  'image/png',
  'image/gif',
  'image/webp',
]);

const studyStorage = multer.diskStorage({
  destination: (_r, _f, cb) => cb(null, studyUploadDir),
  filename: (_r, file, cb) => {
    const ext = path.extname(file.originalname || '').replace(/[^a-zA-Z0-9.]/g, '').slice(0, 10).toLowerCase() || '.bin';
    cb(null, `st-${crypto.randomBytes(16).toString('hex')}${ext}`);
  },
});

const uploadStudy = multer({
  storage: studyStorage,
  limits: { fileSize: 15 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    if (STUDY_MIME.has(file.mimetype)) return cb(null, true);
    cb(new Error('Type de fichier non autorisé (PDF, Word, images)'));
  },
});

function deleteStudyStoredFile(fileUrl) {
  if (!fileUrl || typeof fileUrl !== 'string') return;
  const m = '/api/study/files/';
  const i = fileUrl.indexOf(m);
  if (i === -1) return;
  const name = path.basename(fileUrl.slice(i + m.length));
  if (!name || !/^st-[a-f0-9]+/i.test(name)) return;
  const dir = path.resolve(studyUploadDir);
  const fp = path.resolve(studyUploadDir, name);
  if (!fp.startsWith(dir)) return;
  try {
    if (fs.existsSync(fp)) fs.unlinkSync(fp);
  } catch (_) {}
}

const router = Router();

router.get('/files/:name', authMiddleware, requireRole(...RESIDENT_OR_ADMIN), (req, res) => {
  const name = path.basename(req.params.name || '');
  if (!name || !/^st-[a-f0-9]+\./i.test(name)) {
    return res.status(400).json({ error: 'Nom invalide' });
  }
  const dir = path.resolve(studyUploadDir);
  const fp = path.resolve(studyUploadDir, name);
  if (!fp.startsWith(dir)) return res.status(403).end();
  if (!fs.existsSync(fp)) return res.status(404).end();
  res.sendFile(fp);
});

// Filières
router.get('/filieres', authMiddleware, async (req, res) => {
  try {
    const rows = await query('SELECT id, code, name, description FROM filieres ORDER BY code');
    res.json(rows.map((r) => ({ id: r.id, code: r.code, name: r.name, description: r.description })));
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Erreur serveur' });
  }
});

// Cours par filière / niveau (résidents + admins)
router.get('/courses', authMiddleware, requireRole(...RESIDENT_OR_ADMIN), async (req, res) => {
  try {
    const { filiereId, level, semester } = req.query;
    let sql = 'SELECT id, filiere_id, level, semester, name, code, description, created_at FROM courses WHERE 1=1';
    const params = [];
    if (filiereId) {
      sql += ' AND filiere_id = ?';
      params.push(filiereId);
    }
    if (level) {
      sql += ' AND level = ?';
      params.push(level);
    }
    if (semester) {
      sql += ' AND semester = ?';
      params.push(semester);
    }
    sql += ' ORDER BY level, name';
    const rows = await query(sql, params);
    res.json(
      rows.map((r) => ({
        id: r.id,
        filiereId: r.filiere_id,
        level: r.level,
        semester: r.semester,
        name: r.name,
        code: r.code,
        description: r.description,
        createdAt: r.created_at,
      }))
    );
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Erreur serveur' });
  }
});

// Ressources d'un cours
router.get('/courses/:id/resources', authMiddleware, requireRole(...RESIDENT_OR_ADMIN), async (req, res) => {
  try {
    const rows = await query(
      'SELECT id, title, type, file_url, file_size, created_at FROM course_resources WHERE course_id = ? ORDER BY type, created_at',
      [req.params.id]
    );
    res.json(
      rows.map((r) => ({
        id: r.id,
        title: r.title,
        type: r.type,
        fileUrl: r.file_url,
        fileSize: r.file_size,
        createdAt: r.created_at,
      }))
    );
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Erreur serveur' });
  }
});

router.get('/recent', authMiddleware, requireRole(...RESIDENT_OR_ADMIN), async (req, res) => {
  try {
    const rows = await query(
      `SELECT c.id, c.name, c.level, c.code, f.code AS filiere_code, c.updated_at
       FROM courses c
       JOIN filieres f ON f.id = c.filiere_id
       ORDER BY c.updated_at DESC LIMIT 10`
    );
    res.json(
      rows.map((r) => ({
        id: r.id,
        name: r.name,
        level: r.level,
        code: r.code,
        filiereCode: r.filiere_code,
        lastAccessed: r.updated_at,
      }))
    );
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Erreur serveur' });
  }
});

// ——— Admin : gestion cours & ressources ———
router.get('/admin/courses', authMiddleware, requireRole(ROLES.SUPER_ADMIN, ROLES.CONCIERGE), async (req, res) => {
  try {
    const { filiereId } = req.query;
    let sql = `SELECT c.id, c.filiere_id, c.level, c.semester, c.name, c.code, c.description, c.created_at, f.code AS filiere_code
               FROM courses c JOIN filieres f ON f.id = c.filiere_id WHERE 1=1`;
    const params = [];
    if (filiereId) {
      sql += ' AND c.filiere_id = ?';
      params.push(filiereId);
    }
    sql += ' ORDER BY f.code, c.level, c.name';
    const rows = await query(sql, params);
    res.json(
      rows.map((r) => ({
        id: r.id,
        filiereId: r.filiere_id,
        filiereCode: r.filiere_code,
        level: r.level,
        semester: r.semester,
        name: r.name,
        code: r.code,
        description: r.description,
        createdAt: r.created_at,
      }))
    );
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Erreur serveur' });
  }
});

router.post('/admin/courses', authMiddleware, requireRole(ROLES.SUPER_ADMIN, ROLES.CONCIERGE), async (req, res) => {
  try {
    const { filiereId, level, semester, name, code, description } = req.body;
    if (!filiereId || !level || !name) {
      return res.status(400).json({ error: 'Filière, niveau et nom du cours requis' });
    }
    const [f] = await query('SELECT id FROM filieres WHERE id = ?', [filiereId]);
    if (!f) return res.status(400).json({ error: 'Filière invalide' });
    const [result] = await query(
      'INSERT INTO courses (filiere_id, level, semester, name, code, description) VALUES (?, ?, ?, ?, ?, ?)',
      [filiereId, String(level).trim(), semester ? String(semester).trim() : null, String(name).trim(), code ? String(code).trim() : null, description ? String(description).trim() : null]
    );
    res.status(201).json({ id: result.insertId, message: 'Cours créé' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Erreur serveur' });
  }
});

router.patch('/admin/courses/:id', authMiddleware, requireRole(ROLES.SUPER_ADMIN, ROLES.CONCIERGE), async (req, res) => {
  try {
    const { level, semester, name, code, description, filiereId } = req.body;
    const updates = [];
    const params = [];
    if (filiereId !== undefined) {
      const [f] = await query('SELECT id FROM filieres WHERE id = ?', [filiereId]);
      if (!f) return res.status(400).json({ error: 'Filière invalide' });
      updates.push('filiere_id = ?');
      params.push(filiereId);
    }
    if (level !== undefined) {
      updates.push('level = ?');
      params.push(String(level).trim());
    }
    if (semester !== undefined) {
      updates.push('semester = ?');
      params.push(semester ? String(semester).trim() : null);
    }
    if (name !== undefined) {
      updates.push('name = ?');
      params.push(String(name).trim());
    }
    if (code !== undefined) {
      updates.push('code = ?');
      params.push(code ? String(code).trim() : null);
    }
    if (description !== undefined) {
      updates.push('description = ?');
      params.push(description ? String(description).trim() : null);
    }
    if (updates.length === 0) return res.status(400).json({ error: 'Aucune modification' });
    params.push(req.params.id);
    await query(`UPDATE courses SET ${updates.join(', ')} WHERE id = ?`, params);
    res.json({ message: 'Cours mis à jour' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Erreur serveur' });
  }
});

router.delete('/admin/courses/:id', authMiddleware, requireRole(ROLES.SUPER_ADMIN, ROLES.CONCIERGE), async (req, res) => {
  try {
    const resRows = await query('SELECT file_url FROM course_resources WHERE course_id = ?', [req.params.id]);
    for (const r of resRows) {
      deleteStudyStoredFile(r.file_url);
    }
    await query('DELETE FROM courses WHERE id = ?', [req.params.id]);
    res.json({ message: 'Cours supprimé' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Erreur serveur' });
  }
});

router.post('/admin/courses/:courseId/resources', authMiddleware, requireRole(ROLES.SUPER_ADMIN, ROLES.CONCIERGE), async (req, res) => {
  try {
    const { title, type, fileUrl, fileSize } = req.body;
    if (!title || !fileUrl) {
      return res.status(400).json({ error: 'Titre et lien ou fichier requis' });
    }
    const t = ['pdf', 'td', 'exam', 'other'].includes(type) ? type : 'pdf';
    const [c] = await query('SELECT id FROM courses WHERE id = ?', [req.params.courseId]);
    if (!c) return res.status(404).json({ error: 'Cours introuvable' });
    const [result] = await query(
      'INSERT INTO course_resources (course_id, title, type, file_url, file_size) VALUES (?, ?, ?, ?, ?)',
      [req.params.courseId, String(title).trim(), t, String(fileUrl).trim(), fileSize ? parseInt(fileSize, 10) || null : null]
    );
    res.status(201).json({ id: result.insertId, message: 'Ressource ajoutée' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Erreur serveur' });
  }
});

router.post(
  '/admin/courses/:courseId/resources/upload',
  authMiddleware,
  requireRole(ROLES.SUPER_ADMIN, ROLES.CONCIERGE),
  (req, res, next) => {
    uploadStudy.single('file')(req, res, (err) => {
      if (err) {
        if (err.code === 'LIMIT_FILE_SIZE') {
          return res.status(400).json({ error: 'Fichier trop volumineux (max. 15 Mo)' });
        }
        return res.status(400).json({ error: err.message || 'Fichier invalide' });
      }
      next();
    });
  },
  async (req, res) => {
    try {
      const { title, type } = req.body;
      if (!req.file) return res.status(400).json({ error: 'Fichier requis' });
      if (!title || !String(title).trim()) return res.status(400).json({ error: 'Titre requis' });
      const t = ['pdf', 'td', 'exam', 'other'].includes(type) ? type : 'pdf';
      const [c] = await query('SELECT id FROM courses WHERE id = ?', [req.params.courseId]);
      if (!c) return res.status(404).json({ error: 'Cours introuvable' });
      const fileUrl = `/api/study/files/${req.file.filename}`;
      const [result] = await query(
        'INSERT INTO course_resources (course_id, title, type, file_url, file_size) VALUES (?, ?, ?, ?, ?)',
        [req.params.courseId, String(title).trim(), t, fileUrl, req.file.size || null]
      );
      res.status(201).json({ id: result.insertId, fileUrl, message: 'Fichier enregistré' });
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: 'Erreur serveur' });
    }
  }
);

router.delete('/admin/resources/:id', authMiddleware, requireRole(ROLES.SUPER_ADMIN, ROLES.CONCIERGE), async (req, res) => {
  try {
    const [row] = await query('SELECT file_url FROM course_resources WHERE id = ?', [req.params.id]);
    if (!row) return res.status(404).json({ error: 'Introuvable' });
    deleteStudyStoredFile(row.file_url);
    await query('DELETE FROM course_resources WHERE id = ?', [req.params.id]);
    res.json({ message: 'Ressource supprimée' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Erreur serveur' });
  }
});

router.post('/kandi/ask', authMiddleware, requireRole(ROLES.RESIDENT), async (req, res) => {
  try {
    const { question, context } = req.body;
    if (!question || !question.trim()) {
      return res.status(400).json({ error: 'Question requise' });
    }
    const apiKey = process.env.GEMINI_API_KEY || process.env.OPENAI_API_KEY;
    if (!apiKey) {
      return res.json({
        answer: "Kandi IA est en cours de configuration. Réessayez plus tard ou consultez vos supports de cours.",
        source: 'placeholder',
      });
    }
    try {
      const fetch = (await import('node-fetch')).default;
      const response = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-pro:generateContent?key=${apiKey}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [{ parts: [{ text: `Tu es Kandi IA, assistant pédagogique pour les résidents de la Cité UCAO UUT. Réponds de façon claire et pédagogique. Contexte: ${context || 'cours et études'}. Question: ${question}` }] }],
            generationConfig: { temperature: 0.7, maxOutputTokens: 1024 },
          }),
        }
      );
      const data = await response.json();
      const text = data.candidates?.[0]?.content?.parts?.[0]?.text || "Désolé, je n'ai pas pu générer une réponse.";
      return res.json({ answer: text, source: 'gemini' });
    } catch (apiErr) {
      console.error(apiErr);
      return res.json({
        answer: "Kandi IA est temporairement indisponible. Consultez vos cours ou réessayez plus tard.",
        source: 'fallback',
      });
    }
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Erreur serveur' });
  }
});

export default router;
