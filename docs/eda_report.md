# Melbourne in Motion — Phase 3 EDA report

Analysis run: 2026-12-26T04:31:13+11:00. Seed: 2026.

## What the data supports

The most defensible historical finding is a **plateau within the monitored cohort**, not uninterrupted citywide growth. The six-year fixed cohort contains **10 locations**; the calendar-standardized movement index rises from 100 in 2021 to 257.9 in 2025 and 257.0 in the matched 2026 window. The stronger same-modern-source check uses **14 locations** and estimates 2026 versus 2023 change of **-1.23%**, with four-week block-bootstrap 95% interval **[-3.82%, +1.41%]**. An interval spanning zero is consistent with stability; it does not prove zero change.

The 2025 shape analysis uses **26 qualifying locations**. The equal-location weekday profile peaks at **17:00**, versus **14:00** on weekends. The median location's weekend/weekday mean-hour rate ratio is **0.972**, but locations differ greatly. A near-equal median volume does not mean the same timing or location mix.

Friday/Saturday anchored nights have a median location rate **1.83 times** Monday–Thursday nights in the fixed cohort. Nighttime's share is approximately stable at the 2021 and 2026 endpoints under all three definitions; this is a share statement, not a spending or revenue statement.

Commercial correlations are modest and sensitive to proximity radius and spatial inference choices. The spatially held-out regression has negative R². Clustering passes a simple initial separation/stability screen but does not reproduce well under Ward clustering; numeric groups remain exploratory. Neither result supports a strong predictive or typological website claim.

## Scope, cohorts and statistical safeguards

Full methods, estimands, thresholds, exclusions and assumptions are in [eda_methods.md](eda_methods.md). Input quality decisions remain in [data_cleaning.md](data_cleaning.md). All 15 processed-file hashes were unchanged. No missing observation was made into zero movement. All counts are movements through sensor zones, not people, customers or revenue.

- Longitudinal: same stable IDs in every year; ≥95% daily observed-hour completeness and ≥90% annual eligible-date coverage. Comparison dates are Jan 1–Dec 23 in every year, excluding Feb 29 and both DST transition days.
- Contemporary: complete ordinary 24-hour days in 2025 and ≥90% annual day coverage, with the same conservative metadata screen.
- Known relocations, replacements, upgrades, metadata mismatches and missing metadata are excluded from these cohorts. Current reference coordinates remain provisional, even after those exclusions.
- Historical indices have fixed month × weekday weights and equal location weights. Pairwise block intervals use matched month/day records, at least five paired dates per seven-day slot, and shared four-week resampling across locations.
- Location-test q-values adjust all 30 primary location/contrast tests; block sign-flip assumptions and selection limits preclude causal or city-population interpretations. Modern-source comparisons form a separate supplementary family.
- Threshold envelopes are sensitivity ranges, not confidence bands. Spatial intervals are not produced when fewer than six spatial blocks are available.

## 1. Temporal activity patterns

The following profiles are equal-location summaries, so large-volume locations do not dominate normalized shapes. Full-day observations avoid manufacturing an apparent hourly peak from selective gaps.

| dow | normalized_rate |
| --- | --- |
| 1 | 0.889 |
| 2 | 1.000 |
| 3 | 1.032 |
| 4 | 1.083 |
| 5 | 1.095 |
| 6 | 1.049 |
| 7 | 0.849 |

Weekday/weekend location ratios illustrate why the network average is insufficient:

| sensor_id | sensor_description | weekend_to_weekday_rate |
| --- | --- | --- |
| 9 | Southern Cross Station | 0.143 |
| 109 | La Trobe St- William St (South) | 0.519 |
| 24 | Spencer St-Collins St (North) | 0.652 |
| 27 | QV Market-Peel St | 1.389 |
| 143 | Mounted on Toilet - Spencer Street, Batman Park | 1.348 |
| 25 | Melbourne Convention Exhibition Centre | 1.322 |

Contemporary cohort-threshold sensitivity:

| annual_threshold | sensors | median_weekend_weekday_ratio |
| --- | --- | --- |
| 0.800 | 29 | 0.988 |
| 0.900 | 26 | 0.972 |
| 0.950 | 21 | 0.984 |

The 2025 monthly normalized profile is highest in month **3** and lowest in month **6**. These are descriptive within-year patterns, not evidence that season or weather causes movement. Monthly weekday composition and unobserved calendar influences remain possible explanations.

