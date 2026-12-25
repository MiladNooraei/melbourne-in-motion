#!/usr/bin/env python3
"""Phase 2: immutable raw inputs -> validated local Zstandard Parquet outputs.

Run from any directory: .venv/bin/python scripts/clean_data.py
No network access. Pandas handles normalization; reproducible SQL handles
reconciliation, joins, completeness, cardinality and validation in DuckDB.
"""
from __future__ import annotations

import hashlib
import io
import json
import platform
import re
import zipfile
from collections import Counter
from datetime import datetime, timezone
from pathlib import Path
from zoneinfo import ZoneInfo

import duckdb
import pandas as pd
import pyarrow

ROOT = Path(__file__).resolve().parents[1]
RAW, PROCESSED, DOCS = ROOT / 'data/raw', ROOT / 'data/processed', ROOT / 'docs'
SQL = Path(__file__).parent / 'sql'
SOURCES = {
    'legacy': 'pedestrian_counts_2009_to_2022.zip',
    'bridge': 'pedestrian_counts_2022_11_to_2024_12.zip',
    'current': 'pedestrian_counts_current_export.csv',
    'sensors': 'sensor_locations.csv',
    'business': 'clue_business_establishments_2021_2025.csv',
    'seating': 'clue_cafe_restaurant_bistro_seats_2021_2025.csv',
}
NULL_TOKENS = ['', '<null>', 'null', 'none', 'nan']
REPORT = {'sources': {}, 'validations': {}, 'outputs': {}}


def fingerprint(path):
    with path.open('rb') as stream:
        return hashlib.file_digest(stream, 'sha256').hexdigest()


def chunks(path):
    if path.suffix == '.zip':
        with zipfile.ZipFile(path) as archive:
            assert archive.testzip() is None, f'Corrupt archive: {path}'
            member = next(n for n in archive.namelist() if n.endswith('.csv') and not n.startswith('__MACOSX/'))
            with archive.open(member) as stream:
                yield from pd.read_csv(stream, dtype='string', keep_default_na=False, chunksize=200_000)
    else:
        yield from pd.read_csv(path, sep=';', encoding='utf-8-sig', dtype='string',
                               keep_default_na=False, chunksize=200_000)


def integer(series):
    values = pd.to_numeric(series, errors='coerce')
    return values.where(values.mod(1).eq(0)).astype('Int64')


def clean_text(series):
    result = series.astype('string').str.replace(r'\s+', ' ', regex=True).str.strip()
    return result.mask(result.str.lower().isin(NULL_TOKENS))


def put(con, table, frame):
    con.register('incoming_frame', frame)
    con.execute(f'CREATE TABLE IF NOT EXISTS {table} AS SELECT * FROM incoming_frame LIMIT 0')
    con.execute(f'INSERT INTO {table} BY NAME SELECT * FROM incoming_frame')
    con.unregister('incoming_frame')


def profile_source(con, source, raw):
    info = REPORT['sources'].setdefault(source, {'file': SOURCES[source], 'raw_rows': 0,
           'raw_columns': list(raw.columns), 'raw_missing': Counter(), 'out_of_period': 0,
           'rows_with_text_changes': 0})
    info['raw_rows'] += len(raw)
    info['raw_missing'].update({c: int(raw[c].eq('').sum()) for c in raw})
    id_column = {'legacy':'Sensor_ID','bridge':'Location_ID','current':'location_id','sensors':'location_id'}.get(source)
    if id_column:
        info.setdefault('_sensor_ids', set()).update(raw[id_column].unique().tolist())
    if 'census_year' in raw:
        info['raw_year_range'] = [int(integer(raw.census_year).min()), int(integer(raw.census_year).max())]
    if 'latitude' in raw and 'longitude' in raw:
        latitude, longitude = pd.to_numeric(raw.latitude,errors='coerce'), pd.to_numeric(raw.longitude,errors='coerce')
        info['raw_geographic_extent'] = [float(latitude.min()),float(latitude.max()),float(longitude.min()),float(longitude.max())]
    elif source == 'current':
        parts = raw.location.str.split(',',expand=True).reindex(columns=[0,1])
        latitude, longitude = pd.to_numeric(parts[0],errors='coerce'),pd.to_numeric(parts[1],errors='coerce')
        bounds = [float(latitude.min()),float(latitude.max()),float(longitude.min()),float(longitude.max())]
        prior = info.get('raw_geographic_extent',bounds)
        info['raw_geographic_extent'] = [min(prior[0],bounds[0]),max(prior[1],bounds[1]),min(prior[2],bounds[2]),max(prior[3],bounds[3])]
    # Fingerprint duplicate diagnostics use all original cells and original header.
    hashes = pd.util.hash_pandas_object(raw, index=False).astype('uint64')
    put(con, 'raw_fingerprints', pd.DataFrame({'source': source, 'fingerprint': hashes}))


