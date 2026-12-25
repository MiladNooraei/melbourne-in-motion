#!/usr/bin/env python3
"""Export frozen Phase 3 evidence to compact versioned static chart assets.

No UI, npm install, network request, statistical refit or raw-file modification.
Run: .venv/bin/python scripts/export_frontend.py
"""
from __future__ import annotations
import gzip
import hashlib
import json
import math
import re
import subprocess
from pathlib import Path

import duckdb
import numpy as np
import pandas as pd
import jsonschema
from eda import select_cohort

ROOT=Path(__file__).resolve().parents[1]
OUT=ROOT/'website/public/data/v1'
TABLES=ROOT/'analysis/tables'
PROCESSED=ROOT/'data/processed'
DOCS=ROOT/'docs'
CONTRACTS=ROOT/'website/contracts'
VERSION='1.0.0'
ASSETS={}
SPECS={}
PERIOD={'start':'2021-01-01','end':'2026-12-23','comparison_window':'01-01 through 12-23 in every year; no Feb 29; DST transition days excluded'}
CURRENT={'start':'2025-01-01','end':'2025-12-31','basis':'complete ordinary 24-hour days'}
LIMITS=['Counts are pedestrian movements, not unique people or revenue.',
        'Purposive monitored-location cohort; not a citywide census.',
        'Missing values are null, never imputed pedestrian zeros.']
UNITS={
 'sensor_id':'sensor identifier','sensor_description':'source location name','name':'source location name',
 'year':'calendar year','census_year':'census year','month':'month 1–12','dow':'ISO weekday 1=Monday',
 'night_dow':'ISO weekday of evening date','hour':'Melbourne hour 0–23','is_weekend':'Saturday/Sunday clock-day indicator',
 'observation_date':'Melbourne local ISO date','date':'Melbourne local ISO date','date_index':'index into parameters.dates',
 'latitude':'WGS84 latitude degrees','longitude':'WGS84 longitude degrees',
 'geography_display_year':'permitted contemporary geographic display year','geography_status':'coordinate reliability category',
 'movements_per_hour':'mean movements per observed hour','median_movements_per_hour':'median of location mean hourly rates',
 'mean_location_rate':'equal-location mean movements per observed hour','observed_hourly_rate':'mean movements per observed hour',
 'reference_median':'nearby same-weekday reference median movements per hour',
 'profile_percent':'percent of location typical 168-hour profile','mean_profile_percent':'equal-location mean percent of typical 24-hour profile',
 'mean_location_night_share':'fraction of observed clock-day movements','relative_rate':'location-relative rate, annual profile=1',
 'normalized_rate':'location-relative daily rate, annual mean=1','mean':'mean location-relative seasonal rate','median':'median location-relative seasonal rate',
 'index_2021_100':'calendar-standardized index, 2021=100','index_2023_100':'calendar-standardized index, 2023=100',
 'index':'calendar-standardized index; see baseline_year','baseline_year':'reference year','target_year':'comparison year',
 'change_percent':'percent change in matched observed-hour rate','ci_low':'percent change','ci_high':'percent change',
 'block_signflip_p':'exploratory block sign-flip p-value','bh_q':'within-contrast BH q-value',
 'bh_q_all_location_contrasts':'BH q-value across 30 primary location/contrast tests',
 'sensors':'number of sensor locations','n':'sampled locations','spatial_blocks':'occupied spatial blocks',
 'observations':'eligible observations in this cell','complete_days':'complete ordinary sensor-days',
 'matched_days':'paired dates entering qualifying weekly slots','candidate_matched_days':'paired dates before the five-date slot rule',
 'paired_week_slots':'paired weekly slots with >=5 matched dates','reference_count':'nearby same-weekday reference observations',
 'day_threshold':'minimum daily completeness fraction','annual_threshold':'minimum eligible-date coverage fraction',
 'completeness_ratio':'observed/expected unambiguous hours','observed_hour_labels':'reported eligible hour labels',
 'status':'coverage status code; see parameters.status_codes','eligible_primary':'primary analysis date eligibility',
 'bin_index':'index into parameters.bin_edges','days':'observed sensor-days in histogram bin','eligible_days':'qualifying observed sensor-days',
 'normalizer':'location 2025 mean movements per observed hour',
 'night_rate':'mean movements/hour, clock hours 20–05','day_rate':'mean movements/hour, clock hours 06–19',
 'weekend_to_weekday_rate':'ratio of location weekend/weekday mean hourly rates',
 'radius_m':'maximum assignment radius, metres','spatial_block_m':'spatial resampling block width, metres',
 'area_km2':'estimated nonoverlapping catchment area, km²','occupied_density':'observed occupied CLUE records per estimated km²',
 'seats_density':'recorded seats per estimated catchment km²','occupied':'annual occupied establishment records',
 'vacant':'annual Vacant Space records','seats':'annual recorded seats',
 'retail':'annual retail establishment records','food':'annual accommodation/food establishment records',
 'retail_share':'fraction of occupied catchment records','food_share':'fraction of occupied catchment records',
 'vacancy_share':'fraction of all catchment CLUE records classified Vacant Space; not retail vacancy',
 'spearman_rho':'Spearman rank correlation','variable':'association predictor name','definition':'night window identifier',
 'clue_small_area':'supplied CLUE area name','category':'source-derived composition group',
 'records':'annual CLUE establishment records','industry_code':'four-character ANZSIC/CLUE code',
 'industry_description':'source industry description','establishments':'annual establishment records',
 'occupied_establishment_records':'annual occupied establishment records','vacant_records':'annual Vacant Space records',
 'clue_records':'annual CLUE establishment records, including Vacant Space',
 'retail_records':'annual ANZSIC 39–43 establishment records',
 'accommodation_food_records':'annual ANZSIC 44–45 establishment records',
 'indoor':'annual indoor seats','outdoor':'annual outdoor seats','total_seats':'annual indoor+outdoor seats',
 'robust_z':'log-scale robust residual score, not a calibrated p-value','median_z':'median location robust residual',
 'scored_sensors':'locations with a valid retrospective score','positive_candidates':'locations with score>4',
 'negative_candidates':'locations with score<-4','positive_fraction':'fraction of scored locations with score>4',
 'negative_fraction':'fraction of scored locations with score<-4','extreme_fraction':'larger positive/negative candidate fraction',
 'source':'source period identifier','recorded_zeros':'reported zero-valued hourly records','recorded_zero_fraction':'fraction of reported records with zero count',
 'post_pre_28day_change_percent':'percent change in weekday-standardized rate around Nov 1, descriptive only',
 'model_status':'baseline/coverage status; see parameters.status_codes',
}


