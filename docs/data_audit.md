# Data audit — Melbourne in Motion

Generated 2026-12-26T03:44:04+11:00 by `scripts/audit_data.py`.

This is a read-only audit of files in `data/raw`; originals are never transformed or extracted.

## Source verification

| Dataset | Official publisher / coverage | Licence |
|---|---|---|
| Pedestrian counts and sensor locations | City of Melbourne Open Data; City of Melbourne sensor network, hourly counts since 2009 | CC BY (portal metadata) |
| CLUE establishments and seats | City of Melbourne Open Data; CLUE geography (municipality, blocks and small areas), 2002–2025 on the portal | CC BY (portal metadata) |
| Melbourne weather | Bureau of Meteorology Climate Data Online; Melbourne Daily Weather Observations use Olympic Park station 086338 | CC BY 4.0 unless otherwise noted by BOM |

## Local files

### Pedestrian hourly counts (November 2022–December 2024 archive)

- File: `pedestrian_counts_2022_11_to_2024_12.zip` (20.67 MiB)
- Rows: 1,499,498; columns: 7; exact duplicate rows: 0
- Official export: <https://data.melbourne.vic.gov.au/api/explore/v2.1/catalog/datasets/pedestrian-counting-system-monthly-counts-per-hour/attachments/vi_pedestrianhourlycount_1_nov_2022_to_31_dec_2024zip>
- Columns: `ID`, `Location_ID`, `Sensing_Date`, `HourDay`, `Direction_1`, `Direction_2`, `PedestrianCount\t`
- Inferred types: `ID`=integer; `Location_ID`=integer; `Sensing_Date`=ISO date/datetime; `HourDay`=integer; `Direction_1`=integer; `Direction_2`=integer; `PedestrianCount\t`=integer
- Missing values: none
- Unique sensor IDs: 102
- Date range: 2022-11-01 to 2024-12-31; missing calendar-day spans: 0
- Repeated sensor/date/hour keys: 0; observed sensor-days with fewer than 24 distinct hour labels: 17,404; missing hour labels on those days: 67,918. Diagnostic only: DST, commissioning, outages and partial days require separate interpretation; wholly absent sensor-days are not counted.

### Pedestrian Counting System (historical attachment)

- File: `pedestrian_counts_2009_to_2022.zip` (40.68 MiB)
- Rows: 4,562,230; columns: 10; exact duplicate rows: 0
- Official export: <https://data.melbourne.vic.gov.au/api/datasets/1.0/pedestrian-counting-system-monthly-counts-per-hour/attachments/pedestrian_counting_system_monthly_counts_per_hour_may_2009_to_14_dec_2022_csv_zip/>
- Columns: `ID`, `Date_Time`, `Year`, `Month`, `Mdate`, `Day`, `Time`, `Sensor_ID`, `Sensor_Name`, `Hourly_Counts`
- Inferred types: `ID`=integer; `Date_Time`=text; `Year`=integer; `Month`=text; `Mdate`=integer; `Day`=text; `Time`=integer; `Sensor_ID`=integer; `Sensor_Name`=text; `Hourly_Counts`=integer
- Missing values: none
- Unique sensor IDs: 82
- Date range: 2009-05-01 to 2022-10-31; missing calendar-day spans: 0
- Repeated sensor/date/hour keys: 11,730; observed sensor-days with fewer than 24 distinct hour labels: 885; missing hour labels on those days: 12,644. Diagnostic only: DST, commissioning, outages and partial days require separate interpretation; wholly absent sensor-days are not counted.

### Pedestrian Counting System (current export)

- File: `pedestrian_counts_current_export.csv` (118.97 MiB)
- Rows: 1,635,608; columns: 9; exact duplicate rows: 0
- Official export: <https://data.melbourne.vic.gov.au/api/explore/v2.1/catalog/datasets/pedestrian-counting-system-monthly-counts-per-hour/exports/csv?lang=en&timezone=Australia%2FMelbourne>
- Columns: `id`, `location_id`, `sensing_date`, `hourday`, `direction_1`, `direction_2`, `pedestriancount`, `sensor_name`, `location`
- Inferred types: `id`=integer; `location_id`=integer; `sensing_date`=ISO date/datetime; `hourday`=integer; `direction_1`=integer; `direction_2`=integer; `pedestriancount`=integer; `sensor_name`=text; `location`=text
- Missing values: sensor_name (17,378), location (17,378)
- Unique sensor IDs: 102
- Date range: 2024-12-24 to 2026-12-23; missing calendar-day spans: 0
- Repeated sensor/date/hour keys: 0; observed sensor-days with fewer than 24 distinct hour labels: 22,771; missing hour labels on those days: 88,792. Diagnostic only: DST, commissioning, outages and partial days require separate interpretation; wholly absent sensor-days are not counted.

