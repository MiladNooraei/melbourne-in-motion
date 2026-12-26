# Chapter 06 — Movement and Commercial Context: local visual review

This pass refines Chapter 06 only. All 14 primary visualizations remain; Chapters 00–05 and 07–08 retain their approved source/design. No analytical assets, statistical estimands or source classifications were changed. A source-only Git checkpoint is authorized after final validation; publication and deployment remain disabled.

## Story and presentation

The compact opening asks **“Does a busier street mean more business?”** and keeps the chapter title. The numerical finding is derived from saved city-stock endpoints: recorded seating **+2.08%**, occupied establishment records **−1.33%**, 2021–2025 across the entire published CLUE reporting area. It describes annual stocks, not enterprise births/deaths, customers, utilization, financial demand or commercial success.

### V10 / Do busier streets have more businesses?

- All original controls remain: 150/250/400m caps; occupied density, seat density, retail/food/vacant record shares; 500/1,000m spatial blocks; raw/ln(1+x) axes. Technical block/axis settings are under initially collapsed **Advanced analysis**. Expanded advanced controls extend the page rather than clip content.
- Full-name location selection, hover preview, click/tap hold, roving arrow-key/Home/End exploration and reset synchronize the selected insight. Missing measures show “not available” and omit the bubble, never a zero. Dataset is fixed to 2025 and 26 provisional reference locations.
- Bubble area scales with saved seat counts using the original 18px maximum radius per selected cap. The numerical size legend uses that same scale; zero-seat locations use a clearly disclosed hollow 4px visibility marker. No geographical jitter or interpolation is added.
- Predictor-specific units distinguish occupied records/km², seats/km² and shares of occupied/all records. Raw share ticks display percent; log1p transforms original proportions, not those percentages. Movement rates and all catchment values remain exact.
- Saved Spearman correlations, available-pair n, spatial blocks and conditional intervals remain intact. Primary 250m occupied-density ρ≈0.335 has an interval spanning zero. At 1km, five blocks are below the six-block rule, so intervals remain withheld. Guides explain ranking association and conditional spatial uncertainty accessibly, without causal or significance claims.
- The fixed spatially held-out four-feature Ridge model remains **R²=−0.4820251191338605**, n=25, five spatial groups: worse than the mean-prediction benchmark on this evaluation. It is an unsuccessful prediction result, not a profitable-site recommendation, and is not recalculated by the chart filters.

### V11 / The recorded commercial mix

- Readable Retail, Accommodation & food services, Other occupied industries and Vacant-space records replace raw group identifiers. Blue/violet/amber/gray colors are shared by the strip, bars, legend and selected insight. Vacant Space is never an occupied industry.
- Clicking a strip segment selects its group or a corresponding source code; bars and all-code selection are linked. Mouse previews, persistent selections and native keyboard buttons remain available. Counts and percentages state their denominator.
- Total, occupied and vacant-stock summaries always describe all original source records in the current scope, **before** the include/exclude display filter. Excluding vacancy changes displayed percentages, not those source totals. No property/retail vacancy rate is inferred.
- Detailed industry mode remains lazy-loaded and citywide-only. The original fixed twelve leading occupied codes (ranked in 2025) plus optional 0000 remain plotted. All exported codes are selectable and downloadable; an explicitly selected code outside the fixed set is appended. A code absent in another year stays held and displays unavailable, not zero or another substituted industry.
- Detailed bars use compact two-column desktop rows with full source names; mobile stacks them. The area control is disabled and visibly citywide in code mode. It does not overwrite V12's shared area; returning to broad groups rejoins that area. This prevents citywide code data being mislabeled as a selected small area.

### V12 / Hospitality capacity, year by year

- A zero-based numbered y-axis and subtle gridlines accompany the original grouped indoor/outdoor bars. Readable Recorded seats / Share of annual total options preserve both modes. Share denominators are each year's actual total, not a five-year sum.
- Hover previews, click/tap hold, native year slider and chart Left/Right/Home/End synchronize highlights and exact indoor/outdoor/total counts. Resets restore defaults. Area is linked bidirectionally with broad V11; years and other controls remain independent.
- Total, indoor and outdoor changes compare actual 2021 and 2025 endpoint stocks for the selected area, independently of inspected year or unit. Headlines respond to net rises, falls, mixed directions and unchanged totals. Zero starting values produce unavailable percentages, not infinity.
- Capacity describes source-recorded inventory, never occupied seats, spending or business performance.

## Supporting information and analytical safeguards

