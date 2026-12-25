# Data dictionary — Phase 2

All files are in `data/processed`, use compressed Parquet, and are excluded from Git. Local observation timestamps are wall-clock Melbourne time. UTC is intentionally null for ambiguous or nonexistent civil hours. IDs are dataset-local, not people or enterprise identifiers.

| Field / family | Meaning |
|---|---|
| sensor_id | Integer source location/sensor identifier; no unsupported ID remapping |
| observation_date, hour | Melbourne local date and hour label, 0–23 |
| pedestrian_count | Recorded hourly pedestrian movements, not unique people |
| direction_1_count, direction_2_count | Source directional counts; expected NULL in the legacy series |
| source_record_id, source_row_number, observation_row_id | Original ID and 1-based input data-row ordinal; stable lineage for this snapshot |
| source_priority | current=3, bridge=2, legacy=1; used only for equivalent values |
| resolution_status, value_variants, candidate_rows, max_source_rows | Reconciliation status and key-level diagnostics |
| numeric_parse_error, source_calendar_inconsistent | Numeric conversion failure or disagreement between redundant legacy calendar fields and Date_Time; such observations are quarantined |
| dst_status, utc_timestamp, local_timestamp | Ordinary, ambiguous_fall_back or nonexistent_spring_forward; UTC is only assigned to a uniquely resolvable civil hour |
| source_reference_coordinate_mismatch | Supplied current-export coordinates differ from metadata by more than 0.000001 degrees |
| latitude, longitude | Current reference coordinates permitted for provisional mapping only; withheld for relocation/name mismatch/unmatched IDs |
| reference_latitude, reference_longitude | Current metadata coordinates retained for transparent review, not historical geolocation proof |
| source_latitude, source_longitude | Coordinates supplied by the current export, which may also be current reference enrichments |
| geography_status, metadata_name_mismatch | Geographic reliability and cross-source name compatibility flags |
| geographic_area | CLUE small area for commercial data; NULL for pedestrian data without reliable boundary assignment |
| predates_reported_installation | Observation predates metadata installation date; retained because notes may describe device replacement rather than original location commissioning |
| season | Australian meteorological summer Dec–Feb, autumn Mar–May, winter Jun–Aug, spring Sep–Nov |
| day_of_week, day_name, is_weekend | ISO Monday=1 to Sunday=7; weekend Saturday/Sunday |
| time_of_day, is_nighttime | Overnight 00–05, morning 06–09, daytime 10–15, evening 16–19, late evening 20–23; nighttime 20–05 |
| completeness_ratio | Observed eligible unambiguous hours / expected unambiguous hours inside the sensor observed span |
| sensor_day_completeness, sensor_day_observed_hour_labels | Daily coverage joined to every retained hourly record without changing row cardinality |
| observed_unambiguous_hours, expected_unambiguous_hours | Hour counts excluding the unresolved autumn 02:00 label and nonexistent spring 02:00 label |
| no_eligible_observations, is_span_boundary | No selected records that day, or the first/last candidate observation date for this sensor |
| observations_in_analysis_period, has_observations_in_analysis_period | Number/presence of canonical observations matching this current metadata ID; not proof of historical sensor existence |
| effective_date, related_sensor_id, event_type, interpretation | Curated note evidence; unknown dates and successor IDs remain NULL, and never drive an invented crosswalk |
| pedestrian_total_observed | Sum of eligible observed counts; NULL on fully missing days and not an imputed full-day total |
| is_partial_year, within_commercial_period | 2026 is partial; commercial comparisons limited to 2021–2025 |
| property_id, base_property_id, block_id | String CLUE property/block identifiers; not establishment primary keys |
| industry_code, industry_description, business_industry_category | Four-character ANZSIC or CLUE extension code and supplied description/category, including non-business space uses |
| business_row_id, seating_row_id | Synthetic source-row identifiers, not stable enterprise/venue IDs |
| number_of_seats, seating_type | Recorded capacity and indoor/outdoor classification, not actual occupancy or customers |
| business_match_count, candidate_business_row_ids | Cardinality-preserving candidate links on year, property/base, address, name and industry; zero/multiple remain unresolved |
| *_valid, *_recognized, rows_at_* | Validation flags and candidate-key multiplicities; preserve suspicious rows for review |

