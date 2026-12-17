"""Upper storeys were traced from 2 m laser-survey cells, so slanted walls came out as saw teeth. Straightens them,
and uses the outlines mapped in OpenStreetMap where those exist (Oliver Hall). Usage: python -I tools/straighten_roofs.py"""
import sys, site, json, glob
sys.path.append(site.getusersitepackages())
from shapely.geometry import Polygon
OSM = {4244: ('76.8,-217.7', '78.1,-195.0')}
def els(f):
    j = json.load(open('data/raw/' + f, encoding='utf8')); return j if isinstance(j, list) else j['elements']
from pyproj import Transformer
fwd = Transformer.from_crs(4326, 32610, always_xy=True)
E = els('osm_buildings.json'); ND = {n['id']: n for l in (E, els('osm_nodes.json'), els('osm_ways.json')) for n in l if n['type'] == 'node'}
def ring(w):
    o = []
    for i in w['nodes'][:-1]:
        x, y = fwd.transform(ND[i]['lon'], ND[i]['lat']); o.append((round(x - 552140, 2), round(5278520 - y, 2)))
    return o
parts = {}
for w in E:
    if w['type'] == 'way' and 'building:part' in w.get('tags', {}) and all(i in ND for i in w['nodes']):
        r = ring(w); parts[f'{r[0][0]:.1f},{r[0][1]:.1f}'] = r
a0 = a1 = k = 0
for f in glob.glob('public/data/c/*.json'):
    d = json.load(open(f, encoding='utf8')); ch = False
    for b in d.get('b', []):
        if b['r']['t'] != 'f' or not b['r']['u']: continue
        if b['i'] in OSM and all(p in parts for p in OSM[b['i']]):
            hi = max(u['y1'] for u in b['r']['u']); lo = min(u['y0'] for u in b['r']['u']); mid = max(u['y1'] for u in b['r']['u'] if u['y0'] <= lo + .1)
            b['r']['u'] = [dict(p=[v for q in parts[p] for v in q], y0=lo, y1=mid) for p in OSM[b['i']]]; ch = True; continue
        B = Polygon(list(zip(b['p'][::2], b['p'][1::2]))).buffer(0)
        for u in b['r']['u']:
            n = len(u['p']) // 2
            if n < 14: continue
            P = Polygon(list(zip(u['p'][::2], u['p'][1::2]))).buffer(0); S = P.buffer(1, join_style=2).buffer(-1, join_style=2).simplify(1.7)
            S = S.intersection(B) if S.is_valid else S
            if S.geom_type == 'MultiPolygon': S = max(S.geoms, key=lambda g: g.area)
            if S.geom_type != 'Polygon' or S.is_empty or abs(S.area - P.area) > .14 * P.area + 4: continue
            c = list(S.exterior.coords)[:-1]
            if len(c) > n * .8: continue
            a0 += n; a1 += len(c); k += 1; u['p'] = [round(v, 2) for q in c for v in q]; h = [[round(v, 2) for q in list(i.coords)[:-1] for v in q] for i in S.interiors if Polygon(i).area > 6]
            if h: u['h'] = h
            else: u.pop('h', None)
            ch = True
    if ch: json.dump(d, open(f, 'w', encoding='utf8'), separators=(',', ':'), ensure_ascii=False)
print(k, 'upper storeys straightened,', a0, 'corners to', a1)
