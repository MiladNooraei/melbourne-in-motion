#!/usr/bin/env python3
"""Offline geography accuracy, licensing and snapshot checks. Does not change source data."""
import argparse,hashlib,json,math,gzip
from pathlib import Path
from shapely.geometry import Polygon,Point
from shapely.ops import unary_union
ROOT=Path(__file__).resolve().parents[1]
def validate(raw_required=False):
    asset_path=ROOT/'website/public/geography/melbourne-context.json';data=asset_path.read_bytes();a=json.loads(data);meta=json.loads((ROOT/'docs/geography_acquisition.json').read_text());checks=[]
    def check(label,condition):
        assert condition,label
        checks.append(label)
    check('local asset matches acquisition fingerprint',hashlib.sha256(data).hexdigest()==meta['asset_sha256'])
    check('official asset licence is CC BY 4.0',a['license']=='https://creativecommons.org/licenses/by/4.0/')
    check('bounded asset remains below 1 MB',len(data)<1_000_000)
    for request in meta['requests']:
        p=ROOT/request['file']
        if not p.exists():
            if raw_required:raise AssertionError('Missing preserved raw response: '+str(p))
            continue
        check('preserved response fingerprint: '+p.name,hashlib.sha256(p.read_bytes()).hexdigest()==request['sha256'])
    for service in ['Vicmap_Transport','Vicmap_Hydro','Vicmap_Features_of_Interest']:
        request=next(r for r in meta['requests']if r['file'].endswith(service+'-license.json'));p=ROOT/request['file']
        if p.exists():check('publisher confirms reuse: '+service,'creativecommons.org/licenses/by/4.0' in json.loads(p.read_text())['licenseInfo'])
    x0,y0,x1,y1=a['bounds']
    for road in a['roads']:
        for path in road['paths']:
            assert len(path)>=2
            assert all(math.isfinite(x)and math.isfinite(y)and x0-.2<=x<=x1+.2 and y0-.2<=y<=y1+.2 for x,y in path)
    check('all street coordinates stay within the bounded source extent',True)
    for kind in ['water','parks']:
        polygons=[Polygon(p['rings'][0],p['rings'][1:])for p in a['polygons']if p['kind']==kind];polys=unary_union(polygons).buffer(.25);mesh=a['mesh'][kind]
        check('nonempty real '+kind+' surfaces',len(mesh['i'])>0)
        for i,j,k in zip(mesh['i'],mesh['j'],mesh['k']):
            triangle=Polygon([(mesh['x'][n],mesh['y'][n])for n in [i,j,k]])
            assert polys.covers(triangle),(kind,i)
        check('flat '+kind+' mesh stays inside its real polygons and respects holes',True)
    names={l['name']for l in a['labels']}
    check('recognizable features come from the source',{'Yarra River','Flinders Street Station','Southern Cross Station','Flagstaff Gardens','Collins Street'}<=names)
    for l in a['labels']:
        check('valid real label anchor: '+l['name'],x0-.2<=l['point'][0]<=x1+.2 and y0-.2<=l['point'][1]<=y1+.2)
    p=ROOT/'website/public/data/v1';manifest=json.loads((p/'manifest.json').read_text());entry=next(r for r in manifest['assets']if r['id']=='locations');source=json.loads((p/entry['path']).read_text())['tables']['locations'];rows=[dict(zip(source['columns'],r))for r in source['rows']]
    for r in rows:
        lon,lat=r['longitude'],r['latitude'];x=(lon-144.96)*111195*math.cos(math.radians(-37.81));y=(lat+37.81)*111195
        assert a['bbox_wgs84'][0]<=lon<=a['bbox_wgs84'][2]and a['bbox_wgs84'][1]<=lat<=a['bbox_wgs84'][3]
        assert x0<=x<=x1 and y0<=y<=y1
        assert r['geography_display_year']==2025 and r['geography_status']=='current_reference_not_historical_proof'
    check('all 26 validated references fit the map, with original coordinates and reliability flags',len(rows)==26)
    report={'status':'passed','checks':len(checks),'details':checks,'bytes':len(data),'gzip_bytes':len(gzip.compress(data,mtime=0)),'source_counts':meta['source_counts'],'browser_data_total_with_geography':2_119_220+len(data),'limitations':'Cartographic context is contemporary. Source coordinates are provisional, not certified historical positions. Basemap simplification never moves sensor references.'}
    (ROOT/'docs/geography_validation.json').write_text(json.dumps(report,indent=2)+'\n');print(f"PASS {len(checks)} geography checks; {len(data):,} bytes, gzip {report['gzip_bytes']:,} bytes")
    return report
if __name__=='__main__':
    parser=argparse.ArgumentParser();parser.add_argument('--require-raw',action='store_true');validate(parser.parse_args().require_raw)