def pedestrian(con, source):
    print(f'Ingesting {source}', flush=True)
    offset = 0
    for raw in chunks(RAW / SOURCES[source]):
        profile_source(con, source, raw)
        original_columns = list(raw.columns)
        raw.columns = raw.columns.str.strip().str.lower()
        raw['source_row_number'] = range(offset + 1, offset + len(raw) + 1)
        offset += len(raw)
        if source == 'legacy':
            dates = pd.to_datetime(raw['date_time'], format='%B %d, %Y %I:%M:%S %p', errors='coerce')
            component_mismatch = (dates.dt.year.ne(integer(raw['year'])) | dates.dt.day.ne(integer(raw['mdate'])) |
                dates.dt.hour.ne(integer(raw['time'])) | dates.dt.month_name().str.lower().ne(raw['month'].str.lower()) |
                dates.dt.day_name().str.lower().ne(raw['day'].str.lower())).fillna(True)
            REPORT['sources'][source]['calendar_component_mismatches'] = REPORT['sources'][source].get('calendar_component_mismatches', 0) + int(component_mismatch.sum())
            # Audit all historical duplicate keys, including out-of-period years.
            put(con, 'legacy_key_audit', pd.DataFrame({'sensor_id':integer(raw.sensor_id),
                'observation_date':dates.dt.date,'hour':integer(raw.time),
                'pedestrian_count':integer(raw.hourly_counts),'source_record_id':raw.id}))
            mapping = {'sensor_id': 'sensor_id', 'time': 'hour', 'hourly_counts': 'pedestrian_count'}
        else:
            dates = pd.to_datetime(raw['sensing_date'], format='%Y-%m-%d', errors='coerce')
            component_mismatch = pd.Series(False, index=raw.index)
            mapping = {'location_id': 'sensor_id', 'hourday': 'hour', 'pedestriancount': 'pedestrian_count',
                       'direction_1': 'direction_1_count', 'direction_2': 'direction_2_count'}
        info = REPORT['sources'][source]
        if dates.notna().any():
            minimum, maximum = str(dates.min().date()), str(dates.max().date())
            prior = info.get('raw_date_range',[minimum,maximum])
            info['raw_date_range'] = [min(prior[0],minimum),max(prior[1],maximum)]
        # Keep unparseable dates for explicit quarantine; do not silently discard.
        keep = dates.isna() | dates.between('2021-01-01', '2026-12-31')
        REPORT['sources'][source]['out_of_period'] += int((~keep).sum())
        data = raw.loc[keep].copy()
        if data.empty:
            continue
        out = pd.DataFrame(index=data.index)
        out['observation_date'] = dates.loc[keep].dt.date
        parse_error = pd.Series(False, index=data.index)
        for old, new in mapping.items():
            out[new] = integer(data[old])
            parse_error |= out[new].isna() & clean_text(data[old]).notna()
        for c in ['direction_1_count', 'direction_2_count']:
            if c not in out:
                out[c] = pd.Series(pd.NA, index=data.index, dtype='Int64')
        out['numeric_parse_error'] = parse_error
        out['source_calendar_inconsistent'] = component_mismatch.loc[keep]
        out['directions_available'] = source != 'legacy'
        out['source'] = source
        out['source_file'] = SOURCES[source]
        out['source_priority'] = {'legacy': 1, 'bridge': 2, 'current': 3}[source]
        out['source_row_number'] = data['source_row_number']
        out['observation_row_id'] = source + ':' + data['source_row_number'].astype('string')
        out['source_record_id'] = clean_text(data['id'])
        out['source_sensor_name'] = clean_text(data['sensor_name']) if 'sensor_name' in data else pd.Series(pd.NA, index=data.index, dtype='string')
        if 'location' in data:
            split = data['location'].str.split(',', expand=True).reindex(columns=[0, 1])
            out['source_latitude'] = pd.to_numeric(split[0], errors='coerce')
            out['source_longitude'] = pd.to_numeric(split[1], errors='coerce')
        else:
            out['source_latitude'] = pd.Series(float('nan'), index=data.index)
            out['source_longitude'] = pd.Series(float('nan'), index=data.index)
        put(con, 'pedestrian_staged', out)


def normalize_coordinates(frame):
    for c in ['latitude', 'longitude']:
        frame[c] = pd.to_numeric(frame[c], errors='coerce').astype('float64')
    valid = frame.latitude.between(-90, 90) & frame.longitude.between(-180, 180)
    frame['coordinates_valid'] = valid
    frame['coordinates_in_melbourne_region'] = frame.latitude.between(-38.1, -37.5) & frame.longitude.between(144.5, 145.5)
    # Invalid coordinates remain available in raw files; cleaned values become null.
    frame.loc[~valid, ['latitude', 'longitude']] = float('nan')


