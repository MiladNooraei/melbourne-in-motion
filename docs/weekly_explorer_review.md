# The Shape of a Week — merged V02 review

> Current presentation: the Places refinement merges the former V03/V04 into V03; the site now has 14 standalone figures. See [places_review.md](places_review.md) for current numbering and validation.

Final V02 presentation refinements are recorded in [v02_final_review.md](v02_final_review.md); the underlying weekly definitions remain unchanged.

The former standalone V02 heatmap and V03 landscape are now one V02: **The Shape of a Week**. Subtitle: **Seven days. 168 hours. When does Melbourne really come alive?** The website has **15 standalone figures**, numbered V01–V15. Original V04–V16 become V03–V15; their design and analytical content are unchanged. Begin, V01 and their styles were not edited in this refinement.

## Experience and definitions

2D is the default. A prominent 2D heatmap / 3D landscape toggle shares the same location, held day/hour and preview state. Hover previews a bin; clicking holds it; Release selection resumes preview. The heatmap supports arrow/Home/End navigation and Enter/Space selection, alongside labelled native day/time controls. The 3D view preserves rotation and camera presets. An explicit pointer-distance guard distinguishes short selection clicks from camera drags. Only one WebGL scene runs at a time, using the existing shared provider.

Both views use the same zero-based numerical legend and blue/violet/amber scale, with readable 12-hour labels. Heatmap cells and flat-topped cuboids remain discrete. A white cell outline or white 3D point indicates the current bin. No interpolation or invented observation is introduced. The scale maximum follows the selected location's profile and remains identical when switching views.

The insight panel shows day and interval, weekly activity share, and its ratio to the arithmetic mean of that same 168-cell profile. “Typical hour” means that arithmetic mean, approximately 100/168 = 0.595%; it is not a median, movement rate, unique-person count, growth estimate or statistical significance test. These weekly shares have a different denominator from V01 daily shares.

Shortcuts operate on saved profile values:

| Shortcut | Selection rule | All-location snapshot example |
|---|---|---|
| Busiest hour | Largest observed share across all bins | Thursday, 5–6 PM: 1.52785431% |
| Quietest hour | Smallest observed share across all bins | Tuesday, 3–4 AM: 0.02024025% |
| Morning rush | Largest share, Monday–Friday, 7–10 AM | Thursday, 8–9 AM: 1.00105588% |
| Weekend evenings | Largest share, Saturday–Sunday, 6 PM–midnight | Saturday, 6–7 PM: 1.08168287% |

Ties select the first chronological bin. Window descriptions appear in the selected insight and reading guide. These are exploration windows, not claims that every location has a rush hour.

The underlying 2025 data remains unchanged: 26 qualifying monitored locations, complete ordinary 24-hour days, ≥90% annual completeness and the documented metadata screen. The all-location profile is an equal-location mean of separately normalized 168-hour profiles. A selected location uses its own profile. These are not total citywide movements, and the purposive monitored cohort is not a municipal census. Missing observations are never zero-filled. No confidence interval is fabricated for descriptive profiles.

Exactly two collapsed supporting sections remain: **View data & download** and **How to read this chart**. The single table has readable days, hourly intervals and share labels. Its JSON download preserves all saved numerical precision and includes the selected location, period, time zone, aggregation and missing-value definition.

## Implementation and numbering

- `Weekly.tsx`: shared controls, state, dynamic insight, view toggle and numerical legend.
- `WeeklyHeatmap.tsx`: 168 keyboard-addressable cells and pointer preview/hold.
- `WeeklyDetails.tsx`: one table/download and reading guide.
- `weekly-data.ts`: tested windows, extrema, baseline and color functions.
- `weekly.css`: scoped V02 layout; no other figure styles change.
- `Plot3D.tsx`: optional weekly callbacks, selected-point marker, 12-hour axes and camera framing; geography retains its existing options/behavior.
- `Figure` accepts an optional supporting-section override; other figures retain their existing default sections.

The active specifications, browser tests and source references use current numbering. Historical review documents are marked as historical. Frozen manifest and Phase 4 chart-contract IDs retain their original numbering for reproducibility; the frontend dictionary documents the mapping. No analytical files, raw files or frontend data assets were modified or regenerated.

## Validation executed

- Production build / TypeScript, lint and formatting: passed.
- Frontend unit/component tests: **19 passed**.
- Python cleaning/EDA/frontend unit tests: **13 passed**.
- Independent frontend data/evidence validator: **90 checks passed**; initial data 20,060 bytes, total 2,119,220 bytes.
- `npm run test:weekly`: **24 states passed**, at 1280×720, 1440×900, 1920×1080 and 390×844. Checks include all shortcuts against saved evidence, local/network profiles, shared 2D/3D selection, real WebGL pointer hits/clicks and rotation, event-driven preview, keyboard navigation, exact downloaded values, two disclosures and accessibility. Forced unavailable-WebGL returns to the equivalent heatmap. No browser errors.
- `npm run test:layout`: **78 cases passed**, covering all 15 figures and both 3D scenes. No layout or console failures. Mobile retains natural vertical flow and no mandatory snapping.
- `npm run smoke`: **40 full-site interaction checks passed**, including the 15-figure count and geography's existing 3D behavior.
- `npm run test:begin-v01`: **146 checks / 18 layout states passed**, zero accessibility violations or browser errors.
- `npm run audit:accessibility`: **18 chapter/viewport scans passed**. The weekly suite additionally scans its own states.

Local screenshots and machine-readable reports are in `website/test-results/weekly/` and `website/test-results/layout/` (ignored by Git). The mobile heatmap intentionally scrolls horizontally to preserve hour-label legibility; 3D has a natural mobile-height frame. Expanded supporting sections extend the document normally. Automated accessibility checks supplement, rather than replace, assistive-technology review.

The production preview is local only. No publishing, deployment workflow, commit or push was performed for this visual-review refinement.
