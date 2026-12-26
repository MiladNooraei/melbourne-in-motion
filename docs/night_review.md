# Chapter 05 — Melbourne After Dark: local visual review

Chapter 05 is refined for local review only. All **14 primary visualizations** remain. The final source checkpoint is authorized after validation; publication and deployment remain disabled. Existing analytical assets, processed inputs, statistical definitions and other chapters are unchanged.

## Story and layout

The compact opening follows Chapters 03–04, preserving the title and loading the **1.834210930272912** saved median-location ratio (displayed **1.83×**) from the original night asset. This is the median of ten location-specific Friday/Saturday-to-Monday–Thursday rate ratios for 2025, primary 20:00–06:00 definition. It is not a ratio of citywide counts or network means. The opening states the fixed cohort, definition, matched evening-date window and movement/people distinction.

The chapter retains a purple nighttime identity, full-width charts, left-side exploration and concise readouts. Both chart frames, primary controls, legends and collapsed sections fit at **1280×720, 1440×900 and 1920×1080**. At 900/1080-high desktop sizes the opening and V08 fit together. Tablet **820×1180** and mobile **390×844** use natural vertical flow, with no horizontal page overflow or mandatory snapping. Expanded guides/tables extend the page normally.

## V08 — Friday night does not end at midnight

- Seven full weekday names and a zero-based numerical rate axis with subtle gridlines. Friday and Saturday are purple; other evenings are muted blue-gray. Selected and previewed bars are highlighted without changing values.
- All original modes remain: three night definitions, six years and either the equal-location network or any of its ten locations. Readable window buttons, year/evening selectors, full-name location control and a local reset replace dense technical controls. Rates remain mean movements per fully observed night hour, not totals over unequal-duration windows.
- Hover previews; click/tap holds. One roving-focus bar per selected night supports Left/Right/Up/Down and Home/End; native controls provide equivalent keyboard/touch exploration. Changing filters/reset clears stale previews.
- The compact timeline shows the selected evening and its following morning, including Sunday-to-Monday. Its midnight marker position reflects the window's actual start/duration. End times are exclusive; the primary window is 20:00 through 05:59.
- Busiest-night insight takes the maximum of the selected saved evening-weekday means, retaining exact ties. This describes which evening is busiest **on average**, not a single historical event.
- The dynamic ratio divides the mean of the Friday/Saturday profile rates by the mean of the Monday–Thursday rates, with equal evening-weekday weights. Sunday is excluded from this comparison but remains visible. The network view compares equal-location means; an individual view compares that location. These are the approved profile definitions, not pooled sensor-night totals or newly estimated effects. For the default network selection the ratio displays **1.81×**, distinct from the opening's **1.83× median-location ratio**. Missing group values withhold the comparison rather than become zeros.

## V09 — A stable share is not a stable volume

- All original definitions and **Compare all windows** remain, now as buttons. Percentage values are the saved clock-day proportions multiplied by 100, without refitting or changes in denominators.
- A shared zero-based y scale across all definition modes keeps comparisons honest. Year labels are ungrouped strings (2021, not 2,021); 2026 is marked **partial directly on the chart**.
- Dashed legacy/transition paths (2021–22), shaded background/divider and solid modern paths (2023–26) deliberately omit any 2022-to-2023 connection. Reporting changes still limit cross-era interpretation.
- Hover previews, click/tap selection, a native year slider and Left/Right/Home/End on the chart synchronize highlighted points and exact selected-year percentages. Reset restores all definitions and 2026. This state is intentionally independent of V08's evening-rate state: clock-day shares and evening-anchored rates are distinct estimands.
- The main explanation distinguishes a share of daily recorded movement from absolute volume, people, spending or revenue. No individual-location shares, absolute annual night-rate curves or confidence intervals are invented.

## Evidence and reproducibility

Each visualization has two collapsed sections: **View data & download** and **How to read this chart**. The guide uses Understanding / Data & coverage / Source & limitations columns, stacked on mobile. It provides readable periods, duration/end-hour rules, ten named cohort members, sample counts, source attribution, reporting limitations and methodology links. Selection and complete-evidence JSON downloads preserve full numerical precision; complete downloads equal the original asset byte-for-value after JSON parsing.

