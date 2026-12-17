# COMMON V2 module contract

Root owns index.html, app.js, styles.css, service worker, manifest, review page, shell/home/auth/ads/footer and publishing. Feature agents own their assigned modules and CSS only. New implementation stays buildless with native ES modules.

## Modules

- tools.js: `export function render(ctx)` returns HTML string. `export function mount(ctx)` binds events, returns optional cleanup. Routes `tools`, `tool`, `plan`; ctx.id is tool ID after `tool/`.
- games.js: same render/mount; routes `play`, `game`; ctx.id game ID.
- community.js: same render/mount; routes `campus`, `education`, `roadmap`, `you`; ctx.id for detail. Handle own tabs/detail in module state if easier.
- Tools data: `export const toolCatalog = [...]` in tools-data.js. Fields id, title, description, category (Calculate/Files/Images/Plan/More), subgroup, access (guest/member), status (ready/planned/deferred), icon, color. Attendance/grades deferred.
- Games data: `export const gameCatalog = [...]` in games-data.js. Fields id,title,description,players (text),mode (solo/local/online),access,status (ready/planned),tags array,color.

## Context provided by app.js

`ctx.route`, `ctx.id`, `ctx.root` (#page DOM element), `ctx.state` (access: guest/member/verified, campus, profile {name}, prefs {theme:light/dark/system,reduceMotion:boolean,pointer:boolean,dataSaver:boolean}).

Functions: `esc(value)`, `icon(name)` svg, `read(key,fallback)`, `save(key,value)` JSON localStorage with common-v2 prefix; `navigate('tool/percentage')`, `rerender()` (retain scroll), `toast(message)`, `can(level)`.

`requireAccess(level,onAllowed,label)` immediately calls callback if allowed, otherwise opens account flow and returns false. Use BEFORE selecting a restricted file or starting gated work. UI gates are labelled demo, no real credentials.

`modal(title,html,onMount?)` opens accessible native dialog, passes dialog DOM to callback, returns dialog. `closeModal()`.

`toggleSaved(type,id,title)` returns new boolean state; `isSaved(type,id)` boolean. Saved array is `read('saved',[])`, objects {type,id,title,date}. Types tool/game/event/roadmap/resource.

`record(type,id,title)` stores bounded local activity, no private field/file contents.

`setPrefs(patch)` updates preferences/theme; `getOfflineStatus()` Promise of {supported,installed,bytes}; `installOffline()` Promise; `clearOffline()` Promise. Render actual pending state and refresh when resolved.

`sponsor(kind='inline')` returns labelled demo sponsor HTML; root delegates its interactions. Kind inline gives a compact sponsor card, banner a wider one. No real advertisers or paid links.

## Shared CSS

Root variables: --bg, --surface, --surface-2, --ink, --muted, --line, --lime (#DEFF7A), --coral (#FF795F), --lilac (#DCCFFF), --shadow, --radius. Dark theme changes neutral vars; brand accents retain dark ink text. Root utility classes: .eyebrow, .page-heading, .section-heading, .button (.secondary,.lime,.ghost,.small), .chip (.active), .badge, .muted, .card, .empty, .field, .field-label, .input, .pill, .grid-2, .grid-3, .section, .icon. Agents may own prefixed additional CSS.

Use readable body16 / label14 / secondary12 minimum. 44px touch controls. No arrows on buttons or links. Do not replace the native cursor or scroll physics. CSS reduced motion works globally. Empty/error states required. All user text escaped. No external scripts/fonts. No fake online outcomes or fake files. Do not add backend, admin pages or trackers.

Shell handles header, mobile navigation, login/welcome, footer, toasts, modal, sponsor carousel, desktop sponsor side rails. On game/tool routes rails are outside content with clear separation; no banner mixed with controls. For mobile only a related-content sponsor below the work.

Root uses event delegation for [data-nav] and [data-sponsor], so internal links can use `<a href="#tools" data-nav="tools">...`. Prefer real button for actions. All external resource links target=_blank rel=noopener.
