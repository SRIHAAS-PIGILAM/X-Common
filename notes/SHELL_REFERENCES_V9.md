# COMMON V9 shell, motion, language and placement references

Reviewed on 2026-12-15. These are primary-source webpage/documentation/README reviews, not claims that 50 complete products were manually tested in a browser. Adopted behavior is implemented in original native modules; no UI frameworks were installed or copied.

| Site | Page reviewed | Pattern applied |
|---|---|---|
| 21st.dev | https://21st.dev/ | Small expressive navigation details; keep product navigation obvious. |
| radix-ui.com | https://www.radix-ui.com/primitives/docs/components/navigation-menu | Separate navigation link and expandable menu control; keyboard focus behavior. |
| ui.shadcn.com | https://ui.shadcn.com/ | Reusable component/state grouping and compact dashboard controls. |
| reactbits.dev | https://reactbits.dev/ | Restrained decorative motion; no shader or framework dependency added. |
| web.dev | https://web.dev/articles/animations-guide | Transform/opacity motion, avoid layout animation. |
| developer.mozilla.org | https://developer.mozilla.org/en-US/docs/Web/CSS/scroll-behavior | Native smooth anchor/programmatic scroll, preserve normal wheel/touch physics. |
| w3.org | https://www.w3.org/WAI/ARIA/apg/patterns/carousel/ | Visible rotation controls, focus/hover pausing and reduced motion. |
| carbondesignsystem.com | https://carbondesignsystem.com/components/tabs/usage/ | Actual separate My space views and distinguish filters from navigation. |
| atlassian.design | https://atlassian.design/components | Predictable small component families, empty states and role dashboard hierarchy. |
| spectrum.adobe.com | https://spectrum.adobe.com/page/motion/ | Purposeful motion, directional arrows and reduced-motion settings. |
| design-system.service.gov.uk | https://design-system.service.gov.uk/components/footer/ | Footer navigation grouping and persistent legal links. |
| designsystem.digital.gov | https://designsystem.digital.gov/components/alert/ | Status/error messages that explain real outcomes instead of decorative alerts. |
| developer.chrome.com | https://developer.chrome.com/docs/devtools/accessibility/reference | DOM/accessible-name and contrast review planning. |
| support.google.com | https://support.google.com/adsense/answer/1346295?hl=en | Keep Google units outside custom rotation, avoid deceptive placement. Also reviewed sticky and side-rail guidance in preceding audit. |

Additional W3C page: https://www.w3.org/International/questions/qa-html-language-declarations — update HTML language and preserve explicitly marked source text.

## GitHub repositories reviewed

| Repository | Review used | Dependency/code copied |
|---|---|---|
| https://github.com/davidjerleke/embla-carousel | README, framework-independent carousel and swipe architecture; MIT noted | None. Original small native rotation controller. |
| https://github.com/simple-icons/simple-icons | README, brand SVG and icon-specific guideline metadata | None. Shared local SVG icons refined. Raw icon endpoint was inaccessible; no claim it was downloaded. |
| https://github.com/formatjs/formatjs | README and catalog/Intl architecture | None. Small exact-string dictionaries and native locale-aware formatting. |

## Excluded from successful website count

- Material 3 components returned a JavaScript-only shell, so not counted as a substantive review.
- Deprecated Chrome passive-event-listener URL was inaccessible; replaced by the accessible DevTools accessibility reference.
- Raw Simple Icons SVG endpoints were inaccessible. Repository README still reviewed separately.

## Implementation decisions

- Keep English mathematical notation and English Word Search puzzle letters stable while translating interface copy.
- Direct and house promotions rotate. Google remains an unconnected, hidden provider configuration, not a moving slide.
- No third-party media players, video assets, runtime translation services, or animation frameworks.
- Generated original companion artwork is optimized locally; four original characters in one 84 KB WebP.
