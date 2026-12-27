# Melbourne in Motion — storytelling specification

Phase 5 implementation is complete locally for review; see [implementation_review.md](implementation_review.md). The Phase 4 specification below remains the narrative/analytical contract. No website deployment has been performed.

**Subtitle:** Discovering the Hidden Rhythm of a City

**Phase:** 4, specification and data preparation only

**Evidence:** approved Phase 3 snapshot; `eda_report.md`, `eda_methods.md`, `story_candidates.md`

**Experience:** an editorial journey with optional exploration, not a dashboard or a collection of KPI cards.

## Editorial decisions

Keep the proposed eight-chapter arc. Differentiate chapter 1 (time) from chapter 2 (monitored places). Replace **Recovery or Plateau?** with **From Rise to Plateau**: no pre-2021 recovery baseline is approved, and a source boundary limits the old/new comparison. Replace **The Economics of Movement** with **Movement and Commercial Context**: the work measures inventory and association, not revenue or profitable locations. Rename **Extraordinary Days** to **Days Outside the Usual Rhythm** so screening candidates are not presented as explained events.

Clustering is not the organizing principle of **One City, Many Rhythms**. That chapter uses observed profiles and matched local effects. Algorithm-sensitive numeric clusters remain a methodology disclosure, not coloured neighbourhood types.

## Narrative spine

One city can have different clocks. Read a monitored week first, locate the measured points, then ask what changed over matched years. The aggregate plateau hides local differences. After-dark timing adds another lens. Commercial inventory is useful context but is not a substitute for movement or financial evidence. End with unusual observations and the limits of explanation.

The reader should see one central question and one primary visual at a time. Supporting figures appear as an explicit next step, expandable exploration or mobile-friendly tab, rather than a wall of simultaneous charts. Sixteen analytical views are selected; fewer are mounted at once. Stable chart IDs and asset dependencies are in `visualization_specification.md` and the exported manifest.

## 0. Introduction — Melbourne in Motion

- **Question:** What can a set of pedestrian counters reveal about the rhythm of a city?
- **Evidence:** the 2025 26-location profile has a pronounced weekday 17:00 peak and a broad weekend afternoon crest. All observations are movements through sensor zones, not unique individuals.
- **Narrative:** project name and exact subtitle → one restrained data-derived radial form → a short invitation to compare clocks → “Measured movement, not a census of people.” A small evidence caption names 2025, the cohort and complete-day definition.
- **Primary/support:** an introductory state of V01, not an additional visualization. A “How to read this” link opens the method framing/V14 when requested. No loading screen, simulated pedestrian trajectories, unrelated video or invented live activity feed.
- **Controls:** begin reading, jump to chapter, reduced-motion preference, weekday/weekend toggle. No general year or location filter across the whole site.
- **Limits:** introductory profile is 2025; a historical statistic, if used in copy, must carry its own 2026/2025 matched-period caption. Avoid “157% more visitors.”
- **Transition:** “Before we compare years, learn the daily clock.”

## 1. The City Has a Pulse — `#pulse`

- **Question:** How does the timing of movement differ across an ordinary week?
- **Evidence:** equal-location weekday profile maximum at 17:00; weekend crest around 13:00–16:00, with sampled maximum at 14:00. The contemporary median weekend/weekday hourly-rate ratio is 0.972, despite different timing. All 26 locations have complete ordinary-day profiles and ≥90% eligible-day coverage in 2025.
- **Narrative:** quiet hours → weekday morning increase → weekday evening maximum → switch to the broader weekend afternoon → reveal all seven days. A peak label is descriptive, not a precision claim about all Melbourne.
- **Primary/support:** V01 radial clock; V02 “The Shape of a Week”, a shared 2D heatmap / opt-in stepped 3D landscape explorer. Monthly/seasonal context is available in a compact evidence table, not another mandatory chart.
- **Controls:** weekday/weekend; normalized profile versus explicitly labelled median-location hourly rate; network or one qualifying location; day/hour keyboard selection; opt-in 3D, camera presets/reset, table view.
- **Limits:** normalization means equal location weights, not a network total. Monthly weather/season causes are not established. A single-location curve uses its own mean rate; network rate mode uses the median of location means and must say so.
- **Transition:** “A shared clock is only the beginning. Where is it being measured?”

## 2. A City in Motion — `#city`

