-- Executed by clean_data.py in an embedded, local DuckDB connection.
-- Each source observation remains in lineage, including excluded alternatives.
CREATE OR REPLACE TABLE pedestrian_key_profile AS
WITH per_source AS (
 SELECT sensor_id, observation_date, hour, source, count(*) AS n
 FROM pedestrian_staged GROUP BY ALL
), keys AS (
 SELECT sensor_id, observation_date, hour, count(*) AS candidate_rows,
        count(DISTINCT struct_pack(total := pedestrian_count, d1 := direction_1_count,
                                   d2 := direction_2_count)) AS value_variants,
        count(DISTINCT source) AS source_count
 FROM pedestrian_staged GROUP BY ALL
)
SELECT k.*, s.max_source_rows
FROM keys k JOIN (
 SELECT sensor_id, observation_date, hour, max(n) AS max_source_rows FROM per_source GROUP BY ALL
) s USING(sensor_id, observation_date, hour);

CREATE OR REPLACE TABLE pedestrian_observation_lineage AS
WITH ranked AS (
 SELECT p.*, k.candidate_rows, k.value_variants, k.source_count, k.max_source_rows,
        c.local_timestamp, c.utc_timestamp, c.dst_status,
        row_number() OVER(PARTITION BY p.sensor_id,p.observation_date,p.hour
                          ORDER BY p.source_priority DESC,p.source_row_number) AS preference_rank
 FROM pedestrian_staged p
 LEFT JOIN pedestrian_key_profile k
   ON p.sensor_id IS NOT DISTINCT FROM k.sensor_id
  AND p.observation_date IS NOT DISTINCT FROM k.observation_date
  AND p.hour IS NOT DISTINCT FROM k.hour
 LEFT JOIN calendar_hours c ON p.observation_date=c.observation_date AND p.hour=c.hour
)
SELECT *, CASE
 WHEN sensor_id IS NULL OR sensor_id<=0 OR observation_date IS NULL OR hour NOT BETWEEN 0 AND 23
      OR hour IS NULL OR pedestrian_count IS NULL OR pedestrian_count<0 OR numeric_parse_error OR source_calendar_inconsistent
      OR (directions_available AND (direction_1_count IS NULL OR direction_2_count IS NULL
          OR direction_1_count<0 OR direction_2_count<0
          OR pedestrian_count<>direction_1_count+direction_2_count)) THEN 'invalid_observation'
 WHEN value_variants>1 THEN 'conflicting_counts'
 WHEN dst_status='ambiguous_fall_back' AND max_source_rows>1 THEN 'unresolved_dst_repetition'
 WHEN dst_status='nonexistent_spring_forward' THEN 'nonexistent_local_hour'
 WHEN preference_rank>1 THEN 'equivalent_duplicate'
 ELSE 'selected' END AS resolution_status
FROM ranked;

CREATE OR REPLACE TABLE pedestrian_issues AS
SELECT * FROM pedestrian_observation_lineage WHERE resolution_status<>'selected';

-- ID is the only supplied join key. Names are checked, never used as identifiers.
CREATE OR REPLACE TABLE pedestrian_hourly AS
WITH joined AS (
 SELECT p.*, s.sensor_description, s.sensor_code AS metadata_sensor_code,
        s.installation_date, s.note AS metadata_note, s.has_relocation_evidence,
        s.has_replacement_evidence, s.has_upgrade_evidence,
        s.latitude AS reference_latitude, s.longitude AS reference_longitude,
        s.sensor_id IS NOT NULL AS metadata_matched,
        coalesce(abs(p.source_latitude-s.latitude)>0.000001 OR abs(p.source_longitude-s.longitude)>0.000001,false)
          AS source_reference_coordinate_mismatch,
        CASE WHEN p.source='legacy' AND p.source_sensor_name IS NOT NULL AND s.sensor_description IS NOT NULL
             THEN lower(regexp_replace(p.source_sensor_name,'[^a-zA-Z0-9]','','g')) <>
                  lower(regexp_replace(s.sensor_description,'[^a-zA-Z0-9]','','g'))
             WHEN p.source='current' AND p.source_sensor_name IS NOT NULL AND s.sensor_code IS NOT NULL
             THEN p.source_sensor_name<>s.sensor_code ELSE false END AS metadata_name_mismatch
 FROM pedestrian_observation_lineage p LEFT JOIN sensors s USING(sensor_id)
 WHERE resolution_status='selected'
), enriched AS (
 SELECT *, CASE WHEN NOT metadata_matched THEN 'unmatched_sensor_id'
               WHEN has_relocation_evidence THEN 'withheld_relocation_evidence'
               WHEN metadata_name_mismatch THEN 'withheld_name_mismatch'
               WHEN source_reference_coordinate_mismatch THEN 'withheld_source_reference_mismatch'
               WHEN reference_latitude IS NULL OR reference_longitude IS NULL THEN 'missing_reference_coordinates'
               ELSE 'current_reference_not_historical_proof' END AS geography_status
 FROM joined
)
SELECT *,
 CASE WHEN geography_status='current_reference_not_historical_proof' THEN reference_latitude END AS latitude,
 CASE WHEN geography_status='current_reference_not_historical_proof' THEN reference_longitude END AS longitude,
 CAST(NULL AS VARCHAR) AS geographic_area,
 installation_date IS NOT NULL AND observation_date<installation_date AS predates_reported_installation,
 year(observation_date)::SMALLINT AS year,
 month(observation_date)::TINYINT AS month,
 quarter(observation_date)::TINYINT AS quarter,
 CASE WHEN month(observation_date) IN (12,1,2) THEN 'summer'
      WHEN month(observation_date) IN (3,4,5) THEN 'autumn'
      WHEN month(observation_date) IN (6,7,8) THEN 'winter' ELSE 'spring' END AS season,
 isodow(observation_date)::TINYINT AS day_of_week,
 dayname(observation_date) AS day_name,
 isodow(observation_date)>=6 AS is_weekend,
 CASE WHEN hour<6 THEN 'overnight' WHEN hour<10 THEN 'morning'
      WHEN hour<16 THEN 'daytime' WHEN hour<20 THEN 'evening' ELSE 'late_evening' END AS time_of_day,
 hour>=20 OR hour<6 AS is_nighttime,
 year(observation_date)<=2025 AS within_commercial_period,
 year(observation_date)=2026 AS is_partial_year
