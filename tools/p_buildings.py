"""Building footprints (OSM + Seattle outlines), heights and roofs (USGS lidar), style and entrances."""
import json, math, numpy as np, re
from scipy import ndimage as ndi
from shapely.geometry import Polygon, LineString, Point, box
from shapely.ops import unary_union
from shapely.strtree import STRtree
from shapely import affinity
from geo import *

bN, bW, bR = load('osm_buildings.json')
N, Wy, R = load('osm_ways.json')
CAMP = unary_union([poly_of(N, Wy, r) for r in R if r['id'] == 5268488] + [Polygon(ring(N, Wy[412521866]))]).buffer(0)
nodes = json.load(open('osm_nodes.json', encoding='utf8'))['elements']
for e in nodes:
    x, y = T.transform(e['lon'], e['lat']); e['x'], e['z'] = x - OX, -(y - OY)
B = []


def addb(P, t, id, src):
    for q in polys(P.buffer(0)):
        if q.area < 9: continue
        q = q.simplify(.12)
        if q.geom_type == 'Polygon' and q.is_valid and box(gx0 + 4, gz0 + 4, gx0 + W - 4, gz0 + H - 4).contains(q): B.append(dict(P=q, t=t, id=id, src=src))


for i, w in bW.items():
    t = w.get('tags', {})
    if t.get('building', 'no') != 'no' and t.get('location') != 'underground':
        g = ring(bN, w)
        if len(g) > 3: addb(Polygon(g), t, i, 'osm')
for r in bR:
    if 'building' in r.get('tags', {}):
        P = poly_of(bN, bW, r)
        if P: addb(P, r['tags'], -r['id'], 'osm')
_tr = STRtree([b['P'] for b in B]); n0 = len(B); _add = []
for f in json.load(open('sea_outlines.geojson'))['features']:
    g = f['geometry']
    if not g: continue
    for c in ([g['coordinates']] if g['type'] == 'Polygon' else g['coordinates']):
        u = [T.transform(*p[:2]) for p in c[0]]; P = Polygon([(a - OX, -(b - OY)) for a, b in u]).buffer(0)
        if P.area >= 12 and sum(P.intersection(B[k]['P']).area for k in _tr.query(P)) < .25 * P.area: _add.append((P, f['properties']['OUTLINE_ID']))
for P, i in _add: addb(P, {'building': 'yes'}, 's%s' % i, 'seattle')
print('buildings', n0, '+ seattle', len(B) - n0)


def uwstyle(n, t):
    l = n.lower(); g = lambda *k: any(q in l for q in k)
    if g('suzzallo'): return 'gothic', '#c9b79c'
    if g('denny hall'): return 'stone', '#d3c4a4'
    if t.get('building') == 'parking' or g('garage', 'parking'): return 'garage', '#a9a59c'
    if g('shed', 'container', 'storage', 'shop', 'plant', 'utility', 'dock', 'boathouse', 'shellhouse', 'greenhouse', 'conservatory', 'fleet', 'golf', 'field house', 'indoor', 'tennis', 'corp yard', 'cyclotron', 'wind tunnel'): return 'industrial', '#9b9a92'
    if g('lewis hall', 'clark hall', 'parrington', 'architecture hall', 'eagleson'): return 'brickold', '#9a5a44'
    if g('savery', 'gerberding', 'smith hall', 'gowen'): return 'gothic', '#b98b69'
    if g('raitt', 'miller hall', 'art building', 'music building', 'thomson', 'johnson', 'guggenheim hall', 'anderson hall', 'hutchinson', 'hansee', 'mary gates', 'bagley', 'roberts hall', 'communications', 'henry art', 'winkenwerder', 'husky union'): return 'gothic', '#a5654b'
    if g('paccar', 'founders', 'gates', 'allen', 'life sciences', 'molecular', 'nanoes', 'foege', 'electrical', 'population health', 'burke', 'hans rosling', 'aerospace engineering and research', 'interdisciplinary', 'health sciences education', 'fishery', 'ocean sciences', 'intellectual', 'dempsey hall'): return 'glass', '#a7735c'
    if g('condon', 'gould', 'schmitz', 'mcmahon', 'kincaid', 'padelford', 'health sciences', 'magnuson', 'medical center', 'south campus', 'guthrie', 'marine sci', 'hitchcock', 'more hall', 'sieg', 'loew', 'edmundson', 'uw tower', 'portage bay b', 'wallace', 'ima '): return 'concrete', '#b4ada0'
    if g('alder', 'elm hall', 'poplar', 'maple', 'terry', 'lander', 'mccarty', 'oak hall', 'willow', 'madrona', 'cedar', 'mercer', 'stevens', 'nordheim'): return 'panel', '#9b5f4b'
    return 'brickmod', '#a06a53'


