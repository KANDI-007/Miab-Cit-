# Déploiement PlanetHoster N0C — MaCité+

## Pourquoi `POST .../api/auth/register` renvoie 404 ?

Sur **le même sous-domaine** (`macite.edibainter.com`), si tu as mis le **build PWA** (`index.html`, `dist/`) dans la racine web, **Apache/LiteSpeed** répond **avant** Node.js. Les URLs `/api/...` ne sont pas envoyées à Express → **404** ou page HTML.

**Règle :** une URL ne peut pas être à la fois « fichiers statiques » et « API Node » sans **proxy** ou **une seule** application qui gère tout (voir option B).

---

## Option A — Recommandée (simple)

| Rôle | Sous-domaine | Contenu du dossier |
|------|----------------|-------------------|
| **API Node** | `eip.edibainter.com` | **Uniquement** le dossier `backend` (pas de `index.html` du PWA à la racine de `EIP`). |
| **PWA** | `macite.edibainter.com` | **Uniquement** le contenu de `webapp/dist/` (fichiers statiques). |

1. **N0C → Langages → Node.js** : une app sur **`eip.edibainter.com`**, répertoire `macite-api/backend`, démarrage `src/server.js`.
2. **Supprime** l’app Node sur `macite` si elle dupliquait le backend (évite deux processus).
3. En local, dans **`webapp/.env.production`** :

   ```env
   VITE_API_URL=https://eip.edibainter.com
   ```

4. `npm run build` dans `webapp/`, puis upload du **`dist`** vers le dossier **`macite+`** (ou racine de `macite.edibainter.com`).

5. **`.env` du serveur** (dossier backend) :

   ```env
   CORS_ORIGIN=https://macite.edibainter.com,https://edibainter.com
   ```

6. Redémarrer l’app Node sur **eip**.

Test API : `curl -s https://eip.edibainter.com/api/health` → JSON `{"status":"ok",...}`.

---

## Option B — Tout sur un seul domaine (avancé)

Il faut que **toutes** les requêtes vers `macite.edibainter.com` passent par **Node** (pas de fichiers servis par Apache en premier), **ou** une règle **proxy** `/api` → Node (selon ce que N0C autorise). Sinon l’option A reste la plus fiable.

Variable optionnelle côté backend : `SERVE_PWA=1` + `NODE_ENV=production` sert la PWA **depuis Node** si le `dist` est au bon chemin — à n’utiliser que si le panneau route **100 %** du trafic vers Node.

---

## Test rapide backend (SSH)

```bash
curl -s http://127.0.0.1:4000/api/health
```

(Remplace `4000` par `PORT` dans `.env` si besoin.)
