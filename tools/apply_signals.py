"""Puts one traffic signal on every approach of each junction OSM marks as signalled, and writes nav.sig for the light cycle.
Run after process.py. Safe to run again."""
import json, math, glob, collections
from pyproj import Transformer
O = 'public/data'; J = lambda p: json.load(open(p, encoding='utf8'))
T = Transformer.from_crs(4326, 32610, always_xy=True)
nav = J(O + '/nav.json'); g = nav['car']; N = g['n']; E = g['e']
adj = collections.defaultdict(list)
for i, e in enumerate(E): adj[e['a']].append((i, -1)); adj[e['b']].append((i, 1))   # 1: the edge ends here
J3 = [n for n in adj if len(adj[n]) >= 3]
raw = J('data/raw/osm_nodes.json'); raw = raw.get('elements', raw) if isinstance(raw, dict) else raw
on = set()
for e in raw:
    t = e.get('tags', {})
    if t.get('highway') != 'traffic_signals' or t.get('traffic_signals') in ('ramp_meter', 'blinker'): continue
    X, Y = T.transform(e['lon'], e['lat']); x, z = X - 552140, -(Y - 5278520)
    for n in J3:
        if math.hypot(N[2 * n] - x, N[2 * n + 1] - z) < 16: on.add(n)
# junctions of divided roads share one controller
grp = {}; gid = 0
for n in sorted(on):
    if n in grp: continue
    st = [n]; grp[n] = gid
    while st:
        a = st.pop()
        for b in on:
            if b not in grp and math.hypot(N[2 * a] - N[2 * b], N[2 * a + 1] - N[2 * b + 1]) < 30: grp[b] = gid; st.append(b)
    gid += 1
def into(i, s):
    """Unit direction of travel on arm i as it reaches the junction."""
    p = E[i]['p'] if s > 0 else [v for k in range(len(E[i]['p']) - 2, -1, -2) for v in E[i]['p'][k:k + 2]]
    x, z = p[-2], p[-1]; d = 0
    for k in range(len(p) - 4, -1, -2):
        d = math.hypot(x - p[k], z - p[k + 1])
        if d > 7: break
    return (x - p[k]) / d, (z - p[k + 1]) / d
from shapely.geometry import LineString
from shapely.strtree import STRtree
xs = {}
for f in glob.glob(O + '/c/*.json'):
    for r in J(f).get('r', []):
        if r.get('x') and len(r['p']) > 3: xs[tuple(r['p'])] = LineString(list(zip(r['p'][::2], r['p'][1::2])))
xs = list(xs.values()); xt = STRtree(xs)
def walk(i, s):
    """How far before the junction the first crosswalk on this approach lies, or 0."""
    p = E[i]['p']; l = LineString(list(zip(p[::2], p[1::2]))); best = 0
    for k in xt.query(l):
        q = l.intersection(xs[k])
        for g in getattr(q, 'geoms', [q]):
            if g.geom_type == 'Point': d = l.project(g); d = l.length - d if s > 0 else d; best = max(best, d if d < 30 else 0)
    return best
sig, posts, ref = [], [], {}
for n in sorted(on):
    arms = [(i, s, *into(i, s)) for i, s in adj[n]]; x, z = N[2 * n], N[2 * n + 1]
    if grp[n] not in ref: m = max(arms, key=lambda a: E[a[0]]['w']); ref[grp[n]] = (m[2], m[3])
    rx, rz = ref[grp[n]]
    for i, s, dx, dz in arms:
        e = E[i]
        if e.get('o') and s < 0 or e['c'] == 'ser': continue   # one way, leaving
        cross = max([E[j]['w'] for j, _, ax, az in arms if abs(ax * dx + az * dz) < .7] or [8]) / 2
        if e['l'] < cross + 10: continue
        ph = 0 if abs(dx * rx + dz * rz) > .7 else 1
        k = len(sig); sig.append([i, s, ph, grp[n], round(max(cross + 2, walk(i, s) + 3), 1)])
        px, pz = x + dx * (cross + 1.6) - dz * (e['w'] / 2 + 1), z + dz * (cross + 1.6) + dx * (e['w'] / 2 + 1)
        posts.append(['signal', round(px, 2), round(pz, 2), round(math.atan2(dz, -dx), 2), k])
def clear(x, z):
    """Pushes a post off any carriageway it landed on."""
    for _ in range(3):
        for e in E:
            p = e['p']
            for k in range(0, len(p) - 2, 2):
                ax, az, bx, bz = p[k:k + 4]; l = (bx - ax) ** 2 + (bz - az) ** 2 or 1; t = max(0, min(1, ((x - ax) * (bx - ax) + (z - az) * (bz - az)) / l)); qx, qz = ax + t * (bx - ax), az + t * (bz - az); d = math.hypot(x - qx, z - qz)
                if 0 < d < e['w'] / 2 + .6: f = (e['w'] / 2 + .7) / d; x, z = qx + (x - qx) * f, qz + (z - qz) * f
    return round(x, 2), round(z, 2)
nc = 0; left = list(posts)
for p in left: p[1], p[2] = clear(p[1], p[2])
for f in glob.glob(O + '/c/*.json'):
    c = J(f); cx, cz = map(int, f.replace('\\', '/').split('/')[-1][:-5].split('_')) if '_' in f.replace('\\', '/').split('/')[-1] else map(int, f.replace('\\', '/').split('/')[-1][:-5].split(','))
    old = c.get('p', []); c['p'] = [q for q in old if q[0] != 'signal'] + [q for q in posts if math.floor(q[1] / 128) == cx and math.floor(q[2] / 128) == cz]
    nc += sum(q[0] == 'signal' for q in c['p'])
    if c['p'] != old: json.dump(c, open(f, 'w', encoding='utf8'), separators=(',', ':'), ensure_ascii=False)
nav['sig'] = sig; json.dump(nav, open(O + '/nav.json', 'w', encoding='utf8'), separators=(',', ':'), ensure_ascii=False)
print('junctions', len(on), 'controllers', gid, 'approaches', len(sig), 'posts placed', nc)
