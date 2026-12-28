# Portfolio Studio — Sidebar & Popup UI upgrade

This is a frontend-only upgrade to the existing Portfolio Studio 2.0 project.
The backend source, routes, deployment configuration, and seeded portfolio data
are unchanged.

## What's new
- The sidebar logo/name and bottom actions stay fixed. Only the menu scrolls,
  with its scrollbar hidden. Keyboard navigation and touch scrolling still work.
- Appearance Studio subtabs wrap instead of showing a horizontal scrollbar.
- A shared, accessible dialog system provides theme-aware backgrounds, smooth
  entry animations, blur, focus restoration, Escape and backdrop dismissal.
- Resume/certificate previews, project galleries, AI assistant, contact QR
  card, AI results, admin drafts, navigation drawers and confirmation dialogs
  use the updated UI. Confirmations keep destructive actions opt-in.
- Success/error notifications are styled toasts.
- Responsive dialog bounds adapt to the viewport; content scrolls independently
  where needed. Native file pickers, permissions and browser leave-page warnings
  remain browser-controlled.

## Update your existing GitHub/Vercel project
1. Extract the ZIP. Make a backup of your local repository.
2. Copy the files under `chirag-portfolio-vercel/frontend/src/` into the
   matching `frontend/src/` of your existing repository, replacing matching
   files and keeping new files. Do **not** replace your live database or
   environment variables. If you made newer custom source-code edits, merge
   them instead of blindly replacing files.
3. In your frontend folder run `npm install` (if needed) and `npm run build`.
4. From the repository root:
   ```bash
   git add frontend/src
   git commit -m "Improve sidebar and responsive portfolio popups"
   git push origin main
   ```
   Use your actual deployment branch if it is not main.
5. If your Vercel project is connected to this branch, wait for its deployment.
   Verify the sidebar and dialogs in the live admin and public site.

No new paid AI or third-party UI service, secret or environment variable is
required. Native browser PDF preview and voice capabilities depend on browser
support; the document open/download actions remain available.
