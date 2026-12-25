# Data cleaning and validation — Phase 2

Run: 2026-12-26T04:01:03+11:00

## Scope and reproducibility

Phase 2 uses Python/Pandas, PyArrow and embedded DuckDB. Run `.venv/bin/python scripts/clean_data.py`; the command reads only local inputs and regenerates the declared processed outputs and documentation. SQL is in `scripts/sql/engineer.sql` and `scripts/sql/validate.sql`; extra review queries are in `additional_sql` and `diagnostics` in the Python script. Package versions are pinned in requirements.txt. No weather acquisition, paid infrastructure or website work is included.

The raw source SHA-256 inventory is checked before and after every successful run. Only 2021–2026 pedestrian records are retained in the analytical and lineage datasets, while all original records remain in raw storage. A small review of all-years repeated legacy keys is also exported to document the original audit finding. Annual CLUE slices are used once for 2021–2025; the redundant all-years establishment export is preserved and fingerprinted but not appended. Invalid unparseable pedestrian rows are retained for quarantine rather than discarded by the date filter. Redundant legacy calendar components are checked against Date_Time before being replaced by engineered features.

## Reconciliation policy

1. Pandas trims schema header whitespace (including the bridge count header's trailing tab), maps legacy Sensor_ID/Time/Hourly_Counts and modern Location_ID/HourDay/PedestrianCount to common integer fields, and parses dates with explicit source formats. No sensor-ID crosswalk is invented. Source file, record ID and row ordinal remain available.
2. Raw duplicate diagnostics use all original cells before normalization. Repeated normalized sensor/date/hour keys are independently compared on total and directional values. Totals and direction pairs that differ create a conflict; all candidate rows are kept in issues and lineage, and no winner is assumed.
3. Equal observations across archives are reconciled in favour of current export, then bridge, then legacy. This priority is used only when count values agree. Equal within-source rows are collapsed only when the civil hour is not an unresolved repeated autumn DST hour. The retained row and all alternatives remain traceable.
4. A repeated ambiguous autumn hour within one source is quarantined even when values agree: absent UTC offset/fold information, it could contain two real physical hours. Counts are neither summed nor arbitrarily selected. A single reported autumn hour is retained with an ambiguity flag and NULL UTC; it cannot prove both physical hours were observed.
5. Spring-forward nonexistent local hours are quarantined. Ordinary hours receive timezone-aware UTC timestamps derived from IANA Australia/Melbourne rules. Naive source timestamps are never interpreted as UTC.
6. Invalid IDs/dates/hours, non-integral numeric fields, missing/negative totals, missing/negative supplied directions and direction-total mismatches are quarantined. Legacy directional NULLs mean not supplied, not zero. Zero source counts are valid recorded zero activity; missing observations are never replaced by zero.

## Sensor metadata and geography

The sensor reference is a current snapshot. IDs are checked for uniqueness and joined without multiplying observations. Current code and legacy descriptive names are compared with their corresponding metadata fields; differences remain review flags, not evidence sufficient to remap an ID. Observations predating installation dates are retained and flagged because installation dates can refer to replacements. Metadata status A means a manually maintained expectation, not proof of reporting.

Original notes remain attached, with separate relocation/replacement/upgrade flags and a curated evidence table. IDs 14, 37, 47, 166 and 181 carry relocation/former-location evidence; current reference coordinates are withheld from their analytical latitude/longitude fields for all dates because a complete effective-dated location history is unavailable. Sensor 35's replacement by two devices is documented; unknown successor IDs are not fabricated. Name mismatches and unmatched IDs also withhold coordinates. Raw current-export coordinates are retained separately because they may themselves be current-reference enrichments.

For other matched IDs, coordinates are explicitly labelled `current_reference_not_historical_proof`. These are provisional reference coordinates, not certified historical positions. Any source-versus-reference coordinate disagreement above 0.000001 degrees also withholds coordinates and is reported. Reference coordinates remain available for review even when analytical coordinates are withheld. No pedestrian CLUE small area is assigned without a boundary source and validated spatial operation. Commercial geographic area uses the supplied CLUE small area.

## Observation coverage and outages

Daily completeness uses each sensor's first-to-last observed candidate span, avoiding invented deployment histories. Expected unambiguous civil hours are 24 on ordinary days and 23 on DST transition days. The ambiguous autumn 02:00 hour is excluded from both sides of this completeness ratio; a ratio of 1 on that day does not imply all 25 physical hours were observed. Spring 02:00 does not exist and is excluded. Entire missing sensor-days and incomplete days are retained in a daily grid; counts are NULL when no eligible observations exist. Zero coverage means zero observations, never zero pedestrians.

Outage intervals represent contiguous days without eligible observations within observed spans. They are candidate outages/data gaps, not confirmed hardware faults; source conflicts and quarantines can also cause them. Partial-hour gaps are exposed through daily completeness. First/last span dates are flagged, and activity before first or after last observations is not assumed absent or expected. 2026 is a partial year ending at the source cutoff, not a full-year comparator.

## Commercial cleaning and identity

Text whitespace is normalized and explicit null tokens become missing values. IDs remain strings; four-character industry codes retain leading zeros, including 0000 Vacant Space and any supplied CLUE extension categories. The original industry descriptions remain meaningful categories; vacancy and non-commercial uses are not relabelled as trading businesses or silently removed. Property/base/block IDs are not establishment primary keys. Trading names are not unique identities.

All commercial rows are preserved, with synthetic source-row IDs and repeated candidate-key counts. Shared properties can legitimately hold many occupants. Seating types become indoor/outdoor, preserving the original label; non-integral/negative/missing seats and unknown types are flagged. Venue/seat categories remain separate capacity records. Diagnostic seat sums span multiple annual snapshots and must not be read as capacity at a single date; later comparisons must group by census year. Candidate business links use year, property/base, normalized address, trading name and industry, and retain zero/multiple matches rather than multiplying seating totals. These are conservative links, not inferred enterprise histories.

Coordinates are numeric with range checks; invalid values become NULL and are flagged, with original values retained in raw. Broad Melbourne-region flags are diagnostics, not municipality-boundary validation. No geocoding or coordinate imputation is performed.

## Features and limits

Calendar features use Melbourne local dates, ISO weekdays and Australian meteorological seasons. Nighttime means hours 20–23 and 00–05, an explicit analytical convention. Annual CLUE data has no supported month/day/hour, so no subannual commercial features are invented. Combined analyses are limited to 2021–2025. Weather remains deferred. The outputs support later analysis but do not establish causation, unique visitor counts, business revenue, venue occupancy, or a balanced historical sensor panel.


## Observed findings

The all-years legacy review found **11,730** excess rows across **510** repeated sensor/date/hour keys in years [2010]. Of those keys, **0** fall inside 2021–2026. The year, DST and count-variant breakdown appears below; original rows remain untouched and `legacy_duplicate_review.parquet` records key-level evidence. In the reviewed snapshot the repeats are September 2010 ordinary-hour keys with 24 records each, all labelled 00:00 and with differing counts. They are not exact duplicates or DST repetitions. The missing hour distinctions cannot be reconstructed from the supplied fields.

The cross-source overlap contains **17,436** shared keys (2024-12-24 00:00:00–2024-12-31 00:00:00), with **0** conflicting value variants. Equivalent bridge alternatives are retained in lineage/issues while current-export records are selected. Any conflicting variants would remain quarantined under the same policy; the resolution breakdown below records the actual outcomes.

There are **139** quarantined spring-forward labels, including **0** nonzero counts. In this snapshot the 139 labels are zeros on 3 October 2021 and 2 October 2022. Autumn-hour candidate counts are reported separately; eligible single autumn observations retain counts with NULL UTC and unresolved fold status, and do not demonstrate coverage of both physical hours.

Commercial cleaning preserves **98,566** establishment and **15,752** seating rows. **83,426** rows share property/year keys, but **0** rows repeat the full venue key. Shared properties must not be deduplicated as business IDs. There are **1** missing establishment trading names and **0** invalid/missing establishment coordinates. Detailed seating quality and conservative business-link cardinalities appear below. Industry descriptions remain supplied categories, including vacancy and non-commercial uses.

There are **113** observed sensor IDs; **13** are absent from the current reference (**238,688** observations). Those counts are retained without assigned geography. Relocation evidence, name mismatches and any coordinate disagreements also withhold analytical coordinates. Reference status is not treated as proof of historical activity; reference IDs without observations are listed below.

The observed-span grid contains **187,606** sensor-days: **6,220** have no eligible observations and **45,901** have incomplete unambiguous-hour coverage. **314** contiguous missing-day intervals are candidate observation outages, not confirmed hardware faults. No missing activity is filled with zero.

## Before and after source accounting

| Source | Raw rows | Outside 2021–2026 | Repeated raw fingerprints | Text-normalized rows |
|---|---:|---:|---:|---:|
| legacy | 4,562,230 | 3,482,938 | 0 | 0 |
| bridge | 1,499,498 | 0 | 0 | 0 |
| current | 1,635,608 | 0 | 0 | 0 |
| sensors | 134 | 0 | 0 | 1 |
| business | 98,566 | 0 | 0 | 198 |
| seating | 15,752 | 0 | 0 | 24 |

### Raw source coverage and missing cells

CSV cells are profiled as source strings before typed conversion; the source files themselves have no native storage types. Header/type mappings are documented in the policy and final dictionary.

- legacy: raw date/year range ['2009-05-01', '2022-10-31']; unique sensor IDs 82; geographic extent not supplied; missing cells {}.
- bridge: raw date/year range ['2022-11-01', '2024-12-31']; unique sensor IDs 102; geographic extent not supplied; missing cells {}.
- current: raw date/year range ['2024-12-24', '2026-12-23']; unique sensor IDs 102; geographic extent [-37.82590962, -37.79432415, 144.92973378, 144.97467661]; missing cells {"sensor_name": 17378, "location": 17378}.
- sensors: raw date/year range reference snapshot; unique sensor IDs 134; geographic extent [-37.82590962, -37.7893527, 144.9286055, 144.98638807]; missing cells {"installation_date": 3, "note": 96, "direction_1": 34, "direction_2": 34}.
- business: raw date/year range [2021, 2025]; unique sensor IDs not applicable; geographic extent [-37.84971031643806, -37.77587807535433, 144.9003850558694, 144.99055136914058]; missing cells {"trading_name": 1}.
- seating: raw date/year range [2021, 2025]; unique sensor IDs not applicable; geographic extent [-37.84971031643806, -37.777493776044736, 144.90502131933917, 144.9905511015132]; missing cells {}.

Every in-period pedestrian candidate is either selected or preserved in `pedestrian_issues`; the complete lineage is also exported. Commercial and sensor rows are preserved. Raw fingerprints are 64-bit Pandas hashes over all source cells, a diagnostic rather than a mathematical proof of equality; Phase 1 also found zero exact raw duplicates.

## Final datasets

| Dataset | Rows | Columns | MiB |
|---|---:|---:|---:|
| pedestrian_hourly | 4,196,823 | 57 | 107.03 |
| pedestrian_observation_lineage | 4,214,398 | 27 | 99.74 |
| pedestrian_issues | 17,575 | 27 | 0.34 |
| pedestrian_duplicate_groups | 17,436 | 8 | 0.03 |
| pedestrian_overlap_review | 17,436 | 7 | 0.03 |
| legacy_duplicate_review | 510 | 9 | 0.00 |
| sensors | 134 | 21 | 0.01 |
| sensor_change_evidence | 6 | 5 | 0.00 |
| sensor_metadata_review | 54 | 8 | 0.00 |
| sensor_daily_completeness | 187,606 | 13 | 0.96 |
| sensor_outage_intervals | 314 | 4 | 0.00 |
| sensor_year_coverage | 549 | 8 | 0.01 |
| clue_businesses | 98,566 | 21 | 2.74 |
| hospitality_seating | 15,752 | 26 | 0.34 |
| hospitality_business_links | 15,752 | 3 | 0.09 |

Parquet uses Zstandard compression. `docs/cleaning_qa.json` records every input fingerprint, raw missing-value count, output missing-value count, schema, date/year range, unique sensor count, geographic extent, file size and output fingerprint. Values represented by SQL NULL remain missing; missing hours are never created with zero activity.

## Validation

All 21 checks passed (zero violations), including written-Parquet row counts and raw-file immutability checks.

## Diagnostic findings

### resolution counts

```json
[
  {
    "source": "bridge",
    "resolution_status": "equivalent_duplicate",
    "rows": 17436
  },
  {
    "source": "bridge",
    "resolution_status": "selected",
    "rows": 1482062
  },
  {
    "source": "current",
    "resolution_status": "selected",
    "rows": 1635608
  },
  {
    "source": "legacy",
    "resolution_status": "nonexistent_local_hour",
    "rows": 139
  },
  {
    "source": "legacy",
    "resolution_status": "selected",
    "rows": 1079153
  }
]
```

### duplicate classification

```json
[
  {
    "dst_status": "ordinary",
    "value_variants": 1,
    "max_source_rows": 1,
    "source_count": 2,
    "keys": 17436,
    "rows": 34872.0
  }
]
```

### overlap summary

```json
[
  {
    "start_date": "2024-12-24 00:00:00",
    "end_date": "2024-12-31 00:00:00",
    "keys": 17436,
    "conflicting_keys": 0.0
  }
]
```

### count quality

```json
[
  {
    "source": "current",
    "negative_counts": 0,
    "missing_counts": 0,
    "numeric_parse_errors": 0,
    "calendar_component_mismatches": 0,
    "negative_directions": 0,
    "directional_mismatches": 0,
    "missing_directions": 0
  },
  {
    "source": "bridge",
    "negative_counts": 0,
    "missing_counts": 0,
    "numeric_parse_errors": 0,
    "calendar_component_mismatches": 0,
    "negative_directions": 0,
    "directional_mismatches": 0,
    "missing_directions": 0
  },
  {
    "source": "legacy",
    "negative_counts": 0,
    "missing_counts": 0,
    "numeric_parse_errors": 0,
    "calendar_component_mismatches": 0,
    "negative_directions": 0,
    "directional_mismatches": 0,
    "missing_directions": 0
  }
]
```

### geography status

```json
[
  {
    "geography_status": "withheld_name_mismatch",
    "rows": 144748,
    "sensors": 10
  },
  {
    "geography_status": "current_reference_not_historical_proof",
    "rows": 3632940,
    "sensors": 95
  },
  {
    "geography_status": "unmatched_sensor_id",
    "rows": 238688,
    "sensors": 13
  },
  {
    "geography_status": "withheld_relocation_evidence",
    "rows": 180447,
    "sensors": 5
  }
]
```

### unmatched sensor ids

```json
[
  {
    "sensor_id": 7,
    "source_names": "['Birrarung Marr' None]",
    "first_observation": "2021-01-01 00:00:00",
    "last_observation": "2024-06-06 00:00:00",
    "rows": 19929
  },
  {
    "sensor_id": 15,
    "source_names": "['State Library']",
    "first_observation": "2021-01-01 00:00:00",
    "last_observation": "2021-11-30 00:00:00",
    "rows": 6671
  },
  {
    "sensor_id": 22,
    "source_names": "['Flinders St-Elizabeth St (East)']",
    "first_observation": "2021-01-01 00:00:00",
    "last_observation": "2021-12-31 00:00:00",
    "rows": 7895
  },
  {
    "sensor_id": 26,
    "source_names": "['QV Market-Elizabeth St (West)' None]",
    "first_observation": "2021-01-01 00:00:00",
    "last_observation": "2023-09-14 00:00:00",
    "rows": 21921
  },
  {
    "sensor_id": 28,
    "source_names": "['The Arts Centre' None]",
    "first_observation": "2021-01-01 00:00:00",
    "last_observation": "2025-11-20 00:00:00",
    "rows": 40744
  },
  {
    "sensor_id": 34,
    "source_names": "['Flinders St-Spark La']",
    "first_observation": "2021-01-01 00:00:00",
    "last_observation": "2021-11-23 00:00:00",
    "rows": 7847
  },
  {
    "sensor_id": 55,
    "source_names": "['Elizabeth St-La Trobe St (East)' None]",
    "first_observation": "2021-01-01 00:00:00",
    "last_observation": "2024-05-22 00:00:00",
    "rows": 18104
  },
  {
    "sensor_id": 57,
    "source_names": "['Bourke St Bridge']",
    "first_observation": "2021-01-01 00:00:00",
    "last_observation": "2022-10-31 00:00:00",
    "rows": 14925
  },
  {
    "sensor_id": 64,
    "source_names": "['Royal Pde - Grattan St' 'Royal Pde-Grattan St' None]",
    "first_observation": "2021-01-01 00:00:00",
    "last_observation": "2024-01-16 00:00:00",
    "rows": 13204
  },
  {
    "sensor_id": 65,
    "source_names": "['Swanston St - City Square' None]",
    "first_observation": "2021-01-01 00:00:00",
    "last_observation": "2024-10-14 00:00:00",
    "rows": 31258
  },
  {
    "sensor_id": 73,
    "source_names": "['Bourke St - Spencer St (South)' None]",
    "first_observation": "2021-01-01 00:00:00",
    "last_observation": "2023-06-27 00:00:00",
    "rows": 5110
  },
  {
    "sensor_id": 78,
    "source_names": "['Harbour Esplanade (West) - Bike Path' None]",
    "first_observation": "2021-05-01 00:00:00",
    "last_observation": "2026-02-13 00:00:00",
    "rows": 40458
  },
  {
    "sensor_id": 122,
    "source_names": "[None]",
    "first_observation": "2022-11-01 00:00:00",
    "last_observation": "2024-06-06 00:00:00",
    "rows": 10622
  }
]
```

### coordinate disagreements

```json
[]
```

### legacy duplicate years

```json
[
  {
    "year": 2010,
    "dst_status": "ordinary",
    "count_variants": 18,
    "keys": 3,
    "repeated_rows": 69.0,
    "first_date": "2010-09-01 00:00:00",
    "last_date": "2010-09-16 00:00:00"
  },
  {
    "year": 2010,
    "dst_status": "ordinary",
    "count_variants": 19,
    "keys": 7,
    "repeated_rows": 161.0,
    "first_date": "2010-09-02 00:00:00",
    "last_date": "2010-09-28 00:00:00"
  },
  {
    "year": 2010,
    "dst_status": "ordinary",
    "count_variants": 20,
    "keys": 15,
    "repeated_rows": 345.0,
    "first_date": "2010-09-01 00:00:00",
    "last_date": "2010-09-29 00:00:00"
  },
  {
    "year": 2010,
    "dst_status": "ordinary",
    "count_variants": 21,
    "keys": 27,
    "repeated_rows": 621.0,
    "first_date": "2010-09-01 00:00:00",
    "last_date": "2010-09-30 00:00:00"
  },
  {
    "year": 2010,
    "dst_status": "ordinary",
    "count_variants": 22,
    "keys": 59,
    "repeated_rows": 1357.0,
    "first_date": "2010-09-01 00:00:00",
    "last_date": "2010-09-30 00:00:00"
  },
  {
    "year": 2010,
    "dst_status": "ordinary",
    "count_variants": 23,
    "keys": 137,
    "repeated_rows": 3151.0,
    "first_date": "2010-09-01 00:00:00",
    "last_date": "2010-09-30 00:00:00"
  },
  {
    "year": 2010,
    "dst_status": "ordinary",
    "count_variants": 24,
    "keys": 262,
    "repeated_rows": 6026.0,
    "first_date": "2010-09-01 00:00:00",
    "last_date": "2010-09-30 00:00:00"
  }
]
```

### quarantined dst counts

```json
[
  {
    "observation_date": "2021-10-03 00:00:00",
    "dst_status": "nonexistent_spring_forward",
    "rows": 71,
    "min_count": 0,
    "max_count": 0,
    "nonzero_rows": 0
  },
  {
    "observation_date": "2022-10-02 00:00:00",
    "dst_status": "nonexistent_spring_forward",
    "rows": 68,
    "min_count": 0,
    "max_count": 0,
    "nonzero_rows": 0
  }
]
```

### pre installation

```json
[]
```

### reference sensors without observations

```json
[
  {
    "sensor_id": 80,
    "sensor_description": "Boyd Community - Rear door",
    "installation_date": "2021-03-30 00:00:00"
  },
  {
    "sensor_id": 81,
    "sensor_description": "Boyd Community - Front door",
    "installation_date": "2021-03-30 00:00:00"
  },
  {
    "sensor_id": 82,
    "sensor_description": "512 Elizabeth Street",
    "installation_date": "2021-11-05 00:00:00"
  },
  {
    "sensor_id": 83,
    "sensor_description": "510 Elizabeth Street",
    "installation_date": "2021-11-05 00:00:00"
  },
  {
    "sensor_id": 89,
    "sensor_description": "City Library",
    "installation_date": "2013-12-11 00:00:00"
  },
  {
    "sensor_id": 90,
    "sensor_description": "Boyd Community Hub- Library",
    "installation_date": "2015-08-11 00:00:00"
  },
  {
    "sensor_id": 91,
    "sensor_description": "Library at The Dock-North side",
    "installation_date": "2015-06-05 00:00:00"
  },
  {
    "sensor_id": 92,
    "sensor_description": "Library at The Dock-South side",
    "installation_date": "2015-06-05 00:00:00"
  },
  {
    "sensor_id": 93,
    "sensor_description": "East Melbourne Library",
    "installation_date": "2013-02-02 00:00:00"
  },
  {
    "sensor_id": 94,
    "sensor_description": "Fitzroy Garden- The Conservatory",
    "installation_date": "2015-03-02 00:00:00"
  },
  {
    "sensor_id": 95,
    "sensor_description": "Fitzroy Garden Visitor Centre External",
    "installation_date": "2015-03-02 00:00:00"
  },
  {
    "sensor_id": 96,
    "sensor_description": "Fitzroy Garden Visitor Centre Internal",
    "installation_date": "2015-03-02 00:00:00"
  },
  {
    "sensor_id": 99,
    "sensor_description": "Town Hall Visitor Centre",
    "installation_date": "2020-02-02 00:00:00"
  },
  {
    "sensor_id": 102,
    "sensor_description": "North Melbourne Library",
    "installation_date": "2018-02-02 00:00:00"
  },
  {
    "sensor_id": 103,
    "sensor_description": "Kensington Town Hall",
    "installation_date": "2018-02-02 00:00:00"
  },
  {
    "sensor_id": 104,
    "sensor_description": "Kathleen Syme Library Main",
    "installation_date": "2018-02-02 00:00:00"
  },
  {
    "sensor_id": 105,
    "sensor_description": "Kathleen Syme Library Lib",
    "installation_date": "2018-02-02 00:00:00"
  },
  {
    "sensor_id": 106,
    "sensor_description": "Kathleen Syme Library Cafe",
    "installation_date": "2018-02-02 00:00:00"
  },
  {
    "sensor_id": 116,
    "sensor_description": "Fitzroy Garden Visitor Centre Cafe Verandah",
    "installation_date": "2015-03-02 00:00:00"
  },
  {
    "sensor_id": 144,
    "sensor_description": "narrm ngarrgu Library - Level 1 - Lift 1",
    "installation_date": "2023-10-23 00:00:00"
  },
  {
    "sensor_id": 145,
    "sensor_description": "narrm ngarrgu Library - Level 1 - Lift 2",
    "installation_date": "2023-10-23 00:00:00"
  },
  {
    "sensor_id": 146,
    "sensor_description": "narrm ngarrgu Library - Level 1 - Lift 3",
    "installation_date": "2023-10-23 00:00:00"
  },
  {
    "sensor_id": 147,
    "sensor_description": "narrm ngarrgu Library - Level 1 - Meeting Room Lift 1",
    "installation_date": "2023-10-23 00:00:00"
  },
  {
    "sensor_id": 148,
    "sensor_description": "narrm ngarrgu Library - Level 1 - Meeting Room Lift 2",
    "installation_date": "2023-10-23 00:00:00"
  },
  {
    "sensor_id": 149,
    "sensor_description": "narrm ngarrgu Library - Level 1 Main Stairs A",
    "installation_date": "2023-10-23 00:00:00"
  },
  {
    "sensor_id": 150,
    "sensor_description": "narrm ngarrgu Library - Level 1 Main Stairs B",
    "installation_date": "2023-10-23 00:00:00"
  },
  {
    "sensor_id": 151,
    "sensor_description": "narrm ngarrgu Library - Level 2 - Collections Stairs A",
    "installation_date": "2023-10-23 00:00:00"
  },
  {
    "sensor_id": 152,
    "sensor_description": "narrm ngarrgu Library - Level 2 - Study Area Lifts 1",
    "installation_date": "2023-10-23 00:00:00"
  },
  {
    "sensor_id": 153,
    "sensor_description": "narrm ngarrgu Library - Level 2 - Study Area Lifts 2",
    "installation_date": "2023-10-23 00:00:00"
  },
  {
    "sensor_id": 154,
    "sensor_description": "narrm ngarrgu Library - Level 3 Children's Library Door 1",
    "installation_date": "2023-10-23 00:00:00"
  },
  {
    "sensor_id": 155,
    "sensor_description": "narrm ngarrgu Library - Level 3 Children's Library Door 2",
    "installation_date": "2023-10-23 00:00:00"
  },
  {
    "sensor_id": 158,
    "sensor_description": "514 Elizabeth Street",
    "installation_date": "2024-01-29 00:00:00"
  },
  {
    "sensor_id": 159,
    "sensor_description": "516 Elizabeth Street",
    "installation_date": "2024-01-29 00:00:00"
  },
  {
    "sensor_id": 160,
    "sensor_description": "City Baths, 420 Swanston Street - Main Entry",
    "installation_date": "2024-06-04 00:00:00"
  }
]
```

### business duplicates

```json
[
  {
    "rows_at_shared_property_year": 83426,
    "rows_at_repeated_venue_key": 0,
    "missing_trading_names": 1,
    "invalid_or_missing_coordinates": 0,
    "invalid_industry_codes": 0
  }
]
```

### seating quality

```json
[
  {
    "seating_type": "indoor",
    "rows": 10542,
    "seats": 729755.0,
    "invalid_counts": 0,
    "unrecognized_types": 0,
    "repeated_venue_type_rows": 0
  },
  {
    "seating_type": "outdoor",
    "rows": 5210,
    "seats": 154561.0,
    "invalid_counts": 0,
    "unrecognized_types": 0,
    "repeated_venue_type_rows": 0
  }
]
```

### hospitality linkage

```json
[
  {
    "business_match_count": 1,
    "seating_rows": 15752
  }
]
```

### industry label variants

```json
[]
```

### absence summary

```json
[
  {
    "sensor_days": 187606,
    "unobserved_sensor_days": 6220,
    "incomplete_sensor_days": 45901
  }
]
```

### dst counts

```json
[
  {
    "dst_status": "ambiguous_fall_back",
    "candidate_rows": 461
  },
  {
    "dst_status": "ordinary",
    "candidate_rows": 4213798
  },
  {
    "dst_status": "nonexistent_spring_forward",
    "candidate_rows": 139
  }
]
```

## Missing values and coverage by output

### pedestrian_hourly

Coverage: ['2021-01-01', '2026-12-23']; unique sensors: 113; geographic extent [min lat, max lat, min lon, max lon]: [-37.82590962, -37.79432415, 144.92973378, 144.97467661].

Missing cells: {"direction_1_count": 1079153, "direction_2_count": 1079153, "source_sensor_name": 1499440, "source_latitude": 2578593, "source_longitude": 2578593, "utc_timestamp": 461, "sensor_description": 238688, "metadata_sensor_code": 238688, "installation_date": 381482, "metadata_note": 2695241, "has_relocation_evidence": 238688, "has_replacement_evidence": 238688, "has_upgrade_evidence": 238688, "reference_latitude": 238688, "reference_longitude": 238688, "latitude": 563883, "longitude": 563883, "geographic_area": 4196823}.

### pedestrian_observation_lineage

Coverage: ['2021-01-01', '2026-12-23']; unique sensors: 113; geographic extent [min lat, max lat, min lon, max lon]: not applicable.

Missing cells: {"direction_1_count": 1079292, "direction_2_count": 1079292, "source_sensor_name": 1516876, "source_latitude": 2596168, "source_longitude": 2596168, "utc_timestamp": 600}.

### pedestrian_issues

Coverage: ['2021-10-03', '2024-12-31']; unique sensors: 104; geographic extent [min lat, max lat, min lon, max lon]: not applicable.

Missing cells: {"direction_1_count": 139, "direction_2_count": 139, "source_sensor_name": 17436, "source_latitude": 17575, "source_longitude": 17575, "utc_timestamp": 139}.

### pedestrian_duplicate_groups

Coverage: ['2024-12-24', '2024-12-31']; unique sensors: 95; geographic extent [min lat, max lat, min lon, max lon]: not applicable.

Missing cells: none.

### pedestrian_overlap_review

Coverage: ['2024-12-24', '2024-12-31']; unique sensors: 95; geographic extent [min lat, max lat, min lon, max lon]: not applicable.

Missing cells: none.

### legacy_duplicate_review

Coverage: ['2010-09-01', '2010-09-30']; unique sensors: 17; geographic extent [min lat, max lat, min lon, max lon]: not applicable.

Missing cells: none.

### sensors

Coverage: not a dated observation table; unique sensors: 134; geographic extent [min lat, max lat, min lon, max lon]: [-37.82590962, -37.7893527, 144.9286055, 144.98638807].

Missing cells: {"installation_date": 3, "note": 97, "direction_1": 34, "direction_2": 34}.

### sensor_change_evidence

Coverage: not a dated observation table; unique sensors: 6; geographic extent [min lat, max lat, min lon, max lon]: not applicable.

Missing cells: {"effective_date": 3, "related_sensor_id": 5}.

### sensor_metadata_review

Coverage: not a dated observation table; unique sensors: 50; geographic extent [min lat, max lat, min lon, max lon]: not applicable.

Missing cells: {"sensor_description": 13, "metadata_note": 19}.

### sensor_daily_completeness

Coverage: ['2021-01-01', '2026-12-23']; unique sensors: 113; geographic extent [min lat, max lat, min lon, max lon]: not applicable.

Missing cells: {"pedestrian_total_observed": 6220}.

### sensor_outage_intervals

Coverage: not a dated observation table; unique sensors: 74; geographic extent [min lat, max lat, min lon, max lon]: not applicable.

Missing cells: none.

### sensor_year_coverage

Coverage: not a dated observation table; unique sensors: 113; geographic extent [min lat, max lat, min lon, max lon]: not applicable.

Missing cells: none.

### clue_businesses

Coverage: ['2021', '2025']; unique sensors: not applicable; geographic extent [min lat, max lat, min lon, max lon]: [-37.84971031643806, -37.77587807535433, 144.9003850558694, 144.99055136914058].

Missing cells: {"trading_name": 1}.

### hospitality_seating

Coverage: ['2021', '2025']; unique sensors: not applicable; geographic extent [min lat, max lat, min lon, max lon]: [-37.84971031643806, -37.777493776044736, 144.90502131933917, 144.9905511015132].

Missing cells: none.

### hospitality_business_links

Coverage: not a dated observation table; unique sensors: not applicable; geographic extent [min lat, max lat, min lon, max lon]: not applicable.

Missing cells: none.
