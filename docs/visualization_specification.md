# Visualization specification — Phase 4

Current implementation: **14 standalone figures**. Current V02 combines original Phase 4 V02/V03; current V03 combines original V04/V05; current V04–V14 correspond to original V06–V16. The frozen analytical contracts/data are unchanged. Current behavior is documented in [places_review.md](places_review.md), [v02_final_review.md](v02_final_review.md) and the table below; older implementation reviews are historical.

Fourteen standalone visualizations are selected. The weekly heatmap and stepped 3D landscape share V02, controls, selection and supporting information. The 3D modes of V02 and V03 are the two 3D visualizations; both have equivalent 2D/table access. Their data grids and bounded geometry are feasible with the documented Plotly `mesh3d`/`scatter3d` support. The static implementation provides both WebGL views with 2D/table alternatives.

Asset IDs below resolve through `website/public/data/v1/manifest.json`. Full fields, units, nullability, source fingerprints and load sizes are in `frontend_data_dictionary.md`. A chart must show its active period/cohort/unit in its caption. No cross-chart state may silently change a denominator.

| ID | View | Evidence / asset | Primary encoding | Controls | Accessible/mobile alternative |
|---|---|---|---|---|---|
| V01 | Radial activity clock | `bootstrap.hourly`; optional `rhythm-locations.hourly` | 24 discrete hourly sectors, radial value scale; weekday/weekend style contrast | Day type, network/single location, normalized shape or correctly labelled rate | Linear hourly line and 24-row table; same values, not a decorative substitute |
| V02 | The Shape of a Week — 2D heatmap / stepped 3D landscape | `rhythm-network.weekly`; optional location weekly rows | 7 ISO weekdays × 24 hours, sequential normalized profile share | Shared location/day/hour, hover preview/click hold, discovery shortcuts, camera presets, table/download | Row/column keyboard navigation or weekday/hour selects; readable table |
| V03 | Where Melbourne Moves — 2D map / 3D activity map / live rankings | `locations.locations`, `rhythm-locations.hourly`, local official Vicmap context | Fixed rate scale; proportional circles, point-anchored columns or ordered bars | Shared day type, location, hour, playback, presets; map navigation/cameras; top 10/all 26 | Keyboard map/selector, rankings, one table/download, unavailable-WebGL fallback |
| V04 | A sharp rise. A quieter chapter. | `history.indices`, modern mode, sensitivity and membership | Equal-location standardized index, fixed baseline; sensitivity is a separately labelled envelope | Descriptive six-year/modern cohort, selected year, collapsed approved thresholds/sensitivity, membership | Exact annual table and text comparison; no CI attached to index points |
| V05 | Every street tells a different story. | `history.effects`, approved change intervals and modern supplement | Point change with conditional 95% interval and sample counts; zero reference line | Four saved contrasts, row/dropdown location selection, descending default/alternative sorts, full-comparison highlighting, unchanged family disclosure | Estimate/interval/q/sample table; null CI is “not available” |
| V06 | Same city. Different clocks. | `rhythm-locations.hourly`, unique `history.local_indices` context | Up to three raw hourly profiles; daily shares or mean rates; secondary annual indices | Linked locations/day type; independent units, time/year, daily/annual view; reset | Full-name native selectors, keyboard/slider, peak summaries, exact tables/downloads |
| V07 | How much does a typical day vary? | Original distribution bins/exposures plus exact unbinned summary supplement | Aligned empirical histograms, common frequency axes, 1× reference, median/IQR | Linked locations/day type; independent percentage/count and bin inspection; reset | All 40 original bins, exact summary table/download, honest summary-failure fallback |
| V08 | Friday night does not end at midnight | `night.location_nights`, aggregate night-of-week | Full-weekday horizontal bars; Friday/Saturday purple; selected-night rate and compact midnight timeline | 20–06 / 18–06 / 22–04, year, ten-location aggregate or individual | Night weekday/hour-definition table; reference n nights exposed |
| V09 | A stable share is not a stable volume | `night.shares` | Zero-based percentage lines split at reporting change; selected year, explicit partial-2026 label | Definition(s), year/endpoints; link to V08 for rates | Annual share table; unequal window lengths stated |
| V10 | Do busier streets have more businesses? | Original catchments, reference movement means and saved associations | Bubble-area scatter; predictor-specific units; exact location insight and numerical size legend | Radius, five measures, location; collapsed advanced block/raw/log1p modes; reset | 2025-only reference geography, conditional spatial intervals and held-out failure explained; exact evidence downloads |
| V11 | The recorded commercial mix | Original source-derived groups and lazy industry-detail codes | Linked composition strip and count/% bars; stable group colors; compact two-column detailed bars | Year, shared CLUE area, vacancy inclusion, broad/detail, all-code selection, reset | Explicit source-stock totals and filtered denominator; missing codes not zero; full code evidence |
| V12 | Hospitality capacity, year by year | Original city/area stock rows | Grouped indoor/outdoor bars, numbered y-axis, selected-year exact values, sign-aware endpoint headline | Shared CLUE area, independent count/share and year, hover/hold/keyboard, reset | Separate indoor/outdoor/total 2021–2025 percentage changes; capacity is not utilization |
| V13 | When the city breaks its pattern. | Original anomaly-network and on-demand year score shards | Larger annual residual heatmap + linked month; bounded observed/reference Date inspector | Year, date, below/above screen, collapsed threshold 4/5, location scope, reset; preview/hold/keyboard | Fixed quantitative residual colors; unsupported hatching; exact denominators; full-shard classification; preserved top-40 hourly evidence and downloads |
| V14 | The observations behind the story | Original on-demand `coverage-2021…2026` | Enlarged annual categorical coverage calendar and linked month inspector; distinct hover/held states | Year, full-name location, eligible/all-status, date, month, reset; keyboard navigation | Stored completeness percent and hour labels; separate status/eligibility counts; exact JSON and semantic table; no activity values |

