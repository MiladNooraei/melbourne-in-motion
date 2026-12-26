# Chapter 01 visibility review

> Current presentation: the Places refinement merges the former V03/V04 into V03; the site now has 14 standalone figures. See [places_review.md](places_review.md) for current numbering and validation.

> Historical review: this records the implementation at that refinement. The current weekly explorer merges original V02/V03 into V02; later figures are renumbered V03–V15. See [weekly_explorer_review.md](weekly_explorer_review.md) for the current 15-figure presentation and validation.

Restored the Chapter 01 numbered introductory label in the compact opening. The label stays in normal flow, with a small scoped margin, so it does not overlap the title or sticky navigation. The existing measured V01 viewport budget accommodates the label.

The reported skip from V01 to Chapter 02 was not reproducible in the current local implementation. Both V02 and V03 remain mounted inside Chapter 01, in sequence before Chapter 02. Their components, analytical content, data assets and chart types were left unchanged.

Added `website/scripts/chapter-one-smoke.mjs` to exercise real wheel scrolling through V01 → V02 → V03 → Chapter 02, check label/title separation, verify desktop chart bounds, and use keyboard activation of V03's 3D view followed by its 2D alternative.

Executed Chrome checks at 1280×720, 1440×900, 1920×1080 and 390×844. All four traversal checks passed, with no browser console errors. The three desktop sizes fit the opening plus V01 and each complete V02/V03 frame. Mobile retains natural vertical scrolling. Screenshots and the machine-readable report are saved locally under `website/test-results/chapter-one/`.

The existing Begin/V01 suite also passed: 146 checks, 18 layout states, zero accessibility violations and no browser errors. Production build, TypeScript (as part of the build), linting, all 15 component/unit tests and formatting of the changed files passed.

The website remains unpublished. No deployment or push was performed for this local review.
