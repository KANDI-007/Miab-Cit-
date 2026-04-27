import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { query } from '../config/db.js';
import { authMiddleware, requireRole } from '../middleware/auth.js';
import { ROLES } from '../config/constants.js';

const router = Router();

function generateMatricule() {
  const prefix = 'RES';
  const num = Math.floor(1000 + Math.random() * 9000);
  return `${prefix}${Date.now().toString(36).toUpperCase().slice(-4)}${num}`;
}

// Liste des résidents (admin)
router.get('/', authMiddleware, requireRole(ROLES.SUPER_ADMIN, ROLES.CONCIERGE), async (req, res) => {
  try {
    const { search, filiere, chambre, page = 1, limit = 50 } = req.query;
    let sql = `SELECT u.id, u.matricule, u.first_name, u.last_name, u.phone, u.presence_status, u.is_active, u.created_at,
               r.bloc, r.floor, r.number AS room_number, f.code AS filiere_code, rp.level
               FROM users u
               LEFT JOIN resident_profiles rp ON rp.user_id = u.id
               LEFT JOIN rooms r ON r.id = rp.room_id
               LEFT JOIN filieres f ON f.id = rp.filiere_id
               WHERE u.role = 'resident'`;
    const params = [];
    if (search) {
      sql += ` AND (u.first_name LIKE ? OR u.last_name LIKE ? OR u.matricule LIKE ?)`;
      const s = `%${search}%`;
      params.push(s, s, s);
    }
    if (filiere) {
      sql += ` AND f.code = ?`;
      params.push(filiere);
    }
    if (chambre) {
      sql += ` AND (r.number = ? OR CONCAT(r.bloc, '-', r.number) LIKE ?)`;
      params.push(chambre, `%${chambre}%`);
    }
    sql += ` ORDER BY u.last_name, u.first_name LIMIT ? OFFSET ?`;
    params.push(parseInt(limit, 10), (parseInt(page, 10) - 1) * parseInt(limit, 10));
    const rows = await query(sql, params);
    res.json({
      residents: rows.map((r) => ({
        id: r.id,
        matricule: r.matricule,
        firstName: r.first_name,
        lastName: r.last_name,
        phone: r.phone,
        presenceStatus: r.presence_status,
        isActive: !!r.is_active,
        room: r.room_number ? { bloc: r.bloc, floor: r.floor, number: r.room_number } : null,
        filiere: r.filiere_code || null,
        level: r.level,
        createdAt: r.created_at,
      })),
      total: rows.length,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Erreur serveur' });
  }
});

// Création de compte résident (admin)
router.post('/', authMiddleware, requireRole(ROLES.SUPER_ADMIN, ROLES.CONCIERGE), async (req, res) => {
  try {
    const { firstName, lastName, chambre, filiere, phone, roomId, level } = req.body;
    const password = req.body.password || 'Macite' + Math.random().toString(36).slice(-6);
    if (!firstName || !lastName) {
      return res.status(400).json({ error: 'Nom et prénom requis' });
    }
    const matricule = generateMatricule();
    const password_hash = await bcrypt.hash(password, 10);
    const [result] = await query(
      `INSERT INTO users (first_name, last_name, matricule, password_hash, role, phone) VALUES (?, ?, ?, ?, 'resident', ?)`,
      [firstName, lastName, matricule, password_hash, phone || null]
    );
    const userId = result.insertId;
    if (roomId || chambre) {
      const rid = roomId || null;
      await query(
        'INSERT INTO resident_profiles (user_id, room_id, filiere_id, level) VALUES (?, ?, (SELECT id FROM filieres WHERE code = ? LIMIT 1), ?)',
        [userId, rid, filiere || null, level || null]
      );
      if (rid) await query('UPDATE rooms SET resident_id = ?, status = ? WHERE id = ?', [userId, 'occupied', rid]);
    } else {
      await query('INSERT INTO resident_profiles (user_id, filiere_id, level) VALUES (?, (SELECT id FROM filieres WHERE code = ? LIMIT 1), ?)', [userId, filiere || null, level || null]);
    }
    res.status(201).json({
      id: userId,
      matricule,
      password,
      firstName,
      lastName,
      message: 'Compte résident créé. Conservez le mot de passe pour le communiquer au résident.',
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Erreur serveur' });
  }
});

// Activer / Désactiver compte
router.patch('/:id/active', authMiddleware, requireRole(ROLES.SUPER_ADMIN, ROLES.CONCIERGE), async (req, res) => {
  try {
    const isActive = req.body.isActive !== false ? 1 : 0;
    await query('UPDATE users SET is_active = ? WHERE id = ? AND role = ?', [isActive, req.params.id, 'resident']);
    res.json({ isActive: !!isActive });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Erreur serveur' });
  }
});

export default router;