def digest(path):
    with path.open('rb') as stream:
        return hashlib.file_digest(stream,'sha256').hexdigest()


def source_inventory():
    paths=list(TABLES.glob('*.csv'))+list(PROCESSED.glob('*.parquet'))+[
      DOCS/'eda_metrics.json',ROOT/'data/analysis/daily_anomaly_scores.parquet']
    return {str(p.relative_to(ROOT)):digest(p) for p in sorted(paths)}


def read(name):
    return pd.read_csv(TABLES/f'{name}.csv',dtype={'industry_code':'string'})


def cell(value):
    if value is None or value is pd.NA or value is pd.NaT:
        return None
    if isinstance(value,(np.bool_,bool)):
        return bool(value)
    if isinstance(value,(np.integer,int)):
        return int(value)
    if isinstance(value,(float,np.floating)):
        return round(float(value),8) if math.isfinite(value) else None
    if isinstance(value,(pd.Timestamp,np.datetime64)):
        return pd.Timestamp(value).strftime('%Y-%m-%d')
    return str(value)


def packed(frame,unit_overrides=None):
    overrides=unit_overrides or {}
    frame=frame.reset_index(drop=True)
    frame.columns=frame.columns.astype(str)
    columns=list(frame.columns)
    rows=[[cell(v) for v in row] for row in frame.itertuples(index=False,name=None)]
    types=[]; units=[]; nullable=[]
    for i,column in enumerate(columns):
        values=[r[i] for r in rows if r[i] is not None]
        if values and all(isinstance(v,bool) for v in values): kind='boolean'
        elif values and all(isinstance(v,int) and not isinstance(v,bool) for v in values): kind='integer'
        elif values and all(isinstance(v,(int,float)) and not isinstance(v,bool) for v in values): kind='number'
        elif values: kind='string'
        else: kind='number'
        types.append(kind)
        units.append(overrides.get(column,UNITS.get(column,'dimensionless' if kind in ('number','boolean') else 'count' if kind=='integer' else 'category / identifier')))
        nullable.append(any(r[i] is None for r in rows))
    return dict(columns=columns,types=types,units=units,nullable=nullable,rows=rows)


def asset(key,title,cohorts,period,aggregation,tables,*,uncertainty=None,limitations=None,parameters=None,
          load='chapter',chapters=(),sources=(),units=None):
    ASSETS[key]={'schema_version':VERSION,'id':key,
      'meta':{'title':title,'cohort_ids':list(cohorts),'period':period,'aggregation':aggregation,
              'uncertainty':uncertainty or {'kind':'descriptive_not_estimated'},
              'limitations':LIMITS+list(limitations or []),'source_refs':list(sources),
              'attribution':'Derived from City of Melbourne Open Data (Pedestrian Counting System and/or CLUE), accessed 2026-12-26; filtered and aggregated by Melbourne in Motion. CC BY per source portal; see methods.parameters.sources. No endorsement implied.',
              'time_zone':'Australia/Melbourne'},
      'tables':{name:packed(frame,(units or {}).get(name)) for name,frame in tables.items()},
      'parameters':parameters or {}}
    SPECS[key]={'load':load,'chapters':list(chapters)}


