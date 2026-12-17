# COMMON language implementation — v10

## Scope and ownership

This change owns `dist/i18n.js`, `dist/locale-core.js`, `dist/locale-shell.js`, the new
`dist/locale-v10-core.js`, and localization tests. Feature, community and discovery
catalogs are provided by the other copy agent. Root integrates explicit rendering
and script-specific CSS. No backend authentication or server permissions changed.

## Six modes

| ID | Choice | HTML language | Writing |
| --- | --- | --- | --- |
| en | English | en | English |
| te | తెలుగు | te | Natural Telugu script, familiar technical loanwords |
| te-en | తెలుగు + English | te | Telugu script and grammar with English product terms |
| hi | हिन्दी | hi | Natural Devanagari Hindi |
| hi-en | हिन्दी + English | hi | Devanagari Hindi with English product terms |
| te-Latn | Telugu — chat style | te-Latn | Independently authored conversational Roman Telugu |

No mother tongue is inferred from name, college, email or location. The language
picker exposes short example text so the mixed-script and chat choices are clear.

The copy is an editorial draft. It is not represented as native-student validated.
Release review should have Telugu/Hindi readers perform real tasks, describe what
buttons do, and read headings and empty states aloud. Familiar software words such
as PDF, password and tools are preferable to obscure dictionary substitutions.

## Rendering contract

- `prepareLocale(language, sections=['shell'])`: set the rendering default and await
  common catalogs plus page sections. Sections are `features`, `community` and
  `discovery`. English needs no legacy catalog fetch.
- `t(id, params={}, language=current)`: plain text for `textContent`.
- `th(id, params={}, language=current)`: escaped text for trusted HTML templates.
- `translate(text, language=current, context='')`, or `tr(text, context)`: exact whole
  phrase compatibility. No substring translation or automatic transliteration.
- `localizeHTML(html, language=current, context='')`, or `html(html, context)`: localize
  an inert application-authored fragment before insertion. This is **not** an HTML
  sanitizer. Callers must escape user fields before constructing HTML.
- `translateDOM(root, language=current, context='')`: explicit subtree pass after
  rendering or a user language change. Root may be an element, fragment or selector.
- `setMessage(element,id,params)`: update a dynamic semantic status and retain its ID.
- `setText(element,source,context)`: replace an authored status and clear stale message
  IDs, ensuring a later language switch cannot restore an obsolete progress state.
- `applyLanguageMetadata(language)`: update HTML lang and the display-mode attribute.

`watchTranslations()` remains a compatibility setter only. It installs no observer,
timer or document-wide continuous translation pass. There is no translation API call.

## Semantic messages and context

`data-i18n` marks a text-only element; put it on a text span rather than a parent
containing icons or interactive children. `data-i18n-params` is JSON data.
`data-i18n-placeholder`, `data-i18n-title` and `data-i18n-aria-label` mark those specific
attributes. Links, URLs, IDs, input values and selected option values are not translated.

The home hero has `home.hero.lead`, `home.hero.tail`, and `home.hero.body`, authored
together as a coherent thought. Whole-message `home.hero` is also available.
Saved-item headings, bookmark actions, settings changes, local draft saving,
submission and publishing have separate semantic identities.

Parameterized tool/game messages retain counts, mathematical units and user names.
Parameters are inserted once. Prototype properties are ignored. The HTML helper
escapes the entire result and semantic DOM rendering uses textContent.

## Compatibility and state preservation

Legacy catalogs accept both old 3-variant arrays and new 5-variant arrays in the order
`te`, `te-en`, `hi`, `hi-en`, `te-Latn`. Locale-keyed objects use the same IDs. Missing
variants fall back to English; they are not fabricated through transliteration.
Common catalogs register before feature catalogs, and first registration owns shared
legacy phrases so visiting another page cannot change established terminology.
Semantic IDs take precedence over legacy aliases.

Prelocalized HTML persists original authored text by child index in escaped
`data-i18n-originals` attributes and attribute sources in `data-i18n-attrs`. A later
explicit language switch restores the correct original even if two source phrases
had identical translations. Original records are also kept in WeakMaps for live
subtrees. They are bounded by the fragment's own markup, with no background scanning.

Input, textarea, editable user content, SVG/code/pre, `translate=no`, `data-no-translate`,
`.user-content`, and `.ad-user-copy` text stay unchanged. Native option values are
fixed before their visible labels change. This preserves submitted IDs and empty
placeholder values.

## Performance limits stated accurately

Page catalogs load on demand and English avoids loading legacy catalogs. Current
catalog files still contain all five translated variants, so this is page-level lazy
loading, not fully separate per-language network bundles. Splitting those data files
can be a later build step if measurements justify it. No added runtime dependency is
needed for translation. Persisted source metadata increases rendered markup size;
this trades bounded render work for reliable language changes without rerendering
student input or running a continuous observer.

## Verification

- `node --test tests/i18n-v10.test.mjs`: 11 engine/copy/escaping/fresh-shell checks pass. DOM
  verification is delegated to the page-defined browser fixture through CUA; no
  local browser installation or standalone browser engine is required.
- `node --test tests/dynamic-locales-v10.test.mjs`: 4 checks pass using actual
  game-engine moves across all six modes, including turns, captures, bonus moves,
  English word-game data and hostile-status escaping. Live game instructions have
  semantic messages; all static puzzle feedback has exact whole-message aliases.
- The three assigned v9 integration translation tests pass: six-mode validation,
  native option-value preservation, and private text/input invariants.
- `tests/i18n-v10-browser-body.js` exposes `runI18nBrowserChecks(api)` for the root's
  page-defined QA through CUA. It tests six switches, ambiguous translations,
  serialized originals, input/focus/selection/listeners, URLs, technical/user/ad text,
  stale dynamic messages and literal rendering of hostile parameter text.
- Root's browser evidence is the authority for full application layout and workflow
  results. Native copy review remains outstanding and is not replaced by unit tests.

## Research basis

- https://learn.microsoft.com/en-us/globalization/internationalization/contextual-metadata
- https://learn.microsoft.com/en-us/globalization/testing/how-to-perform-internationalization-testing
- https://www.w3.org/International/articles/language-tags/
- https://www.w3.org/International/docs/indic-layout/
- https://support.google.com/accounts/answer/27441?hl=te
- https://support.google.com/accounts/answer/27441?hl=hi
- https://aclanthology.org/2020.lrec-1.294.pdf

The locale style-guide index was read, but its Telugu/Hindi PDF redirects were
inaccessible. No claim is made that those PDFs were inspected.
