# Frontend data dictionary — frozen Phase 4 assets, current presentation mapping

Asset definitions originated in `scripts/export_frontend.py`; presentation mapping updated for the weekly merge. contract version 1.0.0. All paths below are relative to `website/public/data/v1/`. The assets contain chart aggregates, not a browser copy of the hourly database.

## Transport and limits

Initial uncompressed data: **20,060 bytes**. Total uncompressed data, including all optional/year shards and manifest: **2,119,220 bytes**. Limits: 1,000,000 / 10,000,000 bytes. No exception is needed. These are data-only budgets; JavaScript, HTML, CSS and fonts have separate targets in frontend_architecture.md.

`manifest.json` maps stable asset IDs to content-hashed filenames, byte counts, SHA-256 and loading policy. Assets must be resolved relative to the manifest URL, including the GitHub Pages repository base. Compression estimates are diagnostic; `.gz` serving is not assumed. Initial requests: manifest + bootstrap only.

## Shared contract

Each asset has `schema_version`, `id`, `meta`, `tables`, `parameters`. Metadata declares period, cohort IDs, units/aggregation, uncertainty and limitations. Each table contains aligned `columns`, `types`, `units`, `nullable`, and positional `rows`. Columns are ordered; use header lookup, never hard-coded guessed positions. Dates are ISO local dates in Australia/Melbourne. No NaN/Infinity is legal JSON; null means unavailable/not applicable/withheld and is not zero.

Tabular floating values are rounded to eight decimal places for serialization (at most 0.000000005 decimal rounding error); parameters may retain original source precision. Identifiers and counts stay integers or source strings. Industry codes remain four-character strings. Coordinate precision is preserved; positions are still provisional. Nullable lists describe this frozen snapshot, not a guarantee about every future release. Schema changes require a version increment.

JSON Schema: `website/contracts/frontend.schema.json`. TypeScript contract: `website/contracts/data.ts`. The Python validator additionally checks row widths/types, domains, sample accounting, full input fingerprints and source agreement.

## Cohorts and supported filters

- `longitudinal`: ten fixed locations, 2021–2026, Jan 1–Dec 23; ≥95% daily and ≥90% annual eligibility.
- `modern`: fourteen fixed locations, 2023–2026 under the same matched-period thresholds.
- `contemporary`: twenty-six locations, full 2025 complete ordinary days, ≥90% annual day eligibility.
- History exposes nine precomputed threshold pairs for the six-year mode only and their actual membership. Sensitivity has no CI; modern mode keeps fixed 0.95/0.90 thresholds. Primary matched effects support only [2025,2021], [2026,2025], [2026,2021]; the modern family supports [2026,2023]. Local annual historical traces are primary ten-location data only.
- Temporal/geographic day-type profiles and ranks are 2025 only. Map coordinates are never historical positions; no historical map year control is supported.
- Night definitions are 20–06, 18–06, 22–04. Evening-anchored location/weekday rates and cohort-level clock-day shares are distinct. Individual annual shares are not exported.
- Commercial scatter is locked to 2025. Broad CLUE stocks/composition independently support 2021–2025 and small areas; individual-code detail is citywide only. Radius choices 150/250/400m are uniquely allocated catchments, not overlapping buffer sums.
- Anomaly calendars support 2025 and partial 2026. Year score shards load on demand. Coverage shards show the ten-location matched window, not a complete network activity census.

## Chart-to-asset dependencies

| View | Chapter | Required assets | Optional assets | 2D / accessible fallback |
|---|---|---|---|---|
| V01 | pulse | bootstrap | rhythm-locations | linear hourly plot and table |
| V02 | pulse | rhythm-network | rhythm-locations | weekday/hour table |
| V03 | city | locations, rhythm-locations | local geography/melbourne-context.json for map views | synchronized rankings, exact-reference 2D map, shared table/download |
| V04 | plateau | history | none | indexed line table |
| V05 | plateau | history | none | effect/interval/sample-size table |
| V06 | rhythms | history, rhythm-locations | none | paired location tables |
| V07 | rhythms | distributions | none | binned frequency table |
| V08 | night | night | none | evening-anchored weekday rate table |
| V09 | night | night | none | year/definition/share table |
| V10 | commercial | commercial, locations | none | catchment and correlation table |
| V11 | commercial | commercial | industry-detail | industry record counts table |
| V12 | commercial | commercial | none | annual indoor/outdoor capacity table |
| V13 | extraordinary | anomaly-network | anomalies-2025, anomalies-2026 | date and sensor score tables |
| V14 | methods | none | coverage-2021, coverage-2022, coverage-2023, coverage-2024, coverage-2025, coverage-2026 | date/status/coverage table |

## Asset inventory

