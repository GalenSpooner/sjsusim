"""Adds straight walking lines across open plazas, which the mapped footpaths only touch at the edges. Re-running replaces earlier ones."""
import json, glob, math, random
from shapely.geometry import LineString, Polygon
from shapely.strtree import STRtree
PLAZAS = [(-286, 219, 66, 34), (47, 182, 34, 10), (-161, 464, 60, 8)]
F = 'public/data/nav.json'; d = json.load(open(F, encoding='utf8')); P = d['ped']; P['e'] = [e for e in P['e'] if e.get('n') != 'plaza']
B = []
for f in glob.glob('public/data/c/*.json'):
    for b in json.load(open(f, encoding='utf8')).get('b', []):
        q = b['p']; g = Polygon(list(zip(q[::2], q[1::2]))); B.append(g if g.is_valid else g.buffer(0))
T = STRtree(B); N = P['n']; used = {i for e in P['e'] for i in (e['a'], e['b'])}; R = random.Random(4)
for x, z, r, want in PLAZAS:
    ids = [i for i in used if math.hypot(N[2 * i] - x, N[2 * i + 1] - z) < r]; prs = [(a, b) for a in ids for b in ids if a < b]; R.shuffle(prs); n = 0
    for a, b in prs:
        p = (N[2 * a], N[2 * a + 1]); q = (N[2 * b], N[2 * b + 1]); L = math.dist(p, q)
        if L < 28 or n >= want: continue
        l = LineString([p, q]).buffer(1.4)
        if any(B[i].intersects(l) for i in T.query(l)): continue
        if (x, z) == (-161, 464) and LineString([p, q]).distance(Polygon([(x + 40 * math.cos(t / 8 * 6.283), z + 40 * math.sin(t / 8 * 6.283)) for t in range(8)])) < 1: continue
        P['e'].append({'a': a, 'b': b, 'p': [*p, *q], 'l': round(L, 1), 'w': 7, 'n': 'plaza'}); n += 1
    print((x, z), 'nodes', len(ids), 'added', n)
json.dump(d, open(F, 'w', encoding='utf8'), separators=(',', ':'), ensure_ascii=False)