FROM enriched;

-- An observed-span daily grid; absence is represented by NULL activity, not zero.
CREATE OR REPLACE TABLE sensor_daily_completeness AS
WITH spans AS (
 SELECT sensor_id,min(observation_date) AS first_date,max(observation_date) AS last_date
 FROM pedestrian_staged WHERE sensor_id>0 AND observation_date IS NOT NULL GROUP BY sensor_id
), grid AS (
 SELECT sensor_id, first_date, last_date, d::DATE AS observation_date
 FROM spans, LATERAL generate_series(first_date,last_date,INTERVAL 1 DAY) t(d)
), observed AS (
 SELECT sensor_id,observation_date,count(*) AS observed_hour_labels,
        count(*) FILTER(WHERE dst_status='ordinary') AS observed_unambiguous_hours,
        sum(pedestrian_count) AS pedestrian_total_observed
 FROM pedestrian_hourly GROUP BY ALL
), calendar AS (
 SELECT observation_date,count(*) FILTER(WHERE dst_status='ordinary') AS expected_unambiguous_hours,
        bool_or(dst_status='ambiguous_fall_back') AS has_ambiguous_hour,
        bool_or(dst_status='nonexistent_spring_forward') AS has_nonexistent_hour
 FROM calendar_hours GROUP BY observation_date
)
SELECT g.*,coalesce(o.observed_hour_labels,0) AS observed_hour_labels,
       coalesce(o.observed_unambiguous_hours,0) AS observed_unambiguous_hours,
       c.expected_unambiguous_hours,
       coalesce(o.observed_unambiguous_hours,0)::DOUBLE/c.expected_unambiguous_hours AS completeness_ratio,
       o.pedestrian_total_observed, c.has_ambiguous_hour,c.has_nonexistent_hour,
       o.observed_hour_labels IS NULL AS no_eligible_observations,
       g.observation_date IN (g.first_date,g.last_date) AS is_span_boundary
FROM grid g JOIN calendar c USING(observation_date)
LEFT JOIN observed o USING(sensor_id,observation_date);

CREATE OR REPLACE TABLE sensor_outage_intervals AS
WITH missing AS (
 SELECT sensor_id,observation_date,
        observation_date - (row_number() OVER(PARTITION BY sensor_id ORDER BY observation_date))::INTEGER AS grp
 FROM sensor_daily_completeness WHERE no_eligible_observations
)
SELECT sensor_id,min(observation_date) AS start_date,max(observation_date) AS end_date,
       count(*) AS days_without_eligible_observations
FROM missing GROUP BY sensor_id,grp;

CREATE OR REPLACE TABLE sensor_year_coverage AS
SELECT sensor_id,year(observation_date)::SMALLINT AS year,count(*) AS days_in_observed_span,
       count(*) FILTER(WHERE no_eligible_observations) AS days_without_eligible_observations,
       sum(observed_unambiguous_hours) AS observed_unambiguous_hours,
       sum(expected_unambiguous_hours) AS expected_unambiguous_hours,
       sum(observed_unambiguous_hours)::DOUBLE/sum(expected_unambiguous_hours) AS completeness_ratio,
       sum(pedestrian_total_observed) AS pedestrian_total_observed
FROM sensor_daily_completeness GROUP BY ALL;

CREATE OR REPLACE TABLE pedestrian_hourly AS
SELECT h.*,d.completeness_ratio AS sensor_day_completeness,
       d.observed_hour_labels AS sensor_day_observed_hour_labels
FROM pedestrian_hourly h JOIN sensor_daily_completeness d USING(sensor_id,observation_date);

-- A property can contain many establishments; a name can recur across properties.
CREATE OR REPLACE TABLE clue_businesses AS
SELECT *,
 count(*) OVER(PARTITION BY census_year,property_id) AS rows_at_property_year,
 count(*) OVER(PARTITION BY census_year,property_id,base_property_id,business_address,trading_name,industry_code)
     AS rows_at_venue_key,
 industry_description AS business_industry_category,
 clue_small_area AS geographic_area
FROM business_staged;

CREATE OR REPLACE TABLE hospitality_seating AS
SELECT *,
 count(*) OVER(PARTITION BY census_year,property_id,base_property_id,business_address,trading_name,industry_code,seating_type)
     AS rows_at_venue_seating_key,
 industry_description AS business_industry_category,
 clue_small_area AS geographic_area
FROM seating_staged;

-- Candidate links retain cardinality; no fanout join is used for capacity totals.
CREATE OR REPLACE TABLE hospitality_business_links AS
SELECT s.seating_row_id,count(b.business_row_id) AS business_match_count,
       list(b.business_row_id ORDER BY b.business_row_id) FILTER(WHERE b.business_row_id IS NOT NULL) AS candidate_business_row_ids
FROM hospitality_seating s LEFT JOIN clue_businesses b
 ON s.census_year=b.census_year AND s.property_id=b.property_id
 AND s.base_property_id=b.base_property_id AND s.business_address=b.business_address
 AND s.trading_name=b.trading_name AND s.industry_code=b.industry_code
GROUP BY s.seating_row_id;
