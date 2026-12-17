# COMMON V9 — consolidated research ledger

Reviewed on **15 December 2026**. This ledger contains **59 distinct website/documentation domains**, covering **60 primary webpage references**, plus **12 distinct GitHub repositories**. GitHub is counted separately and is not used to inflate the website count. Repeated W3C pages share one website entry; host aliases are grouped under their website domain.

These are actual primary-source page, rules, documentation and README reviews recorded by the working agents. They are **not 59 complete visual browser audits**. The live COMMON interface has its own separate integration review. Failed, blank, JavaScript-shell-only and inaccessible retrievals were excluded. No external videos were viewed or embedded for this implementation.

No third-party framework or game engine was copied into the app. The new production code is local native JavaScript/CSS. Repository licenses were observed where stated; any future code reuse still requires reviewing the exact file's license and attribution obligations.

## Website domains and lessons applied

| # | Domain | Scope | Reviewed page(s) | Pattern / implementation decision |
| --- | --- | --- | --- | --- |
| 1 | `lichess.org` | Games | [Reference](https://lichess.org/) | Distinct play, puzzle and learning entry points; explicit friend/computer modes; accessibility entry Keep solo and same-device play unambiguous, meaningful board labels and keyboard control |
| 2 | `chess.com` | Games | [Reference](https://www.chess.com/) | Quick-play entry alongside a puzzle collection Searchable arcade and direct game entry without a setup funnel |
| 3 | `puzz.link` | Games | [Reference](https://puzz.link/) | Many pencil puzzles under a common interface; local preferences and board-specific checking Shared controls around separate rule engines, local play state |
| 4 | `greenend.org.uk` | Games | [Reference](https://www.chiark.greenend.org.uk/~sgtatham/puzzles/) | Small offline puzzles share a consistent framework and individual rule documentation Uniform pause/restart shell and rules beside the board; no external game embeds |
| 5 | `puzzles-mobile.com` | Games | [Reference](https://www.puzzles-mobile.com/) | Resume, puzzle collections and compact game discovery Search/filter game collection; same-tab state survives navigation |
| 6 | `krazydad.com` | Games | [Reference](https://krazydad.com/) | Daily puzzles, clear online/print paths and puzzle variants Bounded, original generated puzzles; did not reuse copyrighted authored puzzle content |
| 7 | `sudokuwiki.org` | Games | [Reference](https://www.sudokuwiki.org/) | Pencil candidates and strategy/solver assistance Notes, erase, undo, check and individual hints as separate controls |
| 8 | `sudoku.com` | Games | [Reference](https://sudoku.com/how-to-play/sudoku-rules-for-complete-beginners/) | Standard 9 × 9 rules, restart/continue choices, language controls Fixed givens, bold 3 × 3 boundaries and confirmation before discarding a game |
| 9 | `minesweeper.online` | Games | [Reference](https://minesweeper.online/help/gameplay) | Flags, neighbouring counts, chording, safe-cell win condition First-click neighbourhood safety, touch flag mode, optional chord; no unsupported no-guess claim |
| 10 | `papergames.io` | Games | [Reference](https://papergames.io/en/) | Board-game library separates modes and supports several familiar strategy games Dots & Boxes, Reversi and Mancala clearly labelled two-player, same device |
| 11 | `boardgamearena.com` | Games | [Reference](https://en.boardgamearena.com/gamepanel?game=reversi) | Brief game metadata and understandable rules Player count, visible turn and legal moves near the game |
| 12 | `cardgames.io` | Games | [Reference](https://cardgames.io/reversi/) | Highlight legal moves, theme and animation preferences Legal-move markers and reduced-motion-safe board feedback; no imported lobby/network features |
| 13 | `brainbashers.com` | Games | [Reference](https://www.brainbashers.com/sudoku.asp) | Concise objective and difficulty selection with explanatory criteria Accurate rules; unique-solution generation, without claiming calibrated advanced difficulty |
| 14 | `nikoli.co.jp` | Games | [Reference](https://www.nikoli.co.jp/en/puzzles/sudoku/) | Row, column and block rules shown clearly Distinct visual block borders and duplicate detection; no copied puzzle illustrations |
| 15 | `worldothello.org` | Games | [Reference](https://www.worldothello.org/about/about-othello/othello-rules/official-rules/english) | All bracketed lines must flip, pass when no legal move, end when both cannot move Deterministic Reversi legality, forced pass and termination tests |
| 16 | `mathjs.org` | Tools | [Reference](https://mathjs.org/docs/expressions/syntax.html) | Functions, operators, numeric notation, precedence and explicit expression grammar. Original bounded parser. Powers precede a leading sign; implicit multiplication is supported and its precedence is stated. No JavaScript evaluation, assignment, object access or user-defined executable functions. |
| 17 | `geogebra.org` | Tools | [Reference](https://www.geogebra.org/scientific) | Discoverable scientific keys, inverse trig, combinations and statistical functions. Grouped Trigonometry / Powers / Functions keys; ordinary keypad remains visible. |
| 18 | `casio.com` | Tools | [Reference](https://support.casio.com/global/en/calc/manual/fx-570CW_991CW_en/) | Calculator applications, settings and function catalogue organisation. Explicit Calculate / Equations / Statistics / Table modes and a visible angle selection. |
| 19 | `numworks.com` | Tools | [Reference](https://www.numworks.com/calculator/apps/calculation/) | History, convenient toolbox access and differentiating result representations. Local calculation history and decimal/scientific/engineering display. Fraction suggestions are labelled as approximate rather than claimed as symbolic exact results. |
| 20 | `wolframalpha.com` | Tools | [Reference](https://www.wolframalpha.com/examples/mathematics) | Task-oriented examples for discovering mathematical syntax. Three small working expression examples and a function guide. No claim of Wolfram-style CAS or server computation. |
| 21 | `maplesoft.com` | Tools | [Reference](https://www.maplesoft.com/products/MapleCalculator/) | Clear mathematical entry and the scope expected from an advanced calculator. Focused real numerical tools, with actual complex quadratic roots. Camera solving, symbolic derivations and broad complex arithmetic were not added or advertised. |
| 22 | `calculator.net` | Tools | [Reference](https://www.calculator.net/scientific-calculator.html) | Memory, Ans and scientific notation alongside conventional calculator keys. MS / MR / M+ / M− / MC, Ans, EXP entry, edit keys and keyboard submission. |
| 23 | `symbolab.com` | Tools | [Reference](https://www.symbolab.com/solver/scientific-calculator) | Function grouping and deeper math controls without hiding the number pad. Compact groups of twelve function buttons with visible category labels. |
| 24 | `omnicalculator.com` | Tools | [Reference](https://www.omnicalculator.com/math) | Discoverable task categories and explanations of input conventions. Keep task names direct and expose essential numeric conventions near results or in a guide. |
| 25 | `pdf-lib.js.org` | Tools | [Reference](https://pdf-lib.js.org/) | Browser-side PDF creation, loading and page manipulation. Evaluated as a future bounded lazy-loaded PDF dependency. Not installed in this iteration; no fake merge, OCR or Office conversion implementation. |
| 26 | `ilovepdf.com` | Tools | [Reference](https://www.ilovepdf.com/) | Separate organise / optimise / convert tasks instead of an ambiguous file uploader. Retain catalogue subsections and honest availability per operation. |
| 27 | `smallpdf.com` | Tools | [Reference](https://smallpdf.com/) | Popular document tasks, simple individual workflows and related operations. Preserve one clear tool workspace and related next steps. |
| 28 | `pdf24.org` | Tools | [Reference](https://tools.pdf24.org/en/) | Clear distinction between website processing and installed offline tooling. Keep actual local processing claims attached only to implemented local tools. |
| 29 | `squoosh.app` | Tools | [Reference](https://squoosh.app/) | Local image processing, input choice, output size and preview before downloading. Preserve actual before/after output, invalidate old downloads when settings change and avoid automatic uploads. |
| 30 | `photopea.com` | Tools | [Reference](https://www.photopea.com/learn/) | Workspace, selection and transformation controls. Crop now has a real movable window, ratio, crop-size control and horizontal/vertical controls instead of centre crop only. |
| 31 | `linktr.ee` | Discovery | [Reference](https://linktr.ee/) | A creator destination can be a clear outbound link. COMMON cards therefore open the client's chosen URL directly. |
| 32 | `beacons.ai` | Discovery | [Reference](https://beacons.ai/) | Explicit platform identity and short creator value propositions. COMMON retains platform labels but excludes embedded media and unverified audience statistics. |
| 33 | `collabstr.com` | Discovery | [Reference](https://collabstr.com/) | Discovery by platform and interest, with a separate business brief. COMMON uses simple platform tabs and a topic selector. |
| 34 | `passionfroot.me` | Discovery | [Reference](https://www.passionfroot.me/) | Separate campaign planning and public discovery. COMMON's Partner page is separate from the directory. |
| 35 | `contra.com` | Discovery | [Reference](https://contra.com/) | Work-first identity and a concise brief action. Applied to PSY's actual COMMON project and the partnership entry point. |
| 36 | `layers.to` | Discovery | [Reference](https://layers.to/) | Compact category navigation and an identifiable ad label. Applied as restrained chips and a single Sponsored badge on paid cards. |
| 37 | `are.na` | Discovery | [Reference](https://www.are.na/) | Save a useful find without forcing a detailed profile flow. COMMON's Save action is separate from the outbound card link. |
| 38 | `producthunt.com` | Discovery | [Reference](https://www.producthunt.com/) | Name, short value proposition and topic identification. No invented rankings, users or popularity metrics. |
| 39 | `dribbble.com` | Discovery | [Reference](https://dribbble.com/) | Clear separation between discovering work and making an enquiry. COMMON separates Browse and Promote your page. |
| 40 | `lapa.ninja` | Discovery | [Reference](https://www.lapa.ninja/) | Section-based inspiration and focused landing-page hierarchy. Applied to distinct Hero, Directory and Partner sections. |
| 41 | `linear.app` | Discovery | [Reference](https://linear.app/) | Concise copy and deliberate information hierarchy. Reduced nested creator flows and explanatory staging copy. |
| 42 | `framer.com` | Discovery | [Reference](https://www.framer.com/) | Strong project composition with primary and secondary actions. PSY shows one real project with four live destinations. |
| 43 | `savee.com` | Discovery | [Reference](https://savee.com/) | Collection-first discovery and restrained saving controls. Applied to the Saved collection and bookmark actions. |
| 44 | `rauno.me` | Discovery | [Reference](https://rauno.me/) | A small, work-led personal site with an economical contact area. Applied to PSY-only identity and two social destinations. |
| 45 | `brianlovin.com` | Discovery | [Reference](https://brianlovin.com/) | Short identity statement grounded in actual work. PSY avoids fabricated biographies, awards, project counts and results. |
| 46 | `21st.dev` | Shell | [Reference](https://21st.dev/) | Small expressive navigation details; keep product navigation obvious. |
| 47 | `radix-ui.com` | Shell | [Reference](https://www.radix-ui.com/primitives/docs/components/navigation-menu) | Separate navigation link and expandable menu control; keyboard focus behavior. |
| 48 | `shadcn.com` | Shell | [Reference](https://ui.shadcn.com/) | Reusable component/state grouping and compact dashboard controls. |
| 49 | `reactbits.dev` | Shell | [Reference](https://reactbits.dev/) | Restrained decorative motion; no shader or framework dependency added. |
| 50 | `web.dev` | Shell | [Reference](https://web.dev/articles/animations-guide) | Transform/opacity motion, avoid layout animation. |
| 51 | `mozilla.org` | Shell | [Reference](https://developer.mozilla.org/en-US/docs/Web/CSS/scroll-behavior) | Native smooth anchor/programmatic scroll, preserve normal wheel/touch physics. |
| 52 | `w3.org` | Shell | [Reference 1](https://www.w3.org/WAI/ARIA/apg/patterns/carousel/)<br>[Reference 2](https://www.w3.org/International/questions/qa-html-language-declarations) | Visible rotation controls, focus/hover pausing and reduced motion. HTML language declarations; preserve explicitly marked source text. |
| 53 | `carbondesignsystem.com` | Shell | [Reference](https://carbondesignsystem.com/components/tabs/usage/) | Actual separate My space views and distinguish filters from navigation. |
| 54 | `atlassian.design` | Shell | [Reference](https://atlassian.design/components) | Predictable small component families, empty states and role dashboard hierarchy. |
| 55 | `adobe.com` | Shell | [Reference](https://spectrum.adobe.com/page/motion/) | Purposeful motion, directional arrows and reduced-motion settings. |
| 56 | `service.gov.uk` | Shell | [Reference](https://design-system.service.gov.uk/components/footer/) | Footer navigation grouping and persistent legal links. |
| 57 | `digital.gov` | Shell | [Reference](https://designsystem.digital.gov/components/alert/) | Status/error messages that explain real outcomes instead of decorative alerts. |
| 58 | `chrome.com` | Shell | [Reference](https://developer.chrome.com/docs/devtools/accessibility/reference) | DOM/accessible-name and contrast review planning. |
| 59 | `google.com` | Shell | [Reference](https://support.google.com/adsense/answer/1346295?hl=en) | Keep Google units outside custom rotation, avoid deceptive placement. Also reviewed sticky and side-rail guidance in preceding audit. |

## Repository reviews

| # | Repository | Scope | Reviewed pattern / license / reuse decision |
| --- | --- | --- | --- |
| 1 | [gabrielecirulli/2048](https://github.com/gabrielecirulli/2048) | Games | Small local game, independent input/storage concerns and swipe support · MIT displayed in repository. Reviewed architecture/readme only; existing COMMON implementation preserved, no source copied |
| 2 | [robx/pzprjs](https://github.com/robx/pzprjs) | Games | Separate puzzle rules, UI, tests and translation contributions · MIT displayed in repository. Adopted separation of pure rules and DOM UI, no source copied |
| 3 | [robatron/sudoku.js](https://github.com/robatron/sudoku.js) | Games | Generator/solver API, candidate values, uniqueness option · MIT displayed in repository. Own generator/solution counter implemented independently; no puzzle samples or source copied |
| 4 | [josdejong/mathjs](https://github.com/josdejong/mathjs) | Tools | README expression examples, module/function architecture, testing section and licence notes. · Apache-2.0; repository also documents separate CSparse LGPL-2.1+ material. · Architecture reference only. No source imported or copied; broad CAS bundle would exceed this tool's immediate needs. |
| 5 | [silentmatt/expr-eval](https://github.com/silentmatt/expr-eval) | Tools | README Parser, operator switches, expression syntax, object members and compiled-function interfaces. · MIT. · Reference for separating parsing/evaluation. COMMON intentionally has no assignment, property access, compiled JS function generation or arbitrary function injection. No source copied. |
| 6 | [Hopding/pdf-lib](https://github.com/Hopding/pdf-lib) | Tools | Feature list, copy-pages examples, documented limitations and licence. · MIT. · Candidate for later merge/split/rotation work; its limitations show why PDF-to-Office and OCR should not be pretended to follow automatically from PDF manipulation. Not installed. |
| 7 | [radix-ui/primitives](https://github.com/radix-ui/primitives) | Discovery | Accessible, incremental interaction primitives · MIT · Pattern reference for focus and native disclosure behavior; no code imported. |
| 8 | [shadcn-ui/ui](https://github.com/shadcn-ui/ui) | Discovery | Composable forms and restrained controls · MIT · Pattern reference for short forms and empty states; no React runtime or code imported. |
| 9 | [lucide-icons/lucide](https://github.com/lucide-icons/lucide) | Discovery | Consistent SVG geometry and accessible icon usage · ISC · Pattern reference; shared existing COMMON icon helper retained. Lucide explicitly excludes brand logos, so it is not treated as a source for WhatsApp/Instagram artwork. |
| 10 | [davidjerleke/embla-carousel](https://github.com/davidjerleke/embla-carousel) | Shell | README, framework-independent carousel and swipe architecture; MIT noted · None. Original small native rotation controller. |
| 11 | [simple-icons/simple-icons](https://github.com/simple-icons/simple-icons) | Shell | README, brand SVG and icon-specific guideline metadata · None. Shared local SVG icons refined. Raw icon endpoint was inaccessible; no claim it was downloaded. |
| 12 | [formatjs/formatjs](https://github.com/formatjs/formatjs) | Shell | README and catalog/Intl architecture · None. Small exact-string dictionaries and native locale-aware formatting. |

## Source notes and traceability

- [GAMES_REFERENCES_V9.md](GAMES_REFERENCES_V9.md): 15 website domains and 3 repositories; offline rules, game interaction patterns and tests.
- [TOOLS_REFERENCES_V9.md](TOOLS_REFERENCES_V9.md): 15 website domains and 3 repositories; numerical parsing, calculator workflows, image editing and honest file-tool boundaries.
- [DISCOVERY_REFERENCES_V9.md](DISCOVERY_REFERENCES_V9.md): 15 website domains and 3 repositories; outbound promotion directory, founder identity and partnership workflow.
- [SHELL_REFERENCES_V9.md](SHELL_REFERENCES_V9.md): 14 website domains / 15 page references and 3 repositories; navigation, motion, language, footer and advertising placement.

## Retrievals excluded from the website count

WebPBN returned no substantive readable content. Desmos pages and a Texas Instruments page were unavailable or redirected to an outage. Bento, Read.cv and Minimal Gallery failed retrieval. Material 3 returned a JavaScript-only shell. A deprecated Chrome passive-listener page was inaccessible and was replaced with an accessible primary reference. Raw Simple Icons SVG endpoints were inaccessible; only the successfully reviewed repository README is listed.

## What the research changed

- The arcade uses consistent controls around eight new independent rules engines; all fourteen games run without external media or game services.
- The scientific calculator has a bounded original expression parser, explicit modes and meaningful errors; unsupported symbolic and document-conversion capabilities are not advertised as working.
- Creators is an approved outbound destination directory. Discovery, saved links and Partner have separate purposes, without promotional profile funnels or embedded videos.
- My space uses distinct Continue, Saved, Drafts and Settings views, compact empty states, useful activity and ad-free private/settings views.
- Direct/house/affiliate promotion rotation is separated from Google configuration. Google inventory never enters the rotating player and stays hidden while unconnected.
- Motion respects focus, hover, document visibility and reduced-motion preferences. Mathematical input and private user-written text retain their original content while interface labels are translated.

## Advertising and measurement verification

`node --test v9-ads.test.mjs` — **24 passing tests, zero failures** at handoff.

Tests exercise actual production public-slot/render guards in a Node VM and use controlled timers, visibility observers and DOM-like elements to verify rotation behavior. Coverage includes placement IDs, URL allowlists, bounded copy/configuration, source restrictions, six-creative limits, schedules, campus matching, private-route exclusion, empty/disabled collapse, escaped ad copy, configuration-copy isolation, raster validation, analytics consent, once-per-visit visible views, separate clicks, corrupt storage, bounded metric records, hover/pause/reduced-motion behavior, hidden-slide focusability and cleanup. These simulated checks complement the live browser pass; they do not claim a real Google ad integration or an independent security certification.

Three defects found during the read-only advertising review were reported and corrected by the root implementation agent: a nested creative-array reference escaping the config cache; malformed stored metrics capable of throwing during click tracking; and signature-only truncated raster data accepted as an image. Regression tests now cover all three.
