-- Phase 3 input preparation. Paths are substituted by eda.py, never downloaded.
CREATE VIEW hourly AS SELECT * FROM read_parquet('{processed}/pedestrian_hourly.parquet');
CREATE VIEW completeness AS SELECT * FROM read_parquet('{processed}/sensor_daily_completeness.parquet');
CREATE VIEW sensors AS SELECT * FROM read_parquet('{processed}/sensors.parquet');
CREATE VIEW businesses AS SELECT * FROM read_parquet('{processed}/clue_businesses.parquet');
CREATE VIEW seating AS SELECT * FROM read_parquet('{processed}/hospitality_seating.parquet');

-- A deliberately conservative longitudinal screen: any documented device change,
-- relocation, name inconsistency or missing metadata excludes a location.
CREATE TABLE stable_locations AS
SELECT sensor_id,any_value(sensor_description) AS sensor_description,
       any_value(reference_latitude) AS latitude,any_value(reference_longitude) AS longitude
FROM hourly GROUP BY sensor_id
HAVING bool_and(metadata_matched AND NOT has_relocation_evidence
                AND NOT has_replacement_evidence AND NOT has_upgrade_evidence
                AND NOT metadata_name_mismatch AND NOT source_reference_coordinate_mismatch);

-- Entire DST transition days are omitted from comparison estimands.
-- No missing hour is converted into an observed zero.
CREATE TABLE daily AS
SELECT h.sensor_id,h.observation_date,year(h.observation_date)::INTEGER AS year,
       month(h.observation_date)::INTEGER AS month,
       isodow(h.observation_date)::INTEGER AS dow,
       strftime(h.observation_date,'%m-%d') AS month_day,
       max(d.completeness_ratio) AS completeness_ratio,count(*) AS observed_hours,
       sum(h.pedestrian_count) AS recorded_total,
       avg(h.pedestrian_count) AS observed_hourly_rate
FROM hourly h JOIN completeness d USING(sensor_id,observation_date)
WHERE NOT d.has_ambiguous_hour AND NOT d.has_nonexistent_hour
GROUP BY h.sensor_id,h.observation_date;

CREATE TABLE coverage_audit AS
SELECT year,count(*) AS observed_sensor_days,count(DISTINCT sensor_id) AS observed_sensors,
       sum(recorded_total) AS unbalanced_network_total
FROM daily WHERE month_day<='12-23' AND month_day<>'02-29' GROUP BY year;

-- Annual CLUE snapshots: vacant records remain separate, never called businesses.
CREATE TABLE commercial_totals AS
SELECT census_year,clue_small_area,count(*) AS clue_records,
       count(*) FILTER(WHERE industry_code='0000') AS vacant_records,
       count(*) FILTER(WHERE industry_code<>'0000') AS occupied_establishment_records,
       count(*) FILTER(WHERE industry_code BETWEEN '3900' AND '4399') AS retail_records,
       count(*) FILTER(WHERE industry_code BETWEEN '4400' AND '4599') AS accommodation_food_records
FROM businesses GROUP BY ALL;

CREATE TABLE seating_totals AS
SELECT census_year,clue_small_area,seating_type,sum(number_of_seats) AS seats,count(*) AS capacity_rows
FROM seating WHERE seating_count_valid AND seating_type_recognized GROUP BY ALL;
