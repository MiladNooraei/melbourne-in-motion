#!/usr/bin/env python3
"""Document local source fingerprints; optionally download an official source.

python3 scripts/data_sources.py
python3 scripts/data_sources.py --download pedestrian_counts_2022_11_to_2024_12.zip
Downloads never overwrite an existing original. No credentials or dependencies.
"""
import argparse
import hashlib
import shutil
import urllib.request
import zipfile
from datetime import datetime
from zoneinfo import ZoneInfo

from audit_data import ROOT, RAW, SOURCES

COVERAGE = {
    "pedestrian_counts_2009_to_2022.zip": "1 May 2009–31 Oct 2022 (fully observed; publisher filename misleadingly says 14 Dec 2022)",
    "pedestrian_counts_2022_11_to_2024_12.zip": "1 Nov 2022–31 Dec 2024 (observed)",
    "pedestrian_counts_current_export.csv": "24 Dec 2024–23 Dec 2026 (observed snapshot; future exports may differ)",
    "sensor_locations.csv": "Current reference snapshot; installation dates do not constitute location history",
    "clue_business_establishments.csv": "Census years 2002–2025 (observed)",
    "clue_business_establishments_2021_2025.csv": "Census years 2021–2025 (observed)",
    "clue_cafe_restaurant_bistro_seats_2021_2025.csv": "Census years 2021–2025 (observed)",
}


def download(filename):
    target = RAW / filename
    partial = RAW / (filename + ".part")
    if target.exists() or partial.exists():
        raise SystemExit(f"Refusing to overwrite {target} or {partial}; preserve or inspect the existing file first.")
    url = SOURCES[filename]["url"]
    with urllib.request.urlopen(url, timeout=60) as response, partial.open("xb") as output:
        shutil.copyfileobj(response, output)
    if filename.endswith(".zip"):
        with zipfile.ZipFile(partial) as archive:
            if archive.testzip() is not None:
                raise ValueError("ZIP integrity check failed; retained .part file")
    else:
        with partial.open("rb") as stream:
            if b"<html" in stream.read(512).lower():
                raise ValueError("HTML response instead of dataset; retained .part file")
    partial.rename(target)
    print(f"Downloaded original to {target}")


def document():
    now = datetime.now(ZoneInfo("Australia/Melbourne")).isoformat(timespec="seconds")
    lines = ["# Data sources — Melbourne in Motion", "", f"Generated {now} by `scripts/data_sources.py`.", "",
             "All currently stored originals were acquired on **26 December 2026 (Australia/Melbourne)**. Fingerprints identify these exact snapshots. The City of Melbourne publisher covers its municipal sensor network and CLUE reporting area, not Greater Melbourne. Raw files are excluded from Git.", "",
             "## Downloaded datasets", ""]
    for filename, spec in SOURCES.items():
        path = RAW / filename
        lines += [f"### {spec['name']}", "", "- Publisher: City of Melbourne.", "- Licence: CC BY according to the official portal. The verified pedestrian metadata links [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/legalcode); retain attribution and verify dataset-specific notices for each export.",
                  f"- Coverage: {COVERAGE[filename]}.", f"- Local original: `data/raw/{filename}`.", f"- Exact official download URL: <{spec['url']}>",
                  f"- Reproduce: `python3 scripts/data_sources.py --download {filename}` (requires the target and `.part` file to be absent; refuses to overwrite preserved originals)."]
        if path.exists():
            digest = hashlib.file_digest(path.open("rb"), "sha256").hexdigest()
            lines += [f"- Bytes: {path.stat().st_size:,}; SHA-256: `{digest}`."]
        lines += [""]
    lines += ["## Official discovery and metadata", "",
              "- [City of Melbourne pedestrian dataset](https://data.melbourne.vic.gov.au/explore/dataset/pedestrian-counting-system-monthly-counts-per-hour/).",
              "- [Dataset metadata and attachment list](https://data.melbourne.vic.gov.au/api/explore/v2.1/catalog/datasets/pedestrian-counting-system-monthly-counts-per-hour). Original JSON preserved locally as `data/raw/pedestrian_dataset_metadata_2026_12_26.json`.",
              "- [DataVic catalogue](https://discover.data.vic.gov.au/en_AU/dataset/pedestrian-counting-system-counts-per-hour): points to the City of Melbourne source; no separate replacement downloaded.",
              "- [CLUE information](https://data.melbourne.vic.gov.au/pages/clue/): annual establishment and capacity records, rather than sales or revenue measurements.", "",
              "## Reproducibility", "", "Run from the project root with Python 3.11 or newer:", "", "```sh", "python3 scripts/data_sources.py", "python3 scripts/audit_data.py", "```", "",
              "These default commands operate locally and need no network. Download commands make a one-time request to an official endpoint; the final website need not call an API. CSV and ZIP contents remain unchanged. API exports can change as publishers update their data, so new downloads need new acquisition dates and fingerprints. The current source documentation is tied to the 26 December 2026 snapshot.", "",
              "## Weather: official source, not acquired", "",
              "- Publisher: Australian Government, Bureau of Meteorology.",
              "- Station: Melbourne (Olympic Park), 086338 (approximately 37.83°S, 144.98°E); a point observation site, not municipality-wide coverage.",
              "- Official interface: <https://www.bom.gov.au/climate/data/>.",
              "- Station-specific Daily Weather Observations: <https://www.bom.gov.au/climate/dwo/IDCJDW3033.latest.shtml> (rolling last 14 months).",
              "- Licence: Climate Data Online states CC BY 4.0 unless otherwise noted; retain any export-specific notices and quality notes.",
              "- Target period: 2021–2026, daily maximum/minimum temperature and rainfall. Actual acquired coverage: none.",
              "- Attempt date: 26 December 2026. Automated CSV/CDO/ZIP requests returned 403. See `docs/data_audit.md` for exact unsuccessful URLs and the site's automated-access notice.",
              "- Reproduce manually: open CDO in a normal browser, choose the daily variable and station 086338, request all available years, and select the CSV/data-file download. Repeat for rainfall, maximum temperature and minimum temperature. Preserve the original ZIP/CSV and notes; record download URL, acquisition date and fingerprint before integration. No paid extraction is authorized or necessary for this proposed route.", "",
              "## Alternatives awaiting review", "", "Meteostat and Open-Meteo were assessed but not acquired. Their publisher, licence and model-substitution limitations are documented in `docs/phase1b_findings.md`. Neither is represented as official Olympic Park station observations in this project.", ""]
    (ROOT / "docs" / "data_sources.md").write_text("\n".join(lines), encoding="utf-8")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--download", choices=SOURCES)
    args = parser.parse_args()
    if args.download:
        download(args.download)
    else:
        document()
