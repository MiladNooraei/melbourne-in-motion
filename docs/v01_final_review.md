# Begin and V01 — final refinements for visual review

> Current presentation: the Places refinement merges the former V03/V04 into V03; the site now has 14 standalone figures. See [places_review.md](places_review.md) for current numbering and validation.

> Historical review: this records the implementation at that refinement. The current weekly explorer merges original V02/V03 into V02; later figures are renumbered V03–V15. See [weekly_explorer_review.md](weekly_explorer_review.md) for the current 15-figure presentation and validation.

The requested introduction paragraph is now used verbatim. “Pedestrian sensors monitored” replaces the earlier statistic label; a visible footnote and tooltip clarify that 113 sensor IDs were observed across the study period, not necessarily simultaneously. The introduction's typography, layout, four statistics, municipality scope and date coverage are preserved.

Chapter 01 retains **The City Has a Pulse** and **One city. Two different clocks.** A compact opening places the fixed, source-derived **2025 daily-share** finding alongside the title: blue weekday peak **5 PM**, purple weekend peak **2 PM**, and “The weekend peak arrives three hours earlier.” This finding does not change when a location or measurement is selected. Selected-location findings are separately labelled in V01; the all-location default does not repeat the chapter's discovery.

V01 is titled **Explore Melbourne’s 24-hour rhythm.** Its controls, plot, selected-hour readout and two disclosure summaries share the remaining desktop viewport with the chapter opening. The opening and complete visualization fit together at 1280×720, 1440×900 and 1920×1080. Mobile keeps natural vertical flow. The radial/linear rendering and interaction component is unchanged; common-scale comparison, animation, pinning, keyboard selection, filters and reduced motion are preserved.

## Measurement and table

Short visible explanations distinguish timing within a day-type profile from observed movements/hour. Higher daily share is explicitly not treated as necessarily more movement. The all-location rate is still the median of location mean rates; an individual location uses its own mean rate.

V01 now has exactly two native expandable sections:

- **View data & download**: readable day types and one-hour intervals, Daily activity share (%), a context-appropriate median/mean hourly movement-rate heading, and sample information. Shares have two decimal places and rates one; null remains unavailable. The redundant boolean weekend field is absent from the displayed table. Selection downloads retain the original saved fields and numerical precision, verified against all 48 underlying all-location rows at each desktop test size.
- **How to read this chart**: combined definitions, coverage, limitations, methodology and source attribution. It explains that the documented contemporary analysis uses the full 2025 calendar while 2026 is partial, and that 26 locations passed the conservative metadata/stability screen and had complete 24-hour observations on at least 90% of 2025's 363 ordinary days. DST transition days are excluded. These explanations follow `docs/eda_methods.md`; no new justification or analytical result was invented.

The period is rendered as **1 January – 31 December 2025**, with the complete ordinary-day basis and **Melbourne local time**. No raw period object or dataframe field names are rendered in V01. Downloaded JSON remains machine-readable and includes provenance and units. Expanded tables and explanations can extend the article normally; the chart is not clipped or squeezed into a vertical scroller.

## Validation

Passed **146 scoped checks**, including **18 combined chapter/V01 desktop state cases** at the requested sizes, mobile responsiveness, hover/pin/keyboard behaviour, source-value agreement, table formatting, full-precision downloads, and expanded-guide/table/linear accessibility scans. The **13 scoped axe scans** reported no automated violations. Browser console errors: **zero**.

Regression checks passed: **81 layout cases**, **40 interaction checks**, **18 site accessibility scans**, **15 frontend tests**, **13 existing Python tests**, TypeScript, lint, formatting and the production build. Automated accessibility checks do not replace assistive-technology or real-device testing. Evidence is in [v01_final_validation.json](v01_final_validation.json); screenshots remain local under ignored `website/test-results/begin-v01/` and `website/test-results/v01-final/`.

V02/V03's component body, shared chart/UI/style files, V01's radial/linear interaction component, subsequent visualization components, palette and frozen frontend data assets remain unchanged by this refinement. There is no analysis rerun, deployment workflow, publishing action or new runtime dependency. The local production preview is available at `http://127.0.0.1:4173/melbourne-in-motion/`; `#pulse` opens the combined chapter and visualization view.
