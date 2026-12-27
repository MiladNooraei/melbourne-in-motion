# Frontend architecture decision record — Phase 4

Phase 5 update: this architecture is now implemented locally. See [implementation_review.md](implementation_review.md) and [website_bundle.json](website_bundle.json) for the actual locked versions, browser checks and measured budgets. Node 24 is the implementation toolchain. Deployment remains deferred. The remaining text records the approved Phase 4 design and its original validation boundary.

Original Phase 4 status: **recommended, not implemented**. Official documentation/licence checks made 26 December 2026. Phase 4 shipped contracts and static data only.

## Decision

Use React + TypeScript + Vite, selected D3 modules for custom SVG geometry/scales, and a **single lazily loaded Plotly gl3d partial bundle** for the two optional 3D views. Use CSS transitions, native scrolling, IntersectionObserver and requestAnimationFrame only where explicit playback needs it. All data, libraries and optional fonts must be served from the published repository build. There is no backend, database server, live-data request, paid API, account requirement or continuously running application server.

### Evaluated tools and licences

| Tool | Role / decision | Verified licence / primary reference | Static Pages suitability |
|---|---|---|---|
| React | Adopt for chapter structure, accessible controls, local view state and loading boundaries | [MIT](https://github.com/react/react/blob/main/LICENSE) | Client-side runtime in static JS |
| TypeScript | Adopt for discriminated chart state and generated-data contracts; compile-time only | [Apache-2.0](https://github.com/microsoft/TypeScript/blob/main/LICENSE.txt) | No browser server dependency |
| Vite | Adopt for production static build and code splitting; do not scaffold during Phase 4 | [MIT](https://github.com/vitejs/vite/blob/main/LICENSE), [static deployment guide](https://vite.dev/guide/static-deploy) | Build output can be published to GitHub Pages |
| D3 modules | Adopt only required array/scale/shape/format/geo utilities; React owns DOM | [D3 ISC licence](https://github.com/d3/d3/blob/main/LICENSE) | Custom SVG/table views work without map services; audit actual selected package notices when locked |
| Plotly.js gl3d partial | Adopt on demand for mesh3d/scatter3d views; avoid full Plotly and an extra React wrapper | [MIT](https://github.com/plotly/plotly.js/blob/main/LICENSE), [partial bundles](https://github.com/plotly/plotly.js/blob/main/dist/README.md) | Browser-only 3D; npm partial bundle is documented as dependency-free, then bundled locally |
| deck.gl | Defer: two dozen points do not justify a second rendering engine | [MIT](https://github.com/visgl/deck.gl/blob/master/LICENSE) | Technically client-side, but unnecessary for this scope |
| MapLibre GL JS | Defer: no existing verified local street/boundary tile set; a library licence does not supply tile rights or free offline hosting | [BSD-3-Clause and included notices](https://github.com/maplibre/maplibre-gl-js/blob/main/LICENSE.txt) | Could use local data later, but external tile styles/fonts would violate the runtime-independence goal |
| Animation library | Do not add initially; CSS/native browser APIs cover the planned narrative steps | [reduced-motion platform guidance](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/At-rules/@media/prefers-reduced-motion) | No added library or subscription |

Retain the copyright/licence notices of actual installed distributions and transitive packages in the eventual build. These are recommendations checked against upstream sources, not a claimed audit of a package-lock that has not been created. Choose mutually compatible stable versions during implementation and commit a lockfile; do not load “latest” scripts from CDNs at runtime.

## Why these 3D choices are feasible

Plotly documents [`mesh3d`](https://plotly.com/javascript/3d-mesh/) and [`scatter3d`](https://plotly.com/javascript/3d-scatter-plots/). Its gl3d partial contains both. The upstream distribution README currently reports approximately **1.77 MB minified / 572 kB minified+gzip** for that partial; this is an upstream reference size, not a measured project bundle. Both 3D views reuse one dynamic import.

- Weekly stepped landscape: 168 aggregate bins, at most 1,344 vertices / 2,016 triangles. Use explicit cuboid faces, not a smoothed field or random geometry.
- Monitored-point extrusion: 26 fixed positions, at most 208 vertices / 312 triangles, or simple scatter3d stems. x/y are local projected coordinates; height is an hourly movement rate, not physical elevation or density.
- Both have complete 2D/table alternatives. Keep only one active WebGL scene; purge/release the scene on unmount, preserve the small selected state, and render the 2D alternative if context creation fails. Do not force simultaneous 3D contexts, auto orbit, continuous scroll rotation or mobile GPU use.

No Mapbox/MapLibre tile key, live OSM tile endpoint, basemap CDN, terrain API or paid geocoding is needed. The current geographic view is an honest labelled coordinate diagram of measured points. A future street map would require separately sourced, licensed and locally hosted geometry; it is not silently substituted in this phase.

## Proposed application boundaries

```text
website/
  contracts/                    existing Phase 4 schema, TypeScript types, design tokens
  public/data/v1/                existing validated, content-hashed chart assets
  src/                          future implementation only
    app/                        narrative shell, chapter navigation, motion preference
    chapters/                   editorial copy + one primary scene at a time
    charts/svg/                 D3 calculations, React SVG, shared axes/annotations
    charts/three/               isolated lazy Plotly adapter for the two 3D views
    data/                       manifest loader, typed table decoder, request cache
    accessibility/              table alternatives, focus/announcements, control labels
    styles/                     editorial layout and responsive tokens
```

Use a single-page document with anchors `#pulse`, `#city`, `#plateau`, `#rhythms`, `#night`, `#commercial`, `#extraordinary`, `#methods`, `#sources`. A routing library is unnecessary. Hash anchors preserve direct entry without a server-side rewrite or deep-path 404. Optional query filters must be validated against the active data contract; they do not create a site-wide year/cohort filter.

React controls application state and SVG markup; D3 supplies calculations rather than mutating React-owned elements. Use local reducer/state per estimand and a small shared selected-location reference only where compatible. No global dashboard store, browser DuckDB/Pandas, server-side API, online model fitting or analytics SDK is needed.

At implementation, render chapter copy into the built HTML where practical using a build-time React render, or provide an equivalent useful noscript outline. This does not require a persistent SSR server or another framework. Chart controls, table access and the article must remain usable when 3D is disabled. Exact hydration/build arrangement is a future implementation decision.

## Data loading and cache contract

1. Resolve `data/v1/manifest.json` using Vite's repository base URL. Fetch manifest with revalidation; do not hardcode `/data/` from the domain root.
2. Initially fetch **bootstrap only**. Its profile/names/cohort definitions support the introduction. The manifest plus bootstrap are measured under the decimal 1 MB data limit.
3. Load the next chapter's required assets near viewport entry; cache promises by manifest content hash. Optional location detail, industry detail, anomaly year and coverage year shards load only when needed. Do not interpret a chart's optional asset list as a preload-all instruction.
4. Load Plotly only after explicit 3D activation. Most readers and mobile users can complete the story without it. Stop/purge offscreen scenes.
5. Reject unknown schema versions. Decode positional rows using their `columns`, `types`, `units` and nullability; do not guess field indexes. Preserve null/withheld reasons and per-table scope metadata.
6. Do not recompute confidence intervals or fit models in the browser. Simple lookups, ranking, unit display, histogram fractions and thresholding complete anomaly score shards are sufficient.
7. Content-hashed asset filenames are cacheable; manifest changes select a coherent snapshot. On a stale-asset 404, revalidate the manifest and retry once, then show a readable retry state. Future deployments should consider retaining the previous published asset set through cache expiry; this preparatory exporter prunes only hash-verified files it generated in its own namespace.

`manifest.json` contains only relative asset paths. Resolve them relative to the manifest URL, not the current hash/query or a guessed filesystem root. Source/attribution URLs are optional hyperlinks; no browser automatically fetches upstream datasets.

GitHub Pages hosting supplies static HTTP, so the finished site has no application server. A `file://` double-click is not a promised operating mode because browser fetch rules differ; after a normal static-site load, everything needed is self-hosted. Offline service-worker support is not required and is deferred to avoid stale-data complexity.

## Performance budgets

| Budget | Target / hard limit | Current status |
|---|---|---|
| Initial data, uncompressed UTF-8 | <1,000,000 bytes, hard export check | Measured in manifest and frontend_validation.json |
| All frontend data, including optional shards | <10,000,000 bytes, hard export check | Measured, no exception required |
| Main JS before optional 3D | target ≤200 kB compressed | Not built/measured yet |
| Optional gl3d engine | target ≤750 kB compressed, loaded once | Upstream reference ~572 kB; actual locked build must be measured |
| Initial HTML + CSS | target ≤100 kB compressed | Not built/measured yet |
| Fonts / imagery | System fonts and no mandatory raster/video payload | No external requests or assets required by this plan |
| Simultaneous WebGL scenes | ≤1 | Future runtime acceptance check |
| Interaction/frame work | Target ≤16ms active animation frame, no continuous offscreen loop | Future low-end-device profiling required |

Compression sizes in the data manifest are reproducible gzip estimates only; budget success is based on **uncompressed** files and does not depend on GitHub applying a particular Content-Encoding. A 2 MB optional library is not charged to a data-only budget; report both data and application payloads when the site is built. No claim of measured LCP/FPS or bundle tree-shaking is made in Phase 4.

## GitHub Pages deployment requirements for the later build

- Project URL: `https://miladnooraei.github.io/melbourne-in-motion/`; set Vite `base` to `/melbourne-in-motion/`. Assets must work beneath that prefix and for direct hash/query entry. The [Vite deployment guide](https://vite.dev/guide/static-deploy) describes the static build/deploy pattern.
- Current [Vite requirements](https://vite.dev/guide/) list Node 20.19+ or 22.12+; use a compatible supported Node 22.12+ toolchain for the future locked build, checking actual package engines then. Node is a build tool, not a visitor/runtime server.
- Generate `website/dist` from the locked application and the already committed frontend JSON. CI does not need ignored raw/processed Parquet, Python scientific packages, source API access or a database. Full exports remain a local reproducible preparation step followed by validation/commit.
- Later, configure a standard GitHub Pages build/deploy workflow with least-required Pages deployment permissions. Do not create or trigger it in this phase. Use the public repository and standard runners; no larger/paid runners, paid artifact storage or third-party hosting is needed.
- GitHub documents [Pages availability for public repositories on GitHub Free](https://docs.github.com/en/pages/getting-started-with-github-pages/what-is-github-pages), and [standard hosted runners for public repositories remain free](https://docs.github.com/en/billing/concepts/product-billing/github-actions). Recheck service terms when deploying; no paid service is authorized.
- Test the production build at the repository base, not only Vite's development root. Check all manifest references, no cross-origin runtime data/font/tile requests, direct anchors, source links, keyboard navigation, 2D fallbacks, motion preference, touch controls, load failures and missing-data states.

## Reproducibility and validation boundary

```sh
.venv/bin/python scripts/validate_processed.py
.venv/bin/python scripts/validate_eda.py
.venv/bin/python scripts/export_frontend.py
.venv/bin/python scripts/validate_frontend.py
.venv/bin/python -m unittest discover -s tests -v
```

The exporter reads existing validated evidence and approved cleaned aggregates. It does not refit statistics, infer new event labels or edit raw/processed/EDA inputs. Validation checks source agreement, provenance, types/nulls, cohort/sample accounting, budgets, geographic restrictions, held-back intervals, palette contrasts and absence of an actual website build. The four requested specifications and the generated validation report are the handoff for implementation review.

### Validated Phase 4 snapshot

The final export has **19 content-hashed data assets plus the manifest**: initial prescribed data **20,060 bytes**, total **2,119,220 bytes**, both uncompressed. The largest year-detail file is **439,018 bytes**. All **90** data/design-contract checks and **13** automated tests pass. Two consecutive exports produced identical filenames, asset hashes and manifest hash in the pinned local environment. Raw, processed and analytical evidence inputs remain unchanged. These results validate the handoff data and specifications; they do not substitute for a future browser performance or accessibility audit.

## Merged weekly presentation

`Weekly.tsx` owns the V02 location, held cell, hover preview and shortcut state. The 2D `WeeklyHeatmap` and lazy Plotly stepped mesh consume the same data, color domain and callbacks. `WeeklyDetails` supplies exactly two collapsed sections. `weekly-data.ts` contains tested shortcut windows, color stops and baseline calculations. The weekly options on `Plot3D` are opt-in; the geographical explorer now has a separate optional `Places3D` renderer, leaving the approved V02 renderer unchanged. Only one WebGL scene is mounted through the existing shared Three provider.

There are 14 current standalone visualization IDs; see the frontend data dictionary for the original-to-current mapping. No asset regeneration, API or database is involved. Mobile uses a horizontally scrollable heatmap to preserve legible hourly labels; the whole page remains naturally vertically scrollable.

## Places — single geographical explorer

`CityOpening` lazily obtains the existing profile asset for the fixed chapter finding. `City` owns shared day type, hour, selected location, preview and playback across all three V03 views. `PlacesMap` renders clipped official vectors locally in SVG, with pan, zoom, keyboard selection and an overlap picker. `PlacesRankings` renders deterministic, fixed-scale animated bars. `Places3D` lazy-loads the already approved Plotly engine and uses the same point references and rates, with real contextual vector/mesh layers underneath. It keeps the camera when hourly values change and returns to 2D when WebGL fails. No map engine, tile endpoint, API key, server or new frontend dependency was added.

The compact opening and figure share a measured viewport budget on desktops at least 800 px high. On 720 px-high laptops the opening is above a complete standalone chart viewport; this preserves legible controls and geography. All three chart modes fit as standalone desktop frames. Mobile uses natural vertical flow, including a single-column all-26 ranking view. A static local geography asset of 468,568 bytes is optional to the initial story. Its source/preprocessing contract is documented separately.

### Chapter 03 presentation components

`HistoryOpening` loads the unchanged history asset near the chapter to derive the fixed matched-change opening. `History` owns the existing shared cohort and comparison state plus year selection, ordering and full-comparison selection highlighting. `history-data` selects saved evidence without refitting or recomputing statistical estimates. `HistoryCharts` draws responsive D3/SVG line and forest views; no chart engine, 3D effect or external dependency is added. `HistoryFrame` budgets controls, chart and collapsed sections within the desktop viewport. `HistoryDetails` consolidates the two supporting sections, three-column guide, membership and exact selection/complete-evidence downloads. All styling is scoped to `#plateau`; shared UI/chart implementations and other chapters remain unchanged. Advanced controls and expanded supporting sections may extend the page normally.

Chapter 03 final polish adds only `history-story`, a presentation helper that compares saved annual steps for the narrative headline and describes saved effect direction/zero-crossing in plain language. It does not change any statistical calculation, threshold or source row. The complete 10/14-location forest remains mounted during selection.

### Chapter 04 interaction and supplemental data

`RhythmsOpening` derives its fixed weekday peak contrast from the existing profile asset. `Rhythms` owns shared location/color/day state and independent V06 mode/units/time and V07 frequency/bin state. `RhythmControls` retains native select keyboard behavior while showing wrapping full selected names. `RhythmProfile` and `RhythmDistribution` render responsive D3/SVG profiles and aligned original-bin facets; no new runtime library or 3D renderer is added. A single controlled histogram preview keeps hover, held selection, insight and keyboard reset consistent. `RhythmsFrame` budgets desktop height; mobile retains natural flow.

`useRhythmSummary` loads the optional 9,027-byte exact-quantile supplement locally and checks its frozen-distribution reference. Failure preserves the original histograms, labels missing summaries and offers retry. The offline export script reuses approved processed inputs and validates every original bin before calculating unbinned descriptive quantiles. The frozen manifest is not changed. `RhythmsDetails` preserves complete downloads and the approved two-section/three-column disclosure design. Only Chapter 04 styles/components and directly related tests/documentation changed.

V07’s optional `histogramExtent` display zoom shares one domain across compared locations and retains occupied bins, exact summaries, the annual reference and held interval. Zoom is independent of V06 settings; shared reset restores the original full range. No evidence rows are filtered.

### Chapter 05 evening rates and clock-day shares

`NightOpening`, `NightFrame`, `NightCharts` and `NightDetails` provide a scoped editorial presentation of the unchanged `night` asset. `night-data` selects saved rows and calculates descriptive profile comparisons without refitting analytical estimates. V08 owns window/year/location/evening and transient preview state; V09 independently owns definition/year/preview because clock-day shares and evening-anchored rates are different estimands. Both have local reset, keyboard and touch controls, exact downloads, readable metadata and three-column guides. All CSS is scoped to `#night`; no dependency or runtime service is added. Existing chapters and browser assets remain byte-identical.

### Chapter 06 commercial refinement

`CommercialOpening`, `CommercialFrame`, `CommercialScatter`, `CommercialMix`, `CommercialCapacity` and `CommercialDetails` present existing frozen evidence, with selection/preview state in `Commercial`. `commercial-data` contains presentation-only stock aggregations, unit labels, source-code grouping and endpoint narratives; it never refits saved correlations, intervals or the held-out model. `commercial-chart` sizes SVGs with ResizeObserver. CSS is scoped to `#commercial`; no dependency, backend, API or data asset is added. Advanced V10 controls and expanded support sections may extend the document; default frames remain viewport-bounded on desktop. All other chapter/shared source files remain unchanged; main adds only the Chapter 06 opening branch. V11/V12 share area with an explicit citywide-only exception for detailed codes.

The final Chapter 06 pass adds `commercial-story`, a presentation-only interpreter of the saved correlation direction and saved conditional interval. It never changes/refits estimates or tests significance. V11 rows use compact content sizing and explicitly label their common largest-category count scale. Shared-area notes explain the existing detailed-code exception without changing state or calculations.

### Chapter 07 retrospective anomaly refinement

Main now lazy-loads `Anomalies` independently of `Calendars`; the latter and `Methods` remain byte-identical for Chapter 08. `AnomalyOpening`, `AnomalyFrame`, `AnomalyCalendar`, `AnomalyInspector` and `AnomalyDetails` provide the scoped presentation. `anomaly-data` resolves original date indices, groups full-shard scores, classifies existing thresholds and supplies date/color helpers. Decoding/grouping are memoized; hover changes only transient selection state. Network medians are never refitted. Only the selected year's existing score shard is loaded. CSS is scoped to `#extraordinary`; there is no new dependency, dataset, API or backend. Large month buttons supplement small annual targets; advanced/support expansions extend normal document flow.

### Chapter 08 conclusion, methods and closing

`Methods` lazy-loads the conclusion, methodology, coverage and sources. `Conclusion` reuses existing cached analytical assets; `methods-data` derives presentation findings and counts without refitting analysis. `CoverageCalendar` replaces the legacy shared Calendar only for V14; existing Chapter 07 components and data remain unchanged. `methods.css` is scoped to `#methods`, `closing.css` to `#closing`. `PublicationFooter` retains the publication identity and adds credits and navigation. Direct conclusion/methodology/V14/source anchors first load the Methods chapter and resolve after its evidence renders. No data assets, source calculations, dependency versions or runtime external requests are added.