| ID | Loading | Bytes | Gzip estimate | Tables / rows |
|---|---|---:|---:|---|
| bootstrap | initial | 5,806 | 2,729 | hourly: 48, names: 29 |
| rhythm-network | chapter | 5,782 | 2,643 | weekly: 168, weekday: 7, monthly: 12, seasons: 4, cohort_sensitivity: 3 |
| rhythm-locations | chapter | 205,709 | 72,993 | hourly: 1,248, weekly: 4,368, weekend_ratios: 26 |
| locations | chapter | 6,186 | 2,561 | locations: 26 |
| history | chapter | 15,884 | 5,258 | indices: 6, modern_indices: 4, local_indices: 60, effects: 30, modern_effects: 14, change_intervals: 3, modern_interval: 1, threshold_sensitivity: 54, fixed_cohort_sensitivity: 18, boundary_review: 30, recorded_zeros: 3 |
| distributions | chapter | 36,312 | 8,177 | histograms: 2,080, exposures: 52 |
| night | chapter | 53,852 | 13,931 | shares: 18, night_of_week: 126, location_nights: 1,260 |
| commercial | chapter | 29,829 | 8,194 | catchments_2025: 78, associations: 30, city_stocks: 5, area_stocks: 65, composition_groups: 260 |
| industry-detail | on-demand | 99,585 | 13,689 | industry: 1,891 |
| anomaly-network | chapter | 58,303 | 12,112 | calendar: 722, top_network_days: 30, top_sensor_days: 40, top_sensor_hours: 40, reporting_review: 10 |
| anomalies-2025 | on-demand | 439,018 | 159,122 | scores: 9,216 |
| anomalies-2026 | on-demand | 422,213 | 153,365 | scores: 8,875 |
| coverage-2021 | on-demand | 118,861 | 11,976 | coverage: 3,570 |
| coverage-2022 | on-demand | 118,657 | 11,951 | coverage: 3,570 |
| coverage-2023 | on-demand | 119,487 | 12,027 | coverage: 3,570 |
| coverage-2024 | on-demand | 120,248 | 11,921 | coverage: 3,570 |
| coverage-2025 | on-demand | 119,067 | 11,887 | coverage: 3,570 |
| coverage-2026 | on-demand | 126,718 | 11,735 | coverage: 3,570 |
| methods | on-demand | 3,449 | 1,581 |  |

## Final schemas and semantics

### bootstrap

Introductory 2025 equal-location profiles; names and approved cohort definitions.

Period: `{"start": "2025-01-01", "end": "2025-12-31", "basis": "complete ordinary 24-hour days"}`. Cohorts: contemporary, longitudinal.

Uncertainty: `{"kind": "descriptive_not_estimated"}`.

**hourly** — 48 rows.

Table-specific scope: contemporary, n=26.

| Field | Type | Unit | Null present |
|---|---|---|---|
| is_weekend | boolean | Saturday/Sunday clock-day indicator | False |
| hour | integer | Melbourne hour 0–23 | False |
| mean_profile_percent | number | equal-location mean percent of typical 24-hour profile | False |
| median_movements_per_hour | number | median of location mean hourly rates | False |
| sensors | integer | number of sensor locations | False |

**names** — 29 rows.

Table-specific scope: lookup catalog for all approved cohort/preset IDs; catalog size is not a chart sample size.

| Field | Type | Unit | Null present |
|---|---|---|---|
| sensor_id | integer | sensor identifier | False |
| sensor_description | string | source location name | False |

### rhythm-network

Per-location weekly/day-type means normalized before equal-location averaging.

Period: `{"start": "2025-01-01", "end": "2025-12-31", "basis": "complete ordinary 24-hour days"}`. Cohorts: contemporary.

Uncertainty: `{"kind": "descriptive_not_estimated"}`.

**weekly** — 168 rows.

| Field | Type | Unit | Null present |
|---|---|---|---|
| dow | integer | ISO weekday 1=Monday | False |
| hour | integer | Melbourne hour 0–23 | False |
| profile_percent | number | percent of location typical 168-hour profile | False |

**weekday** — 7 rows.

| Field | Type | Unit | Null present |
|---|---|---|---|
| dow | integer | ISO weekday 1=Monday | False |
| normalized_rate | number | location-relative daily rate, annual mean=1 | False |

**monthly** — 12 rows.

| Field | Type | Unit | Null present |
|---|---|---|---|
| month | integer | month 1–12 | False |
| relative_rate | number | location-relative rate, annual profile=1 | False |

**seasons** — 4 rows.

| Field | Type | Unit | Null present |
|---|---|---|---|
| season | string | category / identifier | False |
| mean | number | mean location-relative seasonal rate | False |
| median | number | median location-relative seasonal rate | False |

**cohort_sensitivity** — 3 rows.

| Field | Type | Unit | Null present |
|---|---|---|---|
| annual_threshold | number | minimum eligible-date coverage fraction | False |
| sensors | integer | number of sensor locations | False |
| median_weekend_weekday_ratio | number | dimensionless | False |

### rhythm-locations

2025 means on complete ordinary days; weekly normalization is per location.

Period: `{"start": "2025-01-01", "end": "2025-12-31", "basis": "complete ordinary 24-hour days"}`. Cohorts: contemporary.

Uncertainty: `{"kind": "descriptive_not_estimated"}`.

**hourly** — 1,248 rows.

| Field | Type | Unit | Null present |
|---|---|---|---|
| sensor_id | integer | sensor identifier | False |
| is_weekend | boolean | Saturday/Sunday clock-day indicator | False |
| hour | integer | Melbourne hour 0–23 | False |
| movements_per_hour | number | mean movements per observed hour | False |
| observations | integer | eligible observations in this cell | False |
| profile_percent | number | percent of location typical 24-hour day-type profile | False |

