# COMMON V11 portable source

COMMON is a student portal with tools, games, campus resources and role-based screens. This snapshot includes work in progress. Version 11.0.0 labels the portable package, not a published release.

## Start on Windows 11

Extract the ZIP with **Extract All** into a short local path. In VS Code choose File → Open Folder and select the inner COMMON-V11-PORTABLE folder containing package.json. Open Terminal → New Terminal in PowerShell. Install Node.js 24.x with npm first. Git for Windows is only needed for version control.

```powershell
node --version
npm --version
npm ci
npm run check
npm run dev
```

Visit http://127.0.0.1:4173/ and leave the terminal open. Use Ctrl+C to stop. Save edits and refresh manually. No framework, build, Docker, database or application environment variables are needed. The development server uses Node built-ins and listens only on loopback.

## Where to work

- dist/index.html and dist/core.js start the static HTML, CSS and JavaScript application. Edit dist directly. Never clean it as generated output.
- dist/assets holds fonts, licenses and images. Keep exact filename case.
- dist/sw.js and manifest.webmanifest support offline features. The existing V10 cache list omits some V11 files including avatar.js, interface.css and placements.css. Check offline behavior separately.
- scripts contains the local server and checker. npm run check examines static references, IDs, JS syntax and configuration. It does not execute the historical test suites.
- tests and root *.test.mjs contain original checks. notes, review and root Markdown files preserve development context. See EXPORT_REPORT.md for QA paths and limitations.
- SOURCE_MANIFEST.md records the snapshot. CHECKSUMS.sha256 covers every other file as exported. Edits will change hashes.

## Private repository

Use this folder as the new repository root. Preserve hidden files, package-lock.json and all of dist. After initializing Git, inspect `git status --short --untracked-files=all` before committing. There is no inherited remote or history. Keep credentials outside browser code. See DEPLOYMENT.md for Vercel Other with dist output.

## Troubleshooting

If PowerShell blocks npm.ps1 use npm.cmd in place of npm. If the port is busy run `$env:PORT = '4174'` and restart. Use the URL printed in the terminal. If the page looks stale try a fresh browser profile. Clearing site storage can delete saved data. Opening index.html directly via file:// can break module loading.

Browser data and sessions are specific to each origin and are not part of this export. Local role screens do not provide server-side authorization. A private repository alone does not restrict access to a deployment.
