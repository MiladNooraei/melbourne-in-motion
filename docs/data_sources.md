# Data sources — Melbourne in Motion

Generated 2026-12-26T03:44:35+11:00 by `scripts/data_sources.py`.

All currently stored originals were acquired on **26 December 2026 (Australia/Melbourne)**. Fingerprints identify these exact snapshots. The City of Melbourne publisher covers its municipal sensor network and CLUE reporting area, not Greater Melbourne. Raw files are excluded from Git.

## Downloaded datasets

### Pedestrian hourly counts (November 2022–December 2024 archive)

- Publisher: City of Melbourne.
- Licence: CC BY according to the official portal. The verified pedestrian metadata links [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/legalcode); retain attribution and verify dataset-specific notices for each export.
- Coverage: 1 Nov 2022–31 Dec 2024 (observed).
- Local original: `data/raw/pedestrian_counts_2022_11_to_2024_12.zip`.
- Exact official download URL: <https://data.melbourne.vic.gov.au/api/explore/v2.1/catalog/datasets/pedestrian-counting-system-monthly-counts-per-hour/attachments/vi_pedestrianhourlycount_1_nov_2022_to_31_dec_2024zip>
- Reproduce: `python3 scripts/data_sources.py --download pedestrian_counts_2022_11_to_2024_12.zip` (requires the target and `.part` file to be absent; refuses to overwrite preserved originals).
- Bytes: 21,673,890; SHA-256: `1d51f011a1c3f373f449b63ba643e893f45fd2d3b2adc82e68e4bcc97baa1502`.

### Pedestrian Counting System (historical attachment)

- Publisher: City of Melbourne.
- Licence: CC BY according to the official portal. The verified pedestrian metadata links [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/legalcode); retain attribution and verify dataset-specific notices for each export.
- Coverage: 1 May 2009–31 Oct 2022 (fully observed; publisher filename misleadingly says 14 Dec 2022).
- Local original: `data/raw/pedestrian_counts_2009_to_2022.zip`.
- Exact official download URL: <https://data.melbourne.vic.gov.au/api/datasets/1.0/pedestrian-counting-system-monthly-counts-per-hour/attachments/pedestrian_counting_system_monthly_counts_per_hour_may_2009_to_14_dec_2022_csv_zip/>
- Reproduce: `python3 scripts/data_sources.py --download pedestrian_counts_2009_to_2022.zip` (requires the target and `.part` file to be absent; refuses to overwrite preserved originals).
- Bytes: 42,654,028; SHA-256: `5fa1d8fd8a50b0b2eededb85149a541336c2cfe1ab53706a0dbb1e81a526bc8a`.

### Pedestrian Counting System (current export)

- Publisher: City of Melbourne.
- Licence: CC BY according to the official portal. The verified pedestrian metadata links [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/legalcode); retain attribution and verify dataset-specific notices for each export.
- Coverage: 24 Dec 2024–23 Dec 2026 (observed snapshot; future exports may differ).
- Local original: `data/raw/pedestrian_counts_current_export.csv`.
- Exact official download URL: <https://data.melbourne.vic.gov.au/api/explore/v2.1/catalog/datasets/pedestrian-counting-system-monthly-counts-per-hour/exports/csv?lang=en&timezone=Australia%2FMelbourne>
- Reproduce: `python3 scripts/data_sources.py --download pedestrian_counts_current_export.csv` (requires the target and `.part` file to be absent; refuses to overwrite preserved originals).
- Bytes: 124,752,771; SHA-256: `fbb3ef2fa61fb3f1f18bc660fa3075c49c5bb4e906fd0793265dd534fb530bf0`.

### Pedestrian Counting System - Sensor Locations

- Publisher: City of Melbourne.
- Licence: CC BY according to the official portal. The verified pedestrian metadata links [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/legalcode); retain attribution and verify dataset-specific notices for each export.
- Coverage: Current reference snapshot; installation dates do not constitute location history.
- Local original: `data/raw/sensor_locations.csv`.
- Exact official download URL: <https://data.melbourne.vic.gov.au/api/explore/v2.1/catalog/datasets/pedestrian-counting-system-sensor-locations/exports/csv?lang=en&timezone=Australia%2FMelbourne>
- Reproduce: `python3 scripts/data_sources.py --download sensor_locations.csv` (requires the target and `.part` file to be absent; refuses to overwrite preserved originals).
- Bytes: 18,589; SHA-256: `b5d42cbe706894810c444a535e7a68af41f4ed86f77277a6a5ec77dfa28edbf9`.

### CLUE business establishments (full portal export)

- Publisher: City of Melbourne.
- Licence: CC BY according to the official portal. The verified pedestrian metadata links [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/legalcode); retain attribution and verify dataset-specific notices for each export.
- Coverage: Census years 2002–2025 (observed).
- Local original: `data/raw/clue_business_establishments.csv`.
- Exact official download URL: <https://data.melbourne.vic.gov.au/api/explore/v2.1/catalog/datasets/business-establishments-with-address-and-industry-classification/exports/csv?lang=en&timezone=Australia%2FMelbourne>
- Reproduce: `python3 scripts/data_sources.py --download clue_business_establishments.csv` (requires the target and `.part` file to be absent; refuses to overwrite preserved originals).
- Bytes: 92,274,222; SHA-256: `db769a2ee5629be9beee9c3f339648e14486ddda94da8f2bfcff993db0d924d1`.

