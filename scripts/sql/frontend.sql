-- Frontend aggregates only; the caller first loads scripts/sql/eda.sql.
-- IDs are approved Phase 3 cohorts registered as contemporary_ids / long_ids.
CREATE VIEW frontend_current_hours AS
SELECT h.* FROM hourly h JOIN contemporary_ids USING(sensor_id)
JOIN daily d USING(sensor_id,observation_date)
WHERE h.year=2025 AND d.completeness_ratio=1;

CREATE TABLE frontend_weekly AS
WITH profiles AS (
 SELECT sensor_id,day_of_week::INTEGER AS dow,hour,
        avg(pedestrian_count) AS movements_per_hour,count(*) AS observations
 FROM frontend_current_hours GROUP BY ALL
)
SELECT *,movements_per_hour/sum(movements_per_hour) OVER(PARTITION BY sensor_id)*100 AS profile_percent
FROM profiles ORDER BY sensor_id,dow,hour;

CREATE TABLE frontend_histogram_days AS
SELECT d.sensor_id,d.observation_date,d.dow>=6 AS is_weekend,d.observed_hourly_rate,
       d.observed_hourly_rate/avg(d.observed_hourly_rate) OVER(PARTITION BY d.sensor_id) AS relative_rate
FROM daily d JOIN contemporary_ids USING(sensor_id)
WHERE d.year=2025 AND d.completeness_ratio=1;

-- Night preparation duplicates the approved EDA's clock-day eligibility exactly.
CREATE VIEW frontend_night_clock AS
SELECT h.sensor_id,h.observation_date,h.hour,h.pedestrian_count
FROM hourly h JOIN long_ids USING(sensor_id) JOIN daily d USING(sensor_id,observation_date)
WHERE d.completeness_ratio=1 AND d.month_day<='12-23' AND d.month_day<>'02-29';
