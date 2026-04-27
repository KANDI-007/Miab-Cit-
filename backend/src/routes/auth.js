import { Router } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import crypto from 'crypto';
import rateLimit from 'express-rate-limit';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { OAuth2Client } from 'google-auth-library';
import { query } from '../config/db.js';
import { authMiddleware, requireRole } from '../middleware/auth.js';
import { ROLES } from '../config/constants.js';

const __dirnameAuth = path.dirname(fileURLToPath(import.meta.url));
const avatarUploadDir = path.join(__dirnameAuth, '..', '..', 'uploads', 'avatars');
fs.mkdirSync(avatarUploadDir, { recursive: true });

const AVATAR_MIME = new Set(['image/jpeg', 'image/png', 'image/gif', 'image/webp']);
function avatarFileFilter(_req, file, cb) {
  if (AVATAR_MIME.has(file.mimetype)) return cb(null, true);
  cb(new Error('Formats acceptés : JPG, PNG, GIF, WebP'));
}

const avatarStorage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, avatarUploadDir),
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname || '').replace(/[^a-zA-Z0-9.]/g, '').slice(0, 8).toLowerCase();
    const safeExt = ['.jpg', '.jpeg', '.png', '.gif', '.webp'].includes(ext) ? ext : '.jpg';
    cb(null, `av-${crypto.randomBytes(16).toString('hex')}${safeExt}`);
  },
});

const uploadAvatarMw = multer({
  storage: avatarStorage,
  limits: { fileSize: 2.5 * 1024 * 1024 },
  fileFilter: avatarFileFilter,
});

function deleteUploadedAvatarIfStored(avatarUrl) {
  if (!avatarUrl || typeof avatarUrl !== 'string') return;
  const marker = '/api/auth/avatars/';
  const idx = avatarUrl.indexOf(marker);
  if (idx === -1) return;
  const name = path.basename(avatarUrl.slice(idx + marker.length));
  if (!name || !/^av-[a-f0-9]+\.(jpe?g|png|gif|webp)$/i.test(name)) return;
  const dir = path.resolve(avatarUploadDir);
  const fp = path.resolve(avatarUploadDir, name);
  if (!fp.startsWith(dir)) return;
  try {
    if (fs.existsSync(fp)) fs.unlinkSync(fp);
  } catch (_) {}
}

const router = Router();
const JWT_SECRET = process.env.JWT_SECRET || 'dev-secret';
const JWT_EXPIRES = process.env.JWT_EXPIRES_IN || '7d';

const registerLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  max: 20,
  message: { error: 'Trop de tentatives d’inscription. Réessayez plus tard.' },
  standardHeaders: true,
  legacyHeaders: false,
});

const googleAuthLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 40,
  message: { error: 'Trop de connexions Google. Réessayez plus tard.' },
  standardHeaders: true,
  legacyHeaders: false,
});

function generateMatricule() {
  const prefix = 'REG';
  const num = Math.floor(1000 + Math.random() * 9000);
  return `${prefix}${Date.now().toString(36).toUpperCase().slice(-5)}${num}`;
}

function publicUser(row) {
  return {
    id: row.id,
    email: row.email,
    role: row.role,
    matricule: row.matricule,
    firstName: row.first_name,
    lastName: row.last_name,
    phone: row.phone,
    avatarUrl: row.avatar_url,
    chatPseudo: row.chat_pseudo || null,
    presenceStatus: row.presence_status,
  };
}

function signUserToken(userRow) {
  return jwt.sign({ id: userRow.id, role: userRow.role }, JWT_SECRET, { expiresIn: JWT_EXPIRES });
}

const USER_SELECT_BASE = `SELECT id, email, google_id, auth_provider, password_hash, role, matricule, first_name, last_name, phone, avatar_url, chat_pseudo, presence_status, is_active FROM users`;