| month | relative_rate |
| --- | --- |
| 1 | 0.930 |
| 2 | 0.986 |
| 3 | 1.094 |
| 4 | 1.036 |
| 5 | 0.954 |
| 6 | 0.865 |
| 7 | 0.953 |
| 8 | 1.012 |
| 9 | 0.971 |
| 10 | 1.086 |
| 11 | 1.033 |
| 12 | 1.080 |

| season | mean | median |
| --- | --- | --- |
| autumn | 1.028 | 1.031 |
| spring | 1.029 | 1.009 |
| summer | 0.998 | 1.017 |
| winter | 0.943 | 0.940 |

Review charts: `01_hourly_rhythms.png`, `02_weekly_heatmap.png`, `04_monthly_profile.png`.

## 2. Geographic activity

Ranks are busy **monitored points within the eligible sample**, not the busiest places in all Melbourne. The absence of a point does not imply low activity. No continuous footfall surface, historical small-area assignment or walking-network inference was produced.

| sensor_id | sensor_description | movements_per_hour | night_rate | day_rate | complete_days |
| --- | --- | --- | --- | --- | --- |
| 41 | Flinders La-Swanston St (West) | 1,610.294 | 673.105 | 2,279.714 | 362 |
| 4 | Town Hall (West) | 1,550.889 | 616.160 | 2,218.552 | 363 |
| 84 | Elizabeth St - Flinders St (East) - New footpath | 1,215.613 | 480.614 | 1,740.612 | 362 |
| 3 | Melbourne Central | 1,086.191 | 564.515 | 1,458.817 | 363 |
| 24 | Spencer St-Collins St (North) | 904.577 | 297.273 | 1,338.365 | 358 |
| 25 | Melbourne Convention Exhibition Centre | 719.455 | 241.350 | 1,060.958 | 354 |
| 58 | Bourke St - Spencer St (North) | 686.043 | 229.330 | 1,012.267 | 362 |
| 133 | I-Hub Southern Cross Station - Lonsdale Street Entrance - South | 636.417 | 256.683 | 907.655 | 363 |

Current reference positions can support a clearly qualified 2025 point map. Historical coordinate certification is unavailable. Sensor relocation or count-zone differences can create false geographic trends, so locations failing the conservative screen are absent rather than geocoded speculatively.

Review charts: `05_location_day_night.png`, `08_monitored_point_map.png`. Per-location weekday/weekend hour profiles are saved in `location_hour_profiles_2025.csv`; they support later time sliders without interpolating citywide movement.

## 3. Nighttime activity

Primary night: 20:00–05:59. A Friday night includes the following Saturday morning. Night-of-week rates require every hour of the chosen night; clock-day shares are calculated separately on complete days. Alternative definitions test the dependence on window length.

| year | 18–06 | 20–06 | 22–04 |
| --- | --- | --- | --- |
| 2021 | 26.997 | 14.997 | 6.803 |
| 2022 | 29.553 | 17.409 | 8.409 |
| 2023 | 28.539 | 16.404 | 7.778 |
| 2024 | 27.302 | 15.308 | 7.064 |
| 2025 | 27.218 | 14.989 | 6.726 |
| 2026 | 27.193 | 14.950 | 6.722 |

Entries above are percentages of recorded movement, averaged equally across locations, not shares of people or spending. Definition windows contain different numbers of hours; compare trends within each definition rather than raw shares across definitions.

| night_dow | mean_location_rate | sensors |
| --- | --- | --- |
| 1 | 163.916 | 10 |
| 2 | 185.878 | 10 |
| 3 | 200.467 | 10 |
| 4 | 247.596 | 10 |
| 5 | 358.478 | 10 |
| 6 | 365.152 | 10 |
| 7 | 181.114 | 10 |

Practical use: test location-specific service-hour or staffing hypotheses against the observed flow clock. Conversion, sales and cost information would still be needed for a commercial operating decision.

## 4. Historical change and local divergence

| year | index_2021_100 | sensors |
| --- | --- | --- |
| 2021 | 100.000 | 10 |
| 2022 | 190.308 | 10 |
| 2023 | 252.505 | 10 |
| 2024 | 257.435 | 10 |
| 2025 | 257.925 | 10 |
| 2026 | 257.049 | 10 |

