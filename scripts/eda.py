#!/usr/bin/env python3
"""Reproducible Phase 3 EDA on immutable Phase 2 Parquet. No network calls.

Tables: analysis/tables (small CSVs); charts: analysis/charts (local PNGs).
Intermediate feature arrays/tables: data/analysis (ignored by Git).
Run .venv/bin/python scripts/eda.py. Seed=2026 throughout.
"""
from __future__ import annotations

import hashlib
import json
import os
from datetime import datetime
from pathlib import Path
from zoneinfo import ZoneInfo

ROOT = Path(__file__).resolve().parents[1]
os.environ.setdefault('MPLCONFIGDIR',str(ROOT/'.mplconfig'))
os.environ.setdefault('OMP_NUM_THREADS','2')
import matplotlib
matplotlib.use('Agg')
import matplotlib.pyplot as plt
import numpy as np
import pandas as pd
import duckdb
import scipy
from scipy import stats
from scipy.spatial import cKDTree
import sklearn
from sklearn.cluster import KMeans, AgglomerativeClustering
from sklearn.decomposition import PCA
from sklearn.metrics import silhouette_score, adjusted_rand_score, davies_bouldin_score, r2_score
from sklearn.model_selection import GroupKFold, cross_val_predict
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import StandardScaler
from sklearn.linear_model import Ridge
from threadpoolctl import threadpool_limits

PROCESSED=ROOT/'data/processed'
TABLES=ROOT/'analysis/tables'
CHARTS=ROOT/'analysis/charts'
INTERMEDIATE=ROOT/'data/analysis'
DOCS=ROOT/'docs'
SEED=2026
RNG=np.random.default_rng(SEED)
METRICS={}
plt.rcParams.update({'figure.dpi':140,'axes.spines.top':False,'axes.spines.right':False,
                     'axes.titlesize':12,'font.size':9,'savefig.bbox':'tight'})


def save_table(name,frame):
    path=TABLES/f'{name}.csv'
    frame.to_csv(path,index=False,float_format='%.10g')
    assert path.stat().st_size<500_000, f'Summary unexpectedly large: {name}'
    return frame


def chart(name):
    plt.savefig(CHARTS/f'{name}.png')
    plt.close()


def matched_window(frame):
    return frame.month_day.le('12-23') & frame.month_day.ne('02-29')


def calendar_denominators():
    calendar=pd.DataFrame({'observation_date':pd.date_range('2021-01-01','2026-12-23')})
    calendar['year']=calendar.observation_date.dt.year
    calendar['month_day']=calendar.observation_date.dt.strftime('%m-%d')
    # Actual DST dates, computed from IANA timezone offset changes, not inferred
    # from whether a sensor happened to report a transition hour.
    zone=ZoneInfo('Australia/Melbourne')
    ordinary=[]
    for dt in calendar.observation_date:
        a=dt.to_pydatetime().replace(tzinfo=zone)
        b=(dt+pd.Timedelta(days=1)).to_pydatetime().replace(tzinfo=zone)
        ordinary.append(a.utcoffset()==b.utcoffset())
    calendar['ordinary']=ordinary
    return calendar[calendar.ordinary & matched_window(calendar)]


def select_cohort(daily, stable_ids, day_threshold=.95, annual_threshold=.90, years=tuple(range(2021,2027))):
    den=calendar_denominators().groupby('year').size().reindex(years)
    selected=daily[daily.sensor_id.isin(stable_ids) & daily.completeness_ratio.ge(day_threshold) & matched_window(daily)]
    cov=selected.groupby(['sensor_id','year']).size().unstack('year').reindex(columns=years).fillna(0)
    cov=cov.div(den,axis=1)
    ids=cov.index[cov.min(axis=1).ge(annual_threshold)].tolist()
    return ids,cov


def normalized_indices(daily, ids, threshold, years=tuple(range(2021,2027))):
    data=daily[daily.sensor_id.isin(ids)&daily.completeness_ratio.ge(threshold)&matched_window(daily)].copy()
    cells=data.groupby(['sensor_id','year','month','dow']).observed_hourly_rate.mean().unstack('year').reindex(columns=years).dropna()
    # Fixed 2025 month x weekday weights; require the same available cells in all years.
    ref=calendar_denominators()
    ref=ref[ref.year.eq(2025)].copy()
    ref['month']=ref.observation_date.dt.month
    ref['dow']=ref.observation_date.dt.day_of_week+1
    weights=ref.groupby(['month','dow']).size()
    joined=cells.join(weights.rename('weight'),on=['month','dow'])
    rates=joined.drop(columns='weight').mul(joined.weight,axis=0).groupby('sensor_id').sum().div(joined.groupby('sensor_id').weight.sum(),axis=0)
    indices=rates.div(rates[years[0]],axis=0)*100
    return indices,rates


def block_samples(n, draws=1500, block=4):
    starts=RNG.integers(0,n,size=(draws,int(np.ceil(n/block))))
    return ((starts[:,:,None]+np.arange(block))%n).reshape(draws,-1)[:,:n]