HOUSE = ['#8fa0a6', '#c9c3b2', '#6d7f72', '#b9a488', '#7a5f52', '#dcd8cc', '#556573', '#a77b5d', '#8a8f7d', '#e3dccb', '#4d5a55', '#b0b7b5', '#7d8ea3', '#c2b280']
BRK = ['#8d4f3c', '#a5624a', '#7b4436', '#b27b5c', '#94604b', '#6f4539', '#c0a083']
MOD = ['#d9d6cf', '#5d6468', '#8c8377', '#3f464b', '#b86f45', '#7c8b93', '#cfc7b8', '#47565e', '#9a4a3a']


def style(b):
    t = b['t']; k = t.get('building', 'yes'); A = b['P'].area; n = t.get('name', ''); h = hsh(b['id']); ht = b['eh']
    if b['uw']: return uwstyle(n, t)
    if k in ('garage', 'shed', 'carport', 'roof', 'garages', 'service'): return 'shed', HOUSE[h % len(HOUSE)]
    if k == 'parking' or 'arage' in n: return 'garage', '#a9a59c'
    if k in ('house', 'detached', 'semidetached_house', 'houseboat') or (k == 'yes' and A < 260 and ht < 11): return 'house', HOUSE[h % len(HOUSE)]
    if ht > 40: return 'glass', MOD[h % 9]
    if k in ('retail', 'commercial') or 'shop' in t or t.get('amenity') in ('restaurant', 'cafe', 'bank', 'fast_food', 'pub', 'bar'): return 'store', (BRK + MOD)[h % 16]
    if k in ('industrial', 'warehouse'): return 'industrial', '#9b9a92'
    if k == 'church' or t.get('amenity') == 'place_of_worship': return 'stone', '#b7a68a'
    if t.get('building:material') == 'brick': return 'brick', BRK[h % 7]
    if k in ('apartments', 'residential', 'dormitory', 'hotel', 'terrace'):
        return ('panel', MOD[h % 9]) if ht > 17 or h % 3 == 0 else ('brick', BRK[h % 7])
    if A > 350 and ht < 9: return 'store', (BRK + MOD)[h % 16]
    return ('brick', BRK[h % 7]) if h % 2 else ('panel', MOD[h % 9])


_campN = CAMP.buffer(3)


def isuw(t, P):
    o = ' '.join(t.get(k, '') for k in ('operator', 'operator:abbr', 'owner'))
    if 'University of Washington' in o or 'UW' in o.split(): return True
    return _campN.contains(P.representative_point()) and t.get('building') not in ('house', 'houseboat', 'apartments')


