# Visualization specification — Phase 4

Phase 5 implementation: all 16 views are present in the local application; see [implementation_review.md](implementation_review.md). Calendar heatmaps retain an annual overview and add a large-target month inspector. Dense charts have bounded horizontal viewports on mobile. This document remains the approved analytical contract.

Sixteen distinct analytical views are selected. V03 and the 3D mode of V04 are the two planned 3D visualizations; both have equivalent 2D/table access. Their data grids and bounded geometry are feasible with the documented Plotly `mesh3d`/`scatter3d` support. This phase validates data suitability, not an unbuilt WebGL implementation.

Asset IDs below resolve through `website/public/data/v1/manifest.json`. Full fields, units, nullability, source fingerprints and load sizes are in `frontend_data_dictionary.md`. A chart must show its active period/cohort/unit in its caption. No cross-chart state may silently change a denominator.

| ID | View | Evidence / asset | Primary encoding | Controls | Accessible/mobile alternative |
|---|---|---|---|---|---|
| V01 | Radial activity clock | `bootstrap.hourly`; optional `rhythm-locations.hourly` | 24 discrete hourly sectors, radial value scale; weekday/weekend style contrast | Day type, network/single location, normalized shape or correctly labelled rate | Linear hourly line and 24-row table; same values, not a decorative substitute |
| V02 | Hour-by-day heatmap | `rhythm-network.weekly`; optional location weekly rows | 7 ISO weekdays × 24 hours, sequential normalized profile share | Location/network, day/hour focus, table | Row/column keyboard navigation or weekday/hour selects; readable table |
| V03 | Rotatable stepped weekly landscape **3D** | Same exact 168 cells as V02 | x=hour bin, y=weekday category, z=profile share; explicit flat-topped cells | Opt-in 3D, location, camera preset/rotate/reset, selected cell | V02 is the default on mobile/reduced motion; no lost numerical information |
| V04 | Contemporary monitored-point geography **3D option** | `locations.locations` + location hour profiles | Local projected x/y; fixed-width columns/stems rise to observed hourly rate; linked 2D dots | Hour, clock-day type, location, 2D/3D, explicit play/pause, reset | Labelled 2D point view, sensor list and ranked values; no map API |
| V05 | Animated within-day ranking strip | Same 26 locations/hour profiles | Sorted horizontal bars with stable IDs and fixed quantitative axis | Hour steps/play/pause, day type, focus location | Instant reordering or manual hour select/table; motion never required |
| V06 | Historical indexed timeline | `history.indices`, modern mode, sensitivity and membership | Equal-location standardized index, fixed baseline; sensitivity is a separately labelled envelope | Six-year/modern source, approved threshold pairs, cohort list | Exact annual table and text comparison; no CI attached to index points |
| V07 | Matched-change interval forest | `history.effects`, approved change intervals and modern supplement | Point change with conditional 95% interval and sample counts; zero reference line | Prespecified contrast, location, sort, family/method disclosure | Estimate/interval/q/sample table; null CI is “not available” |
| V08 | Linked location comparison | `rhythm-locations` + `history.local_indices` | Up to three aligned profile lines and/or historical traces; explicit mode/period | Approved locations, day type, shape/rate, profile/history | Small multiples and tables with the same scale; unsupported cohort membership explained |
| V09 | Observed daily-rate ridgelines | `distributions.histograms`, exposures and bin edges | Stepped binned frequency ridges of rate/location annual mean | Up to three locations, day type, count/fraction | Frequency table and simple histogram; no fitted KDE or predictive band |
| V10 | Evening-anchored nighttime explorer | `night.location_nights`, aggregate night-of-week | Seven evening-date lanes and per-hour rate; visible midnight bridge | 20–06 / 18–06 / 22–04, year, ten-location aggregate or individual | Night weekday/hour-definition table; reference n nights exposed |
| V11 | Night-share / definition comparison | `night.shares` | Small lines or endpoint slopes per definition, shares in percent | Definition(s), year/endpoints; link to V10 for rates | Annual share table; unequal window lengths stated |
| V12 | Commercial scatter/bubble and uncertainty panel | `commercial.catchments_2025`, associations | x=selected observed inventory density/composition; y=2025 mean movement/hour; bubble area=labelled stock count | Radius 150/250/400m, predictor, block size, raw/log1p scale | Row-level catchment table and rho/CI/n/blocks; no financial ranking |
| V13 | Recorded industry composition | `commercial.composition_groups`; lazy `industry-detail` | Broad source-derived stacks; optional fixed code detail | Census year, CLUE area, include/exclude Vacant Space, source code | Count/denominator table; 0000 is a category, not a business industry |
| V14 | Hospitality capacity stock comparison | `commercial.city_stocks`, area stocks | Indoor/outdoor bars or dumbbells, fixed stock units | 2021–2025, supplied CLUE area, counts/share | Annual capacity table; never sum five stocks as one city's capacity |
| V15 | Unusual-day calendar + linked inspector | `anomaly-network`; on-demand `anomalies-2025/2026` | Calendar median residual with missing/status mask; selected-date observed/reference comparisons | Year, |score|>4/5, direction, date, sensor | Date list/table, no event labels; null is not a low-volume day |
| V16 | Observation completeness calendar | On-demand `coverage-2021…2026` | Sensor × date coverage/status cells for ten-location matched window | Year, sensor, eligible/all-status view | Date/status/hour-count table; no activity value exists in this asset |

