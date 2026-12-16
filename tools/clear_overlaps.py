"""Keeps map objects out of each other: street furniture, trees, parked cars, garden walls and outdoor stairs against buildings and one another, using each model's real size. An object that overlaps is moved to the nearest free spot, or dropped when there is none within a few feet. Run after process.py and clear_roads.py; safe to repeat."""
import json, glob, math, collections
from shapely.geometry import LineString, Point, Polygon
from shapely.strtree import STRtree
from shapely.prepared import prep
# half width, half depth in metres, as in src/world/world.ts
SIZE = dict(streetlamp=(.16, .16), lamp=(.2, .2), bench=(.92, .34), bollard=(.14, .14), bin=(.33, .33), recycle=(.95, .32), hydrant=(.2, .2), postbox=(.3, .3), vending=(.5, .42), picnic=(.95, .85), signal=(.16, .16), rock=(.8, .7), block=(.76, .32), stop=(.2, .2), bikerack=(1.4, .35), bookcase=(.32, .22), plaque=(.3, .2), busstop=(1.95, .8), art=(.9, .9))
FIRST = ['busstop', 'signal', 'stop', 'streetlamp', 'lamp', 'hydrant', 'art', 'plaque', 'bikerack', 'bench', 'picnic', 'vending', 'recycle', 'postbox', 'bookcase', 'rock', 'block', 'bin', 'bollard']
F = {f: json.load(open(f, encoding='utf8')) for f in sorted(glob.glob('public/data/c/*.json'))}
pr = lambda p: list(zip(p[::2], p[1::2])); n = collections.Counter()
build = []
for d in F.values():
    for b in d.get('b', []):
        g = Polygon(pr(b['p']), [pr(h) for h in b.get('h', []) if len(h) >= 6]); build.append(g if g.is_valid else g.buffer(0))
BT = STRtree(build)
def share(line):
    """Part of a line that runs inside buildings, 0 to 1."""
    return sum(line.intersection(build[k]).length for k in BT.query(line)) / (line.length or 1)
solid = []; roads = []; seen = set()
for d in F.values():
    for key, name in (('s', 'stairs'), ('w', 'wall')):
        keep = []
        for s in d.get(key, []):
            q = pr(s['p'])
            if len(q) < 2: n['dropped ' + name] += 1; continue
            l = LineString(q)
            if share(l) > .4: n['dropped ' + name] += 1; continue
            keep.append(s); solid.append(l.buffer(s['w'] / 2 + .1 if key == 's' else .35 if s['k'] == 'hedge' else .2, cap_style=3 if key == 's' else 2))
        if key in d: d[key] = keep
    for r in d.get('r', []):
        if r['c'] not in ('foo', 'pat', 'ste', 'ped', 'cyc') and not r.get('o'): roads.append(LineString(pr(r['p'])).buffer(r['w'] / 2 - .1, cap_style=2))
ST, RT = STRtree(solid), STRtree(roads)
class Grid:
    """Objects already placed, by 8 m square."""
    def __init__(s): s.g = collections.defaultdict(list)
    def add(s, g): x0, y0, x1, y1 = g.bounds; [s.g[i, j].append(g) for i in range(int(x0 // 8), int(x1 // 8) + 1) for j in range(int(y0 // 8), int(y1 // 8) + 1)]
    def hits(s, g): x0, y0, x1, y1 = g.bounds; return any(g.intersects(o) for i in range(int(x0 // 8), int(x1 // 8) + 1) for j in range(int(y0 // 8), int(y1 // 8) + 1) for o in s.g.get((i, j), ()))
put = Grid()
box = lambda x, z, a, w, h: Polygon([(x + math.cos(a) * u + math.sin(a) * v, z - math.sin(a) * u + math.cos(a) * v) for u, v in ((-w, -h), (w, -h), (w, h), (-w, h))])
touch = lambda tree, L, g: any(g.intersects(L[k]) for k in tree.query(g))
spots = [(0, 0)] + [(r * math.cos(a * math.pi / 8), r * math.sin(a * math.pi / 8)) for r in (.25, .5, .75, 1, 1.3, 1.6, 2, 2.5, 3) for a in range(16)]
def place(x, z, shape, clear, reach=3, kerb=False):
    """Nearest free spot, or None. `clear` is the larger outline that has to stay off buildings."""
    on = touch(RT, roads, Point(x, z))
    for dx, dz in spots:
        if math.hypot(dx, dz) > reach: break
        g = shape(x + dx, z + dz)
        if (kerb or not on and (dx or dz)) and touch(RT, roads, g): continue
        if touch(BT, build, clear(x + dx, z + dz)) or touch(ST, solid, g) or put.hits(g): continue
        put.add(g); return round(x + dx, 2), round(z + dz, 2)
    return None
for d in F.values(): # trees first: trunks keep their place, everything else gives way
    t = d.get('t', []); o = []
    for i in range(0, len(t), 5):
        x, z, h, k, c = t[i:i + 5]; r = .15 + h * .014; s = place(x, z, lambda a, b: Point(a, b).buffer(r, 4), lambda a, b: Point(a, b).buffer(max(r + .3, min(3, c * (.5 if k else .4))), 6), 3, True)
        if not s: n['dropped tree'] += 1; continue
        if s != (round(x, 2), round(z, 2)): n['moved tree'] += 1
        o += [*s, h, k, c]
    if 't' in d: d['t'] = o
P = [(FIRST.index(p[0]) if p[0] in FIRST else 99, d, p) for d in F.values() for p in d.get('p', [])]; gone = set()
for _, d, p in sorted(P, key=lambda q: q[0]):
    w, h = SIZE.get(p[0], (.3, .3)); s = place(p[1], p[2], lambda a, b: box(a, b, p[3], w, h), lambda a, b: box(a, b, p[3], w, h), .4 if p[0] == 'bollard' else 1.3 if p[0] in ('recycle', 'bin') else 3)
    if not s: gone.add(id(p)); n['dropped ' + p[0]] += 1; continue
    if s != (round(p[1], 2), round(p[2], 2)): n['moved ' + p[0]] += 1
    p[1], p[2] = s
for d in F.values():
    if 'p' in d: d['p'] = [p for p in d['p'] if id(p) not in gone]
    if 'v' in d: # parked cars
        keep = []
        for v in d['v']:
            g = box(v[0], v[1], v[2], 1.0, 2.3)
            if touch(BT, build, g) or touch(ST, solid, g) or put.hits(g): n['dropped car'] += 1; continue
            put.add(g); keep.append(v)
        d['v'] = keep
for f, d in F.items(): json.dump(d, open(f, 'w', encoding='utf8'), separators=(',', ':'), ensure_ascii=False)
# nobody walks or drives through a wall: those footpaths go, and those streets stop taking traffic (signals refer to streets by number, so they stay in the list)
N = json.load(open('public/data/nav.json', encoding='utf8')); core = [b.buffer(-.1) for b in build]; CT = STRtree(core)
def through(e): l = LineString(pr(e['p'])); return l.length and sum(l.intersection(core[k]).length for k in CT.query(l)) > .5
keep = [e for e in N['ped']['e'] if not through(e)]; n['dropped footpath'] += len(N['ped']['e']) - len(keep); N['ped']['e'] = keep
for e in N['car']['e']:
    if e['c'] not in ('ser', 'mot') and not e.get('y') and through(e): e['c'] = 'ser'; n['closed street'] += 1; print('closed', e.get('n'))
json.dump(N, open('public/data/nav.json', 'w', encoding='utf8'), separators=(',', ':'), ensure_ascii=False)
for k, v in sorted(n.items()): print(v, k)
