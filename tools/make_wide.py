"""Real main roads from the mapped city out to Mount Rainier (OpenStreetMap, ODbL).
Usage: python -I tools/make_wide.py <cache> <outdir>"""
import sys, os, site, json, urllib.request, collections
sys.path.append(site.getusersitepackages())
from pyproj import Transformer
from shapely.geometry import LineString
C, O = sys.argv[1], sys.argv[2]; UA = {'User-Agent': 'uw-sim-data-fetch/0.1'}; EX, NY = 552140, 5278520
fwd = Transformer.from_crs(4326, 32610, always_xy=True); o = json.load(open(f'{O}/world.json', encoding='utf8'))['outer']; BOX = o['x0'], o['z0'], o['x0'] + o['w'] * o['cell'], o['z0'] + o['h'] * o['cell']
CL = {'motorway', 'trunk', 'primary', 'secondary', 'motorway_link', 'trunk_link'}; LO, LA = (-122.55, -121.45), (46.70, 47.78); PBF = f'{C}/pbf/washington.osm.pbf'
if not os.path.exists(PBF):
    r = urllib.request.urlopen(urllib.request.Request('https://download.geofabrik.de/north-america/us/washington-latest.osm.pbf', headers=UA), timeout=120); t = open(PBF + '.part', 'wb')
    while b := r.read(1 << 20): t.write(b)
    t.close(); os.replace(PBF + '.part', PBF)
print('extract', os.path.getsize(PBF), flush=True)
import osmium
W, at = [], {}
for w in osmium.FileProcessor(PBF, osmium.osm.WAY).with_filter(osmium.filter.KeyFilter('highway')):
    if w.tags['highway'] in CL and w.tags.get('tunnel') in (None, 'no'): W.append(dict(id=w.id, tags=dict(w.tags), nodes=[n.ref for n in w.nodes])); at.update(dict.fromkeys(W[-1]['nodes']))
print('ways', len(W), 'nodes', len(at), flush=True)
for n in osmium.FileProcessor(PBF, osmium.osm.NODE).with_filter(osmium.filter.IdFilter(at)): at[n.id] = (n.location.lon, n.location.lat)
W = [w for w in W if any(at[n] and LO[0] < at[n][0] < LO[1] and LA[0] < at[n][1] < LA[1] for n in w['nodes'])]
deg = collections.Counter(n for w in W for n in w['nodes']); xy = {}
for w in W:
    w['nodes'] = [n for n in w['nodes'] if at[n]]; x, y = fwd.transform([at[n][0] for n in w['nodes']], [at[n][1] for n in w['nodes']])
    for n, a, b in zip(w['nodes'], x, y): xy[n] = (round(a - EX, 1), round(NY - b, 1))
inb = lambda p: BOX[0] < p[0] < BOX[2] and BOX[1] < p[1] < BOX[3]
id, N, E = {}, [], []
def node(n):
    if n not in id: id[n] = len(N) // 2; N.extend(xy[n])
    return id[n]
for w in W:
    t = w['tags']; c = t['highway']; link = c.endswith('_link'); one = t.get('oneway') in ('yes', '1') or c == 'motorway'
    try: la = int(t.get('lanes', ''))
    except ValueError: la = 1 if link else 2 if one or c == 'secondary' else 4 if c == 'trunk' else 2
    run = [w['nodes'][0]]
    for n in w['nodes'][1:]:
        run.append(n)
        if deg[n] > 1 or n == w['nodes'][-1]:
            p = [xy[q] for q in run]
            if len(p) > 1 and not all(map(inb, p)) and p[0] != p[-1]:
                g = LineString(p).simplify(.6); E.append([node(run[0]), node(run[-1]), [v for q in g.coords for v in map(float, q)], round(g.length, 1), round(la * 3.6 + (2.4 if not link else 1.2), 1), c[:3], int(one), la])
            run = [n]
json.dump(dict(n=N, e=E), open(f'{O}/roads_wide.json', 'w'), separators=(',', ':')); print('nodes', len(N) // 2, 'edges', len(E), 'km', round(sum(e[3] for e in E) / 1000), os.path.getsize(f'{O}/roads_wide.json'))
