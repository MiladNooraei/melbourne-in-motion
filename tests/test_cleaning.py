"""Adversarial fixtures for decisions that could lose or invent activity."""
import sys
import unittest
from datetime import date
from pathlib import Path
import duckdb
import pandas as pd

sys.path.insert(0, str(Path(__file__).resolve().parents[1]/'scripts'))
from clean_data import SQL, calendar, clean_text, integer


class CleaningPolicyTests(unittest.TestCase):
    def test_integer_rejects_fractional_values(self):
        result = integer(pd.Series(['0','-1','2.5','','not a count']))
        self.assertEqual(result.iloc[:2].tolist(), [0,-1])
        self.assertTrue(result.iloc[2:].isna().all())

    def test_null_tokens_and_leading_zero_codes(self):
        result = clean_text(pd.Series(['  Vacant  Space  ','<Null>','0000']))
        self.assertEqual(result.iloc[0], 'Vacant Space')
        self.assertTrue(pd.isna(result.iloc[1]))
        self.assertEqual(result.iloc[2], '0000')

    def test_melbourne_dst_calendar(self):
        con = duckdb.connect()
        calendar(con)
        result = con.execute("SELECT dst_status,utc_timestamp FROM calendar_hours WHERE observation_date=DATE '2021-04-04' AND hour=2").fetchone()
        self.assertEqual(result, ('ambiguous_fall_back',None))
        result = con.execute("SELECT dst_status,utc_timestamp FROM calendar_hours WHERE observation_date=DATE '2021-10-03' AND hour=2").fetchone()
        self.assertEqual(result, ('nonexistent_spring_forward',None))
        self.assertEqual(con.execute("SELECT count(*) FROM calendar_hours WHERE observation_date=DATE '2026-12-31'").fetchone()[0],24)
        self.assertEqual(con.execute("SELECT hour(utc_timestamp AT TIME ZONE 'UTC') FROM calendar_hours WHERE observation_date=DATE '2021-01-01' AND hour=0").fetchone()[0],13)
        con.close()

    def test_reconciliation_preserves_conflicts_and_real_dst_possibility(self):
        rows = []
        def add(sensor, day, hour, total, source='bridge', d1=4, d2=6):
            rows.append(dict(sensor_id=sensor,observation_date=date.fromisoformat(day),hour=hour,
                             pedestrian_count=total,direction_1_count=d1,direction_2_count=d2,
                             source=source,source_priority=3 if source=='current' else 2,
                             source_row_number=len(rows)+1,numeric_parse_error=False,source_calendar_inconsistent=False,directions_available=True))
        add(1,'2024-12-24',12,10)
        add(1,'2024-12-24',12,10,'current')
        add(2,'2024-12-24',12,10)
        add(2,'2024-12-24',12,11,'current',5,6)
        add(3,'2021-04-04',2,10)
        add(3,'2021-04-04',2,10)
        add(4,'2021-10-03',2,10)
        add(5,'2024-12-24',12,0,d1=0,d2=0)
        add(6,'2024-12-24',12,-1,d1=0,d2=-1)
        add(7,'2024-12-24',12,99)
        con = duckdb.connect()
        con.register('fixture',pd.DataFrame(rows))
        con.execute('CREATE TABLE pedestrian_staged AS SELECT * FROM fixture')
        calendar(con)
        con.execute((SQL/'engineer.sql').read_text().split('-- ID is the only supplied join key.')[0])
        results = con.execute('SELECT sensor_id,source,resolution_status FROM pedestrian_observation_lineage ORDER BY sensor_id,source_row_number').fetchall()
        self.assertIn((1,'current','selected'),results)
        self.assertIn((1,'bridge','equivalent_duplicate'),results)
        self.assertEqual(sum(r[2]=='conflicting_counts' for r in results),2)
        self.assertEqual(sum(r[2]=='unresolved_dst_repetition' for r in results),2)
        self.assertIn((4,'bridge','nonexistent_local_hour'),results)
        self.assertIn((5,'bridge','selected'),results)
        self.assertEqual(sum(r[2]=='invalid_observation' for r in results),2)
        self.assertEqual(len(results),len(rows))
        con.close()


if __name__ == '__main__':
    unittest.main()