## Final storage schemas

### pedestrian_hourly

4,196,823 rows × 57 columns.

| Column | DuckDB / Parquet logical type |
|---|---|
| `observation_date` | DATE |
| `sensor_id` | BIGINT |
| `hour` | BIGINT |
| `pedestrian_count` | BIGINT |
| `direction_1_count` | BIGINT |
| `direction_2_count` | BIGINT |
| `numeric_parse_error` | BOOLEAN |
| `source_calendar_inconsistent` | BOOLEAN |
| `directions_available` | BOOLEAN |
| `source` | VARCHAR |
| `source_file` | VARCHAR |
| `source_priority` | BIGINT |
| `source_row_number` | BIGINT |
| `observation_row_id` | VARCHAR |
| `source_record_id` | VARCHAR |
| `source_sensor_name` | VARCHAR |
| `source_latitude` | DOUBLE |
| `source_longitude` | DOUBLE |
| `candidate_rows` | BIGINT |
| `value_variants` | BIGINT |
| `source_count` | BIGINT |
| `max_source_rows` | BIGINT |
| `local_timestamp` | TIMESTAMP |
| `utc_timestamp` | TIMESTAMP WITH TIME ZONE |
| `dst_status` | VARCHAR |
| `preference_rank` | BIGINT |
| `resolution_status` | VARCHAR |
| `sensor_description` | VARCHAR |
| `metadata_sensor_code` | VARCHAR |
| `installation_date` | DATE |
| `metadata_note` | VARCHAR |
| `has_relocation_evidence` | BOOLEAN |
| `has_replacement_evidence` | BOOLEAN |
| `has_upgrade_evidence` | BOOLEAN |
| `reference_latitude` | DOUBLE |
| `reference_longitude` | DOUBLE |
| `metadata_matched` | BOOLEAN |
| `source_reference_coordinate_mismatch` | BOOLEAN |
| `metadata_name_mismatch` | BOOLEAN |
| `geography_status` | VARCHAR |
| `latitude` | DOUBLE |
| `longitude` | DOUBLE |
| `geographic_area` | VARCHAR |
| `predates_reported_installation` | BOOLEAN |
| `year` | SMALLINT |
| `month` | TINYINT |
| `quarter` | TINYINT |
| `season` | VARCHAR |
| `day_of_week` | TINYINT |
| `day_name` | VARCHAR |
| `is_weekend` | BOOLEAN |
| `time_of_day` | VARCHAR |
| `is_nighttime` | BOOLEAN |
| `within_commercial_period` | BOOLEAN |
| `is_partial_year` | BOOLEAN |
| `sensor_day_completeness` | DOUBLE |
| `sensor_day_observed_hour_labels` | BIGINT |

### pedestrian_observation_lineage

4,214,398 rows × 27 columns.

| Column | DuckDB / Parquet logical type |
|---|---|
| `observation_date` | DATE |
| `sensor_id` | BIGINT |
| `hour` | BIGINT |
| `pedestrian_count` | BIGINT |
| `direction_1_count` | BIGINT |
| `direction_2_count` | BIGINT |
| `numeric_parse_error` | BOOLEAN |
| `source_calendar_inconsistent` | BOOLEAN |
| `directions_available` | BOOLEAN |
| `source` | VARCHAR |
| `source_file` | VARCHAR |
| `source_priority` | BIGINT |
| `source_row_number` | BIGINT |
| `observation_row_id` | VARCHAR |
| `source_record_id` | VARCHAR |
| `source_sensor_name` | VARCHAR |
| `source_latitude` | DOUBLE |
| `source_longitude` | DOUBLE |
| `candidate_rows` | BIGINT |
| `value_variants` | BIGINT |
| `source_count` | BIGINT |
| `max_source_rows` | BIGINT |
| `local_timestamp` | TIMESTAMP |
| `utc_timestamp` | TIMESTAMP WITH TIME ZONE |
| `dst_status` | VARCHAR |
| `preference_rank` | BIGINT |
| `resolution_status` | VARCHAR |

### pedestrian_issues

17,575 rows × 27 columns.

