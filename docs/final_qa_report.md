# Melbourne in Motion — final pre-launch QA

**Verdict: READY WITH MINOR ISSUES.** No known first-party launch blocker remains. The approved editorial design, nine sections and 14 primary visualizations are preserved. One external attribution catalogue presents an anti-bot challenge in automated Chrome/HTTP checks; browser/device certification limitations are documented below.

Baseline: `20a7449dce933d69f67e554fc4dcf61d748a4086`. QA date: 28 December 2026 (Australia/Melbourne). No commit, push, Pages configuration, deployment or publication was performed. The portfolio website was neither edited nor deployed.

## 1. Confirmed issues and fixes

### Medium — Begin content clipped/overflowing at 320px: fixed

The `#intro h1` 76px minimum made the unbroken word “Melbourne” approximately **323px wide**, exceeding the **281.6px** content area after 6vw side padding. Intrinsic grid-track sizing propagated that minimum into the title, adjoining story and statistics. The pre-existing hero clip could mask the defect in `document.scrollWidth`, so the audit also inspected visible element bounds rather than relying only on page width.

The fix is scoped to **≤360px** in `begin-clock.css`: constrain the intro/hero tracks with `minmax(0,1fr)`, allow their content items to shrink, and use `clamp(58px,20vw,72px)` for the headline (64px at 320px). This fits the complete word without splitting it or changing the text. No global overflow hiding was added. All rules above 360px, including desktop/tablet typography, are unchanged.

Validated on initial entry, after all deferred chapters expand and after keyboard return-to-top. All seven widths have zero recorded out-of-viewport visible content and zero page overflow in the final scan.

### Low — bundle audit selected the wrong files: fixed

The old bundle reporter treated the small `Plot3D` adapter as the full optional 3D engine and selected the first CSS file, which could be the Methods chunk rather than initial CSS. `bundle-report.mjs` now measures the actual shared `mesh-*.js` Plotly-containing engine, reports the adapter separately and selects `index-*.css` for initial CSS. Runtime splitting and library versions were not changed.

No other confirmed visual or functional defect required a production change. No subjective redesign or speculative performance rewrite was applied.

## 2. Remaining issues and severity