// Connexion (résident: matricule + mot de passe, admin: email + mot de passe)
router.post('/login', async (req, res) => {
  try {
    const { login, password } = req.body; // login = matricule ou email
    if (!login || !password) {
      return res.status(400).json({ error: 'Identifiant et mot de passe requis' });
    }
    const isEmail = login.includes('@');
    const [user] = await query(
      `${USER_SELECT_BASE} WHERE ${isEmail ? 'email = ?' : 'matricule = ?'} LIMIT 1`,
      [login]
    );
    if (!user || !user.is_active) {
      return res.status(401).json({ error: 'Identifiant ou mot de passe incorrect' });
    }
    if (!user.password_hash) {
      return res.status(401).json({
        error: 'Ce compte utilise la connexion Google. Utilisez « Continuer avec Google ».',
      });
    }
    const valid = await bcrypt.compare(password, user.password_hash);
    if (!valid) return res.status(401).json({ error: 'Identifiant ou mot de passe incorrect' });

    const token = signUserToken(user);
    delete user.password_hash;
    res.json({
      token,
      user: publicUser(user),
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Erreur serveur' });
  }
});

// Inscription résident (email + mot de passe)
router.post('/register', registerLimiter, async (req, res) => {
  try {
    const { firstName, lastName, email, password, phone } = req.body;
    if (!firstName?.trim() || !lastName?.trim() || !email?.trim() || !password) {
      return res.status(400).json({ error: 'Prénom, nom, email et mot de passe sont requis' });
    }
    if (String(password).length < 8) {
      return res.status(400).json({ error: 'Le mot de passe doit contenir au moins 8 caractères' });
    }
    const emailNorm = String(email).trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailNorm)) {
      return res.status(400).json({ error: 'Adresse email invalide' });
    }
    const dup = await query('SELECT id FROM users WHERE email = ? LIMIT 1', [emailNorm]);
    if (dup.length) {
      return res.status(409).json({ error: 'Un compte existe déjà avec cet email' });
    }
    let matricule = generateMatricule();
    for (let i = 0; i < 5; i++) {
      const clash = await query('SELECT id FROM users WHERE matricule = ? LIMIT 1', [matricule]);
      if (!clash.length) break;
      matricule = generateMatricule();
    }
    const password_hash = await bcrypt.hash(String(password), 10);
    const [result] = await query(
      `INSERT INTO users (email, password_hash, role, matricule, first_name, last_name, phone, auth_provider)
       VALUES (?, ?, 'resident', ?, ?, ?, ?, 'local')`,
      [emailNorm, password_hash, matricule, firstName.trim(), lastName.trim(), phone?.trim() || null]
    );
    const userId = result.insertId;
    await query('INSERT INTO resident_profiles (user_id) VALUES (?)', [userId]);
    const [user] = await query(`${USER_SELECT_BASE} WHERE id = ? LIMIT 1`, [userId]);
    const token = signUserToken(user);
    delete user.password_hash;
    res.status(201).json({ token, user: publicUser(user) });
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ error: 'Cet email ou ce matricule est déjà utilisé' });
    }
    if (err.code === 'ER_BAD_FIELD_ERROR') {
      return res.status(503).json({
        error:
          'Inscription indisponible : exécutez la migration SQL `migration_users_oauth_register.sql` sur la base de données.',
      });
    }
    console.error(err);
    res.status(500).json({ error: 'Erreur serveur' });
  }
});