def metadata(con):
    raw = next(chunks(RAW / SOURCES['sensors']))
    profile_source(con, 'sensors', raw)
    data = raw.rename(columns={'location_id': 'sensor_id', 'sensor_name': 'sensor_code'}).copy()
    for c in data:
        data[c] = clean_text(data[c])
    REPORT['sources']['sensors']['rows_with_text_changes'] = int((raw.astype('string').fillna('') != data.rename(columns={'sensor_id':'location_id','sensor_code':'sensor_name'}).reindex(columns=raw.columns).fillna('')).any(axis=1).sum())
    data['sensor_id'] = integer(data.sensor_id)
    data['installation_date'] = pd.to_datetime(data.installation_date, errors='coerce').dt.date
    normalize_coordinates(data)
    data['has_relocation_evidence'] = data.note.str.contains(r'relocat|move|former', case=False, na=False)
    data['has_replacement_evidence'] = data.note.str.contains(r'replac', case=False, na=False)
    data['has_upgrade_evidence'] = data.note.str.contains(r'upgrad|added lines', case=False, na=False)
    data['reference_snapshot_date'] = pd.Timestamp('2026-12-26').date()
    data['metadata_only_not_activity_status'] = True
    put(con, 'sensors', data)
    # Curated evidence, never an automatic remap or historical geocoding rule.
    evidence = pd.DataFrame([
        (14, 'relocation_to_other_id', '2019-10-02', 25, 'Note explicitly identifies target ID 25'),
        (35, 'replacement_by_two_devices', '2021-04-15', None, 'Two replacement IDs not supplied'),
        (37, 'same_id_relocation', '2024-08-12', None, '174 to 260 Lygon Street'),
        (47, 'same_id_relocation', None, None, '266 to 250 Elizabeth Street; upgrade date is not assumed to be move date'),
        (181, 'same_id_relocation', None, None, '380 to 368 Elizabeth Street; effective date unknown'),
        (166, 'former_location_or_device', None, None, 'Former 227 Bourke Street City Lab; identity/effective date unresolved'),
    ], columns=['sensor_id','event_type','effective_date','related_sensor_id','interpretation'])
    evidence['sensor_id'] = evidence.sensor_id.astype('Int64')
    evidence['related_sensor_id'] = evidence.related_sensor_id.astype('Int64')
    evidence['effective_date'] = pd.to_datetime(evidence.effective_date).dt.date
    put(con, 'sensor_change_evidence', evidence)


def commercial(con, source):
    raw = pd.concat(list(chunks(RAW / SOURCES[source])), ignore_index=True)
    profile_source(con, source, raw)
    data = raw.copy()
    for c in data:
        data[c] = clean_text(data[c])
    REPORT['sources'][source]['rows_with_text_changes'] = int((raw.fillna('') != data.fillna('')).any(axis=1).sum())
    data = data.rename(columns={'industry_anzsic4_code': 'industry_code',
                                'industry_anzsic4_description': 'industry_description'})
    data['census_year'] = integer(data.census_year)
    assert data.census_year.between(2021, 2025).all(), 'Unexpected commercial year; investigate before filtering'
    for c in ['block_id', 'property_id', 'base_property_id']:
        # Identifiers are strings, even if every current value looks numeric.
        data[c] = data[c].astype('string')
    data['industry_code'] = data.industry_code.str.zfill(4)
    data['industry_code_valid'] = data.industry_code.str.fullmatch(r'\d{4}').fillna(False)
    normalize_coordinates(data)
    key = 'business_row_id' if source == 'business' else 'seating_row_id'
    data[key] = pd.Series([f'{source}:{i+1}' for i in range(len(data))], dtype='string')
    data['source_file'] = SOURCES[source]
    if source == 'seating':
        data['number_of_seats'] = integer(data.number_of_seats)
        data['seating_count_valid'] = data.number_of_seats.notna() & data.number_of_seats.ge(0)
        original_type = data.seating_type.copy()
        data['seating_type'] = original_type.map({'Seats - Indoor':'indoor', 'Seats - Outdoor':'outdoor'}).astype('string')
        data['source_seating_type'] = original_type
        data['seating_type_recognized'] = data.seating_type.notna()
    put(con, 'business_staged' if source == 'business' else 'seating_staged', data)


def calendar(con):
    dates = pd.date_range('2009-01-01', '2026-12-31 23:00', freq='h')
    zone = ZoneInfo('Australia/Melbourne')
    records = []
    for t in dates:
        naive = t.to_pydatetime()
        a, b = naive.replace(tzinfo=zone, fold=0), naive.replace(tzinfo=zone, fold=1)
        valid_a = a.astimezone(timezone.utc).astimezone(zone).replace(tzinfo=None) == naive
        valid_b = b.astimezone(timezone.utc).astimezone(zone).replace(tzinfo=None) == naive
        if not valid_a and not valid_b:
            status = 'nonexistent_spring_forward'
        elif a.utcoffset() != b.utcoffset():
            status = 'ambiguous_fall_back'
        else:
            status = 'ordinary'
        utc = a.astimezone(timezone.utc) if status == 'ordinary' else None
        records.append((naive.date(), naive.hour, naive, utc, status))
    data = pd.DataFrame(records, columns=['observation_date', 'hour', 'local_timestamp', 'utc_timestamp', 'dst_status'])
    data['utc_timestamp'] = pd.to_datetime(data.utc_timestamp, utc=True)
    put(con, 'calendar_hours', data)