### Pedestrian Counting System - Sensor Locations

- File: `sensor_locations.csv` (0.02 MiB)
- Rows: 134; columns: 12; exact duplicate rows: 0
- Official export: <https://data.melbourne.vic.gov.au/api/explore/v2.1/catalog/datasets/pedestrian-counting-system-sensor-locations/exports/csv?lang=en&timezone=Australia%2FMelbourne>
- Columns: `location_id`, `sensor_description`, `sensor_name`, `installation_date`, `note`, `location_type`, `status`, `direction_1`, `direction_2`, `latitude`, `longitude`, `location`
- Inferred types: `location_id`=integer; `sensor_description`=text; `sensor_name`=text; `installation_date`=ISO date/datetime; `note`=text; `location_type`=text; `status`=text; `direction_1`=text; `direction_2`=text; `latitude`=number; `longitude`=number; `location`=text
- Missing values: note (96), installation_date (3), direction_1 (34), direction_2 (34)
- Unique sensor IDs: 134
- Geographic extent (WGS84): latitude -37.825910 to -37.789353; longitude 144.928606 to 144.986388
- Sensor status counts: A=134

### CLUE business establishments (full portal export)

- File: `clue_business_establishments.csv` (88.00 MiB)
- Rows: 433,202; columns: 12; exact duplicate rows: 0
- Official export: <https://data.melbourne.vic.gov.au/api/explore/v2.1/catalog/datasets/business-establishments-with-address-and-industry-classification/exports/csv?lang=en&timezone=Australia%2FMelbourne>
- Columns: `census_year`, `block_id`, `property_id`, `base_property_id`, `clue_small_area`, `trading_name`, `business_address`, `industry_anzsic4_code`, `industry_anzsic4_description`, `longitude`, `latitude`, `point`
- Inferred types: `census_year`=integer; `block_id`=integer; `property_id`=integer; `base_property_id`=integer; `clue_small_area`=text; `trading_name`=text; `business_address`=text; `industry_anzsic4_code`=integer; `industry_anzsic4_description`=text; `longitude`=number; `latitude`=number; `point`=text
- Missing values: trading_name (127), business_address (1), longitude (4,785), latitude (4,785), point (4,785)
- Geographic extent (WGS84): latitude -37.849737 to -37.775878; longitude 144.899383 to 144.990561
- Census-year range: 2002–2025

### CLUE business establishments (2021–2025 slice)

- File: `clue_business_establishments_2021_2025.csv` (20.15 MiB)
- Rows: 98,566; columns: 12; exact duplicate rows: 0
- Official export: <https://data.melbourne.vic.gov.au/api/explore/v2.1/catalog/datasets/business-establishments-with-address-and-industry-classification/exports/csv?lang=en&timezone=Australia%2FMelbourne&where=census_year%20%3E%3D%202021>
- Columns: `census_year`, `block_id`, `property_id`, `base_property_id`, `clue_small_area`, `trading_name`, `business_address`, `industry_anzsic4_code`, `industry_anzsic4_description`, `longitude`, `latitude`, `point`
- Inferred types: `census_year`=integer; `block_id`=integer; `property_id`=integer; `base_property_id`=integer; `clue_small_area`=text; `trading_name`=text; `business_address`=text; `industry_anzsic4_code`=integer; `industry_anzsic4_description`=text; `longitude`=number; `latitude`=number; `point`=text
- Missing values: trading_name (1)
- Geographic extent (WGS84): latitude -37.849710 to -37.775878; longitude 144.900385 to 144.990551
- Census-year range: 2021–2025

### CLUE café, restaurant, bistro seats (2021–2025 slice)

- File: `clue_cafe_restaurant_bistro_seats_2021_2025.csv` (4.08 MiB)
- Rows: 15,752; columns: 15; exact duplicate rows: 0
- Official export: <https://data.melbourne.vic.gov.au/api/explore/v2.1/catalog/datasets/cafes-and-restaurants-with-seating-capacity/exports/csv?lang=en&timezone=Australia%2FMelbourne&where=census_year%20%3E%3D%202021>
- Columns: `census_year`, `block_id`, `property_id`, `base_property_id`, `building_address`, `clue_small_area`, `trading_name`, `business_address`, `industry_anzsic4_code`, `industry_anzsic4_description`, `seating_type`, `number_of_seats`, `longitude`, `latitude`, `location`
- Inferred types: `census_year`=integer; `block_id`=integer; `property_id`=integer; `base_property_id`=integer; `building_address`=text; `clue_small_area`=text; `trading_name`=text; `business_address`=text; `industry_anzsic4_code`=integer; `industry_anzsic4_description`=text; `seating_type`=text; `number_of_seats`=integer; `longitude`=number; `latitude`=number; `location`=text
- Missing values: none
- Geographic extent (WGS84): latitude -37.849710 to -37.777494; longitude 144.905021 to 144.990551
- Census-year range: 2021–2025

