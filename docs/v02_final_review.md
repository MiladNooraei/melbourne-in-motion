# V02 — final visual refinements

> Current presentation: the Places refinement merges the former V03/V04 into V03; the site now has 14 standalone figures. See [places_review.md](places_review.md) for current numbering and validation.

Only V02 presentation and its opt-in weekly 3D support changed. Begin, V01, later visualization components, the 2D heatmap encoding, gradient stops and weekly calculation helpers are byte-identical to the pre-refinement snapshot. Analytical assets were not modified.

## Presentation

- The weekly 3D view uses a wider aspect and revised camera framing. Same-size screenshot measurements show about **41% greater visible width and 30% larger projected bounding-box area** across the three desktop sizes. This is an approximate rendering measurement, not a data statistic. All seven day labels remain visible; horizontal, more widely spaced time ticks and shorter share labels remove crowding. The zero baseline remains explicit in the shared numerical legend and unchanged scale origin.
- A white outline follows all twelve edges of the selected observed cuboid, including its exact saved height. It does not replace the underlying color encoding. Rotation, Top/Reverse/Reset presets, shared selections and unavailable-WebGL fallback remain available. Highlight updates wait during drag gestures and preserve the last user camera; selecting a shortcut no longer resets a rotated view.
- The short introductory finding is computed from the active profile’s maximum saved share. In all-location mode the snapshot reads **“Thursday at 5 PM leads the week.”** A location change recomputes that finding. Ties are described as a shared peak.
- The panel emphasizes **day/time → average-hour ratio → supporting weekly percentage**. For the initial Friday 5–6 PM selection, the saved values display **2.27×**, with **1.35%** as supporting context. The ratio still uses the same arithmetic mean of the 168 shares; it is relative timing, not absolute counts or unique people. Display percentages use two decimals; the table retains three decimals and downloads retain all saved precision.
- Shortcut tooltips work on hover and keyboard focus, dismiss with Escape and close on activation so they do not obscure the result. The existing extrema calculations, time windows and tie policy are unchanged. Their pressed state and the bin outline identify the result in either view.
- **How to read this chart** has three columns: Understanding the chart; Data & coverage; Source & limitations. These stack on mobile. The guide retains the full-year/partial-year explanation, 26-location completeness and metadata screen, normalization, source attribution, uncertainty/missingness restrictions and methodology links. Both supporting sections remain collapsed by default.

## Executed checks

- Production build / TypeScript, lint, formatting: passed.
- Frontend unit/component tests: **19 passed**.
- V02 browser suite: **40 responsive states passed** at 1280×720, 1440×900, 1920×1080 and 390×844; no browser errors. The suite checks source-agreeing ratios, peak introduction, network and local shortcut windows, keyboard tooltip/Escape behavior, shared 2D/3D selections, actual WebGL clicks and drag rotation, full-column geometry, responsive guide columns, expanded/closed guide accessibility, and exact downloaded rows. Forced WebGL failure returns to 2D.
- Additional laptop check: combined profile plus **all 26 individual locations** fit the compact rail at 1280×720 with a held busiest-hour selection; no overflow.
- Additional real-camera check: rotation persisted through a shortcut selection; all three presets retained the full-column outline.
- Full layout regression: **78 cases passed**, including all figures and both 3D modes, with no browser errors or page overflow.
- Full-site interaction regression: **40 checks passed**, including subsequent geographic 3D behavior.
- Begin/V01 regression: **146 checks / 18 layout states passed**, zero accessibility violations or browser errors.
- Independent data/evidence validation: **90 checks passed**. Frozen initial/total data sizes remain 20,060 / 2,119,220 bytes.

Expanded supporting information extends the page naturally; the viewport budget applies to the complete chart and collapsed supporting sections. Mobile keeps natural vertical flow and the existing horizontally scrollable heatmap for readable hour labels. Browser results are from local Chrome, including software WebGL; automated accessibility checks do not replace assistive-technology/device review.

Machine-readable evidence: [v02_final_validation.json](v02_final_validation.json). Final local screenshots are in `website/test-results/weekly-final/`; the other regression reports remain under `website/test-results/` (ignored by Git).

The production preview remains local and unpublished. No deployment, commit or push was performed for this visual-review refinement.
