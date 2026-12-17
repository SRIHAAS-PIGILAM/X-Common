# COMMON V11 export record

Source /workspace/sites/common-campus on branch main
 
Base commit 5958ac610269add8f9f97e3844d4dc951e2400d4 Update Site source

The working tree contains 91 tracked files, 23 modified and 110 additional untracked files. The package preserves 200 original files byte for byte including all modifications and additions. See SOURCE_MANIFEST.md for every included path. No source fixes or commits were made.

## Scope

Excluded .git/ in full to avoid transferring local history and repository metadata, and .openai/hosting.json because its Sites project binding is specific to the original host. These are the only checkout exclusions. No sibling materials, Git history audit, browser storage, node_modules or caches are part of this export.

The 165 files under dist include 103 current files, 60 comparison files under dist/__v10/ and the check.html and check.js QA pair. The QA script uses the comparison tree, so all were preserved. These QA paths will be served too. There are 127 distinct file contents in dist, with 38 repeated copies retained for path compatibility. Largest original file is dist/locale-features.js at 170,914 bytes. No oversized files, empty deployment files or unexpected asset extensions found.

## Verification in staging

Node 24.24.0 and npm 11.21.3 on Linux. npm generated the lockfile and npm ci succeeded offline. npm run check passed 326 reference checks and 89 JS syntax checks including helper scripts. Static HTML IDs, HTML and CSS links, manifest icons, literal imports, offline lists and avatar filenames were checked with exact case. Also checked module CSS/JS pairs, WebP and WOFF2 signatures. No confirmed missing runtime files. Hash navigation uses core.js. vercel.json parsed with framework null and outputDirectory dist. No remote schema or platform test.

npm run dev served all 165 files with matching bytes. Root, index and query requests succeeded. A missing file returned 404 and two encoded traversal requests returned 403. No browser, visual, Windows, offline, end-to-end, historical test suite or live deployment testing. Generated links, external content and dynamic user data remain unverified. The original service worker pack list predates some V11 assets.

Historical helpers are outside the deployable root. review/review.html and review/responsive.html refer to adjacent icon.svg and index.html, and tests/responsive-v9.html expects adjacent index.html. These files are absent there. Those helpers require staging alongside the site for use. They were preserved without edits.

## Security review

Pattern review found no apparent live secrets, private environment requirements, runtime localhost or workspace dependency. Credential-shaped example.com URLs in v9-ads.test.mjs and v9-integration.test.mjs are negative test fixtures. No .env.example is needed. This is not proof that all possible secrets or vulnerabilities are absent. No server-side authentication or database was bundled.

## Original Git status

M indicates working changes and ?? indicates untracked files.

