# Premier déploiement

Une page de connexion, puis « Félicitations pour ce premier déploiement » et une liste de
cadeaux de Noël. Trois pièces : le front React (`front/`), l'API Express (`api/`), la base
PostgreSQL (Docker en local, Neon en ligne).

## En local

Prérequis : Node 20 ou plus, Docker.

```bash
docker compose up -d                 # la base, sur le port 5433

cd api
cp .env.example .env
npm ci
npm run db:migrate                      # crée les tables
npm run db:create-user -- lucie noel    # crée un compte
npm run db:set-role -- lucie admin      # admin : peut supprimer un cadeau
npm run db:seed -- lucie                # ajoute la liste de cadeaux à ce compte
npm run dev                          # http://localhost:3000/health

cd ../front
cp .env.example .env
npm ci
npm run dev                          # http://localhost:5173
```

## En ligne : Neon et Render

Les deux comptes se créent avec GitHub. Choisir la même région des deux côtés
(Francfort), pour que l'API et la base soient proches.

### 1. La base, sur Neon

1. Sur https://console.neon.tech (l'accueil de neon.com ouvre un agent IA) : *New Project*,
   région *AWS Europe Central 1 (Frankfurt)*.
2. *Connect* : copier la chaîne de connexion. Elle finit par `?sslmode=require` : la
   connexion à Neon passe obligatoirement par SSL.
3. Créer le `.env` de prod : copier `api/.env.production.example` en `api/.env.production`,
   puis le remplir. Ce fichier ne va jamais dans Git.

   | Variable | Valeur |
   |---|---|
   | `DATABASE_URL` | la chaîne Neon |
   | `JWT_SECRET` | une nouvelle valeur, différente du local : `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"` |
   | `NODE_ENV` | `production` |
   | `CORS_ORIGIN` | l'URL du front, une fois le front en ligne |

4. Remplir la base en ligne, depuis `api/` : les scripts `:prod` lisent `.env.production`
   au lieu de `.env`.

   ```bash
   npm run db:migrate:prod
   npm run db:create-user:prod -- lucie <mot de passe>
   npm run db:seed:prod -- lucie
   ```

### 2. L'API, sur Render

*New* → *Web Service* → ce dépôt.

| Réglage | Valeur |
|---|---|
| Region | Frankfurt, comme la base |
| Root Directory | `api` |
| Build Command | `npm ci` |
| Start Command | `npm start` |
| Instance Type | Free |
| Health Check Path | `/health` (dans *Settings* → *Health Checks*) |

Variables d'environnement : les valeurs de `api/.env.production`, `DATABASE_URL`,
`JWT_SECRET` et `NODE_ENV`. `CORS_ORIGIN` viendra avec le front.

`PORT` n'est pas à renseigner : Render le fournit. Déployer, lire les logs jusqu'à
`API listening on port …`, puis ouvrir `https://<api>.onrender.com/health`.

### 3. Le front, sur Render

*New* → *Static Site* → ce dépôt.

| Réglage | Valeur |
|---|---|
| Root Directory | `front` |
| Build Command | `npm ci && npm run build` |
| Publish Directory | `dist` |

*Environment Variables* : `VITE_API_URL` = l'URL de l'API, sans `/` final, comme dans
`front/.env.production`.

Pas de `NODE_ENV=production` sur le front : `npm ci` sauterait les `devDependencies`, donc
Vite, et le build échouerait.

### 4. Relier les deux

Sur l'API, ajouter `CORS_ORIGIN` = l'URL du front, sans `/` final (et dans `api/.env.production`), et enregistrer :
Render redéploie. Se connecter sur le front en ligne, onglet Réseau ouvert.

## Ce qu'il faut savoir du gratuit

- L'API Render s'endort après 15 minutes sans requête et met environ une minute à se
  réveiller : ouvrir `/health` avant une démo.
- La base Neon se met en pause après 5 minutes sans requête et se réveille en moins d'une
  seconde. L'API le supporte : `pool.on('error')` dans `api/src/db.js`.
- Le disque de Render est effacé à chaque déploiement : aucun fichier à garder sur le
  serveur.

## Tester le contrôle d'accès

Deux comptes, deux navigateurs (ou une fenêtre privée) : lululaz est admin, kerikou est
user.

```bash
npm run db:create-user -- lululaz noel
npm run db:set-role -- lululaz admin
npm run db:create-user -- kerikou noel
npm run db:seed -- kerikou
```

Dans la console de chaque navigateur :

```js
const { token } = JSON.parse(localStorage.getItem('session'));
const headers = { Authorization: `Bearer ${token}` };
```

1. **Le rôle**. Connecté·e en kerikou : pas de bouton ×. Dans la console, supprimer un de
   ses cadeaux (l'id est dans l'onglet Réseau, réponse de `/api/users/<id>/gifts`) :

   ```js
   await fetch('http://localhost:3000/api/gifts/5', { method: 'DELETE', headers }).then((r) => r.status);
   ```

   Attendu : `403`. Le cadeau est toujours dans sa liste.
2. **Les données d'un autre compte**. Connecté·e en lululaz : ajouter un cadeau dans la
   liste de kerikou, lire sa liste, puis un de ses cadeaux, puis le supprimer (ici le
   compte 2 et le cadeau 5).

   ```js
   await fetch('http://localhost:3000/api/users/2/gifts', {
     method: 'POST',
     headers: { ...headers, 'Content-Type': 'application/json' },
     body: JSON.stringify({ label: 'un cadeau de lululaz' }),
   }).then((r) => r.status);
   await fetch('http://localhost:3000/api/users/2/gifts', { headers }).then((r) => r.status);
   await fetch('http://localhost:3000/api/gifts/5', { headers }).then((r) => r.status);
   await fetch('http://localhost:3000/api/gifts/5', { method: 'DELETE', headers }).then((r) => r.status);
   ```

   Attendu : `404` aux quatre. La liste de kerikou n'a pas changé.
3. Le token décodé dans la console : `JSON.parse(atob(token.split('.')[1]))`.
   Attendu : un champ `exp`, deux heures après `iat`.
4. Une connexion avec un pseudo inconnu, puis avec lululaz et un mauvais mot de passe.
   Attendu : le même message, « Pseudo ou mot de passe incorrect ».
5. Six connexions avec un mauvais mot de passe : la sixième répond `429`.
6. L'API lancée sans `JWT_SECRET` refuse de démarrer.

## Redéployer

Chaque push sur `main` redéploie l'API et le front. Une nouvelle table ou colonne :
d'abord la migration sur Neon (`npm run db:migrate:prod`), puis le push.