def evidence_assets(metrics,con,daily,stable):
    ids=metrics['cohorts']
    sensitivity_cohorts=[]
    for day in [.90,.95,1.]:
        for annual in [.80,.90,.95]:
            members,_=select_cohort(daily,stable.sensor_id,day,annual)
            sensitivity_cohorts.append({'day_threshold':day,'annual_threshold':annual,'sensor_ids':members,'n':len(members)})
    catalog_ids=set(ids['contemporary_ids'])|set(metrics['modern_source_ids'])|set(ids['longitudinal_ids'])
    for c in sensitivity_cohorts: catalog_ids.update(c['sensor_ids'])
    names=stable[stable.sensor_id.isin(catalog_ids)][['sensor_id','sensor_description']].sort_values('sensor_id')
    cohorts={
      'longitudinal':{'sensor_ids':ids['longitudinal_ids'],'n':len(ids['longitudinal_ids']),'years':[2021,2022,2023,2024,2025,2026],
                     'daily_threshold':.95,'annual_threshold':.90,'window':'Jan 1–Dec 23; no Feb 29 or DST transition day'},
      'modern':{'sensor_ids':metrics['modern_source_ids'],'n':len(metrics['modern_source_ids']),'years':[2023,2024,2025,2026],
                'daily_threshold':.95,'annual_threshold':.90,'window':'same matched calendar window'},
      'contemporary':{'sensor_ids':ids['contemporary_ids'],'n':len(ids['contemporary_ids']),'years':[2025],
                      'daily_threshold':1.,'annual_threshold':.90,'window':'full 2025, 363 ordinary days'},
    }
    primary=metrics['historical_intervals'][1]
    asset('bootstrap','Melbourne in Motion',['contemporary','longitudinal'],CURRENT,
      'Introductory 2025 equal-location profiles; names and approved cohort definitions.',
      {'hourly':read('hourly_weekday_weekend'),'names':names},load='initial',chapters=['intro','pulse'],
      sources=['analysis/tables/hourly_weekday_weekend.csv','docs/eda_metrics.json'],
      parameters={'name':'Melbourne in Motion','subtitle':'Discovering the Hidden Rhythm of a City','cohorts':cohorts,
                  'cutoff':'2026-12-23','intro_claims':{'weekday_peak_hour':metrics['temporal']['weekday_peak_hour'],
                    'weekend_crest_max_hour':metrics['temporal']['weekend_peak_hour'],
                    'matched_2026_2025_percent':primary['change_percent'],'conditional_95_interval':[primary['ci_low'],primary['ci_high']],
                    'comparison_cohort_id':'longitudinal','comparison_estimand':'matched observed-hour rate change, not index level',
                    'comparison_target_year':2026,'comparison_baseline_year':2025,'comparison_window':'Jan 1–Dec 23 in both years',
                    'caution':'Ten monitored locations; conditional temporal interval, not city-population inference.'}})
    ASSETS['bootstrap']['meta']['table_scopes']={'hourly':'contemporary, n=26',
      'names':'lookup catalog for all approved cohort/preset IDs; catalog size is not a chart sample size'}
    asset('rhythm-network','The typical monitored week',['contemporary'],CURRENT,
      'Per-location weekly/day-type means normalized before equal-location averaging.',
      {'weekly':read('weekly_profile'),'weekday':read('daily_week_profile'),'monthly':read('monthly_profile_2025'),
       'seasons':read('seasonal_profile_2025'),'cohort_sensitivity':read('contemporary_threshold_sensitivity')},
      sources=['analysis/tables/weekly_profile.csv','analysis/tables/daily_week_profile.csv'],chapters=['pulse'],
      limitations=['Monthly weekday composition is not standardized; season/causation is not established.'],
      parameters={'weekly_grid':{'x':'hour','y':'dow','z':'profile_percent','cells':168,'shape':[7,24],
                    'render':'stepped cells; no smoothing or interpolation','mesh_max_vertices':1344,'mesh_max_triangles':2016}})
    weekly=con.sql('SELECT * FROM frontend_weekly ORDER BY sensor_id,dow,hour').df()
    asset('rhythm-locations','Location-specific hourly and weekly profiles',['contemporary'],CURRENT,
      '2025 means on complete ordinary days; weekly normalization is per location.',
      {'hourly':read('location_hour_profiles_2025').drop(columns='sensor_description'),
       'weekly':weekly,'weekend_ratios':read('weekend_location_ratios')[['sensor_id','weekend_to_weekday_rate']]},
      chapters=['city','rhythms'],sources=['analysis/tables/location_hour_profiles_2025.csv','scripts/sql/frontend.sql'],
      units={'hourly':{'profile_percent':'percent of location typical 24-hour day-type profile'}},
      parameters={'year':2025,'day_types':['weekday','weekend'],'ranking_tie_break':'sensor_id ascending',
                  'weekend_ratios_are_descriptive':True})
    ranks=read('monitored_location_ranks_2025').sort_values('sensor_id')
    ranks['geography_status']='current_reference_not_historical_proof'
    ranks['geography_display_year']=2025
    asset('locations','Contemporary monitored point references',['contemporary'],CURRENT,
      'Reference coordinates and 2025 observed rates; no spatial interpolation.',{'locations':ranks},
      chapters=['city'],sources=['analysis/tables/monitored_location_ranks_2025.csv'],
      limitations=['Coordinates are current reference positions, not certified 2025/historical positions.',
                  'No coordinates may be used to animate historical relocation or infer citywide coverage.'],
      parameters={'geography_display_year':2025,'reference_snapshot_date':'2026-12-26',
                  'historical_geography_allowed':False,'basemap':'none; labeled local coordinate plane',
                  'projection':{'origin_latitude':-37.81,'origin_longitude':144.96,'metres_per_degree':111195,
                                'x':'(lon-144.96)*111195*cos(-37.81 degrees)','y':'(lat+37.81)*111195'},
                  'glyphs':'fixed-width stems/bars; height is movements/hour, not metres or pedestrian density'})
    local_index=read('location_calendar_indices').drop(columns=['sensor_description','latitude','longitude'])
    local_index=local_index.melt(id_vars='sensor_id',var_name='year',value_name='index_2021_100')
    local_index['year']=local_index.year.astype(int)
    modern_changes=read('modern_source_location_changes').drop(columns=['sensor_description','latitude','longitude'])
    asset('history','From rise to plateau',['longitudinal','modern'],PERIOD,
      'Index: fixed 2025 month×weekday weights, equal location weights. Changes: matched weekly-rate estimand.',
      {'indices':read('historical_indices'),'modern_indices':read('modern_source_indices'),
       'local_indices':local_index,'effects':read('location_matched_changes').drop(columns='sensor_description'),
       'modern_effects':modern_changes,'change_intervals':read('matched_change_intervals'),
       'modern_interval':pd.DataFrame([metrics['modern_source_comparison']]),
       'threshold_sensitivity':read('historical_threshold_sensitivity'),
       'fixed_cohort_sensitivity':read('fixed_cohort_day_threshold_sensitivity'),
       'boundary_review':read('source_boundary_review'),'recorded_zeros':read('source_zero_count_audit')},
      uncertainty={'indices':'no CI computed','sensitivity':'descriptive envelope, not CI',
                   'effects':'95% four-week block-bootstrap conditional temporal interval, 1500 draws',
                   'tests':'block sign-flip; primary BH across 30 comparisons; supplementary modern family separate'},
      parameters={'sensitivity_cohorts':sensitivity_cohorts,'supported_primary_contrasts':[[2025,2021],[2026,2025],[2026,2021]],
                  'modern_contrast':[2026,2023],'sensitivity_ci_available':False,'year_2026_is_partial':True,
                  'threshold_sensitivity_scope':'six-year longitudinal cohort only; modern mode has fixed 0.95 / 0.90 thresholds'},
      chapters=['plateau','rhythms'],sources=['analysis/tables/historical_indices.csv','analysis/tables/location_matched_changes.csv'],
      limitations=['Index and matched-change intervals are different estimands; never put these CIs on the index line.',
                  'Legacy/modern reporting and source changes limit 2021 benchmark interpretation.'])
    ASSETS['history']['meta']['table_scopes']={
      'indices':'longitudinal, n=10','local_indices':'longitudinal, n=10','effects':'longitudinal, n=10',
      'modern_indices':'modern, n=14','modern_effects':'modern, n=14','modern_interval':'modern, n=14',
      'change_intervals':'longitudinal, n=10','threshold_sensitivity':'parameter-specific cohort; membership in parameters',
      'fixed_cohort_sensitivity':'longitudinal, n=10','boundary_review':'longitudinal, n=10',
      'recorded_zeros':'all 113 observed canonical sensor IDs across source periods; reporting diagnostic, not a cohort comparison'}