def paired_comparison(daily, ids, target, baseline, threshold=.95):
    data=daily[daily.sensor_id.isin(ids)&daily.completeness_ratio.ge(threshold)&matched_window(daily)]
    wide=data[data.year.isin([baseline,target])].pivot(index=['sensor_id','month_day'],columns='year',values='observed_hourly_rate').dropna()
    if wide.empty:
        return pd.DataFrame(),None
    wide=wide.reset_index()
    # Non-leap calendar slots align month/day and avoid leap-day drift.
    wide['slot']=(pd.to_datetime('2025-'+wide.month_day).dt.day_of_year-1)//7
    week=wide.groupby(['sensor_id','slot'])[[baseline,target]].mean()
    paired_counts=wide.groupby(['sensor_id','slot']).size()
    week=week.where(paired_counts.ge(5),axis=0)
    used_days=paired_counts[paired_counts.ge(5)].groupby('sensor_id').sum()
    a=week[baseline].unstack('sensor_id').reindex(columns=ids)
    b=week[target].unstack('sensor_id').reindex(index=a.index,columns=ids)
    valid=a.notna() & b.notna()
    a=a.where(valid).to_numpy(); b=b.where(valid).to_numpy()
    samples=block_samples(len(a))
    changes=(np.nanmean(b,axis=0)/np.nanmean(a,axis=0)-1)*100
    bootstrap=(np.nanmean(b[samples],axis=1)/np.nanmean(a[samples],axis=1)-1)*100
    rows=[]
    for j,sensor in enumerate(ids):
        diff=b[:,j]-a[:,j]
        blocks=np.array([np.nanmean(diff[k:k+4]) for k in range(0,len(diff),4)])
        blocks=blocks[np.isfinite(blocks)]
        signs=RNG.choice([-1,1],size=(4096,len(blocks)))
        p=(1+np.sum(np.abs((signs*blocks).mean(axis=1))>=abs(blocks.mean())))/4097
        low,high=np.nanpercentile(bootstrap[:,j],[2.5,97.5])
        rows.append(dict(sensor_id=sensor,target_year=target,baseline_year=baseline,
                         change_percent=changes[j],ci_low=low,ci_high=high,
                         paired_week_slots=int(np.isfinite(diff).sum()),matched_days=int(used_days.loc[sensor]),
                         candidate_matched_days=int(wide.sensor_id.eq(sensor).sum()),block_signflip_p=p))
    result=pd.DataFrame(rows)
    result['bh_q']=bh(result.block_signflip_p.to_numpy())
    # Common week resamples are shared across locations, preserving shared shocks.
    network=np.nanmean(bootstrap,axis=1)
    return result,dict(target=target,baseline=baseline,sensors=len(ids),change_percent=float(np.mean(changes)),
                       ci_low=float(np.percentile(network,2.5)),ci_high=float(np.percentile(network,97.5)))


def bh(p):
    p=np.asarray(p); order=np.argsort(p); ranked=p[order]*len(p)/np.arange(1,len(p)+1)
    result=np.empty(len(p)); result[order]=np.minimum.accumulate(ranked[::-1])[::-1].clip(0,1)
    return result


def weekly_feature(dow,hour):
    # DuckDB weekday is int8: widen before multiplying, or weekend indices wrap.
    return (dow.astype(int)-1)*24+hour.astype(int)


