# Chirag AI Portfolio Studio 2.0

This is an upgraded copy of the supplied portfolio. Existing content editors, uploads, resume/certificate downloads, private education documents, encrypted identity vault and admin session authentication are preserved. The MongoDB database is not reset; new sections are seeded only when absent. The local SQLite copy has been compacted and existing login/session records removed, while its content and public assets are retained. No .env, API secrets, node_modules or Git history included.

## 1. Windows Local setup (Node.js 24)
Open two VS Code terminals from the extracted folder.

**Backend**
```powershell
cd backend
npm ci
Copy-Item .env.example .env
notepad .env
npm run dev
```
Set `ADMIN_EMAIL` to your email and `ADMIN_PASSWORD` to your own strong password (12+ characters). Keep `DB_PROVIDER=sqlite` for local use. For the identity vault, keep your original encryption key if one exists; changing it can make existing encrypted data unreadable.

**Frontend** (second terminal, project root)
```powershell
cd frontend
npm ci
npm run dev
```
Website: http://localhost:5173
Admin: http://localhost:5173/admin

Use the same admin login from your backend .env. There is no default password. When running locally, use either localhost or 127.0.0.1 consistently; same-origin checks apply.

## 2. Admin workflow
- **Appearance Studio:** four design presets (Bento, Minimal, Futuristic, Terminal), dark/light/system, brand text/logo/favicon/hero photo, custom colors, button labels, typography, card radius, width, animation, header/footer, section visibility, menu labels and reordering. Desktop/tablet/mobile draft preview. Custom CSS permits class selectors and a limited set of safe decoration properties.
- **AI Control Center:** public master toggle, individual switches for 15 public and 15 admin features, assistant name/avatar/welcome/default language, automatic open, hourly estimate rate, editable public FAQ, optional opt-in chat logs. Clear shared history when needed.
- **Publishing & features:** event analytics, HR mode, skill map, QR contact card, GitHub integration, inquiry form, templates, services, articles and code snippets. Publish an article and turn on the Articles section from Appearance to display it. Code snippets and FAQ are public. Template item editor supports price label and external purchase/inquiry URL; payment processing is not built in.
- **SEO settings:** title, description, keywords, social image. Client-side metadata applies when JavaScript executes; server-generated/prerendered metadata would be needed for some crawlers.
- **Inquiry inbox:** submissions with consent, keyword suggested classification and email reply drafts. Messages remain admin-only until deleted.
- **Analytics:** aggregate events, not unique visitors or verified conversions. Do Not Track is respected by the visitor UI. Public event counts can be approximate.
- **Backup & history:** export Studio settings JSON; import and review before saving. Ten prior versions per Studio section are retained. Media bytes, account credentials and private identity documents are not included. Backups referencing uploaded images require the original media assets.
- **Save changes** publishes changed sections. Existing admin content editors continue to work; settings are persisted in the existing database.

## 3. AI engines — no paid AI API key
The default tools are local deterministic retrieval, keyword/skill overlap, calculations, drafting templates and checklist analysis. They do not claim to be an LLM or a formal ATS score. Chat replies are grounded in published portfolio data and FAQs rather than inventing facts. Hindi mode accepts common Hindi intents; English facts can remain English, or add Hindi FAQs. Browser speech requires permission and browser support; some speech recognition implementations use the browser provider's service.

Optional:
- Smart search → check **Optional semantic ML model**: Transformers.js downloads a local MiniLM model and computes embeddings in the browser. First load needs an internet connection and may take time.
- OCR reads local images via Tesseract.js (English/Hindi language models). PDF extraction uses PDF.js (first 30 pages, text-based PDF; scanned PDFs need OCR). Image caption/alt-text model is optional via Transformers.js; review generated descriptions. Browser loads libraries from pinned public CDN URLs and model assets from third-party model hosts. Availability, performance, cache and quotas are not guaranteed. Inputs are processed on-device by these model flows.
- Translation uses supported browser on-device Translator APIs. If unsupported for a language pair, the tool shows an explicit message rather than fabricating translation.
- For real generative content in admin, optionally install free Ollama locally, then run (on your own machine):
```powershell
ollama pull qwen2.5:3b
```
Choose the model name in AI settings and the **ollama** engine in AI tools. It connects only to http://127.0.0.1:11434. Configure Ollama origin permission for your local frontend (e.g. `OLLAMA_ORIGINS=http://localhost:5173` or the exact origin used); restart Ollama after the change. HTTPS-hosted sites may be blocked from localhost by browser security. Use the local development frontend for Ollama. No paid API calls; electricity, storage, data and hosting costs/limits still apply.

Public visitors never need to install Ollama. They do not access your private vault or admin tools. Chat transcripts stay in the tab by default; optional chat sharing requires both admin enablement and visitor consent and shows recent shared records for up to 14 days. Do not put credentials, identity details, or confidential data in public content.

## 4. Deploy / update GitHub + Vercel safely
1. Back up your current repository and MongoDB content. Copy these changed source files into your existing repository (keep your .git and original .env separately). Do not upload the SQLite file to Git; .gitignore excludes backend/data.
2. Commit and push your changes with Git. Keep backend and frontend as two separate Vercel projects.
3. In the backend Vercel project use `backend` as root, Node 24, and retain `DB_PROVIDER=mongodb`, `MONGODB_URI`, `MONGODB_DB`, `ADMIN_EMAIL`, `ADMIN_PASSWORD`, `PUBLIC_ORIGIN` (exact public frontend HTTPS URL) and existing `IDENTITY_ENCRYPTION_KEY`. No new mandatory AI key.
4. Deploy backend first. Existing frontend/vercel.json retains the supplied backend rewrite; if your backend URL changes, update the destination there to your own verified Vercel backend.
5. Deploy frontend with root `frontend`, Vite build command `npm run build`, output `dist`. Reuse existing frontend domain to avoid origin mismatch.
6. Visit /api/health, then /admin. New settings are seeded without deleting prior content. Check theme, documents and public/private permissions.

## 5. Verification
```powershell
cd backend
npm test
cd ../frontend
npm test
npm run build
```
Existing storage/auth tests plus new studio settings, privacy, event, history and inbox tests. Browser model downloads, actual MongoDB Atlas connection, third-party GitHub API and Vercel deployment require live services and are not promised by local tests.
