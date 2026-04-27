# Déploiement MaCité+ sur PlanetHoster

## Option 1 : Tout sur le même hébergement web

1. **Créer un hébergement web** (ex. mutualisé) et noter l’URL (ex. `https://macite.votredomaine.com`).

2. **Base de données MySQL**  
   Créer une base MySQL via le panneau PlanetHoster, noter : hôte, utilisateur, mot de passe, nom de la base.

3. **Importer le schéma**  
   Via phpMyAdmin ou en ligne de commande :
   ```bash
   mysql -h VOTRE_HOST -u VOTRE_USER -p VOTRE_BASE < backend/database/schema.sql
   ```

4. **Backend Node.js**  
   Si PlanetHoster propose Node.js :
   - Uploader le dossier `backend/`.
   - Définir le fichier de démarrage : `src/server.js`.
   - Variables d’environnement : `DB_HOST`, `DB_USER`, `DB_PASSWORD`, `DB_NAME`, `JWT_SECRET`, `PORT`, `CORS_ORIGIN=https://macite.votredomaine.com`.
   - Créer un admin : `node scripts/create-admin.js admin@email.com MotDePasse Admin Prénom`

   Sinon, héberger l’API sur un autre service (ex. VPS, Render, Railway) et utiliser son URL pour `CORS_ORIGIN` et pour le frontend.

5. **PWA (frontend)**  
   - En local : `cd webapp && npm run build`.
   - Uploader tout le contenu de `webapp/dist/` à la racine du site (FTP ou gestionnaire de fichiers).
   - Si l’API est sur le même domaine : configurer une règle de réécriture pour envoyer `/api/*` vers le backend.
   - Si l’API est sur un autre domaine : créer `webapp/.env.production` avec `VITE_API_URL=https://url-de-votre-api.com` puis refaire `npm run build`.

6. **HTTPS**  
   S’assurer que le site est en HTTPS pour que la PWA soit installable.

## Option 2 : API sur un sous-domaine

- Sous-domaine `api.votredomaine.com` → application Node.js (backend).
- Domaine principal `macite.votredomaine.com` → fichiers statiques de `webapp/dist`.
- Dans `webapp/.env.production` : `VITE_API_URL=https://api.votredomaine.com`.
- CORS côté backend : `CORS_ORIGIN=https://macite.votredomaine.com`.

## Médias (ImageNews / videosNews)

- Copier `ImageNews/` et `videosNews/` dans un dossier accessible en HTTP (ex. `webapp/public/medias/` puis rebuild), ou les héberger dans un espace de stockage et utiliser leurs URL dans les annonces.

## Vérifications

- Ouvrir `https://votredomaine.com` → écran de connexion.
- Se connecter en admin (email + mot de passe) → redirection vers `/admin`.
- Se connecter en résident (matricule + mot de passe) → accueil résident.
- Sur mobile : « Ajouter à l’écran d’accueil » pour installer la PWA.