**weekly** — 4,368 rows.

| Field | Type | Unit | Null present |
|---|---|---|---|
| sensor_id | integer | sensor identifier | False |
| dow | integer | ISO weekday 1=Monday | False |
| hour | integer | Melbourne hour 0–23 | False |
| movements_per_hour | number | mean movements per observed hour | False |
| observations | integer | eligible observations in this cell | False |
| profile_percent | number | percent of location typical 168-hour profile | False |

**weekend_ratios** — 26 rows.

| Field | Type | Unit | Null present |
|---|---|---|---|
| sensor_id | integer | sensor identifier | False |
| weekend_to_weekday_rate | number | ratio of location weekend/weekday mean hourly rates | False |

### locations

Reference coordinates and 2025 observed rates; no spatial interpolation.

Period: `{"start": "2025-01-01", "end": "2025-12-31", "basis": "complete ordinary 24-hour days"}`. Cohorts: contemporary.

Uncertainty: `{"kind": "descriptive_not_estimated"}`.

**locations** — 26 rows.

| Field | Type | Unit | Null present |
|---|---|---|---|
| sensor_id | integer | sensor identifier | False |
| sensor_description | string | source location name | False |
| latitude | number | WGS84 latitude degrees | False |
| longitude | number | WGS84 longitude degrees | False |
| movements_per_hour | number | mean movements per observed hour | False |
| night_rate | number | mean movements/hour, clock hours 20–05 | False |
| day_rate | number | mean movements/hour, clock hours 06–19 | False |
| complete_days | integer | complete ordinary sensor-days | False |
| geography_status | string | coordinate reliability category | False |
| geography_display_year | integer | permitted contemporary geographic display year | False |

### history

Index: fixed 2025 month×weekday weights, equal location weights. Changes: matched weekly-rate estimand.

Period: `{"start": "2021-01-01", "end": "2026-12-23", "comparison_window": "01-01 through 12-23 in every year; no Feb 29; DST transition days excluded"}`. Cohorts: longitudinal, modern.

Uncertainty: `{"indices": "no CI computed", "sensitivity": "descriptive envelope, not CI", "effects": "95% four-week block-bootstrap conditional temporal interval, 1500 draws", "tests": "block sign-flip; primary BH across 30 comparisons; supplementary modern family separate"}`.

**indices** — 6 rows.

Table-specific scope: longitudinal, n=10.

| Field | Type | Unit | Null present |
|---|---|---|---|
| year | integer | calendar year | False |
| index_2021_100 | number | calendar-standardized index, 2021=100 | False |
| sensors | integer | number of sensor locations | False |

**modern_indices** — 4 rows.

Table-specific scope: modern, n=14.

| Field | Type | Unit | Null present |
|---|---|---|---|
| year | integer | calendar year | False |
| index_2023_100 | number | calendar-standardized index, 2023=100 | False |
| sensors | integer | number of sensor locations | False |

**local_indices** — 60 rows.

Table-specific scope: longitudinal, n=10.

| Field | Type | Unit | Null present |
|---|---|---|---|
| sensor_id | integer | sensor identifier | False |
| year | integer | calendar year | False |
| index_2021_100 | number | calendar-standardized index, 2021=100 | False |

**effects** — 30 rows.

Table-specific scope: longitudinal, n=10.

| Field | Type | Unit | Null present |
|---|---|---|---|
| sensor_id | integer | sensor identifier | False |
| target_year | integer | comparison year | False |
| baseline_year | integer | reference year | False |
| change_percent | number | percent change in matched observed-hour rate | False |
| ci_low | number | percent change | False |
| ci_high | number | percent change | False |
| paired_week_slots | integer | paired weekly slots with >=5 matched dates | False |
| matched_days | integer | paired dates entering qualifying weekly slots | False |
| candidate_matched_days | integer | paired dates before the five-date slot rule | False |
| block_signflip_p | number | exploratory block sign-flip p-value | False |
| bh_q | number | within-contrast BH q-value | False |
| bh_q_all_location_contrasts | number | BH q-value across 30 primary location/contrast tests | False |

**modern_effects** — 14 rows.

Table-specific scope: modern, n=14.

| Field | Type | Unit | Null present |
|---|---|---|---|
| sensor_id | integer | sensor identifier | False |
| target_year | integer | comparison year | False |
| baseline_year | integer | reference year | False |
| change_percent | number | percent change in matched observed-hour rate | False |
| ci_low | number | percent change | False |
| ci_high | number | percent change | False |
| paired_week_slots | integer | paired weekly slots with >=5 matched dates | False |
| matched_days | integer | paired dates entering qualifying weekly slots | False |
| candidate_matched_days | integer | paired dates before the five-date slot rule | False |
| block_signflip_p | number | exploratory block sign-flip p-value | False |
| bh_q | number | within-contrast BH q-value | False |

**change_intervals** — 3 rows.

Table-specific scope: longitudinal, n=10.

| Field | Type | Unit | Null present |
|---|---|---|---|
| target | integer | count | False |
| baseline | integer | count | False |
| sensors | integer | number of sensor locations | False |
| change_percent | number | percent change in matched observed-hour rate | False |
| ci_low | number | percent change | False |
| ci_high | number | percent change | False |

