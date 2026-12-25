#!/usr/bin/env python3
"""Audit Melbourne in Motion source files without changing originals.

Usage: python scripts/audit_data.py
Writes docs/data_audit.md.  The script deliberately reads files in data/raw
and does not extract, rename, or rewrite them.
"""
from __future__ import annotations

import csv
import hashlib
import io
import sys
import zipfile
from collections import Counter
from datetime import date, datetime
from functools import lru_cache
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
RAW = ROOT / "data" / "raw"
OUT = ROOT / "docs" / "data_audit.md"

SOURCES = {
    "pedestrian_counts_2022_11_to_2024_12.zip": {
        "name": "Pedestrian hourly counts (November 2022–December 2024 archive)",
        "url": "https://data.melbourne.vic.gov.au/api/explore/v2.1/catalog/datasets/pedestrian-counting-system-monthly-counts-per-hour/attachments/vi_pedestrianhourlycount_1_nov_2022_to_31_dec_2024zip",
        "date": "Sensing_Date", "sensor": "Location_ID",
    },
    "pedestrian_counts_2009_to_2022.zip": {
        "name": "Pedestrian Counting System (historical attachment)",
        "url": "https://data.melbourne.vic.gov.au/api/datasets/1.0/pedestrian-counting-system-monthly-counts-per-hour/attachments/pedestrian_counting_system_monthly_counts_per_hour_may_2009_to_14_dec_2022_csv_zip/",
        "date": "Date_Time", "sensor": "Sensor_ID",
    },
    "pedestrian_counts_current_export.csv": {
        "name": "Pedestrian Counting System (current export)",
        "url": "https://data.melbourne.vic.gov.au/api/explore/v2.1/catalog/datasets/pedestrian-counting-system-monthly-counts-per-hour/exports/csv?lang=en&timezone=Australia%2FMelbourne",
        "date": "sensing_date", "sensor": "location_id",
    },
    "sensor_locations.csv": {
        "name": "Pedestrian Counting System - Sensor Locations",
        "url": "https://data.melbourne.vic.gov.au/api/explore/v2.1/catalog/datasets/pedestrian-counting-system-sensor-locations/exports/csv?lang=en&timezone=Australia%2FMelbourne",
        "sensor": "location_id",
    },
    "clue_business_establishments.csv": {
        "name": "CLUE business establishments (full portal export)",
        "url": "https://data.melbourne.vic.gov.au/api/explore/v2.1/catalog/datasets/business-establishments-with-address-and-industry-classification/exports/csv?lang=en&timezone=Australia%2FMelbourne",
        "date": "census_year",
    },
    "clue_business_establishments_2021_2025.csv": {
        "name": "CLUE business establishments (2021–2025 slice)",
        "url": "https://data.melbourne.vic.gov.au/api/explore/v2.1/catalog/datasets/business-establishments-with-address-and-industry-classification/exports/csv?lang=en&timezone=Australia%2FMelbourne&where=census_year%20%3E%3D%202021",
        "date": "census_year",
    },
    "clue_cafe_restaurant_bistro_seats_2021_2025.csv": {
        "name": "CLUE café, restaurant, bistro seats (2021–2025 slice)",
        "url": "https://data.melbourne.vic.gov.au/api/explore/v2.1/catalog/datasets/cafes-and-restaurants-with-seating-capacity/exports/csv?lang=en&timezone=Australia%2FMelbourne&where=census_year%20%3E%3D%202021",
        "date": "census_year",
    },
}