def distributions(con):
    days=con.sql('SELECT * FROM frontend_histogram_days').df()
    max_value=math.ceil(float(days.relative_rate.max())*10)/10
    edges=np.linspace(0,max_value,41)
    rows=[]; exposures=[]
    for (sensor,weekend),part in days.groupby(['sensor_id','is_weekend']):
        counts,_=np.histogram(part.relative_rate,bins=edges)
        assert counts.sum()==len(part)
        for i,count in enumerate(counts): rows.append((sensor,weekend,i,int(count)))
        normalizer=days[days.sensor_id.eq(sensor)].observed_hourly_rate.mean()
        exposures.append((sensor,weekend,len(part),normalizer))
    asset('distributions','Observed day-to-day variability',['contemporary'],CURRENT,
      'Histogram of daily mean hourly rate / that location annual mean; complete days only.',
      {'histograms':pd.DataFrame(rows,columns=['sensor_id','is_weekend','bin_index','days']),
       'exposures':pd.DataFrame(exposures,columns=['sensor_id','is_weekend','eligible_days','normalizer'])},
      parameters={'bin_edges':edges.tolist(),'render':'stepped ridgeline histogram; no fitted probability density',
                  'normalization':'count in bin / eligible_days (or / bin width for explicitly labeled density)'},
      chapters=['rhythms'],sources=['scripts/sql/frontend.sql'],
      limitations=['Distribution describes reported days; it is not a predictive or population distribution.'])


def night(con,metrics):
    frames=[]
    definitions=[('20–06',20,6),('18–06',18,6),('22–04',22,4)]
    for label,start,end in definitions:
        query=f'''WITH anchored AS (
          SELECT sensor_id,observation_date-CASE WHEN hour<{end} THEN 1 ELSE 0 END AS night_date,
                 pedestrian_count FROM frontend_night_clock WHERE hour>={start} OR hour<{end}
        ), nights AS (
          SELECT sensor_id,night_date,count(*) AS hours,avg(pedestrian_count) AS rate
          FROM anchored WHERE year(night_date) BETWEEN 2021 AND 2026
            AND strftime(night_date,'%m-%d')<='12-22' AND strftime(night_date,'%m-%d')<>'02-29'
          GROUP BY ALL HAVING count(*)={24-start+end}
        ) SELECT sensor_id,year(night_date)::INTEGER AS year,isodow(night_date)::INTEGER AS night_dow,
                 avg(rate) AS rate,count(*) AS nights FROM nights GROUP BY ALL ORDER BY ALL'''
        frame=con.sql(query).df(); frame.insert(0,'definition',label); frames.append(frame)
    asset('night','Melbourne after dark',['longitudinal'],
      {'clock_share':'Jan 1–Dec 23 in each year, no Feb 29 or DST transition days',
       'anchored_nights':'Jan 1–Dec 22 evening date; required following morning must be observed','years':[2021,2022,2023,2024,2025,2026]},
      'Clock-day shares and evening-anchored hourly means are distinct estimands; equal location weights.',
      {'shares':read('nighttime_share_sensitivity'),'night_of_week':read('night_of_week_profile'),
       'location_nights':pd.concat(frames,ignore_index=True)},
      parameters={'definitions':[{'id':a,'start_hour':b,'end_hour_exclusive':c,'required_hours':24-b+c} for a,b,c in definitions],
                  'friday_saturday_vs_mon_thu_median_location_ratio_2025':metrics['night']['friday_saturday_vs_mon_thu_median_rate_ratio_2025'],
                  'anchor_rule':'Hours before end_hour belong to preceding evening date'},
      units={'location_nights':{'rate':'mean movements per fully observed night hour','nights':'fully observed anchored sensor-nights'}},
      chapters=['night'],sources=['analysis/tables/nighttime_share_sensitivity.csv','analysis/tables/night_of_week_profile.csv','scripts/sql/frontend.sql'],
      limitations=['Not a financial measure of the nighttime economy. No CI was computed for these descriptive shares/rates.'])


