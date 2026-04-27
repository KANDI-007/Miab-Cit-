import { Router } from 'express';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import crypto from 'crypto';
import { fileURLToPath } from 'url';
import { query } from '../config/db.js';
import { authMiddleware, requireRole } from '../middleware/auth.js';
import { ROLES } from '../config/constants.js';

const __dirnameRent = path.dirname(fileURLToPath(import.meta.url));
const rentUploadDir = path.join(__dirnameRent, '..', '..', 'uploads', 'rent');
fs.mkdirSync(rentUploadDir, { recursive: true });

const DEFAULT_RENT_CFA = 15000;
const PROOF_MIME = new Set(['image/jpeg', 'image/png', 'image/gif', 'image/webp', 'application/pdf']);

const uploadProof = multer({
  storage: multer.diskStorage({
    destination: (_r, _f, cb) => cb(null, rentUploadDir),
    filename: (_r, file, cb) => {
      const ext = path.extname(file.originalname || '').replace(/[^a-zA-Z0-9.]/g, '').slice(0, 8).toLowerCase();
      const safe = ext && ['.jpg', '.jpeg', '.png', '.gif', '.webp', '.pdf'].includes(ext) ? ext : '.jpg';
      cb(null, `rp-${crypto.randomBytes(16).toString('hex')}${safe}`);
    },
  }),
  limits: { fileSize: 8 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    if (PROOF_MIME.has(file.mimetype)) return cb(null, true);
    cb(new Error('Fichier : JPG, PNG, GIF, WebP ou PDF'));
  },
});

function mapProofRow(r) {
  return {
    id: r.id,
    periodMonth: r.period_month,
    periodYear: r.period_year,
    amountCfa: r.amount_cfa,
    status: r.status,
    dueDate: r.due_date,
    paidAt: r.paid_at,
    proofUrl: r.proof_url,
    paymentMethod: r.payment_method || null,
    verifiedAt: r.verified_at || null,
  };
}

/** Crée les lignes manquantes pour les 12 derniers mois (15 000 FCFA / mois). */
async function ensureRentMonths(residentId) {
  const now = new Date();
  for (let i = 0; i < 12; i++) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const pm = d.getMonth() + 1;
    const py = d.getFullYear();
    const [exists] = await query(
      'SELECT id FROM rent_payments WHERE resident_id = ? AND period_month = ? AND period_year = ?',
      [residentId, pm, py]
    );
    if (!exists) {
      const lastDay = new Date(py, pm, 0).getDate();
      const due = `${py}-${String(pm).padStart(2, '0')}-${String(lastDay).padStart(2, '0')}`;
      try {
        await query(
          `INSERT INTO rent_payments (resident_id, period_month, period_year, amount_cfa, status, due_date)
           VALUES (?, ?, ?, ?, 'unpaid', ?)`,
          [residentId, pm, py, DEFAULT_RENT_CFA, due]
        );
      } catch (e) {
        if (e.code !== 'ER_DUP_ENTRY') throw e;
      }
    }
  }
}

const router = Router();

// Reçu / scan (résident propriétaire ou admin)
router.get('/files/:name', authMiddleware, async (req, res) => {
  try {
    const name = path.basename(req.params.name || '');
    if (!name || !/^rp-[a-f0-9]+\./i.test(name)) {
      return res.status(400).json({ error: 'Nom invalide' });
    }
    const dir = path.resolve(rentUploadDir);
    const fp = path.resolve(rentUploadDir, name);
    if (!fp.startsWith(dir)) return res.status(403).end();
    const rows = await query(
      `SELECT id, resident_id, proof_url FROM rent_payments WHERE proof_url LIKE ?`,
      [`%/rent/files/${name}`]
    );
    const row = rows[0];
    if (!row) return res.status(404).end();
    const isAdmin = req.user.role === ROLES.SUPER_ADMIN || req.user.role === ROLES.CONCIERGE;
    if (!isAdmin && row.resident_id !== req.user.id) {
      return res.status(403).json({ error: 'Accès refusé' });
    }
    if (!fs.existsSync(fp)) return res.status(404).end();
    res.sendFile(fp);
  } catch (err) {
    console.error(err);
    res.status(500).end();
  }
});

