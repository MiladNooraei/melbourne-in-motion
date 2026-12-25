"""Small contract edge cases, independent of the complete exported data run."""
import json
import sys
import unittest
from pathlib import Path
import numpy as np
import pandas as pd

sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'scripts'))
from export_frontend import cell,packed
from validate_frontend import contrast


class FrontendContracts(unittest.TestCase):
    def test_unknown_is_null_and_observed_zero_stays_zero(self):
        values=[cell(v) for v in [pd.NA,np.nan,np.inf,0,False]]
        self.assertEqual(values,[None,None,None,0,False])
        json.dumps(values,allow_nan=False)

    def test_vacant_industry_code_cannot_become_numeric(self):
        result=packed(pd.DataFrame({'industry_code':pd.Series(['0000','4511'],dtype='string')}))
        self.assertEqual(result['types'],['string'])
        self.assertEqual(result['rows'][0],['0000'])

    def test_nullable_interval_and_boolean_contract(self):
        result=packed(pd.DataFrame({'ci_low':[np.nan,.25],'selected':[False,True]}))
        self.assertEqual(result['nullable'],[True,False])
        self.assertEqual(result['types'],['number','boolean'])
        self.assertIsNone(result['rows'][0][0])

    def test_contrast_reference(self):
        self.assertAlmostEqual(contrast('#000000','#FFFFFF'),21.)
        self.assertAlmostEqual(contrast('#141B24','#141B24'),1.)


if __name__=='__main__':
    unittest.main()
