# Melbourne in Motion — Phase 5 implementation review

> Current presentation: the Places refinement merges the former V03/V04 into V03; the site now has 14 standalone figures. See [places_review.md](places_review.md) for current numbering and validation.

> Historical review: this records the implementation at that refinement. The current weekly explorer merges original V02/V03 into V02; later figures are renumbered V03–V15. See [weekly_explorer_review.md](weekly_explorer_review.md) for the current 15-figure presentation and validation.

The complete static application is implemented in `website/` for local visual review. **No website has been published and no deployment workflow has been created.** The intended future URL remains `https://miladnooraei.github.io/melbourne-in-motion/`.

## Experience and chapters

The article follows the approved sequence: **00 Introduction; 01 The City Has a Pulse; 02 A City in Motion; 03 From Rise to Plateau; 04 One City, Many Rhythms; 05 Melbourne After Dark; 06 Movement and Commercial Context; 07 Days Outside the Usual Rhythm**, followed by methodology and official sources. Each chapter includes its analytical question, evidence, exploration, limitations and transition. There is no site-wide year selector that would silently change denominators.

The identity uses a charcoal canvas, editorial system serif headings, restrained electric-blue/violet/amber marks, rule lines and generous spacing. Blue and violet are slightly lighter than the Phase 5 suggested hex values so small accent text meets the independently checked contrast target on both surfaces. The actual tokens are in `website/contracts/design-tokens.json`. There are no external font, video, image, tile or analytics requests.

The landing clock uses the actual 2025 equal-location profile. Its full radial scale starts at zero, including the small overnight sectors; a centre mask does not obscure those values. Playback highlights discrete observed-hour aggregates only after an explicit action. The introduction reports the cleaned observation scale and distinct analysis/cohort coverage.

Native scrolling remains free. A compact sticky chapter navigation tracks the active section and reading progress, with direct anchor entry and a skip link. The active navigation item scrolls into its own horizontal viewport on mobile. No scroll lock, forced camera orbit, automatic playback or decorative people simulation is used. Motion preferences disable smooth scrolling and CSS transitions. Tables and 2D views remain available regardless of WebGL.

## Implemented visualization and interaction matrix

| View | Implementation and working controls |
| --- | --- |
| V01 radial clock | Network or eligible location; weekday/weekend; normalized shape or correctly labelled rate; manual hour and play/pause; linear alternative; table. The landing reuses this view. |
| V02 weekly heatmap | Exact 168-cell network/location profiles; weekday/hour selects and tap inspection; share of weekly profile labelled separately from V01's daily share. |
| V03 stepped temporal 3D | Opt-in lazy Plotly mesh of 168 separate cuboids; drag rotation, reverse/top/reset cameras; same selected V02 profile; 2D heatmap and table. No smoothing. |
| V04 monitored-point geography | 26 provisional points, 2D default and optional 3D columns; hour/day/location selection linked to V05; discrete playback; reset; exposure and coordinate readouts. Fixed movement-height scale across hours. No basemap or interpolation. |
| V05 hourly ranking | Keyed location rows animate between rank positions; fixed quantitative bar scale; selected location linked to V04; manual hour/playback and reduced-motion instant updates. |
| V06 historical timeline | Six-year or modern-source mode; all nine approved six-year threshold pairs; real cohort membership; separately labelled min/max sensitivity lines; reset; partial 2026 annotated beside the endpoint. No index confidence band. |
| V07 matched-change intervals | Approved contrasts; full or single location; sort; conditional interval forest and exact q/sample table. Display filtering never changes the original testing family or cohort estimate. Scale is fixed within a contrast, including after location filtering. |
| V08 linked local comparison | Up to three locations; 2025 shape/rate and weekday/weekend controls; primary ten-location annual history mode. Unsupported historical selections are explained rather than estimated. Selection also controls V09. |
| V09 stepped ridgelines | Exact fixed bins for selected locations/day type; fractions or observed-day counts; common scale within selection; complete-day denominators in the table. No fitted density. |
| V10 anchored-night explorer | Three definitions, year, ten-location mean or individual location; seven evening-weekday rates; midnight bridge; observed sensor-night counts included. Alternative windows use rates, not unequal-duration totals. |
| V11 clock-day night shares | All definitions or a single definition across matched years; cohort-level shares only; explicit distinction from evening-anchored rates. |
| V12 commercial scatter | 2025 locked; three radii; five inventory predictors; raw/log1p axes; seat-area bubbles with distinct observed-zero ring; spatial block size and saved rho/interval display; insufficient-block CI state. No fitted profitability or revenue estimate. |
| V13 industry composition | Broad group stacks/counts by year/CLUE area; Vacant Space toggle; lazy individual-code detail locked to citywide. Fixed twelve leading occupied codes ranked in 2025 plus optional Vacant Space are plotted in detail mode; the complete source-code inventory remains in its table/download. |
| V14 seating stocks | Recorded indoor/outdoor annual stocks, 2021–2025, citywide or CLUE area; count/share switch; no summing stocks across years. |
| V15 anomaly calendar/inspector | Annual residual overview plus large-target month inspector; year, threshold 4/5, direction, date, sensor; full-year shard concurrence; observed/reference comparison and reference counts; explicit unsupported states; labelled truncated top-40 hourly evidence table. |
| V16 completeness calendar | Annual status overview and large-target month inspector; six year shards, ten-location selection, eligible/all-status rows, exact date/hour/status table. These assets have no activity values. |