// Connexion / inscription via Google (ID token côté client)
router.post('/google', googleAuthLimiter, async (req, res) => {
  try {
    const clientId = process.env.GOOGLE_CLIENT_ID;
    if (!clientId) {
      return res.status(503).json({ error: 'Connexion Google non configurée sur le serveur (GOOGLE_CLIENT_ID).' });
    }
    const { credential } = req.body;
    if (!credential || typeof credential !== 'string') {
      return res.status(400).json({ error: 'Réponse Google invalide' });
    }
    const oAuth2 = new OAuth2Client(clientId);
    let payload;
    try {
      const ticket = await oAuth2.verifyIdToken({ idToken: credential, audience: clientId });
      payload = ticket.getPayload();
    } catch (e) {
      console.warn('Google verifyIdToken:', e.message);
      return res.status(401).json({ error: 'Impossible de vérifier le compte Google' });
    }
    const sub = payload.sub;
    const emailRaw = payload.email;
    if (!emailRaw) {
      return res.status(400).json({ error: 'Google n’a pas fourni d’email pour ce compte' });
    }
    const emailNorm = String(emailRaw).trim().toLowerCase();
    const given = (payload.given_name || '').trim() || 'Résident';
    const family = (payload.family_name || '').trim() || 'UCAO';
    const picture = payload.picture || null;

    let [user] = await query(`${USER_SELECT_BASE} WHERE google_id = ? LIMIT 1`, [sub]);
    if (!user) {
      const byEmail = await query(`${USER_SELECT_BASE} WHERE email = ? LIMIT 1`, [emailNorm]);
      if (byEmail[0]) {
        user = byEmail[0];
        if (user.google_id && user.google_id !== sub) {
          return res.status(409).json({ error: 'Cet email est déjà associé à un autre compte Google' });
        }
        if (user.role !== 'resident') {
          return res.status(403).json({ error: 'Ce compte ne peut pas utiliser la connexion Google ici' });
        }
        await query(
          `UPDATE users SET google_id = ?, auth_provider = 'google', avatar_url = COALESCE(avatar_url, ?) WHERE id = ?`,
          [sub, picture, user.id]
        );
        const [updated] = await query(`${USER_SELECT_BASE} WHERE id = ? LIMIT 1`, [user.id]);
        user = updated;
      } else {
        let matricule = generateMatricule();
        for (let i = 0; i < 5; i++) {
          const clash = await query('SELECT id FROM users WHERE matricule = ? LIMIT 1', [matricule]);
          if (!clash.length) break;
          matricule = generateMatricule();
        }
        const [ins] = await query(
          `INSERT INTO users (email, google_id, auth_provider, password_hash, role, matricule, first_name, last_name, avatar_url)
           VALUES (?, ?, 'google', NULL, 'resident', ?, ?, ?, ?)`,
          [emailNorm, sub, matricule, given.slice(0, 100), family.slice(0, 100), picture]
        );
        await query('INSERT INTO resident_profiles (user_id) VALUES (?)', [ins.insertId]);
        const [created] = await query(`${USER_SELECT_BASE} WHERE id = ? LIMIT 1`, [ins.insertId]);
        user = created;
      }
    }
    if (!user.is_active) {
      return res.status(403).json({ error: 'Ce compte est désactivé' });
    }
    const token = signUserToken(user);
    delete user.password_hash;
    res.json({ token, user: publicUser(user) });
  } catch (err) {
    if (err.code === 'ER_BAD_FIELD_ERROR') {
      return res.status(503).json({
        error:
          'Connexion Google indisponible : exécutez la migration SQL `migration_users_oauth_register.sql` sur la base.',
      });
    }
    console.error(err);
    res.status(500).json({ error: 'Erreur serveur' });
  }
});

// Profil courant
router.get('/me', authMiddleware, async (req, res) => {
  try {
    const [user] = await query(
      `SELECT u.id, u.email, u.role, u.matricule, u.first_name, u.last_name, u.phone, u.avatar_url, u.chat_pseudo, u.presence_status,
              r.id AS room_id, r.bloc, r.floor, r.number AS room_number,
              f.code AS filiere_code, f.name AS filiere_name, rp.level
       FROM users u
       LEFT JOIN resident_profiles rp ON rp.user_id = u.id
       LEFT JOIN rooms r ON r.id = rp.room_id
       LEFT JOIN filieres f ON f.id = rp.filiere_id
       WHERE u.id = ?`,
      [req.user.id]
    );
    if (!user) return res.status(404).json({ error: 'Utilisateur non trouvé' });
    res.json({
      id: user.id,
      email: user.email,
      role: user.role,
      matricule: user.matricule,
      firstName: user.first_name,
      lastName: user.last_name,
      phone: user.phone,
      avatarUrl: user.avatar_url,
      chatPseudo: user.chat_pseudo || null,
      presenceStatus: user.presence_status,
      room: user.room_id ? { id: user.room_id, bloc: user.bloc, floor: user.floor, number: user.room_number } : null,
      filiere: user.filiere_code ? { code: user.filiere_code, name: user.filiere_name } : null,
      level: user.level,
    });
  } catch (err) {
    if (err.code === 'ER_BAD_FIELD_ERROR') {
      return res.status(503).json({
        error:
          'Profil incomplet côté base : exécutez la migration `migration_users_chat_pseudo.sql` sur la base de données.',
      });
    }
    console.error(err);
    res.status(500).json({ error: 'Erreur serveur' });
  }
});
// Mise à jour statut présence (résident)
router.patch('/me/presence', authMiddleware, requireRole(ROLES.RESIDENT), async (req, res) => {
  try {
    const { presenceStatus } = req.body;
    if (!['present', 'absent'].includes(presenceStatus)) {
      return res.status(400).json({ error: 'Statut invalide' });
    }
    await query('UPDATE users SET presence_status = ? WHERE id = ?', [presenceStatus, req.user.id]);
    res.json({ presenceStatus });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Erreur serveur' });
  }
});

