# Melbourne in Motion

**Discovering the Hidden Rhythm of a City.** A standalone interactive data publication about City of Melbourne pedestrian activity, urban behaviour and commercial context. Pedestrian coverage is 2021–2026 (2026 partial); commercial inventories cover 2021–2025. Weather is deferred. Phase 5 is implemented locally for visual review; the website has **not been published**.

## Local website preview

Use Node 24 (tested with 24.14.0; `website/.nvmrc`) and npm. A fresh checkout already includes all compact frontend data; Python, raw files, Parquet, API access and a database are **not** required to run the website.

```sh
cd website
npm ci
npm run dev
```

Open **http://127.0.0.1:5173/melbourne-in-motion/**. For the production build:

```sh
npm run build
npm run preview
```

Open **http://127.0.0.1:4173/melbourne-in-motion/**. Both commands are local review servers only; visitors to the future static build will require no application server. Stop a preview with Ctrl+C. A `file://` double-click is not supported because the site fetches self-hosted JSON.

The implementation includes chapters 00–07, methodology/sources and all 16 approved views. Each figure has a numerical table and selection download. Optional 3D loads only on request; mobile starts in 2D. Large charts scroll within their frames; calendar month inspectors provide large day targets. Filters stay local to their analytical scope. Read the [implementation and review notes](docs/implementation_review.md) for the full interaction matrix, QA evidence and limitations.

## Website checks

From `website/`:

```sh
npm run typecheck
npm run lint
npm run format:check
npm test
npm run build
npm run report:bundle
```

With `npm run preview` running in a separate terminal, and Google Chrome installed:

```sh
npm run smoke
npm run audit:accessibility
```

The browser scripts explicitly use the installed Chrome channel. Reports and review screenshots are saved locally in `website/test-results/` (ignored). They test the production repository base path, desktop/mobile layouts, data filters, WebGL and fallbacks, missing/error states, keyboard access and automated axe checks. The [bundle report](docs/website_bundle.json) records application and data budgets separately. No deploy script, hosting configuration or deployment workflow is provided in Phase 5. Publishing to GitHub Pages requires a later reviewed action.

## Project layout

- `data/raw/` — untouched official source downloads (ignored by Git)
- `data/processed/` — cleaned Zstandard Parquet and review tables (ignored by Git)
- `notebooks/` — exploratory analysis only
- `scripts/audit_data.py` — reproducible, read-only raw-data audit
- `website/` — React/TypeScript/Vite static application, SVG charts, optional Plotly gl3d, frozen browser assets and tests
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

The main historical comparison uses ten conservative locations with matched dates and coverage controls, not an expanding-network total. Contemporary 2025 profiles use 26 locations. The commercial predictive model and cross-algorithm cluster replication are inconclusive and are documented as such.

## Phase 4 specifications and browser data

```sh
.venv/bin/python scripts/export_frontend.py
.venv/bin/python scripts/validate_frontend.py
.venv/bin/python -m unittest discover -s tests -v
```

Review the [storytelling specification](docs/website_specification.md), [16 visualization contracts](docs/visualization_specification.md), [frontend architecture](docs/frontend_architecture.md) and [generated frontend data dictionary](docs/frontend_data_dictionary.md).

`website/public/data/v1/manifest.json` resolves stable asset IDs to content-hashed JSON. The export keeps initial data under 1 MB and all optional data under 10 MB, measured on uncompressed bytes. Larger coverage/anomaly details are year-sharded. Contracts and implemented design tokens live under `website/contracts/`; `docs/frontend_validation.json` records independent data validation and palette-contrast results.

Phase 4 supplied the architecture now implemented in Phase 5: React + TypeScript + Vite, selected D3 modules and one lazy Plotly gl3d partial bundle. Both 3D views have 2D/table alternatives. No external tiles, fonts or live APIs are used. Raw, processed and analytical source files remain unchanged. Deployment is deferred for visual review.
