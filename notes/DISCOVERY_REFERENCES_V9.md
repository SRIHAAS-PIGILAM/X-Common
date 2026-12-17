# COMMON V9 — discovery, founder and partnership references

Reviewed 15 distinct website domains and 3 GitHub repositories on 15 December 2026. These were source/content reviews through the web retrieval tool, not claims of comprehensive interactive visual testing. Failed retrievals for Bento, Read.cv and Minimal Gallery are excluded from the count. No third-party JavaScript, media, portraits, client listings or promotional claims were copied into the application.

## Website references

| Source | Observed pattern / design decision |
| --- | --- |
| https://linktr.ee/ | A creator destination can be a clear outbound link. COMMON cards therefore open the client's chosen URL directly. |
| https://beacons.ai/ | Explicit platform identity and short creator value propositions. COMMON retains platform labels but excludes embedded media and unverified audience statistics. |
| https://collabstr.com/ | Discovery by platform and interest, with a separate business brief. COMMON uses simple platform tabs and a topic selector. |
| https://www.passionfroot.me/ | Separate campaign planning and public discovery. COMMON's Partner page is separate from the directory. |
| https://contra.com/ | Work-first identity and a concise brief action. Applied to PSY's actual COMMON project and the partnership entry point. |
| https://layers.to/ | Compact category navigation and an identifiable ad label. Applied as restrained chips and a single Sponsored badge on paid cards. |
| https://www.are.na/ | Save a useful find without forcing a detailed profile flow. COMMON's Save action is separate from the outbound card link. |
| https://www.producthunt.com/ | Name, short value proposition and topic identification. No invented rankings, users or popularity metrics. |
| https://dribbble.com/ | Clear separation between discovering work and making an enquiry. COMMON separates Browse and Promote your page. |
| https://www.lapa.ninja/ | Section-based inspiration and focused landing-page hierarchy. Applied to distinct Hero, Directory and Partner sections. |
| https://linear.app/ | Concise copy and deliberate information hierarchy. Reduced nested creator flows and explanatory staging copy. |
| https://www.framer.com/ | Strong project composition with primary and secondary actions. PSY shows one real project with four live destinations. |
| https://savee.com/ | Collection-first discovery and restrained saving controls. Applied to the Saved collection and bookmark actions. |
| https://rauno.me/ | A small, work-led personal site with an economical contact area. Applied to PSY-only identity and two social destinations. |
| https://brianlovin.com/ | Short identity statement grounded in actual work. PSY avoids fabricated biographies, awards, project counts and results. |

## GitHub repositories

| Repository | Reviewed pattern | License observed | Use in COMMON |
| --- | --- | --- | --- |
| https://github.com/radix-ui/primitives | Accessible, incremental interaction primitives | MIT | Pattern reference for focus and native disclosure behavior; no code imported. |
| https://github.com/shadcn-ui/ui | Composable forms and restrained controls | MIT | Pattern reference for short forms and empty states; no React runtime or code imported. |
| https://github.com/lucide-icons/lucide | Consistent SVG geometry and accessible icon usage | ISC | Pattern reference; shared existing COMMON icon helper retained. Lucide explicitly excludes brand logos, so it is not treated as a source for WhatsApp/Instagram artwork. |

## Resulting scope and data contract

- `discover.js` renders Creators and PSY. There are no video/iframe elements, playable media, teaching-creator listings, internal promotional profile modals or auto-opened external windows.
- `discovery-data.js` supplies approved, valid HTTPS listings from configured founder links, approved `creator-submissions`, and approved `studio-campaigns` explicitly assigned by `page: 'creators'`, `directory: 'creators'` or `placement: 'CREATORS-DIRECTORY'`. Date and campus filters apply. Unconfigured platform homepages are not presented as client listings.
- Direct paid campaigns receive one Sponsored badge and `rel="sponsored noopener noreferrer"`. Client names, copy and language metadata are not silently translated.
- Platform routes: `#creators/instagram`, `/youtube`, `/whatsapp`, `/apps`, `/website`, `/music`, `/saved`. Older creator IDs render the corresponding current card as a graceful fallback. `#creators/draft` routes to Partner.
- `partner.js` / `partner.css`: `#partner/{creators,business,courses,apps,events}`. A short brief can be saved in existing account-scoped `partnerDraft` storage or copied. It does not pretend to send an enquiry, book inventory, take payment or grant an account.
- `discover-l10n.js` exports Telugu, Telugu+English and Hindi dictionaries; English remains the source language. `ctx.t(english)` is the integration contract.

## Validation performed

Node assertions passed for malicious/invalid URL rejection, correct platform hostname detection, approved-only data, inactive/campus exclusions, escaped user strings, paid attribution, no embedded media, no intermediary profile funnel, PSY name privacy, exactly two founder socials, five Partner entry variants, brief normalization and CSS brace balance. Native browser layout/focus testing is handled in the root integration pass and is not claimed here.

## Remaining service dependencies

Live promotion submissions, owner approval across devices, true team authorization, campaign measurement and messaging require server integrations. Local drafts and permission plans remain labeled honestly. Contact URLs use owner configuration; generic platform destinations remain fallback links where the owner previously authorized them.

## Additional management work delegated by root

`manage.js` and `manage.css` now separate an invitation's role, page list, campus scope and six actions (view, create, edit, reorder, archive, publish). Owner access is immutable. Invitation drafts do not alter the current session or send mail. A future trusted session may provide `teamPages` and `teamActions`; conservative role defaults apply otherwise, and an unassigned role has no management access. `workspacePermission` and `workspacePages` are exported for consistent client-side checks in other workspace surfaces.

Content records now use `page`, `section` (`featured`, `directory`, `resources`, `announcements`) and `order`. Reordering stays within the same page, section and campus. Campaign records add `page`, `category` and `language`; `CREATORS-DIRECTORY` is an explicit promotional card destination. Founder Instagram/WhatsApp-channel configuration stays in `founder-links`. COMMON's footer Instagram/business-WhatsApp/email/X is a separate `business-links` object.

Additional Node checks passed for immutable owner access, route isolation, per-page and campus limits, separate action grants, invitation privilege limits, vendor record isolation and no vendor publishing, 18 management page renders and CSS brace balance. These are UI and local data tests, not server security certification. Real authorization must be enforced by the backend on every record mutation.
