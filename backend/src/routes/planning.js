import { Router } from 'express';
import { query, getConnection } from '../config/db.js';
import { authMiddleware, requireRole } from '../middleware/auth.js';
import { ROLES } from '../config/constants.js';

const router = Router();

// Résident : mes créneaux
router.get('/me/slots', authMiddleware, requireRole(ROLES.RESIDENT), async (req, res) => {
  try {
    const { from, to } = req.query;
    let sql = `SELECT id, zone, location, slot_date, start_time, end_time, resident_id, created_at
               FROM maintenance_slots WHERE resident_id = ?`;
    const params = [req.user.id];
    if (from) {
      sql += ` AND slot_date >= ?`;
      params.push(from);
    }
    if (to) {
      sql += ` AND slot_date <= ?`;
      params.push(to);
    }
    sql += ` ORDER BY slot_date, start_time`;
    const rows = await query(sql, params);
    res.json(
      rows.map((r) => ({
        id: r.id,
        zone: r.zone,
        location: r.location,
        slotDate: r.slot_date,
        startTime: r.start_time,
        endTime: r.end_time,
        createdAt: r.created_at,
      }))
    );
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Erreur serveur' });
  }
});

// Résident : échanges disponibles (propositions reçues)
router.get('/me/exchanges', authMiddleware, requireRole(ROLES.RESIDENT), async (req, res) => {
  try {
    const rows = await query(
      `SELECT se.id, se.from_slot_id, se.to_slot_id, se.requester_id, se.status, se.created_at,
              u.first_name, u.last_name,
              ms.zone, ms.slot_date, ms.start_time, ms.end_time
       FROM slot_exchanges se
       JOIN users u ON u.id = se.requester_id
       JOIN maintenance_slots ms ON ms.id = se.from_slot_id
       WHERE se.target_resident_id = ? AND se.status = 'pending'
       ORDER BY se.created_at DESC`,
      [req.user.id]
    );
    res.json(
      rows.map((r) => ({
        id: r.id,
        fromSlotId: r.from_slot_id,
        requesterName: `${r.first_name} ${r.last_name}`,
        zone: r.zone,
        slotDate: r.slot_date,
        startTime: r.start_time,
        endTime: r.end_time,
        createdAt: r.created_at,
      }))
    );
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Erreur serveur' });
  }
});

// Résident : créneaux d'autres résidents éligibles pour un échange (futurs)
router.get('/me/exchange-candidates', authMiddleware, requireRole(ROLES.RESIDENT), async (req, res) => {
  try {
    const { fromSlotId } = req.query;
    if (!fromSlotId) {
      return res.status(400).json({ error: 'fromSlotId requis' });
    }
    const [mine] = await query(
      'SELECT id FROM maintenance_slots WHERE id = ? AND resident_id = ?',
      [fromSlotId, req.user.id]
    );
    if (!mine) {
      return res.status(403).json({ error: 'Ce créneau ne vous appartient pas' });
    }
    const rows = await query(
      `SELECT ms.id, ms.zone, ms.location, ms.slot_date, ms.start_time, ms.end_time,
              u.first_name, u.last_name, u.matricule
       FROM maintenance_slots ms
       JOIN users u ON u.id = ms.resident_id
       WHERE ms.resident_id IS NOT NULL
         AND ms.resident_id != ?
         AND ms.slot_date >= CURDATE()
       ORDER BY ms.slot_date, ms.start_time
       LIMIT 200`,
      [req.user.id]
    );
    res.json(
      rows.map((r) => ({
        id: r.id,
        zone: r.zone,
        location: r.location,
        slotDate: r.slot_date,
        startTime: r.start_time,
        endTime: r.end_time,
        residentName: `${r.first_name} ${r.last_name}`,
        matricule: r.matricule,
      }))
    );
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Erreur serveur' });
  }
});

