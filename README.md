# Melbourne in Motion

Phase 1 only: source discovery and feasibility for a standalone, GitHub Pages-hosted data story about City of Melbourne pedestrian activity, urban behaviour and commercial activity (2021–2026).

## Project layout

- `data/raw/` — untouched official source downloads (ignored by Git)
- `data/processed/` — future derived data (ignored by Git)
- `notebooks/` — exploratory analysis only
- `scripts/audit_data.py` — reproducible, read-only raw-data audit
- `website/` — intentionally empty until a later phase
- `docs/data_audit.md` — audit findings

## Reproduce the audit

```bash
python3 scripts/audit_data.py
```

The script uses the Python standard library and never modifies files in `data/raw`. See [the audit](docs/data_audit.md) for source URLs, coverage, fields, quality findings and the BOM limitation.

## Attribution and scope

City of Melbourne open datasets are licensed CC BY according to their portal records. BOM Climate Data Online material is CC BY 4.0 unless otherwise noted; verify the terms associated with the selected export before publication. No live APIs or paid services are proposed.