- **Question:** Which monitored points are consistently busy, and how do their hourly rankings change?
- **Evidence:** five different locations lead the 24 weekday hourly profiles among 26 qualifying references. At 8 AM, Southern Cross Station leads (about 2,666 mean movements/hour); at 5 PM, Flinders La–Swanston St (West) leads (about 3,546). These are 2025 recorded profiles, not a citywide census.
- **Narrative:** show the actual point sample first → raise measured columns at a selected hour → link a point to its name and exposure → compare daytime and night profiles → reveal how ranks change with clock hour.
- **Primary/support:** V03 “Where Melbourne Moves”: synchronized 2D geographical map, 3D activity map and animated live rankings. All use the same 2025 location/day-type/hour mean rates, selected location and fixed quantitative domain.
- **Controls:** shared weekday/weekend, location, hour slider, explicit play/pause and reset; four defined time presets; synchronized 2D map / 3D activity map / live rankings; map pan/zoom, camera presets and top-10/all-26 selection.
- **Limits:** reference positions are provisional current coordinates, not certified historical positions. Geography is locked to the 2025 view; no historical map year control exists. No basemap, municipal outline, continuous density surface, travel path or building height is invented. A column is a glyph; its width is not a sensing catchment. Clock-day weekend hours are not the anchored-night definition used later.
- **Transition:** “The city’s busiest places change with the hour. But how has that movement changed over the years?”


## 3. From Rise to Plateau — `#plateau`

- **Question:** Has the early rise given way to a flatter recent pattern, and what does the average conceal?
- **Opening:** “Pedestrian activity climbed sharply from its 2021 benchmark. In recent years, that momentum appears to have slowed. Is Melbourne settling into a new rhythm?” Compact, data-derived −0.66% matched 2026/2025 finding for ten fixed locations, with conditional 95% interval [−3.19%, +2.34%] and a visible qualification that this is not proof of citywide stability. Reporting limitations and the partial 2026 window remain visible.
- **V04 / A sharp rise. A quieter chapter.:** the existing equal-location, calendar-standardized index, with readable years, explicit baseline/partial endpoint, and broken legacy/transition versus modern reporting segments. 2022 spans the November source change; the gap is not missing annual data. A data-supported narrative leads, with the calculated 2023–2026 min/max range as secondary evidence. The smaller-shift phrase compares early and later annual changes within the same selected cohort; modern-only text describes its own start/finish. Select a year by point, keyboard or control; baseline-relative insight updates. Descriptive cohort names distinguish the six-year 2021 benchmark from the 14-location modern 2023 benchmark.
- **Advanced analysis:** collapsed threshold selection and sensitivity range. All nine exported parameter pairs and original memberships remain available. The modern option keeps its actual fixed 95% / 90% settings. The envelope is descriptive, not a CI; no matched-change interval appears on index levels.
- **V05 / Every street tells a different story.:** separate forest plot of matched weekly-rate changes, not index levels. Highest estimates first by default; lowest, name and source-ID sorts remain available. Select a row or location to view the exact saved estimate, conditional interval and whole-cohort comparison. The full comparison always remains visible, with the selected location highlighted; there is no selected-only checkbox. Positive blue, negative muted coral and neutral gray represent point direction, never significance. Direction counts use the full selected cohort.
- **Controls and transparency:** all three primary contrasts and the separate modern contrast remain available. V04 threshold changes do not alter V05’s fixed primary ten-location effects. Primary all-30-test adjustment and the separate 14-test modern family remain unchanged and downloadable. Both charts have exactly two collapsed supporting sections with a three-column reading guide, membership, readable dates, and full-precision selection/complete-evidence downloads.
- **Connection:** “The overall trend tells one story. Individual streets tell another.”
- **Limits:** every year uses 1 January–23 December, excluding leap day and daylight-saving transition days; 2026 is partial. Conditional intervals describe temporal variation in a purposive monitored sample, not city-population certainty. Reporting changes and recorded-zero prevalence affect the 2021 comparison. No pre-2021 recovery baseline or causal event claim is established.
- **Transition:** “The overall picture may be steady, but every street has a rhythm of its own.”

## 4. One City, Many Rhythms — `#rhythms`

