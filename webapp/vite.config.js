import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';

const __dirname = fileURLToPath(new URL('.', import.meta.url));
// Dossier ImageNews à la racine du projet (parent de webapp)
const projectRoot = path.resolve(__dirname, '..');
const imageNewsPath = path.join(projectRoot, 'ImageNews');

const publicDir = path.join(__dirname, 'public');
const mixxLogoPath = path.join(publicDir, 'mixx By yas.jpg');

function serveImageNewsPlugin() {
  return {
    name: 'serve-image-news',
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        if (req.url === '/mixx-by-yas.jpg' || req.url?.startsWith('/mixx-by-yas.jpg?')) {
          if (fs.existsSync(mixxLogoPath)) {
            res.setHeader('Content-Type', 'image/jpeg');
            fs.createReadStream(mixxLogoPath).pipe(res);
            return;
          }
        }
        if (!req.url?.startsWith('/ImageNews/')) return next();
        const subPath = req.url.slice('/ImageNews/'.length).split('?')[0];
        const decoded = decodeURIComponent(subPath);
        const filePath = path.resolve(imageNewsPath, path.normalize(decoded));
        const rel = path.relative(imageNewsPath, filePath);
        if (rel.startsWith('..') || path.isAbsolute(rel)) return next();
        if (!fs.existsSync(filePath)) return next();
        const stat = fs.statSync(filePath);
        if (!stat.isFile()) return next();
        const ext = path.extname(filePath).toLowerCase();
        const types = { '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.gif': 'image/gif', '.webp': 'image/webp' };
        res.setHeader('Content-Type', types[ext] || 'application/octet-stream');
        fs.createReadStream(filePath).pipe(res);
      });
    },
    closeBundle() {
      const outDir = path.join(__dirname, 'dist');
      const dest = path.join(outDir, 'ImageNews');
      if (fs.existsSync(imageNewsPath) && fs.existsSync(outDir)) {
        if (!fs.existsSync(dest)) fs.mkdirSync(dest, { recursive: true });
        try {
          for (const name of fs.readdirSync(imageNewsPath)) {
            const src = path.join(imageNewsPath, name);
            if (fs.statSync(src).isFile()) fs.copyFileSync(src, path.join(dest, name));
          }
        } catch (_) {}
      }
      if (fs.existsSync(mixxLogoPath)) {
        try {
          fs.copyFileSync(mixxLogoPath, path.join(outDir, 'mixx-by-yas.jpg'));
        } catch (_) {}
      }
    },
  };
}

export default defineConfig({
  plugins: [
    react(),
    serveImageNewsPlugin(),
    VitePWA({
      registerType: 'autoUpdate',
      // On évite les assets manquants (favicon/apple-touch) pour que le build/PWA
      // reste stable même si ces fichiers n'existent pas dans `public/`.
      includeAssets: ['logo.png', 'logo.svg'],
      manifest: {
        name: 'MaCité+',
        short_name: 'MaCité+',
        description: 'Cité Universitaire UCAO UUT - Résidences',
        theme_color: '#2D4696',
        background_color: '#f5f6fa',
        display: 'standalone',
        orientation: 'portrait',
        scope: '/',
        start_url: '/',
        icons: [
          // On réutilise `logo.png` pour éviter une dépendance à `pwa-192/512.png`
          // qui ne sont pas présents dans le repo.
          { src: '/logo.png', sizes: '192x192', type: 'image/png' },
          { src: '/logo.png', sizes: '512x512', type: 'image/png' },
        ],
        categories: ['education', 'lifestyle'],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,ico,png,svg,woff2}'],
        runtimeCaching: [
          {
            urlPattern: /^https?:\/\/.*\/api\/.*/i,
            handler: 'NetworkFirst',
            options: {
              cacheName: 'api-cache',
              networkTimeoutSeconds: 10,
              expiration: { maxEntries: 50, maxAgeSeconds: 300 },
              cacheableResponse: { statuses: [0, 200] },
            },
          },
        ],
      },
    }),
  ],
  server: {
    host: '0.0.0.0',
    port: 5173,
    proxy: {
      '/api': {
        target: 'http://localhost:4000',
        changeOrigin: true,
      },
    },
  },
});
