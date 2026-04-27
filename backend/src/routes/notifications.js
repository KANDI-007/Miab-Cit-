import { Router } from 'express';
import { query } from '../config/db.js';
import { authMiddleware } from '../middleware/auth.js';

const router = Router();

router.get('/', authMiddleware, async (req, res) => {
  try {
    const { limit = 30, unreadOnly } = req.query;
    let sql = 'SELECT id, title, body, type, link, is_read, created_at FROM notifications WHERE user_id = ?';
    const params = [req.user.id];
    if (unreadOnly === 'true') {
      sql += ' AND is_read = 0';
    }
    sql += ' ORDER BY created_at DESC LIMIT ?';
    params.push(parseInt(limit, 10));
    const rows = await query(sql, params);
    res.json(
      rows.map((r) => ({
        id: r.id,
        title: r.title,
        body: r.body,
        type: r.type,
        link: r.link,
        isRead: !!r.is_read,
        createdAt: r.created_at,
      }))
    );
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Erreur serveur' });
  }
});

router.patch('/:id/read', authMiddleware, async (req, res) => {
  try {
    await query('UPDATE notifications SET is_read = 1 WHERE id = ? AND user_id = ?', [req.params.id, req.user.id]);
    res.json({ isRead: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Erreur serveur' });
  }
});

router.patch('/read-all', authMiddleware, async (req, res) => {
  try {
    await query('UPDATE notifications SET is_read = 1 WHERE user_id = ?', [req.user.id]);
    res.json({ message: 'Toutes les notifications sont marquées comme lues' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Erreur serveur' });
  }
});

export default router;
