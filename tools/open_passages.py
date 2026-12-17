"""Finds where people walk or drive under buildings (OpenStreetMap passages, covered ways and upper floors that
overhang) and stores the open part of each footprint as b['ov'] = [{p, n}], n = storeys above the opening.
Usage: python -I tools/open_passages.py [--write]   (needs data/raw)"""
import sys, site, json, glob, os, math
sys.path.append(site.getusersitepackages()); sys.stdout.reconfigure(encoding='utf8')
from pyproj import Transformer
from shapely.geometry import Polygon, LineString, MultiPolygon
from shapely.ops import unary_union
fwd = Transformer.from_crs(4326, 32610, always_xy=True); R = lambda f: json.load(open('data/raw/' + f, encoding='utf8'))['elements'] if True else 0
def els(f):
    j = json.load(open('data/raw/' + f, encoding='utf8')); return j if isinstance(j, list) else j['elements']
E = {f: els(f) for f in ('osm_nodes.json', 'osm_ways.json', 'osm_buildings.json')}; ND = {n['id']: n for l in E.values() for n in l if n['type'] == 'node'}
def xy(i):
    n = ND.get(i)
    if n is None: return None
    x, y = fwd.transform(n['lon'], n['lat']); return x - 552140, 5278520 - y
def line(w): return [q for q in map(xy, w.get('nodes', [])) if q]
num = lambda v, d=0: float(str(v).split(';')[0]) if v is not None and str(v).split(';')[0].replace('.', '').replace('-', '').isdigit() else d
WID = {'footway': 3.4, 'pedestrian': 6, 'steps': 3.2, 'cycleway': 4, 'service': 6, 'secondary': 12, 'unclassified': 8}
ways = []
for w in E['osm_ways.json']:
    t = w.get('tags', {}); h = t.get('highway')
    if h in WID and (t.get('tunnel') == 'building_passage' or t.get('covered') in ('yes', 'arcade', 'colonnade')) and num(t.get('layer')) <= 0:
        g = line(w)
        if len(g) > 1: ways.append((LineString(g), WID[h], h, 2 if h in ('secondary', 'unclassified') else 1, t.get('name', '')))
up, down = [], []
for w in E['osm_buildings.json']:
    t = w.get('tags', {}); p = t.get('building:part')
    if w['type'] != 'way' or not p or p in ('roof', 'corridor'): continue
    g = line(w)
    if len(g) < 4: continue
    P = Polygon(g).buffer(0); m = num(t.get('building:min_level')); (up if m >= 1 else down).append((P, int(m)))
files = {f: json.load(open(f, encoding='utf8')) for f in glob.glob('public/data/c/*.json')}; names = {r['i']: r['name'] for r in json.load(open('public/data/registry.json', encoding='utf8')) if r.get('named')}
# Allen Library: the arcade between its wings is as tall as the building up to the bridge room
TALL = {2087: 3}; SKIP = {235, 4377}; total = 0
for f, d in files.items():
    ch = False
    for b in d.get('b', []):
        had = b.pop('ov', None); ch |= had is not None
        q = b['p']; c = (q[0], q[1])
        if not (-740 < c[0] < 520 and -800 < c[1] < 1000) or b['i'] in SKIP or b['s'] in ('house', 'shed'): continue
        P = Polygon(list(zip(q[::2], q[1::2]))).buffer(0)
        out = []
        u = [(p.intersection(P), m) for p, m in up if p.intersects(P)]; u = [(p, m) for p, m in u if p.area > 4]
        lo = unary_union([p for p, m in down if p.intersects(P)] or [Polygon()])
        # an overhang counts only when the ground floor below it is mapped too
        if u and lo.intersection(P).area > .12 * P.area:
            for m in sorted({m for _, m in u if m <= 3}):
                o = unary_union([p for p, k in u if k == m]).difference(lo.buffer(.05)); out.append((o, m))
        for g, w, h, n, _ in ways:
            o = g.buffer(w / 2, cap_style=2).intersection(P)
            if g.intersection(P).length > 2.5: out.append((g.buffer(w / 2 + .01, cap_style=3).intersection(P), TALL.get(b['i'], n)))
        if not out: continue
        done, L = Polygon(), []
        for o, n in sorted(out, key=lambda t: -t[1]):
            o = o.buffer(-.4).buffer(.4).difference(done.buffer(.02)).simplify(.08); done = done.union(o)
            for k in (o.geoms if hasattr(o, 'geoms') else [o]):
                if k.geom_type == 'Polygon' and k.area > 6: L.append((k, n))
        if not L: continue
        ar = sum(k.area for k, _ in L); print(b['i'], names.get(b['i'], ''), b['s'], f"{ar:.0f} of {P.area:.0f} m2", [(round(k.centroid.x), round(k.centroid.y), n, round(k.area)) for k, n in L][:8])
        if ar > .8 * P.area: print('   too much open, skipped'); continue
        n = max({n for _, n in L}, key=lambda n: sum(k.area for k, m in L if m == n)); O = unary_union([k.buffer(.01) for k, _ in L]); solid = P.difference(O)
        G = [k for k in (solid.geoms if hasattr(solid, 'geoms') else [solid]) if k.geom_type == 'Polygon' and k.area > 3]
        # outline with a corner wherever an opening starts or ends; 'hi' lists the edges that have no wall at the ground
        B = O.buffer(.03); ring, hi = [], []
        pt = list(P.exterior.coords)
        for A, Z in zip(pt, pt[1:]):
            S = LineString([A, Z]); I = S.intersection(B); cut = {0., S.length}
            for k in (I.geoms if hasattr(I, 'geoms') else [I]):
                if k.geom_type == 'LineString' and k.length > .3: cut |= {S.project(type(P.centroid)(k.coords[0])), S.project(type(P.centroid)(k.coords[-1]))}
            cut = sorted(cut); cut = [c for i, c in enumerate(cut) if i == 0 or c - cut[i - 1] > .15]
            for i, c in enumerate(cut[:-1] if S.length - cut[-1] < .16 else cut):
                m = S.interpolate((c + (cut[i + 1] if i + 1 < len(cut) else S.length)) / 2); q = S.interpolate(c)
                if B.contains(m): hi.append(len(ring))
                ring.append((round(q.x, 2), round(q.y, 2)))
        inner = []
        E_ = P.exterior.buffer(.06)
        for k in G:
            k = type(P)(k.exterior, k.interiors); from_ = [k.exterior, *k.interiors]
            for r in from_:
                cs = list(r.coords)
                for A, Z in zip(cs, cs[1:]):
                    m = LineString([A, Z])
                    if m.length > .25 and not E_.contains(m):
                        mx, mz = (A[0] + Z[0]) / 2, (A[1] + Z[1]) / 2; nx, nz = (Z[1] - A[1]) / m.length, -(Z[0] - A[0]) / m.length
                        if k.contains(type(P.centroid)(mx + nx * .05, mz + nz * .05)): nx, nz = -nx, -nz
                        inner.append([round(v, 2) for v in (*A, *Z, nx, nz)])
        rg = lambda r: [round(v, 2) for c in list(r.coords)[:-1] for v in c]
        b['ov'] = dict(n=n, o=[dict(p=rg(k.exterior), **({'h': [rg(i) for i in k.interiors]} if k.interiors else {})) for k, _ in L], p=[v for q in ring for v in q], hi=hi, w=inner); ch = True; total += 1
    if ch and '--write' in sys.argv: json.dump(d, open(f, 'w', encoding='utf8'), separators=(',', ':'), ensure_ascii=False)
print(total)
