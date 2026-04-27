# MaCité+

Application Cité Universitaire UCAO UUT — Résidences. PWA (Progressive Web App) + API backend.

## Stack

- **Frontend (PWA)** : React 18, Vite, React Router, PWA (vite-plugin-pwa)
- **Backend** : Node.js 18+, Express, MySQL (mysql2), JWT + bcrypt
- **Déploiement** : PWA installable ; déploiement possible sur PlanetHoster

## Prérequis

- Node.js 18+
- MySQL 8 (ou compatible)
- npm ou yarn

## Installation

### 1. Backend

```bash
cd backend
npm install
cp .env.example .env
# Éditer .env : DB_*, JWT_SECRET, PORT, CORS_ORIGIN
```

Créer la base et les tables :

```bash
# Créer la base MySQL puis :
mysql -u root -p macite_db < database/schema.sql
# ou avec script Node :
npm run db:init
```

**Base déjà créée** : appliquer les migrations SQL ajoutées après coup, par ex. `database/migration_password_reset_tokens.sql` (table `password_reset_tokens` pour « mot de passe oublié »). Sans cette table, les routes `/auth/forgot-password` et `/auth/reset-password` renvoient une erreur serveur.

Pour le **chat** (photos, documents, vocaux) : exécuter aussi `database/migration_chat_messages_media.sql`. Sans ces colonnes, l’API renvoie une erreur indiquant la migration.

Démarrer l’API :

```bash
npm run dev
# API sur http://localhost:4000
```

### 2. PWA (webapp)

```bash
cd webapp
npm install
npm run dev
# PWA sur http://localhost:5173 (proxy /api vers 4000)
```

Build production :

```bash
npm run build
# Sortie dans webapp/dist
```

### Accéder depuis votre téléphone (même réseau Wi‑Fi)

1. Démarrer l’app en local : `cd webapp && npm run dev`
2. Sur votre PC, récupérer votre adresse IP locale (ex. `ipconfig` sous Windows, `ifconfig` ou `ip a` sous Linux/Mac).
3. Sur le téléphone, connecté au **même Wi‑Fi**, ouvrir le navigateur et aller à : **http://VOTRE_IP:5173** (ex. `http://192.168.1.10:5173`).
4. Vous pouvez ajouter la page à l’écran d’accueil (PWA) pour une utilisation type app.

Le serveur de dev est configuré avec `host: '0.0.0.0'` pour être accessible depuis le réseau local.

### Compiler / build pour déploiement

- **Sur PC** : `cd webapp && npm run build` produit le dossier `dist/` à déployer sur un hébergeur.
- **Sur téléphone** : la compilation (Node.js, npm) se fait en général sur un PC ou un serveur. Pour tester sur le téléphone sans build, utilisez l’accès Wi‑Fi ci‑dessus.

## Déploiement PlanetHoster

1. **Hébergement web** : Créer un site (ex. `macite.votredomaine.com`).
2. **Backend** : Déployer le dossier `backend` en Node.js (ou utiliser un service Node proposé par l’hébergeur). Configurer les variables d’environnement (DB_*, JWT_SECRET, CORS_ORIGIN = `https://macite.votredomaine.com`).
3. **PWA** : Build `webapp` puis envoyer le contenu de `webapp/dist` à la racine du site (FTP ou gestionnaire de fichiers). S’assurer que :
   - `index.html` est à la racine ;
   - Les requêtes `/api/*` sont redirigées vers votre backend (proxy ou sous-domaine API).
4. **Variable d’environnement frontend** : En build, définir `VITE_API_URL=https://api.votredomaine.com` (ou l’URL de l’API) si l’API est sur un autre domaine.

## Premier utilisateur admin

Après avoir exécuté le schéma SQL, créer un admin manuellement en base :

```sql
INSERT INTO users (email, password_hash, role, first_name, last_name) VALUES
('admin@ucao.uut', '$2a$10$...', 'super_admin', 'Admin', 'UCAO');
-- Générer le hash avec bcrypt (10 rounds) pour un mot de passe de votre choix.
```

Ou ajouter un script `backend/scripts/create-admin.js` qui hash le mot de passe et insère l’admin.

## Structure

- `backend/` : API Express (auth, résidents, loyers, plaintes, planning, annonces, chat, étude, jeux, dashboard, notifications).
- `webapp/` : PWA React (écran résident + écran admin selon le rôle).
- `database/schema.sql` : Schéma MySQL.
- `ImageNews/`, `videosNews/` : Médias pour annonces / actualités (à servir en statique ou via API).

## Licence

Projet UCAO UUT — usage interne.
