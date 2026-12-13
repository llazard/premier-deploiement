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
3. Lancer les migrations, créer un compte et lui ajouter la liste, sur la base en ligne, depuis `api/`, sans
   toucher au `.env` local :

   ```bash
   # Git Bash
   DATABASE_URL="<chaîne Neon>" npm run db:migrate
   DATABASE_URL="<chaîne Neon>" npm run db:create-user -- lucie <mot de passe>
   DATABASE_URL="<chaîne Neon>" npm run db:seed -- lucie
   ```

   ```powershell
   # PowerShell
   $env:DATABASE_URL="<chaîne Neon>"; npm run db:migrate; npm run db:create-user -- lucie <mot de passe>; npm run db:seed -- lucie; Remove-Item Env:DATABASE_URL
   ```

### 2. L'API, sur Render

*New* → *Web Service* → ce dépôt.

| Réglage | Valeur |
|---|---|
| Root Directory | `api` |
| Build Command | `npm ci` |
| Start Command | `npm start` |
| Instance Type | Free |
| Health Check Path | `/health` (dans *Advanced*) |

Variables d'environnement :

| Variable | Valeur |
|---|---|
| `DATABASE_URL` | la chaîne Neon |
| `JWT_SECRET` | une nouvelle valeur, différente du local |
| `NODE_ENV` | `production` |

`PORT` n'est pas à renseigner : Render le fournit. Déployer, lire les logs jusqu'à
`API listening on port …`, puis ouvrir `https://<api>.onrender.com/health`.

### 3. Le front, sur Render

*New* → *Static Site* → ce dépôt.

| Réglage | Valeur |
|---|---|
| Root Directory | `front` |
| Build Command | `npm ci && npm run build` |
| Publish Directory | `dist` |
| `VITE_API_URL` | l'URL de l'API, sans `/` final |

Pas de `NODE_ENV=production` sur le front : `npm ci` sauterait les `devDependencies`, donc
Vite, et le build échouerait.

### 4. Relier les deux

Sur l'API, ajouter `CORS_ORIGIN` = l'URL du front, sans `/` final, et enregistrer :
Render redéploie. Se connecter sur le front en ligne, onglet Réseau ouvert.

## Ce qu'il faut savoir du gratuit

- L'API Render s'endort après 15 minutes sans requête et met environ une minute à se
  réveiller : ouvrir `/health` avant une démo.
- La base Neon se met en pause après 5 minutes sans requête et se réveille en moins d'une
  seconde. L'API le supporte : `pool.on('error')` dans `api/src/db.js`.
- Le disque de Render est effacé à chaque déploiement : aucun fichier à garder sur le
  serveur.

## Redéployer

Chaque push sur `main` redéploie l'API et le front. Une nouvelle table ou colonne :
d'abord la migration sur Neon, puis le push.
