# Portfolio Studio 4.1 — Responsive & Portfolio Factory update

This upgrade preserves your 4.0 public portfolio, admin content, 50 themes, career and business workspaces, AI tools and existing database. Separate portfolio websites are stored in the existing new-record storage namespace using the immutable URL slug as their unique ID. No paid AI service or new mandatory environment variable is used.

## 1. Local run

From the extracted project, with Node.js 24.x:

Terminal 1:
```powershell
cd backend
npm install
# Only if you do not have an existing .env:
Copy-Item .env.example .env
notepad .env
npm run dev
```
Use your actual existing ADMIN_EMAIL and ADMIN_PASSWORD (minimum 12 characters). Local DB_PROVIDER=sqlite, COOKIE_SECURE=false and, if configured, PUBLIC_ORIGIN=http://localhost:5173. Keep old database and identity encryption keys. 
Terminal 2:
```powershell
cd frontend
npm install
npm run dev
```
Main portfolio http://localhost:5173; admin /admin; client /client; /api/health is the connectivity check.

## 2. Create an independent portfolio

1. Sign in as the owner or an admin. Open **Portfolio Factory** in the sidebar or dashboard quick actions.
2. **Create portfolio**. Fill the full name and professional role. Brand, headline, availability, location and introduction are optional. Slug is automatically suggested from the name; use a unique lowercase slug such as rahul-sharma. Slug cannot be changed after creating. The existing Chirag homepage never changes when adding a portfolio.
3. Add real profile photo/logo (public URL or admin upload), skills, projects (description/stack/image/live/repository), work experience, education, services, certificates, optional custom sections, contact details, resume link or PDF, social links and SEO data. Do not use private links or sensitive personal details without the user's permission. Public upload links can be accessed by anyone who has the URL, even before the website is published.
4. **Design & themes** offers all 50 existing palette presets, three hero layouts, dark/light, font, customizable colors/radius, section visibility.
5. Use the live draft preview, select Desktop/Tablet/Mobile, or click Preview to expand. In a narrow viewport the preview is bounded to available screen width.
6. **Save draft** stores changes privately; it does not alter an already published website. Then **Publish website** and confirm. The URL is `https://YOUR-FRONTEND/portfolio/rahul-sharma`. Copy link or Live site from the editor/card. Unpublish removes public access but retains the saved draft. Delete permanently removes the record and its published page; export first if needed.
7. **Download HTML** produces a complete standalone responsive static HTML document, using the current draft and matching public design. It can be opened directly in a browser or hosted elsewhere. Linked images/resume and external social URLs still require their public hosts; the download is not a separate backend, admin system or React code ZIP. The user may edit the HTML themselves. No payment or custom-domain provisioning is performed.

## 3. Handover to a user who should edit the portfolio

- Business workspace → Clients → Add record. Save a client record for the person.
- Owner → Access & security → Create account. Enter an unique, valid email; Role = client; select the client; password of 12–128 characters. Authenticator is optional and no key is needed for password-only accounts.
- In Portfolio Factory → Edit → Profile → Client handover, select that client; toggle **Allow this client to edit and publish** if you intend to delegate control. Save draft (assignment applies immediately to the private account).
- User signs in at /client with the credentials you share privately. Opens **My portfolios**. Linked portfolio(s) only. Read-only clients can view/preview/export their assigned saved draft. When editing is allowed, they can save, publish, unpublish and export; they cannot change the assignment, create/delete other sites, view other clients or access main admin.
- To remove editing, turn off Allow this client to edit and publish and save; to remove access, unassign/reassign or revoke the account. Public website remains until unpublished/deleted.
- Multiple clients can have different portfolio records; default limit is 500 portfolio records. A single deployment and origin serves these unique URLs. A standalone exported website is static. Custom domain, separate production backend/admin per user, automatic payments and separate email service are not included.

## 4. Access & security troubleshooting

New setup endpoint GET /api/admin/next/accounts/setup (authenticated as Owner) returns safe account metadata, available clients and a boolean indicating if account MFA is configured. API errors preserve HTTP status and a specific message. Reworked dialogs show loading, refresh/retry and validation. Malformed JSON payloads no longer crash account creation; client selection is validated, emails normalized, duplicates rejected atomically, password rules explicit, secrets redacted. The serverless body handler accepts parsed JSON even when no request stream is available. Owner-only authorization and existing password hashing, scoped cookies, rate limits and optional MFA remain enforced.

If your Vercel site still reports an error after updating:
1. Deploy the **backend first**, ensure it uses the same live MongoDB and existing credentials. Then deploy frontend.
2. Visit /api/health from the frontend origin. Check both Vercel deployment logs (latest 4.1) and frontend/vercel.json rewrite destinations.
3. Confirm PUBLIC_ORIGIN exactly equals the live HTTPS frontend origin, with no path. Check DB_PROVIDER=mongodb and MONGODB_URI/MONGODB_DB.
4. Sign out, refresh and sign back in as the configured owner. For a client login, create the client record before creating their account.
5. For 2FA only, configure ACCOUNT_MFA_KEY with a stable 32-byte base64 key. Do not turn on optional 2FA if not needed.
6. Role restrictions are intentional; additional administrator and editor accounts cannot create/revoke other accounts. If an error persists, inspect DevTools Network for HTTP status and sanitized server message, and Vercel function logs. Never share credentials/OTP/authenticator secrets.

The user's reported exact live error could not be inspected because no live server logs or authenticated session were supplied. Local account flow and rewritten serverless routes are covered by automated regression tests.

## 5. Responsive changes

- Drawer navigation for tablets and mobile (up to 1024px), fixed sidebar header/footer and scrollable scrollbar-hidden menu.
- Responsive admin body, toolbar, dashboard actions, all form fields, record cards, AI controls, theme galleries and builder previews.
- Public compact menu (including custom links and HR/GitHub shortcuts), flexible hero/skills/project/contact grids, mobile-friendly button sizes; content remains reachable with long names and links.
- Tables and boards scroll inside their panel, not across the page. Dialogs stay bounded by visual viewport including keyboard; save/close actions in scrollable layout. Client workspace and all new independent portfolio layouts are also responsive.
- Browser-specific and physical-device checks are recommended: 320, 375, 768, 1024, 1366, 1920 px, plus landscape. Current runtime has no working Chromium binary; the release was checked with build, CSS structural tests, rendered HTML escaping tests and HTTP/API integration tests, not a new visual browser session. Old 4.0 browser results are not 4.1 browser verification.

## 6. Safe GitHub / Vercel update

Back up your current repo and production MongoDB before merging. Keep deployment values, .git, original .env and live database/media. Do not replace your existing database with bundled demo SQLite. Merge frontend and backend code/package manifests and new documentation. Verify the backend origin in frontend/vercel.json, including the new /portfolio/:slug rewrite. No new database service required. Deploy backend first and frontend second. Factory sitemap lists published portfolios; metadata on live dynamic pages updates client-side, and exported HTML contains static metadata.

Run tests:
```powershell
cd backend
npm install
npm test
cd ../frontend
npm install
npm test
npm run build
```
From repository root, after ensuring secrets and data are ignored:
```powershell
git status
git add frontend backend PORTFOLIO_FACTORY_SETUP.md
git diff --cached --name-only
git commit -m "Responsive studio and portfolio factory 4.1"
git push origin main
```
Use your actual deployment branch. Do not commit .env keys, real SQLite database, node_modules, dist or private documents. Verify /admin, /client, /portfolio/your-slug, /sitemap.xml and /api/health. Public links will work only after updated code is deployed and the individual page is published.
