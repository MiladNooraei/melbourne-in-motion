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