def temporal(con,daily,stable):
    ids,cov=select_cohort(daily,stable.sensor_id)
    assert len(ids)>=4,'Insufficient conservative six-year cohort'
    save_table('longitudinal_cohort',cov.loc[ids].rename_axis(columns='year').reset_index().merge(stable,on='sensor_id'))
    sensitivity=[]
    for day_t in [.90,.95,1.0]:
        for annual_t in [.80,.90,.95]:
            cohort,_=select_cohort(daily,stable.sensor_id,day_t,annual_t)
            if len(cohort)<3:
                continue
            idx,_=normalized_indices(daily,cohort,day_t)
            for year,value in idx.mean().items():
                sensitivity.append(dict(day_threshold=day_t,annual_threshold=annual_t,sensors=len(cohort),year=year,index_2021_100=value))
    sens=save_table('historical_threshold_sensitivity',pd.DataFrame(sensitivity))
    fixed_sensitivity=[]
    for threshold in [.90,.95,1.0]:
        same,_=normalized_indices(daily,ids,threshold)
        for year,value in same.mean().items():
            fixed_sensitivity.append(dict(day_threshold=threshold,year=year,index_2021_100=value,sensors=len(same)))
    save_table('fixed_cohort_day_threshold_sensitivity',pd.DataFrame(fixed_sensitivity))
    index,rates=normalized_indices(daily,ids,.95)
    save_table('location_calendar_indices',index.rename_axis('sensor_id').reset_index().merge(stable,on='sensor_id'))
    index_table=save_table('historical_indices',index.mean().rename('index_2021_100').rename_axis('year').reset_index().assign(sensors=len(ids)))
    comparisons=[]; intervals=[]
    for target,base in [(2025,2021),(2026,2025),(2026,2021)]:
        comp,interval=paired_comparison(daily,ids,target,base)
        comparisons.append(comp.merge(stable[['sensor_id','sensor_description']],on='sensor_id'))
        intervals.append(interval)
    combined=pd.concat(comparisons,ignore_index=True)
    combined['bh_q_all_location_contrasts']=bh(combined.block_signflip_p.to_numpy())
    save_table('location_matched_changes',combined)
    save_table('matched_change_intervals',pd.DataFrame(intervals))
    modern_ids,_=select_cohort(daily,stable.sensor_id,.95,.90,years=(2023,2024,2025,2026))
    modern_index,_=normalized_indices(daily,modern_ids,.95,years=(2023,2024,2025,2026))
    save_table('modern_source_indices',modern_index.mean().rename('index_2023_100').rename_axis('year').reset_index().assign(sensors=len(modern_ids)))
    modern_changes,modern_interval=paired_comparison(daily,modern_ids,2026,2023)
    save_table('modern_source_location_changes',modern_changes.merge(stable,on='sensor_id'))
    METRICS['modern_source_comparison']=modern_interval
    METRICS['modern_source_ids']=modern_ids
    boundary=[]
    for year in [2021,2022,2023]:
        cutoff=pd.Timestamp(f'{year}-11-01')
        selection=daily[daily.sensor_id.isin(ids)&daily.completeness_ratio.ge(.95)&
            daily.observation_date.ge(cutoff-pd.Timedelta(days=28))&daily.observation_date.lt(cutoff+pd.Timedelta(days=28))].copy()
        selection['after']=selection.observation_date.ge(cutoff)
        profile=selection.groupby(['sensor_id','after','dow']).observed_hourly_rate.mean().unstack('after').dropna()
        mean_rates=profile.groupby('sensor_id').mean()
        for sensor,row in mean_rates.iterrows():
            boundary.append(dict(sensor_id=sensor,year=year,post_pre_28day_change_percent=(row[True]/row[False]-1)*100))
    save_table('source_boundary_review',pd.DataFrame(boundary))
    # A separate contemporary cohort: full 2025, >=90% complete 24-hour days.
    ordinary_days=363
    coverage2025=daily[daily.year.eq(2025)&daily.completeness_ratio.eq(1)].groupby('sensor_id').size()/ordinary_days
    contemporary=coverage2025[coverage2025.ge(.90)].index.intersection(stable.sensor_id).tolist()
    recent_sensitivity=[]
    all_recent=daily[daily.year.eq(2025)&daily.completeness_ratio.eq(1)&daily.sensor_id.isin(stable.sensor_id)].copy()
    all_recent['is_weekend']=all_recent.dow.ge(6)
    all_rates=all_recent.groupby(['sensor_id','is_weekend']).observed_hourly_rate.mean().unstack()
    for threshold in [.80,.90,.95]:
        selected=coverage2025[coverage2025.ge(threshold)].index.intersection(stable.sensor_id)
        ratios=all_rates.loc[selected,True]/all_rates.loc[selected,False]
        recent_sensitivity.append(dict(annual_threshold=threshold,sensors=len(selected),median_weekend_weekday_ratio=ratios.median()))
    save_table('contemporary_threshold_sensitivity',pd.DataFrame(recent_sensitivity))
    con.register('contemporary_ids',pd.DataFrame({'sensor_id':contemporary}))
    con.execute('''CREATE TABLE current_hours AS SELECT h.* FROM hourly h JOIN contemporary_ids USING(sensor_id)
        JOIN daily d USING(sensor_id,observation_date) WHERE h.year=2025 AND d.completeness_ratio=1''')
    hourly=con.sql('''SELECT sensor_id,is_weekend,hour,avg(pedestrian_count) AS movements_per_hour,count(*) AS observations
                     FROM current_hours GROUP BY ALL''').df()
    hourly['profile_percent']=hourly.movements_per_hour/hourly.groupby(['sensor_id','is_weekend']).movements_per_hour.transform('sum')*100
    save_table('location_hour_profiles_2025',hourly.merge(stable[['sensor_id','sensor_description']],on='sensor_id'))
    curve=save_table('hourly_weekday_weekend',hourly.groupby(['is_weekend','hour']).agg(
        mean_profile_percent=('profile_percent','mean'),median_movements_per_hour=('movements_per_hour','median'),sensors=('sensor_id','nunique')).reset_index())
    week=con.sql('SELECT sensor_id,day_of_week AS dow,hour,avg(pedestrian_count) AS movements_per_hour FROM current_hours GROUP BY ALL').df()
    week['profile_percent']=week.movements_per_hour/week.groupby('sensor_id').movements_per_hour.transform('sum')*100
    save_table('weekly_profile',week.groupby(['dow','hour']).profile_percent.mean().reset_index())
    recent=daily[daily.year.eq(2025)&daily.sensor_id.isin(contemporary)&daily.completeness_ratio.eq(1)].copy()
    recent['is_weekend']=recent.dow.ge(6)
    sensor_day=recent.groupby(['sensor_id','is_weekend']).observed_hourly_rate.mean().unstack()
    weekend_ratio=sensor_day[True]/sensor_day[False]
    save_table('weekend_location_ratios',weekend_ratio.rename('weekend_to_weekday_rate').reset_index().merge(stable,on='sensor_id'))
    recent['normalized_rate']=recent.observed_hourly_rate/recent.groupby('sensor_id').observed_hourly_rate.transform('mean')
    save_table('daily_week_profile',recent.groupby(['sensor_id','dow']).normalized_rate.mean().groupby('dow').mean().reset_index())
    monthly=recent.groupby(['sensor_id','month']).observed_hourly_rate.mean().unstack()
    monthly=monthly.div(monthly.mean(axis=1),axis=0)
    month_table=save_table('monthly_profile_2025',monthly.mean().rename('relative_rate').rename_axis('month').reset_index())
    season_map={12:'summer',1:'summer',2:'summer',3:'autumn',4:'autumn',5:'autumn',6:'winter',7:'winter',8:'winter',9:'spring',10:'spring',11:'spring'}
    recent['season']=recent.month.map(season_map)
    save_table('seasonal_profile_2025',recent.groupby(['sensor_id','season']).normalized_rate.mean().groupby('season').agg(['mean','median']).reset_index())
    # Contemporary ranks are descriptive monitored-point volumes, not population heat.
    ranks=con.sql('''SELECT sensor_id,any_value(sensor_description) AS sensor_description,any_value(latitude) AS latitude,
      any_value(longitude) AS longitude,avg(pedestrian_count) AS movements_per_hour,
      avg(pedestrian_count) FILTER(WHERE hour>=20 OR hour<6) AS night_rate,
      avg(pedestrian_count) FILTER(WHERE hour>=6 AND hour<20) AS day_rate,
      count(DISTINCT observation_date) AS complete_days FROM current_hours GROUP BY sensor_id ORDER BY movements_per_hour DESC''').df()
    save_table('monitored_location_ranks_2025',ranks)
    peaks=hourly.loc[hourly.groupby(['sensor_id','is_weekend']).movements_per_hour.idxmax()]
    save_table('location_peak_hours_2025',peaks.merge(stable[['sensor_id','sensor_description']],on='sensor_id'))
    fig,ax=plt.subplots(figsize=(8,4))
    for weekend,part in curve.groupby('is_weekend'):
        ax.plot(part.hour,part.mean_profile_percent,label='Weekend' if weekend else 'Weekday',lw=2)
    ax.set(xlabel='Melbourne local hour',ylabel='Equal-location average share of daily profile (%)',title=f'2025 hourly rhythms · {len(contemporary)} conservative locations')
    ax.legend(); chart('01_hourly_rhythms')
    fig,ax=plt.subplots(figsize=(9,3))
    image=ax.imshow(week.groupby(['dow','hour']).profile_percent.mean().unstack().to_numpy(),aspect='auto',cmap='magma')
    ax.set(yticks=range(7),yticklabels=['Mon','Tue','Wed','Thu','Fri','Sat','Sun'],xticks=range(0,24,3),xlabel='Local hour',title='Equal-location normalized weekly profile · 2025')
    fig.colorbar(image,ax=ax,label='Share of typical 168-hour week (%)'); chart('02_weekly_heatmap')
    fig,ax=plt.subplots(figsize=(8,4))
    bounds=sens.groupby('year').index_2021_100.agg(['min','max'])
    ax.fill_between(bounds.index,bounds['min'],bounds['max'],alpha=.2,label='Cohort / threshold sensitivity range')
    ax.plot(index_table.year,index_table.index_2021_100,'o-',label=f'Primary fixed cohort, n={len(ids)}')
    ax.set(ylabel='2021 = 100',xlabel='Year · matched Jan 1–Dec 23',title='Calendar-standardized movement index · equal location weights')
    ax.legend(); chart('03_historical_index')
    fig,ax=plt.subplots(figsize=(8,4))
    ax.plot(month_table.month,month_table.relative_rate,'o-')
    ax.axhline(1,color='grey',ls='--'); ax.set(xlabel='Month',ylabel='Relative to each location annual profile',title='2025 monthly profile · observational, not weather-adjusted')
    chart('04_monthly_profile')
    top=ranks.head(12).sort_values('movements_per_hour')
    fig,ax=plt.subplots(figsize=(9,5))
    ax.scatter(top.day_rate,top.sensor_description,label='06:00–19:59',s=35)
    ax.scatter(top.night_rate,top.sensor_description,label='20:00–05:59',s=35)
    ax.set(xlabel='Mean recorded movements per observed hour',title='Busy monitored locations · 2025 complete days'); ax.legend(); chart('05_location_day_night')
    METRICS['cohorts']={'longitudinal_ids':ids,'longitudinal_n':len(ids),'contemporary_ids':contemporary,'contemporary_n':len(contemporary)}
    METRICS['temporal']={'weekend_weekday_median_ratio':float(weekend_ratio.median()),'weekend_ratio_iqr':weekend_ratio.quantile([.25,.75]).tolist(),
        'weekday_peak_hour':int(curve[~curve.is_weekend].sort_values('mean_profile_percent').iloc[-1].hour),
        'weekend_peak_hour':int(curve[curve.is_weekend].sort_values('mean_profile_percent').iloc[-1].hour),
        'monthly_max_month':int(month_table.loc[month_table.relative_rate.idxmax(),'month']),
        'monthly_min_month':int(month_table.loc[month_table.relative_rate.idxmin(),'month'])}
    METRICS['historical_intervals']=intervals
    return ids,contemporary,ranks


