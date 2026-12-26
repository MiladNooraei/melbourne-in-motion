# Chapter 07 — Days Outside the Usual Rhythm: local visual review

This pass changes Chapter 07 only. All 14 primary visualizations remain. No commit, push, publication or deployment is authorized. Other chapters and all original data assets remain unchanged.

## Opening and story

The compact opening asks **“When does Melbourne break its usual rhythm?”**, retains the chapter title, and derives **23 of 26** from the saved network calendar's **25 October 2026** below-reference result at **score < −4**. This fixed chapter-level context stays separate from the current interactive screen. Nearby same-weekday observations are explained as a local reference that may include later dates: retrospective screening, not event attribution, real-time detection or prediction. The existing closing transition into Chapter 08 is unchanged.

## V13 / When the city breaks its pattern.

- A larger full-width annual overview and naturally linked month inspector use the original network median residuals. Weekday/month labels and the shared quantitative blue/neutral/amber legend make the score scale explicit. The symmetric color domain is ceil(max absolute supported network median) = **6**, fixed across years; source medians range approximately −5.393 to +2.457. The verified D3 color function clamps at the endpoints: scores below −6 use endpoint blue, and above +6 endpoint amber. Numerical scores are never capped. Individual-location scores can exceed that range; inspector colors encode direction rather than a clipped magnitude. No spatial or temporal interpolation is introduced.
- Blue indicates below-reference, amber above-reference and neutral near-reference. A zero residual is **not zero activity**. Stripes identify unsupported network scores; dates after the exported period are not invented.
- Hover previews without changing the held date/month. Click/tap holds and synchronizes annual/month/date controls and the inspector. Left/Right move a day, Up/Down a week, Home/End first/last available calendar date. Month buttons provide larger selection targets; mobile uses 44px month rows and normal vertical flow.
- Frequently used year/date/direction controls remain visible. Screening threshold 4/5 is under initially collapsed **Advanced screening**, and the active strict comparison is always visible. Reset restores 2026, 25 October, below-reference, threshold 4, all-location scope and Calendar mode.
- Candidate counts are computed from the complete loaded-year score shard for both thresholds, never the top-day/top-hour extracts. Threshold/direction change candidate classification and leads only, never saved medians or calendar colors. The selected-date readout reports the exact median residual, flagged numerator, scored-date denominator and percentage. Unsupported counts stay unavailable, not zero.
- The month view offers actual flagged-location investigation leads. Click or Enter opens Date inspector with the held date and corresponding location filter selected, and moves focus to that location. Arrow keys and Home/End navigate leads. These are not verified events or explanations.

## Date inspector: inspected and corrected

The former plot used inconsistent connector/marker offsets and could position circles outside its 760px viewBox. The replacement uses one bounded 0-to-date-maximum linear rate scale for **both** observed and reference markers. All available locations remain inspectable, with an optional single-location scope. Filtering one location never changes the network median or denominator.

Rows retain full accessible location names, exact exported observed mean movements/hour, local reference rate, residual score, reference-day count and screening status. Native buttons support keyboard selection; hover previews and click/Enter holds the local readout. Full names and all values are available in accessible labels/tooltips, the selected sidebar and tables; compact desktop rows may ellipsize exceptionally long labels. Mobile rows wrap and print rate/reference values to two decimal places; the sidebar and accessible labels use the same precision, and original full precision remains in source attributes and downloads. Filled markers encode observed rate (blue below / amber above); open markers encode the local reference. Colored row rules identify active-screen candidates, not significance.

The inspector keeps all scored rows, including unflagged observations. Empty selections clearly state that no supported score exists; missing is never zero-filled. Observed values are **mean movements per hour on complete days**. Exact daily totals are not exported, so rounded means are not multiplied into purported exact totals.

## Preserved methodology and hourly evidence

The local model uses complete ordinary 24-hour days, same weekday and sensor within ±84 days, excluding the nearest ±7 days; at least eight references and a reference rate of at least 20 are required. The score uses log(1+rate), the local log median and max(1.4826 × MAD, 0.05). The exported reference is transformed back into rate units. A network median requires at least ten scores. 2026 is partial; the calendar extends to 23 December, while scored rows end 22 December.

The **40 preselected greatest absolute hourly residuals across 2025–2026** remain in the data section and a dedicated full-precision download. This is not a complete hourly series, a complete list for a chosen date or an event explanation. The complete original network asset also retains top-day evidence, reporting-review rows and all model/source metadata. Complete-evidence download includes that network asset and the full currently loaded year shard; switch years for the other original shard.

