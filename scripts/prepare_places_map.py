#!/usr/bin/env python3
"""Bounded official Vicmap extraction. Originals are cached unchanged; sensor data is read-only."""
from __future__ import annotations
import argparse,hashlib,json,math,time,urllib.parse,urllib.request
from pathlib import Path
from datetime import datetime
from zoneinfo import ZoneInfo
from shapely import make_valid
from shapely.geometry import box,shape,mapping,Point
from shapely.ops import transform,unary_union,linemerge,triangulate,nearest_points
ROOT=Path(__file__).resolve().parents[1]
RAW=ROOT/'data/raw/geography_vicmap/central_context_v2'; OUT=ROOT/'website/public/geography'
BBOX=[144.922,-37.828,145.002,-37.800]
BASE='https://services-ap1.arcgis.com/P744lA0wf4LlBZ84/ArcGIS/rest/services/'
SERVICES={'Vicmap_Transport':'9642c88db1284027b41a91b0abd72dfe','Vicmap_Hydro':'1e37a8817bc7497da0fbe6abdf5fade5','Vicmap_Features_of_Interest':'57b2690423b14af89ae67c6c47606e9f'}
SOURCES=[('roads','Vicmap_Transport',1,'OBJECTID,ufi,feature_type_code,ezi_road_name_label,class_code','1=1'),('stations','Vicmap_Transport',2,'OBJECTID,ufi,feature_type_code,name',"feature_type_code = 'rail_station'"),('water','Vicmap_Hydro',1,'OBJECTID,ufi,feature_type_code,name','1=1'),('waterlines','Vicmap_Hydro',4,'OBJECTID,ufi,feature_type_code,name','1=1'),('parks','Vicmap_Features_of_Interest',3,'OBJECTID,ufi,feature_type,feature_subtype,name,name_label',"feature_type = 'reserve'"),('landmarks','Vicmap_Features_of_Interest',1,'OBJECTID,ufi,feature_type,feature_subtype,name,name_label','name IS NOT NULL')]
DOWNLOAD=False
requests_log=[]
record_file=ROOT/'docs/geography_acquisition.json'
known_records={r['file']:r for r in json.loads(record_file.read_text()).get('requests',[])}if record_file.exists()else{}
known_urls={k:r['url']for k,r in known_records.items()}
def fetch(key,url,params=None):
    if params:url+='?'+urllib.parse.urlencode(params)
    file=RAW/(key+'.json')
    previous=known_urls.get(str(file.relative_to(ROOT)))
    if previous and previous!=url:raise RuntimeError(f'Cached query changed; use a new key: {file}')
    if not file.exists():
        if not DOWNLOAD:raise RuntimeError(f'Missing {file}; run with --download')
        req=urllib.request.Request(url,headers={'User-Agent':'Melbourne-in-Motion-local-map-preparation/1.0'})
        with urllib.request.urlopen(req,timeout=90) as response:payload=response.read()
        obj=json.loads(payload)
        if 'error'in obj:raise RuntimeError(obj['error'])
        with file.open('xb') as f:f.write(payload)
    data=file.read_bytes();obj=json.loads(data)
    old=known_records.get(str(file.relative_to(ROOT)))
    if old and old['sha256']!=hashlib.sha256(data).hexdigest():raise RuntimeError(f'Preserved original fingerprint changed: {file}')
    requests_log.append({'file':str(file.relative_to(ROOT)),'url':url,'bytes':len(data),'sha256':hashlib.sha256(data).hexdigest()})
    return obj

def project(x,y,z=None):return ((x-144.96)*111195*math.cos(math.radians(-37.81)),(y+37.81)*111195)
def rounded(value):
    if isinstance(value,(list,tuple)):return [rounded(v) for v in value]
    if isinstance(value,float):return round(value,1)
    return value

def components(g,kind):
    if g.geom_type==kind:return [g]
    if hasattr(g,'geoms'):return [p for part in g.geoms for p in components(part,kind)]
    return []