def night_analysis(con,ids):
    con.register('long_ids',pd.DataFrame({'sensor_id':ids}))
    clock=con.sql('''SELECT h.sensor_id,h.year,h.observation_date,h.hour,h.pedestrian_count
      FROM hourly h JOIN long_ids USING(sensor_id) JOIN daily d USING(sensor_id,observation_date)
      WHERE d.completeness_ratio=1 AND d.month_day<='12-23' AND d.month_day<>'02-29' ''').df()
    rows=[]; anchor_rows=[]
    for label,start,end in [('20–06',20,6),('18–06',18,6),('22–04',22,4)]:
        clock['night_count']=clock.pedestrian_count.where((clock.hour>=start)|(clock.hour<end),0)
        annual=clock.groupby(['sensor_id','year'])[['night_count','pedestrian_count']].sum()
        annual['share']=annual.night_count/annual.pedestrian_count
        for year,g in annual.groupby('year'):
            rows.append(dict(definition=label,year=year,mean_location_night_share=g.share.mean(),sensors=len(g)))
        h=clock[(clock.hour>=start)|(clock.hour<end)].copy()
        h['night_date']=h.observation_date-pd.to_timedelta(h.hour.lt(end).astype(int),unit='D')
        h['night_md']=h.night_date.dt.strftime('%m-%d')
        h=h[h.night_md.ge('01-01')&h.night_md.le('12-22')&h.night_md.ne('02-29')&h.night_date.dt.year.between(2021,2026)]
        grouped=h.groupby(['sensor_id','night_date']).agg(hours=('hour','count'),rate=('pedestrian_count','mean')).reset_index()
        grouped=grouped[grouped.hours.eq(24-start+end)]
        grouped['year']=grouped.night_date.dt.year
        grouped['night_dow']=grouped.night_date.dt.day_of_week+1
        for (sensor,year,dow),g in grouped.groupby(['sensor_id','year','night_dow']):
            anchor_rows.append(dict(definition=label,sensor_id=sensor,year=year,night_dow=dow,rate=g.rate.mean(),nights=len(g)))
    shares=save_table('nighttime_share_sensitivity',pd.DataFrame(rows))
    anchors=pd.DataFrame(anchor_rows)
    save_table('night_of_week_profile',anchors.groupby(['definition','year','night_dow']).agg(mean_location_rate=('rate','mean'),sensors=('sensor_id','nunique')).reset_index())
    anchor2025=anchors[anchors.year.eq(2025)&anchors.definition.eq('20–06')].pivot(index='sensor_id',columns='night_dow',values='rate')
    ratio=anchor2025[[5,6]].mean(axis=1)/anchor2025[[1,2,3,4]].mean(axis=1)
    METRICS['night']={'friday_saturday_vs_mon_thu_median_rate_ratio_2025':float(ratio.median()),'paired_locations':len(ratio)}
    fig,ax=plt.subplots(figsize=(8,4))
    for definition,g in shares.groupby('definition'):
        ax.plot(g.year,100*g.mean_location_night_share,'o-',label=definition)
    ax.set(ylabel='Mean location share of recorded daily movements (%)',xlabel='Matched calendar window',title='Clock-night share · fixed location cohort · three definitions')
    ax.legend(title='Night hours'); chart('06_nighttime_definitions')