- **Question:** Does every street keep the same time, and how consistent are its observed days?
- **Opening:** compact narrative about morning, afternoon and evening patterns. The data-derived fixed weekday finding contrasts Southern Cross’s 08:00 peak with Melbourne Central’s 17:00 peak: nine hours apart, among the 26 qualifying 2025 locations. Historical percentage changes are not repeated.
- **V06 / Same city. Different clocks.:** aligned location lines, 24-hour labels, direct peak-hour/value legends, clear daily-share versus hourly-rate units, preview/hold and keyboard/slider inspection. Default locations remain Melbourne Central and Southern Cross.
- **V07 / How much does a typical day vary?:** aligned empirical histogram facets, original 40 bins/counts, common frequency scale, explicit 1× annual-mean reference, percentage/count options, exact unbinned median and IQR annotations. Descriptive consistency is never represented as a forecast.
- **Connected controls:** one to three locations, full-name native selectors, add/remove, stable retained colors and weekday/weekend synchronization. Measurement, frequency and inspected time/bin remain visualization-specific. Reset restores the documented defaults in both views.
- **Retained unique context:** Through the years preserves the original primary ten-location annual local indices; these are not duplicated by V05’s matched weekly-rate changes. Day type does not apply to annual indices. Unsupported annual selections are disclosed, never replaced or silently excluded from the compatible 2025 distribution.
- **Evidence:** the frozen hourly/distribution/history assets remain unchanged. A 9,027-byte Chapter 04 supplement adds exact unbinned Q1/median/Q3/IQR for the original 52 exposure groups after reproducing every original histogram count. It does not change any original eligibility, frequency or normalization definition.
- **Supporting information:** two collapsed sections and a three-column guide per figure; human-readable periods, complete evidence, exact downloads, membership/coverage and official attribution.
- **Limits:** full 2025 complete ordinary days and the 26-location contemporary cohort differ from the ten-location annual cohort and its matched Jan 1–Dec 23 window. Annual 2026 is partial; early reporting changes limit interpretation. Distributions are descriptive, not predictive or causal. Missing days are not zeros.
- **Connection:** “A daily pattern tells us when. The spread of days tells us how much it varies.”
- **Transition:** “The daily rhythm changes again after sunset. Follow the city into the night.”

## 5. Melbourne After Dark — `#night`

- **Question:** What changes when the evening continues past midnight?
- **Evidence:** the median fixed-cohort location's Friday/Saturday anchored-night rate is 1.83× its Monday–Thursday night rate in 2025. Primary clock-day night share is about 15% at both the 2021 and 2026 endpoints. Alternative definitions preserve the small endpoint share difference.
- **Narrative:** cross midnight visibly → assign Saturday morning to Friday evening → compare like-length night rates → show how the night definition changes shares → separate stable share from absolute volume and spending.
- **Primary/support:** V08 “Friday night does not end at midnight”: seven full-name night bars, purple Friday/Saturday highlights, a selected-night rate and a compact evening-to-morning timeline. V09 “A stable share is not a stable volume”: separate legacy/transition and modern line segments, selectable years and explicit 2026 partial marker. Contemporary location night rates can be revisited through V03, with a separate clock-day caption.
- **Controls:** 20–06 (default), 18–06 or 22–04; year; network or one of the ten locations for anchored-night rates; night-of-week. V08 holds rates and V09 holds cohort-level shares; switching between them changes the estimand visibly. Individual annual shares and annual night-rate curves are not available. Anchored-night rates use matched evening-date windows ending 22 December to observe the following morning; shares use clock days ending 23 December.
- **Interaction:** readable time-window buttons, full-width rate-location selector, hover preview/click hold, arrow-key night/year exploration, independent resets and exact data downloads. Dynamic rate comparisons average Friday/Saturday evening profiles versus Monday–Thursday with equal evening-day weights; network means are explicitly distinguished from the fixed median-location opening.
- **Supporting information:** two collapsed sections per visualization, “View data & download” and “How to read this chart,” with three-column guides and readable periods.
- **Limits:** a night is an evening date, not the calendar day containing every hour. Shares and per-hour rates have different denominators. No nighttime-economy revenue, customer or occupancy estimate is available.
- **Transition:** “Activity supplies context for commercial places, but it does not measure their finances.”

## 6. Movement and Commercial Context — `#commercial`

- **Question:** Does a busier street mean more business?
- **Evidence:** occupied CLUE records 14,511→14,318 from 2021 to 2025 (−1.33%); indoor seats +3.51%, outdoor −4.61%, total +2.08%. In the 26-point 2025 cross-section, primary 250m Spearman rho is approximately 0.34 for occupied-establishment density and 0.36 for seating density. Spatial uncertainty is broad; five 1km blocks are insufficient for the CI rule. Spatially held-out log-rate model R²≈−0.48.
- **Narrative:** introduce annual stocks and source categories → reveal indoor/outdoor changes → place inventory beside measured movement → change radius to demonstrate spatial assumptions → show what the model failed to predict. This is context and an honest inconclusive relationship, not a location recommendation tool.
- **Primary/support:** V10 scatter/bubble and uncertainty panel; V11 source industry composition; V12 annual seating stock comparison. Unique nearest-sensor allocation is explained by a small schematic/legend, not a new geographic claim.
- **Controls:** 150/250/400m radius; predictor; 500m/1km uncertainty view (1km CI shows “withheld: insufficient blocks”); movement axis fixed to 2025. Independently, broad stocks/composition allow 2021–2025 and supplied CLUE small area. Source codes are a lazily loaded citywide detail mode; its area selector is disabled because code-by-area counts were not exported.
- **Limits:** no profitable-site ranking, revenue proxy, causal slider, speculative stock-to-footfall forecast or business birth/death inference. No cross-year scatter with 2021 stock and 2025 movement. Building-centroid positions, provisional sensor references, missing boundary clipping and spatial confounding constrain density. “Vacant Space records” is not “retail shop vacancy.” Stocks are not summed across years as one city's capacity.
- **Transition:** “Not every deviation has an explanation. The final view asks what deserves further investigation.”