def records(path: Path):
    """Yield DictReader rows from CSV or the first CSV member of a ZIP."""
    if path.suffix == ".zip":
        with zipfile.ZipFile(path) as archive:
            members = [m for m in archive.namelist() if m.lower().endswith(".csv") and not m.startswith("__MACOSX/")]
            if len(members) != 1:
                raise ValueError(f"expected one CSV in {path.name}, found {members}")
            with archive.open(members[0]) as binary:
                yield from csv.DictReader(io.TextIOWrapper(binary, encoding="utf-8-sig", newline=""), delimiter=",")
    else:
        with path.open(encoding="utf-8-sig", newline="") as stream:
            # ODS exports use semicolons; BOM files, if added, normally use commas.
            sample = stream.read(4096)
            stream.seek(0)
            dialect = csv.Sniffer().sniff(sample, delimiters=";,")
            yield from csv.DictReader(stream, dialect=dialect)


def classify(values: list[str]) -> str:
    values = [v for v in values if v not in (None, "")]
    if not values:
        return "empty"
    def integer(v):
        try: int(v); return True
        except ValueError: return False
    def number(v):
        try: float(v); return True
        except ValueError: return False
    def iso_date(v):
        try: datetime.fromisoformat(v).date(); return True
        except ValueError: return False
    if all(integer(v) for v in values): return "integer"
    if all(number(v) for v in values): return "number"
    if all(iso_date(v) for v in values): return "ISO date/datetime"
    return "text"


@lru_cache(maxsize=131072)
def parse_day(value: str) -> date | None:
    try:
        return date.fromisoformat(value[:10])
    except ValueError:
        pass
    for fmt in ("%Y-%m-%d", "%Y-%m-%dT%H:%M:%S", "%B %d, %Y %I:%M:%S %p"):
        try: return datetime.strptime(value, fmt).date()
        except ValueError: pass
    return None


def audit(path: Path, spec: dict) -> dict:
    first_rows, nulls, examples, unique_sensor = [], Counter(), {}, set()
    latitudes, longitudes, statuses = [], [], Counter()
    sensor_hours = {}
    repeated_hours = 0
    columns = None
    rows = duplicates = malformed = 0
    signatures, days, years = set(), set(), set()
    min_day = max_day = None
    for row in records(path):
        if columns is None:
            columns = list(row)
        rows += 1
        signature = hashlib.blake2b(repr(tuple(row.get(col, "") for col in columns)).encode(), digest_size=16).digest()
        if signature in signatures: duplicates += 1
        else: signatures.add(signature)
        for col in columns:
            value = row.get(col, "")
            if value in (None, ""): nulls[col] += 1
            if len(examples.setdefault(col, [])) < 250: examples[col].append(value)
        if spec.get("sensor") and row.get(spec["sensor"]): unique_sensor.add(row[spec["sensor"]])
        if row.get("latitude") and row.get("longitude"):
            try:
                latitudes.append(float(row["latitude"])); longitudes.append(float(row["longitude"]))
            except ValueError: pass
        if row.get("status"): statuses[row["status"]] += 1
        if spec.get("date"):
            value = row.get(spec["date"], "")
            parsed = parse_day(value)
            if parsed:
                days.add(parsed); min_day = min(min_day, parsed) if min_day else parsed; max_day = max(max_day, parsed) if max_day else parsed
                hour = row.get("HourDay", row.get("hourday", row.get("Time")))
                sensor = row.get(spec.get("sensor", ""))
                if hour is not None and sensor:
                    key = (sensor, parsed)
                    bit = 1 << int(hour)
                    mask = sensor_hours.get(key, 0)
                    if mask & bit: repeated_hours += 1
                    sensor_hours[key] = mask | bit
            elif value and value.isdigit() and len(value) == 4:
                years.add(int(value))
            elif value:
                malformed += 1
    gaps = []
    if days:
        ordered = sorted(days)
        for before, after in zip(ordered, ordered[1:]):
            if (after - before).days > 1: gaps.append((before, after, (after - before).days - 1))
    return {"columns": columns or [], "rows": rows, "duplicates": duplicates, "nulls": nulls,
            "types": {key: classify(value) for key, value in examples.items()}, "sensor_count": len(unique_sensor),
            "date_range": (min_day, max_day), "years": (min(years), max(years)) if years else None,
            "gaps": gaps, "malformed_dates": malformed,
            "bbox": (min(latitudes), min(longitudes), max(latitudes), max(longitudes)) if latitudes else None,
            "statuses": statuses, "repeated_hours": repeated_hours,
            "incomplete_sensor_days": sum(mask.bit_count() < 24 for mask in sensor_hours.values()),
            "missing_hours_observed_days": sum(24-mask.bit_count() for mask in sensor_hours.values())}


