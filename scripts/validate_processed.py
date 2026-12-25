#!/usr/bin/env python3
"""Independently validate written Parquet files and input/output fingerprints."""
import json
import re
import duckdb
from clean_data import ROOT, RAW, PROCESSED, SQL, fingerprint


def main():
    report = json.loads((ROOT/'docs/cleaning_qa.json').read_text())
    con = duckdb.connect()
    con.execute("SET TimeZone='UTC'")
    for table, info in report['outputs'].items():
        path = PROCESSED/f'{table}.parquet'
        assert fingerprint(path) == info['sha256'], f'Output fingerprint changed: {table}'
        con.execute(f"CREATE VIEW {table} AS SELECT * FROM read_parquet('{path.as_posix()}')")
        assert con.execute(f'SELECT count(*) FROM {table}').fetchone()[0] == info['rows']
    for name, query in re.findall(r'-- name: (\w+)\n(.*?;)', (SQL/'validate.sql').read_text(), re.S):
        result = con.execute(query).fetchone()[0]
        assert result == 0, f'{name}: {result} violations'
        print(f'PASS {name}')
    rows = lambda t: con.execute(f'SELECT count(*) FROM {t}').fetchone()[0]
    assert rows('pedestrian_observation_lineage') == rows('pedestrian_hourly')+rows('pedestrian_issues')
    assert con.execute('SELECT count(*)-count(DISTINCT observation_row_id) FROM pedestrian_observation_lineage').fetchone()[0] == 0
    assert {p.name:fingerprint(p) for p in RAW.iterdir() if p.is_file() and p.name!='.gitkeep'} == report['raw_sha256_before']
    print('PASS lineage accounting, unique source rows, all output fingerprints and unchanged raw files')
    con.close()


if __name__ == '__main__':
    main()