def project(lat,lon):
    return np.column_stack([(np.asarray(lon)-144.96)*111_195*np.cos(np.deg2rad(-37.81)),
                            (np.asarray(lat)+37.81)*111_195])


def nearest_unique(tree,points):
    distances,indices=tree.query(points,k=2)
    chosen=indices[:,0].copy()
    ties=np.flatnonzero(np.isclose(distances[:,0],distances[:,1],rtol=0,atol=1e-6))
    for i in ties:
        chosen[i]=min(tree.query_ball_point(points[i],distances[i,0]+1e-6))
    return distances[:,0],chosen


def spatial_ci(x,y,blocks,draws=1500):
    x=np.asarray(x); y=np.asarray(y); blocks=np.asarray(blocks)
    unique=np.unique(blocks)
    if len(unique)<6 or len(x)<10:
        return np.nan,np.nan
    grouped=[np.flatnonzero(blocks==b) for b in unique]
    values=[]
    for _ in range(draws):
        ix=np.concatenate([grouped[j] for j in RNG.integers(0,len(unique),len(unique))])
        if np.ptp(x[ix])>0 and np.ptp(y[ix])>0:
            values.append(stats.spearmanr(x[ix],y[ix]).statistic)
    return tuple(np.percentile(values,[2.5,97.5]))