// Photo de profil (fichier uploadé, servie sous /api/auth/avatars/:name)
router.get('/avatars/:name', authMiddleware, (req, res) => {
  const name = path.basename(req.params.name || '');
  if (!name || !/^av-[a-f0-9]+\.(jpe?g|png|gif|webp)$/i.test(name)) {
    return res.status(400).json({ error: 'Nom invalide' });
  }
  const dir = path.resolve(avatarUploadDir);
  const fp = path.resolve(avatarUploadDir, name);
  if (!fp.startsWith(dir)) return res.status(403).end();
  if (!fs.existsSync(fp)) return res.status(404).end();
  res.sendFile(fp);
});

router.post('/me/avatar', authMiddleware, requireRole(ROLES.RESIDENT), (req, res, next) => {
  uploadAvatarMw.single('avatar')(req, res, (err) => {
    if (err) {
      const msg = err.message || '';
      if (msg.includes('Formats acceptés')) return res.status(400).json({ error: msg });
      if (msg.includes('File too large') || err.code === 'LIMIT_FILE_SIZE') {
        return res.status(400).json({ error: 'Photo trop volumineuse (max. 2,5 Mo)' });
      }
      return res.status(400).json({ error: 'Fichier invalide' });
    }
    next();
  });
}, async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ error: 'Choisissez une image' });
    const [row] = await query('SELECT avatar_url FROM users WHERE id = ? LIMIT 1', [req.user.id]);
    const newUrl = `/api/auth/avatars/${req.file.filename}`;
    await query('UPDATE users SET avatar_url = ? WHERE id = ?', [newUrl, req.user.id]);
    deleteUploadedAvatarIfStored(row?.avatar_url);
    res.json({ avatarUrl: newUrl });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Erreur serveur' });
  }
});

router.delete('/me/avatar', authMiddleware, requireRole(ROLES.RESIDENT), async (req, res) => {
  try {
    const [row] = await query('SELECT avatar_url FROM users WHERE id = ? LIMIT 1', [req.user.id]);
    await query('UPDATE users SET avatar_url = NULL WHERE id = ?', [req.user.id]);
    deleteUploadedAvatarIfStored(row?.avatar_url);
    res.json({ avatarUrl: null });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Erreur serveur' });
  }
});

// Pseudo affiché en chat (mode anonyme)
router.patch('/me/profile', authMiddleware, requireRole(ROLES.RESIDENT), async (req, res) => {
  try {
    const { chatPseudo } = req.body;
    if (chatPseudo === undefined) {
      return res.status(400).json({ error: 'Aucune donnée à enregistrer' });
    }
    if (chatPseudo === null || String(chatPseudo).trim() === '') {
      await query('UPDATE users SET chat_pseudo = NULL WHERE id = ?', [req.user.id]);
      return res.json({ chatPseudo: null });
    }
    const t = String(chatPseudo).trim();
    if (t.length < 2 || t.length > 32) {
      return res.status(400).json({ error: 'Le pseudo doit contenir entre 2 et 32 caractères' });
    }
    if (!/^[\p{L}0-9 _\-]+$/u.test(t)) {
      return res.status(400).json({
        error: 'Caractères autorisés : lettres, chiffres, espaces, tiret et underscore',
      });
    }
    await query('UPDATE users SET chat_pseudo = ? WHERE id = ?', [t, req.user.id]);
    res.json({ chatPseudo: t });
  } catch (err) {
    if (err.code === 'ER_BAD_FIELD_ERROR') {
      return res.status(503).json({
        error: 'Exécutez la migration `migration_users_chat_pseudo.sql` sur la base de données.',
      });
    }
    console.error(err);
    res.status(500).json({ error: 'Erreur serveur' });
  }
});

