# Chirag AI Portfolio Studio 4.0 — Career & Business Edition

This upgrade builds on the 50-theme Portfolio Studio and the responsive
sidebar/popup update. It does not change your saved portfolio identity, reset
your database, require a paid AI API, or deploy anything automatically.

## What's included

| Area | Working modules |
|---|---|
| Visual site builder | Custom pages and reorderable content blocks, draft preview, header/footer layout and links, scheduled publishing, announcement banners, welcome popup, maintenance mode, public feature/motion controls, custom forms, services/pricing, testimonials, project case studies, theme import/export, additional system font options |
| Public experience | Existing 50 themes and chatbot, interactive CSS perspective/tilt, career timeline, command palette (Ctrl/⌘+K), whitelisted terminal commands, case-study viewers, developer overview, public GitHub repository explorer, career AI lab |
| Career workspace | Job applications, board and status tracking, recruiter contacts/feedback, interview and calendar records, resume text/link versions, question bank, searchable records, CSV export |
| Business workspace | Clients, project progress, quotation/proposal/invoice drafts and printable PDF via browser Print, tax/total calculation, quote→invoice conversion, consultation/booking requests, appointment calendar, support tickets, visitor feedback, custom form submissions |
| Client portal | Owner-created client accounts, separate client session cookies, client-scoped sent quotes/invoices/projects/appointments/proposals, support ticket creation, client-visible progress and replies |
| Security | Configured owner (Super Admin), additional admin/editor/client accounts, server-enforced role checks, salted scrypt account passwords, optional time-based authenticator codes, revocable account sessions, private activity log |
| Analytics & integrations | Aggregate anonymous event counts, device/browser, country if the hosting header is available, project interactions, resume interactions, click categories, page-load buckets, CSV exports, SEO checklist, link audit, dynamic sitemap/RSS, calendar links and ICS export, installable PWA, optional SMTP notifications and opt-in web push |

### Free AI options

The ten new tools are **structured local helpers**, designed to work without
a paid model: interview questions, keyword/rubric answer feedback, career
roadmap, project brief, endpoint documentation draft, static code pattern
review, factual resume draft, cover letter, portfolio checklist, and theme
suggestion (including explicit hex colors from a prompt). The score is not a
verified interview or ATS grade. The reviewer does not execute code or replace
a security audit. The output is editable and can be copied, exported or
printed to PDF. Admin can optionally use the existing locally installed Ollama
model for supported generators; browser access and local model configuration
are required. Do not paste secrets into generation tools. No paid AI model is
automatically invoked.

### Forms, privacy and accounts

In the admin select **Visual site builder → Features & motion / Custom form /
Services & testimonials** to control the public tools. Website drafts are
published by the existing top-bar Save changes; career and business records
save immediately to separate SQLite/MongoDB record storage and are never
included in the public portfolio API. Backup/history supports the advanced
website settings; private record lists can be exported individually as CSV.
Use real prices before publishing a price: default services say **Quote on
request**. Booking is a requested date/time, not a reservation or payment.
Testimonials require publication permission from feedback submitters and
an owner's approval before adding them to the website draft. Confirm accuracy
and consent before publishing manually entered testimonials.

Create a client under **Business workspace → Clients**, then owner creates
a linked client account under **Access & security → Create account** using a
strong unique initial password. Give credentials privately and open /client.
Assign projects, quotes, invoices and tickets to the client. Draft quotes,
invoices and proposals are not visible to the client. Revoke account access
when no longer needed. There is no payment processing or tax filing; invoices
are editable drafts and print-to-PDF documents, not legal/accounting advice.

Editor is limited to editorial content and cannot access the private career,
business, identity, media list, analytics, inbox, accounts or history APIs.
Admin can manage content and business records but not owner-only accounts or
identity vault. The configured owner keeps full access. Existing sessions have
their previous expiry; sign out and back in after securing an account.

## Optional authenticator setup

Set ADMIN_TOTP_SECRET to a random base32 key for the configured owner:
```bash
node -e "const a='ABCDEFGHIJKLMNOPQRSTUVWXYZ234567'; console.log(Array.from(require('crypto').randomBytes(32),x=>a[x&31]).join(''))"
```
Add this key manually as a time-based account in an authenticator app
(6 digits, 30 seconds). Keep the key private. Set it in the backend environment,
not in source code. Test on a local/staging owner first so you are not locked
out. Subsequent owner login needs the current code; existing sessions expire
normally. Additional accounts can have optional TOTP configured during account
creation. Set ACCOUNT_MFA_KEY to a stable 32-byte base64 key first:
`node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"`.
It encrypts per-account TOTP keys at rest; keep it private and backed up, and
do not rotate it without re-enrolling those accounts. Do not share setup keys
except securely with the actual account user.