## Shared behaviour and state contracts

1. **State is local to an estimand.** V01–V03/V07 reference full 2025 contemporary profiles. V04 uses calendar-standardized annual index windows; V05 uses distinct matched weekly-rate comparisons. V08 evening dates differ from clock-day V09 shares. V10 is locked to 2025; V11/V12 stocks have their own year. A site-wide year dropdown would misrepresent these contracts and is not planned.
2. **Cohort controls are enumerated.** Use only the approved ten-location, fourteen-location or twenty-six-location sets and the nine exported history sensitivity cohorts. A user can inspect a location, but may not silently construct an arbitrary aggregate and reuse a cohort CI. Read membership and n from the asset.
3. **Missingness is explicit.** Render null/unsupported/withheld as a labelled gap or hatch, not zero, empty bar, zero-height column or zero-width interval. A true observed zero remains a value. Coverage zero is no observations, not zero pedestrians. An empty histogram bin means no observed day in that interval.
4. **No calculation of inferential statistics in the browser.** Look up approved intervals/q-values, preserving the family and estimand. Filtering rows in a forest plot does not change the original multiple-testing family. Sensitivity series have no inferential band.
5. **Controls update caption and table too.** Period, units, aggregation, n and uncertainty type change atomically with the graphic. A metric label such as “activity” alone is insufficient.
6. **Stable selections.** Sensor IDs, not display names, join assets. Preserve explicit selection while scrolling within a chapter; return an explanatory unsupported-state message if the next view uses another cohort. Scroll transitions do not steal focus.
7. **Animation conveys a comparison.** It moves between actual hour/category summaries; these are not live people, travel trajectories, continuous time estimates or event reconstructions. A play control pauses offscreen and never starts automatically.

## Detailed numerical and rendering rules

### V01–V02: clock and weekly grid

- Radial radius starts at zero. Closing the final path may repeat the first vertex for geometry, but must not create a 25th data observation. Labels use readable 12-hour times; every hour is inspectable.
- Network normalized clock is the mean of per-location day-type profiles, each summing to 100%. Rate mode is explicitly the median of location mean rates. A selected location's rate is its own mean; no implied city total is added.
- Weekly normalization is a separate 168-cell denominator. Do not reuse 24-hour percent labels on it. A weekly location grid has 168 unique keys; the exported network grid is their equal-location mean.
- V02 uses a **stepped mesh**, not an interpolated surface. Each hour/weekday cell is an observed aggregate bin; top faces are flat, with bounded geometry (168 cuboids, at most 1,344 vertices and 2,016 triangles). No unobserved in-between value is asserted. Axis y is categorical weekday, not a continuous spatial dimension.
- A light angle and fixed z scale may clarify shape, but height has no fabricated uncertainty. When rate/shape changes, announce the unit change. Disable auto orbit; provide keyboard-operated preset cameras and a reset.

