#!/usr/bin/env python3
"""Read-only checks on Phase 3 evidence and input provenance."""
import json
import numpy as np
import pandas as pd
from eda import ROOT,TABLES,CHARTS,snapshot_hashes


def read(name):
    return pd.read_csv(TABLES/f'{name}.csv')


def main():
    metrics=json.loads((ROOT/'docs/eda_metrics.json').read_text())
    qa=json.loads((ROOT/'docs/cleaning_qa.json').read_text())
    assert metrics['processed_sha256']==snapshot_hashes()
    assert all(metrics['processed_sha256'][name+'.parquet']==info['sha256'] for name,info in qa['outputs'].items())
    np.testing.assert_allclose(read('hourly_weekday_weekend').groupby('is_weekend').mean_profile_percent.sum(),100,atol=1e-6)
    np.testing.assert_allclose(read('weekly_profile').profile_percent.sum(),100,atol=1e-6)
    cohort=read('longitudinal_cohort')
    assert cohort[[str(y) for y in range(2021,2027)]].ge(.9-1e-9).all().all()
    assert cohort.sensor_id.nunique()==metrics['cohorts']['longitudinal_n']
    assert read('historical_indices').query('year==2021').index_2021_100.iloc[0]==100
    assert read('modern_source_indices').query('year==2023').index_2023_100.iloc[0]==100
    changes=read('location_matched_changes')
    assert changes.paired_week_slots.ge(30).all()
    assert changes.matched_days.ge(changes.paired_week_slots*5).all()
    assert changes.matched_days.le(changes.candidate_matched_days).all()
    assert changes.bh_q_all_location_contrasts.between(0,1).all()
    catch=read('commercial_catchments')
    assert not catch.duplicated(['sensor_id','census_year','radius_m']).any()
    assert catch.area_km2.gt(0).all()
    assert np.isfinite(catch[['occupied_density','seats_density']]).all().all()
    stocks=read('commercial_citywide_stock_summary').set_index('census_year')
    for _,part in catch.groupby('radius_m'):
        allocated=part.groupby('census_year')[['occupied','vacant','seats']].sum()
        assert allocated.occupied.le(stocks.occupied_establishment_records).all()
        assert allocated.vacant.le(stocks.vacant_records).all()
        assert allocated.seats.le(stocks.total_seats).all()
    for name in ['unusual_days','unusual_hours']:
        anomalies=read(name)
        assert anomalies.reference_count.ge(8).all()
        assert pd.to_datetime(anomalies.observation_date).dt.year.between(2025,2026).all()
    clusters=read('cluster_hour_week_profiles').set_index('cluster')
    np.testing.assert_allclose(clusters.sum(axis=1),1,atol=1e-6)
    assert read('location_clusters').sensor_id.nunique()==metrics['clustering']['sites']
    if metrics['clustering']['selected_quality']['ward_agreement_ari']<.65:
        assert not read('location_clusters').classification_supported.any()
    ranks=read('monitored_location_ranks_2025')
    raw_reference=pd.read_parquet(ROOT/'data/processed/sensors.parquet').set_index('sensor_id')
    np.testing.assert_allclose(ranks.latitude,raw_reference.loc[ranks.sensor_id,'latitude'],atol=1e-7,rtol=0)
    np.testing.assert_allclose(ranks.longitude,raw_reference.loc[ranks.sensor_id,'longitude'],atol=1e-7,rtol=0)
    for name in metrics['chart_files']:
        assert (CHARTS/name).stat().st_size>1000
    for path in TABLES.glob('*.csv'):
        assert path.stat().st_size<500_000
    print('PASS: input fingerprints, profile normalization, cohorts, matched samples, FDR bounds, allocation accounting, anomaly references, clustering caveats, coordinate precision, charts and compact tables')


if __name__=='__main__':
    main()