| Column | DuckDB / Parquet logical type |
|---|---|
| `observation_date` | DATE |
| `sensor_id` | BIGINT |
| `hour` | BIGINT |
| `pedestrian_count` | BIGINT |
| `direction_1_count` | BIGINT |
| `direction_2_count` | BIGINT |
| `numeric_parse_error` | BOOLEAN |
| `source_calendar_inconsistent` | BOOLEAN |
| `directions_available` | BOOLEAN |
| `source` | VARCHAR |
| `source_file` | VARCHAR |
| `source_priority` | BIGINT |
| `source_row_number` | BIGINT |
| `observation_row_id` | VARCHAR |
| `source_record_id` | VARCHAR |
| `source_sensor_name` | VARCHAR |
| `source_latitude` | DOUBLE |
| `source_longitude` | DOUBLE |
| `candidate_rows` | BIGINT |
| `value_variants` | BIGINT |
| `source_count` | BIGINT |
| `max_source_rows` | BIGINT |
| `local_timestamp` | TIMESTAMP |
| `utc_timestamp` | TIMESTAMP WITH TIME ZONE |
| `dst_status` | VARCHAR |
| `preference_rank` | BIGINT |
| `resolution_status` | VARCHAR |

### pedestrian_duplicate_groups

17,436 rows × 8 columns.

| Column | DuckDB / Parquet logical type |
|---|---|
| `sensor_id` | BIGINT |
| `observation_date` | DATE |
| `hour` | BIGINT |
| `candidate_rows` | BIGINT |
| `value_variants` | BIGINT |
| `source_count` | BIGINT |
| `max_source_rows` | BIGINT |
| `dst_status` | VARCHAR |

### pedestrian_overlap_review

17,436 rows × 7 columns.

| Column | DuckDB / Parquet logical type |
|---|---|
| `sensor_id` | BIGINT |
| `observation_date` | DATE |
| `hour` | BIGINT |
| `candidate_rows` | BIGINT |
| `source_count` | BIGINT |
| `value_variants` | BIGINT |
| `sources` | VARCHAR[] |

### legacy_duplicate_review

510 rows × 9 columns.

| Column | DuckDB / Parquet logical type |
|---|---|
| `sensor_id` | BIGINT |
| `observation_date` | DATE |
| `hour` | BIGINT |
| `candidate_rows` | BIGINT |
| `count_variants` | BIGINT |
| `minimum_count` | BIGINT |
| `maximum_count` | BIGINT |
| `distinct_source_ids` | BIGINT |
| `dst_status` | VARCHAR |

### sensors

134 rows × 21 columns.

| Column | DuckDB / Parquet logical type |
|---|---|
| `sensor_id` | BIGINT |
| `sensor_description` | VARCHAR |
| `sensor_code` | VARCHAR |
| `installation_date` | DATE |
| `note` | VARCHAR |
| `location_type` | VARCHAR |
| `status` | VARCHAR |
| `direction_1` | VARCHAR |
| `direction_2` | VARCHAR |
| `latitude` | DOUBLE |
| `longitude` | DOUBLE |
| `location` | VARCHAR |
| `coordinates_valid` | BOOLEAN |
| `coordinates_in_melbourne_region` | BOOLEAN |
| `has_relocation_evidence` | BOOLEAN |
| `has_replacement_evidence` | BOOLEAN |
| `has_upgrade_evidence` | BOOLEAN |
| `reference_snapshot_date` | DATE |
| `metadata_only_not_activity_status` | BOOLEAN |
| `observations_in_analysis_period` | BIGINT |
| `has_observations_in_analysis_period` | BOOLEAN |

### sensor_change_evidence

6 rows × 5 columns.

| Column | DuckDB / Parquet logical type |
|---|---|
| `sensor_id` | BIGINT |
| `event_type` | VARCHAR |
| `effective_date` | DATE |
| `related_sensor_id` | BIGINT |
| `interpretation` | VARCHAR |

### sensor_metadata_review

54 rows × 8 columns.

| Column | DuckDB / Parquet logical type |
|---|---|
| `sensor_id` | BIGINT |
| `geography_status` | VARCHAR |
| `metadata_name_mismatch` | BOOLEAN |
| `sensor_description` | VARCHAR |
| `metadata_note` | VARCHAR |
| `first_observation` | DATE |
| `last_observation` | DATE |
| `observation_rows` | BIGINT |

