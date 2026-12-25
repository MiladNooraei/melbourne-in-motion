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
