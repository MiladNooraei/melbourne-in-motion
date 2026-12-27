#!/usr/bin/env python3
"""Independent validation of the published Phase 4 data contracts and evidence."""
from __future__ import annotations
import gzip
import hashlib
import json
import math
import re
from pathlib import Path

import duckdb
import jsonschema
import numpy as np
import pandas as pd
from export_frontend import ROOT,OUT,DOCS,CONTRACTS,PROCESSED,read,source_inventory

CHECKS=[]


def check(name,condition=True):
    assert condition,name
    CHECKS.append(name)


def load_json(path):
    def invalid(value):
        raise ValueError(f'Non-JSON number {value} in {path}')
    return json.loads(path.read_text(),parse_constant=invalid)


def table(assets,key,name):
    packed=assets[key]['tables'][name]
    return pd.DataFrame(packed['rows'],columns=packed['columns'])


def agree(actual,expected,keys):
    expected=expected.copy()
    actual=actual[expected.columns].sort_values(keys).reset_index(drop=True)
    expected=expected.sort_values(keys).reset_index(drop=True)
    assert actual.shape==expected.shape,(actual.shape,expected.shape)
    for col in expected:
        left,right=actual[col],expected[col]
        if pd.api.types.is_numeric_dtype(right) and not pd.api.types.is_bool_dtype(right):
            np.testing.assert_allclose(pd.to_numeric(left).to_numpy(dtype=float),right.to_numpy(dtype=float),rtol=1e-9,atol=1e-6,equal_nan=True,err_msg=col)
        else:
            left=left.map(lambda x:None if pd.isna(x) else str(x))
            right=right.map(lambda x:None if pd.isna(x) else str(x))
            assert left.tolist()==right.tolist(),col


def contrast(a,b):
    def luminance(hex_color):
        channels=[int(hex_color[i:i+2],16)/255 for i in (1,3,5)]
        linear=[c/12.92 if c<=.04045 else ((c+.055)/1.055)**2.4 for c in channels]
        return .2126*linear[0]+.7152*linear[1]+.0722*linear[2]
    x,y=sorted([luminance(a),luminance(b)])
    return (y+.05)/(x+.05)


