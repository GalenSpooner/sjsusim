"""Turns raw GIS into game data. Run from data/raw: python ../../tools/process.py"""
import os, shutil, collections, random
from p_buildings import *
from brands import AM, cat, brand

random.seed(7)
# ---------------- roads, paths, areas
WID = {'motorway': 13, 'motorway_link': 6.5, 'primary': 12.5, 'primary_link': 6, 'secondary': 11.5, 'secondary_link': 6, 'tertiary': 10.5, 'residential': 8.2, 'unclassified': 7.5, 'living_street': 6.5, 'service': 5, 'footway': 2.2, 'cycleway': 3, 'path': 1.5, 'pedestrian': 4.5, 'steps': 2.4}
FOOT = ('footway', 'path', 'steps', 'pedestrian', 'cycleway')


def surf(t, d):
    s = t.get('surface', '')
    if s == 'asphalt': return 'A'
    if s in ('paving_stones', 'bricks', 'brick', 'sett'): return 'B'
    if s in ('gravel', 'fine_gravel', 'pebblestone', 'compacted'): return 'G'
    if s in ('dirt', 'ground', 'unpaved', 'woodchips', 'mulch'): return 'D'
    if s in ('wood', 'metal', 'concrete', 'paved', 'concrete:plates'): return 'C'
    return d


rd, ar, walls, steps, bridges, graph = [], [], [], [], [], []


def deck(g, w, pin):
    """Bridge deck profile from lidar first returns, pinned to the ground where the bridge lands."""
    L_ = LineString(g); n = max(2, int(L_.length / 4) + 1); P = [L_.interpolate(i / (n - 1), normalized=True) for i in range(n)]
    y = []
    for p in P:
        c, r = int(p.x - gx0), int(p.y - gz0); q = dsm[max(r - 1, 0):r + 2, max(c - 1, 0):c + 2]; y.append(float(np.median(q)) if q.size else 5.)
    gr = np.array([ground(p.x, p.y) for p in P]); y = np.maximum(np.array(y), gr)
    if n > 4: y = ndi.median_filter(y, 5, mode='nearest')
    if pin[0]: y[0] = gr[0]
    if pin[1]: y[-1] = gr[-1]
    if w < 5: y = np.linspace(y[0] if pin[0] else np.median(y), y[-1] if pin[1] else np.median(y), n)
    elif n > 6: y[1:-1] = ndi.gaussian_filter1d(y, 2, mode='nearest')[1:-1]
    return [(round(p.x, 2), round(float(v), 2), round(p.y, 2)) for p, v in zip(P, y)]


bend = collections.Counter(n for w in Wy.values() if w.get('tags', {}).get('bridge', 'no') != 'no' and 'highway' in w['tags'] for n in (w['nodes'][0], w['nodes'][-1]))
BH = {'wall': 1.1, 'retaining_wall': .9, 'fence': 1.7, 'hedge': 1.3, 'jersey_barrier': .85, 'guard_rail': .8}
for w in Wy.values():
    t = w.get('tags', {}); g = ring(N, w)
    if len(g) < 2 or not t: continue
    hw = t.get('highway'); closed = w['nodes'][0] == w['nodes'][-1] and len(g) > 3
    if hw in WID and t.get('indoor') != 'yes':
        tun = t.get('tunnel') in ('yes', 'covered')
        if closed and t.get('area') == 'yes':
            if not tun: ar.append(dict(k=surf(t, 'B' if hw == 'pedestrian' else 'C'), P=Polygon(g), t=t))
        else:
            la = num(t.get('lanes'), 0); wd = num(t.get('width')) or (max(la * 3.35 + (2.2 if hw in ('residential', 'tertiary', 'secondary') else .8), WID[hw] * .62) if la else WID[hw])
            if t.get('service') == 'parking_aisle': wd = 6
            if t.get('service') == 'driveway': wd = 3.2
            if t.get('footway') == 'sidewalk': wd = num(t.get('width'), 2.5)
            if t.get('footway') == 'crossing': wd = 3
            ft_ = hw in FOOT; one = t.get('oneway') == 'yes'
            q = dict(k=surf(t, 'C' if ft_ and hw != 'cycleway' else 'A'), c=hw, w=round(min(wd, 22), 1), g=g, o=one, la=int(la or (1 if one else 2)), x=t.get('footway') == 'crossing', xm=t.get('crossing:markings', t.get('crossing', '')), sv=t.get('service'), nodes=w['nodes'], br=None, sw=t.get('footway') == 'sidewalk', n=t.get('name'), tun=tun)
            br = t.get('bridge', 'no') != 'no'
            if br: q['br'] = deck(g, wd, (bend[w['nodes'][0]] < 2, bend[w['nodes'][-1]] < 2)); bridges.append(dict(p=q['br'], w=q['w'], c=hw, k=q['k']))
            if hw == 'steps' and not br and not tun: steps.append(dict(g=g, w=wd))
            if not tun and not br: rd.append(q)
            if t.get('access') not in ('private', 'no') or hw in ('footway', 'steps', 'pedestrian'): graph.append(q)
    bar = t.get('barrier')
    if bar in BH and PLAY.buffer(60).intersects(LineString(g)):
        walls.append(dict(k={'retaining_wall': 'wall', 'jersey_barrier': 'wall', 'guard_rail': 'fence'}.get(bar, bar), h=num(t.get('height'), BH[bar]), g=g))