**modern_interval** — 1 rows.

Table-specific scope: modern, n=14.

| Field | Type | Unit | Null present |
|---|---|---|---|
| target | integer | count | False |
| baseline | integer | count | False |
| sensors | integer | number of sensor locations | False |
| change_percent | number | percent change in matched observed-hour rate | False |
| ci_low | number | percent change | False |
| ci_high | number | percent change | False |

**threshold_sensitivity** — 54 rows.

Table-specific scope: parameter-specific cohort; membership in parameters.

| Field | Type | Unit | Null present |
|---|---|---|---|
| day_threshold | number | minimum daily completeness fraction | False |
| annual_threshold | number | minimum eligible-date coverage fraction | False |
| sensors | integer | number of sensor locations | False |
| year | integer | calendar year | False |
| index_2021_100 | number | calendar-standardized index, 2021=100 | False |

**fixed_cohort_sensitivity** — 18 rows.

Table-specific scope: longitudinal, n=10.

| Field | Type | Unit | Null present |
|---|---|---|---|
| day_threshold | number | minimum daily completeness fraction | False |
| year | integer | calendar year | False |
| index_2021_100 | number | calendar-standardized index, 2021=100 | False |
| sensors | integer | number of sensor locations | False |

**boundary_review** — 30 rows.

Table-specific scope: longitudinal, n=10.

| Field | Type | Unit | Null present |
|---|---|---|---|
| sensor_id | integer | sensor identifier | False |
| year | integer | calendar year | False |
| post_pre_28day_change_percent | number | percent change in weekday-standardized rate around Nov 1, descriptive only | False |

**recorded_zeros** — 3 rows.

Table-specific scope: all 113 observed canonical sensor IDs across source periods; reporting diagnostic, not a cohort comparison.

| Field | Type | Unit | Null present |
|---|---|---|---|
| source | string | source period identifier | False |
| observations | integer | eligible observations in this cell | False |
| recorded_zeros | integer | reported zero-valued hourly records | False |
| recorded_zero_fraction | number | fraction of reported records with zero count | False |

### distributions

Histogram of daily mean hourly rate / that location annual mean; complete days only.

Period: `{"start": "2025-01-01", "end": "2025-12-31", "basis": "complete ordinary 24-hour days"}`. Cohorts: contemporary.

Uncertainty: `{"kind": "descriptive_not_estimated"}`.

**histograms** — 2,080 rows.

| Field | Type | Unit | Null present |
|---|---|---|---|
| sensor_id | integer | sensor identifier | False |
| is_weekend | boolean | Saturday/Sunday clock-day indicator | False |
| bin_index | integer | index into parameters.bin_edges | False |
| days | integer | observed sensor-days in histogram bin | False |

**exposures** — 52 rows.

| Field | Type | Unit | Null present |
|---|---|---|---|
| sensor_id | integer | sensor identifier | False |
| is_weekend | boolean | Saturday/Sunday clock-day indicator | False |
| eligible_days | integer | qualifying observed sensor-days | False |
| normalizer | number | location 2025 mean movements per observed hour | False |

### night

Clock-day shares and evening-anchored hourly means are distinct estimands; equal location weights.

Period: `{"clock_share": "Jan 1–Dec 23 in each year, no Feb 29 or DST transition days", "anchored_nights": "Jan 1–Dec 22 evening date; required following morning must be observed", "years": [2021, 2022, 2023, 2024, 2025, 2026]}`. Cohorts: longitudinal.

Uncertainty: `{"kind": "descriptive_not_estimated"}`.

**shares** — 18 rows.

| Field | Type | Unit | Null present |
|---|---|---|---|
| definition | string | night window identifier | False |
| year | integer | calendar year | False |
| mean_location_night_share | number | fraction of observed clock-day movements | False |
| sensors | integer | number of sensor locations | False |

**night_of_week** — 126 rows.

| Field | Type | Unit | Null present |
|---|---|---|---|
| definition | string | night window identifier | False |
| year | integer | calendar year | False |
| night_dow | integer | ISO weekday of evening date | False |
| mean_location_rate | number | equal-location mean movements per observed hour | False |
| sensors | integer | number of sensor locations | False |

**location_nights** — 1,260 rows.

| Field | Type | Unit | Null present |
|---|---|---|---|
| definition | string | night window identifier | False |
| sensor_id | integer | sensor identifier | False |
| year | integer | calendar year | False |
| night_dow | integer | ISO weekday of evening date | False |
| rate | number | mean movements per fully observed night hour | False |
| nights | integer | fully observed anchored sensor-nights | False |

### commercial

Stock snapshots by CLUE area; 2025 nearest-sensor allocation with each inventory row counted once per radius.

Period: `{"scatter_year": 2025, "stock_years": [2021, 2022, 2023, 2024, 2025]}`. Cohorts: contemporary.

Uncertainty: `{"associations": "500m/1km spatial block-bootstrap, 1200 draws; CI null below six blocks or ten sites", "stocks": "source census records; no sampling CI provided"}`.

**catchments_2025** — 78 rows.

Table-specific scope: 2025 contemporary 26-location reference cross-section.

