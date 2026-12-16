"""Pulls trees, props and parked vehicles out of building walls. A tree crown is narrowed to the room it has;
a tree with its trunk in or against a wall, or a prop or vehicle inside a footprint, is removed.
Usage: python tools/clear_clipping.py   (run after process.py; safe to run again)"""
import json, glob, os
from shapely.geometry import Polygon, Point
from shapely.strtree import STRtree
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'public', 'data', 'c')
files = {f: json.load(open(f, encoding='utf8')) for f in glob.glob(os.path.join(ROOT, '*.json'))}
pts = lambda r: list(zip(r[::2], r[1::2]))
B = [Polygon(pts(b['p']), [pts(h) for h in b.get('h', [])]).buffer(0) for d in files.values() for b in d.get('b', [])]
tree = STRtree(B)
def near(x, z, reach):
    p = Point(x, z)
    return min((B[i].distance(p) for i in tree.query(p.buffer(reach))), default=1e9)
cut = narrowed = props = cars = 0
for f, d in files.items():
    t, out = d.get('t', []), []
    for i in range(0, len(t), 5):
        x, z, h, k, r = t[i:i + 5]; gap = near(x, z, r + .5)
        if gap < 1.2: cut += 1; continue
        if r > gap + .4: r = round(gap + .4, 2); narrowed += 1
        out += [x, z, h, k, r]
    if 't' in d: d['t'] = out
    if 'p' in d: n = len(d['p']); d['p'] = [p for p in d['p'] if near(p[1], p[2], .5) > .15]; props += n - len(d['p'])
    if 'v' in d: n = len(d['v']); d['v'] = [v for v in d['v'] if near(v[0], v[1], 1.5) > .9]; cars += n - len(d['v'])
    json.dump(d, open(f, 'w', encoding='utf8'), separators=(',', ':'), ensure_ascii=False)
print(f'trees removed {cut}, crowns narrowed {narrowed}, props removed {props}, vehicles removed {cars}')
