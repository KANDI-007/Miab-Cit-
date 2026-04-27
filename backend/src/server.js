import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import path from 'path';
import { fileURLToPath } from 'url';

import authRoutes from './routes/auth.js';
import residentsRoutes from './routes/residents.js';
import rentRoutes from './routes/rent.js';
import complaintsRoutes from './routes/complaints.js';
import planningRoutes from './routes/planning.js';
import announcementsRoutes from './routes/announcements.js';
import chatRoutes from './routes/chat.js';
import studyRoutes from './routes/study.js';
import gamesRoutes from './routes/games.js';
import dashboardRoutes from './routes/dashboard.js';
import notificationsRoutes from './routes/notifications.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
const PORT = process.env.PORT || 4000;

app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));

/** CORS : une origine ou plusieurs séparées par des virgules (ex. site + sous-domaine PWA). */
function getCorsOrigin() {
  const raw = process.env.CORS_ORIGIN;
  if (!raw || String(raw).trim() === '') return true;
  const origins = String(raw)
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
  if (origins.length === 0) return true;
  if (origins.length === 1) return origins[0];
  return origins;
}

app.use(
  cors({
    origin: getCorsOrigin(),
    credentials: true,
  })
);
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 200,
  message: { error: 'Trop de requêtes, réessayez plus tard.' },
});
app.use('/api', limiter);

// API
app.use('/api/auth', authRoutes);
app.use('/api/residents', residentsRoutes);
app.use('/api/rent', rentRoutes);
app.use('/api/complaints', complaintsRoutes);
app.use('/api/planning', planningRoutes);
app.use('/api/announcements', announcementsRoutes);
app.use('/api/chat', chatRoutes);
app.use('/api/study', studyRoutes);
app.use('/api/games', gamesRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/notifications', notificationsRoutes);

// Santé
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', version: '1.0.0' });
});

// En production, servir la PWA buildée (optionnel, si tout est sur le même hébergement)
if (process.env.NODE_ENV === 'production' && process.env.SERVE_PWA === '1') {
  const pwaPath = path.join(__dirname, '..', '..', 'webapp', 'dist');
  app.use(express.static(pwaPath));
  app.get('*', (req, res) => {
    if (!req.path.startsWith('/api')) {
      res.sendFile(path.join(pwaPath, 'index.html'));
    }
  });
}

app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ error: 'Erreur serveur' });
});

app.listen(PORT, () => {
  console.log(`MaCité+ API écoute sur le port ${PORT}`);
});