| Field | Type | Unit | Null present |
|---|---|---|---|
| census_year | integer | census year | False |
| occupied | integer | annual occupied establishment records | False |
| vacant | integer | annual Vacant Space records | False |
| retail | integer | annual retail establishment records | False |
| food | integer | annual accommodation/food establishment records | False |
| seats | integer | annual recorded seats | False |
| sensor_id | integer | sensor identifier | False |
| area_km2 | number | estimated nonoverlapping catchment area, km² | False |
| occupied_density | number | observed occupied CLUE records per estimated km² | False |
| seats_density | number | recorded seats per estimated catchment km² | False |
| vacancy_share | number | fraction of all catchment CLUE records classified Vacant Space; not retail vacancy | True |
| retail_share | number | fraction of occupied catchment records | True |
| food_share | number | fraction of occupied catchment records | True |
| radius_m | integer | maximum assignment radius, metres | False |

**associations** — 30 rows.

Table-specific scope: 2025 cross-section, n/blocks vary by predictor and are included per row.

| Field | Type | Unit | Null present |
|---|---|---|---|
| radius_m | integer | maximum assignment radius, metres | False |
| spatial_block_m | integer | spatial resampling block width, metres | False |
| variable | string | association predictor name | False |
| n | integer | sampled locations | False |
| spatial_blocks | integer | occupied spatial blocks | False |
| spearman_rho | number | Spearman rank correlation | False |
| ci_low | number | Spearman rank correlation | True |
| ci_high | number | Spearman rank correlation | True |

**city_stocks** — 5 rows.

Table-specific scope: entire published CLUE reporting area, annual record totals; not the sensor cohort.

| Field | Type | Unit | Null present |
|---|---|---|---|
| census_year | integer | census year | False |
| occupied_establishment_records | integer | annual occupied establishment records | False |
| vacant_records | integer | annual Vacant Space records | False |
| indoor | integer | annual indoor seats | False |
| outdoor | integer | annual outdoor seats | False |
| total_seats | integer | annual indoor+outdoor seats | False |

**area_stocks** — 65 rows.

Table-specific scope: supplied CLUE small areas, all source inventory rows.

| Field | Type | Unit | Null present |
|---|---|---|---|
| census_year | integer | census year | False |
| clue_small_area | string | supplied CLUE area name | False |
| clue_records | integer | annual CLUE establishment records, including Vacant Space | False |
| vacant_records | integer | annual Vacant Space records | False |
| occupied_establishment_records | integer | annual occupied establishment records | False |
| retail_records | integer | annual ANZSIC 39–43 establishment records | False |
| accommodation_food_records | integer | annual ANZSIC 44–45 establishment records | False |
| indoor | integer | annual indoor seats | False |
| outdoor | integer | annual outdoor seats | False |
| total_seats | integer | annual indoor+outdoor seats | False |

**composition_groups** — 260 rows.

Table-specific scope: same annual CLUE area inventory; counts include explicitly labeled Vacant Space.

| Field | Type | Unit | Null present |
|---|---|---|---|
| census_year | integer | census year | False |
| clue_small_area | string | supplied CLUE area name | False |
| category | string | source-derived composition group | False |
| records | integer | annual CLUE establishment records | False |

### industry-detail

Source ANZSIC/CLUE four-character codes, annual counts; 0000 remains Vacant Space.

Period: `{"years": [2021, 2022, 2023, 2024, 2025]}`. Cohorts: source inventory / methodology.

Uncertainty: `{"kind": "descriptive_not_estimated"}`.

**industry** — 1,891 rows.

| Field | Type | Unit | Null present |
|---|---|---|---|
| census_year | integer | census year | False |
| industry_code | string | four-character ANZSIC/CLUE code | False |
| industry_description | string | source industry description | False |
| establishments | integer | annual establishment records | False |

### anomaly-network

Retrospective local weekday baseline; calendar masks unsupported network scores; no event attribution.

Period: `{"start": "2025-01-01", "end": "2026-12-23"}`. Cohorts: contemporary.

Uncertainty: `{"kind": "screening_not_calibrated_significance", "thresholds": [4, 5]}`.

**calendar** — 722 rows.

| Field | Type | Unit | Null present |
|---|---|---|---|
| observation_date | string | Melbourne local ISO date | False |
| scored_sensors | integer | locations with a valid retrospective score | True |
| positive_candidates | integer | locations with score>4 | True |
| negative_candidates | integer | locations with score<-4 | True |
| median_z | number | median location robust residual | True |
| positive_fraction | number | fraction of scored locations with score>4 | True |
| negative_fraction | number | fraction of scored locations with score<-4 | True |
| extreme_fraction | number | larger positive/negative candidate fraction | True |
| model_status | string | baseline/coverage status; see parameters.status_codes | False |

**top_network_days** — 30 rows.

| Field | Type | Unit | Null present |
|---|---|---|---|
| observation_date | string | Melbourne local ISO date | False |
| scored_sensors | integer | locations with a valid retrospective score | False |
| positive_candidates | integer | locations with score>4 | False |
| negative_candidates | integer | locations with score<-4 | False |
| median_z | number | median location robust residual | False |
| positive_fraction | number | fraction of scored locations with score>4 | False |
| negative_fraction | number | fraction of scored locations with score<-4 | False |
| extreme_fraction | number | larger positive/negative candidate fraction | False |

