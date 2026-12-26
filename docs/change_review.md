# Chapter 03 — From Rise to Plateau: visual review

Chapter 03 retains **two separate figures**, V04 and V05. The site still has **14 standalone visualizations**, remains fully static and is unpublished. No new runtime library, service, analytical dataset or statistical estimate was introduced.

## Narrative and presentation

The compact editorial opening uses the retained title and a short question about slowing momentum. Its **−0.66%** matched 2026/2025 finding is read from the unchanged ten-location interval table. The conditional **−3.19% to +2.34%** interval, reporting-source qualification and partial-year window remain visible. The opening is fixed chapter context, separate from interactive chart settings; it does not claim established citywide recovery or stability.

**V04 / A sharp rise. A quieter chapter.** improves the existing line chart:

- The chart dominates the layout. The 2021 baseline, 2023 index and partial-2026 endpoint are annotated from the selected evidence. Year labels are plain years, never grouped numbers.
- Legacy/transition annual profiles and modern reporting are visually separated. **2022 spans the November source change.** The broken connection between annual 2022/2023 profiles is a reporting qualification, not an assertion of missing annual observations. The saved annual values are unchanged.
- A narrative headline now leads: **“After the rise, smaller shifts.”** is used only when every 2023–2026 annual step is smaller in absolute magnitude than either of the two positive early annual rises in the same selected index cohort. This direct comparison holds for all nine saved six-year choices; no new statistical or completeness threshold is introduced. The modern-only view has no 2021 comparison, so its headline describes its own start/finish instead, currently **“Four years. A lower finish.”** The numerical 2023–2026 min/max range remains secondary. Neither phrase is an inferential claim of stability.
- Click a point, use keyboard arrows/Home/End, or select a year. The insight explains the index relative to the correct 2021 or 2023 baseline. An index of 200 means twice that baseline index level, not a new count of people.
- A short visible explanation distinguishes the chapter’s fixed ten-location matched headline from V04’s current threshold-specific index membership or separate modern cohort. The guide explains their different estimands.
- **Advanced analysis** is collapsed initially. All nine precomputed completeness/membership choices and the original sensitivity envelope remain available. Modern reporting visibly locks its actual 95% / 90% settings. Native tooltips and a programmatically associated explanation describe the advanced control.
- Sensitivity uses the original nine-choice min/max values, with no connector across the reporting break. It is descriptive sensitivity, not a confidence interval. No matched-change CI appears on index levels.

**V05 / Every street tells a different story.** retains the forest plot:

- The default comparison remains **2026 vs 2025**, with highest estimates first; lowest-first, name and original sensor-ID orders remain available. Source ID deterministically breaks equal estimates.
- Positive estimates are blue, negative estimates muted coral, and exact zero neutral gray. Color describes point direction, **not statistical significance**. The zero line is prominent, and uncertainty bounds remain fully drawn.
- Click a row or choose a location to see its saved estimate, conditional 95% interval and interpretation, alongside the full-cohort estimate and interval. Keyboard Enter/Space and up/down arrows support selection. Full source names remain in the insight, accessible name, native tooltip and table.
- The selected-only checkbox has been removed. All 10 or 14 locations remain visible when a location is selected, with the selected row highlighted. Selection does not change the contrast-wide scale or the full-cohort context.
- Positive/negative counts refer to the entire selected comparison cohort, including when the display is filtered. At the primary 2026/2025 setting, there are **five positive and five negative point estimates**. This is not a claim of five significant increases/decreases.
- All three primary contrasts and the separate 2026/2023 modern comparison remain available. V04 threshold changes never silently change V05's fixed ten-location primary effects. The modern comparison keeps its separate 14-location family.

The connecting sentence is **“The overall trend tells one story. Individual streets tell another.”** The closing transition is **“The overall picture may be steady, but every street has a rhythm of its own.”**

## Consolidated supporting information

Both figures now have exactly two collapsed supporting sections:

1. **View data & download:** the current selection, optional technical statistical/coverage fields, full cohort membership and original IDs. Selection downloads retain every original numerical field at its saved precision. Complete-evidence downloads return the unchanged history asset, including all parameter memberships, fixed-cohort sensitivity, source-boundary review and recorded-zero diagnostics.
2. **How to read this chart:** three editorial columns—understanding, data/coverage, source/limitations—stack vertically on smaller screens. Dates and Melbourne local time are readable prose; no raw period object is rendered. Methods and official-source links retain access to the full definitions.

The previous separate context/definitions accordions, repeated caveat blocks and unnecessary pagination were removed from these two figures. Highly technical explanations are available in the guide, exact downloads and linked Methods documentation.

## Analytical safeguards

All 21 frozen frontend/geography asset files retain their original hashes. Index selection reads the same `threshold_sensitivity` or `modern_indices` rows as before; matched estimates read the same effects and interval tables. No statistical fit, interpolation, zero imputation, annual extrapolation, q-value adjustment or uncertainty recalculation was performed.