for b in B:
    P, t = b['P'], b['t']; b['c'] = P.representative_point(); b['play'] = PLAY.contains(b['c']); b['uw'] = b['play'] and isuw(t, P)
    gs = [ground(*p) for p in P.exterior.coords]; b['g'], b['gx'] = min(gs), max(gs)
    lev = num(t.get('building:levels')); tagh = num(t.get('height'))
    r = mask(P, -.9) or mask(P); v = None; col = np.array([120, 118, 115])
    if r and r[0].sum() > 4: v = dsm[r[1]][r[0]] - b['g']; col = np.median(aer[r[1]][r[0]], 0)
    b['rcol'] = '#%02x%02x%02x' % tuple(int(q) for q in np.clip(col * .92, 30, 225))
    est = tagh or (lev * 3.5 + 1 if lev else 0)
    if v is None or len(v) < 5: v = np.full(9, est or 4.)
    b['new'] = False
    if (np.median(v) < 2.4 and t.get('building') not in ('roof', 'carport')) or (est > 9 and np.percentile(v, 85) < est * .6):
        v = np.full(9, est or (9 if P.area > 200 else 4.5)); b['new'] = True
    b['v'], b['lev'], b['eh'], b['ang'] = v, lev, float(np.median(v)), domang(P)

for b in B:
    P, t, v = b['P'], b['t'], b['v']; A = P.area; b['st'], b['wc'] = style(b); b['roof'] = None; pitch = False; r = mask(P)
    if not b['new'] and r and A < 4200 and b['st'] not in ('glass', 'garage', 'concrete', 'panel', 'store'):
        m, s = r; d = ndi.distance_transform_edt(np.pad(m, 1))[1:-1, 1:-1][m]; h = dsm[s][m] - b['g']; dm = min(d.max(), 9)
        if dm > 2.2:
            q = d > 1
            if q.sum() > 12:
                dd = np.minimum(d[q], dm); k, _a = np.polyfit(dd, h[q], 1); pitch = .2 < k < 1.8 and np.corrcoef(dd, h[q])[0, 1] > .38
    if b['st'] == 'house' and not b['new']: pitch = pitch or b['eh'] < 8
    if t.get('roof:shape') in ('gabled', 'hipped', 'cross_gabled', 'half-hipped') and r: pitch = True
    if t.get('roof:shape') == 'flat': pitch = False
    if pitch:
        rs, lf = rects(P, b['ang'], 7 if b['uw'] else 4)
        if rs and lf < .35:
            m, s = r; h = dsm[s] - b['g'] if not b['new'] else np.full(m.shape, b['eh']); d = ndi.distance_transform_edt(np.pad(m, 1))[1:-1, 1:-1]
            q = m & (d <= 2.2) & (d > 1); eave = max(float(np.percentile(h[q] if q.sum() > 3 else h[m], 45)), 2.3); out = []
            for cx, cz, w, l in rs:
                a = b['ang']
                if l > w: w, l, a = l, w, a + math.pi / 2
                q = mask(affinity.rotate(box(cx - w / 2, cz - .9, cx + w / 2, cz + .9), a, use_radians=True))
                rh = float(np.percentile(dsm[q[1]][q[0]] - b['g'], 60)) if q and q[0].any() and not b['new'] else eave + l * .3
                hip = 0
                for sg in (-1, 1):
                    c_, r_ = int(cx + sg * (w / 2 - 1.3) * math.cos(a) - gx0), int(cz + sg * (w / 2 - 1.3) * math.sin(a) - gz0)
                    if 0 <= c_ < W and 0 <= r_ < H and dsm[r_, c_] - b['g'] < eave + (rh - eave) * .5: hip += 1
                rh = min(max(rh, eave + l * .16), eave + l * .62); out.append([round(x, 3) for x in (cx, cz, w, l, a, rh)] + [int(hip == 2)])
            b['roof'] = {'t': 'g', 'r': out}; b['eh'] = eave
    if not b['roof']:
        eh = b['eh']
        if A > 250 and not b['new']:
            hi, ed = np.histogram(v, bins=np.arange(0, max(v.max(), 3) + 1.5, 1.5)); hi = ndi.gaussian_filter1d(hi.astype(float), .7)
            k = next((i for i in range(len(hi)) if hi[i] > .16 * len(v) and ed[i] >= 2), None)
            if k is not None:
                q = v[(v >= ed[k] - .4) & (v < ed[k + 1] + .4)]
                if len(q): eh = float(np.median(q))
            b['eh'] = max(eh, 2.6); b['roof'] = {'t': 'f', 'u': tiers(P, b['g'], b['ang'], b['eh'])}
        else: b['eh'] = max(eh, 2.4); b['roof'] = {'t': 'f', 'u': []}
    b['top'] = max([b['eh']] + [u['y1'] for u in b['roof'].get('u', [])] + [q[5] for q in b['roof'].get('r', [])])
    fh = {'house': 2.9, 'panel': 3.2, 'brick': 3.1, 'gothic': 4.1, 'stone': 4.2}.get(b['st'], 3.9)
    b['fl'] = max(1, int(b['lev'] or round((b['eh'] - .4) / fh)))
