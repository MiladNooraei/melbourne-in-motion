# Chapter 02 — final presentation polish

The website remains unpublished, with **14 standalone visualizations**. Only Chapter 02 source components/styles were changed in this refinement. Begin, Chapter 01, later chapter modules, analytical helpers, source data and geography assets are unchanged.

## Presentation

- **A City in Motion** and **Same city. Different streets. Different rhythms.** retain their typography and identity. The opening has slightly more room between the label, title and supporting copy.
- **Five locations. One changing leader.** and its supporting sentence use the number of distinct leaders calculated from the saved 24 weekday profiles. The number is spelled for presentation, not fixed to five in analytical logic. The chapter-level finding remains separate from the changing selected-hour leader.
- The figure introduction connects different streets, different hours and weekday/weekend exploration without attributing a cause or inferring unmonitored activity.
- **3D:** a closer elevated camera and tighter reference-point framing enlarge the useful geography. The default eye is `(0.36, -0.66, 0.76)`, with centre z `-0.3`. Reverse/top/reset and zoom remain available; hourly updates retain the current camera. Column bases are **76 m** wide rather than 120 m, with original centres unchanged. The gold selected column retains its white outline. Important label text is larger with separate text alignments. Secondary roads are quieter. The fixed screen-space **0–4,000 mean movements/hour** height key replaces perspective-dependent axis text and gridlines; the underlying z range remains **0–4,200**, with unchanged 5% headroom and unchanged height values at every hour/day type. No hourly rescaling, interpolation or coordinate displacement is introduced.
- **2D:** only secondary-road and secondary-label emphasis is reduced. The marker-radius formula, fixed quantitative domain, geographical projection, source anchors, pan/zoom, overlap picker and keyboard interactions are unchanged.
- **Animated rankings** replaces “Live rankings.” The visible Vicmap map credit is omitted in this view, retained in both map views and in the shared source/limitations guide. Ranking logic, deterministic ties, top-10 plus selected-outside behaviour, all-26 option, preceding-hour changes and reduced-motion behaviour are unchanged.
- Shared controls, dynamic rates/ranks/median comparisons, tables, full-precision downloads and the three-column reading guide remain intact. Only the documented display-glyph width changes in the reading guide.
- The closing transition into Chapter 03 is unchanged.

## Layout and limitations

Opening plus complete V03 fit together at 1440×900 and 1920×1080. At 1280×720 the compact opening precedes a complete, readable chart viewport. Tablet and mobile use normal vertical flow; no mandatory snapping or horizontal page overflow is introduced. Expanded supporting sections intentionally extend the page.

Reference coordinates remain provisional, captured in 2026 rather than certified historical positions. Contemporary Vicmap context is not a certified 2025 basemap. The 26-location sample is not all Melbourne. Perspective can occlude points and text at some rotated angles: camera presets, 2D, rankings and the shared location selector provide equivalent access. The fixed height legend and exact hover/insight/table values remain available independently of camera orientation.

## Reproduction

Build first, start the local production preview and leave the build unchanged while browser tests run:

```sh
cd website
npm run typecheck
npm run lint
npm test
npm run format:check
npm run build
npm run preview -- --strictPort
# In another terminal, from website/:
npm run test:places
node scripts/places-camera-smoke.mjs
node scripts/places-polish-smoke.mjs
npm run test:layout
npm run smoke
```

The focused suite covers 1280×720, 1440×900, 1920×1080, 820×1180 and 390×844; full-precision downloads; saved source means/coordinates; shared state; keyboard selection; ranking transitions; reduced motion; source attribution visibility; playback; camera controls; accessible supporting sections; and WebGL fallback. The supplementary polish suite checks eight weekday/weekend time presets, exact 76 m glyph widths, fixed z range and gold selection, and saves local screenshots.

Reports and screenshots are ignored local outputs in `website/test-results/places/`. Final results are recorded in [places_polish_validation.json](places_polish_validation.json). Browser testing uses local Chrome with software WebGL where needed; this is not physical-device or assistive-technology certification.

## Final executed results

- **1,053 focused checks / 30 layout states passed** across all five viewports, with no browser errors or external runtime requests.
- **75 all-site layout cases** and **40 full-site smoke checks** passed.
- Actual rotation, camera persistence/reset, controls during 3D loading, keyboard focus/Enter selection and accessibility checks passed.
- Eight weekday/weekend preset profiles passed exact saved-height, 76 m width, fixed range, gold selection and attribution checks.
- **26 unit tests**, **90 analytical contract checks**, TypeScript, lint, formatting and production build passed.
- Source hashes confirm only the seven Chapter 02 presentation files changed; all other chapter source files and analytical helpers are byte-identical to the start of this refinement.

The local production preview was restarted for review. No deployment, commit or push was performed.