// Résident : mon loyer / historique (12 mois, 15 000 FCFA / mois)
router.get('/me', authMiddleware, requireRole(ROLES.RESIDENT), async (req, res) => {
  try {
    try {
      await ensureRentMonths(req.user.id);
    } catch (e) {
      if (e.code === 'ER_BAD_FIELD_ERROR') {
        return res.status(503).json({
          error: 'Migration requise : exécutez `migration_rent_enhanced.sql` sur la base.',
        });
      }
      throw e;
    }
    const rows = await query(
      `SELECT id, period_month, period_year, amount_cfa, status, due_date, paid_at, proof_url, payment_method, verified_at
       FROM rent_payments WHERE resident_id = ? ORDER BY period_year DESC, period_month DESC LIMIT 24`,
      [req.user.id]
    );
    const payments = rows.map((r) => ({
      ...mapProofRow(r),
      period: `${r.period_year}-${String(r.period_month).padStart(2, '0')}`,
    }));
    const currentMonth = new Date().getMonth() + 1;
    const currentYear = new Date().getFullYear();
    const currentPeriod = payments.find((p) => p.periodYear === currentYear && p.periodMonth === currentMonth) || null;
    const nextUnpaid = payments.find((p) => p.status === 'unpaid' || p.status === 'partial') || null;
    res.json({
      payments,
      defaultAmountCfa: DEFAULT_RENT_CFA,
      currentPeriod,
      nextDueDate: nextUnpaid?.dueDate || null,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Erreur serveur' });
  }
});

// Résident : paiement en ligne (simulation en prod — à brancher sur passerelle)
router.post('/me/pay', authMiddleware, requireRole(ROLES.RESIDENT), async (req, res) => {
  try {
    const { periodMonth, periodYear, paymentMethod } = req.body;
    const pm = parseInt(periodMonth, 10);
    const py = parseInt(periodYear, 10);
    if (!pm || pm < 1 || pm > 12 || !py) {
      return res.status(400).json({ error: 'Période invalide' });
    }
    const method = (paymentMethod && String(paymentMethod).slice(0, 40)) || 'other';
    const allowed = ['mixx', 'moov', 'tmoney', 'flooz', 'card', 'orange', 'mtn', 'other'];
    const safeMethod = allowed.includes(method) ? method : 'other';

    await ensureRentMonths(req.user.id);
    const [row] = await query(
      'SELECT id, status FROM rent_payments WHERE resident_id = ? AND period_month = ? AND period_year = ?',
      [req.user.id, pm, py]
    );
    if (!row) return res.status(404).json({ error: 'Période introuvable' });
    if (row.status === 'paid') {
      return res.status(400).json({ error: 'Ce mois est déjà marqué comme payé' });
    }
    if (row.status === 'pending_verification') {
      return res.status(400).json({ error: 'Un reçu est en cours de vérification pour ce mois' });
    }

    // Simulation : en production, appeler ici la passerelle et confirmer via webhook.
    const paidAt = new Date();
    await query(
      `UPDATE rent_payments SET status = 'paid', paid_at = ?, payment_method = ?, proof_url = NULL, verified_at = NULL
       WHERE id = ?`,
      [paidAt, safeMethod, row.id]
    );
    res.json({
      message: 'Paiement enregistré (simulation). En production, la confirmation viendra de l’opérateur ou de la banque.',
      status: 'paid',
      paidAt,
      paymentMethod: safeMethod,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Erreur serveur' });
  }
});

// Résident : envoyer un reçu pour validation admin
router.post('/me/proof', authMiddleware, requireRole(ROLES.RESIDENT), (req, res, next) => {
  uploadProof.single('proof')(req, res, (err) => {
    if (err) {
      if (err.code === 'LIMIT_FILE_SIZE') {
        return res.status(400).json({ error: 'Fichier trop volumineux (max. 8 Mo)' });
      }
      return res.status(400).json({ error: err.message || 'Fichier invalide' });
    }
    next();
  });
}, async (req, res) => {
  try {
    const { periodMonth, periodYear } = req.body;
    const pm = parseInt(periodMonth, 10);
    const py = parseInt(periodYear, 10);
    if (!pm || pm < 1 || pm > 12 || !py) {
      return res.status(400).json({ error: 'Période invalide' });
    }
    if (!req.file) return res.status(400).json({ error: 'Scan ou photo du reçu requis' });

    await ensureRentMonths(req.user.id);
    const [row] = await query(
      'SELECT id, status, proof_url FROM rent_payments WHERE resident_id = ? AND period_month = ? AND period_year = ?',
      [req.user.id, pm, py]
    );
    if (!row) return res.status(404).json({ error: 'Période introuvable' });
    if (row.status === 'paid') {
      return res.status(400).json({ error: 'Ce mois est déjà validé comme payé' });
    }

    const newUrl = `/api/rent/files/${req.file.filename}`;
    if (row.proof_url && row.proof_url.includes('/api/rent/files/')) {
      const oldName = path.basename(row.proof_url.split('/api/rent/files/').pop() || '');
      const fp = path.join(rentUploadDir, oldName);
      try {
        if (fs.existsSync(fp)) fs.unlinkSync(fp);
      } catch (_) {}
    }

    await query(
      `UPDATE rent_payments SET proof_url = ?, status = 'pending_verification', paid_at = NULL, payment_method = NULL, verified_at = NULL
       WHERE id = ?`,
      [newUrl, row.id]
    );
    res.json({
      message: 'Reçu envoyé. Un administrateur validera votre paiement sous peu.',
      status: 'pending_verification',
      proofUrl: newUrl,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Erreur serveur' });
  }
});

// Admin : liste des loyers (tous résidents)
router.get('/', authMiddleware, requireRole(ROLES.SUPER_ADMIN, ROLES.CONCIERGE), async (req, res) => {
  try {
    const { status, period_year, period_month } = req.query;
    let sql = `SELECT rp.*, u.first_name, u.last_name, u.matricule,
               CONCAT(ro.bloc, ' - ', ro.number) AS room_label
               FROM rent_payments rp
               JOIN users u ON u.id = rp.resident_id
               LEFT JOIN resident_profiles rpf ON rpf.user_id = u.id
               LEFT JOIN rooms ro ON ro.id = rpf.room_id
               WHERE 1=1`;
    const params = [];
    if (status) {
      sql += ` AND rp.status = ?`;
      params.push(status);
    }
    if (period_year) {
      sql += ` AND rp.period_year = ?`;
      params.push(period_year);
    }
    if (period_month) {
      sql += ` AND rp.period_month = ?`;
      params.push(period_month);
    }
    sql += ` ORDER BY rp.period_year DESC, rp.period_month DESC, u.last_name`;
    const rows = await query(sql, params);
    res.json({
      payments: rows.map((r) => ({
        id: r.id,
        residentId: r.resident_id,
        residentName: `${r.first_name} ${r.last_name}`,
        matricule: r.matricule,
        roomLabel: r.room_label,
        periodMonth: r.period_month,
        periodYear: r.period_year,
        amountCfa: r.amount_cfa,
        status: r.status,
        dueDate: r.due_date,
        paidAt: r.paid_at,
        proofUrl: r.proof_url,
        paymentMethod: r.payment_method,
        verifiedAt: r.verified_at,
      })),
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Erreur serveur' });
  }
});

// Admin : mise à jour statut loyer
router.patch('/:id', authMiddleware, requireRole(ROLES.SUPER_ADMIN, ROLES.CONCIERGE), async (req, res) => {
  try {
    const { status, paidAt, rejectProof } = req.body;
    const allowed = ['paid', 'unpaid', 'partial', 'pending_verification'];
    if (status && !allowed.includes(status)) {
      return res.status(400).json({ error: 'Statut invalide' });
    }
    const [row] = await query('SELECT id, proof_url FROM rent_payments WHERE id = ?', [req.params.id]);
    if (!row) return res.status(404).json({ error: 'Introuvable' });

    if (rejectProof === true) {
      if (row.proof_url && row.proof_url.includes('/api/rent/files/')) {
        const oldName = path.basename(row.proof_url.split('/api/rent/files/').pop() || '');
        const fp = path.join(rentUploadDir, oldName);
        try {
          if (fs.existsSync(fp)) fs.unlinkSync(fp);
        } catch (_) {}
      }
      await query(
        `UPDATE rent_payments SET status = 'unpaid', proof_url = NULL, paid_at = NULL, verified_at = NULL WHERE id = ?`,
        [req.params.id]
      );
      return res.json({ message: 'Reçu refusé — le résident peut renvoyer un justificatif', status: 'unpaid' });
    }

    if (status === 'paid') {
      const verifiedAt = new Date();
      await query(
        `UPDATE rent_payments SET status = 'paid', paid_at = ?, verified_at = ? WHERE id = ?`,
        [paidAt ? new Date(paidAt) : new Date(), verifiedAt, req.params.id]
      );
      return res.json({ status: 'paid', paidAt: paidAt || new Date(), verifiedAt });
    }

    if (status) {
      await query('UPDATE rent_payments SET status = ?, paid_at = ? WHERE id = ?', [
        status,
        status === 'paid' ? (paidAt ? new Date(paidAt) : new Date()) : null,
        req.params.id,
      ]);
    }
    res.json({ message: 'Mis à jour' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Erreur serveur' });
  }
});

export default router;
