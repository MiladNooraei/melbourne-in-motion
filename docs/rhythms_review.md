# Chapter 04 — One City, Many Rhythms: visual review

Chapter 04 is refined for local review. The website still contains **14 standalone visualizations**. Begin, Chapters 01–03 and Chapters 05–08 retain their approved source/design. This checkpoint is authorized for GitHub source control only; publication and deployment remain disabled.

## Story and interaction

The compact opening replaces repeated historical changes with a daily-rhythm question. Its prominent finding is derived from the saved 2025 weekday profiles: **Southern Cross peaks in the 08:00 hour; Melbourne Central in the 17:00 hour — nine hours apart.** It identifies two of the 26 qualifying monitored locations, rather than asserting a citywide pattern. The opening is fixed weekday context; the interactive findings below follow selected locations, day type and units.

### V06 / Same city. Different clocks.

- Melbourne Central and Southern Cross remain the default comparison. Their saved daily profiles are available on the same 26-location complete-day cohort as V07.
- **Daily rhythms**, **Weekdays / Weekends**, **Daily activity share / Movements per hour**, and **Explore the time** replace raw mode/shape/clock-day labels. Hour labels, tooltips and controls use **24-hour time**.
- Full-name native selectors wrap their selected text without ellipsis. The underlying native select retains its accessible name and keyboard/platform behavior. Add a location, remove its row, or reset; one to three distinct IDs are supported. Focus is restored after removal/addition. Remaining locations keep their colors, and colors match V07.
- The line chart has a zero-based quantitative scale, refined typography, a direct color/peak legend, corresponding peak values, and a shared selected-hour guide. Hover previews; clicking/tapping holds an hour; the slider and keyboard arrows/Home/End inspect values. Original ties are retained. Connected lines do not smooth or manufacture observations.
- Daily activity share is relative to each location’s selected day-type profile, which sums to 100%. Mean movements/hour uses the original observed-hour rate. Higher share is not assumed to mean more movements.

### Historical-mode review

**No unique analytical mode was removed.** The former `history` mode contains **per-location annual calendar-standardized indices**, not V05’s pairwise matched weekly-rate changes. V04’s index is an aggregate, so it also does not replace these local annual traces. Removing this mode would lose unique evidence.

It is retained as the secondary **Through the years** view, with each location’s 2021 = 100 benchmark, the original ten-location cohort, matched 1 January–23 December window, partial 2026 endpoint and a visible legacy/modern reporting break. There are no index CIs. Weekday/weekend does not apply to annual indices, so V06’s day-type buttons are disabled in that view; V07 retains its independent 2025 day-type scope.

A location outside the historical cohort is explicitly unavailable, with no invented trace or replacement. It remains selected and visible in V07. If no selected location has annual evidence, the view displays an honest empty state. Annual eligibility no longer silently restricts the 26-location daily distribution.

### V07 / How much does a typical day vary?

- The distribution remains an empirical histogram, now in aligned, readable small multiples. All **40 original 0–3.4× bins** and original integer counts are retained.
- A dashed vertical line marks **1× the location’s annual mean**. The normalizer is the same location’s mean across all eligible 2025 weekdays **and** weekends, not a new day-type-specific mean.
- **Percentage of observed days** uses the same original `count / eligible_days` fraction, multiplied by 100 for display. **Number of observed days** preserves raw bin counts. All selected locations share one frequency scale; eligible-day counts remain visible. Count mode is not silently normalized.
- The tinted band marks Q1–Q3, the solid line marks the median, and the facet header labels the median and middle-half spread (**IQR = Q3 − Q1**). These are exact empirical summaries from unbinned daily rates, not bin-midpoint estimates, confidence intervals or prediction bounds.
- Hover previews a bin; clicking holds it. Arrow keys move between bins and selected locations. Empty observed bins remain zero; missing days are never zero-filled. The insight displays the actual interval, observed-day count and percentage.
- Reset clears held/hovered state consistently, including when triggered by keyboard while the pointer remains over a bar. The highlighted bin and insight share a single controlled preview state.

A distribution describes observed consistency. It does **not** validate future predictability. The title is a question, and the visible note and guide retain that qualification.

## Shared controls and supporting information

Locations and day type synchronize wherever eligible definitions match. V06 view/measurement/hour or year and V07 frequency/bin inspection stay independent. **Reset comparisons** restores the two defaults, weekdays, daily share, percentage frequency and initial inspected time/bin. No site-wide filter or backend was added.

Both figures have exactly two collapsed sections: **View data & download** and **How to read this chart**. The guide uses the approved three-column structure, stacking on mobile. Dates are prose, not raw JSON. Tables retain all source fields and original bin edges; downloads preserve saved numerical precision, complete evidence and source attribution. The exact summary export is also included with distribution downloads.

The chapter connects the figures with **“A daily pattern tells us when. The spread of days tells us how much it varies.”** Its closing transition is **“The daily rhythm changes again after sunset. Follow the city into the night.”** No causal or commercial inference is introduced.

## Exact quantile supplement and reproducibility

The frozen browser distribution asset contains counts and exposures, but no exact quantiles. The local processed observations support them without changing the original analytical dataset.