Two full-width supporting sections, **View data & download** and **How to read this chart**, replace scattered context. The three-column guide covers interpretation, reference/coverage and source/limitations; mobile stacks it. Structured periods, dates, weekday/hour fields, statuses and active versus original screen fields have readable labels. Source indices are omitted from the visible table but retained in exact downloads.

No data pipeline was rerun or source file modified. Chapters 00–06 and 08, including the original shared `Calendar` and `Methods` code, are byte-identical. Main adds only the Chapter 07 opening and dedicated lazy entry. CSS is scoped to `#extraordinary`, with no new library, service, API or data asset.

## Validation

- **61 frontend unit tests**, including all 18,091 source rows/date mappings, every original threshold-four network count, full-shard threshold-five results, strict boundaries, null handling, fixed 23/26 finding, fixed residual colors and local-date navigation.
- **12,070 focused production-browser checks / 49 layout states** at 1280×720, 1440×900, 1920×1080, 820×1180, 768×1024, 390×844 and 320×740. Includes all calendar values, both directions/thresholds, unsupported dates, annual/month/keyboard synchronization, preview versus hold, all-/one-location inspector, exact rate/reference/residual values, bounded marker positions, unchanged network denominators, reset, full-precision downloads and top-40 hourly scope. WCAG 2 A/AA and 2.1 AA axe checks pass in both modes with guides expanded. No browser errors or external runtime requests. Additional checks cover full partial-year label width, verified color saturation, semantic flagged-count colors, click/keyboard date-and-location handoff, focus transfer and direct inspector links.
- **75 all-site layout cases and 40 browser smoke checks** pass, including unchanged Chapter 08 and all 14 figures.
- **90 independent frontend evidence/design-contract checks and 13 Python tests** pass. All 23 existing public files are hash-verified unchanged. No analytical definitions or source calculations changed.
- TypeScript, ESLint, Prettier and production build pass. The lazy anomaly module is approximately **28.95 kB / 9.73 kB gzip**; dependencies are unchanged.
- Actual Calendar and Date inspector screenshots were visually inspected on desktop, tablet and mobile. Default frames and representative alternatives fit desktop viewports. Expanded guides/advanced controls extend normal document flow; tablet/mobile allow vertical scrolling. Chapter 07 stays within horizontal bounds at every tested size; whole-page checks pass at 390px and above, with the separate 320px Begin limitation documented below. Generated reports/screenshots remain ignored under `website/test-results/anomaly/`.

Reproduce from `website/`:

```sh
npm run typecheck
npm run lint
npm test
npm run format:check
npm run build
npm run preview -- --strictPort
# Separate terminal:
npm run test:anomaly
npm run test:layout
npm run smoke
```

From the root: `.venv/bin/python scripts/validate_frontend.py` and `.venv/bin/python -m unittest discover -s tests`.

## Remaining limitations

Screening is retrospective and not multiple-testing-calibrated inference. Weather, holidays, calendar effects and silent device faults remain unresolved; reported zeros can still reflect faults. Only the existing daily-score shards and truncated hourly extract are available, not full hourly inspection or exact daily movement totals. The monitored sample is not the whole city, and movements are not unique people or revenue. Automated Chrome/touch emulation and axe rules do not certify physical devices or assistive technology. No Chapter 07 implementation blocker is known. At 320px, the unchanged landing section can extend the document width to 348px after navigation/lazy loading. Chapter 07 has no visible horizontal overflow at that width; this existing Begin layout is deliberately left untouched by the requested scope. Whole-page overflow assertions remain enabled at 390px and above, with scoped Chapter 07 bounds checked at all seven sizes.

Calendar review: `http://127.0.0.1:4173/melbourne-in-motion/?review=anomaly-final&anomalyView=calendar#extraordinary`.

Date inspector review: `http://127.0.0.1:4173/melbourne-in-motion/?review=anomaly-final&anomalyView=inspector#extraordinary`.

The optional query parameter selects only the initial presentation mode. Both modes otherwise share the same defaults and evidence. The full “2026 (partial)” label has sufficient select width on desktop and narrow mobile. Plain-language score guidance explains direction and distance from the local reference relative to log-scale variation; it explicitly excludes statistical significance. Flagged counts, active-screen labels and direction controls use blue below-reference and amber above-reference.

Final desktop review captures: `website/test-results/anomaly/review-1440-calendar.png` and `review-1440-inspector.png`; mobile full-figure captures use `review-390-*-full.png`. All were captured from the rebuilt local production preview and visually inspected. These generated artifacts are ignored by Git.