def commercial(metrics):
    small=read('commercial_small_area_annual')
    seats=read('seating_small_area_annual')
    piv=seats.pivot_table(index=['census_year','clue_small_area'],columns='seating_type',values='seats',aggfunc='sum').reset_index()
    area=small.merge(piv,on=['census_year','clue_small_area'],validate='one_to_one')
    area['total_seats']=area.indoor+area.outdoor
    groups=[]
    for r in small.itertuples(index=False):
        values={'retail':r.retail_records,'accommodation_food':r.accommodation_food_records,
                'other_occupied':r.occupied_establishment_records-r.retail_records-r.accommodation_food_records,
                'vacant_space':r.vacant_records}
        for category,count in values.items(): groups.append((r.census_year,r.clue_small_area,category,count))
    associations=read('commercial_associations')
    asset('commercial','Movement and commercial context',['contemporary'],
      {'scatter_year':2025,'stock_years':[2021,2022,2023,2024,2025]},
      'Stock snapshots by CLUE area; 2025 nearest-sensor allocation with each inventory row counted once per radius.',
      {'catchments_2025':read('commercial_catchments').query('census_year==2025').drop(columns='site_index'),
       'associations':associations,'city_stocks':read('commercial_citywide_stock_summary'),
       'area_stocks':area,'composition_groups':pd.DataFrame(groups,columns=['census_year','clue_small_area','category','records'])},
      uncertainty={'associations':'500m/1km spatial block-bootstrap, 1200 draws; CI null below six blocks or ten sites',
                   'stocks':'source census records; no sampling CI provided'},
      units={'associations':{'ci_low':'Spearman rank correlation','ci_high':'Spearman rank correlation'}},
      parameters={'scatter_year_locked':2025,'radii_m':[150,250,400],'spatial_blocks_m':[500,1000],
                  'spatial_model':metrics['commercial_model'],'allocation':'single nearest eligible sensor, ties to lowest sensor_id',
                  'density_area':'10m integration grid of capped Voronoi catchment; no municipal boundary clipping',
                  'composition_definitions':{'retail':"industry_code '3900'–'4399'",'accommodation_food':"'4400'–'4599'",
                    'vacant_space':"'0000'; not an industry or retail vacancy rate",'other_occupied':'all other occupied source classifications'}},
      chapters=['commercial'],sources=['analysis/tables/commercial_associations.csv','analysis/tables/commercial_catchments.csv',
                    'analysis/tables/commercial_citywide_stock_summary.csv'],
      limitations=['Exploratory association, not causation, profit potential, occupancy or revenue.',
                  'Five 1km blocks are insufficient for the selected CI rule.',
                  'Current reference positions and unclipped inventory catchments limit spatial interpretation.'])
    ASSETS['commercial']['meta']['table_scopes']={
      'catchments_2025':'2025 contemporary 26-location reference cross-section',
      'associations':'2025 cross-section, n/blocks vary by predictor and are included per row',
      'city_stocks':'entire published CLUE reporting area, annual record totals; not the sensor cohort',
      'area_stocks':'supplied CLUE small areas, all source inventory rows',
      'composition_groups':'same annual CLUE area inventory; counts include explicitly labeled Vacant Space'}
    detail=read('commercial_industry_annual')
    assert detail.industry_code.str.fullmatch(r'\d{4}').all()
    asset('industry-detail','Source industry classification detail',[],{'years':[2021,2022,2023,2024,2025]},
      'Source ANZSIC/CLUE four-character codes, annual counts; 0000 remains Vacant Space.',{'industry':detail},
      parameters={'vacant_code':'0000','ranking':'fixed categories across years; never imply enterprise births/deaths',
                  'geographic_scope':'entire reported CLUE area only; no small-area detail by individual code is exported'},
      load='on-demand',chapters=['commercial'],sources=['analysis/tables/commercial_industry_annual.csv'])


def anomalies(metrics,con):
    scores=pd.read_parquet(ROOT/'data/analysis/daily_anomaly_scores.parquet')
    assert len(scores)==metrics['anomalies']['scored_sensor_days']
    assert not scores.duplicated(['sensor_id','observation_date']).any()
    assert scores.completeness_ratio.eq(1).all() and scores.reference_count.ge(8).all()
    assert scores.reference_median.ge(20).all()
    scores['positive']=scores.robust_z.gt(4); scores['negative']=scores.robust_z.lt(-4)
    network=scores.groupby('observation_date').agg(scored_sensors=('sensor_id','nunique'),positive_candidates=('positive','sum'),
      negative_candidates=('negative','sum'),median_z=('robust_z','median')).reset_index()
    network['positive_fraction']=network.positive_candidates/network.scored_sensors
    network['negative_fraction']=network.negative_candidates/network.scored_sensors
    network['extreme_fraction']=network[['positive_fraction','negative_fraction']].max(axis=1)
    calendar=pd.DataFrame({'observation_date':pd.date_range('2025-01-01','2026-12-23')})
    network=calendar.merge(network,on='observation_date',how='left')
    for col in ['scored_sensors','positive_candidates','negative_candidates']:
        network[col]=network[col].astype('Int64')
    network['model_status']=np.where(network.scored_sensors.ge(10).fillna(False),'scored_network','insufficient_or_excluded')
    cols=['median_z','positive_fraction','negative_fraction','extreme_fraction']
    network.loc[network.model_status.ne('scored_network'),cols]=np.nan
    asset('anomaly-network','Days outside the usual rhythm',['contemporary'],{'start':'2025-01-01','end':'2026-12-23'},
      'Retrospective local weekday baseline; calendar masks unsupported network scores; no event attribution.',
      {'calendar':network,'top_network_days':read('unusual_network_days'),
       'top_sensor_days':read('unusual_days').drop(columns='sensor_description'),
       'top_sensor_hours':read('unusual_hours').drop(columns='sensor_description'),
       'reporting_review':read('anomaly_reporting_review')},
      uncertainty={'kind':'screening_not_calibrated_significance','thresholds':[4,5]},
      parameters={'model':metrics['anomalies'],'min_network_sensors':10,'reference_window_days':84,'excluded_near_days':7,
                  'min_references':8,'log_mad_floor':.05,'top_hour_scope':'40 greatest absolute residuals, not complete hourly history'},
      chapters=['extraordinary'],sources=['data/analysis/daily_anomaly_scores.parquet','analysis/tables/unusual_network_days.csv'],
      limitations=['No verified event labels. Weather, holidays, calendar effects and device faults are unresolved.'])
    for year in [2025,2026]:
        part=scores[scores.year.eq(year)].copy()
        dates=sorted(part.observation_date.dt.strftime('%Y-%m-%d').unique())
        lookup={date:i for i,date in enumerate(dates)}
        part['date_index']=part.observation_date.dt.strftime('%Y-%m-%d').map(lookup)
        frame=part[['sensor_id','date_index','observed_hourly_rate','reference_median','robust_z','reference_count']].sort_values(['date_index','sensor_id'])
        asset(f'anomalies-{year}',f'{year} daily anomaly inspector',['contemporary'],
          {'start':dates[0],'end':dates[-1],'year':year},'One scored complete sensor-day, no raw hourly records.',{'scores':frame},
          uncertainty={'kind':'screening_only'},parameters={'dates':dates,'eligible_observed_hours':24},
          load='on-demand',chapters=['extraordinary'],sources=['data/analysis/daily_anomaly_scores.parquet'])


