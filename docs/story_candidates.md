# Story candidates — Melbourne in Motion

These are editorial candidates from the approved Phase 3 source snapshot, not predetermined narratives. Values come from committed compact tables in `analysis/tables/`; intervals are conditional resampling intervals, not city-population confidence intervals. Full methods and limitations are in `eda_methods.md` and `eda_report.md`.

## 1. A higher level, then a plateau

**Priority: lead chapter. Evidence: comparatively strong within the selected cohort.**

The ten-location calendar-standardized index is 100 in 2021, 190.3 in 2022, 252.5 in 2023, 257.4 in 2024, 257.9 in 2025 and 257.0 in the matched 2026 window. The matched-date 2026/2025 rate change is −0.66%, interval [−3.19%, +2.34%]. A separate 14-location modern-source cohort estimates 2026/2023 change −1.23%, interval [−3.82%, +1.41%]. This is consistent with a plateau, not proof of exactly zero change.

Use a cohort-controlled index with the cutoff and sample size visible. Let the reader inspect threshold/cohort sensitivity. The 2026 index spans approximately 214.7–257.0 across the nine sensitivity combinations, so avoid presenting “157% growth” as a precise citywide number. The 2021 benchmark is unusually low relative to later years; no pre-2021 recovery benchmark or causal event explanation has been established. The legacy/modern source boundary and recorded-zero prevalence remain additional reasons to foreground the modern-source check.

Evidence: `historical_indices.csv`, `historical_threshold_sensitivity.csv`, `fixed_cohort_day_threshold_sensitivity.csv`, `matched_change_intervals.csv`, `modern_source_indices.csv`, `source_boundary_review.csv`, `source_zero_count_audit.csv`.

## 2. The plateau hides different local trajectories

**Priority: lead companion. Evidence: useful exploratory matched-location effects.**

For matched Jan 1–Dec 23 dates in 2026 versus 2025, Melbourne Central increases about **12.7%** (interval +6.8% to +18.7%), while Lincoln–Swanston (West) declines about **14.8%** (−19.1% to −9.9%). Both pass the exploratory global 30-test BH correction at 5%. They have 350 and 333 analyzed matched days respectively, with 51 and 50 qualifying weekly slots. Lincoln–Swanston has 337 candidate matched dates, four of which lie in a slot failing the five-date minimum and do not enter the effect calculation. Bourke St–Spencer St (North) also declines about 6.4%, while Flinders Lane–Degraves St (South) increases about 6.1%.

Show diverging location traces/forest intervals beside the cohort aggregate, rather than a “winners and losers” league table. Sensor movements can change for many reasons; these are not business performance rankings or proof that demand moved from one place to another. Keep q-values and matched exposures available in the methods panel.

Evidence: `location_matched_changes.csv`, `location_calendar_indices.csv`, `longitudinal_cohort.csv`.

## 3. Similar daily volume, different clocks

**Priority: main chapter. Evidence: strong descriptive 2025 pattern.**

Across 26 conservative locations and complete ordinary days, the weekday normalized profile peaks at 17:00. Weekends have a broad early-afternoon crest, with the sampled mean maximum at 14:00. Do not imply that 14:00 is a precisely estimated citywide peak. The median weekend/weekday rate ratio is **0.972**, yet location ratios range from **0.143 at Southern Cross Station** to **1.389 at QV Market–Peel St**. Melbourne Convention Exhibition Centre is approximately **1.322**.

Use the weekly heatmap to introduce the overall clock, then reveal contrasting monitored points. Plausible operational use: design site-specific service-hour or staffing experiments. The data cannot determine conversion, staffing profitability or event attendance.

Evidence: `hourly_weekday_weekend.csv`, `weekly_profile.csv`, `weekend_location_ratios.csv`, `location_hour_profiles_2025.csv`, `contemporary_threshold_sensitivity.csv`.

## 4. Friday night extends into Saturday morning

**Priority: main chapter. Evidence: good descriptive timing contrast.**

With night defined as 20:00–05:59 and anchored to its evening date, the median fixed-cohort location's Friday/Saturday rate is **1.83×** its Monday–Thursday night rate in 2025. Clock-day night share is about **15.0%** at both the 2021 and 2026 endpoints; alternative 18:00–05:59 and 22:00–03:59 definitions also show little endpoint share change. A stable share is not evidence that absolute nighttime movement or spending stayed constant.

