import { Router } from 'express';
import { query } from '../config/db.js';
import { authMiddleware, requireRole } from '../middleware/auth.js';
import { ROLES } from '../config/constants.js';
import { COMPLAINT_CATEGORIES } from '../config/constants.js';

const router = Router();

// Résident : soumettre une plainte
router.post('/', authMiddleware, requireRole(ROLES.RESIDENT), async (req, res) => {
  try {
    const { category, description, photoUrl } = req.body;
    if (!category || !description) {
      return res.status(400).json({ error: 'Catégorie et description requises' });
    }
    if (!COMPLAINT_CATEGORIES.includes(category)) {
      return res.status(400).json({ error: 'Catégorie invalide' });
    }
    const [result] = await query(
      'INSERT INTO complaints (resident_id, category, description, photo_url) VALUES (?, ?, ?, ?)',
      [req.user.id, category, description, photoUrl || null]
    );
    res.status(201).json({
      id: result.insertId,
      category,
      description,
      status: 'submitted',
      message: 'Plainte enregistrée.',
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Erreur serveur' });
  }
});

// Résident : mes plaintes
router.get('/me', authMiddleware, requireRole(ROLES.RESIDENT), async (req, res) => {
  try {
    const rows = await query(
      'SELECT id, category, description, photo_url, status, admin_notes, created_at, resolved_at FROM complaints WHERE resident_id = ? ORDER BY created_at DESC',
      [req.user.id]
    );
    res.json(
      rows.map((r) => ({
        id: r.id,
        category: r.category,
        description: r.description,
        photoUrl: r.photo_url,
        status: r.status,
        adminNotes: r.admin_notes,
        createdAt: r.created_at,
        resolvedAt: r.resolved_at,
      }))
    );
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Erreur serveur' });
  }
});

// Admin : liste des plaintes
router.get('/', authMiddleware, requireRole(ROLES.SUPER_ADMIN, ROLES.CONCIERGE), async (req, res) => {
  try {
    const { status, category } = req.query;
    let sql = `SELECT c.*, u.first_name, u.last_name, u.matricule,
               CONCAT(r.bloc, ' - ', r.number) AS room_label
               FROM complaints c
               JOIN users u ON u.id = c.resident_id
               LEFT JOIN resident_profiles rp ON rp.user_id = u.id
               LEFT JOIN rooms r ON r.id = rp.room_id
               WHERE 1=1`;
    const params = [];
    if (status) {
      sql += ` AND c.status = ?`;
      params.push(status);
    }
    if (category) {
      sql += ` AND c.category = ?`;
      params.push(category);
    }
    sql += ` ORDER BY c.created_at DESC`;
    const rows = await query(sql, params);
    res.json(
      rows.map((r) => ({
        id: r.id,
        residentId: r.resident_id,
        residentName: `${r.first_name} ${r.last_name}`,
        matricule: r.matricule,
        roomLabel: r.room_label,
        category: r.category,
        description: r.description,
        photoUrl: r.photo_url,
        status: r.status,
        adminNotes: r.admin_notes,
        createdAt: r.created_at,
        resolvedAt: r.resolved_at,
      }))
    );
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Erreur serveur' });
  }
});

// Admin : mettre à jour une plainte (statut, notes)
router.patch('/:id', authMiddleware, requireRole(ROLES.SUPER_ADMIN, ROLES.CONCIERGE), async (req, res) => {
  try {
    const { status, adminNotes } = req.body;
    const updates = [];
    const params = [];
    if (status) {
      updates.push('status = ?');
      params.push(status);
      if (status === 'resolved') {
        updates.push('resolved_at = NOW()');
      }
    }
    if (adminNotes !== undefined) {
      updates.push('admin_notes = ?');
      params.push(adminNotes);
    }
    if (updates.length === 0) return res.status(400).json({ error: 'Aucune modification' });
    params.push(req.params.id);
    await query(`UPDATE complaints SET ${updates.join(', ')} WHERE id = ?`, params);
    res.json({ status: status || undefined, adminNotes: adminNotes !== undefined ? adminNotes : undefined });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Erreur serveur' });
  }
});

export default router;