print('gabled', sum(b['roof']['t'] == 'g' for b in B), 'tiers', sum(len(b['roof'].get('u', [])) for b in B), 'newer than lidar', sum(b['new'] for b in B), 'uw', sum(b['uw'] for b in B))

# ---- entrances: mapped OSM nodes first, otherwise inferred from the nearest path
pt = STRtree([b['P'] for b in B])
foot = [LineString(ring(N, w)) for w in Wy.values() if w.get('tags', {}).get('highway') in ('footway', 'pedestrian', 'path', 'steps', 'living_street', 'service', 'residential') and w['tags'].get('tunnel') != 'yes' and len(ring(N, w)) > 1]
ft = STRtree(foot)


def walls_of(b):
    """Yield outward facing wall segments: (a, b, length, normal)."""
    c = list(b['P'].exterior.coords)
    for a, d in zip(c, c[1:]):
        l = math.dist(a, d)
        if l < .6: continue
        n = ((d[1] - a[1]) / l, -(d[0] - a[0]) / l); m = ((a[0] + d[0]) / 2, (a[1] + d[1]) / 2)
        if b['P'].contains(Point(m[0] + n[0] * .2, m[1] + n[1] * .2)): n = (-n[0], -n[1])
        yield a, d, l, n


def free(x, z, n, k=1.6):
    q = Point(x + n[0] * k, z + n[1] * k)
    return not any(B[i]['P'].contains(q) for i in pt.query(q))


for b in B: b['en'] = []
_ext = STRtree([b['P'].exterior for b in B])
for e in nodes:
    k = e['tags'].get('entrance')
    if not k or k in ('home', 'garage', 'service'): continue
    q = Point(e['x'], e['z']); b = B[_ext.nearest(q)]; best = None
    if b['P'].exterior.distance(q) > 1.5: continue
    for a, d, l, n in walls_of(b):
        if l < 1.9: continue
        s = LineString([a, d]); p = s.interpolate(min(max(s.project(q), .95), l - .95)); c = s.distance(q) + (0 if free(p.x, p.y, n) else 5)
        if best is None or c < best[0]: best = (c, p.x, p.y, *n)
    if best and best[0] < 4 and not any(math.hypot(best[1] - o[0], best[2] - o[1]) < 5 for o in b['en']): b['en'].append([round(float(v), 3) for v in best[1:]] + [int(k == 'main'), 'osm'])
for b in B:
    if b['en'] or not b['play']: continue
    cand = []
    for a, d, l, n in walls_of(b):
        if l < 2.2: continue
        x, z = (a[0] + d[0]) / 2, (a[1] + d[1]) / 2
        if not free(x, z, n): continue
        o = Point(x + n[0] * 2, z + n[1] * 2); cand.append((foot[ft.nearest(o)].distance(o) - min(l, 30) * .35 + abs(ground(x, z) - b['g']) * 1.5, x, z, *n))
    cand.sort()
    b['en'] = [[round(float(v), 3) for v in q[1:]] + [int(i == 0), 'inferred'] for i, q in enumerate(cand[:2 if b['uw'] and b['P'].area > 900 else 1])]
for b in B:
    if b['en'] and not any(e[4] for e in b['en']): b['en'][0][4] = 1
print('uw without entrance', [b['t'].get('name', b['id']) for b in B if b['uw'] and not b['en']])