Across the nine day/annual threshold combinations, the 2026 index ranges **214.7–257.0**, with **4–14** locations. Holding the primary cohort fixed, varying only the daily threshold gives **257.0–257.0**. The 2021-to-2026 direction is robust in this analysis, while magnitude is sensitive to which locations qualify.

| target | baseline | sensors | change_percent | ci_low | ci_high |
| --- | --- | --- | --- | --- | --- |
| 2025 | 2021 | 10 | 158.358 | 114.687 | 228.827 |
| 2026 | 2025 | 10 | -0.658 | -3.185 | 2.339 |
| 2026 | 2021 | 10 | 155.987 | 114.963 | 228.201 |

These pairwise changes use matched weekly slots and are not identical estimands to the standardized index. Their intervals quantify conditional temporal variation and preserve shared calendar shocks; they do not account for all measurement-system changes or establish population-level certainty.

Modern-source-only check, avoiding the legacy/bridge transition:

| year | index_2023_100 | sensors |
| --- | --- | --- |
| 2023 | 100.000 | 14 |
| 2024 | 98.769 | 14 |
| 2025 | 100.394 | 14 |
| 2026 | 98.677 | 14 |

Selected 2026 versus 2025 location effects, ordered by estimated change:

| sensor_description | change_percent | ci_low | ci_high | matched_days | paired_week_slots | bh_q_all_location_contrasts |
| --- | --- | --- | --- | --- | --- | --- |
| Lincoln-Swanston (West) | -14.790 | -19.106 | -9.892 | 333 | 50 | 0.003 |
| Flinders St- ACMI | -9.615 | -14.216 | -5.073 | 330 | 49 | 0.005 |
| Flinders La-Swanston St (West) | -9.094 | -15.322 | -1.171 | 333 | 49 | 0.060 |
| Bourke St - Spencer St (North) | -6.431 | -8.826 | -4.197 | 345 | 51 | 0.001 |
| Southern Cross Station | -3.257 | -6.683 | 0.721 | 352 | 51 | 0.060 |
| Spencer St-Collins St (North) | 4.196 | -0.414 | 9.482 | 342 | 50 | 0.118 |
| La Trobe St (North) | 5.691 | -2.180 | 14.824 | 352 | 51 | 0.269 |
| Flinders Ln -Degraves St (South) | 6.128 | 3.629 | 8.458 | 350 | 51 | 0.001 |
| Bourke Street Mall (South) | 7.909 | -1.094 | 18.493 | 350 | 51 | 0.215 |
| Melbourne Central | 12.687 | 6.809 | 18.702 | 350 | 51 | 0.002 |

The cohort-wide plateau masks different local trajectories. Prefer the supplied estimates, intervals, matched sample sizes and q-values over ranking tiny percentage differences. These effects do not identify the causes of change.

### Source-boundary diagnostic

| year | median | min | max |
| --- | --- | --- | --- |
| 2021 | 111.713 | 2.952 | 209.909 |
| 2022 | 5.608 | -18.916 | 19.134 |
| 2023 | 3.458 | -19.769 | 19.676 |

The table compares four weeks before and after 1 November, standardized over weekday within sensor. It does not show a uniquely large 2022 boundary jump relative to the control-year windows; it is too limited to certify instrument equivalence. The much larger 2021 calendar-window shift is a descriptive change, without event attribution.

| source | observations | recorded_zeros | recorded_zero_fraction |
| --- | --- | --- | --- |
| bridge | 1482062 | 344 | 0.000 |
| current | 1635608 | 143 | 0.000 |
| legacy | 1079153 | 34078 | 0.032 |

Recorded-zero prevalence differs substantially across source periods. Sensor mix, activity and reporting rules can all contribute. The analysis neither assumes modern missing hours were suppressed zeros nor claims reporting equivalence. Legacy-to-modern historical magnitude has an additional measurement comparability limitation; the 2023–2026 check is therefore especially valuable.

## 5. Commercial activity and spatial relationships

Citywide CLUE annual stock summaries (not unique enterprises):

| census_year | occupied_establishment_records | vacant_records | indoor | outdoor | total_seats |
| --- | --- | --- | --- | --- | --- |
| 2021 | 14511 | 5401 | 145748 | 31304 | 177052 |
| 2022 | 13828 | 5831 | 141030 | 31311 | 172341 |
| 2023 | 14098 | 5573 | 141737 | 31088 | 172825 |
| 2024 | 14337 | 5335 | 150374 | 30998 | 181372 |
| 2025 | 14318 | 5334 | 150866 | 29860 | 180726 |