**top_sensor_days** — 40 rows.

| Field | Type | Unit | Null present |
|---|---|---|---|
| sensor_id | integer | sensor identifier | False |
| observation_date | string | Melbourne local ISO date | False |
| observed_hourly_rate | number | mean movements per observed hour | False |
| robust_z | number | log-scale robust residual score, not a calibrated p-value | False |
| reference_count | integer | nearby same-weekday reference observations | False |
| reference_median | number | nearby same-weekday reference median movements per hour | False |

**top_sensor_hours** — 40 rows.

| Field | Type | Unit | Null present |
|---|---|---|---|
| sensor_id | integer | sensor identifier | False |
| observation_date | string | Melbourne local ISO date | False |
| dow | integer | ISO weekday 1=Monday | False |
| hour | integer | Melbourne hour 0–23 | False |
| pedestrian_count | integer | count | False |
| robust_z | number | log-scale robust residual score, not a calibrated p-value | False |
| reference_count | integer | nearby same-weekday reference observations | False |
| reference_median | number | nearby same-weekday reference median movements per hour | False |
| abs_z | number | dimensionless | False |

**reporting_review** — 10 rows.

| Field | Type | Unit | Null present |
|---|---|---|---|
| observation_date | string | Melbourne local ISO date | False |
| observed_hour_rows | integer | count | False |
| sensors | integer | number of sensor locations | False |
| observed_rate | number | dimensionless | False |
| reported_zero_rows | integer | count | False |

### anomalies-2025

One scored complete sensor-day, no raw hourly records.

Period: `{"start": "2025-01-01", "end": "2025-12-31", "year": 2025}`. Cohorts: contemporary.

Uncertainty: `{"kind": "screening_only"}`.

**scores** — 9,216 rows.

| Field | Type | Unit | Null present |
|---|---|---|---|
| sensor_id | integer | sensor identifier | False |
| date_index | integer | index into parameters.dates | False |
| observed_hourly_rate | number | mean movements per observed hour | False |
| reference_median | number | nearby same-weekday reference median movements per hour | False |
| robust_z | number | log-scale robust residual score, not a calibrated p-value | False |
| reference_count | integer | nearby same-weekday reference observations | False |

### anomalies-2026

One scored complete sensor-day, no raw hourly records.

Period: `{"start": "2026-01-01", "end": "2026-12-22", "year": 2026}`. Cohorts: contemporary.

Uncertainty: `{"kind": "screening_only"}`.

**scores** — 8,875 rows.

| Field | Type | Unit | Null present |
|---|---|---|---|
| sensor_id | integer | sensor identifier | False |
| date_index | integer | index into parameters.dates | False |
| observed_hourly_rate | number | mean movements per observed hour | False |
| reference_median | number | nearby same-weekday reference median movements per hour | False |
| robust_z | number | log-scale robust residual score, not a calibrated p-value | False |
| reference_count | integer | nearby same-weekday reference observations | False |

### coverage-2021

Observed-span completeness joined to full matched calendar; absence is not movement zero.

Period: `{"start": "2021-01-01", "end": "2021-12-23", "year": 2021}`. Cohorts: longitudinal.

Uncertainty: `{"kind": "descriptive_not_estimated"}`.

**coverage** — 3,570 rows.

| Field | Type | Unit | Null present |
|---|---|---|---|
| sensor_id | integer | sensor identifier | False |
| date_index | integer | index into parameters.dates | False |
| completeness_ratio | number | observed/expected unambiguous hours | False |
| observed_hour_labels | integer | reported eligible hour labels | False |
| status | string | coverage status code; see parameters.status_codes | False |
| eligible_primary | boolean | primary analysis date eligibility | False |

### coverage-2022

Observed-span completeness joined to full matched calendar; absence is not movement zero.

Period: `{"start": "2022-01-01", "end": "2022-12-23", "year": 2022}`. Cohorts: longitudinal.

Uncertainty: `{"kind": "descriptive_not_estimated"}`.

**coverage** — 3,570 rows.

| Field | Type | Unit | Null present |
|---|---|---|---|
| sensor_id | integer | sensor identifier | False |
| date_index | integer | index into parameters.dates | False |
| completeness_ratio | number | observed/expected unambiguous hours | False |
| observed_hour_labels | integer | reported eligible hour labels | False |
| status | string | coverage status code; see parameters.status_codes | False |
| eligible_primary | boolean | primary analysis date eligibility | False |

### coverage-2023

Observed-span completeness joined to full matched calendar; absence is not movement zero.

Period: `{"start": "2023-01-01", "end": "2023-12-23", "year": 2023}`. Cohorts: longitudinal.

Uncertainty: `{"kind": "descriptive_not_estimated"}`.

**coverage** — 3,570 rows.

| Field | Type | Unit | Null present |
|---|---|---|---|
| sensor_id | integer | sensor identifier | False |
| date_index | integer | index into parameters.dates | False |
| completeness_ratio | number | observed/expected unambiguous hours | False |
| observed_hour_labels | integer | reported eligible hour labels | False |
| status | string | coverage status code; see parameters.status_codes | False |
| eligible_primary | boolean | primary analysis date eligibility | False |

### coverage-2024

