import { Router } from 'express';
import { query } from '../config/db.js';
import { authMiddleware, requireRole } from '../middleware/auth.js';
import { ROLES } from '../config/constants.js';

const router = Router();

async function grantBadgeIfNew(userId, code, outCodes) {
  const badges = await query('SELECT id FROM badges WHERE code = ? LIMIT 1', [code]);
  const badge = badges[0];
  if (!badge) return;
  const dup = await query('SELECT 1 FROM user_badges WHERE user_id = ? AND badge_id = ? LIMIT 1', [
    userId,
    badge.id,
  ]);
  if (dup.length > 0) return;
  await query('INSERT INTO user_badges (user_id, badge_id) VALUES (?, ?)', [userId, badge.id]);
  outCodes.push(code);
}

/** Attribue des badges selon l’activité (idempotent). */
async function awardBadgesAfterScore(userId, gameType) {
  const newBadges = [];
  const gt = String(gameType || '').toLowerCase();

  if (gt.includes('quiz')) {
    const rows = await query(
      `SELECT COALESCE(SUM(score), 0) AS total FROM game_scores
       WHERE user_id = ? AND LOWER(game_type) LIKE '%quiz%'`,
      [userId]
    );
    const quizTotal = parseInt(rows[0]?.total, 10) || 0;
    if (quizTotal >= 400) {
      await grantBadgeIfNew(userId, 'champion_quiz', newBadges);
    }
  }

  const totRows = await query(
    'SELECT COALESCE(SUM(score), 0) AS total FROM game_scores WHERE user_id = ?',
    [userId]
  );
  const totalPoints = parseInt(totRows[0]?.total, 10) || 0;
  if (totalPoints >= 800) {
    await grantBadgeIfNew(userId, 'top_etudiant', newBadges);
  }

  const cntRows = await query('SELECT COUNT(*) AS c FROM game_scores WHERE user_id = ?', [userId]);
  const sessions = parseInt(cntRows[0]?.c, 10) || 0;
  if (sessions >= 3) {
    await grantBadgeIfNew(userId, 'resident_modele', newBadges);
  }

  return newBadges;
}

// Classement (global, par étage, par bloc)
router.get('/leaderboard', authMiddleware, requireRole(ROLES.RESIDENT), async (req, res) => {
  try {
    const { type = 'global', limit = 20 } = req.query;
    let sql = `SELECT u.id, u.first_name, u.last_name, SUM(gs.score) AS total_score
               FROM game_scores gs
               JOIN users u ON u.id = gs.user_id
               LEFT JOIN resident_profiles rp ON rp.user_id = u.id
               LEFT JOIN rooms r ON r.id = rp.room_id
               WHERE 1=1`;
    if (type === 'floor') {
      sql += ` AND r.floor = (SELECT r2.floor FROM resident_profiles rp2 JOIN rooms r2 ON r2.id = rp2.room_id WHERE rp2.user_id = ?)`;
    }
    if (type === 'bloc') {
      sql += ` AND r.bloc = (SELECT r2.bloc FROM resident_profiles rp2 JOIN rooms r2 ON r2.id = rp2.room_id WHERE rp2.user_id = ?)`;
    }
    sql += ` GROUP BY u.id ORDER BY total_score DESC LIMIT ?`;
    const params = type === 'floor' || type === 'bloc' ? [req.user.id, parseInt(limit, 10)] : [parseInt(limit, 10)];
    const rows = await query(sql, params);
    res.json(
      rows.map((r, i) => ({
        rank: i + 1,
        userId: r.id,
        name: `${r.first_name} ${r.last_name}`,
        totalScore: parseInt(r.total_score, 10) || 0,
      }))
    );
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Erreur serveur' });
  }
});

// Enregistrer un score (après un jeu)
router.post('/scores', authMiddleware, requireRole(ROLES.RESIDENT), async (req, res) => {
  try {
    const { gameType, score, metadata } = req.body;
    if (!gameType || score === undefined) return res.status(400).json({ error: 'Type de jeu et score requis' });
    const [result] = await query(
      'INSERT INTO game_scores (user_id, game_type, score, metadata) VALUES (?, ?, ?, ?)',
      [req.user.id, gameType, parseInt(score, 10), metadata ? JSON.stringify(metadata) : null]
    );
    let newBadges = [];
    try {
      newBadges = await awardBadgesAfterScore(req.user.id, gameType);
    } catch (badgeErr) {
      console.error('awardBadgesAfterScore:', badgeErr);
    }
    res.status(201).json({
      id: result.insertId,
      gameType,
      score: parseInt(score, 10),
      newBadges,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Erreur serveur' });
  }
});

// Mes badges
router.get('/badges/me', authMiddleware, requireRole(ROLES.RESIDENT), async (req, res) => {
  try {
    const rows = await query(
      `SELECT b.id, b.code, b.name, b.description, b.icon_url, ub.earned_at
       FROM user_badges ub
       JOIN badges b ON b.id = ub.badge_id
       WHERE ub.user_id = ? ORDER BY ub.earned_at DESC`,
      [req.user.id]
    );
    res.json(
      rows.map((r) => ({
        id: r.id,
        code: r.code,
        name: r.name,
        description: r.description,
        iconUrl: r.icon_url,
        earnedAt: r.earned_at,
      }))
    );
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Erreur serveur' });
  }
});

// Défis / tournois actifs
router.get('/challenges', authMiddleware, requireRole(ROLES.RESIDENT), async (req, res) => {
  try {
    const rows = await query(
      `SELECT id, title, description, game_type, start_at, end_at, reward_points, status
       FROM challenges WHERE status = 'active' AND end_at > NOW() ORDER BY end_at ASC`
    );
    res.json(
      rows.map((r) => ({
        id: r.id,
        title: r.title,
        description: r.description,
        gameType: r.game_type,
        startAt: r.start_at,
        endAt: r.end_at,
        rewardPoints: r.reward_points,
        status: r.status,
      }))
    );
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Erreur serveur' });
  }
});

// Ma progression (points totaux, niveau)
router.get('/me/progress', authMiddleware, requireRole(ROLES.RESIDENT), async (req, res) => {
  try {
    const [row] = await query(
      'SELECT COALESCE(SUM(score), 0) AS total_points FROM game_scores WHERE user_id = ?',
      [req.user.id]
    );
    const totalPoints = parseInt(row?.total_points, 10) || 0;
    const level = Math.floor(totalPoints / 100) + 1;
    const xpForNext = level * 100;
    res.json({
      totalPoints,
      level,
      xpForNext,
      currentXp: totalPoints % 100,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Erreur serveur' });
  }
});

export default router;
