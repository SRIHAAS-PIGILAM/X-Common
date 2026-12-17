# V10 browser verification fixture

These files are source-only test helpers and must never be included in the published dist. For a managed local preview, copy the three __qa files temporarily into dist and open __qa-v10.html with CUA. The fixture loads the app in a controlled-width iframe, uses explicit browser-local review sessions, and stores evidence only in that local browser.

The baseline benchmark additionally expects a temporary dist/__baseline copy from the baseline commit. Remove all staged fixtures and the baseline before the publication gate.

Buttons run the responsive matrix, state/navigation/privacy flows and language-integrity checks. The benchmark's frame timing was unusable in this cloud session; DOM counts remain recorded separately.

Production code has no iframe or video players. All computer interaction in this release used the CUA browser API; no separate browser automation runtime was launched.
