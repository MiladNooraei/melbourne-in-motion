"""Analytical invariants; fixtures are synthetic and never added to data files."""
import sys
import unittest
from pathlib import Path
import numpy as np
import pandas as pd

sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'scripts'))
from eda import weekly_feature,bh,calendar_denominators,normalized_indices,select_cohort,nearest_unique
from scipy.spatial import cKDTree


class EDAInvariants(unittest.TestCase):
    def test_weekend_feature_does_not_overflow_int8(self):
        dow=pd.Series([1,6,7],dtype='int8')
        hour=pd.Series([0,23,23],dtype='int8')
        self.assertEqual(weekly_feature(dow,hour).tolist(),[0,143,167])

    def test_fdr_correction_is_monotone_and_bounded(self):
        p=np.array([.04,.001,.2,.01])
        q=bh(p)
        self.assertTrue(np.all(q>=p))
        self.assertTrue(np.all(np.diff(q[np.argsort(p)])>=0))
        self.assertTrue(np.all((q>=0)&(q<=1)))

    def test_fixed_calendar_weights_recover_known_multipliers(self):
        data=calendar_denominators().copy()
        data['sensor_id']=1
        data['month']=data.observation_date.dt.month
        data['dow']=data.observation_date.dt.day_of_week+1
        data['completeness_ratio']=1.
        data['observed_hourly_rate']=np.where(data.dow<=5,100.,200.)*(data.year-2020)
        indices,_=normalized_indices(data,[1],.95)
        np.testing.assert_allclose(indices.loc[1].to_numpy(),np.arange(1,7)*100)

    def test_absent_year_cannot_qualify_as_zero_activity(self):
        data=calendar_denominators().query('year != 2023').copy()
        data['sensor_id']=1
        data['completeness_ratio']=1.
        ids,coverage=select_cohort(data,[1])
        self.assertEqual(ids,[])
        self.assertEqual(coverage.loc[1,2023],0.)  # coverage, not movement count
        self.assertNotIn('observed_hourly_rate',data)

    def test_proximity_tie_has_one_reproducible_owner(self):
        tree=cKDTree(np.array([[-1.,0.],[1.,0.]]))
        distances,owners=nearest_unique(tree,np.array([[0.,0.],[2.,0.]]))
        self.assertEqual(owners.tolist(),[0,1])
        np.testing.assert_allclose(distances,[1,1])


if __name__=='__main__':
    unittest.main()
