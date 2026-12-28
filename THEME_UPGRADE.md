# Appearance Studio — 50 themes

The existing four themes (Bento, Minimal, Futuristic, Terminal) are retained.
The new catalog contains 50 unique design presets in ten categories, five per
category: Modern, Minimal, Technology, Developer, Business, Editorial,
Creative, Nature, Luxury and Retro.

## Use the themes
1. Sign in to `/admin` and open **Appearance studio → Theme**.
2. Search the theme name, select a style or filter on dark/light mode. The
   inline gallery has eight items per page. **Browse all** opens the larger
   gallery. The current draft is shown above the search field.
3. Choose a theme to change the draft's palette, default mode, font, corner
   radius and layout. Watch the live desktop/tablet/mobile preview update.
   On a narrower screen, use **View live draft** to jump to the preview.
4. Adjust the four color fields manually or open the **Layout** tab to edit
   font, width, radius and scale. Your logo, name, uploaded media, content,
   navigation, AI features and custom CSS are preserved. Existing custom CSS
   can override a preset's visual details.
5. Click **Save changes** to publish. The selected theme persists in the
   existing appearance record; history and backup work as before.

No paid packages, API keys, database migrations or new hosting services are
required. Your previous branding and popup/sidebar improvements remain intact.
The existing four theme IDs remain valid. Each new theme has a palette,
typography, roundedness, layout, background pattern and family styling; themes
are presets on the same portfolio structure, not 50 separate websites.

## Update an existing GitHub/Vercel repository
Make a backup of your repository first. Extract the ZIP and copy/merge:
- `frontend/src/` into the existing frontend source directory
- `backend/models/studio.js`
- `backend/seed/themeIds.js`
- optionally, the new theme tests in each project's `tests/` directory

Keep your existing environment variables and live database. In particular,
**update the backend too**: the older backend only accepts the original four
theme IDs. If frontend and backend deploy as separate Vercel projects, deploy
the backend first (it still accepts the four original IDs) before the updated
frontend. Do not replace the live database with the archive's seed database.

From the repository root:
```bash
git add frontend/src frontend/tests backend/models/studio.js backend/seed/themeIds.js backend/tests
git commit -m "Add 50 editable portfolio themes and theme gallery"
git push origin main
```

Use the actual deployment branch if it is not main. Wait for both deployments,
then choose and save a theme on the live admin site.

## Automated checks
```bash
cd frontend
npm test
npm run build
cd ../backend
npm test
```

The catalog is defined in `frontend/src/studio/themes.js`. Backend theme
validation uses `backend/seed/themeIds.js`; keep the allowlist in sync when
adding or changing IDs. The backend test rejects unintended or unsafe IDs.