def commercial_analysis(con,contemporary,ranks):
    sites=ranks[ranks.sensor_id.isin(contemporary)].dropna(subset=['latitude','longitude']).sort_values('sensor_id').copy().reset_index(drop=True)
    xy=project(sites.latitude,sites.longitude); tree=cKDTree(xy)
    assert len(np.unique(xy,axis=0))==len(xy),'Coincident reference points need explicit review before spatial allocation'
    # Unique nearest eligible sensor within a radius, ties resolved by sorted site index.
    business=con.sql('SELECT * FROM businesses WHERE coordinates_valid').df()
    seat=con.sql('SELECT * FROM seating WHERE coordinates_valid AND seating_count_valid AND seating_type_recognized').df()
    for frame in [business,seat]:
        dist,near=nearest_unique(tree,project(frame.latitude,frame.longitude))
        frame['distance_m']=dist; frame['site_index']=near
    gx=np.arange(xy[:,0].min()-400,xy[:,0].max()+401,10)
    gy=np.arange(xy[:,1].min()-400,xy[:,1].max()+401,10)
    grid=np.stack(np.meshgrid(gx,gy),axis=-1).reshape(-1,2)
    gdist,gnear=nearest_unique(tree,grid)
    association=[]; catchments=[]
    for radius in [150,250,400]:
        areas=np.bincount(gnear[gdist<=radius],minlength=len(sites))*100/1e6
        assert np.all(areas>0),'A site has no estimated catchment area'
        b=business[business.distance_m.le(radius)].copy()
        s=seat[seat.distance_m.le(radius)].copy()
        assert not b.business_row_id.duplicated().any()
        assert not s.seating_row_id.duplicated().any()
        b['occupied']=b.industry_code.ne('0000').astype(int)
        b['vacant']=b.industry_code.eq('0000').astype(int)
        b['retail']=b.industry_code.between('3900','4399').astype(int)
        b['food']=b.industry_code.between('4400','4599').astype(int)
        counts=b.groupby(['site_index','census_year']).agg(occupied=('occupied','sum'),vacant=('vacant','sum'),retail=('retail','sum'),food=('food','sum'))
        seats=s.groupby(['site_index','census_year']).number_of_seats.sum().rename('seats')
        full=pd.MultiIndex.from_product([range(len(sites)),range(2021,2026)],names=['site_index','census_year'])
        data=counts.join(seats,how='outer').reindex(full).fillna(0).reset_index()
        # Here a zero is an observed inventory absence within an explicitly allocated
        # catchment, NOT a missing pedestrian observation. CLUE boundary caveat remains.
        data['sensor_id']=sites.sensor_id.to_numpy()[data.site_index]
        data['area_km2']=areas[data.site_index]
        for variable in ['occupied','seats']:
            data[f'{variable}_density']=data[variable]/data.area_km2
        data['vacancy_share']=data.vacant/(data.vacant+data.occupied).replace(0,np.nan)
        data['retail_share']=data.retail/data.occupied.replace(0,np.nan)
        data['food_share']=data.food/data.occupied.replace(0,np.nan)
        data['radius_m']=radius
        catchments.append(data)
        contemporary_data=data[data.census_year.eq(2025)].merge(sites[['sensor_id','movements_per_hour']],on='sensor_id')
        for block_m in [500,1000]:
            blocks=np.array([f'{int(a)}_{int(b)}' for a,b in np.floor(xy/block_m)])
            # Site_index explicitly aligns locations with their spatial blocks.
            current_blocks=blocks[contemporary_data.site_index]
            for variable in ['occupied_density','seats_density','retail_share','food_share','vacancy_share']:
                valid=contemporary_data[variable].notna()
                x=contemporary_data.loc[valid,variable].to_numpy(); y=contemporary_data.loc[valid,'movements_per_hour'].to_numpy()
                rho=stats.spearmanr(x,y).statistic if np.ptp(x)>0 else np.nan
                low,high=spatial_ci(x,y,current_blocks[valid],draws=1200)
                association.append(dict(radius_m=radius,spatial_block_m=block_m,variable=variable,n=len(x),
                    spatial_blocks=len(np.unique(current_blocks[valid])),spearman_rho=rho,ci_low=low,ci_high=high))
        if radius==250:
            predictors=['occupied_density','seats_density','retail_share','vacancy_share']
            valid=contemporary_data[predictors].notna().all(axis=1)
            x=contemporary_data.loc[valid,predictors].copy()
            x[['occupied_density','seats_density']]=np.log1p(x[['occupied_density','seats_density']])
            y=np.log1p(contemporary_data.loc[valid,'movements_per_hour'])
            groups=blocks[contemporary_data.loc[valid,'site_index']]
            if len(np.unique(groups))>=5:
                cv=GroupKFold(n_splits=5)
                predictions=cross_val_predict(make_pipeline(StandardScaler(),Ridge(alpha=10)),x,y,cv=cv,groups=groups)
                METRICS['commercial_model']={'spatial_cv_log_rate_r2':float(r2_score(y,predictions)),'n':len(x),'groups':len(np.unique(groups)),
                                             'features':predictors,'warning':'Fixed exploratory model; no tuned causal or revenue interpretation'}
    allcatch=save_table('commercial_catchments',pd.concat(catchments,ignore_index=True))
    assoc=save_table('commercial_associations',pd.DataFrame(association))
    save_table('commercial_small_area_annual',con.sql('SELECT * FROM commercial_totals ORDER BY census_year,clue_small_area').df())
    save_table('seating_small_area_annual',con.sql('SELECT * FROM seating_totals ORDER BY census_year,clue_small_area,seating_type').df())
    save_table('commercial_industry_annual',con.sql('SELECT census_year,industry_code,any_value(industry_description) AS industry_description,count(*) AS establishments FROM businesses GROUP BY census_year,industry_code ORDER BY census_year,industry_code').df())
    METRICS['commercial']={'sites':len(sites),'allocation':'Each CLUE record assigned to one nearest eligible sensor within radius; no overlap fanout',
        'projection':'Local equirectangular metres around 37.81S,144.96E; 10m quadrature for capped Voronoi areas',
        'boundary_limit':'No official municipality polygon used; outer buffers can cross CLUE coverage. Densities refer only to observed CLUE inventory.'}
    primary=assoc[assoc.radius_m.eq(250)&assoc.spatial_block_m.eq(500)].copy()
    fig,ax=plt.subplots(figsize=(8,4))
    for i,row in primary.reset_index(drop=True).iterrows():
        ax.plot([row.ci_low,row.ci_high],[i,i],color='#548f9c')
        ax.scatter(row.spearman_rho,i,color='#113c54')
    ax.axvline(0,color='grey',ls='--'); ax.set(yticks=range(len(primary)),yticklabels=primary.variable,xlabel='Spearman rho · 500m block-bootstrap 95% interval',title='2025 proximity associations · 250m · 1km intervals unavailable')
    chart('07_commercial_associations')
    fig,ax=plt.subplots(figsize=(7,5))
    points=ax.scatter(sites.longitude,sites.latitude,s=20+160*sites.movements_per_hour/sites.movements_per_hour.max(),c=sites.night_rate/sites.day_rate,cmap='viridis')
    ax.set_aspect(1/np.cos(np.deg2rad(-37.81)))
    ax.set(xlabel='Longitude',ylabel='Latitude',title='2025 monitored points · provisional reference coordinates')
    plt.colorbar(points,ax=ax,label='Night / daytime hourly rate'); chart('08_monitored_point_map')


