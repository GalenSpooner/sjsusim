"""Pitched slate roofs for the old campus halls whose lidar roof was stored as stacked boxes.
The footprint is shrunk inward in half-metre steps (mitred offsets, the same lines a straight skeleton gives); height per step comes from the lidar ridge.
Usage: python tools/apply_roofs.py   (run after process.py and apply_looks.py)"""
import json, glob, os
from shapely.geometry import Polygon, MultiPolygon
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'public', 'data', 'c')
# id: (rise cap in metres or None for the lidar ridge, slope limit)
PITCHED = {4366: (None, 1.0), 4354: (6.5, .95), 2087: (6.5, .95), 6: (None, .9), 2063: (None, 1.0), 51: (None, .9), 4353: (None, 1.15), 38: (None, .6)}
ring = lambda c: [round(v, 2) for p in list(c.coords)[:-1] for v in p]
polys = lambda g: [p for p in (g.geoms if isinstance(g, MultiPolygon) else [g]) if not p.is_empty and p.area > .05]
for f in glob.glob(os.path.join(ROOT, '*.json')):
    d = json.load(open(f, encoding='utf8')); hit = False
    for b in d.get('b', []):
        if b['i'] not in PITCHED: continue
        cap, smax = PITCHED[b['i']]; rise = min(cap or 99, b['tp'] - b['e']); pt = lambda r: list(zip(r[::2], r[1::2]))
        P = Polygon(pt(b['p']), [pt(h) for h in b.get('h', [])]).buffer(0).buffer(-.45, join_style=2).simplify(.12); lo, hi = 0, 40
        for _ in range(24): m = (lo + hi) / 2; lo, hi = (m, hi) if not P.buffer(-m, join_style=2).is_empty else (lo, m)
        slope = smax; step = .5; bands = []; dd = 0; cur = P
        while dd * slope < rise - .02 and not cur.is_empty:
            s = min(step, (rise - dd * slope) / slope); nx = P.buffer(-(dd + s), join_style=2, mitre_limit=4)
            for p in polys(cur): inner = [q for q in polys(nx) if p.buffer(.01).contains(q.representative_point())]; bands.append([round(b['e'] + dd * slope, 2), round(b['e'] + (dd + s) * slope, 2), ring(p.exterior), [ring(h) for h in p.interiors], [[ring(q.exterior), [ring(h) for h in q.interiors]] for q in inner]])
            cur = nx; dd += s
        b['r'] = {'t': 'k', 'b': bands, 'f': [[round(b['e'] + dd * slope, 2), ring(p.exterior), [ring(h) for h in p.interiors]] for p in polys(cur)]}; hit = True
        if b['i'] == 4366: b['rc'] = '#8f998b'; d['s'] = [s for s in d.get('s', []) if s['w'] != 10]  # green slate; the terrace stair is modelled in landmarks.ts
        print(b['i'], 'half width', round(lo, 1), 'rise', round(rise, 1), 'slope', round(slope, 2), 'bands', len(bands))
    if hit: json.dump(d, open(f, 'w', encoding='utf8'), separators=(',', ':'))
# Raised roof parts come from lidar cells clipped to the footprint, which leaves slivers a few centimetres wide: straighten them.
n = 0
for f in glob.glob('public/data/c/*.json'):
    d = json.load(open(f, encoding='utf8')); hit = False
    for b in d.get('b', []):
        for u in b['r'].get('u', []) if b['r'].get('t') == 'f' else []:
            P = Polygon(list(zip(u['p'][::2], u['p'][1::2]))).buffer(0)
            if P.geom_type != 'Polygon' or len(u['p']) < 12: continue
            Q = P.buffer(.7, join_style=2).buffer(-1.4, join_style=2).buffer(.7, join_style=2).simplify(.75)
            if Q.geom_type != 'Polygon' or Q.interiors or Q.area < P.area * .9: Q = P.simplify(.5)
            Q = Q.intersection(Polygon(list(zip(b['p'][::2], b['p'][1::2]))).buffer(0))
            if Q.geom_type != 'Polygon' or len(Q.exterior.coords) * 2 >= len(u['p']): continue
            u['p'] = [round(v, 2) for c in list(Q.exterior.coords)[:-1] for v in c]; n += 1; hit = True
    if hit: json.dump(d, open(f, 'w', encoding='utf8'), separators=(',', ':'), ensure_ascii=False)
print('straightened', n)