`scripts/export_rhythms_summary.py` reconstructs the **same** complete ordinary 2025 daily rates and annual location normalizer from the existing processed hourly/completeness Parquet inputs. It uses the 26 IDs already present in the frozen exposure table; no eligibility rule is refitted. It then calculates continuous empirical Q1/median/Q3 using DuckDB `quantile_cont`, checked against NumPy’s linear quantiles. IQR is Q3 minus Q1.

Before writing the supplement, the script reproduces **all 52 eligible-day exposures and all 2,080 original histogram counts**, checks the original normalizer and validates the frozen distribution fingerprint. Single-threaded, ordered daily preparation makes the supplementary output reproducible. Input hashes and the quantile definition are embedded in its metadata.

The separate `website/public/data/rhythms/variability-summary.json` is **9,027 bytes**, with 52 summary rows. It does not replace or modify any frozen asset or the original manifest. Total original analytical data plus local geography and this supplement is **2,596,815 bytes**, below 10 MB. The supplement loads only with Chapter 04; no millions of raw observations are transferred. Runtime checks reject a summary tied to a different distribution fingerprint. If the summary fails, original histograms remain available, exact statistics are marked unavailable and retry is offered.

Reproduce/check from the project root:

```sh
.venv/bin/python scripts/export_rhythms_summary.py
.venv/bin/python scripts/export_rhythms_summary.py --check
```

The second command recomputes and verifies without rewriting the asset. Raw and processed inputs remain unchanged. Reproduction requires the local processed inputs; the static website needs only the compact versioned browser assets.

## Layout and remaining limitations

Both complete chart frames fit below sticky navigation at **1280×720, 1440×900 and 1920×1080**, including three compared locations and the disclosed unsupported annual-selection case. The compact introduction plus V06 fit together where screen height permits; on 720px-high laptops the opening precedes the full chart viewport. **820×1180 tablet** and **390×844 mobile** use normal vertical flow, with no horizontal page overflow or forced scroll snapping. Long names wrap; full data remain in the accessible table.

The original 0–3.4× domain remains the default. Optional **Zoom to data** uses one shared horizontal range across selected locations, retaining every occupied original bin, the 1× reference, exact median/IQR and held interval, plus padding at an original bin edge. Only empty tails may fall outside the view. All 40 bins remain in tables/downloads; keyboard exploration of a held tail expands the range as needed. Reset restores full range. No observations, bins, frequencies or summaries change. Source measurement differences, detection-zone widths, unobserved days and a purposive monitored sample limit interpretation. No citywide census, unique-person count, definitive neighbourhood classification, future probability or causal explanation is established. Historical reporting changes remain visible and limit early-year comparisons.

There are no unresolved implementation blockers. Browser checks use local Chrome with automated accessibility rules and touch emulation; they are not physical-device or assistive-technology certification.

## Validation

- **5,108 focused checks / 54 states** across all five viewport sizes; zero normal browser errors or external runtime requests. Includes actual source values, all bins/denominators, linked controls, independent units, retained annual histories, unavailable/empty states, keyboard/touch, reset/hover consistency, downloads, exact summaries and simulated summary-failure/retry.
- **75 all-site layout cases** and **40 all-site browser smoke checks** passed; all 14 visualizations remain.
- **41 frontend unit tests**, including seven source/quantile/color/selection safeguards; **13 Python tests** and **90 independent frontend evidence/design-contract checks** passed.
- Exact unbinned quantiles match independent NumPy calculations for all 52 groups; every original histogram count and exposure reproduces. `--check` confirms byte-for-byte reproducibility of the 9,027-byte supplement.
- TypeScript, lint, formatting and production build passed. No dependencies were added. The lazy Chapter 04 module is approximately **30.45 kB / 10.74 kB gzip** in the reviewed build.
- Scope hashes confirm all 22 pre-existing public files (including 21 analytical/geography JSON assets) and every other chapter/shared source are unchanged. The only existing component changes are `Rhythms.tsx` and the Chapter 04-specific integration in `main.tsx`; other main-document chapter blocks are byte-identical.

Screenshots were inspected for the opening, daily shares, weekday/weekend absolute rates, two/three locations, annual context with an unsupported location, histogram references/quantiles, and desktop/mobile. Local reports/screenshots are ignored under `website/test-results/rhythms/`. [Machine-readable validation](rhythms_validation.json).

From `website/`, build first and run checks against that unchanged local production preview:

```sh
npm run typecheck
npm run lint
npm test
npm run format:check
npm run build
npm run preview -- --strictPort
# Separate terminal, from website/:
npm run test:rhythms
node scripts/rhythms-visual-smoke.mjs
npm run test:layout
npm run smoke
```

The final suite also covers the three longest real source names together at laptop and mobile widths. Full names remain readable without clipping; repeated instruction copy and a few desktop gaps were reduced instead of shrinking text.

Final minor polish renames V07 to “How much does a typical day vary?” and its summary to “Typical spread (IQR).” Full-range and zoomed figures were visually inspected on laptop, desktop, tablet and mobile layouts. Shared zoom preserves every occupied bin and all exact summaries; full-range reset and rapid cross-location arrow-key navigation pass regression checks.