Between 2021 and 2025, occupied establishment records change **-1.33%**. Recorded indoor seats change **+3.51%**, outdoor seats **-4.61%**, and total seats **+2.08%**. These stock changes are not demand, occupancy or profitability changes. Vacant records are all CLUE Vacant Space records, not a retail-shop vacancy rate.

The 2025 relationship analysis uniquely allocates each establishment/capacity row to its nearest qualifying point within 150m/250m/400m. Areas are nonoverlapping capped nearest-sensor partitions estimated on a 10m grid. Each record is counted at most once per year/radius. Geographic boundaries, building-centroid location, pedestrian barriers and the nonrandom monitoring network limit the resulting density proxy.

Primary 250m associations; intervals below use 500m spatial blocks:

| radius_m | spatial_block_m | variable | n | spatial_blocks | spearman_rho | ci_low | ci_high |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 250 | 500 | occupied_density | 26 | 14 | 0.335 | -0.135 | 0.594 |
| 250 | 500 | seats_density | 26 | 14 | 0.361 | -0.022 | 0.701 |
| 250 | 500 | retail_share | 25 | 14 | 0.335 | -0.151 | 0.683 |
| 250 | 500 | food_share | 25 | 14 | -0.170 | -0.439 | 0.340 |
| 250 | 500 | vacancy_share | 25 | 14 | -0.073 | -0.467 | 0.364 |

At 1km there are only five spatial blocks, below the six-block inference rule, so those intervals are **withheld**. This is an unsuccessful uncertainty check, not evidence of a null or significant association.

| radius_m | spatial_block_m | variable | n | spatial_blocks | spearman_rho | ci_low | ci_high |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 150 | 500 | occupied_density | 26 | 14 | 0.381 | -0.120 | 0.647 |
| 150 | 500 | seats_density | 26 | 14 | 0.231 | -0.186 | 0.604 |
| 250 | 500 | occupied_density | 26 | 14 | 0.335 | -0.135 | 0.594 |
| 250 | 500 | seats_density | 26 | 14 | 0.361 | -0.022 | 0.701 |
| 400 | 500 | occupied_density | 26 | 14 | 0.382 | -0.064 | 0.590 |
| 400 | 500 | seats_density | 26 | 14 | 0.435 | 0.059 | 0.683 |

The fixed four-feature Ridge model yields spatially held-out log-rate **R²=-0.482**, using n=25 and 5 spatial groups. It fails to provide useful held-out prediction on this sample. Do not deploy it, translate it into revenue predictions, or optimize thresholds until it produces a desired relationship.

Fixed contemporary catchment inventories for 2021–2025 are retained for inspection, but historical location uncertainty prevents treating them as a certified commercial/movement panel. Small-area and industry annual summaries are available independently of sensor locations.

## 6. Location profile clustering

| k | silhouette | davies_bouldin | minimum_cluster_size | bootstrap_ari_mean | bootstrap_ari_p10 | ward_agreement_ari | half_year_ari |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 2 | 0.365 | 0.991 | 4 | 0.965 | 1.000 | 0.306 | 1.000 |
| 3 | 0.234 | 1.049 | 1 | 0.982 | 0.985 | 0.593 | 1.000 |
| 4 | 0.172 | 1.153 | 1 | 0.738 | 0.578 | 0.446 | 0.874 |
| 5 | 0.217 | 1.009 | 1 | 0.609 | 0.434 | 0.258 | 0.524 |
| 6 | 0.199 | 1.079 | 1 | 0.597 | 0.272 | 0.576 | 0.417 |

The best initial candidate is **k=2** among 26 locations, with silhouette **0.365** and mean block-bootstrap ARI **0.965**. However, Ward agreement is only **0.306**. Two PCA axes explain **71.8%** of transformed profile variance. Overall supported-segmentation flag: **False**.

Numeric assignments are exploratory, not validated neighbourhood types. The initial screen and subsequent replication-based downgrade are both recorded. No unsupported semantic labels such as tourist, commuter or entertainment district are assigned from clustering alone. PCA positions are not geographic coordinates.

## 7. Unusual days and hours

The retrospective robust screen scores **18,091 sensor-days** and **398,596 sensor-hours**. At |z|>4 it flags **603 days** and **13,772 hours**; at >5 those counts fall to **361** and **8,764**. These are screening candidates, not multiple-testing-calibrated discoveries.

