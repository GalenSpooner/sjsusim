"""Moves street trees that the canopy data put on a carriageway back to the kerb, or drops them when there is no room. Run after process.py; safe to repeat."""
import json, glob, math
from shapely.geometry import LineString, Point
from shapely.strtree import STRtree
E = json.load(open('public/data/nav.json', encoding='utf8'))['car']['e']
R = [(LineString(list(zip(e['p'][::2], e['p'][1::2]))), e['w'] / 2) for e in E]
S = STRtree([r[0] for r in R]); moved = gone = 0
def bad(x, z):
    p = Point(x, z); w = None
    for k in S.query(p.buffer(13)):
        d = R[k][0].distance(p)
        if d < R[k][1] + .35 and (w is None or d - R[k][1] < w[0]): w = (d - R[k][1], k)
    return w
for f in glob.glob('public/data/c/*.json'):
    c = json.load(open(f, encoding='utf8')); t = c.get('t', []); o = []; ch = 0
    for i in range(0, len(t), 5):
        q = t[i:i + 5]; w = bad(q[0], q[1])
        if w:
            ch = 1; l, h = R[w[1]]; p = Point(q[0], q[1]); n = l.interpolate(l.project(p)); d = math.hypot(q[0] - n.x, q[1] - n.y)
            if d < .4: gone += 1; continue
            q[0], q[1] = round(n.x + (q[0] - n.x) / d * (h + 1.2), 2), round(n.y + (q[1] - n.y) / d * (h + 1.2), 2)
            if bad(q[0], q[1]): gone += 1; continue
            moved += 1
        o += q
    if ch: c['t'] = o; json.dump(c, open(f, 'w', encoding='utf8'), separators=(',', ':'), ensure_ascii=False)
print('moved', moved, 'dropped', gone)