def additional_sql(con):
    con.execute('''CREATE OR REPLACE TABLE legacy_duplicate_review AS
    WITH repeated AS (
      SELECT sensor_id,observation_date,hour,count(*) AS candidate_rows,
             count(DISTINCT pedestrian_count) AS count_variants,
             min(pedestrian_count) AS minimum_count,max(pedestrian_count) AS maximum_count,
             count(DISTINCT source_record_id) AS distinct_source_ids
      FROM legacy_key_audit GROUP BY ALL HAVING count(*)>1
    ) SELECT r.*,c.dst_status FROM repeated r LEFT JOIN calendar_hours c USING(observation_date,hour)''')
    con.execute('''CREATE OR REPLACE TABLE pedestrian_duplicate_groups AS
    SELECT k.*,c.dst_status FROM pedestrian_key_profile k
    LEFT JOIN calendar_hours c USING(observation_date,hour) WHERE candidate_rows>1''')
    con.execute('''CREATE OR REPLACE TABLE pedestrian_overlap_review AS
    SELECT sensor_id,observation_date,hour,count(*) AS candidate_rows,
           count(DISTINCT source) AS source_count,
           count(DISTINCT struct_pack(n:=pedestrian_count,d1:=direction_1_count,d2:=direction_2_count)) AS value_variants,
           list(source ORDER BY source,source_row_number) AS sources
    FROM pedestrian_staged GROUP BY sensor_id,observation_date,hour HAVING count(DISTINCT source)>1''')
    con.execute('''CREATE OR REPLACE TABLE sensor_metadata_review AS
    SELECT sensor_id,geography_status,metadata_name_mismatch,sensor_description,metadata_note,
           min(observation_date) AS first_observation,max(observation_date) AS last_observation,
           count(*) AS observation_rows
    FROM pedestrian_hourly
    WHERE geography_status<>'current_reference_not_historical_proof' OR has_replacement_evidence
          OR predates_reported_installation OR has_upgrade_evidence
    GROUP BY sensor_id,geography_status,metadata_name_mismatch,sensor_description,metadata_note''')
    con.execute('''CREATE OR REPLACE TABLE sensors AS
    SELECT s.*,coalesce(o.observation_rows,0) AS observations_in_analysis_period,
           o.observation_rows IS NOT NULL AS has_observations_in_analysis_period
    FROM sensors s LEFT JOIN (SELECT sensor_id,count(*) AS observation_rows FROM pedestrian_hourly GROUP BY sensor_id) o USING(sensor_id)''')


OUTPUTS = ['pedestrian_hourly', 'pedestrian_observation_lineage', 'pedestrian_issues',
           'pedestrian_duplicate_groups', 'pedestrian_overlap_review', 'legacy_duplicate_review', 'sensors', 'sensor_change_evidence',
           'sensor_metadata_review', 'sensor_daily_completeness', 'sensor_outage_intervals',
           'sensor_year_coverage', 'clue_businesses', 'hospitality_seating', 'hospitality_business_links']


def scalar(con, sql):
    return con.execute(sql).fetchone()[0]


def validate(con):
    for name, query in re.findall(r'-- name: (\w+)\n(.*?;)', (SQL/'validate.sql').read_text(), re.S):
        count = int(scalar(con, query))
        REPORT['validations'][name] = count
        assert count == 0, f'Validation failed: {name}: {count}'
    staged = scalar(con, 'SELECT count(*) FROM pedestrian_staged')
    accounted = scalar(con, 'SELECT (SELECT count(*) FROM pedestrian_hourly)+(SELECT count(*) FROM pedestrian_issues)')
    assert staged == accounted, f'Lost lineage: {staged} != {accounted}'
    REPORT['validations']['lineage_accounting'] = 0
    for source, table in [('business','clue_businesses'),('seating','hospitality_seating'),('sensors','sensors')]:
        assert scalar(con, f'SELECT count(*) FROM {table}') == REPORT['sources'][source]['raw_rows']
        REPORT['validations'][f'{source}_row_preservation'] = 0


def export_and_profile(con):
    for table in OUTPUTS:
        path = PROCESSED / f'{table}.parquet'
        con.execute(f"COPY {table} TO '{path.as_posix()}' (FORMAT PARQUET, COMPRESSION ZSTD)")
        schema = con.execute(f'DESCRIBE {table}').fetchall()
        columns = [r[0] for r in schema]
        missing = con.execute('SELECT ' + ','.join(f'count(*) FILTER(WHERE "{c}" IS NULL)' for c in columns) + f' FROM {table}').fetchone()
        profile = {'rows': int(scalar(con, f'SELECT count(*) FROM {table}')), 'columns': len(columns),
                   'schema': {r[0]: r[1] for r in schema}, 'missing': dict(zip(columns, map(int, missing))),
                   'bytes': path.stat().st_size, 'sha256': fingerprint(path)}
        for date_col in ['observation_date', 'census_year']:
            if date_col in columns:
                profile['coverage'] = list(map(str, con.execute(f'SELECT min({date_col}),max({date_col}) FROM {table}').fetchone()))
        if 'sensor_id' in columns:
            profile['unique_sensors'] = int(scalar(con, f'SELECT count(DISTINCT sensor_id) FROM {table}'))
        if 'latitude' in columns:
            profile['geographic_extent'] = con.execute(f'SELECT min(latitude),max(latitude),min(longitude),max(longitude) FROM {table}').fetchone()
        # Verify the written artifact, not only the in-memory source table.
        assert scalar(con, f"SELECT count(*) FROM read_parquet('{path.as_posix()}')") == profile['rows']
        REPORT['outputs'][table] = profile