def clustering(con,contemporary):
    data=con.sql('''SELECT sensor_id,observation_date,day_of_week AS dow,hour,pedestrian_count
                    FROM current_hours''').df()
    data['week']=(data.observation_date.dt.day_of_year-1)//7
    data['feature']=weekly_feature(data.dow,data.hour)
    weekly=data.groupby(['sensor_id','week','feature']).pedestrian_count.mean()
    ids=sorted(contemporary); weeks=sorted(data.week.unique())
    cube=weekly.reindex(pd.MultiIndex.from_product([ids,weeks,range(168)],names=['sensor_id','week','feature'])).to_numpy().reshape(len(ids),len(weeks),168)
    base=np.nanmean(cube,axis=1)
    assert np.isfinite(base).all() and (base.sum(axis=1)>0).all()
    features=np.sqrt(base/base.sum(axis=1,keepdims=True))
    evaluations=[]; assignments={}
    for k in range(2,min(7,len(ids)//3+1)):
        model=KMeans(k,n_init=30,random_state=SEED).fit(features)
        labels=model.labels_; assignments[k]=labels
        aris=[]
        for _ in range(40):
            ix=block_samples(len(weeks),draws=1)[0]
            sample=np.nanmean(cube[:,ix,:],axis=1)
            sample=np.sqrt(sample/sample.sum(axis=1,keepdims=True))
            if not np.isfinite(sample).all():
                continue
            boot=KMeans(k,n_init=15,random_state=SEED).fit_predict(sample)
            aris.append(adjusted_rand_score(labels,boot))
        ward=AgglomerativeClustering(n_clusters=k,linkage='ward').fit_predict(features)
        half=[]
        for subset in [cube[:,:26,:],cube[:,26:,:]]:
            v=np.nanmean(subset,axis=1); v=np.sqrt(v/v.sum(axis=1,keepdims=True))
            half.append(KMeans(k,n_init=30,random_state=SEED).fit_predict(v))
        evaluations.append(dict(k=k,silhouette=silhouette_score(features,labels),davies_bouldin=davies_bouldin_score(features,labels),
            minimum_cluster_size=int(np.bincount(labels).min()),bootstrap_ari_mean=np.mean(aris),bootstrap_ari_p10=np.percentile(aris,10),
            ward_agreement_ari=adjusted_rand_score(labels,ward),half_year_ari=adjusted_rand_score(*half)))
    quality=save_table('cluster_quality',pd.DataFrame(evaluations))
    acceptable=quality[(quality.silhouette>=.20)&(quality.bootstrap_ari_mean>=.70)&(quality.minimum_cluster_size>=3)]
    best=int((acceptable if len(acceptable) else quality).sort_values('silhouette').iloc[-1].k)
    passes_initial_screen=len(acceptable)>0
    selected_quality=quality[quality.k.eq(best)].iloc[0]
    supported=bool(passes_initial_screen and selected_quality.ward_agreement_ari>=.65 and selected_quality.bootstrap_ari_p10>=.65)
    pca=PCA(n_components=2).fit(features)
    coords=pca.transform(features)
    result=pd.DataFrame({'sensor_id':ids,'cluster':assignments[best]+1,'pca1':coords[:,0],'pca2':coords[:,1]})
    result['classification_supported']=supported
    names=con.sql('SELECT sensor_id,sensor_description FROM stable_locations').df()
    result=result.merge(names,on='sensor_id')
    save_table('location_clusters',result)
    profiles=pd.DataFrame(base/base.sum(axis=1,keepdims=True),index=ids)
    profiles['cluster']=assignments[best]+1
    cluster_mean=profiles.groupby('cluster').mean()
    save_table('cluster_hour_week_profiles',cluster_mean.rename_axis('cluster').reset_index())
    METRICS['clustering']={'sites':len(ids),'selected_k':best,'robust_segmentation_supported':supported,
        'passes_initial_separation_mean_stability_screen':passes_initial_screen,
        'replication_warning':'Initial screen is insufficient when Ward agreement or the 10th-percentile bootstrap ARI is below 0.65; numeric groups stay exploratory',
        'initial_screen':'silhouette>=0.20, mean week-block bootstrap ARI>=0.70, minimum group>=3',
        'pca_2d_variance_explained':float(pca.explained_variance_ratio_.sum()),
        'selected_quality':quality[quality.k.eq(best)].to_dict('records')[0]}
    fig,axes=plt.subplots(1,2,figsize=(10,4))
    axes[0].plot(quality.k,quality.silhouette,'o-'); axes[0].set(xlabel='k',ylabel='Silhouette',title='Separation, not storytelling labels')
    axes[1].scatter(result.pca1,result.pca2,c=result.cluster,cmap='tab10')
    axes[1].set(xlabel='PC1',ylabel='PC2',title=f'Exploratory groups k={best}; supported={supported}')
    chart('09_cluster_diagnostics')
    return data


def robust_scores(frame,value,group_cols,date_col,baseline_floor):
    scored=[]
    for _,group in frame.groupby(group_cols,sort=False):
        group=group.sort_values(date_col).copy()
        days=group[date_col].to_numpy(dtype='datetime64[D]').astype('int64')
        logged=np.log1p(group[value].to_numpy(dtype=float))
        distance=np.abs(days[:,None]-days[None,:])
        window=(distance<=84)&(distance>7)
        refs=np.where(window,logged[None,:],np.nan)
        n=window.sum(axis=1)
        med=np.nanmedian(refs,axis=1)
        mad=np.nanmedian(np.abs(refs-med[:,None]),axis=1)
        scale=np.maximum(1.4826*mad,.05)
        group['robust_z']=(logged-med)/scale
        group['reference_count']=n
        group['reference_median']=np.expm1(med)
        scored.append(group[(n>=8)&(np.expm1(med)>=baseline_floor)])
    return pd.concat(scored,ignore_index=True)


def anomalies(con,daily,contemporary):
    data=daily[daily.sensor_id.isin(contemporary)&daily.year.between(2025,2026)&daily.completeness_ratio.eq(1)].copy()
    score=robust_scores(data,'observed_hourly_rate',['sensor_id','dow'],'observation_date',20)
    score['abs_z']=score.robust_z.abs()
    names=con.sql('SELECT sensor_id,sensor_description FROM stable_locations').df()
    score=score.merge(names,on='sensor_id')
    save_table('unusual_days',score.sort_values('abs_z',ascending=False).head(40)[['sensor_id','sensor_description','observation_date','observed_hourly_rate','robust_z','reference_count','reference_median']])
    score.to_parquet(INTERMEDIATE/'daily_anomaly_scores.parquet',compression='zstd',index=False)
    hours=con.sql('''SELECT h.sensor_id,h.observation_date,h.day_of_week AS dow,h.hour,h.pedestrian_count
      FROM hourly h JOIN contemporary_ids USING(sensor_id) JOIN daily d USING(sensor_id,observation_date)
      WHERE h.year BETWEEN 2025 AND 2026 AND d.completeness_ratio=1''').df()
    hour_score=robust_scores(hours,'pedestrian_count',['sensor_id','dow','hour'],'observation_date',20)
    hour_score['abs_z']=hour_score.robust_z.abs()
    save_table('unusual_hours',hour_score.sort_values('abs_z',ascending=False).head(40).merge(names,on='sensor_id'))
    system=score.assign(positive=score.robust_z.gt(4),negative=score.robust_z.lt(-4)).groupby('observation_date').agg(
        scored_sensors=('sensor_id','nunique'),positive_candidates=('positive','sum'),negative_candidates=('negative','sum'),median_z=('robust_z','median')).reset_index()
    system['positive_fraction']=system.positive_candidates/system.scored_sensors
    system['negative_fraction']=system.negative_candidates/system.scored_sensors
    system['extreme_fraction']=system[['positive_fraction','negative_fraction']].max(axis=1)
    save_table('unusual_network_days',system[system.scored_sensors.ge(10)].sort_values('extreme_fraction',ascending=False).head(30))
    targets=system[system.scored_sensors.ge(10)].nlargest(10,'extreme_fraction')[['observation_date']]
    con.register('anomaly_review_dates',targets)
    save_table('anomaly_reporting_review',con.sql('''SELECT h.observation_date,count(*) AS observed_hour_rows,
      count(DISTINCT sensor_id) AS sensors,avg(pedestrian_count) AS observed_rate,
      count(*) FILTER(WHERE pedestrian_count=0) AS reported_zero_rows
      FROM hourly h JOIN contemporary_ids USING(sensor_id) JOIN anomaly_review_dates USING(observation_date)
      GROUP BY h.observation_date ORDER BY h.observation_date''').df())
    METRICS['anomalies']={'scored_sensor_days':len(score),'scored_sensor_hours':len(hour_score),
        'day_abs_z_over4':int(score.abs_z.gt(4).sum()),'day_abs_z_over5':int(score.abs_z.gt(5).sum()),
        'hour_abs_z_over4':int(hour_score.abs_z.gt(4).sum()),'hour_abs_z_over5':int(hour_score.abs_z.gt(5).sum()),
        'warning':'Screening candidates, not calibrated p-values; no event attribution; reported zeros may include unflagged device faults'}
    fig,ax=plt.subplots(figsize=(10,3))
    ax.plot(system.observation_date,system.median_z,lw=.8)
    ax.axhline(0,color='grey'); ax.set(xlabel='Date',ylabel='Median local robust residual',title='2025–2026 unusual-day screening · no event attribution')
    chart('10_unusual_days')


def snapshot_hashes():
    result={}
    for path in PROCESSED.glob('*.parquet'):
        with path.open('rb') as stream:
            result[path.name]=hashlib.file_digest(stream,'sha256').hexdigest()
    return result


def main():
    for folder in [TABLES,CHARTS,INTERMEDIATE]:
        folder.mkdir(parents=True,exist_ok=True)
    before=snapshot_hashes()
    con=duckdb.connect(); con.execute("SET TimeZone='UTC'"); con.execute('SET threads=4')
    con.execute((Path(__file__).parent/'sql/eda.sql').read_text().format(processed=PROCESSED.as_posix()))
    daily=con.sql('SELECT * FROM daily').df()
    stable=con.sql('SELECT * FROM stable_locations ORDER BY sensor_id').df()
    METRICS['run_time']=datetime.now(ZoneInfo('Australia/Melbourne')).isoformat(timespec='seconds')
    METRICS['versions']={'pandas':pd.__version__,'duckdb':duckdb.__version__,'scipy':scipy.__version__,'sklearn':sklearn.__version__}
    METRICS['seed']=SEED
    METRICS['processed_sha256']=before
    save_table('network_coverage_context',con.sql('SELECT * FROM coverage_audit ORDER BY year').df())
    save_table('source_zero_count_audit',con.sql('''SELECT source,count(*) AS observations,
      count(*) FILTER(WHERE pedestrian_count=0) AS recorded_zeros,
      avg((pedestrian_count=0)::INTEGER) AS recorded_zero_fraction
      FROM hourly GROUP BY source ORDER BY source''').df())
    print('Temporal and matched-cohort analysis',flush=True)
    ids,contemporary,ranks=temporal(con,daily,stable)
    print('Nighttime definitions and anchored nights',flush=True)
    night_analysis(con,ids)
    print('Nonoverlapping commercial catchments and spatial sensitivity',flush=True)
    commercial_analysis(con,contemporary,ranks)
    print('Profile clustering and resampling stability',flush=True)
    clustering(con,contemporary)
    print('Completeness-aware unusual-day/hour screening',flush=True)
    anomalies(con,daily,contemporary)
    assert before==snapshot_hashes(),'Processed inputs changed'
    METRICS['input_files_unchanged']=True
    METRICS['summary_tables']={p.name:p.stat().st_size for p in TABLES.glob('*.csv') if p.name!='commercial_citywide_stock_summary.csv'}
    METRICS['chart_files']=[p.name for p in sorted(CHARTS.glob('*.png'))]
    (DOCS/'eda_metrics.json').write_text(json.dumps(METRICS,indent=2,default=str)+'\n')
    con.close()
    print(json.dumps(METRICS,indent=2,default=str),flush=True)


if __name__=='__main__':
    with threadpool_limits(limits=2):
        main()