Observed-span completeness joined to full matched calendar; absence is not movement zero.

Period: `{"start": "2024-01-01", "end": "2024-12-23", "year": 2024}`. Cohorts: longitudinal.

Uncertainty: `{"kind": "descriptive_not_estimated"}`.

**coverage** — 3,570 rows.

| Field | Type | Unit | Null present |
|---|---|---|---|
| sensor_id | integer | sensor identifier | False |
| date_index | integer | index into parameters.dates | False |
| completeness_ratio | number | observed/expected unambiguous hours | False |
| observed_hour_labels | integer | reported eligible hour labels | False |
| status | string | coverage status code; see parameters.status_codes | False |
| eligible_primary | boolean | primary analysis date eligibility | False |

### coverage-2025

Observed-span completeness joined to full matched calendar; absence is not movement zero.

Period: `{"start": "2025-01-01", "end": "2025-12-23", "year": 2025}`. Cohorts: longitudinal.

Uncertainty: `{"kind": "descriptive_not_estimated"}`.

**coverage** — 3,570 rows.

| Field | Type | Unit | Null present |
|---|---|---|---|
| sensor_id | integer | sensor identifier | False |
| date_index | integer | index into parameters.dates | False |
| completeness_ratio | number | observed/expected unambiguous hours | False |
| observed_hour_labels | integer | reported eligible hour labels | False |
| status | string | coverage status code; see parameters.status_codes | False |
| eligible_primary | boolean | primary analysis date eligibility | False |

### coverage-2026

Observed-span completeness joined to full matched calendar; absence is not movement zero.

Period: `{"start": "2026-01-01", "end": "2026-12-23", "year": 2026}`. Cohorts: longitudinal.

Uncertainty: `{"kind": "descriptive_not_estimated"}`.

**coverage** — 3,570 rows.

| Field | Type | Unit | Null present |
|---|---|---|---|
| sensor_id | integer | sensor identifier | False |
| date_index | integer | index into parameters.dates | False |
| completeness_ratio | number | observed/expected unambiguous hours | True |
| observed_hour_labels | number | reported eligible hour labels | True |
| status | string | coverage status code; see parameters.status_codes | False |
| eligible_primary | boolean | primary analysis date eligibility | False |

### methods

Methodological context, not new model predictions.

Period: `{"start": "2021-01-01", "end": "2026-12-23", "comparison_window": "01-01 through 12-23 in every year; no Feb 29; DST transition days excluded"}`. Cohorts: source inventory / methodology.

Uncertainty: `{"kind": "descriptive_not_estimated"}`.

## Interpretation traps the frontend must prevent

- A conditional block interval is not a city-population interval. Index lines, threshold envelopes and matched-change intervals cannot share an unlabeled band.
- `rate`, `share`, `profile_percent`, `density`, and `index` use different denominators. Unit switches must change titles, axis labels, descriptions and downloadable tables together.
- A histogram zero is an empty bin among observed days; coverage zero is no observations. Neither means an unobserved day had zero pedestrians.
- Null commercial CIs at 1km are withheld for insufficient blocks, not zero-width intervals. Null shares can have an empty inventory denominator.
- Anomaly `reference_median` is in movements/hour but the residual is standardized on log(1+rate). It is not a count of standard deviations under a calibrated normal model.
- `classification_supported=False` remains visible in methodology; numeric cluster assignments are deliberately not exported for neighbourhood coloring.
- Source links are attribution hyperlinks, not runtime API dependencies. No raw establishment rows, personal trajectories or inferred unique visitors are shipped.


## Current presentation and local geography

There are 14 standalone figures: V01 = original Phase 4 V01; V02 combines original V02/V03; V03 combines original V04/V05; current V04–V14 correspond to original V06–V16. Frozen manifest and chart-contract IDs keep their original Phase 4 numbering for reproducibility, and were not rewritten.

V03 preserves the saved `rhythm-locations.hourly` mean rates and the original `locations.locations` coordinates. Its fixed display domain is the maximum of all 1,248 saved mean rates rounded upward to the next 500, currently 4,000 movements/hour. Circle radius is max(3.5, 23 × sqrt(rate/domain)) pixels; area is proportional above that visibility floor. 3D column bases are fixed 76-metre cartographic glyphs; heights are mean movements/hour, not metres. Rankings use descending rate then ascending source sensor ID. A preceding-clock-hour comparison is absent at midnight.

`website/public/geography/melbourne-context.json` is separate from the frozen Phase 4 analytical manifest. It adds **468,568 bytes** (gzip diagnostic: **137,069 bytes**), loaded only for Places. Total analytical plus geographical data is **2,587,788 bytes**, below the original 10 MB total target. No analytical asset was modified. The original manifest budget describes its original assets only.

The geography contract contains projected bounds, WGS84 extent, roads (name/class/line paths), real water/park polygon rings, named label anchors, flat context meshes, licence/attribution and limitations. Display projection uses the same local equirectangular formula as the original sensor plot. Basemap-only coordinates are simplified at 1.5 m and rounded to 0.1 m; sensor WGS84 coordinates are never rounded, snapped or jittered. Context extends beyond the municipal study for orientation; it is not a coverage polygon. See [geography_sources.md](geography_sources.md) and [places_review.md](places_review.md).

