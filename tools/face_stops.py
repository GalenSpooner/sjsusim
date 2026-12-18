"""Bus shelters: turns each one to face the street it serves and stands it on the pavement right behind the kerb, clear of walls, trees and street furniture.
The map data only gives a point for a stop, so without this they face whichever footpath is nearest. Run after clear_overlaps.py. Safe to run again. --check only reports."""
import json, glob, math, sys
from shapely.geometry import LineString, Point, Polygon
from shapely.strtree import STRtree
FOOT = {'foo', 'pat', 'ste', 'ped', 'cyc', 'mot'}
# route 45 of the Dawg Metro has its own shelters here (src/vehicles/transit.ts), so the plain ones go
METRO = [(-588.3, -354.7), (-491.8, -151.1)]
F = {f: json.load(open(f, encoding='utf8')) for f in sorted(glob.glob('public/data/c/*.json'))}
pr = lambda p: list(zip(p[::2], p[1::2])); R = []; hard = []; small = []; gone = moved = turned = stuck = 0
for d in F.values():
    for r in d.get('r') or []:
        if r['c'] not in FOOT: R.append((LineString(pr(r['p'])), r['c'], r.get('w') or 6))
    for b in d.get('b') or []:
        g = Polygon(pr(b['p'])); hard.append(g if g.is_valid else g.buffer(0))
    for s in d.get('s') or []: hard.append(LineString(pr(s['p'])).buffer(s['w'] / 2 + .1))
    for w in d.get('w') or []: hard.append(LineString(pr(w['p'])).buffer(.25))
    t = d.get('t') or []
    for i in range(0, len(t), 5): small.append(Point(t[i], t[i + 1]).buffer(.35))
    for p in d.get('p') or []:
        if p[0] != 'busstop': small.append(Point(p[1], p[2]).buffer(.45))
main = [q for q in R if q[1] != 'ser']; HT, ST = STRtree(hard), STRtree(small)
MT, AT = STRtree([q[0] for q in main]), STRtree([q[0] for q in R]); width = lambda q, x, z: 11.5 if q[1] in ('sec', 'ter') and abs(x + 571) < 9 and -765 < z < 330 else q[2]
box = lambda x, z, a: Polygon([(x + math.cos(a) * u + math.sin(a) * v, z - math.sin(a) * u + math.cos(a) * v) for u, v in ((-2.1, -.95), (2.9, -.95), (2.9, .75), (-2.1, .75))])
def street(x, z):
    q = main[MT.nearest(Point(x, z))]
    return q if q[0].distance(Point(x, z)) < 16 else R[AT.nearest(Point(x, z))]
def free(x, z, a, w, line):
    g = box(x, z, a)
    return not any(g.intersects(hard[k]) for k in HT.query(g)) and not any(g.intersects(small[k]) for k in ST.query(g)) and g.distance(line) > w / 2 - .05 and not any(m[0] is not line and g.distance(m[0]) < m[2] / 2 - .2 for m in (main[k] for k in MT.query(g.buffer(10))))
wrong = lambda a, b: abs(math.atan2(math.sin(a - b), math.cos(a - b)))
for f, d in F.items():
    keep = []
    for p in d.get('p') or []:
        if p[0] != 'busstop': keep.append(p); continue
        if any(math.hypot(p[1] - x, p[2] - z) < 4 for x, z in METRO): gone += 1; continue
        keep.append(p); x, z = p[1:3]; l, c, w = q = street(x, z); w = width(q, x, z); s = l.project(Point(x, z)); n = l.interpolate(s); dist = math.hypot(n.x - x, n.y - z)
        if dist < .5: stuck += 1; print('on the centre line', x, z); continue
        want = w / 2 + 1.1; best = None; side = None
        for off in [k * e for k in range(0, 15) for e in ((1, -1) if k else (1,))]:
            t = s + off
            if not 2 < t < l.length - 2: continue
            a, b, o = l.interpolate(t - .5), l.interpolate(t + .5), l.interpolate(t); m = math.hypot(b.x - a.x, b.y - a.y); nx, nz = -(b.y - a.y) / m, (b.x - a.x) / m
            if side is None: side = 1 if (x - n.x) * nx + (z - n.y) * nz > 0 else -1
            for e in (0, .5, 1, 1.6, 2.4):
                X, Z, A = o.x + nx * side * (want + e), o.y + nz * side * (want + e), math.atan2(-nx * side, -nz * side)
                if free(X, Z, A, w, l): best = (X, Z, A); break
            if best: break
        if not best: # nowhere clear: at least face the street
            stuck += 1; best = (x, z, math.atan2(n.x - x, n.y - z)); print('no clear spot', x, z, c)
        if wrong(p[3], best[2]) > .05: turned += 1
        if math.hypot(best[0] - x, best[1] - z) > .05: moved += 1
        p[1], p[2], p[3] = round(best[0], 2), round(best[1], 2), round(best[2], 2)
    if 'p' in d: d['p'] = keep
print('turned', turned, 'moved', moved, 'removed', gone, 'left in place', stuck)
if '--check' in sys.argv: sys.exit(1 if turned else 0)
for f, d in F.items(): json.dump(d, open(f, 'w', encoding='utf8', newline=''), separators=(',', ':'), ensure_ascii=False)