## Optional real integrations

- **Email:** set SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASSWORD, SMTP_FROM and
  SMTP_TO in the backend environment. Only after configuring a working SMTP
  provider will new public inquiry/booking/feedback/custom form notifications
  send. Submissions still save without SMTP or if delivery fails. Provider
  limits and deployment network support vary.
- **Push:** run in the backend folder:
  ```bash
  npx web-push generate-vapid-keys
  ```
  Set VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY and VAPID_SUBJECT (e.g. your actual
  mailto address). Enable opt-in Web push from Visual site builder, publish,
  then visitors voluntarily subscribe on a supported HTTPS browser.
  Smart integrations sends only after a confirmation. A provider/browser may
  impose limits. Do not publish unwanted marketing or private information.
- **GitHub:** visitor clicks Load repositories; reads public repository data
  from GitHub, subject to anonymous API limits. No private contributions.
- **Calendar:** records can open a prefilled Google Calendar event or download
  an ICS file in IST. These are explicit calendar actions, **not OAuth sync**.
- **PWA:** supported browsers can install the public site. The service worker
  caches public static assets and an offline shell, not private records or
  API responses. If offline, published fallback content is shown.
- **SEO:** use /sitemap.xml and /rss.xml; set PUBLIC_ORIGIN to your actual
  deployed frontend URL for correct canonical URLs. SEO checklist is not
  a Google ranking.
- **Analytics:** country-level data only when Vercel supplies a country code.
  No precise addresses, no text inputs or raw keystrokes are collected.
  Click and performance events are aggregate categories/buckets. The link
  audit verifies internal or CORS-permitted HEAD requests; other external
  URLs are marked unverified, not falsely reported as working. It is not
  continuous external uptime monitoring.

## Upgrade your current GitHub/Vercel project

1. Back up your local repo and production database. Do not copy the bundled
   seed SQLite file over your existing database. Keep .env, production
   MongoDB URI, Vercel environment values, identity encryption key and uploads.
2. Extract this archive. Merge the updated frontend and backend code into
   your current repo. Both projects need the new sources and package manifests.
   The existing frontend/vercel.json backend URL is retained; verify it still
   points to your backend before pushing. Keep your actual deployed URL if
   you changed it previously.
3. Install dependencies locally and run the tests:
   ```bash
   cd backend
   npm install
   npm test
   cd ../frontend
   npm install
   npm test
   npm run build
   ```
4. From the root, inspect `git status`. Make sure no .env, secret keys, node_modules,
   real databases, or test data are included. Stage the updated source and
   configuration, excluding your private DB:
   ```bash
   git add frontend/src frontend/public frontend/tests frontend/index.html frontend/vite.config.js frontend/vercel.json frontend/package.json frontend/package-lock.json
   git add backend/config backend/controllers backend/middleware backend/models backend/next backend/routes backend/seed backend/tests backend/package.json backend/package-lock.json backend/.env.example
   git add CAREER_BUSINESS_SETUP.md
   git commit -m "Upgrade portfolio to career and business studio 4.0"
   git push origin main
   ```
   Use your actual deployment branch. If Vercel frontend/backend are separate
   projects, deploy **backend first**; this update adds new private record
   storage, authentication/session metadata and advanced public settings.
   SQLite/MongoDB storage is initialized without overwriting old portfolio
   sections. Verify the actual backend and frontend URLs and auth flow.
5. Open /admin and use the new menu sections. Start with Visual site builder,
   Career workspace, Business workspace and Career AI lab. Publish website
   settings using Save changes; private workspace records use Save record.
6. For optional services, configure and test the actual environment.
   No live credentials or active integrations are included in this ZIP.

## Testing scope

Automated backend tests use temporary SQLite databases and the serverless
adapter, including account authorization, client isolation, TOTP, scheduled
page visibility, record validation, public submissions and analytics. Frontend
tests cover local helpers, calendar exports, theme catalog and old AI tools.
Production build and local browser checks verify the main flows. Actual
MongoDB/Vercel deployment, email delivery and push delivery require your own
environment and were not connected to your live account.