The compact opening derives **+2.08% recorded seating** and **−1.33% occupied establishment records** from the 2021/2025 city stock endpoints, explicitly scoped to the entire CLUE reporting area. These stock changes are not openings/closures, seating use or financial outcomes.

The refined V10 uses readable predictor labels, radius and full-name location controls, preview/hold/keyboard selection, an area-proportional seating legend and an initially collapsed Advanced analysis section for the original block/axis choices. V11 uses four stable source-group colors, a linked interactive composition strip, counts and display-denominator percentages; detailed codes retain the fixed twelve plus vacancy mode, all-code selection and complete downloads. V12 uses a numbered capacity axis, exact selected-year indoor/outdoor/total stocks and area-dependent 2021–2025 changes with sign-aware headlines. V11/V12 share area while retaining separate year/unit/display controls; detailed industry scope stays explicitly citywide. Both full-width supporting sections and three-column guides accompany each visualization. See [commercial_review.md](commercial_review.md).

## 7. Days Outside the Usual Rhythm — `#extraordinary`

- **Question:** When does Melbourne break its usual rhythm?
- **Evidence:** 18,091 complete sensor-days scored in 2025–2026; 603 candidates at |robust residual|>4, 361 at >5. On 25 October 2026, 23 of 26 scored locations are unusually low under this baseline; no cause is assigned.
- **Narrative:** show the calendar as scores, not raw volume → select an unusual date → compare location rate with its nearby same-weekday reference → show how many sites concur and how the threshold changes candidates → end with the distinction between observation and explanation.
- **Primary/support:** V13 calendar and linked daily inspector. A top-40 unusual-hour list can be an explicit limited evidence table, not a claim that every hour has been exported.
- **Controls:** year 2025/partial 2026; threshold 4 or 5; positive/negative; date; qualifying location; observation/reference table. Selecting a year loads only that score shard. Whole-network threshold-5 concurrence is derived from the loaded full year scores, never from the truncated top-40 list.
- **Limits:** residual scores are not calibrated p-values. Unsupported dates are null/hatched; they are not quiet days. Retrospective baselines use future references. Weather, holidays, events and silent device issues are unresolved. No invented event labels, “most successful day” rankings or causal annotations.
- **Transition:** “The story is only as strong as the observations and decisions behind it.”

The compact opening preserves the fixed **23 of 26** finding, **25 October 2026**, score < −4. V13 is **“When the city breaks its pattern.”** A larger annual median-residual heatmap and linked month use a fixed quantitative blue/neutral/amber score legend; unsupported dates are hatched, never treated as zero activity. Frequent controls remain visible, screening threshold is under collapsed Advanced screening and the active screen is always shown. Candidate classification changes with threshold/direction; median values and colors do not.

Date inspector corrects the former inconsistent marker coordinates and uses a common bounded linear rate scale. Its observed mean hourly rates, local references, residuals, reference counts and screening flags come directly from the original shards. Filtering a location never changes the network denominator. Two full-width disclosures preserve source precision, readable metadata, full loaded-year evidence and the explicitly truncated top-40 hourly extract. No exact daily totals are inferred from rounded mean rates. Chapter 08's Calendar/Methods source and the closing transition remain unchanged. See [anomaly_review.md](anomaly_review.md).

## Methodology and data sources — `#methods`, `#sources`

Persistent “How this was measured” links are available before the footer. Show the three cohorts (10/14/26), units, partial-year cutoff, completeness thresholds, DST treatment, conditional interval definitions, source/reporting breaks and provisional coordinate meaning. V14 offers the ten-location matched-window coverage calendar, with explicit complete/incomplete/missing/DST/outside-span states.

