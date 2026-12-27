# Chirag AI Portfolio Studio 2.0 — Vercel version

**Start here:** [STUDIO_SETUP.md](STUDIO_SETUP.md) for all new features, local setup, AI engines and Vercel update steps. The original project instructions below are retained for reference.

A simple two-folder MERN-style project. Frontend is React + Vite; backend is Node.js with MongoDB Atlas for deployment, or SQLite for quick local development.

## Structure

```text
chirag-portfolio-vercel/
├── frontend/
│   ├── public/
│   ├── src/
│   │   ├── admin/
│   │   ├── components/
│   │   ├── data/
│   │   ├── App.jsx
│   │   ├── api.js
│   │   ├── main.jsx
│   │   └── styles.css
│   ├── index.html
│   ├── package.json
│   ├── vite.config.js
│   └── vercel.json
├── backend/
│   ├── api/index.js       # Vercel Function entry point
│   ├── config/
│   ├── controllers/
│   ├── middleware/
│   ├── models/
│   ├── routes/
│   ├── seed/
│   ├── tests/
│   ├── public/           # small backend landing page
│   ├── .env.example
│   ├── handler.js
│   ├── server.js         # local development entry point
│   ├── package.json
│   └── vercel.json
├── .gitignore
└── README.md
```

Both directories are self-contained. No package installs are needed in the repository root.
All previous admin features are preserved: projects, templates, image uploads and cover ordering, resume downloads, media library, profile, skills, education, experience, certificate, contact, publish/draft and login/logout. The previously included ATS resume is still seeded automatically.

## 1. Run locally — Windows + Node.js 24

Extract the ZIP. Open the top project folder in VS Code.

### Terminal 1: backend

```cmd
cd backend
npm install
copy .env.example .env
notepad .env
```

Enter your own values (do not use the example password in production):

```env
PORT=5000
ADMIN_EMAIL=your-email@example.com
ADMIN_PASSWORD=ChooseYourOwnStrongPassword
DB_PROVIDER=sqlite
COOKIE_SECURE=false
PUBLIC_ORIGIN=
```

Copy command in PowerShell: `Copy-Item .env.example .env`.

Start:

```cmd
npm run dev
```

SQLite uses Node.js 24's built-in database library. Local file: `backend/data/portfolio.sqlite`. Without MongoDB, it does not need the internet after Node is installed.

For local MongoDB instead, specify `DB_PROVIDER=mongodb`, `MONGODB_URI` and `MONGODB_DB` in backend/.env. Restart the backend.

### Terminal 2: frontend

Open a second terminal at the project root:

```cmd
cd frontend
npm install
npm run dev
```

- Portfolio: http://localhost:5173/
- Admin: http://localhost:5173/admin
- Backend health: http://localhost:5000/api/health
- Backend content: http://localhost:5000/api/portfolio

For local development, leave backend PUBLIC_ORIGIN blank so Vite's normal proxied origin is accepted. Do not change the proxy port without changing backend PORT in .env.

For a production frontend build run `npm run build` from frontend. Run `npm run preview` there to preview locally (the backend must still be running). The frontend calls relative /api URLs: do NOT set a cross-origin VITE_API_URL.

## 2. Prepare MongoDB Atlas

Vercel backend needs a persistent external database, so use MongoDB Atlas in production; SQLite is local only.

1. Create or reuse your Atlas cluster and a dedicated database user with the necessary permissions.
2. Configure Atlas network access so the deployed backend can connect. Limit network access where possible and protect the database credentials.
3. Copy your connection URI. Replace the credentials in it with your own database user credentials, URL-encoding special characters where necessary.
4. Keep this URI private. Never put it in frontend code, commit it to GitHub, or expose it publicly.

A new database seeds the original portfolio data and valid ATS Resume PDF. Existing content in the same MongoDB database is retained. Local SQLite content is not automatically transferred into Atlas.

## 3. GitHub

Create a GitHub repository. Commit the project root with both folders (not node_modules, .env, .vercel, database files or dist). For example, in the project root after creating a repository:

```cmd
git init
git add .
git commit -m "Portfolio frontend and backend Vercel setup"
git branch -M main
git remote add origin https://github.com/YOUR_USERNAME/YOUR_REPOSITORY.git
git push -u origin main
```

If updating your existing portfolio repository, use that repository's normal branch and remote workflow rather than creating another remote.

## 4. Deploy backend on Vercel FIRST

1. Go to https://vercel.com/new and import the GitHub repository.
2. Name the project, e.g. `chirag-portfolio-backend` (the exact name/domain may differ).
3. Set **Root Directory = backend**.
4. Confirm the settings below. backend/vercel.json provides the function rewrite and static public folder.
   
| Setting | Value |
| --- | --- |
| Framework | Other |
| Root Directory | backend |
| Node.js | 24.x |
| Install Command | npm install |
| Build Command | leave the default (no custom build) |
| Output Directory | public |

5. Under Environment Variables add:

| Key | Value |
| --- | --- |
| DB_PROVIDER | mongodb |
| MONGODB_URI | your actual private Atlas connection URI |
| MONGODB_DB | chirag_portfolio |
| ADMIN_EMAIL | your chosen admin email |
| ADMIN_PASSWORD | your own strong password, at least 12 characters |
| COOKIE_SECURE | true |
| PUBLIC_ORIGIN | your exact frontend HTTPS origin, if known |