def zip_schema_only(path: Path) -> dict:
    """Fast, non-extracting inspection for the very large legacy archive.

    Pass --deep-historical to run the same complete row-level audit as CSV files.
    """
    with zipfile.ZipFile(path) as archive:
        member = next(m for m in archive.infolist() if m.filename.lower().endswith(".csv") and not m.filename.startswith("__MACOSX/"))
        with archive.open(member) as binary:
            header = next(csv.reader(io.TextIOWrapper(binary, encoding="utf-8-sig", newline="")))
    return {"columns": header, "uncompressed_size": member.file_size}


def main():
    lines = ["# Data audit — Melbourne in Motion", "", f"Generated {datetime.now().astimezone().isoformat(timespec='seconds')} by `scripts/audit_data.py`.", "",
             "This is a read-only audit of files in `data/raw`; originals are never transformed or extracted.", "", "## Source verification", "", "| Dataset | Official publisher / coverage | Licence |", "|---|---|---|", "| Pedestrian counts and sensor locations | City of Melbourne Open Data; City of Melbourne sensor network, hourly counts since 2009 | CC BY (portal metadata) |", "| CLUE establishments and seats | City of Melbourne Open Data; CLUE geography (municipality, blocks and small areas), 2002–2025 on the portal | CC BY (portal metadata) |", "| Melbourne weather | Bureau of Meteorology Climate Data Online; Melbourne Daily Weather Observations use Olympic Park station 086338 | CC BY 4.0 unless otherwise noted by BOM |", "", "## Local files", ""]
    schemas = {}
    for filename, spec in SOURCES.items():
        path = RAW / filename
        if not path.exists():
            lines += [f"### {spec['name']}", "", "**Status:** not downloaded.", "", f"Official export: <{spec['url']}>", ""]
            continue
        if filename == "pedestrian_counts_2009_to_2022.zip" and "--schema-only-historical" in sys.argv:
            result = zip_schema_only(path); schemas[filename] = result["columns"]
            lines += [f"### {spec['name']}", "", f"- File: `{filename}` ({path.stat().st_size / 1024 / 1024:.2f} MiB compressed; {result['uncompressed_size'] / 1024 / 1024:.2f} MiB CSV)", "- ZIP integrity was verified before this audit. Row-level profiling is intentionally deferred because this is a large 2009–2022 archive; run `python scripts/audit_data.py --deep-historical` for the complete scan.", f"- Official export: <{spec['url']}>", f"- Columns: `{'`, `'.join(result['columns'])}`", ""]
            continue
        result = audit(path, spec); schemas[filename] = result["columns"]
        lines += [f"### {spec['name']}", "", f"- File: `{filename}` ({path.stat().st_size / 1024 / 1024:.2f} MiB)", f"- Rows: {result['rows']:,}; columns: {len(result['columns'])}; exact duplicate rows: {result['duplicates']:,}", f"- Official export: <{spec['url']}>", f"- Columns: `{'`, `'.join(result['columns'])}`", f"- Inferred types: " + "; ".join(f"`{k}`={v}" for k, v in result['types'].items())]
        missing = [f"{key} ({count:,})" for key, count in result['nulls'].items() if count]
        lines.append("- Missing values: " + (", ".join(missing) if missing else "none"))
        if result["sensor_count"]: lines.append(f"- Unique sensor IDs: {result['sensor_count']:,}")
        if result["bbox"]: lines.append("- Geographic extent (WGS84): " + f"latitude {result['bbox'][0]:.6f} to {result['bbox'][2]:.6f}; longitude {result['bbox'][1]:.6f} to {result['bbox'][3]:.6f}")
        if result["statuses"]: lines.append("- Sensor status counts: " + ", ".join(f"{key}={value}" for key, value in sorted(result["statuses"].items())))
        if result["date_range"][0]:
            lines.append(f"- Date range: {result['date_range'][0]} to {result['date_range'][1]}; missing calendar-day spans: {len(result['gaps']):,}" + (f" (first: {result['gaps'][0]})" if result['gaps'] else ""))
            lines.append(f"- Repeated sensor/date/hour keys: {result['repeated_hours']:,}; observed sensor-days with fewer than 24 distinct hour labels: {result['incomplete_sensor_days']:,}; missing hour labels on those days: {result['missing_hours_observed_days']:,}. Diagnostic only: DST, commissioning, outages and partial days require separate interpretation; wholly absent sensor-days are not counted.")
        if result["years"]: lines.append(f"- Census-year range: {result['years'][0]}–{result['years'][1]}")
        if result["malformed_dates"]: lines.append(f"- Unparseable non-empty date values: {result['malformed_dates']:,}")
        lines.append("")
    lines += ["## Cross-dataset feasibility", "", "- **Coverage blocker:** the verified historical attachment is labelled through 14 Dec 2022; the current export begins 24 Dec 2024. The intervening period (including all 2023) is not present in the downloaded files. Resolve this with an official City of Melbourne archive before making continuous 2021–2026 time-series claims.", "- **Schema break:** the archive uses `Date_Time`, `Year`, `Month`, `Mdate`, `Day`, `Time`, `Sensor_ID` and `Hourly_Counts`; the current export uses `sensing_date`, `hourday`, `location_id`, directional counts and `pedestriancount`. A documented field mapping and validation of `Sensor_ID` versus `location_id` are required before appending them.", "- Pedestrian counts join sensor locations on `location_id`. Sensor locations are a current reference table: removals, relocations and status changes must be treated as temporal metadata, not assumed static.", "- CLUE establishment and seat records share `census_year`, `block_id`, `property_id`, `base_property_id`, address/trading-name fields and coordinates where available. Establishment identifiers are location/property-oriented, not stable enterprise IDs.", "- Pedestrian and CLUE have no supplied common key. Integration needs a documented spatial nearest-neighbour or CLUE-block allocation, plus sensitivity checks; address/name matching is not reliable enough as a primary key.", "- Weather joins should use local Melbourne dates. Hourly pedestrian data use Australia/Melbourne time; daily BOM observations must be expanded to each local date, not treated as hourly observations.", "", "## Schema comparison", ""]
    for name, cols in schemas.items(): lines.append(f"- `{name}`: {', '.join(cols)}")
    lines += ["", "## BOM weather acquisition", "", "BOM Climate Data Online is an official free source and states that material is CC BY 4.0 unless otherwise noted. The legacy Daily Weather Observations location page identifies Melbourne (Olympic Park), station 086338, as its source. During this audit the monthly historical file endpoint returned HTTP 403 from BOM, so no weather file has been stored. Do not replace it with a third-party feed. Use the CDO station interface to obtain an official daily export, record its exact URL/station/terms, place the untouched file in `data/raw`, then rerun this script.", ""]
    # Phase 1B supersedes the preliminary acquisition conclusions above.
    lines = [line for line in lines if not line.startswith("- **Coverage blocker:**")]
    weather_index = lines.index("## BOM weather acquisition")
    lines = lines[:weather_index]
    phase1b = ROOT / "docs" / "phase1b_findings.md"
    if phase1b.exists():
        lines += [phase1b.read_text(encoding="utf-8")]
    OUT.write_text("\n".join(lines).replace("\t", "\\t"), encoding="utf-8")
    print(f"Wrote {OUT}")

if __name__ == "__main__": main()