def validate():
    manifest=load_json(OUT/'manifest.json')
    schema=load_json(CONTRACTS/'frontend.schema.json')
    assets={}
    entries=manifest['assets']
    check('manifest schema version',manifest['schema_version']=='1.0.0')
    check('unique asset IDs',len({e['id'] for e in entries})==len(entries))
    for entry in entries:
        check(f"safe same-origin relative path: {entry['id']}",bool(re.fullmatch(r'[a-z0-9-]+\.[0-9a-f]{12}\.json',entry['path'])))
        path=OUT/entry['path']; data=path.read_bytes()
        check(f"hash / size: {entry['id']}",hashlib.sha256(data).hexdigest()==entry['sha256'] and len(data)==entry['bytes'])
        check(f"compression estimate: {entry['id']}",len(gzip.compress(data,mtime=0))==entry['gzip_estimate_bytes'])
        payload=load_json(path); jsonschema.Draft202012Validator(schema).validate(payload)
        assert payload['id']==entry['id']
        for name,t in payload['tables'].items():
            width=len(t['columns'])
            assert width==len(t['types'])==len(t['units'])==len(t['nullable'])
            assert len(t['rows'])==entry['row_counts'][name]
            for row in t['rows']:
                assert len(row)==width
                for value,kind,nullable in zip(row,t['types'],t['nullable']):
                    if value is None:
                        assert nullable
                    elif kind=='integer': assert isinstance(value,int) and not isinstance(value,bool)
                    elif kind=='number': assert isinstance(value,(int,float)) and not isinstance(value,bool) and math.isfinite(value)
                    elif kind=='boolean': assert isinstance(value,bool)
                    else: assert isinstance(value,str)
        assets[entry['id']]=payload
    check('all envelope schemas / row types / nulls valid')
    actual_files={p.name for p in OUT.glob('*.json')}
    check('no stale generated JSON',actual_files=={'manifest.json'}|{e['path'] for e in entries})
    total=(OUT/'manifest.json').stat().st_size+sum(e['bytes'] for e in entries)
    initial=(OUT/'manifest.json').stat().st_size+sum(e['bytes'] for e in entries if e['load']=='initial')
    check('initial budget arithmetic',initial==manifest['budgets']['initial_bytes'] and initial<1_000_000)
    check('total budget arithmetic',total==manifest['budgets']['total_bytes'] and total<10_000_000)
    check('only bootstrap preloaded',[e['id'] for e in entries if e['load']=='initial']==['bootstrap'])
    check('sixteen chart contracts',set(manifest['charts'])=={f'V{i:02}' for i in range(1,17)})
    for chart,definition in manifest['charts'].items():
        assert set(definition['assets']+definition.get('optional_assets',[]))<=set(assets)
        assert definition['fallback']
    check('chart dependencies and accessible fallback contracts resolve')
    check('all analytical source fingerprints unchanged',manifest['source_sha256']==source_inventory())
    metrics=load_json(DOCS/'eda_metrics.json')
    check('processed snapshots match approved EDA',metrics['processed_sha256']=={p.name:hashlib.sha256(p.read_bytes()).hexdigest() for p in PROCESSED.glob('*.parquet')})
    cohorts=assets['bootstrap']['parameters']['cohorts']
    for key,expected in [('longitudinal',metrics['cohorts']['longitudinal_ids']),('modern',metrics['modern_source_ids']),('contemporary',metrics['cohorts']['contemporary_ids'])]:
        assert set(cohorts[key]['sensor_ids'])==set(expected) and cohorts[key]['n']==len(expected)
    check('approved cohort IDs / sample sizes')
    direct=[('bootstrap','hourly','hourly_weekday_weekend',['is_weekend','hour']),
      ('rhythm-network','weekly','weekly_profile',['dow','hour']),('rhythm-network','weekday','daily_week_profile',['dow']),
      ('rhythm-network','monthly','monthly_profile_2025',['month']),('rhythm-network','seasons','seasonal_profile_2025',['season']),
      ('history','indices','historical_indices',['year']),('history','modern_indices','modern_source_indices',['year']),
      ('history','effects','location_matched_changes',['sensor_id','target_year','baseline_year']),
      ('history','change_intervals','matched_change_intervals',['target','baseline']),
      ('history','threshold_sensitivity','historical_threshold_sensitivity',['day_threshold','annual_threshold','year']),
      ('history','fixed_cohort_sensitivity','fixed_cohort_day_threshold_sensitivity',['day_threshold','year']),
      ('night','shares','nighttime_share_sensitivity',['definition','year']),
      ('night','night_of_week','night_of_week_profile',['definition','year','night_dow']),
      ('commercial','associations','commercial_associations',['radius_m','spatial_block_m','variable']),
      ('commercial','city_stocks','commercial_citywide_stock_summary',['census_year']),
      ('industry-detail','industry','commercial_industry_annual',['census_year','industry_code'])]
    for asset_id,name,source,keys in direct:
        expected=read(source)
        if asset_id=='history' and name=='effects':
            expected=expected.drop(columns='sensor_description')  # Name is joined from the shared bootstrap catalog.
        agree(table(assets,asset_id,name),expected,keys)
    agree(table(assets,'rhythm-locations','hourly'),read('location_hour_profiles_2025').drop(columns='sensor_description'),['sensor_id','is_weekend','hour'])
    check('direct exported statistics match all selected evidence tables')
    weekly=table(assets,'rhythm-locations','weekly')
    check('weekly location grid dimensions',len(weekly)==26*168 and not weekly.duplicated(['sensor_id','dow','hour']).any())
    np.testing.assert_allclose(weekly.groupby('sensor_id').profile_percent.sum(),100,atol=1e-6)
    agree(weekly.groupby(['dow','hour']).profile_percent.mean().reset_index(),read('weekly_profile'),['dow','hour'])
    check('derived 168-hour grids reproduce EDA network profile')
    history=assets['history']['parameters']
    sensitivity=table(assets,'history','threshold_sensitivity')
    for c in history['sensitivity_cohorts']:
        expected=sensitivity[sensitivity.day_threshold.eq(c['day_threshold'])&sensitivity.annual_threshold.eq(c['annual_threshold'])]
        assert expected.sensors.eq(c['n']).all() and c['n']==len(c['sensor_ids'])
    catalog=set(table(assets,'bootstrap','names').sensor_id)
    assert all(set(c['sensor_ids'])<=catalog for c in history['sensitivity_cohorts'])
    check('sensitivity membership / exposure agrees with nine EDA parameter pairs')
    locations=table(assets,'locations','locations')
    original=read('monitored_location_ranks_2025')
    agree(locations[original.columns],original,['sensor_id'])
    assert locations.geography_status.eq('current_reference_not_historical_proof').all()
    assert locations.geography_display_year.eq(2025).all()
    for key,payload in assets.items():
        if key!='locations':
            assert not any({'latitude','longitude','reference_latitude','reference_longitude'}&set(t['columns']) for t in payload['tables'].values())
    check('coordinates restricted to explicitly provisional 2025 location asset')
    hist=table(assets,'distributions','histograms'); exposures=table(assets,'distributions','exposures')
    totals=hist.groupby(['sensor_id','is_weekend']).days.sum().reset_index()
    joined=totals.merge(exposures,on=['sensor_id','is_weekend'],validate='one_to_one')
    check('observed distribution bins conserve eligible days',joined.days.eq(joined.eligible_days).all())
    night=table(assets,'night','location_nights')
    network=night.groupby(['definition','year','night_dow']).rate.mean().rename('mean_location_rate').reset_index()
    agree(network,read('night_of_week_profile').drop(columns='sensors'),['definition','year','night_dow'])
    pivot=night[night.year.eq(2025)&night.definition.eq('20–06')].pivot(index='sensor_id',columns='night_dow',values='rate')
    ratio=(pivot[[5,6]].mean(axis=1)/pivot[[1,2,3,4]].mean(axis=1)).median()
    check('evening-anchored Friday/Saturday effect reproduced',math.isclose(ratio,metrics['night']['friday_saturday_vs_mon_thu_median_rate_ratio_2025'],abs_tol=1e-8))
    check('night exposures present and positive',night.nights.gt(0).all())
    associations=table(assets,'commercial','associations')
    check('withheld spatial intervals remain null',associations[associations.spatial_block_m.eq(1000)][['ci_low','ci_high']].isna().all().all())
    catches=table(assets,'commercial','catchments_2025')
    agree(catches,read('commercial_catchments').query('census_year==2025').drop(columns='site_index'),['sensor_id','radius_m','census_year'])
    check('scatter cannot mix historical stocks with current movements',catches.census_year.eq(2025).all() and assets['commercial']['parameters']['scatter_year_locked']==2025)
    check('catchment keys do not fan out',not catches.duplicated(['sensor_id','census_year','radius_m']).any())
    detail=table(assets,'industry-detail','industry')
    check('four-character industry codes including vacancy preserved',detail.industry_code.str.fullmatch(r'\d{4}').all() and '0000' in set(detail.industry_code))
    grouped=table(assets,'commercial','composition_groups').groupby(['census_year','clue_small_area']).records.sum().reset_index()
    expected=read('commercial_small_area_annual')[['census_year','clue_small_area','clue_records']].rename(columns={'clue_records':'records'})
    agree(grouped,expected,['census_year','clue_small_area'])
    check('composition groups conserve annual area census records')
    scores=[]
    for year in [2025,2026]:
        payload=assets[f'anomalies-{year}']; part=table(assets,f'anomalies-{year}','scores')
        part['observation_date']=part.date_index.map(dict(enumerate(payload['parameters']['dates'])))
        assert part.observation_date.notna().all() and part.reference_count.ge(8).all()
        scores.append(part)
    scores=pd.concat(scores,ignore_index=True)
    original_scores=pd.read_parquet(ROOT/'data/analysis/daily_anomaly_scores.parquet')
    original_scores['observation_date']=original_scores.observation_date.dt.strftime('%Y-%m-%d')
    original_scores=original_scores[['sensor_id','observation_date','observed_hourly_rate','reference_median','robust_z','reference_count']]
    agree(scores[original_scores.columns],original_scores,['sensor_id','observation_date'])
    check('all daily anomaly values reproduce the saved Phase 3 score artifact')
    check('anomaly score row count',len(scores)==metrics['anomalies']['scored_sensor_days'])
    check('anomaly screening thresholds preserved',int(scores.robust_z.abs().gt(4).sum())==metrics['anomalies']['day_abs_z_over4'] and int(scores.robust_z.abs().gt(5).sum())==metrics['anomalies']['day_abs_z_over5'])
    expected=read('unusual_days').drop(columns='sensor_description')
    actual=scores.merge(expected[['sensor_id','observation_date']],on=['sensor_id','observation_date'],validate='one_to_one')[expected.columns]
    agree(actual,expected,['sensor_id','observation_date'])
    check('year inspector shards reproduce unusual-day evidence')
    for year in range(2021,2027):
        payload=assets[f'coverage-{year}']; cov=table(assets,f'coverage-{year}','coverage')
        assert set(cov.sensor_id)==set(cohorts['longitudinal']['sensor_ids'])
        assert cov.eligible_primary.eq(cov.completeness_ratio.ge(.95)&cov.status.ne('dst_excluded')).all()
        assert not {'pedestrian_count','recorded_total','pedestrian_total_observed'}&set(cov)
        n_dates=len(payload['parameters']['dates'])
        assert len(cov)==n_dates*10 and cov.date_index.between(0,n_dates-1).all()
    check('coverage shards retain missing/DST statuses without activity imputation')
    check('unsupported neighbourhood classification not exported',assets['methods']['parameters']['cluster_diagnostics']['robust_segmentation_supported'] is False and not any('cluster' in name for a in assets.values() for name in a['tables']))
    tokens=load_json(CONTRACTS/'design-tokens.json')['colors']
    contrasts=[]
    for surface in ['background','surface']:
        for color in ['text','mutedText','electricBlue','violet','amber','criticalOutline']:
            value=contrast(tokens[color],tokens[surface]); assert value>=4.5
            contrasts.append({'foreground':color,'background':surface,'contrast':round(value,3)})
    check('specified text / accent colors meet 4.5:1 on both dark surfaces')
    # Publication is now authorized. Keep the immutable evidence checks above and
    # validate the deployment boundary instead of rejecting any Pages workflow.
    pages_workflow=ROOT/'.github/workflows/pages.yml'
    workflow=pages_workflow.read_text() if pages_workflow.exists() else ''
    check('Pages deployment retains the locked static build boundary',
          (not workflow or all(fragment in workflow for fragment in [
              'branches: [main]', 'node-version-file: website/.nvmrc',
              'cache-dependency-path: website/package-lock.json', 'run: npm ci',
              'run: npm run build', 'path: website/dist',
              'uses: actions/configure-pages@', 'uses: actions/upload-pages-artifact@',
              'uses: actions/deploy-pages@']))
          and 'base: "/melbourne-in-motion/"' in (ROOT/'website/vite.config.ts').read_text())
    report={'status':'passed','checks':CHECKS,'check_count':len(CHECKS),'budgets':manifest['budgets'],
            'manifest_sha256':hashlib.sha256((OUT/'manifest.json').read_bytes()).hexdigest(),
            'contrast_checks':contrasts,'implementation_status':'Data and design contracts validated independently of runtime; Phase 5 browser/build results are in docs/implementation_review.md'}
    (DOCS/'frontend_validation.json').write_text(json.dumps(report,indent=2)+'\n')
    print(f"PASS {len(CHECKS)} frontend data / design-contract checks; initial {initial:,} bytes; total {total:,} bytes")
    return report


if __name__=='__main__':
    validate()
