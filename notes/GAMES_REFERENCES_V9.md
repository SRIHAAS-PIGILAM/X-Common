# COMMON V9 — offline arcade research and validation

Reviewed 15 distinct public website domains and three original GitHub repositories on 15 December 2026. These were primary page/rules/documentation reviews using web retrieval, not claims that every reference site was manually played. Patterns were adapted to COMMON; no third-party code, authored puzzle sets, game art, audio or fonts were copied. No runtime dependency was installed.

## Website references

| Website / page | Observed pattern | Applied in COMMON |
| --- | --- | --- |
| [Lichess](https://lichess.org/) | Distinct play, puzzle and learning entry points; explicit friend/computer modes; accessibility entry | Keep solo and same-device play unambiguous, meaningful board labels and keyboard control |
| [Chess.com](https://www.chess.com/) | Quick-play entry alongside a puzzle collection | Searchable arcade and direct game entry without a setup funnel |
| [puzz.link](https://puzz.link/) | Many pencil puzzles under a common interface; local preferences and board-specific checking | Shared controls around separate rule engines, local play state |
| [Simon Tatham's Portable Puzzle Collection](https://www.chiark.greenend.org.uk/~sgtatham/puzzles/) | Small offline puzzles share a consistent framework and individual rule documentation | Uniform pause/restart shell and rules beside the board; no external game embeds |
| [Puzzle Gym](https://www.puzzles-mobile.com/) | Resume, puzzle collections and compact game discovery | Search/filter game collection; same-tab state survives navigation |
| [Krazydad](https://krazydad.com/) | Daily puzzles, clear online/print paths and puzzle variants | Bounded, original generated puzzles; did not reuse copyrighted authored puzzle content |
| [SudokuWiki](https://www.sudokuwiki.org/) | Pencil candidates and strategy/solver assistance | Notes, erase, undo, check and individual hints as separate controls |
| [Sudoku.com rules](https://sudoku.com/how-to-play/sudoku-rules-for-complete-beginners/) | Standard 9 × 9 rules, restart/continue choices, language controls | Fixed givens, bold 3 × 3 boundaries and confirmation before discarding a game |
| [Minesweeper Online gameplay](https://minesweeper.online/help/gameplay) | Flags, neighbouring counts, chording, safe-cell win condition | First-click neighbourhood safety, touch flag mode, optional chord; no unsupported no-guess claim |
| [Papergames](https://papergames.io/en/) | Board-game library separates modes and supports several familiar strategy games | Dots & Boxes, Reversi and Mancala clearly labelled two-player, same device |
| [Board Game Arena — Reversi](https://en.boardgamearena.com/gamepanel?game=reversi) | Brief game metadata and understandable rules | Player count, visible turn and legal moves near the game |
| [CardGames.io — Reversi](https://cardgames.io/reversi/) | Highlight legal moves, theme and animation preferences | Legal-move markers and reduced-motion-safe board feedback; no imported lobby/network features |
| [BrainBashers Sudoku](https://www.brainbashers.com/sudoku.asp) | Concise objective and difficulty selection with explanatory criteria | Accurate rules; unique-solution generation, without claiming calibrated advanced difficulty |
| [Nikoli Sudoku](https://www.nikoli.co.jp/en/puzzles/sudoku/) | Row, column and block rules shown clearly | Distinct visual block borders and duplicate detection; no copied puzzle illustrations |
| [World Othello Federation rules](https://www.worldothello.org/about/about-othello/othello-rules/official-rules/english) | All bracketed lines must flip, pass when no legal move, end when both cannot move | Deterministic Reversi legality, forced pass and termination tests |

## GitHub references

| Repository | Observed approach | License / use |
| --- | --- | --- |
| [gabrielecirulli/2048](https://github.com/gabrielecirulli/2048) | Small local game, independent input/storage concerns and swipe support | MIT displayed in repository. Reviewed architecture/readme only; existing COMMON implementation preserved, no source copied |
| [robx/pzprjs](https://github.com/robx/pzprjs) | Separate puzzle rules, UI, tests and translation contributions | MIT displayed in repository. Adopted separation of pure rules and DOM UI, no source copied |
| [robatron/sudoku.js](https://github.com/robatron/sudoku.js) | Generator/solver API, candidate values, uniqueness option | MIT displayed in repository. Own generator/solution counter implemented independently; no puzzle samples or source copied |

## Delivered games

Preserved Imposter, 2048, Snake, Memory Match, Four in a Row and Tic Tac Toe. Added Sudoku, Minesweeper, Word Search, Sliding Puzzle, Dots & Boxes, Reversi, Sequence and Mancala. All run locally after their assets are loaded; offline installation depends on the site's service-worker pack including `game-engine-puzzles.js` and `game-engine-ui.js`.

There are no online rooms, fake players, external requests, videos or automatic audio in these engines. Multiplayer is same-device. Word Search uses English words independently of the interface language. Sequence is a silent numbered-pad memory game. Mancala uses Kalah rules. Sudoku puzzles are generated with uniqueness checks and a bounded solver; clue count is not marketed as a scientifically calibrated difficulty score.

## Meaningful validation

`node --test v9-games.test.mjs` — **24 tests passed, 0 failed**.

The suite covers 14 unique catalog IDs, old-game regressions, Sudoku uniqueness across seeded puzzles, immutable clues, pencil notes, conflicts and completion; first-click mine safety, exact counts, flood fill, flag caps, incorrect chording and loss; all generated word placements and reverse selection; solvable sliding parity and completion; shared-edge double box capture; Reversi legal moves, eight-direction flips, forced passes and full game termination; Sequence input phases, wins and failure; Mancala captures, extra turns, row sweeps and conservation of 48 seeds through seeded complete games. Semantic render checks cover all eight additions and their pause controls, and reject media/external URLs.

Browser layout and event-flow testing is handled in the integration pass. Passing deterministic rule tests is not a claim of complete browser, accessibility or security certification.
