# Melbourne in Motion

*Discovering the Hidden Rhythm of a City*

## The Story

Morning commuters, weekend crowds and late-night activity tell different stories about a city. When does Melbourne come alive—and how has its rhythm changed?

Urban rhythms put public-space planning, transport services and commercial decisions in context. The project covers the **City of Melbourne municipality**, not Greater Melbourne.

The challenge: separate urban change from sensor expansion, gaps and reporting shifts.

## What the Data Revealed

- **A rise, then a flatter pattern.** The 2026 index was **257** (2021 = 100) across ten fixed locations; matched 2026–2025 change was **−0.66%**, with uncertainty spanning decline and growth. Reporting changes limit comparability.
- **Different days, different clocks.** The 2025 profile across 26 locations peaked at **5 PM on weekdays** and **2 PM on weekends**. These shares describe timing, not volume.
- **Location leadership changes hourly.** **Five monitored locations** take turns leading the 2025 weekday rankings; unmonitored streets remain unknown.
- **Evening rhythms extend past midnight.** Friday/Saturday nights recorded **1.83×** the Monday–Thursday movement rate at the median location in 2025: ten locations, 8 PM–6 AM.
- **Commercial relationships remain uncertain.** Business density and movement showed a modest 2025 association (**ρ = 0.34**, 26 locations), but uncertainty crossed zero and held-out prediction failed (**R² = −0.482**). This establishes neither cause nor profitability.
- **Unusual days raise questions.** On **25 October 2026**, **23 of 26** scored locations were flagged for unusually low movement against their local weekday reference. Causes remain unverified.

## From Raw Data to an Interactive Story

**4,196,823 hourly observations · 113 observed sensor IDs · 1 January 2021–23 December 2026.** Commercial snapshots (**2021–2025**): **98,566 business records**, **15,752 hospitality records**. Sensors were not necessarily active simultaneously; 2026 is partial. Movements are not unique people or customers.

1. Acquire government data; preserve original snapshots.
2. Reconcile three pedestrian archives and validate observation quality.
3. Discover patterns through comparable locations, matched periods and uncertainty checks.
4. Engineer features and prepare validated browser datasets.
5. Translate discoveries into **14 interactive visualizations**, including 3D exploration with 2D alternatives.
6. Build, test and optimize the editorial publication.

## Explore the Publication

Nine sections connect daily rhythms, geography, historical change, location profiles, nighttime activity, commercial context and unusual days, ending with conclusions and methodology.

**Live website: [Explore Melbourne in Motion](https://miladnooraei.github.io/melbourne-in-motion/).**

![Weekday and weekend activity clock](docs/images/activity-clock.webp)
*2025 · 26 qualifying locations.*

![Hourly movement at monitored Melbourne locations](docs/images/monitored-locations.webp)
*Provisional references; Vicmap context.*

![Southern Cross Station’s weekly profile in 3D](docs/images/weekly-landscape.webp)
*2025 · 168 discrete hourly bins.*

## Technology

- **Analysis:** Python, Pandas, DuckDB/SQL, PyArrow, SciPy, scikit-learn, Matplotlib.
- **Frontend:** React, TypeScript, Vite, D3 modules, lazy-loaded Plotly gl3d.
- **Testing:** unittest, Vitest, Playwright/Chrome, axe, ESLint and data-contract checks; see [final QA](docs/final_qa_report.md).

## Data & Reproducibility

Official sources: City of Melbourne [pedestrian counts](https://data.melbourne.vic.gov.au/explore/dataset/pedestrian-counting-system-monthly-counts-per-hour/), [sensor locations](https://data.melbourne.vic.gov.au/explore/dataset/pedestrian-counting-system-sensor-locations/), [CLUE establishments](https://data.melbourne.vic.gov.au/explore/dataset/business-establishments-with-address-and-industry-classification/) and [hospitality seating](https://data.melbourne.vic.gov.au/explore/dataset/cafes-and-restaurants-with-seating-capacity/), plus Victorian Government Vicmap. Snapshot: **26 December 2026**. City datasets: **CC BY**; Vicmap: **CC BY 4.0**. See [sources](docs/data_sources.md) and [geography attribution](docs/geography_sources.md).

The monitored sample is not citywide. Missing observations remain missing; clustering was algorithm-sensitive and weather was deferred. See [methods](docs/eda_methods.md), [data dictionary](docs/data_dictionary.md), [cleaning](docs/data_cleaning.md#scope-and-reproducibility), [analytical reproduction](docs/eda_report.md#reproducibility-and-local-artifacts) and [frontend reproduction](docs/frontend_architecture.md#reproducibility-and-validation-boundary).

Run locally with Node 24 and npm:

```sh
cd website
npm ci
npm run dev
```

Open <http://127.0.0.1:5173/melbourne-in-motion/>. Browser assets are included; no Python, backend, paid services or live upstream data are needed.
