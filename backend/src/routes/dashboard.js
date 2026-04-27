import { Router } from 'express';
import { query } from '../config/db.js';
import { authMiddleware, requireRole } from '../middleware/auth.js';
import { ROLES } from '../config/constants.js';

const router = Router();

// Statistiques admin (dashboard)
router.get('/stats', authMiddleware, requireRole(ROLES.SUPER_ADMIN, ROLES.CONCIERGE), async (req, res) => {
  try {
    const [totalResidents] = await query("SELECT COUNT(*) AS count FROM users WHERE role = 'resident' AND is_active = 1");
    const presenceRows = await query(
      "SELECT presence_status, COUNT(*) AS count FROM users WHERE role = 'resident' AND is_active = 1 GROUP BY presence_status"
    );
    const present = presenceRows.find((p) => p.presence_status === 'present')?.count || 0;
    const absent = presenceRows.find((p) => p.presence_status === 'absent')?.count || 0;
    const [newComplaints] = await query("SELECT COUNT(*) AS count FROM complaints WHERE status = 'submitted'");
    const [unpaidRent] = await query(
      "SELECT COUNT(*) AS count FROM rent_payments WHERE status IN ('unpaid', 'partial') AND (period_year > YEAR(CURDATE()) OR (period_year = YEAR(CURDATE()) AND period_month >= MONTH(CURDATE())))"
    );
    const complaintsTrend = await query(
      `SELECT DATE_FORMAT(created_at, '%Y-%m') AS ym, COUNT(*) AS cnt
       FROM complaints
       WHERE created_at >= DATE_SUB(CURDATE(), INTERVAL 6 MONTH)
       GROUP BY ym ORDER BY ym`
    );
    const rentPaidTrend = await query(
      `SELECT DATE_FORMAT(paid_at, '%Y-%m') AS ym, COUNT(*) AS cnt
       FROM rent_payments
       WHERE paid_at IS NOT NULL AND paid_at >= DATE_SUB(CURDATE(), INTERVAL 6 MONTH)
       GROUP BY ym ORDER BY ym`
    );

    res.json({
      totalResidents: totalResidents?.count || 0,
      presence: { present, absent },
      newComplaints: newComplaints?.count || 0,
      unpaidRent: unpaidRent?.count || 0,
      trends: {
        complaintsByMonth: complaintsTrend.map((r) => ({ month: r.ym, count: r.cnt })),
        rentPaidByMonth: rentPaidTrend.map((r) => ({ month: r.ym, count: r.cnt })),
      },
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Erreur serveur' });
  }
});

// Dernières activités (alertes)
router.get('/activities', authMiddleware, requireRole(ROLES.SUPER_ADMIN, ROLES.CONCIERGE), async (req, res) => {
  try {
    const complaints = await query(
      `SELECT c.id, c.category, c.description, c.status, c.created_at, u.first_name, u.last_name, u.matricule
       FROM complaints c JOIN users u ON u.id = c.resident_id
       WHERE c.status IN ('submitted', 'in_progress') ORDER BY c.created_at DESC LIMIT 5`
    );
    const payments = await query(
      `SELECT rp.id, rp.status, rp.period_month, rp.period_year, rp.paid_at, u.first_name, u.last_name
       FROM rent_payments rp JOIN users u ON u.id = rp.resident_id
       WHERE rp.paid_at IS NOT NULL ORDER BY rp.paid_at DESC LIMIT 5`
    );
    const activities = [
      ...complaints.map((c) => ({
        type: 'complaint',
        id: c.id,
        title: `Nouvelle Plainte: ${c.first_name} ${c.last_name}`,
        subtitle: `Chambre ${c.matricule}: ${c.description?.slice(0, 50)}...`,
        status: c.status,
        createdAt: c.created_at,
      })),
      ...payments.map((p) => ({
        type: 'payment',
        id: p.id,
        title: 'Paiement Reçu',
        subtitle: `${p.first_name} ${p.last_name} a réglé son loyer.`,
        period: `${p.period_year}-${p.period_month}`,
        createdAt: p.paid_at,
      })),
    ].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)).slice(0, 10);
    res.json({ activities });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Erreur serveur' });
  }
});

export default router;