function sha256Hex(value) {
  return crypto.createHash('sha256').update(value, 'utf8').digest('hex');
}

// Mot de passe oublié : crée un jeton (email à brancher en prod)
router.post('/forgot-password', async (req, res) => {
  try {
    const { login } = req.body;
    if (!login || !String(login).trim()) {
      return res.status(400).json({ error: 'Identifiant requis' });
    }
    const id = String(login).trim();
    const isEmail = id.includes('@');
    const rows = await query(
      `SELECT id FROM users WHERE ${isEmail ? 'email = ?' : 'matricule = ?'} AND is_active = 1 LIMIT 1`,
      [id]
    );
    const user = rows[0];
    const generic = {
      message:
        'Si ce compte existe, vous pouvez réinitialiser votre mot de passe avec le lien reçu (ou le jeton en mode développement).',
    };
    if (!user) {
      return res.json(generic);
    }
    await query('DELETE FROM password_reset_tokens WHERE user_id = ? AND used_at IS NULL', [user.id]);
    const rawToken = crypto.randomBytes(32).toString('hex');
    const tokenHash = sha256Hex(rawToken);
    const hours = Math.min(Math.max(parseInt(process.env.PASSWORD_RESET_HOURS || '24', 10) || 24, 1), 168);
    await query(
      'INSERT INTO password_reset_tokens (user_id, token_hash, expires_at) VALUES (?, ?, DATE_ADD(NOW(), INTERVAL ? HOUR))',
      [user.id, tokenHash, hours]
    );
    const payload = { ...generic };
    if (process.env.NODE_ENV !== 'production') {
      payload.devResetToken = rawToken;
      payload.devHint =
        'En dev : copiez devResetToken puis POST /api/auth/reset-password { token, newPassword } (ou utilisez la page /reset-password).';
    }
    res.json(payload);
  } catch (err) {
    if (err.code === 'ER_NO_SUCH_TABLE') {
      return res.status(503).json({
        error:
          'Réinitialisation indisponible : exécutez la migration SQL `migration_password_reset_tokens.sql` sur la base.',
      });
    }
    console.error(err);
    res.status(500).json({ error: 'Erreur serveur' });
  }
});

// Réinitialisation avec jeton (créé par forgot-password)
router.post('/reset-password', async (req, res) => {
  try {
    const { token, newPassword } = req.body;
    if (!token || !newPassword || String(newPassword).length < 8) {
      return res.status(400).json({ error: 'Jeton et nouveau mot de passe requis (min. 8 caractères)' });
    }
    const tokenHash = sha256Hex(String(token).trim());
    const rows = await query(
      `SELECT id, user_id FROM password_reset_tokens
       WHERE token_hash = ? AND used_at IS NULL AND expires_at > NOW() LIMIT 1`,
      [tokenHash]
    );
    const row = rows[0];
    if (!row) {
      return res.status(400).json({ error: 'Lien ou jeton invalide ou expiré' });
    }
    const hash = await bcrypt.hash(String(newPassword), 10);
    await query('UPDATE users SET password_hash = ? WHERE id = ?', [hash, row.user_id]);
    await query('UPDATE password_reset_tokens SET used_at = NOW() WHERE id = ?', [row.id]);
    res.json({ message: 'Mot de passe mis à jour. Vous pouvez vous connecter.' });
  } catch (err) {
    if (err.code === 'ER_NO_SUCH_TABLE') {
      return res.status(503).json({
        error:
          'Réinitialisation indisponible : exécutez la migration SQL `migration_password_reset_tokens.sql` sur la base.',
      });
    }
    console.error(err);
    res.status(500).json({ error: 'Erreur serveur' });
  }
});

export default router;
