# Git checkpoint — approved website foundation and Chapters 00–03

This checkpoint preserves the current approved designs and **14 standalone visualizations** before Chapter 04 refinement. No new chapter design or deployment is part of the checkpoint.

## Repository and publication guard

- Repository: `MiladNooraei/melbourne-in-motion`.
- Branch: `main`; origin: `https://github.com/MiladNooraei/melbourne-in-motion.git`.
- Remote fetched and inspected before committing; no unmerged remote commits were present.
- Authenticated GitHub API inspection on 26 December 2026 reported `has_pages=false`, zero Actions workflows, no repository webhooks and no deployments. The Pages endpoint returned 404, consistent with disabled Pages. Neither local nor remote tree contains a `.github` workflow directory; there are no non-sample local Git hooks.
- No Pages setting, workflow, deployment configuration or publishing command was created or enabled. Push is a normal non-forced source checkpoint only; the final commit hash and push outcome are reported in the accompanying completion message.

## Reviewed contents and exclusions

Reviewed Git status, staged/unstaged diffs, new presentation modules, source-selection helpers, acquisition/validation scripts, tests, documentation and dependency manifests. Existing later-chapter changes in the pending tree are the previously approved foundation/layout and visualization-numbering adjustments; no new Chapter 04 work was performed for this checkpoint.

The committed runtime inputs include all **19 manifest-listed analytical JSON assets**, their manifest, and the **468,568-byte** locally hosted official Vicmap context. Manifest sizes/fingerprints and the dependency lock were verified. Original analytical scripts, SQL, tests, compact evidence tables and the EDA review notebook remain versioned. Shapely 2.1.2 is included for offline local geography preparation; JavaScript dependency versions still match the existing lock file.

Raw originals and the large cleaned Parquet datasets remain local. The browser does not require those Parquet files: its compact validated exports are included under `website/public/`. No original dataset was deleted or changed for the checkpoint.

Git exclusions cover raw/processed data directories (apart from `.gitkeep`), environments, Python/Node caches, `node_modules`, generated `dist`/build/test reports, temporary files, environment files and credential/key files. Additional standard credential/cache/build exclusions were added to `.gitignore`. Fifteen representative exclusion checks passed, and no tracked file was newly hidden by those rules.

A content-pattern scan across the complete candidate repository tree found no detected private-key/token/password patterns, forbidden data/build/environment paths or files larger than 10 MB. The largest candidate file is the 469 KB geography asset. This is a targeted review and pattern scan, not a guarantee against every possible secret encoding. The staged index is checked again before commit.

## Fresh validation

- TypeScript, ESLint, Prettier and **34 frontend unit tests** passed.
- **13 Python tests**, **90 frontend evidence/design-contract checks** and **106 geography provenance/accuracy checks** passed.
- Two consecutive production builds were byte-identical; the reproducibility record is updated in `website_build_reproducibility.json`.
- Begin/V01: **146 checks / 18 layouts**, zero accessibility violations or browser errors.
- Weekly explorer: **40 states**, including WebGL fallback.
- History: **934 checks / 50 states**, including all saved thresholds/contrasts, exact values, downloads, full-comparison selection and narrative safeguards.
- All-site layout: **75 cases**, all 14 figures and existing 3D modes.
- All-site interaction smoke: **40 checks**.
- Places: **1,053 checks / 30 layout states** passed with no browser errors or external runtime requests. Supplementary real camera rotation/persistence/reset, keyboard selection, controls during initial loading and eight weekday/weekend preset checks passed against the same frozen build.

Generated screenshots, browser reports, virtual environments, dependencies and production output stay excluded from Git. Detailed previous visual-review findings and analytical limitations remain in the individual chapter review documents. The website remains unpublished.

The final staged-index audit reviewed **93 files / approximately 1.28 MB of file content**, with a maximum individual file size of **468,568 bytes**. It found no sensitive patterns or excluded paths, verified all 19 analytical assets from the staged manifest and confirmed staged files matched the reviewed working copies.