def akind(t):
    s, l, u, n, a = (t.get(k) for k in ('surface', 'leisure', 'landuse', 'natural', 'amenity'))
    if a == 'parking' and t.get('parking') not in ('multi-storey', 'underground', 'rooftop', 'street_side'): return 'P'
    if a == 'parking_space': return 'Q'
    if l == 'pitch': return {'artificial_turf': 'T', 'grass': 'L', 'tartan': 'R', 'clay': 'D'}.get(s) or {'tennis': 'N', 'basketball': 'N', 'american_football': 'T', 'soccer': 'T', 'running': 'R'}.get(t.get('sport', '').split(';')[0], 'L')
    if l == 'track': return 'R'
    if l == 'swimming_pool' or a == 'fountain' or n == 'water': return 'H'
    if l == 'outdoor_seating': return 'C'
    if l == 'playground' or n == 'beach' or u in ('construction', 'brownfield', 'farmland', 'allotments'): return 'D'
    if u in ('grass', 'recreation_ground', 'meadow', 'cemetery') or l in ('park', 'garden', 'golf_course') or t.get('golf'): return 'L'
    if u == 'flowerbed' or n in ('shrubbery', 'scrub', 'heath', 'wetland', 'grassland'): return 'S'
    if n == 'wood' or u == 'forest': return 'W'
    if u in ('retail', 'commercial', 'industrial'): return 'U'
    if t.get('man_made') == 'pier': return 'J'


for w in Wy.values():
    t = w.get('tags', {})
    if not t or w['nodes'][0] != w['nodes'][-1] or 'highway' in t or 'building' in t: continue
    k = akind(t)
    if k and len(ring(N, w)) > 3: ar.append(dict(k=k, P=Polygon(ring(N, w)).buffer(0), t=t))
for r in R:
    t = r.get('tags', {})
    if 'building' in t or r['id'] == 5268488: continue
    k = surf(t, 'B') if t.get('highway') == 'pedestrian' else akind(t); P = poly_of(N, Wy, r) if k else None
    if P: ar.append(dict(k=k, P=P.buffer(0), t=t))
ar = [a for a in ar if not a['P'].is_empty]
lake = float(np.median(dtm2[dtm2 < 5.2])); wm = ndi.binary_opening(dtm < lake + .12, iterations=2); lab, n = ndi.label(wm)
wm = np.isin(lab, 1 + np.where(np.array(ndi.sum(wm, lab, range(1, n + 1))) > 3000)[0])
out = np.where(wm, lake - np.minimum(.25 + ndi.distance_transform_edt(wm) * .22, 4), dtm)
print('lake', lake, 'water', wm.mean())

# ---------------- trees: mapped nodes plus canopy maxima from lidar
bm = np.zeros((H, W), bool)


def stamp(M, P):
    r = mask(P)
    if r: M[r[1]] |= r[0]


for b in B: stamp(bm, b['P'].buffer(1.2))
for d in bridges: stamp(bm, LineString([(p[0], p[2]) for p in d['p']]).buffer(d['w'] / 2 + 1.5))
for q in rd:
    if q['c'].startswith('motorway') or q['c'] in ('primary', 'secondary'): stamp(bm, LineString(q['g']).buffer(q['w'] * .36))
