"""Downloads the real data for the city around the campus: OpenStreetMap streets, buildings, parks and trees, USGS aerial photographs (public domain) and AWS terrarium elevation tiles.
Usage: python -I tools/fetch_outer.py <cache>"""
import sys, os, site, json, math, time, urllib.request, urllib.parse
from concurrent.futures import ThreadPoolExecutor
sys.path.append(site.getusersitepackages())
from pyproj import Transformer
C = sys.argv[1]; os.makedirs(C + '/img', exist_ok=True); os.makedirs(C + '/osm', exist_ok=True); os.makedirs(C + '/dem', exist_ok=True)
UA = {'User-Agent': 'uw-sim-data-fetch/0.1'}; EX, NY = 552140, 5278520; inv = Transformer.from_crs(32610, 4326, always_xy=True)
BOX = (-4608, -4096, 4096, 6656)
def get(u, f, data=None, tries=5):
    if os.path.exists(f): return True
    for k in range(tries):
        try: b = urllib.request.urlopen(urllib.request.Request(u, data=data, headers=UA), timeout=200).read(); break
        except Exception as e:
            if '404' in str(e): return False
            time.sleep(5 * (k + 1) if data is None else 25 * (k + 1))
    else: print('failed', u[:90], flush=True); return False
    open(f + '.tmp', 'wb').write(b); os.replace(f + '.tmp', f); return True
def tiles(z, x0, z0, x1, z1):
    n = 2 ** z; P = [inv.transform(x + EX, NY - q) for x in (x0, x1) for q in (z0, z1)]; X = [(lo + 180) / 360 * n for lo, _ in P]; Y = [(1 - math.asinh(math.tan(math.radians(la))) / math.pi) / 2 * n for _, la in P]
    return [(z, x, y) for x in range(int(min(X)), int(max(X)) + 1) for y in range(int(min(Y)), int(max(Y)) + 1)]
jobs = []
for a in (tiles(16, BOX[0] - 60, BOX[1] - 60, BOX[2] + 60, BOX[3] + 60), tiles(14, -12900, -12900, 12900, 12900), tiles(12, -40000, -40000, 40000, 40000), tiles(10, -130000, -130000, 130000, 130000), tiles(13, 26000, 73000, 57000, 104000)):
    jobs += [(f'https://basemap.nationalmap.gov/arcgis/rest/services/USGSImageryOnly/MapServer/tile/{z}/{y}/{x}', f'{C}/img/{z}_{x}_{y}.jpg') for z, x, y in a]
jobs += [(f'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png', f'{C}/dem/{z}_{x}_{y}.png') for z, x, y in tiles(14, BOX[0] - 400, BOX[1] - 400, BOX[2] + 400, BOX[3] + 400)]
print('tiles', len(jobs), flush=True)
with ThreadPoolExecutor(6) as p: r = list(p.map(lambda j: get(*j), jobs))
print('tiles done, missing', r.count(False), flush=True)
# streets, buildings, parks and trees from a ready-made OpenStreetMap extract of Seattle (ODbL)
os.makedirs(C + '/pbf', exist_ok=True); PBF = C + '/pbf/Seattle.osm.pbf'; get('https://download.bbbike.org/osm/bbbike/Seattle/Seattle.osm.pbf', PBF)
import osmium
P = [inv.transform(x + EX, NY - z) for x in (BOX[0] - 100, BOX[2] + 100) for z in (BOX[1] - 100, BOX[3] + 100)]; LO0, LO1, LA0, LA1 = min(p[0] for p in P), max(p[0] for p in P), min(p[1] for p in P), max(p[1] for p in P)
HW = set('motorway trunk primary secondary tertiary residential unclassified living_street service footway path cycleway pedestrian steps motorway_link trunk_link primary_link secondary_link tertiary_link'.split()); out = {'b': [], 'r': [], 'a': []}
def kind(t):
    if t.get('building', 'no') != 'no': return 'b'
    if t.get('highway') in HW: return 'r'
    if 'landuse' in t or 'leisure' in t or 'natural' in t or t.get('amenity') == 'parking': return 'a'
need = {}; rels = []
for o in osmium.FileProcessor(PBF, osmium.osm.RELATION):
    t = dict(o.tags); k = kind(t)
    if k in ('a', 'b') and t.get('type') in ('multipolygon', 'building'): m = [(q.ref, q.role) for q in o.members if q.type == 'w']; rels.append((k, o.id, t, m)); need.update({r: None for r, _ in m})
for o in osmium.FileProcessor(PBF, osmium.osm.NODE | osmium.osm.WAY).with_locations():
    t = dict(o.tags)
    if o.is_node():
        if t.get('natural') == 'tree' and LO0 < o.location.lon < LO1 and LA0 < o.location.lat < LA1: out['a'].append({'type': 'node', 'id': o.id, 'lon': o.location.lon, 'lat': o.location.lat, 'tags': t})
        continue
    k = kind(t)
    if not k and o.id not in need: continue
    g = [{'lon': n.location.lon, 'lat': n.location.lat} for n in o.nodes if n.location.valid()]
    if o.id in need: need[o.id] = g
    if k and any(LO0 < p['lon'] < LO1 and LA0 < p['lat'] < LA1 for p in g): out[k].append({'type': 'way', 'id': o.id, 'tags': t, 'geometry': g})
for k, i, t, m in rels:
    M = [{'type': 'way', 'role': r, 'geometry': need[w]} for w, r in m if need.get(w)]
    if any(LO0 < p['lon'] < LO1 and LA0 < p['lat'] < LA1 for q in M for p in q['geometry']): out[k].append({'type': 'relation', 'id': i, 'tags': t, 'members': M})
for k, v in out.items(): json.dump({'elements': v}, open(f'{C}/osm/{k}_all.json', 'w', encoding='utf8')); print(k, len(v))
print('ALL DONE')