## Shared behaviour and state contracts

1. **State is local to an estimand.** V01–V05/V09 reference full 2025 contemporary profiles. V06/V07 compare matched historical windows. V10 evening dates differ from clock-day V11 shares. V12 is locked to 2025; V13/V14 stocks have their own year. A site-wide year dropdown would misrepresent these contracts and is not planned.
2. **Cohort controls are enumerated.** Use only the approved ten-location, fourteen-location or twenty-six-location sets and the nine exported history sensitivity cohorts. A user can inspect a location, but may not silently construct an arbitrary aggregate and reuse a cohort CI. Read membership and n from the asset.
3. **Missingness is explicit.** Render null/unsupported/withheld as a labelled gap or hatch, not zero, empty bar, zero-height column or zero-width interval. A true observed zero remains a value. Coverage zero is no observations, not zero pedestrians. An empty histogram bin means no observed day in that interval.
4. **No calculation of inferential statistics in the browser.** Look up approved intervals/q-values, preserving the family and estimand. Filtering rows in a forest plot does not change the original multiple-testing family. Sensitivity series have no inferential band.
5. **Controls update caption and table too.** Period, units, aggregation, n and uncertainty type change atomically with the graphic. A metric label such as “activity” alone is insufficient.
6. **Stable selections.** Sensor IDs, not display names, join assets. Preserve explicit selection while scrolling within a chapter; return an explanatory unsupported-state message if the next view uses another cohort. Scroll transitions do not steal focus.
7. **Animation conveys a comparison.** It moves between actual hour/category summaries; these are not live people, travel trajectories, continuous time estimates or event reconstructions. A play control pauses offscreen and never starts automatically.

## Detailed numerical and rendering rules

### V01–V03: clock and weekly grid

- Radial radius starts at zero. Closing the final path may repeat the first vertex for geometry, but must not create a 25th data observation. Labels show 00:00/06:00/12:00/18:00 at minimum; every hour is inspectable.
- Network normalized clock is the mean of per-location day-type profiles, each summing to 100%. Rate mode is explicitly the median of location mean rates. A selected location's rate is its own mean; no implied city total is added.
- Weekly normalization is a separate 168-cell denominator. Do not reuse 24-hour percent labels on it. A weekly location grid has 168 unique keys; the exported network grid is their equal-location mean.
- V03 uses a **stepped mesh**, not an interpolated surface. Each hour/weekday cell is an observed aggregate bin; top faces are flat, with bounded geometry (168 cuboids, at most 1,344 vertices and 2,016 triangles). No unobserved in-between value is asserted. Axis y is categorical weekday, not a continuous spatial dimension.
- A light angle and fixed z scale may clarify shape, but height has no fabricated uncertainty. When rate/shape changes, announce the unit change. Disable auto orbit; provide keyboard-operated preset cameras and a reset.

### V04–V05: geography and ranking

- Use only the 26 exported provisional reference points, their exact precision and a local coordinate plane with north/east labels. The caption says **2025 movement profiles; reference coordinates captured 26 December 2026, not certified historical positions**. No city boundary, street tile, convex hull “coverage area”, pedestrian route, terrain or historical movement of a point is inferred.
- V04 can use 26 extruded glyphs (208 vertices/312 triangles maximum for cuboids) or simpler stems. x/y are projected metres; z is movements/hour and is **not** elevation in metres. Fixed width is a glyph, not geographic demand area. Lat/lon, provisional status, source name, complete-day count and hourly n are available on focus/tap.
- Hourly animation plays discrete 2025 mean states. It is not realtime or a moving-person simulation. Default 2D avoids forcing WebGL for a 26-point comparison.
- Rank ties use ascending sensor ID. Use a fixed bar/height scale across hours and day types for a chosen metric. If a relative scale is offered, it must be opt-in and relabelled. Keep a selected location visible through reorders. The order represents only this sample.

### V06–V09: history, intervals and spread