Build an explicit midnight bridge: Saturday 01:00 belongs to Friday night in this comparison. Display hourly means, not unadjusted totals across windows of different lengths. This is pedestrian timing relevant to nighttime services, not a financial measure of the nighttime economy.

Evidence: `night_of_week_profile.csv`, `nighttime_share_sensitivity.csv`, `monitored_location_ranks_2025.csv`.

## 5. Commercial capacity is a different signal from movement

**Priority: careful context chapter. Evidence: stock totals clear; relationship inconclusive.**

CLUE occupied establishment records decline from **14,511 in 2021 to 14,318 in 2025** (−1.33%). Indoor seating rises from **145,748 to 150,866** (+3.51%), while outdoor seating falls from **31,304 to 29,860** (−4.61%). Total recorded seats rise approximately **2.08%**. These are annual stocks, not unique companies, occupancy, demand or sales.

The 26-location 2025 spatial cross-section gives primary 250m Spearman rho approximately **0.34 for occupied-establishment density** and **0.36 for seating density**. Radius and spatial-block uncertainty matter: only five 1km blocks are available, so those intervals are withheld; 500m-block intervals are broad. The spatially held-out model has **R²≈−0.48** on log movement rate. There is no supported footfall-to-revenue model.

The useful story is why movements and commercial inventory should be shown together **without being treated as substitutes**. A buffer explorer can explain unique allocation and uncertainty, not imply that adding seats will cause more movement. All five years of commercial inventories are available, but historical reference-coordinate uncertainty prevents a certified spatial causal panel.

Evidence: `commercial_citywide_stock_summary.csv`, `commercial_small_area_annual.csv`, `seating_small_area_annual.csv`, `commercial_catchments.csv`, `commercial_associations.csv`; model result in `docs/eda_metrics.json`.

## 6. Some days deserve a closer look

**Priority: optional final chapter, pending interpretation checks. Evidence: screening only.**

The 2025–2026 robust model scores **18,091 sensor-days** and flags **603** at |z|>4, falling to **361** at >5. On **25 October 2026**, **23 of 26** scored locations are unusually low against their local same-weekday baseline. The candidate remains unusual with complete observation profiles, but no event or weather cause has been established. The reporting review checks observed rows and recorded zeros; it cannot exclude every silent device or ingestion error.

Show observed versus local baseline, reference count, completeness and cross-location concurrence together. Never render an invented event annotation. A quiet-looking day can be a behaviour change, a calendar effect, a measurement issue, or several together.

Evidence: `unusual_network_days.csv`, `unusual_days.csv`, `unusual_hours.csv`, `anomaly_reporting_review.csv`; full scored-day intermediate remains local under `data/analysis/`.

## Methodology interlude: the network is not the city

**Priority: persistent framing, not an optional disclaimer.**

Only ten locations meet all six-year stability/completeness conditions; 26 qualify for contemporary 2025 profiles. Missing hours are unknown, not zero movement. Coordinates are provisional current references even after excluding known changes. Put cohort size, date window and eligibility next to the main charts. A coverage reveal is both visually useful and necessary to prevent an expanding sensor network from being mistaken for increasing city activity.

Evidence: `longitudinal_cohort.csv`, `network_coverage_context.csv`, Phase 2 completeness Parquet and `docs/data_cleaning.md`.

## Hold back: named neighbourhood types from clustering

KMeans k=2 has silhouette about **0.365**, high within-method week-bootstrap stability and matching first/second-half partitions. However, agreement with Ward is only **ARI≈0.306**. The numeric two-group partition is algorithm-sensitive; `classification_supported=False`. Keep it in the exploratory appendix. Do not label locations “tourist”, “commuter” or “entertainment” districts solely from this result.

Evidence: `cluster_quality.csv`, `location_clusters.csv`, `cluster_hour_week_profiles.csv`.

## Claims to exclude

- Citywide unique visitor numbers or percentages inferred from these sensors.
- Full-year 2026 totals, interpolated missing hours, or historical maps with invented effective-dated positions.
- Attribution to a named event without independent evidence.
- Business births/deaths inferred from trading-name changes or property identifiers.
- Revenue, profitability, occupancy or causal return from pedestrian counts or seats.
- A continuous geographic heat surface implying coverage between monitored points.