Each figure has two full-width supporting sections, **View data & download** and **How to read this chart**. Three-column guides stack on mobile and explain units, scope, source attribution, source grouping, allocation, sample sizes, missing values and limitations. JSON downloads preserve all source precision and original evidence; detailed mode includes every source code and V10 includes reference-location evidence.

The existing non-overlapping nearest-sensor allocation, lowest-ID tie rule, 10m capped-area integration, absent municipal clipping, building-centroid limitations and provisional sensor-reference limitations are explicit. No overlapping buffer counts, new spatial aggregation, statistical refits, source data edits, external services, paid dependency or additional analytical dataset is introduced.

## Validation and review

- 53 frontend unit tests, including exhaustive commercial source safeguards across three radii, 14 area scopes × five years, original industry-code totals, all 2021/2025 capacity changes, mixed/declining/unchanged narratives, null/zero handling and preserved model/withheld intervals.
- **4,422 focused browser checks / 35 layout states** cover actual saved bubble/stock/category values, marker scale, all five relationship measures, transformed units, withheld intervals, selection/preview/reset/keyboard, two-way area linking, citywide-only codes, missing-year code persistence, complete industry downloads, percentages and selected-year capacity values. Expanded guides pass WCAG 2 A/AA and 2.1 AA axe checks. Reports/screenshot artifacts remain ignored under `website/test-results/commercial/`.
- **75 full-site layout cases / 40 smoke checks** pass, preserving all 14 figures and the existing optional 3D modes.
- TypeScript, ESLint, Prettier and production build pass. No dependencies were added; the lazy commercial module is about 33.14 kB / 11.04 kB gzip.
- 90 independent frontend evidence/design-contract checks and 13 Python tests pass. All 23 existing public files and other chapter/shared sources are hash-verified unchanged; main adds only the Chapter 06 opening import/branch.
- Review viewports: 1280×720, 1440×900, 1920×1080, 820×1180 and 390×844. Default frames and representative alternate modes fit desktop viewports; tablet/mobile flow vertically without page horizontal overflow. Supporting/advanced expansions intentionally extend the page. Actual opening, scatter, broad/detailed mix and capacity screenshots were visually inspected at desktop, tablet and mobile sizes.

Reproduce from `website/`:

```sh
npm run typecheck
npm run lint
npm test
npm run format:check
npm run build
npm run preview -- --strictPort
# Separate terminal:
npm run test:commercial
npm run test:layout
npm run smoke
```

From the root: `.venv/bin/python scripts/validate_frontend.py` and `.venv/bin/python -m unittest discover -s tests`.

## Remaining limitations

Small purposive sensor sample, provisional geography, boundary/grid approximation, broad spatial uncertainty and poor held-out prediction limit inference. Detailed codes are citywide only; no area-level code values are inferred. Annual source stocks are not unique enterprise identities or openings/closures. Vacant-space records are not a property vacancy rate, and seating is capacity, not use. Automated Chrome/touch emulation and axe checks do not constitute physical-device or assistive-technology certification. No unresolved implementation blocker is known.

Local review: `http://127.0.0.1:4173/melbourne-in-motion/?review=commercial#commercial`.

## Final clarity refinements

V10 adds a plain-English interpretation of the selected saved Spearman estimate and its saved interval. Direction follows the point estimate; crossing zero is described as uncertain, missing intervals as withheld, and intervals entirely above/below zero as exploratory. No strength threshold, significance decision, causal claim, model fit or predictive capability is introduced. Unit checks cover all 30 saved associations, zero and unavailable values; browser checks cover all measures and block settings.

V11's category rows now use their content height rather than stretching across the viewport. Counts, percentages, colors, selections and source-defined denominators are unchanged. The displayed scale note explicitly names the largest displayed category count, to which every bar length is proportional. Exact source values are tested independently of the browser's CSS serialization precision.

Both area controls now visibly explain their link. V12 links to V11's broad groups; citywide detailed mode explicitly pauses that link while retaining V12's area. The existing citywide-only restriction and all linked-area behavior remain intact. The approved introduction, narrative transitions, chart types, statistical helpers, data assets and all other chapters are unchanged. Full-width disclosures, downloads and keyboard/touch behavior remain available.

Final review included actual desktop, tablet and mobile screenshots. Raw datasets, local Parquet files, environments, credentials, caches, node_modules and generated build/test outputs remain excluded; detailed generated reports stay local. The checkpoint commit and branch synchronization are reported in Git history and the completion message.