def coverage(con,metrics):
    ids=metrics['cohorts']['longitudinal_ids']
    source=con.sql('SELECT * FROM completeness').df()
    for year in range(2021,2027):
        dates=pd.date_range(f'{year}-01-01',f'{year}-12-23')
        dates=dates[dates.strftime('%m-%d')!='02-29']
        grid=pd.MultiIndex.from_product([ids,dates],names=['sensor_id','observation_date']).to_frame(index=False)
        frame=grid.merge(source,on=['sensor_id','observation_date'],how='left',validate='one_to_one')
        frame['status']='outside_observed_span'
        present=frame.completeness_ratio.notna()
        frame.loc[present,'status']='incomplete'
        frame.loc[present&frame.completeness_ratio.eq(1),'status']='complete'
        frame.loc[present&frame.no_eligible_observations.eq(True),'status']='no_eligible_observations'
        frame.loc[present&(frame.has_ambiguous_hour.eq(True)|frame.has_nonexistent_hour.eq(True)),'status']='dst_excluded'
        frame['eligible_primary']=present&frame.completeness_ratio.ge(.95)&frame.status.ne('dst_excluded')
        lookup={str(d.date()):i for i,d in enumerate(dates)}
        frame['date_index']=frame.observation_date.dt.strftime('%Y-%m-%d').map(lookup)
        output=frame[['sensor_id','date_index','completeness_ratio','observed_hour_labels','status','eligible_primary']]
        asset(f'coverage-{year}',f'{year} matched-window observation coverage',['longitudinal'],
          {'start':f'{year}-01-01','end':f'{year}-12-23','year':year},
          'Observed-span completeness joined to full matched calendar; absence is not movement zero.',{'coverage':output},
          parameters={'dates':[str(d.date()) for d in dates],'status_codes':['outside_observed_span','incomplete','complete','no_eligible_observations','dst_excluded'],
                      'eligibility_threshold':.95,'no_activity_values_in_this_asset':True},
          load='on-demand',chapters=['methods','intro'],sources=['data/processed/sensor_daily_completeness.parquet'])


CHARTS={
 'V01':{'chapter':'pulse','assets':['bootstrap'],'optional_assets':['rhythm-locations'],'fallback':'linear hourly plot and table'},
 'V02':{'chapter':'pulse','assets':['rhythm-network'],'optional_assets':['rhythm-locations'],'fallback':'weekday/hour table'},
 'V03':{'chapter':'pulse','assets':['rhythm-network'],'optional_assets':['rhythm-locations'],'fallback':'V02 heatmap and table'},
 'V04':{'chapter':'city','assets':['locations','rhythm-locations'],'fallback':'2D monitored-point plot and ranked table'},
 'V05':{'chapter':'city','assets':['locations','rhythm-locations'],'fallback':'manual hour selector and ordered table'},
 'V06':{'chapter':'plateau','assets':['history'],'fallback':'indexed line table'},
 'V07':{'chapter':'plateau','assets':['history'],'fallback':'effect/interval/sample-size table'},
 'V08':{'chapter':'rhythms','assets':['history','rhythm-locations'],'fallback':'paired location tables'},
 'V09':{'chapter':'rhythms','assets':['distributions'],'fallback':'binned frequency table'},
 'V10':{'chapter':'night','assets':['night'],'fallback':'evening-anchored weekday rate table'},
 'V11':{'chapter':'night','assets':['night'],'fallback':'year/definition/share table'},
 'V12':{'chapter':'commercial','assets':['commercial','locations'],'fallback':'catchment and correlation table'},
 'V13':{'chapter':'commercial','assets':['commercial'],'optional_assets':['industry-detail'],'fallback':'industry record counts table'},
 'V14':{'chapter':'commercial','assets':['commercial'],'fallback':'annual indoor/outdoor capacity table'},
 'V15':{'chapter':'extraordinary','assets':['anomaly-network'],'optional_assets':['anomalies-2025','anomalies-2026'],'fallback':'date and sensor score tables'},
 'V16':{'chapter':'methods','assets':[],'optional_assets':[f'coverage-{y}' for y in range(2021,2027)],'fallback':'date/status/coverage table'},
}


def methods(metrics):
    asset('methods','Methodology and source attribution',[],PERIOD,'Methodological context, not new model predictions.',{},
      parameters={'sources':[
       {'publisher':'City of Melbourne','dataset':'Pedestrian Counting System (counts per hour)',
        'url':'https://data.melbourne.vic.gov.au/explore/dataset/pedestrian-counting-system-monthly-counts-per-hour/',
        'licence':'CC BY per portal; pedestrian metadata links CC BY 4.0','accessed':'2026-12-26'},
       {'publisher':'City of Melbourne','dataset':'Pedestrian sensor locations',
        'url':'https://data.melbourne.vic.gov.au/explore/dataset/pedestrian-counting-system-sensor-locations/',
        'licence':'CC BY per portal','accessed':'2026-12-26'},
       {'publisher':'City of Melbourne','dataset':'CLUE establishments',
        'url':'https://data.melbourne.vic.gov.au/explore/dataset/business-establishments-with-address-and-industry-classification/',
        'licence':'CC BY per portal','accessed':'2026-12-26'},
       {'publisher':'City of Melbourne','dataset':'CLUE café, restaurant and bistro seating',
        'url':'https://data.melbourne.vic.gov.au/explore/dataset/cafes-and-restaurants-with-seating-capacity/',
        'licence':'CC BY per portal','accessed':'2026-12-26'}],
       'attribution':'Source: City of Melbourne Open Data, Pedestrian Counting System and CLUE; accessed 26 December 2026. Melbourne in Motion transformations include cleaning, filtering, normalization and aggregation. No publisher endorsement is implied.',
       'weather':'deferred; no weather data integrated','cluster_diagnostics':metrics['clustering'],
       'commercial_model':metrics['commercial_model'],'quality_context':{'raw_and_cleaned_inputs_unchanged':True,
         'unmatched_sensor_ids_excluded_from_display_cohorts':13,'all_observed_sensor_ids':113,
         'ambiguous_hours_excluded_from_comparative_days':True,'confidence_intervals_are_population_intervals':False}},
      load='on-demand',chapters=['methods'],sources=['docs/eda_methods.md','docs/data_sources.md'])