## Chapter 04 exact observed-day summaries

`website/public/data/rhythms/variability-summary.json` is a separate **9,027-byte** supplement, loaded only with Chapter 04. It leaves the original frozen manifest and all existing analytical assets unchanged. Total browser data including geography is now **2,596,815 bytes**; initial analytical payload is unchanged.

The supplement contains `schema_version`, `id`, `meta`, `columns`, and 52 `rows`. One row is a source sensor ID/day-type group. Metadata records the frozen distribution SHA-256, processed input hashes, exact quantile method, period, attribution and limitations. Runtime loading verifies the distribution fingerprint.

| Field | Meaning / unit |
|---|---|
| `sensor_id` | Original qualifying location ID |
| `is_weekend` | Saturday/Sunday versus Monday–Friday |
| `eligible_days` | Original complete ordinary 2025 days in that group; exactly matches frozen exposures |
| `day_type_mean_rate` | Mean observed hourly movement rate across those complete days |
| `q1`, `median`, `q3` | Empirical continuous 25th/50th/75th quantiles of daily rate divided by the location’s full eligible-2025 annual mean; ratio units |
| `iqr` | `q3 − q1`, middle-half spread in ratio units |
| `minimum`, `maximum` | Observed unbinned daily relative-rate extremes |

Quantiles use DuckDB `quantile_cont` and NumPy linear interpolation verification on original daily rates, not histogram bin interpolation. The same annual normalizer spans both day types. All 52 exposure counts, original normalizers and 2,080 frozen bins are verified by `scripts/export_rhythms_summary.py`; `--check` reproduces the exact output without writing. These fields describe observed-day spread, never calibrated future probabilities or confidence intervals.

## Chapter 06 browser presentation contracts

No browser evidence asset or data schema changed. V10 joins `catchments_2025` to `locations.locations` by original sensor ID, with missing predictor values left null and excluded from the scatter. Counts/rates and saved association rows remain full precision. Raw share-axis ticks display 100×proportion; log1p axes retain log(1+original proportion), exactly as before. Displayed density units are records or seats per km².

V11 sums the four original source groups by selected year/area; the stock summary reports total/occupied/vacant before display filtering. Bar percentages use the explicitly selected displayed denominator. Detailed mode retains all source descriptions/codes in downloads, plus original fixed twelve 2025-leading occupied codes and optional 0000. A selected code outside this set is appended; a code unavailable in another year remains selected with an unavailable message, never an invented zero row.

V12 uses the original annual seat counts, indoor/total and outdoor/total for share display, and (2025/2021 − 1)×100 for each endpoint change where the starting value is positive. Zero baselines yield an unavailable change. Selected-year counts and endpoint changes have separate meanings. All three figures download full-precision selection and complete original evidence; V10 additionally retains reference-location evidence and detailed V11 retains the complete industry asset.

## Chapter 07 presentation contracts

No evidence asset or schema changed. The original 2025/2026 shards contain 9,216/8,875 scored sensor-days (18,091 total). Each source `date_index` is resolved through its original shard date array. Network calendar spans 1 January 2025–23 December 2026; scored 2026 rows end on 22 December. Unsupported dates remain present with null network scores.

`candidates` counts the full selected-date shard's strict individual comparisons (<−4/<−5 or >4/>5); `scored_count` is the available source score count and `candidate_fraction = candidates/scored_count`. These derived fields remain null when no scores exist. Source median, original threshold-four fields and model status are unchanged. Visible table labels distinguish original screen fields from the active screen. Colors use a fixed ±6 score domain derived across both years; a zero residual is not zero movement.

Inspector rates/references/residuals/reference counts are original fields, with a Boolean active candidate classification. Network summaries retain all scored-date locations in a single-location view. Exact daily totals are not exported and are not reconstructed from rounded means. Complete-evidence download includes the original network asset and full currently loaded year shard; switch years for the other shard. The separate hourly extract retains all 40 original rows and its truncated scope. Visible date/weekday/hour labels are human-readable; JSON retains all original numeric fields and full precision.

## Chapter 08 coverage presentation contract

No asset schema changes. Each six-year shard has 3,570 rows: 10 historical IDs × 357 matched dates (1 January–23 December, no 29 February). `complete` means stored completeness = 1; `incomplete` is partial coverage, with source overrides for no eligible observations and DST exclusions. `outside_observed_span` retains null ratio/hour fields. `eligible_primary` is the unchanged ≥0.95 daily rule excluding DST; it can be true for a 23-hour incomplete day. Complete/incomplete counters use status equality; excluded counts `eligible_primary == false`. All counts use the full selected-location year before display filtering; they are not mutually exclusive buckets. Completeness percent is original ratio ×100, displayed to two decimals with original full precision in JSON. Hour labels are not pedestrian counts. Calendar positions use actual local calendar dates with UTC date arithmetic only.

The six conclusion entries resolve the saved 2026–2025 primary change interval, 2026 index, weekday hourly leader IDs, bootstrap peak hours, 2025 median-location anchored-night ratio, 250m/500m occupied-density rank association and model diagnostic, and 25 October 2026 below-reference screen. Integrated hourly observation count 4,196,823 is verified against the Phase 2 audit, not newly calculated in the browser.