def diagnostics(con):
    queries = {
        'resolution_counts': 'SELECT source,resolution_status,count(*) AS rows FROM pedestrian_observation_lineage GROUP BY ALL ORDER BY 1,2',
        'duplicate_classification': 'SELECT dst_status,value_variants,max_source_rows,source_count,count(*) AS keys,sum(candidate_rows) AS rows FROM pedestrian_duplicate_groups GROUP BY ALL ORDER BY 1,2,3,4',
        'overlap_summary': 'SELECT min(observation_date) AS start_date,max(observation_date) AS end_date,count(*) AS keys,sum(CASE WHEN value_variants>1 THEN 1 ELSE 0 END) AS conflicting_keys FROM pedestrian_overlap_review',
        'count_quality': '''SELECT source,count(*) FILTER(WHERE pedestrian_count<0) AS negative_counts,
          count(*) FILTER(WHERE pedestrian_count IS NULL) AS missing_counts,
          count(*) FILTER(WHERE numeric_parse_error) AS numeric_parse_errors,
          count(*) FILTER(WHERE source_calendar_inconsistent) AS calendar_component_mismatches,
          count(*) FILTER(WHERE direction_1_count<0 OR direction_2_count<0) AS negative_directions,
          count(*) FILTER(WHERE directions_available AND pedestrian_count<>direction_1_count+direction_2_count) AS directional_mismatches,
          count(*) FILTER(WHERE directions_available AND (direction_1_count IS NULL OR direction_2_count IS NULL)) AS missing_directions
          FROM pedestrian_staged GROUP BY source''',
        'geography_status': 'SELECT geography_status,count(*) AS rows,count(DISTINCT sensor_id) AS sensors FROM pedestrian_hourly GROUP BY ALL',
        'unmatched_sensor_ids': '''SELECT sensor_id,list(DISTINCT source_sensor_name ORDER BY source_sensor_name) AS source_names,
          min(observation_date) AS first_observation,max(observation_date) AS last_observation,count(*) AS rows
          FROM pedestrian_hourly WHERE NOT metadata_matched GROUP BY sensor_id ORDER BY sensor_id''',
        'coordinate_disagreements': '''SELECT sensor_id,count(*) AS rows FROM pedestrian_hourly
          WHERE source_reference_coordinate_mismatch GROUP BY sensor_id ORDER BY sensor_id''',
        'legacy_duplicate_years': '''SELECT year(observation_date) AS year,dst_status,count_variants,count(*) AS keys,
          sum(candidate_rows-1) AS repeated_rows,min(observation_date) AS first_date,max(observation_date) AS last_date
          FROM legacy_duplicate_review GROUP BY ALL ORDER BY 1,2,3''',
        'quarantined_dst_counts': '''SELECT observation_date,dst_status,count(*) AS rows,
          min(pedestrian_count) AS min_count,max(pedestrian_count) AS max_count,
          count(*) FILTER(WHERE pedestrian_count<>0) AS nonzero_rows
          FROM pedestrian_issues WHERE resolution_status IN ('nonexistent_local_hour','unresolved_dst_repetition') GROUP BY ALL ORDER BY 1''',
        'pre_installation': 'SELECT sensor_id,count(*) AS rows FROM pedestrian_hourly WHERE predates_reported_installation GROUP BY sensor_id',
        'reference_sensors_without_observations': 'SELECT sensor_id,sensor_description,installation_date FROM sensors WHERE NOT has_observations_in_analysis_period ORDER BY sensor_id',
        'business_duplicates': '''SELECT count(*) FILTER(WHERE rows_at_property_year>1) AS rows_at_shared_property_year,
          count(*) FILTER(WHERE rows_at_venue_key>1) AS rows_at_repeated_venue_key,
          count(*) FILTER(WHERE trading_name IS NULL) AS missing_trading_names,
          count(*) FILTER(WHERE NOT coordinates_valid) AS invalid_or_missing_coordinates,
          count(*) FILTER(WHERE NOT industry_code_valid) AS invalid_industry_codes FROM clue_businesses''',
        'seating_quality': '''SELECT seating_type,count(*) AS rows,sum(number_of_seats) AS seats,
          count(*) FILTER(WHERE NOT seating_count_valid) AS invalid_counts,
          count(*) FILTER(WHERE NOT seating_type_recognized) AS unrecognized_types,
          count(*) FILTER(WHERE rows_at_venue_seating_key>1) AS repeated_venue_type_rows FROM hospitality_seating GROUP BY seating_type''',
        'hospitality_linkage': 'SELECT business_match_count,count(*) AS seating_rows FROM hospitality_business_links GROUP BY 1 ORDER BY 1',
        'industry_label_variants': '''SELECT industry_code,count(DISTINCT industry_description) AS descriptions
          FROM (SELECT industry_code,industry_description FROM clue_businesses UNION ALL SELECT industry_code,industry_description FROM hospitality_seating)
          GROUP BY industry_code HAVING count(DISTINCT industry_description)>1 ORDER BY industry_code''',
        'absence_summary': '''SELECT count(*) AS sensor_days,count(*) FILTER(WHERE no_eligible_observations) AS unobserved_sensor_days,
          count(*) FILTER(WHERE completeness_ratio<1) AS incomplete_sensor_days FROM sensor_daily_completeness''',
        'dst_counts': 'SELECT dst_status,count(*) AS candidate_rows FROM pedestrian_observation_lineage GROUP BY 1',
    }
    REPORT['diagnostics'] = {name: con.execute(query).df().to_dict('records') for name, query in queries.items()}
    for source in REPORT['sources']:
        info = REPORT['sources'][source]
        if '_sensor_ids' in info:
            identifiers = info.pop('_sensor_ids')
            info['raw_unique_sensor_count'] = len(identifiers)
        REPORT['sources'][source]['raw_duplicate_fingerprint_rows'] = int(scalar(con,
            f"SELECT count(*)-count(DISTINCT fingerprint) FROM raw_fingerprints WHERE source='{source}'"))