| Severity | Item | Impact / disposition |
|---|---|---|
| Critical / High | None identified | All nine sections and 14 figures mount; no first-party failed assets or browser errors in final runs. |
| Medium | None identified | The known narrow-screen Begin defect is fixed. |
| Low | Official Vicmap catalogue anti-bot challenge | 16 of 17 rendered external URLs return HTTP 200. [Official Vicmap catalogue](https://www.land.vic.gov.au/maps-and-spatial/spatial-data/vicmap-catalogue) returns a Cloudflare “Just a moment” /403 challenge in automated local Chrome and HTTP clients. The catalogue content was independently retrieved through web verification, so the authoritative URL is retained rather than incorrectly treated as missing. Local geography, licence attribution and the GitHub geography documentation remain usable; the publication never depends on this URL at runtime. A human may need to complete the publisher’s challenge. |
| Informational | Lighthouse unavailable | No Lighthouse CLI/package is installed. No scores for performance/accessibility/best-practices/SEO are fabricated; measured Chrome/CDP results and axe audits are supplied instead. No dependency was installed merely to obtain scores. |
| Informational | Browser and hardware coverage | Actual Chrome plus touch/viewport emulation was tested. Physical iOS/Android, Safari/Firefox and a full VoiceOver/NVDA session were not run. Software WebGL exercises functionality/fallbacks but does not certify physical-device GPU performance. |

These nonblocking items do not require changing the approved analytical presentation. This is a pre-launch local assessment, not a claim of production availability or field Core Web Vitals.

## 3. Responsive and visual review

The production website was actually rendered at **320×740, 375×812, 390×844, 768×1024, 1024×768, 1440×900 and 1920×1080**. The new audit records **175 layout states**: all nine chapter openings, all 14 primary figures, the footer and return-to-top at each width. Actual screenshots and contact sheets of every chapter and figure were visually inspected, with full-size mobile/desktop checks for labels and the overflow fix.

Results across these states:

- Zero page horizontal overflow; zero visible content extending past viewport bounds outside deliberately bounded chart/table scroll containers.
- Zero truncated **default selected control labels** in the measured font-width checks. Very long optional names retain existing readable selected-location summaries/accessibility labels rather than being changed into IDs.
- Sticky navigation, section targets, active section/progress tracking and footer navigation remain functional. Chapter headings remain visible beneath navigation.
- Existing mobile horizontal exploration of the 168-bin weekly chart and wide evidence tables remains intentional, labeled and keyboard accessible; it is not page overflow or discarded data.
- Expanded technical guides/tables and narrow-screen charts extend normal document flow. No scroll snapping was introduced. Desktop viewport-fit alternatives are covered by the existing 75-case layout suite.
- Original palette, typography, statistical direction colors, legends, disclosure structure and editorial transitions remain intact.

The automated scan also checks for clipping that a containing `overflow:hidden` might conceal. Generated element screenshots can include fixed-navigation artifacts inside a tall stitched image; viewport captures and DOM bounds were used to distinguish capture artifacts from actual layout defects.

## 4. Functional coverage and accessibility

All maintained visualization suites were executed, not inferred from code. They exercise applicable filters, selectors/sliders, metric/day-type/cohort modes, hover previews versus held selection, linked state, shortcuts, resets, playback and reduced motion; exact source-backed table/download values; camera presets, rotation/selection geometry and WebGL-disabled 2D fallbacks.

| Figures | Evidence exercised |
|---|---|
| V01 | Weekday/weekend/common-scale comparison, radial/linear alternative, hour/location changes, playback, keys, full-precision data. |
| V02 | 168 discrete bins, shared 2D/3D selection, common scale, discovery windows, camera controls, selected columns and WebGL fallback. |
| V03 | Fixed-rate maps/rankings, geography, proportional scales, nearby/selected point interaction, playback, top10/all26, camera/selection persistence, fallback. |
| V04–V05 | Separate reporting periods, cohort/threshold modes, index versus matched-change estimands, source intervals, year/location selection, sorting and adjusted-result preservation. |
| V06–V07 | Linked locations/day types, rates versus shares, additional existing historical mode, exact median/IQR, original histogram bins, common scales and safe zoom/reset. |
| V08–V09 | Night windows, selected weekday/year/location, anchored versus clock-day definitions, median-location versus network aggregation, share/volume wording and partial 2026. |
| V10–V12 | All predictors/radii/axis modes, spatial uncertainty, bubble selection/scales, composition/category/year controls, linked CLUE areas, indoor/outdoor/total counts and shares. |
| V13 | Both inspector/calendar modes, 18,091 source rows, directions/thresholds, strict classification, score color saturation, date/location handoff, exact rates/references, null states and limited-hour evidence. |
| V14 | All 21,420 coverage rows, dates/status/nulls, independent eligibility flag, hover/hold/keyboard, month/year/location/filter/reset and exact downloads. |

Both existing 3D fallback flags report **true**. Only one 3D context is retained by the existing application interaction; switching away purges the plot and disconnects its observers/listeners. Optional rendering remains unnecessary to read the story.

Accessibility results:

- **Seven whole-page WCAG 2 A/AA, 2.1 AA and 2.2 AA axe scans** at all requested widths: zero violations.
- Existing **18 chapter/viewport accessibility scans**: zero violations; individual chart suites also run their focused axe checks and alternative states.
- Native keyboard control focus and overlay occlusion spot checks across V01–V14 at 320/390/1440px: zero obscured control centers in the sampled primary controls. Visible focus styles, control names and keyboard chart alternatives remain in place.
- Reduced-motion contexts, touch emulation, camera buttons, semantic evidence tables, readable empty states and full-precision local downloads are retained.
- One H1, descriptive H2/H3 structure, named navigation landmarks, `en-AU`, viewport metadata, title/description and a useful JavaScript-disabled summary are present. Metadata review is not a Lighthouse SEO score or a complete assistive-technology certification.

## 5. Measured production performance

Chrome **159.0.8154.113**, local production Vite preview. Three fresh contexts per loading condition; network cache disabled, but one Chrome process was used, so later samples may benefit from process/compiler/font warm-up. Measurements were taken after the functional browser batch finished. Values below are lab observations, not field metrics.

| Condition | Median FCP | Median LCP | Observed LCP range | Maximum CLS | Median transferred subresources* |
| Desktop: 1440×900, unthrottled loopback | 96ms | 96ms | 80–1032ms | 0.000007 | 206,779 bytes |
| Mobile: 390×844, 4× CPU, 150ms RTT, 1.6 Mbit/s down | 1136ms | 1136ms | 1128–1140ms | 0.000043 | 132,294 bytes |

*Resource Timing transfer totals exclude the HTML document and include observed local gzip transport/header overhead. Mobile upload was 0.75 Mbit/s. HTML itself is approximately 2.6 kB uncompressed. The first desktop context had the slowest LCP; median results should not be mistaken for a fully cold new physical device. Hosting/network effects on the eventual GitHub Pages site are not measured.

### Bundle and asset audit

Gzip values here are deterministic local **level-9 estimates**; observed preview transport uses its own compression settings.

| Asset | Raw bytes | Gzip estimate |
| Initial JavaScript | 327,776 | 104,948 |
| Initial CSS | 106,237 | 17,146 |
| Optional Plotly-containing engine | 1,693,964 | 535,084 |
| Optional weekly 3D adapter | 5,493 | 2,414 |

- Initial JS remains below the project’s 200kB gzip budget. The optional engine is below its 750kB gzip budget.
- Strict bootstrap/manifest data budget: **20,060 bytes uncompressed**. Full frontend evidence: **2,119,220 bytes**; local geographical context adds **468,568 bytes**, for **2,587,788 bytes** of evidence/context, under 10MB. No data was regenerated.
- Desktop near-chapter prefetch loads the nearby weekly/location profiles; mobile initial loads stop at bootstrap/manifest. These account for the measured transfer difference above.
- **No Plotly engine or 3D adapter is requested on initial load**. The actual engine loads only on explicit 3D activation. Chapter modules and optional year/geography assets retain lazy loading.
- In the instrumented full-story walk, playback and repeated 3D switching, **no URL was requested twice**. Existing promise/data caches avoid redundant transfers.
- No live upstream map tiles, fonts, APIs, analytics endpoints or CDN scripts were requested by the application.

### Interaction, animation and memory

A six-second animated-ranking sample recorded 350 frames: median RAF gap **16.7ms**, p95 **16.8ms**, and **0 gaps >50ms**. Twelve time-preset changes took a median **26.9ms**, maximum **36.7ms** from the scripted click to two animation frames. This is a lab responsiveness proxy, **not field INP**. The constrained load’s longest recorded task was 70ms; none was recorded in the desktop load samples.

Post-GC JavaScript heap snapshots: initial **2.45MB**, full 2D story **20.32MB**, active 3D **28.27MB**, and after four 3D/2D cycles **28.42MB**. Event listeners return from 1534 in 3D to 1508, the full-2D baseline. Retained engine/module cache is expected; these short snapshots do not prove absence of all long-session leaks and exclude GPU/native/process memory. The full story has roughly 37,200 DOM nodes, including evidence tables; lazy chapter loading keeps the initial state much smaller. No user-visible rendering problem justified restructuring those approved tables.

Lighthouse was unavailable. No performance, accessibility, best-practices or SEO score is claimed. The local lab results do not justify a speculative rendering/bundling redesign; the only runtime change is the narrow Begin sizing fix.

## 6. Analytical integrity

Independent checks validate written Parquet files, unchanged raw fingerprints, source-row/lineage accounting, eligible-hour/status invariants, cohort membership, matched samples, normalization, FDR bounds, allocation accounting, anomaly references, cluster caveats and geographic precision. All **240 baselined source/public/raw/processed/analytical-table hashes** were compared after QA; among those files only `website/src/begin-clock.css` differs. All frozen data is byte-identical. No pipeline regenerated data.

| Headline / definition | Verification |
|---|---|
| 4,196,823 integrated hourly records, 113 observed IDs | Existing cleaning audit and original output fingerprints; IDs observed across the period, not simultaneous active sensors. |
| Weekdays 17:00 / weekends 14:00 | Frozen 2025 equal-location complete-day profiles; 26 qualifying locations. Normalized timing is distinct from movement rates. |
| Five weekday hourly leaders | Existing deterministic maximum/rank function over the original hourly profiles. Only monitored qualifying points are ranked. |
| Recent matched change −0.6576488% | Ten-location 2026/2025 matched window, conditional interval [−3.185112%, +2.339027%]. Never attached to index levels. Source-boundary and partial-year cautions retained. |
| Night ratio 1.8342109× versus network ≈1.81× | Distinct saved median-location ratios versus ratio of equal-location network means, 2025, complete evening-anchored primary nights. Clock-day share is a separate estimand. |
| Seats 177,052 →180,726 | Original 2021/2025 annual CLUE stocks: total +2.08%, indoor +3.51%, outdoor −4.61%. Capacity is not utilization/revenue; stock records are not openings/closures. |
| Commercial occupied-density ρ ≈0.335 | 2025 250m catchments /500m blocks, n=26; conditional spatial interval spans zero. Failed held-out R² −0.482 retained. No causal/profit inference. |
| 23/26 below-reference locations on 25 October 2026 | Original full-day shard and strict score <−4; retrospective same-weekday reference. No event cause, forecast or significance claim. |
| Coverage status and eligibility | All 21,420 rows match source. Incomplete ordinary 23/24-hour days can pass 95%; excluded is an overlapping flag. Null coverage is unavailable, and 0% coverage is not zero footfall. |

Unstable cross-algorithm clustering, deferred weather, provisional reference coordinates, nonrandom monitoring and missingness limitations remain unchanged. Observations are movements, not unique people, customers, business demand or revenue. Missing observations remain missing; no interpolation, zero filling or silent conflict reconciliation was introduced in QA.

## 7. Test results

| Check | Result |
|---|---|
| TypeScript, ESLint, Prettier | Pass |
| Frontend Vitest | 66 tests /10 files pass |
| Python unit tests | 13 pass |
| Processed-data validation | SQL invariants, row counts, lineage, all output/raw hashes pass |
| EDA validation | Cohorts, normalization, matched samples, FDR, source precision/allocation checks pass |
| Frontend contracts | 90 checks pass |
| Geography validation | 106 checks pass, original 26 references retained |
| New full-site responsive/visual audit | 175 states, seven widths; zero overflow/asset/browser errors or truncated default selected labels |
| New whole-page accessibility audit | Seven widths, zero WCAG 2/2.1/2.2 A/AA violations |
| Maintained full-site accessibility | 18 chapter/viewport scans, zero violations |
| `test:begin-v01` | Pass: 146 checks /18 layouts |
| `test:weekly` | Pass: 40 render/interaction results; fallback passes |
| `test:places` | Pass: 1,053 checks /30 layouts; fallback passes |
| `test:history` | Pass: 934 checks /50 layouts |
| `test:rhythms` | Pass: 5,108 checks /54 layouts |
| `test:night` | Pass: 2,236 checks /35 layouts |
| `test:commercial` | Pass: 4,422 checks /35 layouts |
| `test:anomaly` | Pass: 12,070 checks /49 layouts; stable-build rerun |
| `test:methods` | Pass: 24,050 checks /18 layouts |
| `test:layout` | Pass: 75 full-site cases |
| `smoke` | Pass: 40 full-site checks |
| Reproducible production build | Two byte-identical builds, 38 files |

Build tree SHA-256: `fcbb899aaad145493cb78bfce7cd315cfa72a5ed36c49b7a0bce89219c3b7a78`. Node v24.14.0. Dependencies and lockfile unchanged.

**Test execution note:** the first anomaly suite had one `ERR_HTTP_RESPONSE_CODE_FAILURE` navigation while the static output was being rebuilt by the reproducibility check. After builds stopped, its complete standalone rerun passed all 12,070 checks with zero browser errors/external requests. The original failed run and successful rerun are both retained in ignored QA artifacts; no product change or relaxed assertion was used to conceal the interruption. Performance measurements ran only after the main browser batch completed.

## 8. GitHub Pages readiness

- Production base is **`/melbourne-in-motion/`**. Built JS, CSS, favicon, local JSON manifest and software notices return HTTP 200 with suitable MIME types beneath that prefix. Chapter/subsection/hash anchors and Blob downloads are tested under the same base.
- The application is static React/TypeScript/Vite with local frozen files. It requires no application backend, database server, paid API, API key, subscription or live data fetch. A local preview process is only a review tool, not production infrastructure.
- No first-party broken anchors/failed asset responses were found. All 17 rendered external links were checked; the publisher-controlled challenge is recorded in the low-severity issue above.
- GitHub repository/default branch remain `MiladNooraei/melbourne-in-motion` /`main`. Read-only metadata confirms Pages is disabled; no workflows exist in `.github/workflows`. Nothing was configured, enabled or triggered.
- Raw/processed files, environments, credentials, node_modules, caches and generated builds/test reports remain excluded by the existing ignore rules. Generated current QA JSON/screenshots are under `website/test-results/final-qa/`; historical Phase 5 JSON documents were preserved rather than overwritten with incidental runner output.

The build is technically suitable for a later user-approved GitHub Pages deployment. Actual production TLS/cache headers, hosting compression, crawler indexing and field performance can only be checked after an authorized deployment; no such action was taken here.

## 9. Files changed and reproducibility

Production presentation:

- `website/src/begin-clock.css` — root-cause sizing correction below 360px only.

QA tooling/documentation:

- `website/scripts/bundle-report.mjs` — measure actual initial CSS and optional 3D engine.
- `website/scripts/final-qa.mjs` — seven-width, all-section/all-figure screenshots, geometry, labels, asset/anchor and accessibility checks; failing findings return a nonzero status.
- `website/scripts/performance-qa.mjs` — reproducible local cold-context/throttled load, lazy-engine/cache, playback, control responsiveness, memory and metadata measurements.
- `docs/final_qa_report.md` — this report.

No analytical script, dataset, dependency, approved chapter narrative, chart type, palette or portfolio file was changed.

From `website/`, build and run the production preview, then execute `node scripts/final-qa.mjs`, the maintained `test:*` scripts, `npm run smoke`, `npm run audit:accessibility` and `node scripts/performance-qa.mjs`. Performance should run with other browser workloads stopped. `--wait-for-suite` is an optional local batch coordination mode. Run `npm run report:bundle` and `npm run check:reproducibility` to reproduce those audits (their normal historical output locations are documented by the existing scripts). Python commands are `scripts/validate_processed.py`, `scripts/validate_eda.py`, `scripts/validate_frontend.py`, `scripts/validate_geography.py` and `-m unittest discover -s tests` with the existing `.venv` interpreter.

Primary local evidence: `responsive.json`, `performance.json`, `python-results.json`, `existing-suite.json`, `final-suite-status.json`, `anomaly-retry-report.json`, `external-links.json`, `focus-review.json`, `deployment-readiness.json`, `integrity.json` and per-suite logs under `website/test-results/final-qa/`. Actual viewport/figure captures and seven chapter/figure contact-sheet pairs are in that directory. These generated artifacts are intentionally not Git deliverables.

## 10. Review

Production preview: <http://127.0.0.1:4173/melbourne-in-motion/>.

Review Begin at 320px, then freely scroll or use chapter links. Conclusion remains at `#conclusion`, coverage at `#V14`, sources at `#sources` and the ending at `#closing`.

**READY WITH MINOR ISSUES:** the known application defect is fixed, all final maintained suites pass, frozen analysis is preserved, and no known first-party blocker remains. The external catalogue challenge and validation-environment limits are nonblocking and transparent. Publication remains subject to the user’s separate approval.