def write_assets(inputs,metrics):
    OUT.mkdir(parents=True,exist_ok=True)
    schema=json.loads((CONTRACTS/'frontend.schema.json').read_text())
    old=json.loads((OUT/'manifest.json').read_text()) if (OUT/'manifest.json').exists() else None
    entries=[]
    for key,payload in ASSETS.items():
        jsonschema.Draft202012Validator(schema).validate(payload)
        data=json.dumps(payload,ensure_ascii=False,separators=(',',':'),allow_nan=False).encode()
        sha=hashlib.sha256(data).hexdigest()
        name=f'{key}.{sha[:12]}.json'
        (OUT/name).write_bytes(data)
        entries.append({'id':key,'path':name,'bytes':len(data),'gzip_estimate_bytes':len(gzip.compress(data,mtime=0)),
          'sha256':sha,**SPECS[key],'row_counts':{k:len(t['rows']) for k,t in payload['tables'].items()}})
    evidence_commit=subprocess.check_output(['git','log','-1','--format=%H','--','docs/eda_metrics.json'],cwd=ROOT,text=True).strip()
    manifest={'schema_version':VERSION,'project':'Melbourne in Motion','subtitle':'Discovering the Hidden Rhythm of a City',
      'analytical_evidence_commit':evidence_commit,'analytical_run':metrics['run_time'],'assets':entries,'charts':CHARTS,
      'source_sha256':inputs,'exporter_sha256':digest(Path(__file__)),
      'export_sql_sha256':digest(Path(__file__).parent/'sql/frontend.sql'),
      'budgets':{'initial_bytes':0,'total_bytes':0,'initial_limit_bytes':1000000,'total_limit_bytes':10000000},
      'transport':{'all_urls_relative_to_manifest':True,'external_runtime_data_dependencies':False,
                   'gzip_sizes_are_estimates_only':True,'uncompressed_utf8_budget':True},
      'load_policy':'Only bootstrap is initial. Chapter assets load on relevant viewport entry. Optional/year assets load on explicit selection; never prefetch every shard.'}
    for _ in range(10):
        data=json.dumps(manifest,ensure_ascii=False,separators=(',',':'),allow_nan=False).encode()
        initial=len(data)+sum(e['bytes'] for e in entries if e['load']=='initial')
        total=len(data)+sum(e['bytes'] for e in entries)
        if (initial,total)==(manifest['budgets']['initial_bytes'],manifest['budgets']['total_bytes']): break
        manifest['budgets']['initial_bytes']=initial; manifest['budgets']['total_bytes']=total
    data=json.dumps(manifest,ensure_ascii=False,separators=(',',':'),allow_nan=False).encode()
    assert len(data)+sum(e['bytes'] for e in entries)==manifest['budgets']['total_bytes']
    assert initial<1000000 and total<10000000
    (OUT/'manifest.json').write_bytes(data)
    # Remove only previous manifest-owned files, and only after verifying their hash.
    # This namespace contains generated data, not hand-authored assets or originals.
    retained={e['path'] for e in entries}
    for item in (old or {}).get('assets',[]):
        name=item['path']
        if name not in retained and re.fullmatch(r'[a-z0-9-]+\.[0-9a-f]{12}\.json',name):
            path=OUT/name
            if path.exists():
                assert digest(path)==item['sha256'],'Refusing to remove an edited generated asset'
                path.unlink()
    return manifest