def main():
    RAW.mkdir(parents=True,exist_ok=True);OUT.mkdir(parents=True,exist_ok=True)
    for service,item in SERVICES.items():
        meta=fetch(service+'-license',f'https://www.arcgis.com/sharing/rest/content/items/{item}',{'f':'json'})
        assert 'creativecommons.org/licenses/by/4.0' in meta.get('licenseInfo',''),service
    envelope=json.dumps(dict(zip(['xmin','ymin','xmax','ymax'],BBOX))|{'spatialReference':{'wkid':4326}},separators=(',',':'))
    gathered={};counts={};extent=box(*BBOX)
    for key,service,layer,fields,where in SOURCES:
        url=f'{BASE}{service}/FeatureServer/{layer}'
        fetch(key+'-metadata',url,{'f':'json'})
        params={'where':where,'geometry':envelope,'geometryType':'esriGeometryEnvelope','inSR':'4326','outSR':'4326','spatialRel':'esriSpatialRelIntersects'}
        cache_key=key+'-rail-v2' if key=='stations' else key
        total=fetch(cache_key+'-count',url+'/query',params|{'f':'json','returnCountOnly':'true'})['count']
        features=[]
        for offset in range(0,total,1000):
            page=fetch(cache_key+f'-{offset:05}',url+'/query',params|{'f':'geojson','outFields':fields,'returnGeometry':'true','orderByFields':'OBJECTID','resultOffset':offset,'resultRecordCount':1000})
            features.extend(page.get('features',[]))
        assert len(features)==total,(key,total,len(features))
        assert len({f['properties']['OBJECTID']for f in features})==total,key
        kept=[]
        for f in features:
            if not f.get('geometry'):continue
            g=make_valid(shape(f['geometry'])).intersection(extent)
            if g.is_empty:continue
            g=transform(project,g).simplify(1.5,preserve_topology=True)
            kept.append((g,f['properties']))
        gathered[key]=kept;counts[key]={'downloaded':total,'intersecting':len(kept)}
    roads=[];groups={}
    for g,p in gathered['roads']:
        key=(p.get('ezi_road_name_label')or'',p.get('feature_type_code')or'',p.get('class_code')or 0)
        groups.setdefault(key,[]).extend(components(g,'LineString'))
    for (name,kind,cls),lines in sorted(groups.items()):
        geom=unary_union(lines)
        if geom.geom_type=='MultiLineString':geom=linemerge(geom)
        paths=[rounded(list(x.coords))for x in components(geom,'LineString') if x.length>=3]
        if paths:roads.append({'name':name,'kind':kind,'class':cls,'paths':paths})
    polygons=[];labels=[];mesh={'water':{'x':[],'y':[],'z':[],'i':[],'j':[],'k':[]},'parks':{'x':[],'y':[],'z':[],'i':[],'j':[],'k':[]}}
    for kind in ['water','parks']:
        for g,p in gathered[kind]:
            name=p.get('name_label')or(p.get('name')or'').title()
            for poly in components(g,'Polygon'):
                if poly.area<15:continue
                rings=[rounded(list(poly.exterior.coords)),*[rounded(list(r.coords))for r in poly.interiors]]
                polygons.append({'kind':kind,'name':name,'rings':rings,'source_id':p['OBJECTID']})
                for tri in triangulate(poly):
                    if not poly.covers(tri):continue
                    v=list(tri.exterior.coords)[:3];m=mesh[kind];n=len(m['x'])
                    m['x'] +=[round(a,1)for a,b in v];m['y'] +=[round(b,1)for a,b in v];m['z'] +=[0]*3
                    m['i'].append(n);m['j'].append(n+1);m['k'].append(n+2)
            if name and kind=='parks' and g.area>15000:
                q=g.representative_point();labels.append({'name':name,'kind':'park','point':[round(q.x,1),round(q.y,1)],'priority':2,'angle':0,'source_id':p['OBJECTID']})
    principal=['Swanston Street','Elizabeth Street','Collins Street','Bourke Street','La Trobe Street','Flinders Street','Spencer Street','William Street','Lonsdale Street','Russell Street','Exhibition Street','King Street']
    for name in principal:
        paths=[x for r in roads if r['name'].casefold()==name.casefold()for x in r['paths']]
        if not paths:continue
        from shapely.geometry import LineString
        line=max((LineString(x)for x in paths),key=lambda g:g.length)
        q=line.interpolate(.5,normalized=True);a=line.interpolate(.48,normalized=True);b=line.interpolate(.52,normalized=True)
        angle=-math.degrees(math.atan2(b.y-a.y,b.x-a.x))
        if angle>90:angle-=180
        if angle < -90:angle+=180
        labels.append({'name':name,'kind':'street','point':[round(q.x,1),round(q.y,1)],'priority':3,'angle':round(angle,1),'source_id':None})
    for g,p in gathered['stations']:
        name=(p.get('name')or'').title()
        if not name:continue
        name += ' Station'
        q=g.representative_point();labels.append({'name':name,'kind':'station','point':[round(q.x,1),round(q.y,1)],'priority':0,'angle':0,'source_id':p['OBJECTID']})
    landmark_words=['state library','town hall','federation square','queen victoria market','shrine of remembrance','royal exhibition','melbourne museum','st pauls cathedral','arts centre']
    for g,p in gathered['landmarks']:
        name=p.get('name_label')or(p.get('name')or'').title()
        if not any(k in name.casefold()for k in landmark_words):continue
        q=g.representative_point();labels.append({'name':name,'kind':'landmark','point':[round(q.x,1),round(q.y,1)],'priority':1,'angle':0,'source_id':p['OBJECTID']})
    for g,p in gathered['waterlines']:
        name=(p.get('name')or'').title()
        if name:
            q=nearest_points(g,Point(0,0))[0]
            labels.append({'name':name,'kind':'water','point':[round(q.x,1),round(q.y,1)],'priority':1,'angle':0,'source_id':p['OBJECTID']})
    labels=list({(l['kind'],l['name']):l for l in labels}.values())
    bounds=[*project(BBOX[0],BBOX[1]),*project(BBOX[2],BBOX[3])]
    asset={'schema_version':'1.0.0','title':'Central Melbourne local context','bbox_wgs84':BBOX,'bounds':bounds,'projection':{'method':'local equirectangular, same as sensor display','origin':[144.96,-37.81],'metres_per_degree':111195},'roads':roads,'polygons':polygons,'labels':sorted(labels,key=lambda x:(x['priority'],x['name'])),'mesh':mesh,'attribution':'© State of Victoria (Department of Transport and Planning), Vicmap Transport, Hydro and Features of Interest. CC BY 4.0. Clipped, simplified and labelled by Melbourne in Motion.','license':'https://creativecommons.org/licenses/by/4.0/','limitations':'Contemporary map context; not a certified historical basemap or pedestrian coverage area.'}
    payload=json.dumps(asset,separators=(',',':'),ensure_ascii=False).encode();(OUT/'melbourne-context.json').write_bytes(payload)
    manifest={'acquired':datetime.fromtimestamp(max((ROOT/r['file']).stat().st_mtime for r in requests_log),ZoneInfo('Australia/Melbourne')).isoformat(),'bbox':BBOX,'source_counts':counts,'requests':requests_log,'asset_bytes':len(payload),'asset_sha256':hashlib.sha256(payload).hexdigest(),'road_groups':len(roads),'polygon_parts':len(polygons),'labels':labels,'simplification_metres':1.5,'coordinate_rounding_metres':0.1,'raw_preserved':True}
    (ROOT/'docs/geography_acquisition.json').write_text(json.dumps(manifest,indent=2)+'\n')
    print(json.dumps({k:v for k,v in manifest.items()if k not in ['requests','labels']},indent=2));print('LABELS',[(x['kind'],x['name'])for x in labels])
if __name__=='__main__':
    parser=argparse.ArgumentParser();parser.add_argument('--download',action='store_true');DOWNLOAD=parser.parse_args().download;main()
