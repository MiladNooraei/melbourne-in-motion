#!/usr/bin/env python3
"""Supplement Chapter 04 with exact unbinned descriptive quantiles; frozen assets stay unchanged."""
import argparse
import hashlib
import json
from pathlib import Path

import duckdb
import numpy as np
import pandas as pd

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "website/public/data/rhythms/variability-summary.json"

def fingerprint(path):
    h = hashlib.sha256()
    with path.open("rb") as f:
        for chunk in iter(lambda: f.read(1024 * 1024), b""):
            h.update(chunk)
    return h.hexdigest()

def prepare():
    folder = ROOT / "website/public/data/v1"
    manifest = json.loads((folder / "manifest.json").read_text())
    asset = next(a for a in manifest["assets"] if a["id"] == "distributions")
    original_path = folder / asset["path"]
    assert fingerprint(original_path) == asset["sha256"]
    original = json.loads(original_path.read_text())
    table = lambda key: pd.DataFrame(original["tables"][key]["rows"], columns=original["tables"][key]["columns"])
    exposures, histogram = table("exposures"), table("histograms")
    ids = sorted(exposures.sensor_id.unique().tolist())
    assert len(ids) == 26 and len(exposures) == 52
    con = duckdb.connect()
    con.execute("SET threads=1")
    con.register("selected_ids", pd.DataFrame({"sensor_id": ids}))
    # Same complete ordinary day and daily-rate construction as sql/eda.sql and sql/frontend.sql.
    hourly = ROOT / "data/processed/pedestrian_hourly.parquet"
    coverage = ROOT / "data/processed/sensor_daily_completeness.parquet"
    con.read_parquet(str(hourly)).create_view("hourly")
    con.read_parquet(str(coverage)).create_view("coverage")
    con.execute("""CREATE TABLE daily_rates AS
      SELECT h.sensor_id,h.observation_date,isodow(h.observation_date)>=6 AS is_weekend,
             avg(h.pedestrian_count) AS observed_hourly_rate
      FROM hourly h JOIN coverage d USING(sensor_id,observation_date)
      JOIN selected_ids USING(sensor_id)
      WHERE h.year=2025 AND d.completeness_ratio=1
        AND NOT d.has_ambiguous_hour AND NOT d.has_nonexistent_hour
      GROUP BY h.sensor_id,h.observation_date
      ORDER BY h.sensor_id,h.observation_date
    """)
    con.execute("""CREATE TABLE relative_days AS
      SELECT *, observed_hourly_rate/avg(observed_hourly_rate) OVER(PARTITION BY sensor_id) AS relative_rate
      FROM daily_rates""")
    summary = con.sql("""SELECT sensor_id,is_weekend,count(*) AS eligible_days,
      avg(observed_hourly_rate) AS day_type_mean_rate,
      quantile_cont(relative_rate,0.25) AS q1,
      quantile_cont(relative_rate,0.5) AS median,
      quantile_cont(relative_rate,0.75) AS q3,
      min(relative_rate) AS minimum,max(relative_rate) AS maximum
      FROM relative_days GROUP BY sensor_id,is_weekend ORDER BY sensor_id,is_weekend""").df()
    summary["iqr"] = summary.q3 - summary.q1
    daily = con.sql("SELECT * FROM relative_days ORDER BY sensor_id,observation_date").df()
    checked_bins = 0
    for r in summary.itertuples(index=False):
        sample = daily[(daily.sensor_id == r.sensor_id) & (daily.is_weekend == r.is_weekend)]
        exposure = exposures[(exposures.sensor_id == r.sensor_id) & (exposures.is_weekend == r.is_weekend)].iloc[0]
        assert len(sample) == r.eligible_days == exposure.eligible_days
        expected = histogram[(histogram.sensor_id == r.sensor_id) & (histogram.is_weekend == r.is_weekend)].sort_values("bin_index")
        counts, _ = np.histogram(sample.relative_rate, bins=original["parameters"]["bin_edges"])
        assert counts.tolist() == expected.days.tolist() and counts.sum() == len(sample)
        checked_bins += len(counts)
        np.testing.assert_allclose([r.q1, r.median, r.q3], np.quantile(sample.relative_rate, [.25,.5,.75], method="linear"), rtol=1e-12, atol=1e-12)
        annual = daily[daily.sensor_id == r.sensor_id].observed_hourly_rate.mean()
        assert abs(annual - exposure.normalizer) < 1e-7
    assert checked_bins == 2080
    result = {
      "schema_version": "1.0.0", "id": "rhythms-summary",
      "meta": {"title": "Exact observed daily-rate quantiles", "period": {"start":"2025-01-01","end":"2025-12-31"},
       "aggregation":"Daily mean hourly movement rate / location annual mean across all eligible 2025 ordinary days, then empirical day-type quantiles.",
       "quantile_method":"Continuous linear interpolation (DuckDB quantile_cont; verified against NumPy linear quantiles). Not estimated from histogram bins.",
       "time_zone":"Australia/Melbourne", "source":"City of Melbourne Pedestrian Counting System; acquired 26 December 2026, filtered and aggregated by Melbourne in Motion; CC BY per official portal.",
       "limitations":["Descriptive observed-day spread, not a forecast, causal effect or uncertainty interval.","Missing days are excluded, never imputed as zero.","The annual normalizer is shared across weekdays and weekends within each location."],
       "frozen_distribution_sha256":asset["sha256"], "processed_input_sha256":{p.name:fingerprint(p) for p in [hourly,coverage]},
       "verified_histogram_groups":52,"verified_histogram_bins":checked_bins},
      "columns":summary.columns.tolist(),"rows":[]
    }
    # Use Python float serialization for full binary64 round-trip precision, not DataFrame JSON rounding.
    result["rows"] = [[int(x) if c in ["sensor_id","eligible_days"] else bool(x) if c=="is_weekend" else float(x) for c,x in zip(summary.columns,row)] for row in summary.itertuples(index=False,name=None)]
    return json.dumps(result,ensure_ascii=False,separators=(",",":"),allow_nan=False).encode()+b"\n"

def main():
    parser=argparse.ArgumentParser();parser.add_argument("--check",action="store_true");args=parser.parse_args();payload=prepare()
    if args.check:
        assert OUT.read_bytes()==payload,"Supplement differs from its exact source calculation"
    else:
        OUT.parent.mkdir(parents=True,exist_ok=True);OUT.write_bytes(payload)
    print(f"PASS exact quantiles for 52 groups; all 2,080 frozen histogram bins reproduced; {len(payload):,} supplementary bytes")
if __name__ == "__main__":main()
