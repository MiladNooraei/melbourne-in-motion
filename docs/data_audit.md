# Data audit — Melbourne in Motion

Generated 2026-12-26T03:37:26+11:00 by `scripts/audit_data.py`.

This is a read-only audit of files in `data/raw`; originals are never transformed or extracted.

## Source verification

| Dataset | Official publisher / coverage | Licence |
|---|---|---|
| Pedestrian counts and sensor locations | City of Melbourne Open Data; City of Melbourne sensor network, hourly counts since 2009 | CC BY (portal metadata) |
| CLUE establishments and seats | City of Melbourne Open Data; CLUE geography (municipality, blocks and small areas), 2002–2025 on the portal | CC BY (portal metadata) |
| Melbourne weather | Bureau of Meteorology Climate Data Online; Melbourne Daily Weather Observations use Olympic Park station 086338 | CC BY 4.0 unless otherwise noted by BOM |

## Local files

### Pedestrian Counting System (historical attachment)

- File: `pedestrian_counts_2009_to_2022.zip` (40.68 MiB compressed; 403.31 MiB CSV)
- ZIP integrity was verified before this audit. Row-level profiling is intentionally deferred because this is a large 2009–2022 archive; run `python scripts/audit_data.py --deep-historical` for the complete scan.
- Official export: <https://data.melbourne.vic.gov.au/api/datasets/1.0/pedestrian-counting-system-monthly-counts-per-hour/attachments/pedestrian_counting_system_monthly_counts_per_hour_may_2009_to_14_dec_2022_csv_zip/>
- Columns: `ID`, `Date_Time`, `Year`, `Month`, `Mdate`, `Day`, `Time`, `Sensor_ID`, `Sensor_Name`, `Hourly_Counts`

### Pedestrian Counting System (current export)

- File: `pedestrian_counts_current_export.csv` (118.97 MiB)
- Rows: 1,635,608; columns: 9; exact duplicate rows: 0
- Official export: <https://data.melbourne.vic.gov.au/api/explore/v2.1/catalog/datasets/pedestrian-counting-system-monthly-counts-per-hour/exports/csv?lang=en&timezone=Australia%2FMelbourne>
- Columns: `id`, `location_id`, `sensing_date`, `hourday`, `direction_1`, `direction_2`, `pedestriancount`, `sensor_name`, `location`
- Inferred types: `id`=integer; `location_id`=integer; `sensing_date`=ISO date/datetime; `hourday`=integer; `direction_1`=integer; `direction_2`=integer; `pedestriancount`=integer; `sensor_name`=text; `location`=text
- Missing values: sensor_name (17,378), location (17,378)
- Unique sensor IDs: 102
- Date range: 2024-12-24 to 2026-12-23; missing calendar-day spans: 0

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

- **Coverage blocker:** the verified historical attachment is labelled through 14 Dec 2022; the current export begins 24 Dec 2024. The intervening period (including all 2023) is not present in the downloaded files. Resolve this with an official City of Melbourne archive before making continuous 2021–2026 time-series claims.
- **Schema break:** the archive uses `Date_Time`, `Year`, `Month`, `Mdate`, `Day`, `Time`, `Sensor_ID` and `Hourly_Counts`; the current export uses `sensing_date`, `hourday`, `location_id`, directional counts and `pedestriancount`. A documented field mapping and validation of `Sensor_ID` versus `location_id` are required before appending them.
- Pedestrian counts join sensor locations on `location_id`. Sensor locations are a current reference table: removals, relocations and status changes must be treated as temporal metadata, not assumed static.
- CLUE establishment and seat records share `census_year`, `block_id`, `property_id`, `base_property_id`, address/trading-name fields and coordinates where available. Establishment identifiers are location/property-oriented, not stable enterprise IDs.
- Pedestrian and CLUE have no supplied common key. Integration needs a documented spatial nearest-neighbour or CLUE-block allocation, plus sensitivity checks; address/name matching is not reliable enough as a primary key.
- Weather joins should use local Melbourne dates. Hourly pedestrian data use Australia/Melbourne time; daily BOM observations must be expanded to each local date, not treated as hourly observations.

## Schema comparison

- `pedestrian_counts_2009_to_2022.zip`: ID, Date_Time, Year, Month, Mdate, Day, Time, Sensor_ID, Sensor_Name, Hourly_Counts
- `pedestrian_counts_current_export.csv`: id, location_id, sensing_date, hourday, direction_1, direction_2, pedestriancount, sensor_name, location
- `sensor_locations.csv`: location_id, sensor_description, sensor_name, installation_date, note, location_type, status, direction_1, direction_2, latitude, longitude, location
- `clue_business_establishments.csv`: census_year, block_id, property_id, base_property_id, clue_small_area, trading_name, business_address, industry_anzsic4_code, industry_anzsic4_description, longitude, latitude, point
- `clue_business_establishments_2021_2025.csv`: census_year, block_id, property_id, base_property_id, clue_small_area, trading_name, business_address, industry_anzsic4_code, industry_anzsic4_description, longitude, latitude, point
- `clue_cafe_restaurant_bistro_seats_2021_2025.csv`: census_year, block_id, property_id, base_property_id, building_address, clue_small_area, trading_name, business_address, industry_anzsic4_code, industry_anzsic4_description, seating_type, number_of_seats, longitude, latitude, location

## BOM weather acquisition

BOM Climate Data Online is an official free source and states that material is CC BY 4.0 unless otherwise noted. The legacy Daily Weather Observations location page identifies Melbourne (Olympic Park), station 086338, as its source. During this audit the monthly historical file endpoint returned HTTP 403 from BOM, so no weather file has been stored. Do not replace it with a third-party feed. Use the CDO station interface to obtain an official daily export, record its exact URL/station/terms, place the untouched file in `data/raw`, then rerun this script.