### V03: geography and rankings

- Overlay only the 26 exported provisional reference points, at their exact saved coordinate precision, on the locally hosted official Vicmap context. The caption says **2025 movement profiles; reference coordinates captured 26 December 2026, not certified historical positions**. Official locally hosted Vicmap vectors supply street, river, park and station context. The context extent is not a municipal boundary or sensor coverage area. No activity, route, demand area or historical relocation is inferred between sensors.
- V03 uses 26 point-anchored extruded glyphs (208 vertices/312 triangles maximum for cuboids) with a fixed 76-metre display width. This is a glyph width, not a building footprint. x/y are projected metres; z is movements/hour and is **not** elevation in metres. Fixed width is a glyph, not geographic demand area. Source names are visible on interaction; original coordinates, reference status, complete-day counts and hourly observation counts remain in the supporting table/download.
- Hourly animation plays discrete 2025 mean states. It is not realtime or a moving-person simulation. Default 2D avoids forcing WebGL for a 26-point comparison.
- Rank ties use ascending sensor ID. Use a fixed bar/height scale across hours and day types for a chosen metric. If a relative scale is offered, it must be opt-in and relabelled. Keep a selected location visible through reorders. The order represents only this sample.

### V04–V07: history, intervals and spread

- Full historical series: Jan 1–Dec 23 each year. Label the partial 2026 endpoint beside the point, not only in a footer. The modern-source option changes both baseline and cohort and must say so.
- The nine alternative threshold pairs apply only to the six-year comparison. Modern-source mode locks its thresholds to 0.95/0.90; alternative modern thresholds were not exported. V06's day-type and rate/shape controls operate only in 2025 profile mode, not on annual historical indices.
- V06 annual local historical traces are the primary ten-location series only. Alternative-threshold local traces and modern per-location annual indices were not exported; modern local effects remain available in V05. A catalog name alone never makes an ID eligible for a particular chart.
- A sensitivity envelope is a min/max across approved parameter/cohort choices, not a statistical interval. Display the number and membership of the chosen cohort. The original-source zero/boundary diagnostic belongs in explanatory method content, not a hidden adjusted series.
- V05 intervals apply to matched weekly-rate changes, not standardized index levels. Show contrast, analysed matched days, candidate paired days where useful, qualifying weekly slots, conditional CI and appropriate exploratory q family. Do not collapse an interval crossing zero into “no change proven.”
- Ridgelines use the exported fixed bin edges and counts. Fractions use that location/day-type eligible-day denominator; density, if offered, additionally divides by bin width and must change units. No Gaussian/KDE smoothing, probability-of-future-activity interpretation or invisible clipping of extreme bins.

### V08–V12: nights and commercial context

- Night 20–06 contains ten observed hours and is anchored to its evening date. The alternative windows have twelve and six hours. Compare per-hour rates across windows; do not compare their raw totals as if durations match. Night-share plots are percentages of clock-day movement, a different quantity.
- V09 contains cohort-level shares only; individual shares or annual night-rate curves were not exported. Location-level anchored rates remain in V08, which exposes its actual weekday/year/night samples.
- V10 must never silently pair stock year 2021 with movement year 2025. Radius changes select a precomputed uniquely allocated 2025 catchment row. Bubble size has a labelled stock denominator; a zero-inventory point uses a distinct ring so it is not lost. Null composition share for an empty denominator remains unknown/not applicable.
- Spearman coefficients can be shown with spatial intervals only where computed. At 1km, show the explicit insufficient-block state. Optional log1p axes preserve the rank association but need correctly labelled transformed ticks. No profitability score, “open a café here” control or causal fit animation.
- Composition includes source categories rather than invented business identities. Keep detailed code colours stable across years; select a fixed small set plus an explicitly aggregated “other” group. Vacant Space (0000) can be included as context, but not called an occupied business, retail vacancy rate or industry.
- Small-area selection is supported for broad composition and seating stocks. Individual-code detail is citywide CLUE inventory only; disable/reset the area selector in that mode and show the changed scope. Do not infer code-by-area counts from broad category proportions.
- Seating is indoor/outdoor recorded annual capacity. No animated flow of seats between categories or business births/deaths is supported by the data.

### V13–V14: candidate anomalies and coverage