```text
 M dist/ad-config.js
 M dist/ad-playlist.js
 M dist/ad-studio.css
 M dist/ad-studio.js
 M dist/auth.css
 M dist/auth.js
 M dist/community-l10n.js
 M dist/community.js
 M dist/core.js
 M dist/footer.css
 M dist/footer.js
 M dist/games.js
 M dist/i18n.js
 M dist/icons.js
 M dist/index.html
 M dist/locale-core.js
 M dist/locale-features.js
 M dist/locale-shell.js
 M dist/locale-v10-core.js
 M dist/promotion-rotation.js
 M dist/v10.css
 M dist/v9.css
 M tests/i18n-v10.test.mjs
?? dist/__v10/ad-config.js
?? dist/__v10/ad-playlist.js
?? dist/__v10/ad-studio.css
?? dist/__v10/ad-studio.js
?? dist/__v10/assets/Noto-Font-License.txt
?? dist/__v10/assets/NotoSansDevanagari-Bold.woff2
?? dist/__v10/assets/NotoSansDevanagari-Regular.woff2
?? dist/__v10/assets/NotoSansTelugu-Bold.woff2
?? dist/__v10/assets/NotoSansTelugu-Regular.woff2
?? dist/__v10/assets/common-companion-v10.webp
?? dist/__v10/assets/common-companions.webp
?? dist/__v10/auth.css
?? dist/__v10/auth.js
?? dist/__v10/community-data.js
?? dist/__v10/community-l10n.js
?? dist/__v10/community.css
?? dist/__v10/community.js
?? dist/__v10/core.js
?? dist/__v10/discover-l10n.js
?? dist/__v10/discover.css
?? dist/__v10/discover.js
?? dist/__v10/discovery-data.js
?? dist/__v10/experience.css
?? dist/__v10/experience.js
?? dist/__v10/featured-motion.js
?? dist/__v10/footer.css
?? dist/__v10/footer.js
?? dist/__v10/game-engine-puzzles.js
?? dist/__v10/game-engine-ui.js
?? dist/__v10/games-data.js
?? dist/__v10/games.css
?? dist/__v10/games.js
?? dist/__v10/i18n.js
?? dist/__v10/icon.svg
?? dist/__v10/icons.js
?? dist/__v10/index.html
?? dist/__v10/local-space.js
?? dist/__v10/locale-core.js
?? dist/__v10/locale-features.js
?? dist/__v10/locale-shell.js
?? dist/__v10/locale-v10-core.js
?? dist/__v10/manage.css
?? dist/__v10/manage.js
?? dist/__v10/manifest.webmanifest
?? dist/__v10/partner.css
?? dist/__v10/partner.js
?? dist/__v10/polish.css
?? dist/__v10/promotion-rotation.js
?? dist/__v10/refine.css
?? dist/__v10/scientific-engine.js
?? dist/__v10/scientific-ui.js
?? dist/__v10/shell.css
?? dist/__v10/sw.js
?? dist/__v10/tools-data.js
?? dist/__v10/tools.css
?? dist/__v10/tools.js
?? dist/__v10/trust.css
?? dist/__v10/trust.js
?? dist/__v10/v10.css
?? dist/__v10/v9.css
?? dist/assets/avatars/B01-128.webp
?? dist/assets/avatars/B01-256.webp
?? dist/assets/avatars/B02-128.webp
?? dist/assets/avatars/B02-256.webp
?? dist/assets/avatars/B03-128.webp
?? dist/assets/avatars/B03-256.webp
?? dist/assets/avatars/B04-128.webp
?? dist/assets/avatars/B04-256.webp
?? dist/assets/avatars/B05-128.webp
?? dist/assets/avatars/B05-256.webp
?? dist/assets/avatars/B06-128.webp
?? dist/assets/avatars/B06-256.webp
?? dist/assets/avatars/B07-128.webp
?? dist/assets/avatars/B07-256.webp
?? dist/assets/avatars/B08-128.webp
?? dist/assets/avatars/B08-256.webp
?? dist/assets/avatars/B09-128.webp
?? dist/assets/avatars/B09-256.webp
?? dist/assets/avatars/B10-128.webp
?? dist/assets/avatars/B10-256.webp
?? dist/assets/avatars/G01-128.webp
?? dist/assets/avatars/G01-256.webp
?? dist/assets/avatars/G02-128.webp
?? dist/assets/avatars/G02-256.webp
?? dist/assets/avatars/G03-128.webp
?? dist/assets/avatars/G03-256.webp
?? dist/assets/avatars/G04-128.webp
?? dist/assets/avatars/G04-256.webp
?? dist/assets/avatars/G05-128.webp
?? dist/assets/avatars/G05-256.webp
?? dist/assets/avatars/G06-128.webp
?? dist/assets/avatars/G06-256.webp
?? dist/assets/avatars/G07-128.webp
?? dist/assets/avatars/G07-256.webp
?? dist/assets/avatars/G08-128.webp
?? dist/assets/avatars/G08-256.webp
?? dist/assets/avatars/G09-128.webp
?? dist/assets/avatars/G09-256.webp
?? dist/assets/avatars/G10-128.webp
?? dist/assets/avatars/G10-256.webp
?? dist/avatar.js
?? dist/check.html
?? dist/check.js
?? dist/interface.css
?? dist/placements.css
?? tests/auth-v11.test.mjs
?? tests/browser-v11/check.html
?? tests/browser-v11/check.js
?? tests/i18n-v11.test.mjs
?? tests/placements-v11.test.mjs
```