### CLUE business establishments (2021–2025 slice)

- Publisher: City of Melbourne.
- Licence: CC BY according to the official portal. The verified pedestrian metadata links [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/legalcode); retain attribution and verify dataset-specific notices for each export.
- Coverage: Census years 2021–2025 (observed).
- Local original: `data/raw/clue_business_establishments_2021_2025.csv`.
- Exact official download URL: <https://data.melbourne.vic.gov.au/api/explore/v2.1/catalog/datasets/business-establishments-with-address-and-industry-classification/exports/csv?lang=en&timezone=Australia%2FMelbourne&where=census_year%20%3E%3D%202021>
- Reproduce: `python3 scripts/data_sources.py --download clue_business_establishments_2021_2025.csv` (requires the target and `.part` file to be absent; refuses to overwrite preserved originals).
- Bytes: 21,130,117; SHA-256: `2c2c292608ec23f05fd42709fa1042ffdc14ff4d3f43a551eb7e634af06107d1`.

### CLUE café, restaurant, bistro seats (2021–2025 slice)

- Publisher: City of Melbourne.
- Licence: CC BY according to the official portal. The verified pedestrian metadata links [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/legalcode); retain attribution and verify dataset-specific notices for each export.
- Coverage: Census years 2021–2025 (observed).
- Local original: `data/raw/clue_cafe_restaurant_bistro_seats_2021_2025.csv`.
- Exact official download URL: <https://data.melbourne.vic.gov.au/api/explore/v2.1/catalog/datasets/cafes-and-restaurants-with-seating-capacity/exports/csv?lang=en&timezone=Australia%2FMelbourne&where=census_year%20%3E%3D%202021>
- Reproduce: `python3 scripts/data_sources.py --download clue_cafe_restaurant_bistro_seats_2021_2025.csv` (requires the target and `.part` file to be absent; refuses to overwrite preserved originals).
- Bytes: 4,283,412; SHA-256: `b493c4e214642aca4506301c1d57d5c8e21d95409f03d7afa44f26d015fc2ebe`.

## Official discovery and metadata

- [City of Melbourne pedestrian dataset](https://data.melbourne.vic.gov.au/explore/dataset/pedestrian-counting-system-monthly-counts-per-hour/).
- [Dataset metadata and attachment list](https://data.melbourne.vic.gov.au/api/explore/v2.1/catalog/datasets/pedestrian-counting-system-monthly-counts-per-hour). Original JSON preserved locally as `data/raw/pedestrian_dataset_metadata_2026_12_26.json`.
- [DataVic catalogue](https://discover.data.vic.gov.au/en_AU/dataset/pedestrian-counting-system-counts-per-hour): points to the City of Melbourne source; no separate replacement downloaded.
- [CLUE information](https://data.melbourne.vic.gov.au/pages/clue/): annual establishment and capacity records, rather than sales or revenue measurements.

## Reproducibility

Run from the project root with Python 3.11 or newer:

```sh
python3 scripts/data_sources.py
python3 scripts/audit_data.py
```

These default commands operate locally and need no network. Download commands make a one-time request to an official endpoint; the final website need not call an API. CSV and ZIP contents remain unchanged. API exports can change as publishers update their data, so new downloads need new acquisition dates and fingerprints. The current source documentation is tied to the 26 December 2026 snapshot.

## Weather: official source, not acquired

- Publisher: Australian Government, Bureau of Meteorology.
- Station: Melbourne (Olympic Park), 086338 (approximately 37.83°S, 144.98°E); a point observation site, not municipality-wide coverage.
- Official interface: <https://www.bom.gov.au/climate/data/>.
- Station-specific Daily Weather Observations: <https://www.bom.gov.au/climate/dwo/IDCJDW3033.latest.shtml> (rolling last 14 months).
- Licence: Climate Data Online states CC BY 4.0 unless otherwise noted; retain any export-specific notices and quality notes.
- Target period: 2021–2026, daily maximum/minimum temperature and rainfall. Actual acquired coverage: none.
- Attempt date: 26 December 2026. Automated CSV/CDO/ZIP requests returned 403. See `docs/data_audit.md` for exact unsuccessful URLs and the site's automated-access notice.
- Reproduce manually: open CDO in a normal browser, choose the daily variable and station 086338, request all available years, and select the CSV/data-file download. Repeat for rainfall, maximum temperature and minimum temperature. Preserve the original ZIP/CSV and notes; record download URL, acquisition date and fingerprint before integration. No paid extraction is authorized or necessary for this proposed route.

## Alternatives awaiting review

Meteostat and Open-Meteo were assessed but not acquired. Their publisher, licence and model-substitution limitations are documented in `docs/phase1b_findings.md`. Neither is represented as official Olympic Park station observations in this project.