## Cross-dataset feasibility

- **Schema break:** the archive uses `Date_Time`, `Year`, `Month`, `Mdate`, `Day`, `Time`, `Sensor_ID` and `Hourly_Counts`; the current export uses `sensing_date`, `hourday`, `location_id`, directional counts and `pedestriancount`. A documented field mapping and validation of `Sensor_ID` versus `location_id` are required before appending them.
- Pedestrian counts join sensor locations on `location_id`. Sensor locations are a current reference table: removals, relocations and status changes must be treated as temporal metadata, not assumed static.
- CLUE establishment and seat records share `census_year`, `block_id`, `property_id`, `base_property_id`, address/trading-name fields and coordinates where available. Establishment identifiers are location/property-oriented, not stable enterprise IDs.
- Pedestrian and CLUE have no supplied common key. Integration needs a documented spatial nearest-neighbour or CLUE-block allocation, plus sensitivity checks; address/name matching is not reliable enough as a primary key.
- Weather joins should use local Melbourne dates. Hourly pedestrian data use Australia/Melbourne time; daily BOM observations must be expanded to each local date, not treated as hourly observations.

## Schema comparison

- `pedestrian_counts_2022_11_to_2024_12.zip`: ID, Location_ID, Sensing_Date, HourDay, Direction_1, Direction_2, PedestrianCount\t
- `pedestrian_counts_2009_to_2022.zip`: ID, Date_Time, Year, Month, Mdate, Day, Time, Sensor_ID, Sensor_Name, Hourly_Counts
- `pedestrian_counts_current_export.csv`: id, location_id, sensing_date, hourday, direction_1, direction_2, pedestriancount, sensor_name, location
- `sensor_locations.csv`: location_id, sensor_description, sensor_name, installation_date, note, location_type, status, direction_1, direction_2, latitude, longitude, location
- `clue_business_establishments.csv`: census_year, block_id, property_id, base_property_id, clue_small_area, trading_name, business_address, industry_anzsic4_code, industry_anzsic4_description, longitude, latitude, point
- `clue_business_establishments_2021_2025.csv`: census_year, block_id, property_id, base_property_id, clue_small_area, trading_name, business_address, industry_anzsic4_code, industry_anzsic4_description, longitude, latitude, point
- `clue_cafe_restaurant_bistro_seats_2021_2025.csv`: census_year, block_id, property_id, base_property_id, building_address, clue_small_area, trading_name, business_address, industry_anzsic4_code, industry_anzsic4_description, seating_type, number_of_seats, longitude, latitude, location

## Phase 1B findings (26 December 2026, Australia/Melbourne)

### Pedestrian gap resolved at dataset/date level

The City of Melbourne v2.1 metadata endpoint lists a second attachment, `vi_PedestrianHourlyCount_1-Nov-2022_to_31-Dec-2024.zip`. It was downloaded unchanged to `data/raw/pedestrian_counts_2022_11_to_2024_12.zip` and passed a complete ZIP integrity check. Its 1,499,498 records cover 1 November 2022–31 December 2024, with 102 location IDs, no exact duplicate rows, no missing cells and no entirely missing calendar dates. This resolves the previously reported 15 December 2022–23 December 2024 acquisition gap. It does not mean every sensor reports every hour.

The raw CSV header literally ends in `PedestrianCount\t` (a trailing tab). This is recorded rather than silently corrected. The file has seven fields: ID, Location_ID, Sensing_Date, HourDay, Direction_1, Direction_2 and PedestrianCount with that trailing tab. It has no sensor name or coordinates; join to the sensor reference table after validating identifier coverage.

The current portal export contains 24 December 2024–23 December 2026. An explicit v2.1 query for the previously missing interval returned `total_count: 0`. Older observations are accessible as separate attachments, rather than through that current records table. Its exact two-year date span is consistent with a rolling window, but no explicit retention policy was found in the metadata: the automatic rolling mechanism is **inferred, not confirmed**. Metadata prose also incorrectly suggests directional values are absent, although the actual current and archive schemas contain them. DataVic's official catalogue references the same City of Melbourne dataset; it is not an independent replacement source.

