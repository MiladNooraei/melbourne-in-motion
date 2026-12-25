-- Each query must return zero violations; clean_data.py also checks accounting.
-- name: canonical_key_unique
SELECT count(*) FROM (SELECT sensor_id,observation_date,hour FROM pedestrian_hourly GROUP BY ALL HAVING count(*)>1);
-- name: canonical_counts_valid
SELECT count(*) FROM pedestrian_hourly WHERE pedestrian_count IS NULL OR pedestrian_count<0 OR hour NOT BETWEEN 0 AND 23 OR numeric_parse_error OR source_calendar_inconsistent;
-- name: directional_totals_agree
SELECT count(*) FROM pedestrian_hourly WHERE directions_available AND
 (direction_1_count IS NULL OR direction_2_count IS NULL OR pedestrian_count<>direction_1_count+direction_2_count);
-- name: pedestrian_period
SELECT count(*) FROM pedestrian_hourly WHERE observation_date<DATE '2021-01-01' OR observation_date>=DATE '2027-01-01';
-- name: conflicts_preserved_not_selected
SELECT count(*) FROM pedestrian_hourly WHERE value_variants>1 OR (dst_status='ambiguous_fall_back' AND max_source_rows>1);
-- name: withheld_geography_is_null
SELECT count(*) FROM pedestrian_hourly WHERE geography_status<>'current_reference_not_historical_proof' AND (latitude IS NOT NULL OR longitude IS NOT NULL);
-- name: completeness_bounded
SELECT count(*) FROM sensor_daily_completeness WHERE completeness_ratio NOT BETWEEN 0 AND 1;
-- name: absent_activity_stays_null
SELECT count(*) FROM sensor_daily_completeness WHERE no_eligible_observations AND pedestrian_total_observed IS NOT NULL;
-- name: sensor_identifier_unique
SELECT count(*) FROM (SELECT sensor_id FROM sensors GROUP BY ALL HAVING count(*)>1);
-- name: commercial_years
SELECT (SELECT count(*) FROM clue_businesses WHERE census_year NOT BETWEEN 2021 AND 2025)+
       (SELECT count(*) FROM hospitality_seating WHERE census_year NOT BETWEEN 2021 AND 2025);
-- name: seating_status_honest
SELECT count(*) FROM hospitality_seating WHERE seating_count_valid AND (number_of_seats IS NULL OR number_of_seats<0);
-- name: seating_link_cardinality
SELECT abs((SELECT count(*) FROM hospitality_business_links)-(SELECT count(*) FROM hospitality_seating));
-- name: utc_ambiguity_honest
SELECT count(*) FROM pedestrian_hourly WHERE (dst_status='ordinary' AND utc_timestamp IS NULL)
 OR (dst_status='ambiguous_fall_back' AND utc_timestamp IS NOT NULL) OR dst_status='nonexistent_spring_forward';
-- name: local_timestamp_components
SELECT count(*) FROM pedestrian_hourly WHERE local_timestamp::DATE<>observation_date OR hour(local_timestamp)<>hour;
-- name: hourly_daily_completeness_agrees
SELECT count(*) FROM pedestrian_hourly h JOIN sensor_daily_completeness d USING(sensor_id,observation_date)
 WHERE h.sensor_day_completeness<>d.completeness_ratio OR h.sensor_day_observed_hour_labels<>d.observed_hour_labels;
