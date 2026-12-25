# Melbourne in Motion

Data discovery and engineering for a standalone, GitHub Pages-hosted story about City of Melbourne pedestrian activity, urban behaviour and commercial activity. Pedestrian coverage is 2021–2026 (2026 partial); combined commercial comparisons use 2021–2025. Weather is deferred.

## Project layout

- `data/raw/` — untouched official source downloads (ignored by Git)
- `data/processed/` — cleaned Zstandard Parquet and review tables (ignored by Git)
- `notebooks/` — exploratory analysis only
- `scripts/audit_data.py` — reproducible, read-only raw-data audit
- `website/` — intentionally empty until a later phase
- `docs/data_audit.md` — audit findings
- `scripts/clean_data.py` and `scripts/sql/` — Pandas normalization and DuckDB engineering/validation
- `docs/data_cleaning.md`, `docs/data_dictionary.md`, `docs/cleaning_qa.json` — generated transformations, schemas and detailed QA

## Reproduce the audit

```bash
python3 scripts/audit_data.py
```

The script uses the Python standard library and never modifies files in `data/raw`. See [the audit](docs/data_audit.md) for source URLs, coverage, fields, quality findings and the BOM limitation.

Phase 1B found and acquired the official November 2022–December 2024 pedestrian attachment, closing the preliminary dataset/date coverage gap. See [data sources and download instructions](docs/data_sources.md) and [Phase 1B findings](docs/phase1b_findings.md). Weather acquisition remains blocked by BOM's automated-access restriction; alternatives are documented for review.

Run `python3 scripts/data_sources.py` to regenerate the source inventory and SHA-256 fingerprints. The discovery scripts use only the standard library.

## Run Phase 2

Python 3.13 was used for the pinned dependencies:

```sh
python3 -m venv .venv
.venv/bin/python -m pip install -r requirements.txt
.venv/bin/python scripts/clean_data.py
.venv/bin/python scripts/validate_processed.py
.venv/bin/python -m unittest discover -s tests -v
```

After dependency installation, the pipeline runs entirely locally. It regenerates its declared processed files and documentation, verifies raw fingerprints before/after, and preserves unresolved observations in lineage/issues tables. Read [the cleaning report](docs/data_cleaning.md) and [data dictionary](docs/data_dictionary.md) before using the outputs. In particular, missing activity is not zero, current sensor coordinates are not proven historical positions, and repeated/conflicting records need the documented reconciliation policy.

## Attribution and scope

City of Melbourne open datasets are licensed CC BY according to their portal records. BOM Climate Data Online material is CC BY 4.0 unless otherwise noted; verify the terms associated with the selected export before publication. No live APIs or paid services are proposed.

## Run Phase 3

```sh
.venv/bin/python -m pip install -r requirements.txt
.venv/bin/python scripts/validate_processed.py
.venv/bin/python scripts/eda.py
.venv/bin/python scripts/report_eda.py
.venv/bin/python scripts/validate_eda.py
.venv/bin/python -m unittest discover -s tests -v
```

Read [the EDA report](docs/eda_report.md), [methods](docs/eda_methods.md), [story candidates](docs/story_candidates.md) and [18 ranked visualizations](docs/visualization_candidates.md). Small evidence tables are committed under `analysis/tables/`. The ten review charts are saved locally under `analysis/charts/`; feature intermediates are under `data/analysis/`, both ignored by Git. `notebooks/03_eda_review.ipynb` is an optional, unexecuted evidence browser.

The main historical comparison uses ten conservative locations with matched dates and coverage controls, not an expanding-network total. Contemporary 2025 profiles use 26 locations. The commercial predictive model and cross-algorithm cluster replication are inconclusive and are documented as such. Website development remains a later phase.

## Phase 4 specifications and browser data

```sh
.venv/bin/python scripts/export_frontend.py
.venv/bin/python scripts/validate_frontend.py
.venv/bin/python -m unittest discover -s tests -v
```

Review the [storytelling specification](docs/website_specification.md), [16 visualization contracts](docs/visualization_specification.md), [frontend architecture](docs/frontend_architecture.md) and [generated frontend data dictionary](docs/frontend_data_dictionary.md).

`website/public/data/v1/manifest.json` resolves stable asset IDs to content-hashed JSON. The export keeps initial data under 1 MB and all optional data under 10 MB, measured on uncompressed bytes. Larger coverage/anomaly details are year-sharded. Contracts and specification-only design tokens live under `website/contracts/`; `docs/frontend_validation.json` records validation and palette-contrast results.

The recommendation is React + TypeScript + Vite, selected D3 modules and one lazy Plotly gl3d partial bundle. Both 3D views have 2D/table alternatives. No external tiles, fonts or live APIs are required. This phase contains data and specifications only: no actual website implementation, npm application, deployment workflow or published site has been created.