Disclose the failed commercial prediction and algorithm-sensitive clustering; no numeric cluster assignments are shipped for map colouring. Sources name City of Melbourne pedestrian counts, current sensor metadata, CLUE establishments and hospitality seating, with access date, official links and CC BY notices. Credit transformations and state no endorsement. Weather is deferred. Include links to downloadable compact tables and repository methods, not automatic calls to source APIs.

## Visual language and layout

- Dark charcoal canvas `#0B0F14`, elevated ink surface `#141B24`; electric blue `#56B6FF`, violet `#B69CFF`, amber `#FFC266`. Exact type/spacing/motion tokens are in `website/contracts/design-tokens.json`.
- Display typography: generous editorial serif/system stack, large controlled line breaks; body system sans; tabular figures for quantitative labels. No external font request. A future self-hosted font requires its own licence and size review.
- One focal graphic with ample negative space, restrained rule lines and short paragraphs. Data labels and sample captions are part of the visual hierarchy, not hidden footnotes. No persistent filter sidebar, stacked KPI-card grid or generic dashboard chrome.
- Desktop ≥1024px: approximately 35% narrative / 65% figure, bounded sticky figure and discrete scroll steps. Tablet: stack at comfortable intervals. Mobile <768px: normal document flow, 2D defaults, no required pinned viewport, no hidden data behind hover.
- Body target 18px desktop / 16px mobile, 1.6 line-height, ~62-character measure; touch targets ≥44px. Headings can scale fluidly. Decorative glow never reduces quantitative edge/text contrast.
- All series have direct labels, line styles/markers or patterns as well as colour. Missing, zero and excluded are distinguishable in the table and graphic. “More movement” is not automatically coloured as economic success.

## Motion and accessibility acceptance

Use native scrolling, CSS sticky and IntersectionObserver. Scroll updates a meaningful annotation or comparison state; it does not hijack scroll, lock progress or require animation to read. Ordinary transitions target 180–300ms; playback is explicit, pausable, stops offscreen, and never starts a camera orbit automatically. Honour `prefers-reduced-motion`; state changes become immediate and decorative motion disappears.

Every figure has a title, concise takeaway, unit/period/cohort caption, keyboard-operable controls and an adjacent tabular alternative. Tooltips work on focus/tap as well as hover. Announce deliberate selections, not every scroll frame. Never steal focus on a scroll step. Native table/download/2D access remains available with WebGL unavailable. Camera rotation is optional; discrete rotate/reset controls and a top-down preset avoid drag-only interaction. Screen-reader users need not navigate individual 3D vertices.

The palette's specified foreground/background pairs are numerically checked; this is not a completed WCAG audit of an unbuilt interface. Text contrast targets 4.5:1 and essential non-text information 3:1, following [W3C text contrast](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html) and [non-text contrast](https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast.html). Reduced-motion behaviour follows the [platform preference](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/At-rules/@media/prefers-reduced-motion).

## Phase boundary

This phase delivers chapter design, contracts and compact assets. No HTML entry point, React components, chart rendering, application build, deployment workflow or published site is created. Browser usability, real-device animation, bundle sizes and accessibility acceptance must be measured during implementation.

## Updated Places chapter

Chapter label: **02 / WHERE DOES MELBOURNE MOVE?** Title: **A City in Motion**. Subtitle: **Same city. Different streets. Different rhythms.** A compact, data-derived fixed finding states that five different locations lead the 24 weekday profiles among the 26 qualifying references. It is distinct from the interactive leading-location headline and selected-location insight.

The main V03 question is where the recorded rhythm concentrates at each selected time. Local official Vicmap geometry makes the city recognizable, while explicitly provisional coordinates prevent historical-certainty claims. Circle area, 3D height and ranking bars use the same saved mean rates. Shared controls and four defined exploration presets preserve state between views. The story moves from Chapter 01 timing to recorded locations, then to fair historical comparisons in Chapter 03.

Transition: **“The city’s busiest places change with the hour. But how has that movement changed over the years?”** The two supporting disclosures consolidate the table/download and three-column methodology guide. See [places_review.md](places_review.md) for final behavior and validation.

## Chapter 08 and final editorial conclusion refinement

“What Melbourne’s Movement Reveals” precedes the compact “How This Was Measured” introduction, six evidence-backed editorial findings with links and visible qualifications. V14 is a categorical coverage story, with synchronized annual/month dates, source-exact counts, readable completeness and existing eligibility controls. Official sources use a two-column frozen-snapshot layout. The closing retains the identity and adds creator/portfolio/GitHub/frozen-date/back-to-top details. No new figure, data asset or analytical definition is introduced. See [methods_review.md](methods_review.md) for evidence mapping, interaction contracts, verification and remaining limitations.