- Calendar colour is a residual score, not raw footfall. Null masks are separate from score zero. Unsupported network dates have no displayed median and say why.
- Default threshold 4 can be changed to 5. Recalculate concurrence for the selected year from its **complete score shard**, not top-40 or top-30 tables. A preview list is explicitly truncated. No browser statistical refit is required.
- Daily inspector shows observed mean hourly rate, local reference median, reference count and log-scale robust residual. A rate difference is not the same as a linear-count z-score. Scoring is retrospective and not a forecast. Candidate dates have no event name until independent evidence is added in an approved later phase.
- Coverage status distinguishes complete, incomplete, no eligible observations, outside source span and DST excluded. In these exports the comparison calendar ends Dec 23 each year and omits Feb 29; disclose that it is not a full 365-day calendar. Changing coverage filters must not imply that an omitted date had zero movement.

## Accessibility, responsive behaviour and failure cases

All views expose ordinary labelled buttons/selects/sliders and a semantic table. A screen reader receives the chart question/takeaway plus the table, not thousands of mesh vertices. Tooltips work on keyboard focus and tap. Selected series use labels/markers/line styles; colour alone is insufficient. Data table exports contain unit/period/cohort information, including null semantics.

On mobile, keep at most three compared locations, simplify labels without dropping observations, and default both 3D views to their 2D equivalents. A “View in 3D” action loads the engine only on request. On desktop a user may activate 3D; normal article reading never depends on rotation, hover or playback. Respect reduced motion and maintain a static selected state.

Failure states: missing asset → retry panel with source/method text; unsupported schema → incompatible-data message; no WebGL/context lost → automatic 2D alternative; invalid URL filter → safe documented default plus explanation; null/withheld result → reason, not a fabricated zero. Browser interaction, memory, camera control, keyboard and assistive-technology behaviour are implementation acceptance tests, not claimed completed here.

## V02 interaction and discovery contract

Title: **The Shape of a Week**. Subtitle: **Seven days. 168 hours. When does Melbourne really come alive?** Default: 2D heatmap; optional rotatable 3D landscape shares location, held cell, hover preview, color domain and data. Both show discrete bins. A white outline (2D) or full-column white outline (3D) marks the current cell. Null is unavailable, not zero.

The insight displays day/time interval, normalized weekly share and its ratio to the arithmetic mean of the selected 168-cell profile. This is a descriptive timing comparison, not total movement, growth, significance or causality. Daily V01 shares and weekly V02 shares have different denominators.

Shortcuts select the largest or smallest observed share: Busiest/Quietest over all bins; Morning rush over Mon–Fri, 07:00–09:59; Weekend evenings over Sat–Sun, 18:00–23:59. Ties select the first chronological bin. The window description is visible after selection and in the reading guide. Exactly two collapsed supporting sections contain the shared table/download and reading guide. Downloads preserve stored numerical precision.

2025, 26 qualifying monitored locations, complete ordinary 24-hour days and the documented ≥90% annual completeness/metadata screen remain unchanged. A location selection shows one of these locations; all-location mode is an equal-location mean of normalized profiles. Color domain is zero to the selected profile maximum and is identical across the two modes; it may change when location changes, so this is stated by numerical legend ticks.

The final V02 presentation emphasizes the average-hour share ratio, with the normalized percentage as supporting context. The introductory peak is computed from the active profile. Shortcut descriptions are available on hover/focus and dismiss with Escape. The reading guide uses three editorial columns, stacked on mobile. See [v02_final_review.md](v02_final_review.md) for final layout and interaction evidence.

### Chapter 03 presentation refinement

V04 and V05 remain separate figures (14 total site-wide). V04 uses separate legacy/transition and modern line segments with no artificial connector across 2022/2023. The source transition occurred during November 2022; the annual gap is a reporting qualification, not a missing-observation claim. Baseline and partial-2026 annotations, selected-year insight and the calculated 2023–2026 range respond to source/cohort/threshold selection. Sensitivity is the original nine-choice min/max envelope, never a confidence interval.

V05 keeps all original point estimates and conditional intervals. A fixed quantitative domain is derived from the entire contrast. All locations remain visible when selecting a row; selection changes the highlight and insight, never the scale. Default order is descending estimate with source-ID tie-breaking. Blue/coral/gray mean positive/negative/zero point estimates, not significance. Selected insight and full-cohort context retain their saved conditional intervals; direction counts use all locations in the selected comparison. Primary all-30-test q values, contrast-family q values, modern-family q values and coverage counts remain available in technical table fields and exact downloads.

