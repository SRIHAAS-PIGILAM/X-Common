# COMMON V9 tools: references, implementation and checks

Reviewed for this iteration on 15 December 2026. This ledger describes actual documentation/site reads, not a claim of a full manual audit of every reference product. No videos were used. No third-party source code was copied into the tool engine, and no new production dependency was installed.

## First-party websites reviewed

| # | Website / page | Pattern or technical point reviewed | Application to COMMON |
|---|---|---|---|
| 1 | [Math.js expression syntax](https://mathjs.org/docs/expressions/syntax.html) | Functions, operators, numeric notation, precedence and explicit expression grammar. | Original bounded parser. Powers precede a leading sign; implicit multiplication is supported and its precedence is stated. No JavaScript evaluation, assignment, object access or user-defined executable functions. |
| 2 | [GeoGebra scientific calculator](https://www.geogebra.org/scientific) | Discoverable scientific keys, inverse trig, combinations and statistical functions. | Grouped Trigonometry / Powers / Functions keys; ordinary keypad remains visible. |
| 3 | [Casio fx-570CW / fx-991CW manual](https://support.casio.com/global/en/calc/manual/fx-570CW_991CW_en/) | Calculator applications, settings and function catalogue organisation. | Explicit Calculate / Equations / Statistics / Table modes and a visible angle selection. |
| 4 | [NumWorks Calculation app](https://www.numworks.com/calculator/apps/calculation/) | History, convenient toolbox access and differentiating result representations. | Local calculation history and decimal/scientific/engineering display. Fraction suggestions are labelled as approximate rather than claimed as symbolic exact results. |
| 5 | [Wolfram Alpha mathematics examples](https://www.wolframalpha.com/examples/mathematics) | Task-oriented examples for discovering mathematical syntax. | Three small working expression examples and a function guide. No claim of Wolfram-style CAS or server computation. |
| 6 | [Maple Calculator](https://www.maplesoft.com/products/MapleCalculator/) | Clear mathematical entry and the scope expected from an advanced calculator. | Focused real numerical tools, with actual complex quadratic roots. Camera solving, symbolic derivations and broad complex arithmetic were not added or advertised. |
| 7 | [Calculator.net scientific calculator](https://www.calculator.net/scientific-calculator.html) | Memory, Ans and scientific notation alongside conventional calculator keys. | MS / MR / M+ / M− / MC, Ans, EXP entry, edit keys and keyboard submission. |
| 8 | [Symbolab scientific calculator](https://www.symbolab.com/solver/scientific-calculator) | Function grouping and deeper math controls without hiding the number pad. | Compact groups of twelve function buttons with visible category labels. |
| 9 | [Omni Calculator mathematics directory](https://www.omnicalculator.com/math) | Discoverable task categories and explanations of input conventions. | Keep task names direct and expose essential numeric conventions near results or in a guide. |
| 10 | [PDF-lib documentation](https://pdf-lib.js.org/) | Browser-side PDF creation, loading and page manipulation. | Evaluated as a future bounded lazy-loaded PDF dependency. Not installed in this iteration; no fake merge, OCR or Office conversion implementation. |
| 11 | [iLovePDF](https://www.ilovepdf.com/) | Separate organise / optimise / convert tasks instead of an ambiguous file uploader. | Retain catalogue subsections and honest availability per operation. |
| 12 | [Smallpdf](https://smallpdf.com/) | Popular document tasks, simple individual workflows and related operations. | Preserve one clear tool workspace and related next steps. |
| 13 | [PDF24 Tools](https://tools.pdf24.org/en/) | Clear distinction between website processing and installed offline tooling. | Keep actual local processing claims attached only to implemented local tools. |
| 14 | [Squoosh](https://squoosh.app/) | Local image processing, input choice, output size and preview before downloading. | Preserve actual before/after output, invalidate old downloads when settings change and avoid automatic uploads. |
| 15 | [Photopea learning documentation](https://www.photopea.com/learn/) | Workspace, selection and transformation controls. | Crop now has a real movable window, ratio, crop-size control and horizontal/vertical controls instead of centre crop only. |

Unreadable/outage attempts excluded from the count: Desmos scientific page/help and a Texas Instruments product page that redirected to an outage page. The reference count is fifteen distinct product/documentation domains, plus the repository host below.

## GitHub repositories actually reviewed

| Repository | Material inspected | Published licence | Decision |
|---|---|---|---|
| [josdejong/mathjs](https://github.com/josdejong/mathjs) | README expression examples, module/function architecture, testing section and licence notes. | Apache-2.0; repository also documents separate CSparse LGPL-2.1+ material. | Architecture reference only. No source imported or copied; broad CAS bundle would exceed this tool's immediate needs. |
| [silentmatt/expr-eval](https://github.com/silentmatt/expr-eval) | README Parser, operator switches, expression syntax, object members and compiled-function interfaces. | MIT. | Reference for separating parsing/evaluation. COMMON intentionally has no assignment, property access, compiled JS function generation or arbitrary function injection. No source copied. |
| [Hopding/pdf-lib](https://github.com/Hopding/pdf-lib) | Feature list, copy-pages examples, documented limitations and licence. | MIT. | Candidate for later merge/split/rotation work; its limitations show why PDF-to-Office and OCR should not be pretended to follow automatically from PDF manipulation. Not installed. |

## Implemented

### Scientific calculator

Two new local ES modules, `dist/scientific-engine.js` and `dist/scientific-ui.js`, imported by `dist/tools.js`. Include both in the offline asset pack.

- Calculate: DEG / RAD / GRAD, ordinary/inverse/hyperbolic trigonometry, square/cube/nth roots, powers, logs and arbitrary log bases, factorial, nCr, nPr, gcd, lcm, mod, min/max/sum, mean/median, sample/population deviation, hypot, rounding, constants π/e/τ/φ, implicit multiplication and scientific notation.
- Local memory and answer reuse, 25-item local history, keyboard Enter/Escape/editing, selection-aware insert/delete, copy and clear domain errors.
- Output: auto, scientific, engineering and six-decimal formatting; a bounded approximate fraction suggestion where useful.
- Equations: numerical quadratic roots, including complex conjugate roots, repeated roots and the linear case when `a=0`.
- Statistics: count, sum, mean, median, range, extrema, interpolated Q1/Q3, sample/population variance and deviation.
- Table: actual values of `f(x)` over an adjustable range, up to 101 rows; undefined rows do not erase valid rows.
- Formula/input/result elements carry `translate="no"` and `data-no-translate="true"`. Interface text uses `ctx.t` when available.

### Other tools

- Matrix: selectable 2×2 or 3×3; pivoted elimination, determinant, trace, rank, transpose and inverse. A near-singular matrix is reported without inventing a stable inverse.
- Expense split: equal or named different shares, tip, precise cent allocation by largest remainders. Individual amounts always add to the rounded total. Names are not sent anywhere or persisted by the tool.
- Image crop: aspect choices including source proportions, crop size, x/y positioning, grid overlay and pointer drag; accessible range controls provide the same operation. Existing input/output dimension limits remain active.
- Tool icons respond subtly on hover; reduced motion disables these transforms/transitions.

## Deliberate limits

This is a real-number floating-point engine, not a symbolic CAS. It does not claim symbolic simplification, arbitrary precision, general complex expression evaluation, units inside expressions, step-by-step proofs, integrals or graph plotting. `root(x,n)` handles negative inputs only for odd integer indices. Percent means divide by 100. Multiplication and division, including implicit multiplication, run left-to-right; ambiguous fractions need parentheses.

Limits: 1,200 expression characters; 512 tokens; 48 nested operations; 100 function arguments; factorial 0–170; combination/permutation n up to 10,000 and at most 1,000 product steps; 10,000 statistical values; 101 table rows; at most 100 expense participants.

PDF/Office/OCR tools still marked unavailable remain unavailable. Attendance and semester grades remain deferred until the exact college rules are confirmed. Image operations are actual browser canvas operations; browser codec support still determines the final encoding.

## Verification

Run `node --test tests/tools-v9.test.mjs` from the project root.

The suite currently contains **138 passing tests**, covering independent arithmetic/trig/combinatoric results; angle modes; precedence and implicit multiplication; malformed/domain inputs; injection/property/assignment rejection; finite own-property variables; nesting/token/argument bounds; subnormal formatting; approximate fractions; a known statistics dataset; stable quadratic root computation; table boundaries; a known 3×3 inverse; rank/singular matrices; weighted-cent allocations; existing public exports; rendered workspace controls; crop bounds across ratios, scales and positions; and no dynamic execution/network/DOM access in the engine.

The allocation test also checks sums for all participant counts from 1 to 100. These tests exercise numerical logic and module integration. They are not a claim that every browser/device or the whole site's authentication/backend was audited.

## Browser checks requested from the parent integration agent

1. `#tool/scientific`: enter `sin(30)+2^3`, expect 8.5 in DEG. Select RAD and enter `sin(pi/2)`, expect 1. Exercise keypad insertion at an edited cursor location, Ans, memory, history selection, copy and clearing.
2. Keyboard: submit with Enter, clear with Escape, arrow through the four mode tabs. Confirm input focus is visible and numeric content is not translated.
3. Equations: defaults produce 3 and 2. Set `(a,b,c)=(1,0,1)` for `±i`; set `a=0` for a linear result.
4. Statistics: default data; a single input produces no sample standard deviation. Invalid input gives an actionable message.
5. Table: default function; `1/x` across zero preserves both finite rows and marks the undefined row.
6. Matrix: switch to 3×3 and verify nine cells and correct row/column labels; return to 2×2.
7. Expense: split 100 three ways to 33.34, 33.33, 33.33. Different shares `Asha:2 / Ravi:1 / Neha:1` split 100 to 50/25/25.
8. Crop: load the built-in sample, reduce crop size, drag or move each slider, change ratio, apply, check output. Old download must disappear when settings change.
9. Viewports 320/360/390/768/1024/1440, both themes and reduced motion. Ensure function groups remain reachable and the copy/history controls do not overlap.

## Feature language integration

`dist/locale-features.js` exports 524 validated entries in the shared `[Telugu, Telugu + English, Hindi]` structure. Coverage includes every tool catalogue title and description, scientific controls and guidance, selected dynamic error messages, matrix row/column labels, image controls, the 14-game catalogue and key status/action strings, and authentication controls. The root i18n module registers this dictionary. User content, scientific notation and puzzle boards retain their own language. This is interface coverage, not a claim of universal machine translation of arbitrary submitted content.
