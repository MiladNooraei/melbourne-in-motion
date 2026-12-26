# Desktop viewport layout refinement

> Current presentation: the Places refinement merges the former V03/V04 into V03; the site now has 14 standalone figures. See [places_review.md](places_review.md) for current numbering and validation.

> Historical review: this records the implementation at that refinement. The current weekly explorer merges original V02/V03 into V02; later figures are renumbered V03–V15. See [weekly_explorer_review.md](weekly_explorer_review.md) for the current 15-figure presentation and validation.

All sixteen visualization frames now fit a desktop viewport at **1280 × 720**, **1440 × 900** and **1920 × 1080**. The article remains vertically scrollable; no scroll snapping was added. This revision is local and unpublished for visual review.

The desktop frame uses `100dvh`, subtracts the sticky navigation and margins, and measures the caption and disclosure-summary heights with ResizeObserver. The remaining height contains a title/filter/readout rail alongside the plot. SVGs and WebGL canvases fit this remaining region; they no longer grow vertically with the full article width. The article's available horizontal space is used without the previous inset/narrow chart column.

- Filters and supporting readouts sit alongside charts. Shared controls are available in the relevant supporting figure as well, with existing linked state preserved.
- Both 3D views use one horizontal toolbar, a viewport-sized plot row and an instruction row. Plotly responds to container resize. Rotate, camera presets, 2D alternatives and all existing analytical definitions remain intact.
- All 26 hourly ranking rows remain visible, arranged in two columns. Long labels retain their full accessible button text and selected-location readout.
- The history sensitivity lines share the existing historical index plot and its scale instead of requiring a second stacked plot. They remain explicitly labelled sensitivity ranges rather than confidence intervals; no values or cohort definitions changed.
- The anomaly calendar and date inspector use selectable panels within the same figure. The 26-location inspector uses two columns and the same rate scale. All original observations, reference values and tabular access remain available.
- Tables, detailed context and methodology stay expandable in the document below the frame. Explicitly opening long tables or methods can extend the article; those panels are not clipped or forced into small vertical scrollers.
- Below the desktop breakpoint, figures return to natural vertical flow. Existing mobile chart panning and accessible alternatives remain available.

No colour tokens, data assets, analytical pipeline, chart types, chapter sequence or editorial findings changed. All original JSX editorial text remains present. Changes to coordinates and SVG view boxes concern arrangement only.

## Executed checks

The production build was tested in local Chrome with **81 layout cases**: 48 default figure/viewport combinations, both 2D and real WebGL modes for both 3D views at each size, and larger states including fourteen-location intervals, three-location comparisons, industry-code detail, the full anomaly inspector and six-week calendar months. Each case checks actual figure bounds relative to the sticky navigation, control/plot overflow, page width and rendered SVG label sizing. All passed, with zero page or console errors. Results are in [layout_validation.json](layout_validation.json).

The existing **40 browser interaction smoke checks**, **18 automated desktop/mobile accessibility scans**, TypeScript, lint, formatting and **6 frontend unit tests** also passed. The 390 × 844 mobile check confirms natural vertical scrolling, no mandatory snapping and no page-wide horizontal overflow. Automated checks do not replace real-device or assistive-technology review.

Reproduce with the production preview running:

```sh
cd website
npm run build
npm run preview
# Separate terminal, also in website/:
npm run test:layout
npm run smoke
npm run audit:accessibility
```

Detailed reports and screenshots are local under ignored `website/test-results/layout/`. The preview is served only at `http://127.0.0.1:4173/melbourne-in-motion/`; no deployment configuration or publishing action was added.