All sixteen figures include semantic tables, pagination and JSON selection downloads with their analytical caption and null meaning. Pointer/tap readouts and native SVG titles complement keyboard-accessible selects and data-point focus. Dense SVG charts scroll inside bounded frames on mobile instead of shrinking labels to unreadable sizes. Calendar overviews are non-interactive summaries; their month inspectors use ≥44px day buttons and native month/date controls. This retains the full year while avoiding tiny touch targets.

## Application and data boundaries

- React **19.3.1**, TypeScript **5.9.3**, Vite **8.4.6**, D3 array **3.2.4**, scale **4.0.2**, shape **3.2.0**, Plotly gl3d partial **4.4.0**. Exact dependencies and integrity metadata are locked in `website/package-lock.json`; Node **24.14.0** was used. Vite handles JSX without adding a React wrapper or state/router framework.
- React owns the DOM. D3 supplies scales, paths, arcs and array summaries. Plotly is isolated behind one dynamic import and releases its scene on unmount. Only one WebGL scene can be active; leaving its viewport releases it. Failed context creation returns automatically to 2D.
- `src/data.ts` resolves the manifest and hashed paths under Vite's `/melbourne-in-motion/` base, checks version/table widths/types/nullability, caches requests and retries after manifest revalidation. Initial data is manifest + bootstrap; chapter data loads near its section, optional location/code/year shards only when required. Missing/error/retry/unsupported states are rendered explicitly.
- No raw/processed data, analysis refit, inferential computation, local database or live source request is required by the application. Browser calculations are descriptive lookup, ranking, histogram fractions, inventory grouping and thresholding the **complete** saved anomaly shard. All inferential intervals and q-values are looked up from approved assets.
- Frozen browser JSON, raw downloads, cleaned Parquet and analytical evidence files were preserved. The Python frontend validator's former Phase 4 “no application exists” assertion was updated for the explicitly authorized Phase 5 boundary; all evidence, provenance and accounting checks remain active. Design tokens changed; analytical values did not.
- `npm run build` emits self-hosted software notices and local static HTML/CSS/JS/data. There is a useful noscript outline and link to complete findings, but interactive visualizations require JavaScript. Offline service-worker support and `file://` opening are not promised.
- No deployment workflow, deploy command, Pages settings change, external hosting configuration or publishing action is included.

## Review and reproducibility

From `website/`, run `npm ci`, `npm run build`, `npm run preview`; visit `http://127.0.0.1:4173/melbourne-in-motion/`. Development uses `npm run dev` at port 5173. The application starts from committed compact assets; ignored data and the scientific Python environment are unnecessary for a fresh frontend checkout.

Run `npm run typecheck`, `npm run lint`, `npm run format:check`, `npm test`, `npm run report:bundle`. Browser checks require an installed Google Chrome and an already running production preview: `npm run smoke`, `npm run audit:accessibility`. They use the local repository base path, not a deployed site. Screenshots and detailed reports stay under ignored `website/test-results/`; compact review evidence is committed in `docs/website_validation.json` and `docs/website_bundle.json`.

Independent data checks remain reproducible from the project root:

```sh
.venv/bin/python scripts/validate_processed.py
.venv/bin/python scripts/validate_eda.py
.venv/bin/python scripts/validate_frontend.py
.venv/bin/python -m unittest discover -s tests -v
```

## Practical limits for review

The implementation contains every approved visualization; none is a placeholder. Optional 3D requires browser WebGL. Chrome desktop and emulated mobile viewports were exercised locally, including software WebGL, automatic fallback, direct anchors, error/retry and reduced motion. Safari, Firefox, real iOS/Android hardware, assistive technologies and low-end-device frame/memory performance remain untested. Automated axe results are not a claim of full WCAG conformance; SVG contrast/ARIA items marked incomplete still require manual assessment.

System typography deliberately avoids font downloads. Geography remains a labelled coordinate diagram with provisional current references, not certified historical sensor positions. Commercial relationships remain exploratory, clustering is not presented as a neighbourhood classification, anomaly causes are unverified, and all 2026 comparisons remain partial/matched-period. The visual review should consider editorial pacing, small-screen chart panning, calendar inspection and the two optional 3D scenes before any deployment is authorized.

## Final validation snapshot

- TypeScript, ESLint, formatting, **6 frontend tests**, **13 existing Python tests**, processed/EDA provenance checks and **90 frontend data/design-contract checks** passed. No raw, cleaned or analytical evidence file changed.
- Chrome **159.0.8154.113** passed **40** production smoke checks at **1440 × 1000** and **390 × 844**, including both real WebGL scenes, automatic no-WebGL fallback, partial/cohort controls, error/retry, direct anchors, offscreen playback stopping and absence of external runtime requests/console errors.
- **18** axe chapter/viewport scans reported **0 automated violations**. Incomplete SVG ARIA/contrast checks still require manual assessment; real-device and assistive-technology checks remain open. The initial calendar target-size finding was corrected with large-target month inspection.
- **0 known npm advisories** at the final dependency check. Software notices are emitted into the local build.
- Two consecutive production builds were **byte-identical across all 33 output files** in the locked environment. The content-tree fingerprint is recorded in `website_build_reproducibility.json`.
- Initial data **20,060 bytes**; all frontend data **2,119,220 bytes**, unchanged from Phase 4. Initial JS **90,369 bytes gzip estimate**, optional 3D **536,296**, CSS **4,531**, HTML **1,170** (level-9 local estimates). All approved budgets are met without an exception. See `website_bundle.json` for raw sizes and chunk fingerprints.
- Build output, npm modules, screenshots, detailed browser outputs and original large datasets stay out of Git. The Git repository contains source, lockfile, tests, documentation and the already validated compact JSON.