chm = ndi.grey_opening(np.clip(np.where(bm | wm, 0, dsm - dtm), 0, 62), size=3); cs = ndi.gaussian_filter(chm, .9)
A_ = aer.astype(np.int16); green = ndi.uniform_filter((A_[:, :, 1] - A_[:, :, 0]).astype(np.float32), 5)
mx = ((ndi.maximum_filter(cs, 9) == cs) & (cs > 11) | (ndi.maximum_filter(cs, 6) == cs) & (cs > 3.6) & (cs <= 11)) & (green > -6)
rs, cc = np.where(mx); trees, cell = [], {}


def near(x, z, d):
    i, j = int(x // 6), int(z // 6)
    return any(math.hypot(x - q[0], z - q[1]) < d for a in (-1, 0, 1) for b in (-1, 0, 1) for q in cell.get((i + a, j + b), ()))


def put(x, z, h, k, cr): q = (x, z, h, k, cr); trees.append(q); cell.setdefault((int(x // 6), int(z // 6)), []).append(q)


quad = next((a['P'] for a in ar if a['t'].get('name') == 'The Quad'), Point(0, 0)).buffer(6)


def kind(t, x, z):
    s = ' '.join(t.get(k, '') for k in ('genus', 'species', 'species:en')).lower()
    if quad.contains(Point(x, z)) or 'prunus' in s or 'cherry' in s: return 2
    if t.get('leaf_type') == 'needleleaved' or any(k in s for k in ('pinus', 'pseudots', 'sequoia', 'cedr', 'thuja')): return 1
    return 0 if t.get('leaf_type') == 'broadleaved' else None


for e in nodes:
    if e['tags'].get('natural') != 'tree': continue
    c, r = int(e['x'] - gx0), int(e['z'] - gz0)
    if not (3 < c < W - 3 and 3 < r < H - 3) or near(e['x'], e['z'], 1): continue
    h = float(cs[r - 2:r + 3, c - 2:c + 3].max()); h = h if h > 3 else 4.5 + hsh(e['id']) % 30 / 10; k = kind(e['tags'], e['x'], e['z'])
    put(e['x'], e['z'], h, k if k is not None else int(h > 24), min(max(h * .23, 1.4), 7))
no = len(trees)
for i in np.argsort(-cs[rs, cc]):
    r, c = rs[i], cc[i]; x, z = float(c + gx0 + .5), float(r + gz0 + .5); h = float(cs[r, c])
    if not (3 < r < H - 3 and 3 < c < W - 3) or near(x, z, max(2.2, min(h * .17, 4.5))): continue
    pk = h - float(np.mean([cs[r - 3, c], cs[r + 3, c], cs[r, c - 3], cs[r, c + 3]])); k = int((pk > h * .24 and h > 13) or h > 30)
    if quad.contains(Point(x, z)): k = 2
    put(x, z, h, k, min(max(h * (.15 if k == 1 else .25), 1.3), 7.5))
print('trees mapped', no, 'total', len(trees), collections.Counter(t[3] for t in trees))

# ---------------- props, street lamps, parked cars
PK = {('amenity', 'bench'): 'bench', ('amenity', 'waste_basket'): 'bin', ('amenity', 'recycling'): 'recycle', ('amenity', 'bicycle_parking'): 'bikerack', ('highway', 'street_lamp'): 'lamp', ('highway', 'stop'): 'stop', ('highway', 'traffic_signals'): 'signal', ('highway', 'bus_stop'): 'busstop', ('barrier', 'bollard'): 'bollard', ('emergency', 'fire_hydrant'): 'hydrant', ('leisure', 'picnic_table'): 'picnic', ('amenity', 'post_box'): 'postbox', ('amenity', 'vending_machine'): 'vending', ('natural', 'rock'): 'rock', ('tourism', 'artwork'): 'art', ('historic', 'memorial'): 'plaque', ('amenity', 'public_bookcase'): 'bookcase', ('barrier', 'block'): 'block'}
inb = lambda x, z: any(B[k]['P'].contains(Point(x, z)) for k in pt.query(Point(x, z)))
al = [LineString(q['g']) for q in rd]; alt = STRtree(al); props = []
carq = [q for q in rd if q['c'] not in FOOT]; cl = [LineString(q['g']) for q in carq]; ct = STRtree(cl)


def along(l, s):
    a, b = l.interpolate(max(0, s - .5)), l.interpolate(min(l.length, s + .5)); m = math.hypot(b.x - a.x, b.y - a.y) or 1
    p = l.interpolate(s); return p.x, p.y, (b.x - a.x) / m, (b.y - a.y) / m


for e in nodes:
    for kv, v in PK.items():
        if e['tags'].get(kv[0]) != kv[1]: continue
        x, z = e['x'], e['z']
        if inb(x, z): break
        q = ct.nearest(Point(x, z)); l = cl[q]
        if v in ('stop', 'signal') and l.distance(Point(x, z)) < 1:
            _x, _z, dx, dz = along(l, l.project(Point(x, z))); sg = -1 if e['tags'].get('direction', e['tags'].get('traffic_signals:direction')) == 'backward' else 1; o = carq[q]['w'] / 2 + .8
            x += -dz * o * sg; z += dx * o * sg; rot = math.atan2(-dx * sg, -dz * sg)
        else:
            l = cl[q] if v == 'busstop' else al[alt.nearest(Point(x, z))]; p = l.interpolate(l.project(Point(x, z))); rot = math.atan2(p.x - x, p.y - z)
        nm = e['tags'].get('name') if v in ('art', 'plaque') else None
        props.append([v, round(x, 2), round(z, 2), round(rot, 2)] + ([nm] if nm else [])); break
lampg = collections.defaultdict(list)
def lampnear(x, z, d=24): return any(math.hypot(a - x, b - z) < d for i in (-1, 0, 1) for j in (-1, 0, 1) for a, b in lampg[int(x // 24) + i, int(z // 24) + j])
def lampadd(x, z): lampg[int(x // 24), int(z // 24)].append((x, z))
for p in props:
    if p[0] == 'lamp': lampadd(p[1], p[2])
for q, l in zip(carq, cl):
    if q['c'] not in ('primary', 'secondary', 'tertiary', 'residential') or not PLAY.intersects(l): continue
    s = 12
    while s < l.length:
        x, z, dx, dz = along(l, s); sd = 1 if int(s / 34) % 2 else -1; o = q['w'] / 2 + .7; x -= dz * o * sd; z += dx * o * sd; p = Point(x, z)
        if PLAY.contains(p) and not lampnear(x, z) and not inb(x, z) and all(cl[k].distance(p) > carq[k]['w'] / 2 + .3 for k in ct.query(p.buffer(12))):
            props.append(['streetlamp', round(x, 2), round(z, 2), round(math.atan2(dz * sd, -dx * sd), 2)]); lampadd(x, z)
        s += 34
cars, cg = [], set()


def car(x, z, a):
    k = (int(x // 2.6), int(z // 2.6))
    if any((k[0] + i, k[1] + j) in cg for i, j in ((0, 0), (1, 0), (-1, 0), (0, 1), (0, -1))) or inb(x, z) or not PLAY.contains(Point(x, z)): return
    cg.add(k); cars.append([round(x, 2), round(z, 2), round(a, 2)])


for a in ar:
    if a['k'] == 'Q' and a['P'].area < 30 and hsh(a['P'].wkt) % 10 < 6:
        r = list(a['P'].minimum_rotated_rectangle.exterior.coords); e = max((r[0], r[1]), (r[1], r[2]), key=lambda s: math.dist(*s)); c = a['P'].centroid; car(c.x, c.y, math.atan2(e[1][0] - e[0][0], e[1][1] - e[0][1]))
lots = [a['P'].buffer(-1.6) for a in ar if a['k'] == 'P']; lt = STRtree(lots)
for q, l in zip(carq, cl):
    lot = q['c'] == 'service' and q['sv'] in ('parking_aisle', None); street = q['c'] in ('residential', 'tertiary', 'unclassified') and q['w'] > 7
    if not lot and not street: continue
    s = 4 if lot else 9
    while s < l.length - (4 if lot else 9):
        x0, z0, dx, dz = along(l, s)
        for sd in (1, -1):
            o = 5.9 if lot else q['w'] / 2 - 1; x, z = x0 - dz * o * sd, z0 + dx * o * sd; p = Point(x, z)
            if random.random() > .53: continue
            if lot:
                if any(lots[k].contains(p) for k in lt.query(p)) and all(cl[k].distance(p) > 4.6 for k in ct.query(p.buffer(5))): car(x, z, math.atan2(-dz * sd, dx * sd))
            elif all(cl[k] is l or cl[k].distance(p) > carq[k]['w'] / 2 + 2 for k in ct.query(p.buffer(12))): car(x, z, math.atan2(dx * sd, dz * sd))
        s += 2.75 if lot else 6.4
print('props', collections.Counter(p[0] for p in props), 'cars', len(cars))

# ---------------- shops with fictional names
pois, seen = [], set()
isp = lambda t: 'shop' in t or t.get('amenity') in AM or t.get('leisure') == 'fitness_centre'
for t, x, z, bi in [(e['tags'], e['x'], e['z'], None) for e in nodes if isp(e['tags'])] + [(b['t'], b['c'].x, b['c'].y, i) for i, b in enumerate(B) if isp(b['t'])]:
    if not PLAY.contains(Point(x, z)) or t.get('shop') == 'vacant' or not t.get('name'): continue
    if bi is None:
        bi = int(pt.nearest(Point(x, z)))
        if B[bi]['P'].distance(Point(x, z)) > 4: continue
    b = B[bi]; k = cat(t); best = None
    for a, d, l, n in walls_of(b):
        if l < 3.4: continue
        s = LineString([a, d]); p = s.interpolate(min(max(s.project(Point(x, z)), 1.7), l - 1.7))
        if not free(p.x, p.y, n): continue
        o = Point(p.x + n[0] * 2.5, p.y + n[1] * 2.5); sc = s.distance(Point(x, z)) + foot[ft.nearest(o)].distance(o) * 1.3 + 30 * any(q['b'] == bi and math.hypot(q['x'] - p.x, q['z'] - p.y) < 3.4 for q in pois)
        if best is None or sc < best[0]: best = (sc, p.x, p.y, *n)
    if best and best[0] < 45: pois.append(dict(n=brand(t['name'], k, seen), k=k, b=bi, x=round(best[1], 2), z=round(best[2], 2), nx=round(best[3], 3), nz=round(best[4], 3), uw=int(b['uw'])))
pois = [p for p in pois if not (p['uw'] and p['k'] == 'service')]  # campus offices are rooms of their building, not shops
print('pois', len(pois), collections.Counter(p['k'] for p in pois))


# ---------------- navigation graphs
def mkgraph(recs):
    cnt = collections.Counter(); nid, P, E = {}, [], []
    for q in recs:
        for k, n in enumerate(q['nodes']): cnt[n] += 2 if k in (0, len(q['nodes']) - 1) else 1
    def gid(n):
        if n not in nid: nid[n] = len(P); P.append(N[n])
        return nid[n]
    for q in recs:
        ns = [n for n in q['nodes'] if n in N]; s = 0
        for k in range(1, len(ns)):
            if cnt[ns[k]] < 2 and k < len(ns) - 1: continue
            pts = [N[n] for n in ns[s:k + 1]]; L_ = LineString(pts).length
            if L_ > .3 and any(PLAY.buffer(25).contains(Point(p)) for p in (pts[0], pts[-1])): E.append((gid(ns[s]), gid(ns[k]), pts, q, L_))
            s = k
    par = list(range(len(P)))
    def f(a):
        while par[a] != a: par[a] = par[par[a]]; a = par[a]
        return a
    for e in E: par[f(e[0])] = f(e[1])
    big = collections.Counter(f(e[0]) for e in E).most_common(1)[0][0]; E = [e for e in E if f(e[0]) == big]
    us = sorted({n for e in E for n in e[:2]}); mp = {o: i for i, o in enumerate(us)}; res = []
    for a, b, pts, q, L_ in E:
        e = {'a': mp[a], 'b': mp[b], 'p': r2(pts), 'l': round(L_, 1), 'w': q['w'], 'c': q['c'][:3]}
        if q['o']: e['o'] = 1
        if q['la'] != 2: e['la'] = q['la']
        if q['x']: e['x'] = 1
        if q['sw']: e['s'] = 1
        if q['n']: e['n'] = q['n']
        if q['br']:
            dl = LineString([(p[0], p[2]) for p in q['br']]); ds = [0]
            for u, v in zip(q['br'], q['br'][1:]): ds.append(ds[-1] + math.hypot(u[0] - v[0], u[2] - v[2]))
            e['y'] = [round(float(np.interp(dl.project(Point(p)), ds, [p_[1] for p_ in q['br']])), 2) for p in pts]
        res.append(e)
    return {'n': r2([P[o] for o in us]), 'e': res}


carG = mkgraph([q for q in graph if not q['tun'] and q['c'] in ('primary', 'secondary', 'tertiary', 'residential', 'unclassified', 'living_street', 'service', 'primary_link', 'secondary_link') and q['sv'] not in ('driveway', 'drive-through')])
pedG = mkgraph([q for q in graph if not q['tun'] and q['c'] in FOOT + ('living_street',)])
print('car edges', len(carG['e']), 'ped edges', len(pedG['e']))

# ---------------- write
O = '../../public/data'; shutil.rmtree(O, ignore_errors=True); os.makedirs(O + '/c')
jd = lambda f, o: open(O + '/' + f, 'w', encoding='utf8').write(json.dumps(o, separators=(',', ':'), ensure_ascii=False))
hmin = float(out.min()) - 1; o2 = out[:H // 2 * 2, :W // 2 * 2].reshape(H // 2, 2, W // 2, 2).mean((1, 3))
np.round((o2 - hmin) * 300).clip(0, 65535).astype('<u2').tofile(O + '/terrain.bin'); jd('nav.json', {'car': carG, 'ped': pedG})
C = collections.defaultdict(lambda: collections.defaultdict(list)); ck = lambda x, z: (math.floor(x / CH), math.floor(z / CH)); reg = []
for i, b in enumerate(B):
    t = b['t']; d = dict(i=i, **rp(b['P']), g=round(b['g'], 2), gm=round(b['gx'], 2), e=round(b['eh'], 2), tp=round(b['top'], 1), r=b['roof'], s=b['st'], c=b['wc'], rc=b['rcol'], f=b['fl'])
    if b['play']: d['en'] = [e[:5] for e in b['en']]
    else: d['bg'] = 1
    if b['uw']:
        d['uw'] = len(reg)
        nm = t.get('name') or t.get('official_name') or ('UW %s %s' % ((t.get('building') if t.get('building') not in ('yes', None) else 'facility').replace('_', ' ').title(), t.get('ref') or abs(hsh(b['id'])) % 10000))
        reg.append(dict(i=i, name=nm, named=bool(t.get('name')), ref=t.get('ref'), aliases=[t[k] for k in ('alt_name', 'official_name', 'short_name', 'old_name') if k in t], x=round(b['c'].x, 1), z=round(b['c'].y, 1), area=round(b['P'].area), height=round(b['top'], 1), eave=round(b['eh'], 1), floors=b['fl'], floorsSource='osm' if b['lev'] else 'lidar estimate', heightSource='osm or default' if b['new'] else 'usgs lidar 2021', footprintSource=b['src'], kind=t.get('building'), use=t.get('amenity') or t.get('shop') or t.get('leisure'), built=t.get('start_date'), wikidata=t.get('wikidata'), entrances=[dict(x=e[0], z=e[1], main=e[4], source=e[5]) for e in b['en']], interior='inferred, no public floorplan'))
    C[ck(b['c'].x, b['c'].y)]['b'].append(d)


def cells(g, m):
    x0, z0, x1, z1 = g.bounds
    for i in range(math.floor((x0 - m) / CH), math.floor((x1 + m) / CH) + 1):
        for j in range(math.floor((z0 - m) / CH), math.floor((z1 + m) / CH) + 1): yield i, j, box(i * CH - m, j * CH - m, (i + 1) * CH + m, (j + 1) * CH + m)


for q in rd:
    l = LineString(q['g'])
    for i, j, bx in cells(l, 12):
        for g in lines(l.intersection(bx)):
            if g.length < .1: continue
            d = dict(k=q['k'], c=q['c'][:3], w=q['w'], p=r2(g.coords))
            if q['x']: d['x'] = 1 if any(k in q['xm'] for k in ('zebra', 'ladder', 'marked', 'traffic_signals', 'yes', 'lines')) and 'unmarked' not in q['xm'] else 2
            if q['o']: d['o'] = 1
            if q['la'] != 2: d['la'] = q['la']
            if q['sv']: d['sv'] = q['sv'][:3]
            C[i, j]['r'].append(d)
OR = 'ULPWSDCABGTRNQJH'; ars = sorted(ar, key=lambda a: (OR.index(a['k']), -a['P'].area))
for a in ars:
    sp = a['t'].get('sport')
    for i, j, bx in cells(a['P'], 2):
        for g in polys(a['P'].intersection(bx)):
            if g.area < .5: continue
            d = dict(k=a['k'], **rp(g.simplify(.08)))
            if sp and a['P'].geom_type == 'Polygon': d['sp'] = sp.split(';')[0]; d['fr'] = r2(list(a['P'].minimum_rotated_rectangle.exterior.coords)[:4])
            C[i, j]['a'].append(d)
for t in trees: C[ck(t[0], t[1])]['t'] += [round(t[0], 1), round(t[1], 1), round(t[2], 1), t[3], round(t[4], 1)]
for p in props: C[ck(p[1], p[2])]['p'].append(p)
for c in cars: C[ck(c[0], c[1])]['v'].append(c)
for w in walls:
    for i, j, bx in cells(LineString(w['g']), 0):
        for g in lines(LineString(w['g']).intersection(bx)):
            if g.length > .3: C[i, j]['w'].append(dict(k=w['k'], h=w['h'], p=r2(g.coords)))
for s in steps: m = LineString(s['g']).interpolate(.5, normalized=True); C[ck(m.x, m.y)]['s'].append(dict(p=r2(s['g']), w=round(s['w'], 1)))
for d in bridges: m = d['p'][len(d['p']) // 2]; C[ck(m[0], m[2])]['d'].append(dict(p=[v for p in d['p'] for v in p], w=d['w'], c=d['c'][:3], k=d['k']))
keys = []
for (i, j), c in C.items():
    if i * CH < gx0 - CH or i * CH > gx0 + W or j * CH < gz0 - CH or j * CH > gz0 + H: continue
    jd(f'c/{i}_{j}.json', c); keys.append([i, j])
places = [dict(n=a['t']['name'], x=round(a['P'].representative_point().x, 1), z=round(a['P'].representative_point().y, 1)) for a in ar if a['t'].get('name') and PLAY.contains(a['P'].representative_point())] + [dict(n=p[4], x=p[1], z=p[2]) for p in props if len(p) > 4]
jd('world.json', dict(origin=[OX, OY], x0=gx0, z0=gz0, w=W // 2, h=H // 2, cell=2, hmin=hmin, hs=1 / 300, lake=round(lake, 2), chunk=CH, chunks=keys, play=r2(list(PLAY.exterior.coords)[:-1]), campus=[r2(list(p.simplify(2).exterior.coords)) for p in polys(CAMP)], places=places))
jd('registry.json', reg); jd('pois.json', pois)
cv2.imwrite(O + '/aerial.jpg', cv2.resize(aer, (1425, 1295), interpolation=cv2.INTER_AREA)[:, :, ::-1], [1, 80])

# ---------------- phone map
S = .8; im = np.full((int(H * S), int(W * S), 3), (226, 232, 236), np.uint8); F = lambda g: np.round((np.array(g) - [gx0, gz0]) * S * 8).astype(np.int32)
im[cv2.resize(wm.astype(np.uint8), (im.shape[1], im.shape[0]), interpolation=0) > 0] = (214, 176, 132)
CO = dict(L=(176, 214, 186), P=(216, 218, 220), W=(150, 196, 160), S=(168, 208, 178), T=(140, 200, 150), R=(120, 130, 200), U=(224, 228, 232), B=(190, 198, 222), N=(170, 200, 150))
for a in ars:
    if a['k'] in CO:
        for p in polys(a['P']): cv2.fillPoly(im, [F(p.exterior.coords)], CO[a['k']], 16, 3)
for lo in (1, 0):
    for q in sorted(rd, key=lambda q: q['w']):
        if q['c'] in FOOT:
            if not lo and not q['sw']: cv2.polylines(im, [F(q['g'])], False, (236, 246, 250), 1, 16, 3)
        else: cv2.polylines(im, [F(q['g'])], False, (178, 184, 190) if lo else (255, 255, 255) if q['c'][0] != 'm' else (120, 190, 240), max(1, int(q['w'] * S) + 2 * lo), 16, 3)
for b in B: cv2.fillPoly(im, [F(b['P'].exterior.coords)], (170, 120, 150) if b['uw'] else (200, 204, 210), 16, 3)
for d in bridges:
    if d['w'] > 5: cv2.polylines(im, [F([(p[0], p[2]) for p in d['p']])], False, (255, 255, 255), int(d['w'] * S), 16, 3)
cv2.imwrite(O + '/map.jpg', im, [1, 86])
print('chunks', len(keys), 'registry', len(reg), 'MB', sum(os.path.getsize(os.path.join(a, f)) for a, _, fs in os.walk(O) for f in fs) / 1e6)