No data export, new dataset, dependency, API, external tile/service or runtime network request was added. Frozen night evidence contains 1,260 location-night profile rows, 126 network profile rows and 18 clock-day share rows. All 23 pre-existing public files and other chapter/shared sources are hash-checked unchanged. `main.tsx` changes only the Chapter 05 opening import/branch; existing chapter metadata and transitions are retained.

## Validation

- **45 frontend unit tests**, including exhaustive Chapter 05 source/definition safeguards: 198 year/window/location configurations, seven evening weekdays each; source rates, sensor-night exposures, profile comparisons, tied leaders, null handling, exact share conversion and reproduction of the median-location headline.
- **2,236 focused browser checks / 35 layout states**, using actual production Chrome at all five viewport sizes. Includes all three windows, six years, all ten individual locations, longest-name wrapping, keyboard/pointer selection, Sunday-to-Monday anchoring, share modes/year updates, reset, full-precision downloads and WCAG 2 A/AA + 2.1 AA axe checks with reading guides expanded. Zero browser errors or external runtime requests.
- **75 full-site layout cases / 40 smoke checks** preserve all 14 rendered visualizations and existing optional 3D modes.
- **90 independent frontend evidence/design-contract checks** and **13 Python tests** passed. No analytical source files or browser evidence rows changed.
- TypeScript, ESLint, Prettier and production build passed. The lazy Night module is approximately **21.77 kB / 7.61 kB gzip**; dependencies are unchanged.
- Actual desktop, tablet and mobile screenshots were visually inspected for the compact opening, both charts, numerical labels, reporting split/partial year, selected-night values, full location names and support sections. Generated browser reports/screenshots remain ignored under `website/test-results/night/`.

Reproduce from `website/` against the local production preview:

```sh
npm run typecheck
npm run lint
npm test
npm run format:check
npm run build
npm run preview -- --strictPort
# Separate terminal, from website/:
npm run test:night
npm run test:layout
npm run smoke
```

From the project root: `.venv/bin/python scripts/validate_frontend.py` and `.venv/bin/python -m unittest discover -s tests`.

## Remaining limitations

These are descriptive profiles for a purposive ten-location sample, with unequal observed-night counts. Rates and shares have different calendar anchoring and denominators. Missing periods are excluded, never zeros. Source transitions restrict historical comparison; 2026 remains partial. No confidence intervals, spending inference or citywide census claim is supported. Automated Chrome/touch-emulation and accessibility rules are not physical-device or assistive-technology certification. There are no unresolved implementation blockers.

Local review: `http://127.0.0.1:4173/melbourne-in-motion/?review=night#night`.

## Final polish and checkpoint

Only three presentation refinements were made after the visual review:

1. V08 now visibly distinguishes the opening's fixed median of ten location ratios (2025, 8 PM–6 AM) from the current network mean-rate ratio or selected-location ratio. Scope, selected year and window update with controls; no 1.81× constant or new estimand is introduced.
2. V09's primary window stays lavender (`#BBA5FF`), the longer window is blue (`#6EAAFF`), and the shorter window is orchid (`#ECA6DF`). Lines, points, legend swatches, summary borders/values and selected point fills share the same definition colors; white outlines retain the selection highlight.
3. Both figures use two equal desktop disclosure columns spanning their full width, matching Chapter 03; mobile sections remain full-width stacked. Expanded content still spans the row.

Regression checks verify explanation scope/period changes, cross-component color consistency, full-row disclosure alignment and all existing interactions. Source hashes confirm the approved introduction, chart components, reading guide, analytical helpers (apart from color constants), other chapters and all 23 existing public files remain unchanged in the final polish. Browser screenshots were inspected at laptop, desktop, tablet and mobile widths. Raw inputs, local Parquet files, environments, credentials, caches, dependency folders and generated outputs remain excluded. Detailed generated reports stay local and ignored. Checkpoint commit and remote synchronization are reported in Git history and the completion message; the website remains unpublished.
