# COMMON V7 — Banner motion and footer restoration

## Scope

Restores the original moving promotion strip and the V3/V4 footer composition. The existing Site remains owner-private. Other feature pages and backend integrations are unchanged.

## Banner fix

V6 discarded fractional scroll movement by reading the rounded scrollLeft back on every frame. The animation now retains its floating-point position at the original 18-pixel-per-second speed. The same controlled test that produced zero movement in V6 produced 54 pixels over three seconds in V3/V4 and the corrected implementation, at both 60 Hz and 120 Hz.

Hover and keyboard focus pause only the card viewport, preserving the original reading behavior; moving away resumes autoplay. Arrow controls advance the strip without storing a pause. Only explicit Pause/Play updates the new pause preference, so old arrow-generated pause values cannot leave autoplay stopped. The animation retains reduced-motion, data-saver, hidden-tab and single-card behavior. Cleanup prevents a queued focus event restarting a detached carousel.

## Footer

Restored the dark forest background, invitation heading, large lime common wordmark, star ornament, four desktop columns and circular back-to-top control. Current policy links, social destinations, privacy choices and the PSY credit remain. Mobile uses responsive columns and space above the bottom navigation. Header theme changes also update the footer theme label.

## Focused verification

- 23/23 carousel regression checks passed: fractional/integer scrolling at 60/120 Hz; continuous wrapping; hover/focus resume; arrow controls; explicit pause; old pause state migration; reduced motion; visibility and cleanup.
- Browser motion was observed advancing from 4 to 105 pixels; after Next, it advanced from 530 to 593 pixels while the arrow retained focus.
- Explicit Pause held the position at 491; Play resumed movement with its control still focused.
- Card hover held position at 13; leaving resumed to 17 and then 92.
- Footer had no document or internal horizontal overflow at 320, 390, 768, 1024, 1440, 1920 and 2560 pixel frames, in both light and dark themes: 14 layout cases.
- The shared footer appeared on Home, Tools, Play, Campus, Education, Creators, My Space, Founder, Owner and Privacy pages.
- Browser checks confirmed back-to-top, theme controls, privacy-choice dialog, Privacy Policy navigation and PSY-only attribution.
- Changed JavaScript syntax and git diff checks passed. No application-origin error was captured in the filtered browser logs.
- Offline asset lists and cache version include the new footer module and stylesheet.

These are focused frontend checks for this change, not a new full-platform audit. Browser validation used the matching local source. The private production publication is verified by the hosting service.