// Résident : demander un échange (mon créneau ↔ créneau d'un autre résident)
router.post('/me/exchanges', authMiddleware, requireRole(ROLES.RESIDENT), async (req, res) => {
  try {
    const { fromSlotId, toSlotId } = req.body;
    if (!fromSlotId || !toSlotId) {
      return res.status(400).json({ error: 'fromSlotId et toSlotId requis' });
    }
    if (String(fromSlotId) === String(toSlotId)) {
      return res.status(400).json({ error: 'Créneaux identiques' });
    }
    const [fromSlot] = await query(
      'SELECT id, resident_id FROM maintenance_slots WHERE id = ?',
      [fromSlotId]
    );
    const [toSlot] = await query(
      'SELECT id, resident_id FROM maintenance_slots WHERE id = ?',
      [toSlotId]
    );
    if (!fromSlot || !toSlot) {
      return res.status(404).json({ error: 'Créneau introuvable' });
    }
    if (fromSlot.resident_id !== req.user.id) {
      return res.status(403).json({ error: 'Le créneau de départ ne vous appartient pas' });
    }
    if (!toSlot.resident_id || toSlot.resident_id === req.user.id) {
      return res.status(400).json({ error: 'Le créneau cible doit être occupé par un autre résident' });
    }
    const existing = await query(
      `SELECT id FROM slot_exchanges
       WHERE status = 'pending' AND from_slot_id = ? AND to_slot_id = ?`,
      [fromSlotId, toSlotId]
    );
    if (existing.length > 0) {
      return res.status(409).json({ error: 'Une demande est déjà en cours pour cet échange' });
    }
    const [result] = await query(
      `INSERT INTO slot_exchanges (from_slot_id, to_slot_id, requester_id, target_resident_id, status)
       VALUES (?, ?, ?, ?, 'pending')`,
      [fromSlotId, toSlotId, req.user.id, toSlot.resident_id]
    );
    res.status(201).json({
      id: result.insertId,
      message: 'Demande d\'échange envoyée',
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Erreur serveur' });
  }
});

// Résident : accepter un échange
router.post('/exchanges/:id/accept', authMiddleware, requireRole(ROLES.RESIDENT), async (req, res) => {
  const conn = await getConnection();
  try {
    await conn.beginTransaction();
    const [exRows] = await conn.execute(
      `SELECT id, from_slot_id, to_slot_id, requester_id, target_resident_id, status
       FROM slot_exchanges
       WHERE id = ? AND target_resident_id = ? AND status = 'pending' FOR UPDATE`,
      [req.params.id, req.user.id]
    );
    const ex = exRows[0];
    if (!ex) {
      await conn.rollback();
      return res.status(404).json({ error: 'Demande introuvable ou déjà traitée' });
    }
    if (!ex.to_slot_id) {
      await conn.rollback();
      return res.status(400).json({ error: 'Échange incomplet (créneau cible manquant)' });
    }
    const [[fromRow]] = await conn.execute(
      'SELECT resident_id FROM maintenance_slots WHERE id = ? FOR UPDATE',
      [ex.from_slot_id]
    );
    const [[toRow]] = await conn.execute(
      'SELECT resident_id FROM maintenance_slots WHERE id = ? FOR UPDATE',
      [ex.to_slot_id]
    );
    if (
      !fromRow ||
      !toRow ||
      fromRow.resident_id !== ex.requester_id ||
      toRow.resident_id !== ex.target_resident_id
    ) {
      await conn.rollback();
      return res.status(409).json({
        error: 'Les créneaux ont changé depuis la demande. Échange impossible.',
      });
    }
    await conn.execute('UPDATE maintenance_slots SET resident_id = ? WHERE id = ?', [
      ex.target_resident_id,
      ex.from_slot_id,
    ]);
    await conn.execute('UPDATE maintenance_slots SET resident_id = ? WHERE id = ?', [
      ex.requester_id,
      ex.to_slot_id,
    ]);
    await conn.execute('UPDATE slot_exchanges SET status = ? WHERE id = ?', ['accepted', ex.id]);
    await conn.commit();
    res.json({ message: 'Échange accepté' });
  } catch (err) {
    await conn.rollback();
    console.error(err);
    res.status(500).json({ error: 'Erreur serveur' });
  } finally {
    conn.release();
  }
});

// Résident : refuser un échange
router.post('/exchanges/:id/refuse', authMiddleware, requireRole(ROLES.RESIDENT), async (req, res) => {
  try {
    await query(
      'UPDATE slot_exchanges SET status = ? WHERE id = ? AND target_resident_id = ? AND status = ?',
      ['refused', req.params.id, req.user.id, 'pending']
    );
    res.json({ message: 'Échange refusé' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Erreur serveur' });
  }
});

// Admin : liste des créneaux (planning)
router.get('/slots', authMiddleware, requireRole(ROLES.SUPER_ADMIN, ROLES.CONCIERGE), async (req, res) => {
  try {
    const { date, from, to, zone } = req.query;
    let sql = `SELECT ms.*, u.first_name, u.last_name, u.matricule
               FROM maintenance_slots ms
               LEFT JOIN users u ON u.id = ms.resident_id
               WHERE 1=1`;
    const params = [];
    if (date) {
      sql += ` AND ms.slot_date = ?`;
      params.push(date);
    }
    if (from) {
      sql += ` AND ms.slot_date >= ?`;
      params.push(from);
    }
    if (to) {
      sql += ` AND ms.slot_date <= ?`;
      params.push(to);
    }
    if (zone) {
      sql += ` AND ms.zone LIKE ?`;
      params.push(`%${zone}%`);
    }
    sql += ` ORDER BY ms.slot_date, ms.start_time`;
    const rows = await query(sql, params);
    res.json(
      rows.map((r) => ({
        id: r.id,
        zone: r.zone,
        location: r.location,
        slotDate: r.slot_date,
        startTime: r.start_time,
        endTime: r.end_time,
        residentId: r.resident_id,
        residentName: r.resident_id ? `${r.first_name} ${r.last_name}` : null,
        matricule: r.matricule,
      }))
    );
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Erreur serveur' });
  }
});

// Admin : créer / modifier créneau
router.post('/slots', authMiddleware, requireRole(ROLES.SUPER_ADMIN, ROLES.CONCIERGE), async (req, res) => {
  try {
    const { zone, location, slotDate, startTime, endTime, residentId } = req.body;
    if (!zone || !slotDate || !startTime || !endTime) {
      return res.status(400).json({ error: 'Zone, date et horaires requis' });
    }
    const [result] = await query(
      'INSERT INTO maintenance_slots (zone, location, slot_date, start_time, end_time, resident_id) VALUES (?, ?, ?, ?, ?, ?)',
      [zone, location || null, slotDate, startTime, endTime, residentId || null]
    );
    res.status(201).json({ id: result.insertId, zone, slotDate, startTime, endTime });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Erreur serveur' });
  }
});

router.patch('/slots/:id', authMiddleware, requireRole(ROLES.SUPER_ADMIN, ROLES.CONCIERGE), async (req, res) => {
  try {
    const { zone, location, slotDate, startTime, endTime, residentId } = req.body;
    const updates = [];
    const params = [];
    if (zone !== undefined) {
      updates.push('zone = ?');
      params.push(zone);
    }
    if (location !== undefined) {
      updates.push('location = ?');
      params.push(location);
    }
    if (slotDate !== undefined) {
      updates.push('slot_date = ?');
      params.push(slotDate);
    }
    if (startTime !== undefined) {
      updates.push('start_time = ?');
      params.push(startTime);
    }
    if (endTime !== undefined) {
      updates.push('end_time = ?');
      params.push(endTime);
    }
    if (residentId !== undefined) {
      updates.push('resident_id = ?');
      params.push(residentId);
    }
    if (updates.length === 0) return res.status(400).json({ error: 'Aucune modification' });
    params.push(req.params.id);
    await query(`UPDATE maintenance_slots SET ${updates.join(', ')} WHERE id = ?`, params);
    res.json({ message: 'Créneau mis à jour' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Erreur serveur' });
  }
});

router.delete('/slots/:id', authMiddleware, requireRole(ROLES.SUPER_ADMIN, ROLES.CONCIERGE), async (req, res) => {
  try {
    await query('DELETE FROM maintenance_slots WHERE id = ?', [req.params.id]);
    res.json({ message: 'Créneau supprimé' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Erreur serveur' });
  }
});

export default router;