def dictionary(manifest):
    lines=['# Frontend data dictionary — Phase 4','',
      'Generated by `scripts/export_frontend.py`; contract version 1.0.0. All paths below are relative to `website/public/data/v1/`. The assets contain chart aggregates, not a browser copy of the hourly database.','',
      '## Transport and limits','',f"Initial uncompressed data: **{manifest['budgets']['initial_bytes']:,} bytes**. Total uncompressed data, including all optional/year shards and manifest: **{manifest['budgets']['total_bytes']:,} bytes**. Limits: 1,000,000 / 10,000,000 bytes. No exception is needed. These are data-only budgets; JavaScript, HTML, CSS and fonts have separate targets in frontend_architecture.md.",'',
      '`manifest.json` maps stable asset IDs to content-hashed filenames, byte counts, SHA-256 and loading policy. Assets must be resolved relative to the manifest URL, including the GitHub Pages repository base. Compression estimates are diagnostic; `.gz` serving is not assumed. Initial requests: manifest + bootstrap only.','',
      '## Shared contract','',
      'Each asset has `schema_version`, `id`, `meta`, `tables`, `parameters`. Metadata declares period, cohort IDs, units/aggregation, uncertainty and limitations. Each table contains aligned `columns`, `types`, `units`, `nullable`, and positional `rows`. Columns are ordered; use header lookup, never hard-coded guessed positions. Dates are ISO local dates in Australia/Melbourne. No NaN/Infinity is legal JSON; null means unavailable/not applicable/withheld and is not zero.','',
      'Tabular floating values are rounded to eight decimal places for serialization (at most 0.000000005 decimal rounding error); parameters may retain original source precision. Identifiers and counts stay integers or source strings. Industry codes remain four-character strings. Coordinate precision is preserved; positions are still provisional. Nullable lists describe this frozen snapshot, not a guarantee about every future release. Schema changes require a version increment.','',
      'JSON Schema: `website/contracts/frontend.schema.json`. TypeScript contract: `website/contracts/data.ts`. The Python validator additionally checks row widths/types, domains, sample accounting, full input fingerprints and source agreement.','',
      '## Cohorts and supported filters','',
      '- `longitudinal`: ten fixed locations, 2021–2026, Jan 1–Dec 23; ≥95% daily and ≥90% annual eligibility.',
      '- `modern`: fourteen fixed locations, 2023–2026 under the same matched-period thresholds.',
      '- `contemporary`: twenty-six locations, full 2025 complete ordinary days, ≥90% annual day eligibility.',
      '- History exposes nine precomputed threshold pairs for the six-year mode only and their actual membership. Sensitivity has no CI; modern mode keeps fixed 0.95/0.90 thresholds. Primary matched effects support only [2025,2021], [2026,2025], [2026,2021]; the modern family supports [2026,2023]. Local annual historical traces are primary ten-location data only.',
      '- Temporal/geographic day-type profiles and ranks are 2025 only. Map coordinates are never historical positions; no historical map year control is supported.',
      '- Night definitions are 20–06, 18–06, 22–04. Evening-anchored location/weekday rates and cohort-level clock-day shares are distinct. Individual annual shares are not exported.',
      '- Commercial scatter is locked to 2025. Broad CLUE stocks/composition independently support 2021–2025 and small areas; individual-code detail is citywide only. Radius choices 150/250/400m are uniquely allocated catchments, not overlapping buffer sums.',
      '- Anomaly calendars support 2025 and partial 2026. Year score shards load on demand. Coverage shards show the ten-location matched window, not a complete network activity census.','',
      '## Chart-to-asset dependencies','', '| View | Chapter | Required assets | Optional assets | 2D / accessible fallback |','|---|---|---|---|---|']
    for view,definition in CHARTS.items():
        lines.append(f"| {view} | {definition['chapter']} | {', '.join(definition['assets']) or 'none'} | {', '.join(definition.get('optional_assets',[])) or 'none'} | {definition['fallback']} |")
    lines += ['', '## Asset inventory','', '| ID | Loading | Bytes | Gzip estimate | Tables / rows |','|---|---|---:|---:|---|']
    for entry in manifest['assets']:
        lines.append(f"| {entry['id']} | {entry['load']} | {entry['bytes']:,} | {entry['gzip_estimate_bytes']:,} | "+', '.join(f"{k}: {v:,}" for k,v in entry['row_counts'].items())+' |')
    lines += ['', '## Final schemas and semantics','']
    for key,payload in ASSETS.items():
        lines += [f'### {key}','',payload['meta']['aggregation'],'',
                  'Period: `'+json.dumps(payload['meta']['period'],ensure_ascii=False)+'`. Cohorts: '+(', '.join(payload['meta']['cohort_ids']) or 'source inventory / methodology')+'.', '',
                  'Uncertainty: `'+json.dumps(payload['meta']['uncertainty'])+'`.','']
        for name,t in payload['tables'].items():
            scope=payload['meta'].get('table_scopes',{}).get(name)
            lines += [f'**{name}** — {len(t["rows"]):,} rows.','']
            if scope: lines += [f'Table-specific scope: {scope}.','']
            lines += ['| Field | Type | Unit | Null present |','|---|---|---|---|']
            for col,kind,unit,nullable in zip(t['columns'],t['types'],t['units'],t['nullable']):
                lines.append(f'| {col} | {kind} | {unit} | {nullable} |')
            lines+=['']
    lines += ['## Interpretation traps the frontend must prevent','',
      '- A conditional block interval is not a city-population interval. Index lines, threshold envelopes and matched-change intervals cannot share an unlabeled band.',
      '- `rate`, `share`, `profile_percent`, `density`, and `index` use different denominators. Unit switches must change titles, axis labels, descriptions and downloadable tables together.',
      '- A histogram zero is an empty bin among observed days; coverage zero is no observations. Neither means an unobserved day had zero pedestrians.',
      '- Null commercial CIs at 1km are withheld for insufficient blocks, not zero-width intervals. Null shares can have an empty inventory denominator.',
      '- Anomaly `reference_median` is in movements/hour but the residual is standardized on log(1+rate). It is not a count of standard deviations under a calibrated normal model.',
      '- `classification_supported=False` remains visible in methodology; numeric cluster assignments are deliberately not exported for neighbourhood coloring.',
      '- Source links are attribution hyperlinks, not runtime API dependencies. No raw establishment rows, personal trajectories or inferred unique visitors are shipped.','']
    (DOCS/'frontend_data_dictionary.md').write_text('\n'.join(lines))


def main():
    inputs=source_inventory()
    metrics=json.loads((DOCS/'eda_metrics.json').read_text())
    assert {p.name:digest(p) for p in PROCESSED.glob('*.parquet')}==metrics['processed_sha256']
    con=duckdb.connect(); con.execute("SET TimeZone='UTC'"); con.execute('SET threads=1')
    con.execute((ROOT/'scripts/sql/eda.sql').read_text().format(processed=PROCESSED.as_posix()))
    con.register('contemporary_ids',pd.DataFrame({'sensor_id':metrics['cohorts']['contemporary_ids']}))
    con.register('long_ids',pd.DataFrame({'sensor_id':metrics['cohorts']['longitudinal_ids']}))
    con.execute((ROOT/'scripts/sql/frontend.sql').read_text())
    daily=con.sql('SELECT * FROM daily').df(); stable=con.sql('SELECT * FROM stable_locations').df()
    evidence_assets(metrics,con,daily,stable); distributions(con); night(con,metrics)
    commercial(metrics); anomalies(metrics,con); coverage(con,metrics); methods(metrics)
    assert inputs==source_inventory(),'Analytical input changed during export'
    manifest=write_assets(inputs,metrics); dictionary(manifest)
    con.close()
    print(json.dumps({'assets':len(manifest['assets']),'budgets':manifest['budgets']},indent=2))


if __name__=='__main__':
    main()