See [Chapter 03 review and validation](change_review.md) for current interaction, accessibility, layout and reproduction details.

### Chapter 04 linked daily profiles and observed spread

V06/V07 share compatible 2025 location/day-type selections and stable retained colors, while keeping their own measurements and inspected points/bins. Full-name native selectors, add/remove (one to three) and reset replace the previous dense control cluster. V06 has daily-share and mean hourly-rate views with actual peaks and 24-hour time. Its secondary annual local-index view is retained because it is unique evidence, with the historical cohort, partial-year/reporting qualifications and unavailable-ID states preserved. It never changes V07’s contemporary eligibility.

V07 retains all 40 original bin edges and counts, with percentage-of-observed-days or count axes common to all selected locations. The reference is 1× the same location’s annual mean across eligible weekdays and weekends. Unbinned empirical median/Q1/Q3/IQR come from a separately validated 9,027-byte supplement, not approximated bin positions. The tinted middle-half band is neither a CI nor a prediction interval. Full evidence, precision-preserving downloads and three-column reading guides accompany both charts. See [rhythms_review.md](rhythms_review.md).

### Chapter 05 nighttime refinement

V08 preserves every saved evening-weekday rate and sensor-night exposure. Busiest-night ties are retained. Interactive Friday/Saturday versus Monday–Thursday ratios use arithmetic means of the displayed evening-weekday profiles (equal evening-day weights), with network versus individual scope explicit. The fixed opening remains the saved 2025 primary-definition median of ten location ratios; it is not the ratio of the network means.

V09 retains all three clock-day definitions and compare-all mode; its share percentages are the original proportions multiplied by 100. A common zero-based y scale across definitions, separate 2021–22 and 2023–26 line paths, a reporting divider and partial-2026 tick prevent false continuity. Year selection changes highlights and summaries, not the data or scale. No share CIs or individual shares are invented. Two collapsed supporting sections preserve precise downloads, cohort membership, full original evidence and three-column guides. See [night_review.md](night_review.md).

### Chapter 06 commercial refinement

All original inventory definitions, unique-nearest-sensor allocation, fixed-code selection, source-code/category boundaries, conditional spatial intervals and failed held-out prediction remain unchanged. V10 raw share axes format original proportions as percentages; log1p still transforms the original proportions. Bubble area remains proportional to recorded seats (18px maximum radius within the selected radius; zero is a disclosed 4px hollow marker). Missing predictors are not plotted.

V11's strip and bars use the same source-derived colors. Category percentages use displayed records; the source-stock summary explicitly remains before the vacant-space filter. Detailed mode appends a selected code outside the fixed twelve and preserves unavailable selections across years without inventing zero rows. Codes remain citywide-only; V12 retains the independently chosen shared area and returning to broad groups restores it. V12 changes always use actual 2021 and 2025 counts, independent of selected year or unit; zero baselines withhold percentage changes. Two full-width disclosures per chart preserve all evidence and three-column guides. See [commercial_review.md](commercial_review.md).

### Chapter 07 retrospective screening refinement

Calendar colors use source network medians on one symmetric domain, ±ceil(max absolute supported median), currently −6 to +6 across 2025–2026. Neutral means near-reference, not zero movement; unsupported scores use a separate hatch. Threshold/direction alter strict individual-score classification only, never the medians/colors. Counts and proportions use all supported locations on the date; no source scores means unavailable, not zero.

Annual/month/date/inspector selections are synchronized, with transient hover and persistent click/keyboard states. Inspector markers share a bounded 0-to-date-maximum linear rate scale, and exact source values are available in accessible labels, selected-location readout and downloads. Network summaries remain unfiltered in one-location mode. Original unusual-hour evidence stays a limited 40-row extract, not a full hourly history. Chapter 08's existing shared Calendar implementation is intentionally untouched. See [anomaly_review.md](anomaly_review.md).

### Chapter 08 conclusion and coverage presentation

Six editorial findings are derived from existing frozen assets, separate from the 14 primary visualizations. V14 preserves all original status codes and eligibility flags. Complete/incomplete are status counts; excluded is a separate eligibility count and overlaps statuses. Display filtering never changes the selected location’s summary denominator. Source nulls remain unavailable; 0% coverage is not zero movement. Annual/month/date selections share a held date, hover is transient, and missing 29 February is skipped by keyboard navigation. See [methods_review.md](methods_review.md).
