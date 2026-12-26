# Begin and V01 — visual review

> Current presentation: the Places refinement merges the former V03/V04 into V03; the site now has 14 standalone figures. See [places_review.md](places_review.md) for current numbering and validation.

> Historical review: this records the implementation at that refinement. The current weekly explorer merges original V02/V03 into V02; later figures are renumbered V03–V15. See [weekly_explorer_review.md](weekly_explorer_review.md) for the current 15-figure presentation and validation.

This refinement changes only Begin, the Chapter 01 opening narrative and V01. The existing V02/V03 component body is byte-identical to its state before this refinement; shared chart code, existing layout styles, other visualization components and all frontend data assets are unchanged. New styling is scoped to `#intro`, `#V01` and the pulse chapter's opening text. The website remains unpublished.

## Begin

The duplicate clock and all associated controls are removed. An editorial introduction now explains the daily pulse, changing streets, after-dark rhythms and commercial context. It explicitly identifies the **City of Melbourne municipality, not Greater Melbourne**, pedestrian coverage **January 2021–23 December 2026** and commercial coverage **2021–2025**, with an official City of Melbourne open-data link and a clear “Explore the story” invitation.

Four typographic totals show **4.20 million hourly pedestrian observations**, **113 observed sensor IDs**, **98,566 business records** and **15,752 hospitality records**. Records are not presented as unique people, businesses or customers. The complete introduction fits the three tested desktop viewport sizes; mobile uses natural vertical flow.

## V01

The opening hook is “One city. Two different clocks.” The short supporting narrative introduces the approved 2025 finding: weekday peak at 5 PM, weekend crest around 2 PM, across 26 selected locations. The chapter label no longer sticks over its heading, and the opening anchor clears the sticky navigation.

- **Weekdays / Weekends / Compare both** segmented controls. Comparison uses adjacent half-sectors within each hour and one common zero-based radial scale; neither profile obscures the other. Switching to a single day type retains the same scale for that location and measurement.
- All 24 hour labels, numerical radial ticks, units, a stable blue/violet legend and an amber selected-hour outline. Desktop hour labels render at approximately 14.3px, 19.6px and 25.0px at the three tested sizes.
- One consolidated selected-hour readout. Hover previews an hour; click holds it; Release hour resumes free exploration. Arrow keys, Home/End and Enter/Space work with a single keyboard entry into the chart. Large transparent hit areas select time; they do not encode activity.
- Plain-language location selection, Daily share / Hourly rate choices, a time slider and the “Watch the city wake up” invitation. Playback advances through actual hourly profiles after an explicit click, pauses offscreen and can be stopped manually. Reduced motion disables transitions.
- The existing **linear alternative** remains a line-chart view of the same values, with both profiles available simultaneously, a common scale and a dashed weekend line. It does not create a second redundant readout.
- Peak hours, peak-time differences and selected-location comparisons are calculated from the displayed validated aggregates. Ties are retained; missing observations are not converted to zero. No model is refit and no new inferential statistic is calculated.
- Daily share is the equal-location mean of normalized 24-hour shares for the all-location view. Hourly rate remains the median of location mean rates for that view, or the selected location's own mean rate. It is never labelled a citywide total. These definitions, eligibility thresholds and limitations remain available in expandable context and the table.

On mobile, the clock and day-type switch appear before the remaining filters. Technical explanations remain expandable, and tables/downloads preserve the selected source values and context.

## Executed checks

**107 scoped checks** passed, covering the complete introduction and **18 V01 desktop mode/layout combinations** across **1280×720**, **1440×900** and **1920×1080**, plus a **390×844** mobile layout. Checks include weekday/weekend/both, local profiles, rate/share units, pinning, actual hover/click, keyboard selection, exact saved-value agreement, heading/navigation clearance and reduced motion. Four scoped axe scans reported no automated violations or console errors.

Regression checks also passed: **81 layout cases**, **40 browser smoke checks**, **18 chapter/viewport accessibility scans**, **11 frontend tests**, **13 existing Python tests**, TypeScript, lint, formatting and the production build. Automated results do not replace real-device or assistive-technology review. Full evidence is in [begin_v01_validation.json](begin_v01_validation.json); local screenshots are under ignored `website/test-results/begin-v01/`.

With the production preview running, reproduce the scoped checks from `website/` using `npm run test:begin-v01`. The local review URL is `http://127.0.0.1:4173/melbourne-in-motion/`; use `#pulse` to jump to Chapter 01. No publishing or deployment action was performed.
