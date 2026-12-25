#!/usr/bin/env python3
"""Render the Phase 3 report from computed tables; no new statistical analysis."""
import json
from pathlib import Path
import numpy as np
import pandas as pd

ROOT=Path(__file__).resolve().parents[1]
TABLES=ROOT/'analysis/tables'
DOCS=ROOT/'docs'


def table(name):
    return pd.read_csv(TABLES/f'{name}.csv')


def markdown(frame):
    def value(x):
        if isinstance(x,(float,np.floating)):
            return 'withheld / NA' if np.isnan(x) else f'{x:,.3f}'
        return str(x).replace('|','/')
    columns=list(frame.columns)
    return '\n'.join(['| '+' | '.join(map(str,columns))+' |','| '+' | '.join(['---']*len(columns))+' |']+
                     ['| '+' | '.join(value(v) for v in row)+' |' for row in frame.itertuples(index=False,name=None)])


def main():
    m=json.loads((DOCS/'eda_metrics.json').read_text())
    idx=table('historical_indices'); modern=table('modern_source_indices')
    sensitivity=table('historical_threshold_sensitivity'); fixed=table('fixed_cohort_day_threshold_sensitivity')
    location=table('location_matched_changes'); recent=location[location.baseline_year.eq(2025)].sort_values('change_percent')
    ranks=table('monitored_location_ranks_2025'); weekend=table('weekend_location_ratios')
    night=table('nighttime_share_sensitivity'); nightly=table('night_of_week_profile')
    associations=table('commercial_associations'); quality=table('cluster_quality')
    commercial=table('commercial_small_area_annual').groupby('census_year')[['occupied_establishment_records','vacant_records']].sum()
    seats=table('seating_small_area_annual').pivot_table(index='census_year',columns='seating_type',values='seats',aggfunc='sum')
    stocks=commercial.join(seats); stocks['total_seats']=stocks.indoor+stocks.outdoor
    save_path=TABLES/'commercial_citywide_stock_summary.csv'
    stocks.reset_index().to_csv(save_path,index=False)
    cluster=m['clustering']; temporal=m['temporal']
    primary_association=associations[associations.radius_m.eq(250)&associations.spatial_block_m.eq(500)]
    change_interval=table('matched_change_intervals')
    top_anomaly=table('unusual_network_days').iloc[0]
    modern_interval=m['modern_source_comparison']
    end2026=sensitivity[sensitivity.year.eq(2026)]
    fixed2026=fixed[fixed.year.eq(2026)]
    night_delta=night.pivot(index='year',columns='definition',values='mean_location_night_share')
    lines=['# Melbourne in Motion — Phase 3 EDA report','',f"Analysis run: {m['run_time']}. Seed: {m['seed']}.",'',
        '## What the data supports','',
        f"The most defensible historical finding is a **plateau within the monitored cohort**, not uninterrupted citywide growth. The six-year fixed cohort contains **{m['cohorts']['longitudinal_n']} locations**; the calendar-standardized movement index rises from 100 in 2021 to {idx.loc[idx.year.eq(2025),'index_2021_100'].iloc[0]:.1f} in 2025 and {idx.loc[idx.year.eq(2026),'index_2021_100'].iloc[0]:.1f} in the matched 2026 window. The stronger same-modern-source check uses **{modern_interval['sensors']} locations** and estimates 2026 versus 2023 change of **{modern_interval['change_percent']:+.2f}%**, with four-week block-bootstrap 95% interval **[{modern_interval['ci_low']:+.2f}%, {modern_interval['ci_high']:+.2f}%]**. An interval spanning zero is consistent with stability; it does not prove zero change.",'',
        f"The 2025 shape analysis uses **{m['cohorts']['contemporary_n']} qualifying locations**. The equal-location weekday profile peaks at **{temporal['weekday_peak_hour']:02d}:00**, versus **{temporal['weekend_peak_hour']:02d}:00** on weekends. The median location's weekend/weekday mean-hour rate ratio is **{temporal['weekend_weekday_median_ratio']:.3f}**, but locations differ greatly. A near-equal median volume does not mean the same timing or location mix.",'',
        f"Friday/Saturday anchored nights have a median location rate **{m['night']['friday_saturday_vs_mon_thu_median_rate_ratio_2025']:.2f} times** Monday–Thursday nights in the fixed cohort. Nighttime's share is approximately stable at the 2021 and 2026 endpoints under all three definitions; this is a share statement, not a spending or revenue statement.",'',
        'Commercial correlations are modest and sensitive to proximity radius and spatial inference choices. The spatially held-out regression has negative R². Clustering passes a simple initial separation/stability screen but does not reproduce well under Ward clustering; numeric groups remain exploratory. Neither result supports a strong predictive or typological website claim.','',
        '## Scope, cohorts and statistical safeguards','',
        'Full methods, estimands, thresholds, exclusions and assumptions are in [eda_methods.md](eda_methods.md). Input quality decisions remain in [data_cleaning.md](data_cleaning.md). All 15 processed-file hashes were unchanged. No missing observation was made into zero movement. All counts are movements through sensor zones, not people, customers or revenue.','',
        '- Longitudinal: same stable IDs in every year; ≥95% daily observed-hour completeness and ≥90% annual eligible-date coverage. Comparison dates are Jan 1–Dec 23 in every year, excluding Feb 29 and both DST transition days.',
        '- Contemporary: complete ordinary 24-hour days in 2025 and ≥90% annual day coverage, with the same conservative metadata screen.',
        '- Known relocations, replacements, upgrades, metadata mismatches and missing metadata are excluded from these cohorts. Current reference coordinates remain provisional, even after those exclusions.',
        '- Historical indices have fixed month × weekday weights and equal location weights. Pairwise block intervals use matched month/day records, at least five paired dates per seven-day slot, and shared four-week resampling across locations.',
        '- Location-test q-values adjust all 30 primary location/contrast tests; block sign-flip assumptions and selection limits preclude causal or city-population interpretations. Modern-source comparisons form a separate supplementary family.',
        '- Threshold envelopes are sensitivity ranges, not confidence bands. Spatial intervals are not produced when fewer than six spatial blocks are available.','',
        '## 1. Temporal activity patterns','',
        'The following profiles are equal-location summaries, so large-volume locations do not dominate normalized shapes. Full-day observations avoid manufacturing an apparent hourly peak from selective gaps.','',
        markdown(table('daily_week_profile')),'',
        'Weekday/weekend location ratios illustrate why the network average is insufficient:','',
        markdown(pd.concat([weekend.nsmallest(3,'weekend_to_weekday_rate'),weekend.nlargest(3,'weekend_to_weekday_rate')])[['sensor_id','sensor_description','weekend_to_weekday_rate']]),'',
        'Contemporary cohort-threshold sensitivity:','',markdown(table('contemporary_threshold_sensitivity')),'',
        f"The 2025 monthly normalized profile is highest in month **{temporal['monthly_max_month']}** and lowest in month **{temporal['monthly_min_month']}**. These are descriptive within-year patterns, not evidence that season or weather causes movement. Monthly weekday composition and unobserved calendar influences remain possible explanations.",'',
        markdown(table('monthly_profile_2025')),'',markdown(table('seasonal_profile_2025')),'',
        'Review charts: `01_hourly_rhythms.png`, `02_weekly_heatmap.png`, `04_monthly_profile.png`.','',
        '## 2. Geographic activity','',
        'Ranks are busy **monitored points within the eligible sample**, not the busiest places in all Melbourne. The absence of a point does not imply low activity. No continuous footfall surface, historical small-area assignment or walking-network inference was produced.','',
        markdown(ranks.head(8)[['sensor_id','sensor_description','movements_per_hour','night_rate','day_rate','complete_days']]),'',
        'Current reference positions can support a clearly qualified 2025 point map. Historical coordinate certification is unavailable. Sensor relocation or count-zone differences can create false geographic trends, so locations failing the conservative screen are absent rather than geocoded speculatively.','',
        'Review charts: `05_location_day_night.png`, `08_monitored_point_map.png`. Per-location weekday/weekend hour profiles are saved in `location_hour_profiles_2025.csv`; they support later time sliders without interpolating citywide movement.','',
        '## 3. Nighttime activity','',
        'Primary night: 20:00–05:59. A Friday night includes the following Saturday morning. Night-of-week rates require every hour of the chosen night; clock-day shares are calculated separately on complete days. Alternative definitions test the dependence on window length.','',
        markdown(night_delta.mul(100).round(3).reset_index()),'',
        'Entries above are percentages of recorded movement, averaged equally across locations, not shares of people or spending. Definition windows contain different numbers of hours; compare trends within each definition rather than raw shares across definitions.','',
        markdown(nightly[nightly.year.eq(2025)&nightly.definition.eq('20–06')][['night_dow','mean_location_rate','sensors']]),'',
        'Practical use: test location-specific service-hour or staffing hypotheses against the observed flow clock. Conversion, sales and cost information would still be needed for a commercial operating decision.','',
        '## 4. Historical change and local divergence','',markdown(idx),'',
        f"Across the nine day/annual threshold combinations, the 2026 index ranges **{end2026.index_2021_100.min():.1f}–{end2026.index_2021_100.max():.1f}**, with **{end2026.sensors.min()}–{end2026.sensors.max()}** locations. Holding the primary cohort fixed, varying only the daily threshold gives **{fixed2026.index_2021_100.min():.1f}–{fixed2026.index_2021_100.max():.1f}**. The 2021-to-2026 direction is robust in this analysis, while magnitude is sensitive to which locations qualify.",'',
        markdown(change_interval),'',
        'These pairwise changes use matched weekly slots and are not identical estimands to the standardized index. Their intervals quantify conditional temporal variation and preserve shared calendar shocks; they do not account for all measurement-system changes or establish population-level certainty.','',
        'Modern-source-only check, avoiding the legacy/bridge transition:','',markdown(modern),'',
        'Selected 2026 versus 2025 location effects, ordered by estimated change:','',
        markdown(recent[['sensor_description','change_percent','ci_low','ci_high','matched_days','paired_week_slots','bh_q_all_location_contrasts']]),'',
        'The cohort-wide plateau masks different local trajectories. Prefer the supplied estimates, intervals, matched sample sizes and q-values over ranking tiny percentage differences. These effects do not identify the causes of change.','',
        '### Source-boundary diagnostic','',
        markdown(table('source_boundary_review').groupby('year').post_pre_28day_change_percent.agg(['median','min','max']).reset_index()),'',
        'The table compares four weeks before and after 1 November, standardized over weekday within sensor. It does not show a uniquely large 2022 boundary jump relative to the control-year windows; it is too limited to certify instrument equivalence. The much larger 2021 calendar-window shift is a descriptive change, without event attribution.','',
        markdown(table('source_zero_count_audit')),'',
        'Recorded-zero prevalence differs substantially across source periods. Sensor mix, activity and reporting rules can all contribute. The analysis neither assumes modern missing hours were suppressed zeros nor claims reporting equivalence. Legacy-to-modern historical magnitude has an additional measurement comparability limitation; the 2023–2026 check is therefore especially valuable.','',
        '## 5. Commercial activity and spatial relationships','',
        'Citywide CLUE annual stock summaries (not unique enterprises):','',markdown(stocks.reset_index()),'',
        f"Between 2021 and 2025, occupied establishment records change **{(stocks.loc[2025,'occupied_establishment_records']/stocks.loc[2021,'occupied_establishment_records']-1)*100:+.2f}%**. Recorded indoor seats change **{(stocks.loc[2025,'indoor']/stocks.loc[2021,'indoor']-1)*100:+.2f}%**, outdoor seats **{(stocks.loc[2025,'outdoor']/stocks.loc[2021,'outdoor']-1)*100:+.2f}%**, and total seats **{(stocks.loc[2025,'total_seats']/stocks.loc[2021,'total_seats']-1)*100:+.2f}%**. These stock changes are not demand, occupancy or profitability changes. Vacant records are all CLUE Vacant Space records, not a retail-shop vacancy rate.",'',
        'The 2025 relationship analysis uniquely allocates each establishment/capacity row to its nearest qualifying point within 150m/250m/400m. Areas are nonoverlapping capped nearest-sensor partitions estimated on a 10m grid. Each record is counted at most once per year/radius. Geographic boundaries, building-centroid location, pedestrian barriers and the nonrandom monitoring network limit the resulting density proxy.','',
        'Primary 250m associations; intervals below use 500m spatial blocks:','',markdown(primary_association),'',
        'At 1km there are only five spatial blocks, below the six-block inference rule, so those intervals are **withheld**. This is an unsuccessful uncertainty check, not evidence of a null or significant association.','',
        markdown(associations[associations.variable.isin(['occupied_density','seats_density'])&associations.spatial_block_m.eq(500)]),'',
        f"The fixed four-feature Ridge model yields spatially held-out log-rate **R²={m['commercial_model']['spatial_cv_log_rate_r2']:.3f}**, using n={m['commercial_model']['n']} and {m['commercial_model']['groups']} spatial groups. It fails to provide useful held-out prediction on this sample. Do not deploy it, translate it into revenue predictions, or optimize thresholds until it produces a desired relationship.",'',
        'Fixed contemporary catchment inventories for 2021–2025 are retained for inspection, but historical location uncertainty prevents treating them as a certified commercial/movement panel. Small-area and industry annual summaries are available independently of sensor locations.','',
        '## 6. Location profile clustering','',markdown(quality),'',
        f"The best initial candidate is **k={cluster['selected_k']}** among {cluster['sites']} locations, with silhouette **{cluster['selected_quality']['silhouette']:.3f}** and mean block-bootstrap ARI **{cluster['selected_quality']['bootstrap_ari_mean']:.3f}**. However, Ward agreement is only **{cluster['selected_quality']['ward_agreement_ari']:.3f}**. Two PCA axes explain **{cluster['pca_2d_variance_explained']*100:.1f}%** of transformed profile variance. Overall supported-segmentation flag: **{cluster['robust_segmentation_supported']}**.",'',
        'Numeric assignments are exploratory, not validated neighbourhood types. The initial screen and subsequent replication-based downgrade are both recorded. No unsupported semantic labels such as tourist, commuter or entertainment district are assigned from clustering alone. PCA positions are not geographic coordinates.','',
        '## 7. Unusual days and hours','',
        f"The retrospective robust screen scores **{m['anomalies']['scored_sensor_days']:,} sensor-days** and **{m['anomalies']['scored_sensor_hours']:,} sensor-hours**. At |z|>4 it flags **{m['anomalies']['day_abs_z_over4']:,} days** and **{m['anomalies']['hour_abs_z_over4']:,} hours**; at >5 those counts fall to **{m['anomalies']['day_abs_z_over5']:,}** and **{m['anomalies']['hour_abs_z_over5']:,}**. These are screening candidates, not multiple-testing-calibrated discoveries.",'',
        markdown(table('unusual_network_days').head(5)),'',
        f"On **{top_anomaly.observation_date}**, {int(top_anomaly.negative_candidates)} of {int(top_anomaly.scored_sensors)} scored locations are unusually low under the local model. Date, completeness, reference count and source-level reporting checks must accompany such candidates. No event cause is assigned.",'',
        markdown(table('anomaly_reporting_review')),'',
        'Reported zero counts, despite nominal completeness, can still indicate device problems. The source-level review above cannot distinguish all such faults from genuine low activity. A high/low anomaly should remain an annotation candidate until independent evidence supports an interpretation.','',
        '## Recommended storytelling chapters','',
        '1. **How to read a city in motion:** coverage, movements versus people, and a fixed cohort.',
        '2. **Different clocks, similar daily volume:** weekday/weekend rhythms and location contrasts.',
        '3. **A higher level, then a plateau:** matched indices, modern-source check and divergent local changes.',
        '4. **When the city stays active:** anchored Friday/Saturday nights and definition sensitivity.',
        '5. **Footfall and commercial capacity are different signals:** annual CLUE stocks and inconclusive spatial models.',
        '6. **Days that deserve a closer look:** retrospective anomaly candidates with evidence requirements.',
        'Clustering belongs in an exploratory methodology appendix unless later replication improves; it is not a primary narrative chapter.','',
        '## Remaining limitations and unsuccessful analyses','',
        '- Ten stable long-term locations and 26 contemporary locations do not represent all Melbourne. Cohort choice materially changes long-term magnitude.',
        '- Current reference coordinates lack a complete effective-dated history. Known geographic failures are excluded, not repaired; provisional coordinates are not historical proof.',
        '- Missingness may depend on activity and reporting. High completeness and strict-day sensitivity reduce, but cannot eliminate, selection bias.',
        '- Legacy/modern source changes, device detection zones, time-varying behaviour and reporting conventions remain possible measurement confounders.',
        '- 2026 ends on 23 December. No full-year 2026 claim or comparison with unmatched full-year totals is made.',
        '- Coarse spatial-block inference is underpowered; the commercial predictive model fails spatial validation. No financial or causal effect is inferred.',
        '- Ward clustering does not replicate the KMeans partition. Numeric labels are retained solely for review.',
        '- The anomaly model omits weather, holidays, school calendars and independently verified events; candidate counts depend on screening thresholds.',
        '- Summary CIs are conditional resampling intervals, not proof of random-sampling representativeness. No p-value establishes causal explanation.','',
        '## Reproducibility and local artifacts','',
        '```sh', '.venv/bin/python scripts/validate_processed.py', '.venv/bin/python scripts/eda.py', '.venv/bin/python scripts/report_eda.py', '.venv/bin/python -m unittest discover -s tests -v', '```','',
        f"This run produced {len(list(TABLES.glob('*.csv')))} compact CSV tables, including the report's annual-stock summary. PNG charts are in `analysis/charts/` and are intentionally local/ignored; feature intermediates are in `data/analysis/`. Scripts, SQL, small tables, an unexecuted review notebook and documentation are committed. The complete ranked visualization plan is in [visualization_candidates.md](visualization_candidates.md), and editorial evidence is in [story_candidates.md](story_candidates.md).",'']
    (DOCS/'eda_report.md').write_text('\n'.join(lines))
    print('Wrote docs/eda_report.md from computed evidence.')


if __name__=='__main__':
    main()
