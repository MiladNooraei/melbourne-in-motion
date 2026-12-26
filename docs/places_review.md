# Chapter 02 — Places redesign review

> Subsequent Chapter 02 visual polish: [current presentation and validation](places_polish_review.md). The checks below document the earlier merged-view implementation.

Chapter 02 now has one standalone **V03 / Where Melbourne Moves**, with synchronized **2D map**, **3D activity map** and **Animated rankings** views. The website has **14 standalone visualizations**. It remains unpublished for local visual review.

## Story and interaction

The compact opening uses **02 / WHERE DOES MELBOURNE MOVE?**, **A City in Motion**, and **Same city. Different streets. Different rhythms.** The fixed finding is calculated from the validated 2025 weekday profiles: **five different locations lead across 24 hours**, among 26 qualifying references. It does not change when the visitor filters the interactive figure.

The separate live headline identifies the leading monitored location for the selected day type/hour. The selected-location panel shows the full source name, a one-hour interval, mean movements/hour, ordinal rank among the 26, comparison with the same-time median location rate, and a supported previous-hour/ranking observation. Hover/focus is explicitly a preview; selection remains gold until changed. No unique-person, customer, demand, revenue or causal interpretation is introduced.

All views share weekday/weekend, location, hour, playback, slider and reset. Time presets are 8–9 AM (Morning commute), 12–1 PM (Midday), 5–6 PM (Evening rush), and 11 PM–midnight (Late night). They are defined exploration choices, not universal peaks. Switching views preserves those shared analytical selections. Playback steps through saved 2025 profiles and pauses when the component is offscreen or the page is hidden.

- **2D map:** actual reference-centred circles on recognizable, north-up Melbourne geography. Blue is ordinary; gold is selected. Circle area is proportional above a documented 3.5-pixel radius visibility floor. Zoom does not change quantitative marker size. Pan, zoom buttons, reset, keyboard navigation, a location selector and a nearby-location picker keep overlapping points discoverable. Labels are decluttered/displaced with leader lines; sensor coordinates are not.
- **3D activity map:** columns at the same exact reference centres, with saved mean movement rates as heights, real street/river/park context underneath and a fixed numerical axis. Bases are substantial 76-metre display glyphs, not buildings or sensing areas. Selection is gold with a white edge outline. Drag rotation, zoom buttons, reset, reverse angle and top view are supported. The camera is retained through hourly data changes; a control change during initial loading is applied when the scene is ready. Unsupported WebGL returns to the real 2D map.
- **Animated rankings:** top 10 by default, plus the selected location if it is outside that group; all 26 are available. Stable sensor-ID keys animate position and bar width during playback. Full names are available through labels, hover titles, accessible names and keyboard previews. Ties are ordered by ascending sensor ID. Rank change compares the preceding clock-hour profile within the same day type, and is unavailable at midnight. Reduced motion removes transitions while retaining discrete playback and controls.

Both size and bar references use a fixed **0–4,000 movements/hour** display domain, derived by rounding the maximum of the 1,248 saved mean rates upward to the next 500. The 3D height range has the same fixed rate ticks and 5% headroom. No mean rate, source count or original coordinate was recalculated, rounded in storage, snapped, jittered or zero-filled.

The two supporting sections are **View data & download** and **How to read this chart**, collapsed initially. The table is shared across views; technical observation/coordinate fields are optional. JSON downloads retain saved numerical precision and source counts/coordinates. The three-column reading guide covers interpretation, data/coverage, and source/limitations, stacking vertically on mobile.

The chapter ends with: **“The city’s busiest places change with the hour. But how has that movement changed over the years?”**

## Geography and performance

Official State of Victoria / Department of Transport and Planning **Vicmap Transport, Hydro and Features of Interest**, under **CC BY 4.0**, provide the base. No OSM, paid map service, API key, tile service, live data or backend is involved. [Geography sources, licence records, exact extraction and reproduction](geography_sources.md).

The bounded extract contains real street networks, Yarra/water geometry, parks, named landmarks and railway stations. It is **468,568 bytes uncompressed**, diagnostic gzip **137,069 bytes**. It is hosted at `website/public/geography/melbourne-context.json` and requested when Places loads. Combined analytical and geographic data is **2,587,788 bytes**, below the 10 MB target. The original 2,119,220-byte analytical asset set is unchanged. No new frontend dependency was added; Shapely 2.1.2 is used only for reproducible map preparation.

3D uses a smaller reference-point focus extent plus buffer, with equal horizontal metre scale; 2D uses a wider local context strip and uniform map scale. Both preserve original sensor reference anchors. The 26 location references are **provisional coordinates captured 26 December 2026, not certified historical positions**. Context geography is contemporary, not a certified 2025 basemap. Adjoining streets provide orientation; the map extent is not a municipal boundary, sample census or sensor coverage area. Activity is never inferred between points.

The opening and complete chart fit together at **1440×900 and 1920×1080**. At **1280×720**, the compact opening intentionally sits above a complete standalone chart viewport: a short scroll preserves readable controls, selected-location text and geography. All three chart modes, legends, credits and collapsed sections fit that laptop chart viewport. Mobile uses normal vertical flow, including a single-column all-26 ranking list. The page has no mandatory snapping.

## Validation executed

| Check | Result |
|---|---|
| Places source/state/interaction/accessibility suite | **854 checks, 24 layout states passed**, no browser errors or external runtime requests |
| Required viewports | 1280×720, 1440×900, 1920×1080, 390×844 |
| Supplementary keyboard/camera checks | Full-name focus previews and Enter selection, controls during 3D loading, exact saved heights, actual mouse rotation, camera persistence/reset and rankings accessibility passed |
| All-site layout regression | **75 cases passed**, all 14 figures and both 3D scenes; no layout/browser errors |
| Full-site interaction regression | **40 checks passed** |
| Approved Begin/V01 | **146 checks / 18 layouts passed**, no accessibility violations or browser errors |
| Approved V02 weekly explorer | **40 states passed**, including its original WebGL fallback |
| Frontend unit/component tests | **26 passed**; all 48 day-type/hour profiles checked against saved means and original coordinates |
| Python cleaning/EDA/frontend unit tests | **13 passed** |
| Independent analytical data/evidence validation | **90 checks passed** |
| Geography validation | **106 checks passed**, including preserved response fingerprints, licence metadata, real feature anchors, polygon-hole/mesh integrity and all 26 references within the source bounds |
| TypeScript, lint, formatting, production build | Passed |
| Reproducibility | Two byte-identical production builds; offline geography preparation reproduces the exact asset SHA-256 |
| Scope guard | Approved Begin/Chapter 01 modules and styles byte-identical; later chapter modules differ only in visualization numbering/references |

Browser checks were executed in local Chrome, with software WebGL where required. They are not a claim of physical-device or assistive-technology certification. Expanded supporting information extends the document normally.

Reproduce from `website/` with the production preview running:

```sh
npm run test:places
node scripts/places-camera-smoke.mjs
npm run test:layout
npm run smoke
npm run test:begin-v01
npm run test:weekly
```

Build first, then run browser checks against that unchanged build; replacing hashed assets during an active test can invalidate its lazy module URLs. Reports/screenshots are local under `website/test-results/places/`. Machine-readable summary: [places_validation.json](places_validation.json). Raw geographical responses and large/generated test images are excluded from Git.

No acquisition blocker remains. Remaining limitations are the provisional/historical geography distinction, purposive sample, differing observed exposures, minimum visible circle size, source cartographic accuracy and the documented laptop opening/chart layout tradeoff. The website is unpublished; no deployment, commit or push was performed for this review refinement.