The original estimands remain distinct:

- **Index:** fixed 2025 month-by-weekday calendar weights and equal location weights, with the correct baseline. No index CI was computed.
- **Matched changes:** original jointly eligible dates and weekly-rate construction; conditional four-week block-bootstrap intervals with 1,500 draws.
- **Testing:** original block sign-flip results, contrast-family q values, primary global **30-test** q values and separate **14-test modern** family. Filtering/sorting does not redefine any test family. An individual interval excluding zero is not a statement about the adjusted result.

The annual window remains **1 January–23 December**, excluding leap day and daylight-saving transition days. Missing observations remain unavailable. The monitored cohorts are purposive samples; movements are not unique people, customers or revenue. Reporting changes and different recorded-zero prevalence constrain the 2021 benchmark. Conditional intervals do not establish citywide certainty or causation.

## Layout, accessibility and limits

Both primary figures fit the tested desktop/laptop viewports with their controls, insight, legend and collapsed sections: **1280×720, 1440×900 and 1920×1080**. The opening and V04 also fit together at 1440×900 and 1920×1080. On 720px-high laptops the opening precedes the complete chart viewport. Expanded advanced controls and supporting sections extend the page naturally; forcing them into the collapsed-state height would compromise readability.

**820×1180 tablet** and **390×844 mobile** use normal vertical flow, with no horizontal page overflow. Narrow-screen forest rows place location names above their intervals. Long labels may be ellipsized in the plot while their full source names remain accessible. No mandatory scroll snapping, animation dependency or WebGL requirement is introduced. Reduced-motion behavior is retained.

There are no unresolved implementation blockers. Existing analytical limitations remain essential; a flat-looking index or interval spanning zero does not prove stability. Browser checks use local Chrome and automated accessibility rules, not physical-device or assistive-technology certification.

## Validation executed

| Check | Result |
|---|---|
| Focused history suite | **934 checks / 50 layout states passed**, all five viewport sizes; no browser errors or external runtime requests |
| Threshold/contrast coverage | All nine threshold pairs, both index baselines and all four matched comparisons; exact saved estimates/intervals and full-precision downloads |
| Interactions | Point/row selection, dropdown synchronization, keyboard arrows/Enter, alternative orders, full-comparison selection/scale, reset, advanced controls and supporting sections passed |
| Accessibility | Both expanded reading guides and controls passed WCAG A/AA automated rules; reduced-motion contexts used |
| All-site layout regression | **75 cases passed**, all 14 figures, both existing 3D modes and mobile natural scrolling |
| Full-site browser regression | **40 checks passed** |
| Frontend unit tests | **34 passed**, including eight history contract/storytelling safeguard tests |
| Python cleaning/EDA/frontend unit tests | **13 passed** |
| Independent frontend analytical contracts | **90 checks passed** |
| TypeScript, lint, formatting and production build | Passed |
| Scope guard | Other chapter source files, shared UI/chart/styles and all frozen assets byte-identical to the start of this refinement |

Screenshots were inspected for the introduction, line chart, primary forest plot, modern-source chart, selected-location context and small-screen layout. Local screenshots/reports are ignored under `website/test-results/history/`. Machine-readable results: [change_validation.json](change_validation.json).

Reproduce from `website/`, with a production build and local preview running:

```sh
npm run typecheck
npm run lint
npm test
npm run format:check
npm run build
npm run preview -- --strictPort
# Another terminal, from website/:
npm run test:history
node scripts/history-visual-smoke.mjs
npm run test:layout
npm run smoke
# From the project root:
.venv/bin/python scripts/validate_frontend.py
.venv/bin/python -m unittest discover -s tests -v
```

Do not replace the production build during an active browser suite, because lazy module URLs refer to hashed files from that build. Source/data tests are reproducible; generated screenshots are local review artifacts. No deployment, commit or push was performed for this refinement.

## Final storytelling/usability pass

The approved graph renderers, scales and layout are retained. The numeric range has moved into the secondary line below the data-supported narrative. V05 is now **Every street tells a different story.**, a title that remains appropriate for comparisons whose point estimates all have the same sign. Removing selected-only display keeps context available at every selection. More conversational insight copy distinguishes the estimated direction from an interval that includes no change; it makes no significance claim. Longer bootstrap/testing explanations remain in the three-column guide and unchanged evidence downloads, while the primary chart retains conditional interval labels and the color-direction qualification. The shorter caption/note avoids repeating those technical explanations.

Final scope hashes confirm the opening, main chapter structure/closing transition, other chapters, shared components, all 21 frozen frontend/geography assets and `history-data.ts` analytical selection helpers are unchanged. Only Chapter 03 presentation files, its review/specification notes and directly relevant tests changed. Advanced analysis and both supporting sections remain collapsed on entry. No dataset, estimand, cohort, completeness threshold, interval or adjusted testing result was modified.
