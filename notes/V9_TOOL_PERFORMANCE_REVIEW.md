# V9 tools / performance source review

Source snapshot: 15 December 2026. Read-only review of `dist`, apart from the concrete tools-only user-content translation fix described below. This is source and asset measurement, not measured Core Web Vitals, a browser compatibility certification, a penetration test or a backend audit.

## Actual sizes

Raw bytes are filesystem sizes. Gzip is a reproducible level-9 per-file estimate, not a claim about the host's real response compression or a cold browser waterfall.

| Asset group | Files | Raw | Estimated gzip |
|---|---:|---:|---:|
| Initial static JavaScript | 13 | 186,929 B (182.5 KiB) | 61,924 B (60.5 KiB) |
| Initial stylesheets | 8 | 150,167 B (146.6 KiB) | 36,286 B (35.4 KiB) |
| Initial HTML | 1 | 1,825 B (1.8 KiB) | 849 B (0.8 KiB) |
| Tools route (incremental) | 4 | 162,790 B (159.0 KiB) | 45,943 B (44.9 KiB) |
| Games route (incremental) | 4 | 143,264 B (139.9 KiB) | 38,718 B (37.8 KiB) |
| Additional language dictionaries (lazy) | 4 | 201,985 B (197.3 KiB) | 49,470 B (48.3 KiB) |
| Offline pack (unique resources) | 50 | 1,353,713 B (1322.0 KiB) | 420,548 B (410.7 KiB) |

The English shell's HTML + initial static JS + initial CSS total **338,921 B (331.0 KiB) raw / 99,059 B (96.7 KiB) estimated gzip**. The optional mascot adds **83,500 B (81.5 KiB)** when rendered: one local WebP, 640 × 640; 1 frame. It is a static sprite sheet animated with CSS, not a video or animated image. There are **0 downloaded font files** and no `@font-face` or external font stylesheet imports found. Text uses installed/system font fallback; Telugu/Hindi glyph availability therefore depends on the device font stack.

The scientific workspace adds no third-party package. Tool and game engines/styles are route-loaded. Additional feature/shell/community/discovery dictionaries are imported when a non-English language is selected, rather than inflating the initial English route. The core language dictionary is part of the initial module graph.

## No-video check

- Production app modules: **0 video, audio-element or iframe player construction paths found**. No MP4/WebM/audio resource assets exist in the production pack. YouTube/Instagram/WhatsApp destinations remain external links.
- `experience.js` retains a deliberate, opt-in approximately 250 ms synthesized notification chime. It uses an oscillator after user activation, with zero audio-file download. This is distinct from video/media playback.
- Temporary responsive harness `dist/__qa.html`: **currently present**. If present for root QA, it contains a same-origin iframe and must be removed/excluded before publication. It is not referenced by the app or offline pack.

## Offline coverage

- Service worker and `core.js` offline lists: **identical**.
- Listed resources missing on disk: **0**.
- `scientific-engine.js`, `scientific-ui.js`, `locale-features.js` and `locale-shell.js` are included in the current offline lists.
- Pack is explicitly installed on request. Fetch handling is limited to known same-origin GET paths; external destinations are not cached. Cache writes reject failed or redirected off-origin/out-of-list responses.
- `./` and `./index.html` are separate cache keys backed by the same HTML file; the table counts that filesystem content once. Installation currently fetches listed resources sequentially. Network-first access falls back only when the network fetch fails, so weak connectivity can still delay access before cache fallback. These are follow-up performance opportunities, not missing cached assets.

## Translation review

The root's latest `watchTranslations` change now skips observer work in English, filters its own translated mutations and scopes translation to affected mutation roots. Numeric-only timer changes no longer require repeated whole-document scans. A full pass remains appropriate on a deliberate language switch.

Scientific input, expressions, results, function symbols and table values are explicitly excluded from translation. Option values are preserved separately from their translated labels by the root i18n layer. Core + feature dictionary checks found **zero English keys unexpectedly changed by the reverse lookup**.

A concrete tools-only defect was fixed during this review: rendered task text, random-picker results, selected filenames and user-entered expense names could previously be changed if the user's text exactly matched an interface translation key. These outputs now carry translation-exclusion markers. Random-picker instructional copy stays translatable until an actual user option is selected. Expense result headings remain translatable; custom participant names are protected. The original 138 numerical/integration tests still pass after this fix. Root browser QA should confirm a task or expense participant literally named `Home` remains `Home` after a Telugu/Hindi switch.

The dictionary supplies interface translations, not automatic translation of arbitrary user/client content. Dynamic sentences assembled from multiple values can still fall back to English where a matching message is not supplied. Do not advertise universally complete translation of all future content.

## Obvious resource / script risks checked

- Source inspection found no dynamic JavaScript execution in the numerical engine and no external runtime script imports/remote font imports in the app. API/backend services and Google ad serving remain unconnected.
- User expressions are parsed by a bounded whitelist grammar. History and result HTML are escaped. Key limits include 1,200 characters, 512 tokens and 48 nested operations.
- External promotion/directory destinations are normalised to HTTPS and reject credentials; internal ad links use a limited route grammar. This reduces script-URL injection, but does not establish that an external destination is trustworthy.
- Ad image input is restricted to PNG/JPEG/WebP, signature-checked, decoded and resized; original uploads have a 1 MB cap and decoded size checks, and stored image data is bounded to 256 KiB. SVG/GIF/video payloads do not enter that upload path.
- Existing file tools keep 15 MB / 24 MP input and 4,096 px / 16 MP output limits. Codec parsing occurs inside the browser before dimensions can be inspected; these are practical safeguards, not proof against every malformed image.
- Frontend sessions and local role guards are not server authentication or database authorisation. They cannot be presented as protection for a future backend. Hosting response headers/CSP and backend controls were not assessed by this local source review.

## Remaining release checks

1. Remove the temporary QA harness before publishing.
2. Use root's live checks for responsive layout, language switching, download/crop selection, focus/history, cursor and route restoration.
3. Confirm real host gzip/Brotli and cache headers. The table above is not a network measurement.
4. Keep translated user names/notes and mathematical expressions excluded from the DOM translator as new components are added.