- Full historical series: Jan 1–Dec 23 each year. Label the partial 2026 endpoint beside the point, not only in a footer. The modern-source option changes both baseline and cohort and must say so.
- The nine alternative threshold pairs apply only to the six-year comparison. Modern-source mode locks its thresholds to 0.95/0.90; alternative modern thresholds were not exported. V08's day-type and rate/shape controls operate only in 2025 profile mode, not on annual historical indices.
- V08 annual local historical traces are the primary ten-location series only. Alternative-threshold local traces and modern per-location annual indices were not exported; modern local effects remain available in V07. A catalog name alone never makes an ID eligible for a particular chart.
- A sensitivity envelope is a min/max across approved parameter/cohort choices, not a statistical interval. Display the number and membership of the chosen cohort. The original-source zero/boundary diagnostic belongs in explanatory method content, not a hidden adjusted series.
- V07 intervals apply to matched weekly-rate changes, not standardized index levels. Show contrast, analysed matched days, candidate paired days where useful, qualifying weekly slots, conditional CI and appropriate exploratory q family. Do not collapse an interval crossing zero into “no change proven.”
- Ridgelines use the exported fixed bin edges and counts. Fractions use that location/day-type eligible-day denominator; density, if offered, additionally divides by bin width and must change units. No Gaussian/KDE smoothing, probability-of-future-activity interpretation or invisible clipping of extreme bins.

### V10–V14: nights and commercial context

- Night 20–06 contains ten observed hours and is anchored to its evening date. The alternative windows have twelve and six hours. Compare per-hour rates across windows; do not compare their raw totals as if durations match. Night-share plots are percentages of clock-day movement, a different quantity.
- V11 contains cohort-level shares only; individual shares or annual night-rate curves were not exported. Location-level anchored rates remain in V10, which exposes its actual weekday/year/night samples.
- V12 must never silently pair stock year 2021 with movement year 2025. Radius changes select a precomputed uniquely allocated 2025 catchment row. Bubble size has a labelled stock denominator; a zero-inventory point uses a distinct ring so it is not lost. Null composition share for an empty denominator remains unknown/not applicable.
- Spearman coefficients can be shown with spatial intervals only where computed. At 1km, show the explicit insufficient-block state. Optional log1p axes preserve the rank association but need correctly labelled transformed ticks. No profitability score, “open a café here” control or causal fit animation.
- Composition includes source categories rather than invented business identities. Keep detailed code colours stable across years; select a fixed small set plus an explicitly aggregated “other” group. Vacant Space (0000) can be included as context, but not called an occupied business, retail vacancy rate or industry.
- Small-area selection is supported for broad composition and seating stocks. Individual-code detail is citywide CLUE inventory only; disable/reset the area selector in that mode and show the changed scope. Do not infer code-by-area counts from broad category proportions.
- Seating is indoor/outdoor recorded annual capacity. No animated flow of seats between categories or business births/deaths is supported by the data.

### V15–V16: candidate anomalies and coverage

- Calendar colour is a residual score, not raw footfall. Null masks are separate from score zero. Unsupported network dates have no displayed median and say why.
- Default threshold 4 can be changed to 5. Recalculate concurrence for the selected year from its **complete score shard**, not top-40 or top-30 tables. A preview list is explicitly truncated. No browser statistical refit is required.
- Daily inspector shows observed mean hourly rate, local reference median, reference count and log-scale robust residual. A rate difference is not the same as a linear-count z-score. Scoring is retrospective and not a forecast. Candidate dates have no event name until independent evidence is added in an approved later phase.
- Coverage status distinguishes complete, incomplete, no eligible observations, outside source span and DST excluded. In these exports the comparison calendar ends Dec 23 each year and omits Feb 29; disclose that it is not a full 365-day calendar. Changing coverage filters must not imply that an omitted date had zero movement.

## Accessibility, responsive behaviour and failure cases

All views expose ordinary labelled buttons/selects/sliders and a semantic table. A screen reader receives the chart question/takeaway plus the table, not thousands of mesh vertices. Tooltips work on keyboard focus and tap. Selected series use labels/markers/line styles; colour alone is insufficient. Data table exports contain unit/period/cohort information, including null semantics.

On mobile, keep at most three compared locations, simplify labels without dropping observations, and default both 3D views to their 2D equivalents. A “View in 3D” action loads the engine only on request. On desktop a user may activate 3D; normal article reading never depends on rotation, hover or playback. Respect reduced motion and maintain a static selected state.

Failure states: missing asset → retry panel with source/method text; unsupported schema → incompatible-data message; no WebGL/context lost → automatic 2D alternative; invalid URL filter → safe documented default plus explanation; null/withheld result → reason, not a fabricated zero. Browser interaction, memory, camera control, keyboard and assistive-technology behaviour are implementation acceptance tests, not claimed completed here.