| observation_date | scored_sensors | positive_candidates | negative_candidates | median_z | positive_fraction | negative_fraction | extreme_fraction |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 2026-10-25 | 26 | 0 | 23 | -5.393 | 0.000 | 0.885 | 0.885 |
| 2025-01-27 | 26 | 0 | 19 | -5.121 | 0.000 | 0.731 | 0.731 |
| 2025-07-02 | 24 | 0 | 15 | -5.025 | 0.000 | 0.625 | 0.625 |
| 2026-10-01 | 26 | 0 | 16 | -4.153 | 0.000 | 0.615 | 0.615 |
| 2026-12-22 | 24 | 0 | 12 | -3.912 | 0.000 | 0.500 | 0.500 |

On **2026-10-25**, 23 of 26 scored locations are unusually low under the local model. Date, completeness, reference count and source-level reporting checks must accompany such candidates. No event cause is assigned.

| observation_date | observed_hour_rows | sensors | observed_rate | reported_zero_rows |
| --- | --- | --- | --- | --- |
| 2025-01-27 | 624 | 26 | 313.385 | 0 |
| 2025-06-09 | 623 | 26 | 363.422 | 0 |
| 2025-07-02 | 622 | 26 | 365.908 | 0 |
| 2025-12-25 | 624 | 26 | 458.910 | 0 |
| 2026-01-09 | 623 | 26 | 401.159 | 0 |
| 2026-06-04 | 623 | 26 | 416.568 | 0 |
| 2026-06-13 | 624 | 26 | 438.327 | 0 |
| 2026-10-01 | 624 | 26 | 416.197 | 0 |
| 2026-10-25 | 624 | 26 | 221.513 | 0 |
| 2026-12-22 | 576 | 24 | 453.205 | 0 |

Reported zero counts, despite nominal completeness, can still indicate device problems. The source-level review above cannot distinguish all such faults from genuine low activity. A high/low anomaly should remain an annotation candidate until independent evidence supports an interpretation.

## Recommended storytelling chapters

1. **How to read a city in motion:** coverage, movements versus people, and a fixed cohort.
2. **Different clocks, similar daily volume:** weekday/weekend rhythms and location contrasts.
3. **A higher level, then a plateau:** matched indices, modern-source check and divergent local changes.
4. **When the city stays active:** anchored Friday/Saturday nights and definition sensitivity.
5. **Footfall and commercial capacity are different signals:** annual CLUE stocks and inconclusive spatial models.
6. **Days that deserve a closer look:** retrospective anomaly candidates with evidence requirements.
Clustering belongs in an exploratory methodology appendix unless later replication improves; it is not a primary narrative chapter.

## Remaining limitations and unsuccessful analyses

- Ten stable long-term locations and 26 contemporary locations do not represent all Melbourne. Cohort choice materially changes long-term magnitude.
- Current reference coordinates lack a complete effective-dated history. Known geographic failures are excluded, not repaired; provisional coordinates are not historical proof.
- Missingness may depend on activity and reporting. High completeness and strict-day sensitivity reduce, but cannot eliminate, selection bias.
- Legacy/modern source changes, device detection zones, time-varying behaviour and reporting conventions remain possible measurement confounders.
- 2026 ends on 23 December. No full-year 2026 claim or comparison with unmatched full-year totals is made.
- Coarse spatial-block inference is underpowered; the commercial predictive model fails spatial validation. No financial or causal effect is inferred.
- Ward clustering does not replicate the KMeans partition. Numeric labels are retained solely for review.
- The anomaly model omits weather, holidays, school calendars and independently verified events; candidate counts depend on screening thresholds.
- Summary CIs are conditional resampling intervals, not proof of random-sampling representativeness. No p-value establishes causal explanation.

## Reproducibility and local artifacts

```sh
.venv/bin/python scripts/validate_processed.py
.venv/bin/python scripts/eda.py
.venv/bin/python scripts/report_eda.py
.venv/bin/python -m unittest discover -s tests -v
```

This run produced 37 compact CSV tables, including the report's annual-stock summary. PNG charts are in `analysis/charts/` and are intentionally local/ignored; feature intermediates are in `data/analysis/`. Scripts, SQL, small tables, an unexecuted review notebook and documentation are committed. The complete ranked visualization plan is in [visualization_candidates.md](visualization_candidates.md), and editorial evidence is in [story_candidates.md](story_candidates.md).