Do not set a PORT on Vercel; the platform calls backend/api/index.js. If the exact frontend domain is not yet known, set PUBLIC_ORIGIN after Step 5. Read-only API tests work before this is set, but admin writes will be disabled until it is configured correctly.

6. Deploy. Copy the **actual backend production domain** from Vercel.
7. Open `https://YOUR_BACKEND_DOMAIN/api/health`. Expect `{"ok":true}` only if the database opened successfully. Also check `/api/portfolio` for the saved content.

The backend function imports the same local routes, doesn't call server.listen(), pools the MongoDB client in warm instances, and uses the database for sessions and login attempt counters. The seed PDF is included in the function bundle.

## 5. Connect and deploy frontend on Vercel

**Before deploying the frontend**, edit `frontend/vercel.json`. Replace the placeholder `https://your-portfolio-backend.vercel.app` with the actual backend production origin from Step 4 (no trailing slash). Keep the `/api/:path*` suffix.

Example only (replace the domain):
```json
{
  "$schema": "https://openapi.vercel.sh/vercel.json",
  "framework": "vite",
  "buildCommand": "npm run build",
  "outputDirectory": "dist",
  "rewrites": [
    {"source": "/api/:path*", "destination": "https://YOUR_BACKEND_DOMAIN/api/:path*"},
    {"source": "/admin/:path*", "destination": "/index.html"},
    {"source": "/admin", "destination": "/index.html"}
  ]
}
```

Save, commit and push the changed frontend config to GitHub.

1. In Vercel click Add New Project → import the **same repository** again (or update your existing frontend project's root directory).
2. Set **Root Directory = frontend**.
3. Use the following settings:

| Setting | Value |
| --- | --- |
| Framework | Vite |
| Root Directory | frontend |
| Node.js | 24.x |
| Install Command | npm install |
| Build Command | npm run build |
| Output Directory | dist |

4. Deploy and copy the real frontend production URL. No frontend secrets/environment variables are needed.
5. Return to the **backend Vercel project → Settings → Environment Variables**, set PUBLIC_ORIGIN to the actual frontend HTTPS origin (without /admin or a trailing slash), and redeploy the backend.
6. Confirm the backend project is reachable publicly and does not have an authentication/protection wall blocking the frontend rewrite. The admin stays protected by its own password/session.

### Check your deployment

- `https://YOUR_FRONTEND_DOMAIN/` → portfolio.
- `https://YOUR_FRONTEND_DOMAIN/admin` → admin login (also after refresh).
- `https://YOUR_FRONTEND_DOMAIN/api/health` → backend through the rewrite.
- Sign in with your backend environment credentials. Upload an image and save a project; refresh the website and check that the first image is its cover.
- Download the seeded resume and try replacing it through admin.

Why rewrite? The frontend and API share one browser origin, even though the backend is deployed separately. HttpOnly, Secure, SameSite cookies work without relying on cross-site cookies or permissive CORS. Use the production frontend domain consistently, not a random preview URL. For preview admin use, configure a separate backend/environment with the matching allowed origin.

If health returns 503, check Vercel backend runtime logs, Atlas URI and network access. If health works on the backend but not through the frontend, check the frontend rewrite domain and backend deployment protection. If login says origin not allowed, update backend PUBLIC_ORIGIN and redeploy.

## 6. Admin and file uploads

1. Open /admin on your frontend. Projects → Add → enter details → add images → publish → Save changes.
2. The first image is the cover; reorder using arrows. Click a public card image to view all screenshots.
3. Templates → Add → upload ZIP and images → Save changes. External ZIP URL is optional and useful if the ZIP is too large.
4. Resume → Replace PDF → Save changes. Both website resume links use the new PDF.
5. Media Library protects referenced files from deletion. Remove references and save before deleting an unwanted asset.

Vercel's default function request and non-streamed response limits are 4.5 MB; this project deliberately sets image, ZIP and PDF uploads to **4 MiB per file** to stay under those limits. Each project/template supports up to 12 images. For a bigger template, upload the ZIP to an authorized file host and enter a public external ZIP URL in admin. Remove credentials and private files before uploading or sharing. Uploaded asset URLs are publicly accessible if known, even before the card is published.

## 7. Tests

Run from backend:

```cmd
npm test
```

The SQLite API integration and the locally simulated serverless entry tests pass. They check database persistence, secure admin cookies, protected CRUD, rewritten route and query handling, upload limits, cover ordering, downloads, external ZIP link, publication/draft handling, media deletion and logout.
Frontend source compiled successfully with the exact React/Vite packages listed in frontend/package.json using Node.js 24. No live Vercel deployment or live Atlas connection has been tested; these require your actual account/domain and database credentials. No real secrets are included in this ZIP.

## Official Vercel references

- https://vercel.com/docs/monorepos
- https://vercel.com/docs/frameworks/frontend/vite
- https://vercel.com/docs/routing/rewrites
- https://vercel.com/docs/functions/runtimes/node-js
- https://vercel.com/docs/functions/limitations
- https://vercel.com/docs/functions/runtimes/node-js/node-js-versions