def write_docs():
    (DOCS/'cleaning_qa.json').write_text(json.dumps(REPORT, indent=2, default=str)+'\n')
    policy = (DOCS/'cleaning_policy.md').read_text()
    diagnostics = REPORT['diagnostics']
    legacy = diagnostics['legacy_duplicate_years']
    legacy_keys = sum(int(r['keys']) for r in legacy)
    legacy_repeats = sum(int(r['repeated_rows']) for r in legacy)
    legacy_years = sorted({int(r['year']) for r in legacy})
    legacy_in_scope = sum(int(r['keys']) for r in legacy if 2021 <= int(r['year']) <= 2026)
    overlap = diagnostics['overlap_summary'][0]
    dst = diagnostics['quarantined_dst_counts']
    spring_rows = sum(int(r['rows']) for r in dst if r['dst_status']=='nonexistent_spring_forward')
    spring_nonzero = sum(int(r['nonzero_rows']) for r in dst if r['dst_status']=='nonexistent_spring_forward')
    business = diagnostics['business_duplicates'][0]
    absence = diagnostics['absence_summary'][0]
    geography = next((r for r in diagnostics['geography_status'] if r['geography_status']=='unmatched_sensor_id'), {'rows':0,'sensors':0})
    findings = [
        f"The all-years legacy review found **{legacy_repeats:,}** excess rows across **{legacy_keys:,}** repeated sensor/date/hour keys in years {legacy_years}. Of those keys, **{legacy_in_scope:,}** fall inside 2021–2026. The year, DST and count-variant breakdown appears below; original rows remain untouched and `legacy_duplicate_review.parquet` records key-level evidence. In the reviewed snapshot the repeats are September 2010 ordinary-hour keys with 24 records each, all labelled 00:00 and with differing counts. They are not exact duplicates or DST repetitions. The missing hour distinctions cannot be reconstructed from the supplied fields.",
        f"The cross-source overlap contains **{int(overlap['keys']):,}** shared keys ({overlap['start_date']}–{overlap['end_date']}), with **{int(overlap['conflicting_keys'] or 0):,}** conflicting value variants. Equivalent bridge alternatives are retained in lineage/issues while current-export records are selected. Any conflicting variants would remain quarantined under the same policy; the resolution breakdown below records the actual outcomes.",
        f"There are **{spring_rows:,}** quarantined spring-forward labels, including **{spring_nonzero:,}** nonzero counts. In this snapshot the 139 labels are zeros on 3 October 2021 and 2 October 2022. Autumn-hour candidate counts are reported separately; eligible single autumn observations retain counts with NULL UTC and unresolved fold status, and do not demonstrate coverage of both physical hours.",
        f"Commercial cleaning preserves **{REPORT['outputs']['clue_businesses']['rows']:,}** establishment and **{REPORT['outputs']['hospitality_seating']['rows']:,}** seating rows. **{int(business['rows_at_shared_property_year']):,}** rows share property/year keys, but **{int(business['rows_at_repeated_venue_key']):,}** rows repeat the full venue key. Shared properties must not be deduplicated as business IDs. There are **{int(business['missing_trading_names']):,}** missing establishment trading names and **{int(business['invalid_or_missing_coordinates']):,}** invalid/missing establishment coordinates. Detailed seating quality and conservative business-link cardinalities appear below. Industry descriptions remain supplied categories, including vacancy and non-commercial uses.",
        f"There are **{REPORT['outputs']['pedestrian_hourly']['unique_sensors']}** observed sensor IDs; **{int(geography['sensors'])}** are absent from the current reference (**{int(geography['rows']):,}** observations). Those counts are retained without assigned geography. Relocation evidence, name mismatches and any coordinate disagreements also withhold analytical coordinates. Reference status is not treated as proof of historical activity; reference IDs without observations are listed below.",
        f"The observed-span grid contains **{int(absence['sensor_days']):,}** sensor-days: **{int(absence['unobserved_sensor_days']):,}** have no eligible observations and **{int(absence['incomplete_sensor_days']):,}** have incomplete unambiguous-hour coverage. **{REPORT['outputs']['sensor_outage_intervals']['rows']:,}** contiguous missing-day intervals are candidate observation outages, not confirmed hardware faults. No missing activity is filled with zero.",
    ]
    lines = ['# Data cleaning and validation — Phase 2', '', f"Run: {REPORT['run_time']}", '', policy,
             '', '## Observed findings', '',
             '\n\n'.join(findings),
             '', '## Before and after source accounting', '',
             '| Source | Raw rows | Outside 2021–2026 | Repeated raw fingerprints | Text-normalized rows |',
             '|---|---:|---:|---:|---:|']
    for source, info in REPORT['sources'].items():
        lines.append(f"| {source} | {info['raw_rows']:,} | {info['out_of_period']:,} | {info['raw_duplicate_fingerprint_rows']:,} | {info['rows_with_text_changes']:,} |")
    lines += ['', '### Raw source coverage and missing cells', '', 'CSV cells are profiled as source strings before typed conversion; the source files themselves have no native storage types. Header/type mappings are documented in the policy and final dictionary.', '']
    for source, info in REPORT['sources'].items():
        lines += [f"- {source}: raw date/year range {info.get('raw_date_range',info.get('raw_year_range','reference snapshot'))}; unique sensor IDs {info.get('raw_unique_sensor_count','not applicable')}; geographic extent {info.get('raw_geographic_extent','not supplied')}; missing cells " + json.dumps({c:n for c,n in info['raw_missing'].items() if n}) + '.']
    lines += ['', 'Every in-period pedestrian candidate is either selected or preserved in `pedestrian_issues`; the complete lineage is also exported. Commercial and sensor rows are preserved. Raw fingerprints are 64-bit Pandas hashes over all source cells, a diagnostic rather than a mathematical proof of equality; Phase 1 also found zero exact raw duplicates.', '',
              '## Final datasets', '', '| Dataset | Rows | Columns | MiB |', '|---|---:|---:|---:|']
    for table, info in REPORT['outputs'].items():
        lines.append(f"| {table} | {info['rows']:,} | {info['columns']} | {info['bytes']/1024**2:.2f} |")
    lines += ['', 'Parquet uses Zstandard compression. `docs/cleaning_qa.json` records every input fingerprint, raw missing-value count, output missing-value count, schema, date/year range, unique sensor count, geographic extent, file size and output fingerprint. Values represented by SQL NULL remain missing; missing hours are never created with zero activity.', '', '## Validation', '',
              f"All {len(REPORT['validations'])} checks passed (zero violations), including written-Parquet row counts and raw-file immutability checks.", '', '## Diagnostic findings', '']
    for name, records in REPORT['diagnostics'].items():
        lines += [f'### {name.replace("_", " ")}', '', '```json', json.dumps(records, indent=2, default=str), '```', '']
    lines += ['## Missing values and coverage by output', '']
    for table, info in REPORT['outputs'].items():
        missing = {c:n for c,n in info['missing'].items() if n}
        lines += [f'### {table}', '', f"Coverage: {info.get('coverage','not a dated observation table')}; unique sensors: {info.get('unique_sensors','not applicable')}; geographic extent [min lat, max lat, min lon, max lon]: {info.get('geographic_extent','not applicable')}.", '',
                  'Missing cells: '+(json.dumps(missing) if missing else 'none')+'.', '']
    (DOCS/'data_cleaning.md').write_text('\n'.join(lines))
    dictionary = ['# Data dictionary — Phase 2', '',
        'All files are in `data/processed`, use compressed Parquet, and are excluded from Git. Local observation timestamps are wall-clock Melbourne time. UTC is intentionally null for ambiguous or nonexistent civil hours. IDs are dataset-local, not people or enterprise identifiers.', '',
        '| Field / family | Meaning |', '|---|---|',
        '| sensor_id | Integer source location/sensor identifier; no unsupported ID remapping |',
        '| observation_date, hour | Melbourne local date and hour label, 0–23 |',
        '| pedestrian_count | Recorded hourly pedestrian movements, not unique people |',
        '| direction_1_count, direction_2_count | Source directional counts; expected NULL in the legacy series |',
        '| source_record_id, source_row_number, observation_row_id | Original ID and 1-based input data-row ordinal; stable lineage for this snapshot |',
        '| source_priority | current=3, bridge=2, legacy=1; used only for equivalent values |',
        '| resolution_status, value_variants, candidate_rows, max_source_rows | Reconciliation status and key-level diagnostics |',
        '| numeric_parse_error, source_calendar_inconsistent | Numeric conversion failure or disagreement between redundant legacy calendar fields and Date_Time; such observations are quarantined |',
        '| dst_status, utc_timestamp, local_timestamp | Ordinary, ambiguous_fall_back or nonexistent_spring_forward; UTC is only assigned to a uniquely resolvable civil hour |',
        '| source_reference_coordinate_mismatch | Supplied current-export coordinates differ from metadata by more than 0.000001 degrees |',
        '| latitude, longitude | Current reference coordinates permitted for provisional mapping only; withheld for relocation/name mismatch/unmatched IDs |',
        '| reference_latitude, reference_longitude | Current metadata coordinates retained for transparent review, not historical geolocation proof |',
        '| source_latitude, source_longitude | Coordinates supplied by the current export, which may also be current reference enrichments |',
        '| geography_status, metadata_name_mismatch | Geographic reliability and cross-source name compatibility flags |',
        '| geographic_area | CLUE small area for commercial data; NULL for pedestrian data without reliable boundary assignment |',
        '| predates_reported_installation | Observation predates metadata installation date; retained because notes may describe device replacement rather than original location commissioning |',
        '| season | Australian meteorological summer Dec–Feb, autumn Mar–May, winter Jun–Aug, spring Sep–Nov |',
        '| day_of_week, day_name, is_weekend | ISO Monday=1 to Sunday=7; weekend Saturday/Sunday |',
        '| time_of_day, is_nighttime | Overnight 00–05, morning 06–09, daytime 10–15, evening 16–19, late evening 20–23; nighttime 20–05 |',
        '| completeness_ratio | Observed eligible unambiguous hours / expected unambiguous hours inside the sensor observed span |',
        '| sensor_day_completeness, sensor_day_observed_hour_labels | Daily coverage joined to every retained hourly record without changing row cardinality |',
        '| observed_unambiguous_hours, expected_unambiguous_hours | Hour counts excluding the unresolved autumn 02:00 label and nonexistent spring 02:00 label |',
        '| no_eligible_observations, is_span_boundary | No selected records that day, or the first/last candidate observation date for this sensor |',
        '| observations_in_analysis_period, has_observations_in_analysis_period | Number/presence of canonical observations matching this current metadata ID; not proof of historical sensor existence |',
        '| effective_date, related_sensor_id, event_type, interpretation | Curated note evidence; unknown dates and successor IDs remain NULL, and never drive an invented crosswalk |',
        '| pedestrian_total_observed | Sum of eligible observed counts; NULL on fully missing days and not an imputed full-day total |',
        '| is_partial_year, within_commercial_period | 2026 is partial; commercial comparisons limited to 2021–2025 |',
        '| property_id, base_property_id, block_id | String CLUE property/block identifiers; not establishment primary keys |',
        '| industry_code, industry_description, business_industry_category | Four-character ANZSIC or CLUE extension code and supplied description/category, including non-business space uses |',
        '| business_row_id, seating_row_id | Synthetic source-row identifiers, not stable enterprise/venue IDs |',
        '| number_of_seats, seating_type | Recorded capacity and indoor/outdoor classification, not actual occupancy or customers |',
        '| business_match_count, candidate_business_row_ids | Cardinality-preserving candidate links on year, property/base, address, name and industry; zero/multiple remain unresolved |',
        '| *_valid, *_recognized, rows_at_* | Validation flags and candidate-key multiplicities; preserve suspicious rows for review |', '',
        '## Final storage schemas', '']
    for table, info in REPORT['outputs'].items():
        dictionary += [f'### {table}', '', f"{info['rows']:,} rows × {info['columns']} columns.", '', '| Column | DuckDB / Parquet logical type |', '|---|---|']
        dictionary += [f'| `{c}` | {dtype} |' for c,dtype in info['schema'].items()]
        dictionary += ['']
    (DOCS/'data_dictionary.md').write_text('\n'.join(dictionary))