### sensor_daily_completeness

187,606 rows × 13 columns.

| Column | DuckDB / Parquet logical type |
|---|---|
| `sensor_id` | BIGINT |
| `first_date` | DATE |
| `last_date` | DATE |
| `observation_date` | DATE |
| `observed_hour_labels` | BIGINT |
| `observed_unambiguous_hours` | BIGINT |
| `expected_unambiguous_hours` | BIGINT |
| `completeness_ratio` | DOUBLE |
| `pedestrian_total_observed` | HUGEINT |
| `has_ambiguous_hour` | BOOLEAN |
| `has_nonexistent_hour` | BOOLEAN |
| `no_eligible_observations` | BOOLEAN |
| `is_span_boundary` | BOOLEAN |

### sensor_outage_intervals

314 rows × 4 columns.

| Column | DuckDB / Parquet logical type |
|---|---|
| `sensor_id` | BIGINT |
| `start_date` | DATE |
| `end_date` | DATE |
| `days_without_eligible_observations` | BIGINT |

### sensor_year_coverage

549 rows × 8 columns.

| Column | DuckDB / Parquet logical type |
|---|---|
| `sensor_id` | BIGINT |
| `year` | SMALLINT |
| `days_in_observed_span` | BIGINT |
| `days_without_eligible_observations` | BIGINT |
| `observed_unambiguous_hours` | HUGEINT |
| `expected_unambiguous_hours` | HUGEINT |
| `completeness_ratio` | DOUBLE |
| `pedestrian_total_observed` | HUGEINT |

### clue_businesses

98,566 rows × 21 columns.

| Column | DuckDB / Parquet logical type |
|---|---|
| `census_year` | BIGINT |
| `block_id` | VARCHAR |
| `property_id` | VARCHAR |
| `base_property_id` | VARCHAR |
| `clue_small_area` | VARCHAR |
| `trading_name` | VARCHAR |
| `business_address` | VARCHAR |
| `industry_code` | VARCHAR |
| `industry_description` | VARCHAR |
| `longitude` | DOUBLE |
| `latitude` | DOUBLE |
| `point` | VARCHAR |
| `industry_code_valid` | BOOLEAN |
| `coordinates_valid` | BOOLEAN |
| `coordinates_in_melbourne_region` | BOOLEAN |
| `business_row_id` | VARCHAR |
| `source_file` | VARCHAR |
| `rows_at_property_year` | BIGINT |
| `rows_at_venue_key` | BIGINT |
| `business_industry_category` | VARCHAR |
| `geographic_area` | VARCHAR |

### hospitality_seating

15,752 rows × 26 columns.

| Column | DuckDB / Parquet logical type |
|---|---|
| `census_year` | BIGINT |
| `block_id` | VARCHAR |
| `property_id` | VARCHAR |
| `base_property_id` | VARCHAR |
| `building_address` | VARCHAR |
| `clue_small_area` | VARCHAR |
| `trading_name` | VARCHAR |
| `business_address` | VARCHAR |
| `industry_code` | VARCHAR |
| `industry_description` | VARCHAR |
| `seating_type` | VARCHAR |
| `number_of_seats` | BIGINT |
| `longitude` | DOUBLE |
| `latitude` | DOUBLE |
| `location` | VARCHAR |
| `industry_code_valid` | BOOLEAN |
| `coordinates_valid` | BOOLEAN |
| `coordinates_in_melbourne_region` | BOOLEAN |
| `seating_row_id` | VARCHAR |
| `source_file` | VARCHAR |
| `seating_count_valid` | BOOLEAN |
| `source_seating_type` | VARCHAR |
| `seating_type_recognized` | BOOLEAN |
| `rows_at_venue_seating_key` | BIGINT |
| `business_industry_category` | VARCHAR |
| `geographic_area` | VARCHAR |

### hospitality_business_links

15,752 rows × 3 columns.

| Column | DuckDB / Parquet logical type |
|---|---|
| `seating_row_id` | VARCHAR |
| `business_match_count` | BIGINT |
| `candidate_business_row_ids` | VARCHAR[] |