The full legacy scan uncovered a publisher-filename discrepancy: despite being labelled through 14 December 2022, its 4,562,230 actual rows end on **31 October 2022** (starting 1 May 2009). It contains 82 sensor IDs, no missing cells and no exact duplicate rows, but 11,730 repeated sensor/date/hour keys. Those are not automatically errors: DST and conflicting historical observations must be distinguished in a later phase. The new archive begins the next day, 1 November 2022, so the acquisition gap remains resolved. Only the new archive and current export overlap, from 24–31 December 2024. Do not append those files without comparing overlapping keys/counts. Historical Sensor_ID versus Location_ID semantics also need validation. No cleaning or deduplication has been applied.

### BOM acquisition attempts and limits

The following bounded requests were made. All returned HTTP 403; none was stored as weather data:

- Phase 1: `https://www.bom.gov.au/climate/dwo/202101/text/IDCJDW3050.202101.csv` (Melbourne composite page).
- Phase 1B station-specific current-month CSV: `https://www.bom.gov.au/climate/dwo/202612/text/IDCJDW3033.202612.csv`.
- CDO daily-file interface: `https://www.bom.gov.au/jsp/ncc/cdio/weatherData/av?p_nccObsCode=136&p_display_type=dailyDataFile&p_startYear=2021&p_c=-872178196&p_stn_num=086338`.
- Standard temporary historical maximum-temperature ZIP candidate: `https://www.bom.gov.au/tmp/cdio/IDCJAC0010_086338_1800_Data.zip`. This candidate was not verified as an existing export and is not a reproducible permanent resource URL.

BOM's response explicitly says automated access is blocked and asks automated clients to stop. Requests were stopped; no attempt was made to bypass that restriction. It points to anonymous FTP for permitted automated access, but a verified free 2021–2026 station daily temperature/rainfall resource on that channel has not been established. No paid extraction was requested.

The official [Olympic Park daily observations page](https://www.bom.gov.au/climate/dwo/IDCJDW3033.latest.shtml) identifies station 086338 and links the last 14 months. The [CDO interface](https://www.bom.gov.au/climate/data/) offers free historical daily CSV downloads and states CC BY 4.0 unless otherwise noted. A user-operated browser download from CDO remains the preferred next step: select station 086338, daily rainfall, daily maximum temperature and daily minimum temperature, request all available years, save the original ZIP/CSV and associated station/quality notes. Actual weather completeness for 2021–2026 remains unverified. Rainfall is generally the 24 hours to 9am, not a midnight-to-midnight calendar total; retain quality flags and accumulation periods.

### Free alternatives assessed, not integrated

| Candidate | Provenance and licence | Limitation / review decision |
|---|---|---|
| [Meteostat](https://meteostat.net/docs/license) | Aggregates public weather providers; redistributed data CC BY 4.0, provider attribution required | [Daily bulk files](https://meteostat.net/docs/data/bulk/daily) include model substitutes for missing observations and source fields. Olympic Park station identity and observed-only completeness must be verified before acquisition/integration. |
| [Open-Meteo Historical Weather](https://open-meteo.com/en/docs/historical-weather-api) | ECMWF/Copernicus ERA5, ERA5-Land and IFS reanalysis; [CC BY 4.0](https://open-meteo.com/en/license); free API access restricted to non-commercial use under its [pricing terms](https://open-meteo.com/en/pricing) | Gridded model estimates, not Olympic Park station observations; rain and temperature can differ materially from local measurements. A one-time static extract could support a clearly labelled context layer after review. |

No alternative weather data has been downloaded or merged. These options are reported for review before changing the project's weather provenance.

### Analytical period and remaining validation

Recommend **2021–2025** as the intended primary cross-theme period: the fully scanned pedestrian source files span it and both CLUE series end in 2025. Treat 2026 as a pedestrian-only extension through 23 December, with 2025 CLUE explicitly labelled as prior-year context if used. Weather-conditioned analysis remains blocked pending an acquired weather source. Sensor-specific outages, historical location changes, repeated hourly keys, DST and overlapping sources require validation before claiming a balanced continuous panel.

The audit infers storage types from the first 250 values per column; this is not a guarantee that every later value has the same type. Numeric-looking identifiers, including ANZSIC codes with leading zeros, should retain string semantics when cleaning is authorized. Exact-row duplicate detection uses 128-bit BLAKE2 fingerprints to limit memory consumption; repeated hourly-key checks are independent of that fingerprint method.

### GitHub integration

The remote repository was inspected with `git ls-remote` and had no refs. Local Git was initialized on main, origin was set to `https://github.com/MiladNooraei/melbourne-in-motion.git`, and the preliminary deliverables were committed and pushed without force. Raw downloads remain local and ignored. The repository ignores raw/processed data, common large data formats, environments, caches, credentials and temporary files. Only explicitly selected scripts, documentation and placeholder files are committed.