def main():
    PROCESSED.mkdir(exist_ok=True)
    before = {p.name:fingerprint(p) for p in RAW.iterdir() if p.is_file() and p.name!='.gitkeep'}
    REPORT['run_time'] = datetime.now(ZoneInfo('Australia/Melbourne')).isoformat(timespec='seconds')
    REPORT['versions'] = {'python':platform.python_version(),'pandas':pd.__version__,'duckdb':duckdb.__version__,'pyarrow':pyarrow.__version__}
    REPORT['raw_sha256_before'] = before
    con = duckdb.connect()
    con.execute("SET TimeZone='UTC'")
    con.execute("SET memory_limit='2GB'")
    con.execute('SET threads=4')
    con.execute(f"SET temp_directory='{(PROCESSED/'_duckdb_tmp').as_posix()}'")
    for source in ['legacy','bridge','current']:
        pedestrian(con, source)
    metadata(con)
    commercial(con, 'business')
    commercial(con, 'seating')
    calendar(con)
    print('Reconciling and engineering with SQL', flush=True)
    con.execute((SQL/'engineer.sql').read_text())
    additional_sql(con)
    diagnostics(con)
    validate(con)
    print('Writing and verifying compressed Parquet', flush=True)
    export_and_profile(con)
    after = {p.name:fingerprint(p) for p in RAW.iterdir() if p.is_file() and p.name!='.gitkeep'}
    assert before == after, 'Raw files changed during the run'
    REPORT['validations']['raw_files_unchanged'] = 0
    REPORT['validations']['all_parquet_row_counts'] = 0
    write_docs()
    con.close()
    print(json.dumps({k:(v['rows'],v['columns'],round(v['bytes']/1024**2,2)) for k,v in REPORT['outputs'].items()},indent=2))
    print('All checks passed; docs/data_cleaning.md and docs/data_dictionary.md written.', flush=True)


if __name__ == '__main__':
    main()
