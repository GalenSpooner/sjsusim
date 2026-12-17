"""Builds the open city around the campus from the files that fetch_outer.py downloaded: terrain, chunks in the same format as the campus, street navigation and ground photographs for the distance.
Usage: python -I tools/make_outer.py <cache> <public/data> [photo]"""
import sys, os, site, json, math, ast, glob, hashlib, collections, shutil, re
sys.path.append(site.getusersitepackages())
import numpy as np, cv2
from scipy import ndimage as ndi
from shapely.geometry import Polygon, LineString, Point, box
from shapely.ops import unary_union, polygonize
from shapely.strtree import STRtree
from shapely import affinity
from pyproj import Transformer
C, O = sys.argv[1], sys.argv[2]; EX, NY = 552140, 5278520; CH = 128; BOX = (-4608, -4096, 4096, 6656); ONLY = sys.argv[3] if len(sys.argv) > 3 else 'all'
inv = Transformer.from_crs(32610, 4326, always_xy=True); fwd = Transformer.from_crs(4326, 32610, always_xy=True)
# the campus builder's geometry helpers, without loading its survey rasters
src = ast.parse(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'geo.py'), encoding='utf8').read())
src.body = [n for n in src.body if isinstance(n, ast.FunctionDef) and n.name in ('polys', 'lines', 'num', 'domang', 'rects', 'hsh')]; exec(compile(src, 'geo', 'exec'))
M = json.load(open(f'{O}/world.json', encoding='utf8')); LAKE = M['lake']; IX0, IZ0 = M['x0'], M['z0']; IX1, IZ1 = IX0 + M['w'] * M['cell'], IZ0 + M['h'] * M['cell']


def mosaic(z, kind, X, Z):
    """Downloaded map tiles resampled at local metres."""
    out = None
    for i in range(0, X.shape[0], 512):
        lo, la = inv.transform(X[i:i + 512] + EX, NY - Z[i:i + 512]); n = 2 ** z * 256; px = (lo + 180) / 360 * n - .5; s = np.sin(np.radians(la)); py = (.5 - np.log((1 + s) / (1 - s)) / (4 * np.pi)) * n - .5
        a, b, c, d = int(px.min() // 256), int(px.max() // 256) + 1, int(py.min() // 256), int(py.max() // 256) + 1; m = np.zeros(((d - c + 1) * 256, (b - a + 1) * 256, 3), np.uint8)
        for ty in range(c, d + 1):
            for tx in range(a, b + 1):
                f = f'{C}/{kind}/{z}_{tx}_{ty}.' + ('png' if kind == 'dem' else 'jpg')
                im = cv2.imread(f, cv2.IMREAD_COLOR) if os.path.exists(f) else None
                if im is not None: m[(ty - c) * 256:(ty - c + 1) * 256, (tx - a) * 256:(tx - a + 1) * 256] = im
        if kind == 'dem': m = (m[:, :, 2].astype(np.float32) * 256 + m[:, :, 1] + m[:, :, 0].astype(np.float32) / 256 - 32768)
        r = cv2.remap(m, (px - a * 256).astype(np.float32), (py - c * 256).astype(np.float32), cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)
        if out is None: out = np.zeros(X.shape + r.shape[2:], r.dtype)
        out[i:i + 512] = r
    return out


# ---------------- ground photographs
rn = json.load(open(f'{O}/far.json'))['rn']
SH = [('a', -256, 1280, 11264, 4096, 16), ('b', 0, 0, 25600, 2048, 14), ('c', 0, 0, 80000, 2048, 12), ('d', 0, 0, 260000, 2048, 10), ('r', rn['x'], rn['z'], 30000, 2048, 13)]
if ONLY in ('all', 'photo'):
    for n, cx, cz, size, px, z in SH:
        k = 2 if n in 'ar' else 1; g = (np.arange(px * k) + .5) / (px * k) * size - size / 2; X, Z = np.meshgrid(cx + g, cz + g); im = mosaic(z, 'img', X, Z)
        if k > 1: im = cv2.resize(im, (px, px), interpolation=cv2.INTER_AREA)
        if n == 'a': bk = mosaic(14, 'img', *np.meshgrid(cx + (np.arange(px) + .5) / px * size - size / 2, cz + (np.arange(px) + .5) / px * size - size / 2)); m = ndi.binary_dilation(im.max(2) < 3, iterations=2); im[m] = bk[m]  # the close photograph is narrower than its square
        if n == 'd': m = ndi.binary_dilation(ndi.binary_opening(im.min(2) > 252, iterations=6), iterations=9); im[m] = (62, 66, 48)  # no photographs north of the border
        cv2.imwrite(f'{O}/photo_{n}.jpg', im, [1, 80]); print('photo', n, round(size / px, 1), 'm/px', os.path.getsize(f'{O}/photo_{n}.jpg'), flush=True)
    json.dump([dict(n=n, x=cx, z=cz, s=s) for n, cx, cz, s, _, _ in SH], open(f'{O}/photo.json', 'w'))
if ONLY == 'photo': sys.exit()

# ---------------- map features
ids = {'b': {}, 'r': {}, 'a': {}}
for k in ids:
    for f in glob.glob(f'{C}/osm/{k}_*.json'):
        for e in json.load(open(f, encoding='utf8'))['elements']: ids[k][e['type'], e['id']] = e
print({k: len(v) for k, v in ids.items()}, flush=True)


def xz(g):
    q = np.array([(p['lon'], p['lat']) for p in g if p]); x, y = fwd.transform(q[:, 0], q[:, 1]); return np.stack([np.asarray(x) - EX, NY - np.asarray(y)], 1)


def poly(e):
    try:
        if e['type'] == 'way':
            p = xz(e['geometry']); return Polygon(p).buffer(0) if len(p) > 3 and np.allclose(p[0], p[-1]) else None
        o, i = [[LineString(xz(m['geometry'])) for m in e['members'] if m['type'] == 'way' and (m['role'] == 'inner') == v and len(m.get('geometry', [])) > 1] for v in (False, True)]
        if not o: return None
        P = unary_union(list(polygonize(unary_union(o)))); return P.difference(unary_union(list(polygonize(unary_union(i))))) if i else P
    except Exception: return None


BB = box(BOX[0] - 40, BOX[1] - 40, BOX[2] + 40, BOX[3] + 40); INN = box(IX0, IZ0, IX1, IZ1); AR = []


def akind(t):
    s, l, u, n, a = (t.get(k) for k in ('surface', 'leisure', 'landuse', 'natural', 'amenity'))
    if a == 'parking' and t.get('parking') not in ('multi-storey', 'underground', 'rooftop', 'street_side'): return 'P'
    if l == 'pitch': return {'artificial_turf': 'T', 'grass': 'L', 'tartan': 'R', 'clay': 'D'}.get(s) or {'tennis': 'N', 'basketball': 'N', 'american_football': 'T', 'soccer': 'T'}.get(t.get('sport', '').split(';')[0], 'L')
    if l == 'track': return 'R'
    if n == 'water': return 'H'
    if l == 'playground' or n == 'beach' or u in ('construction', 'brownfield', 'allotments'): return 'D'
    if u in ('grass', 'recreation_ground', 'meadow', 'cemetery') or l in ('park', 'garden', 'golf_course'): return 'L'
    if u == 'flowerbed' or n in ('shrubbery', 'scrub', 'heath', 'wetland', 'grassland'): return 'S'
    if n == 'wood' or u == 'forest': return 'W'
    if u in ('retail', 'commercial', 'industrial', 'railway'): return 'U'


TN = []
for e in ids['a'].values():
    t = e.get('tags', {})
    if e['type'] == 'node': TN.append((e['lon'], e['lat'], t)); continue
    k = akind(t)
    if not k: continue
    P = poly(e)
    if P is None or P.is_empty or not P.intersects(BB): continue
    AR.append(dict(k=k, P=P.intersection(BB).simplify(.3), t=t))
wat = unary_union([a['P'] for a in AR if a['k'] == 'H' and a['P'].area > 20000])

# ---------------- terrain at 8 m, meeting the 2 m campus survey at its edge
CELL = 8; W, H = (BOX[2] - BOX[0]) // CELL, (BOX[3] - BOX[1]) // CELL; X, Z = np.meshgrid(BOX[0] + (np.arange(W) + .5) * CELL, BOX[1] + (np.arange(H) + .5) * CELL)
h = ndi.gaussian_filter(mosaic(14, 'dem', X, Z).astype(np.float32), .7)
d0 = (np.fromfile(f'{O}/terrain.bin', '<u2').reshape(M['h'], M['w']) * M['hs'] + M['hmin']).astype(np.float32)
CX, CZ = np.clip(X, IX0 + 4, IX1 - 4), np.clip(Z, IZ0 + 4, IZ1 - 4); ins = cv2.remap(ndi.uniform_filter(d0, 3), ((CX - IX0) / 2 - .5).astype(np.float32), ((CZ - IZ0) / 2 - .5).astype(np.float32), cv2.INTER_LINEAR)


def ras(g):
    m = np.zeros((H, W), np.uint8); f = lambda c: [np.round((np.array(c) - [BOX[0], BOX[1]]) / CELL - .5).astype(np.int32)]
    for p in polys(g):
        cv2.fillPoly(m, f(p.exterior.coords), 1)
        for i in p.interiors: cv2.fillPoly(m, f(i.coords), 0)
    return m > 0


SEA = (Z > 3600) & (X < -1700); wm = ras(wat); lab, nl = ndi.label(wm); lakew = np.zeros_like(wm)
for k in range(1, nl + 1):
    q = lab == k
    if abs(np.median(h[q]) - LAKE) < 2.2 and not (SEA & q).any(): lakew |= q
sea = ndi.binary_opening(SEA & (h < .9), iterations=2); print('lake', lakew.mean(), 'sea', sea.mean(), 'raw lake level', np.median(h[lakew]))
h = np.where(~lakew & ~SEA & (h < LAKE + .35), LAKE + .35, h); h = np.where(lakew, LAKE - np.minimum(.3 + ndi.distance_transform_edt(lakew) * 1.2, 4), h)
h = np.where(SEA & ~sea & (h < 1.9), 1.9, h); h = np.where(sea, 1 - np.minimum(.3 + ndi.distance_transform_edt(sea), 4), h)
dd = np.hypot(np.maximum(np.maximum(IX0 + 4 - X, X - IX1 + 4), 0), np.maximum(np.maximum(IZ0 + 4 - Z, Z - IZ1 + 4), 0)); w = np.clip(dd / 120, 0, 1); w = w * w * (3 - 2 * w)
off = ins - cv2.remap(h.astype(np.float32), ((CX - BOX[0]) / CELL - .5).astype(np.float32), ((CZ - BOX[1]) / CELL - .5).astype(np.float32), cv2.INTER_LINEAR); e_ = np.abs(off[(dd > 0) & (dd < 12)])
print('height step at the campus edge: median', np.median(e_), 'worst', e_.max()); h = np.where(dd == 0, ins, h + off * (1 - w))
hmin, hs = -5., .02; q16 = np.round((h - hmin) / hs).clip(0, 65535).astype('<u2'); q16.tofile(f'{O}/outer.bin'); h = q16 * hs + hmin


def ground(x, z):
    if IX0 + 2 < x < IX1 - 2 and IZ0 + 2 < z < IZ1 - 2: a, b, c, r, D = (x - IX0) / 2 - .5, (z - IZ0) / 2 - .5, M['w'], M['h'], d0
    else: a, b, c, r, D = (x - BOX[0]) / CELL - .5, (z - BOX[1]) / CELL - .5, W, H, h
    a = min(max(a, 0), c - 1.001); b = min(max(b, 0), r - 1.001); i, j = int(a), int(b); a -= i; b -= j
    return float((D[j, i] * (1 - a) + D[j, i + 1] * a) * (1 - b) + (D[j + 1, i] * (1 - a) + D[j + 1, i + 1] * a) * b)


# ---------------- aerial photograph at 2 m, for roof colours and real tree positions
PX = 2; aw, ah = (BOX[2] - BOX[0]) // PX, (BOX[3] - BOX[1]) // PX; AX, AZ = np.meshgrid(BOX[0] + (np.arange(aw) + .5) * PX, BOX[1] + (np.arange(ah) + .5) * PX); aer = mosaic(16, 'img', AX, AZ)[:, :, ::-1]; del AX, AZ


def pm(g, val, m):
    for p in polys(g): cv2.fillPoly(m, [np.round((np.array(p.exterior.coords) - [BOX[0], BOX[1]]) / PX - .5).astype(np.int32)], val)


# ---------------- streets
WID = {'motorway': 13, 'motorway_link': 6.5, 'trunk': 12.5, 'trunk_link': 6.5, 'primary': 12.5, 'primary_link': 6, 'secondary': 11.5, 'secondary_link': 6, 'tertiary': 10.5, 'tertiary_link': 6, 'residential': 8.2, 'unclassified': 7.5, 'living_street': 6.5, 'service': 5, 'footway': 2, 'cycleway': 3, 'path': 1.5, 'pedestrian': 4.5, 'steps': 2.4}; FOOT = ('footway', 'path', 'steps', 'pedestrian', 'cycleway'); rd = []


def surf(t, d):
    s = t.get('surface', '')
    return 'A' if s == 'asphalt' else 'B' if s in ('paving_stones', 'bricks', 'brick', 'sett') else 'G' if s in ('gravel', 'fine_gravel', 'pebblestone', 'compacted') else 'D' if s in ('dirt', 'ground', 'unpaved', 'woodchips', 'mulch') else 'C' if s in ('wood', 'metal', 'concrete', 'paved', 'concrete:plates') else d


for (_, i), e in ids['r'].items():
    t = e['tags']; hw = t['highway']; g = e.get('geometry')
    if not g or len(g) < 2 or t.get('tunnel') in ('yes', 'building_passage') or t.get('indoor') == 'yes' or t.get('area') == 'yes': continue
    L = LineString(xz(g))
    if L.length < .5 or not L.intersects(BB): continue
    la = num(t.get('lanes'), 0) or 0; wd = num(t.get('width')) or (max(la * 3.35 + (2.2 if hw in ('residential', 'tertiary', 'secondary') else .8), WID[hw] * .62) if la else WID[hw]); sv = t.get('service')
    wd = {'parking_aisle': 6, 'driveway': 3.2, 'alley': 4}.get(sv, wd); wd = {'sidewalk': 2, 'crossing': 3}.get(t.get('footway'), min(wd, 5) if hw in FOOT else wd); one = t.get('oneway') == 'yes'
    rd.append(dict(id=i, g=L, c=hw, w=round(min(wd, 22), 1), k=surf(t, 'C' if hw in FOOT and hw != 'cycleway' else 'A'), o=one, la=int(la or (1 if one else 2)), x=t.get('footway') == 'crossing', xm=t.get('crossing:markings', t.get('crossing', '')), sv=sv, br=t.get('bridge', 'no') != 'no', ly=num(t.get('layer'), 1) or 1))
drive = [q for q in rd if q['c'] not in FOOT and q['sv'] not in ('driveway', 'parking_aisle', 'alley') and not q['br']]; dt = STRtree([q['g'] for q in drive])

# ---------------- buildings
HOUSE = ['#8fa0a6', '#c9c3b2', '#6d7f72', '#b9a488', '#7a5f52', '#dcd8cc', '#556573', '#a77b5d', '#8a8f7d', '#e3dccb', '#4d5a55', '#b0b7b5', '#7d8ea3', '#c2b280']; BRK = ['#8d4f3c', '#a5624a', '#7b4436', '#b27b5c', '#94604b', '#6f4539', '#c0a083']; MOD = ['#d9d6cf', '#5d6468', '#8c8377', '#3f464b', '#b86f45', '#7c8b93', '#cfc7b8', '#47565e', '#9a4a3a']


def style(t, A, ht, q):
    k = t.get('building', 'yes')
    if k in ('garage', 'shed', 'carport', 'roof', 'garages', 'service'): return 'shed', HOUSE[q % 14]
    if k == 'parking': return 'garage', '#a9a59c'
    if k in ('house', 'detached', 'semidetached_house', 'houseboat') or (k == 'yes' and A < 260 and ht < 11): return 'house', HOUSE[q % 14]
    if ht > 40: return 'glass', MOD[q % 9]
    if k in ('retail', 'commercial') or 'shop' in t or t.get('amenity') in ('restaurant', 'cafe', 'bank', 'fast_food', 'pub', 'bar'): return 'store', (BRK + MOD)[q % 16]
    if k in ('industrial', 'warehouse'): return 'industrial', '#9b9a92'
    if k == 'church' or t.get('amenity') == 'place_of_worship': return 'stone', '#b7a68a'
    if k in ('school', 'university', 'hospital'): return 'brickmod', BRK[q % 7]
    if k in ('apartments', 'residential', 'dormitory', 'hotel', 'terrace'): return ('panel', MOD[q % 9]) if ht > 17 or q % 3 == 0 else ('brick', BRK[q % 7])
    if A > 350 and ht < 9: return 'store', (BRK + MOD)[q % 16]
    return ('brick', BRK[q % 7]) if q % 2 else ('panel', MOD[q % 9])


BD = []
for (ty, i), e in ids['b'].items():
    t = e.get('tags', {}); k = t.get('building', 'no')
    if k == 'no' or t.get('location') == 'underground': continue
    P0 = poly(e)
    if P0 is None: continue
    for P in polys(P0):
        if P.area < 12: continue
        c = P.representative_point()
        if not (BOX[0] < c.x < BOX[2] and BOX[1] < c.y < BOX[3]) or INN.contains(c): continue
        P = P.simplify(.25)
        if not P.is_valid or P.geom_type != 'Polygon' or P.area < 10: continue
        A = P.area; q = hsh(i); lev = num(t.get('building:levels')); tall = num(t.get('height')); ht = tall or (lev * 3.3 + 1 if lev else 0)
        if not ht: ht = 3 if A < 60 or k in ('garage', 'shed', 'carport', 'garages') else [5.6, 6.2, 4.2, 6.8][q % 4] if A < 330 else 7.5 if k in ('retail', 'commercial') or A > 2500 else [9.5, 12.5, 7.5][q % 3]
        ht = min(ht, 290); st, wc = style(t, A, ht, q); gs = [ground(*p) for p in P.exterior.coords]; g0, g1 = min(gs), max(gs); eh = ht; roof = None
        if st in ('house', 'shed', 'stone') and t.get('roof:shape') != 'flat':
            m = P.minimum_rotated_rectangle; b = list(m.exterior.coords); l1, l2 = math.dist(b[0], b[1]), math.dist(b[1], b[2])
            if A / max(m.area, 1) > .86: an = math.atan2(b[1][1] - b[0][1], b[1][0] - b[0][0]); rs, lf = [[m.centroid.x, m.centroid.y, l1, l2]], 0
            else: an = domang(P); rs, lf = rects(P, an, 3)
            if rs and lf < .4:
                if tall: eh = max(2.3, ht - min(min(r[2], r[3]) for r in rs) * .18)
                roof = {'t': 'g', 'r': []}
                for cx, cz, a, b in rs:
                    f = an
                    if b > a: a, b, f = b, a, f + math.pi / 2
                    roof['r'].append([round(v, 2) for v in (cx, cz, a, b, f, eh + b * [.24, .32, .4][q % 3])] + [int(q % 5 == 0)])
        r, s = int((c.y - BOX[1]) / PX), int((c.x - BOX[0]) / PX); col = np.clip(np.median(aer[max(r - 1, 0):r + 2, max(s - 1, 0):s + 2].reshape(-1, 3), 0), 34, 225).astype(int); up = (g1 - g0) * (1 if st == 'house' else .5)
        B = dict(i=20000 + len(BD), p=P, g=g0, gm=g1, e=eh + up, r=roof or {'t': 'f', 'u': []}, s=st, c=wc, rc='#%02x%02x%02x' % tuple(col), f=max(1, int(lev or round(ht / (2.9 if st == 'house' else 3.5)))), A=A, cc=c)
        for v in B['r'].get('r', []): v[5] = round(v[5] + up, 2)
        B['top'] = max([B['e']] + [v[5] for v in B['r'].get('r', [])]); BD.append(B)
print('buildings', len(BD), collections.Counter(b['s'] for b in BD), flush=True)
pt = STRtree([b['p'] for b in BD])
for b in BD:  # the front door faces the nearest street
    P = b['p']; b['en'] = []; c = list(P.exterior.coords); best = None
    if b['A'] < 45 or b['s'] in ('shed', 'garage'): continue
    for a, d in zip(c, c[1:]):
        l = math.dist(a, d)
        if l < 2.4: continue
        n = ((d[1] - a[1]) / l, -(d[0] - a[0]) / l); x, z = (a[0] + d[0]) / 2, (a[1] + d[1]) / 2
        if P.contains(Point(x + n[0] * .2, z + n[1] * .2)): n = (-n[0], -n[1])
        o = Point(x + n[0] * 2, z + n[1] * 2)
        if any(BD[j]['p'].contains(o) for j in pt.query(o)): continue
        s = drive[dt.nearest(o)]['g'].distance(o) - min(l, 12) * .3
        if best is None or s < best[0]: best = (s, x, z, *n)
    if best: b['en'] = [[round(float(v), 2) for v in best[1:]] + [1]]

# ---------------- trees: mapped ones, then tree crowns seen in the photograph
solid = np.zeros((ah, aw), np.uint8); wood = np.zeros((ah, aw), np.uint8)
for b in BD: pm(b['p'].buffer(1.5), 1, solid)
for q in rd: pm(q['g'].buffer(q['w'] / 2 + (1.2 if q['c'] not in FOOT else .3)), 1, solid)
pm(wat.buffer(3), 1, solid)
for a in AR:
    if a['k'] in 'TRNP': pm(a['P'], 1, solid)
    if a['k'] == 'W': pm(a['P'], 1, wood)
I = aer.astype(np.float32); lum = I.mean(2); sat = ndi.uniform_filter(I[:, :, 1] - (I[:, :, 0] + I[:, :, 2]) / 2, 3); rough = ndi.uniform_filter(np.abs(lum - ndi.uniform_filter(lum, 7)), 5); lm = ndi.uniform_filter(lum, 3); del I
sc = np.where((sat > 3) & (lm < 105) & (rough > 5), sat * 1.2 + rough - lm * .12 + 20, 0); sc[solid > 0] = 0; rr, cc = np.where((ndi.maximum_filter(sc, 5) == sc) & (sc > 8)); trees, cell = [], {}


def put(x, z, hg, k, cr, d):
    i, j = int(x // 8), int(z // 8)
    if any(math.hypot(x - q[0], z - q[1]) < d for a in (-1, 0, 1) for b in (-1, 0, 1) for q in cell.get((i + a, j + b), ())): return
    q = (x, z, hg, k, cr); trees.append(q); cell.setdefault((i, j), []).append(q)


for lo, la, t in TN:
    x, y = fwd.transform(lo, la); x -= EX; z = NY - y
    if BOX[0] < x < BOX[2] and BOX[1] < z < BOX[3] and not INN.contains(Point(x, z)): q = hsh((lo, la)); hg = min(num(t.get('height')) or 7 + q % 7, 40); con = t.get('leaf_type') == 'needleleaved'; put(x, z, hg, int(con), hg * (.16 if con else .3), 2)
no = len(trees)
for i in np.argsort(-sc[rr, cc]):
    r, c = rr[i], cc[i]; x, z = BOX[0] + (c + .5) * PX, BOX[1] + (r + .5) * PX
    if IX0 < x < IX1 and IZ0 < z < IZ1: continue
    wd = wood[r, c]; q = hsh((int(x), int(z))); con = bool(lm[r, c] < 62 and q % 3 > 0 or wd and q % 2); hg = 16 + q % 15 if wd else 12 + q % 12 if con else 6.5 + q % 8; put(x, z, float(hg), int(con), hg * (.15 if con else .32), 6.5 if wd else 7.5)
print('trees mapped', no, 'all', len(trees), flush=True)

# ---------------- write chunks
KD = collections.defaultdict(lambda: collections.defaultdict(list)); ck = lambda x, z: (math.floor(x / CH), math.floor(z / CH)); r1 = lambda p: [round(float(v), 1) for q in p for v in q]
old = {(i, j) for i in range(-11, 12) for j in range(-11, 11)}; rim = {c for c in old if c[0] in (-11, 11) or c[1] in (-11, 10)}; keep = old - rim; bak = f'{C}/rim'; os.makedirs(bak, exist_ok=True)
for c in rim:
    if not os.path.exists(f'{bak}/{c[0]}_{c[1]}.json'): shutil.copy(f'{O}/c/{c[0]}_{c[1]}.json', bak)
ok = lambda i, j: (i, j) not in keep and BOX[0] <= i * CH < BOX[2] and BOX[1] <= j * CH < BOX[3]


def cells(g, m):
    x0, z0, x1, z1 = g.bounds
    for i in range(math.floor((x0 - m) / CH), math.floor((x1 + m) / CH) + 1):
        for j in range(math.floor((z0 - m) / CH), math.floor((z1 + m) / CH) + 1):
            if ok(i, j): yield i, j, box(i * CH - m, j * CH - m, (i + 1) * CH + m, (j + 1) * CH + m)


holes = lambda g: (lambda l: {'h': l} if l else {})([r1(list(q.coords)[:-1]) for q in g.interiors if Polygon(q).area > 6])
for b in BD: KD[ck(b['cc'].x, b['cc'].y)]['b'].append({'i': b['i'], 'p': r1(list(b['p'].exterior.coords)[:-1]), **holes(b['p']), 'g': round(b['g'], 2), 'gm': round(b['gm'], 2), 'e': round(b['e'], 2), 'tp': round(b['top'], 1), 'r': b['r'], 's': b['s'], 'c': b['c'], 'rc': b['rc'], 'f': b['f'], **({'en': b['en']} if b['en'] else {})})
for q in rd:
    if q['br']: continue
    for i, j, bx in cells(q['g'], 12):
        for g in lines(q['g'].intersection(bx)):
            if g.length < .2: continue
            d = dict(k=q['k'], c=q['c'][:3].replace('tru', 'pri'), w=q['w'], p=r1(g.simplify(.15).coords))
            if q['x']: d['x'] = 1 if any(k in q['xm'] for k in ('zebra', 'ladder', 'marked', 'traffic_signals', 'yes', 'lines')) and 'unmarked' not in q['xm'] else 2
            if q['o']: d['o'] = 1
            if q['la'] != 2: d['la'] = q['la']
            if q['sv']: d['sv'] = q['sv'][:3]
            KD[i, j]['r'].append(d)
OR = 'ULPWSDCABGTRNQJH'
for a in sorted(AR, key=lambda a: (OR.index(a['k']), -a['P'].area)):
    if a['k'] == 'H' and a['P'].area > 20000: continue
    sp = a['t'].get('sport') if a['t'].get('leisure') == 'pitch' and a['P'].geom_type == 'Polygon' else None
    for i, j, bx in cells(a['P'], 2):
        for g in polys(a['P'].intersection(bx)):
            if g.area < 4: continue
            d = dict(k=a['k'], p=r1(list(g.exterior.coords)[:-1]), **holes(g))
            if sp: d['sp'] = sp.split(';')[0]; d['fr'] = r1(list(a['P'].minimum_rotated_rectangle.exterior.coords)[:4])
            KD[i, j]['a'].append(d)
for t in trees:
    if ok(*ck(t[0], t[1])): KD[ck(t[0], t[1])]['t'] += [round(t[0], 1), round(t[1], 1), round(t[2], 1), t[3], round(t[4], 1)]


def at(L, s): a, b = L.interpolate(s - .5), L.interpolate(s + .5); m = math.hypot(b.x - a.x, b.y - a.y) or 1; return a.x, a.y, (b.x - a.x) / m, (b.y - a.y) / m


nl = cars = 0
for q in rd:  # street lamps on alternate sides
    if q['br'] or q['c'] not in ('primary', 'trunk', 'secondary', 'tertiary', 'residential'): continue
    s, L = 14, q['g']
    while s < L.length:
        x, z, dx, dz = at(L, s); sd = 1 if int(s / 45) % 2 else -1; o = q['w'] / 2 + .7; x -= dz * o * sd; z += dx * o * sd; p = Point(x, z); s += 45
        if ok(*ck(x, z)) and not INN.contains(p) and all(drive[k]['g'].distance(p) > drive[k]['w'] / 2 + .3 for k in dt.query(p.buffer(12))) and not any(BD[k]['p'].contains(p) for k in pt.query(p)): KD[ck(x, z)]['p'].append(['streetlamp', round(x, 1), round(z, 1), round(math.atan2(dz * sd, -dx * sd), 2)]); nl += 1
lots = [a['P'].buffer(-2) for a in AR if a['k'] == 'P' and a['P'].area > 300]; lt = STRtree(lots); seen = set()
for q in rd:  # a few cars in real car parks, none along the streets
    s = 5
    while q['sv'] == 'parking_aisle' and s < q['g'].length - 4:
        x0, z0, dx, dz = at(q['g'], s); s += 2.8
        for sd in (1, -1):
            x, z = x0 - dz * 5.9 * sd, z0 + dx * 5.9 * sd; p = Point(x, z); k = (int(x // 2.7), int(z // 2.7))
            if hsh((round(x), round(z))) % 100 > 24 or k in seen or not ok(*ck(x, z)) or INN.contains(p) or not any(lots[i].contains(p) for i in lt.query(p)) or any(drive[i]['g'].distance(p) < 4.6 for i in dt.query(p.buffer(5))) or any(BD[i]['p'].distance(p) < 2 for i in pt.query(p.buffer(2))): continue
            seen.add(k); KD[ck(x, z)]['v'].append([round(x, 1), round(z, 1), round(math.atan2(-dz * sd, dx * sd), 2)]); cars += 1

# ---------------- bridges: decks run between their landings, lifted over what they cross
BQ = [q for q in rd if q['br']]; e2 = lambda q: [(round(p[0], 1), round(p[1], 1)) for p in (q['g'].coords[0], q['g'].coords[-1])]; par = {k: k for q in BQ for k in e2(q)}


def find(a):
    while par[a] != a: a = par[a]
    return a


for q in BQ: a, b = map(find, e2(q)); par[a] = b
touch = {k for q in rd if not q['br'] for p in q['g'].coords for k in [(round(p[0], 1), round(p[1], 1))] if k in par}; land = collections.defaultdict(list)
for k in par:
    if k in touch: land[find(k)].append(k)


def level(k):
    L = land[find(k)]
    if not L: return ground(*k) + 5
    if k in touch: return ground(*k) + .05
    w = [1 / (math.dist(k, l) + 1) for l in L]; return sum(a * ground(*l) for a, l in zip(w, L)) / sum(w)


for q in BQ:
    L = q['g']; n = max(2, int(L.length / 6) + 1); P = [L.interpolate(i / (n - 1), normalized=True) for i in range(n)]; a, b = e2(q); ya, yb, ls, y = level(a), level(b), land[find(a)], []
    for i, p in enumerate(P): g_ = ground(p.x, p.y); y.append(max(ya + (yb - ya) * i / (n - 1), g_ + min(5.2 * q['ly'], min([math.dist((p.x, p.y), l) for l in ls] + [1e9]) * .09)))
    y = np.array(y); y = ndi.gaussian_filter1d(ndi.maximum_filter1d(y, 3), 1.5, mode='nearest') if n > 6 else y; q['y'] = y
    if a in touch: y[0] = ya
    if b in touch: y[-1] = yb
    m = P[n // 2]
    if not INN.contains(m) and ok(*ck(m.x, m.y)): KD[ck(m.x, m.y)]['d'].append(dict(p=[v for p, u in zip(P, y) for v in (round(p.x, 1), round(float(u), 2), round(p.y, 1))], w=q['w'], c=q['c'][:3], k=q['k']))


def wet(i, j): r, c = (j * CH - BOX[1]) // CELL, (i * CH - BOX[0]) // CELL; s = slice(r, r + 16), slice(c, c + 16); return bool((lakew[s] | sea[s]).all())


for f in glob.glob(f'{O}/c/*.json'):
    if tuple(map(int, os.path.basename(f)[:-5].split('_'))) not in old: os.remove(f)
tot = 0; names = [list(c) for c in sorted(keep)]
for i in range(BOX[0] // CH, BOX[2] // CH):
    for j in range(BOX[1] // CH, BOX[3] // CH):
        if (i, j) in keep: continue
        d = dict(KD.get((i, j), {}))
        if (i, j) in rim:  # half surveyed: keep the surveyed buildings and furniture, redraw streets and areas from the full map
            for k, v in json.load(open(f'{bak}/{i}_{j}.json', encoding='utf8')).items():
                if k not in ('r', 'a'): d[k] = v + d.get(k, [])
                elif k not in d: d[k] = v
        if not d and wet(i, j): continue
        s = json.dumps(d, separators=(',', ':')); tot += len(s); open(f'{O}/c/{i}_{j}.json', 'w', encoding='utf8').write(s); names.append([i, j])
M['chunks'] = names; M['outer'] = dict(x0=BOX[0], z0=BOX[1], w=W, h=H, cell=CELL, hmin=hmin, hs=hs); open(f'{O}/world.json', 'w', encoding='utf8').write(json.dumps(M, separators=(',', ':'), ensure_ascii=False))
print('chunks', len(names), 'MB', round(tot / 1e6, 1), 'lamps', nl, 'parked', cars, 'bridges', len(BQ), flush=True)


# ---------------- far view of the same buildings
def far(b):
    m = b['p'].minimum_rotated_rectangle; c = list(m.exterior.coords); l1, l2 = math.dist(c[0], c[1]), math.dist(c[1], c[2]); f = math.sqrt(max(.35, min(1, b['A'] / max(m.area, 1)))); rc = int(b['rc'][1:], 16)
    return [m.centroid.x, b['g'], m.centroid.y, l1 * f, l2 * f, b['top'], math.atan2(c[1][1] - c[0][1], c[1][0] - c[0][0]), rc >> 16, rc >> 8 & 255, rc & 255, 1 if b['r']['t'] == 'g' else 0]


IB = []
for c in old:
    for b in json.load(open(f'{bak}/{c[0]}_{c[1]}.json' if c in rim else f'{O}/c/{c[0]}_{c[1]}.json', encoding='utf8')).get('b', []):
        P = Polygon(np.array(b['p']).reshape(-1, 2)).buffer(0)
        if P.area > 12: IB.append(dict(p=P, A=P.area, g=b['g'], rc=b['rc'], top=b['tp'], r=b['r']))
F = [far(b) for b in BD + IB if b['A'] > 40]
for q in np.fromfile(f'{C}/old/farb.bin', '<f4').reshape(-1, 7):  # towers past the edge of the detailed city: x, ground, z, sides, height, angle
    if not (BOX[0] < q[0] < BOX[2] and BOX[1] < q[2] < BOX[3]): F.append([q[0], q[1], q[2], q[3], q[4], q[5], q[6], 112, 110, 106, 0])
F.sort(key=lambda q: -q[3] * q[4] * q[5]); A = np.array(F, np.float32); rec = np.zeros(len(A), dtype=[('v', '<i2', 7), ('c', 'u1', 4)])
rec['v'] = np.round(A[:, :7] * [4, 20, 4, 20, 20, 20, 5000]).clip(-32768, 32767); rec['c'] = A[:, 7:11]; rec.tofile(f'{O}/farb.bin'); print('far buildings', len(A), rec.nbytes)

# ---------------- streets that cars drive on
cnt = collections.Counter(); key = lambda p: (round(p[0], 1), round(p[1], 1)); use = [q for q in rd if q['c'] in ('primary', 'trunk', 'secondary', 'tertiary', 'residential', 'unclassified', 'primary_link', 'secondary_link', 'tertiary_link')]; core = INN.buffer(-60)
for q in use:
    P = list(q['g'].coords)
    for i, p in enumerate(P): cnt[key(p)] += 2 if i in (0, len(P) - 1) else 1
nid, N, E = {}, [], []


def gid(p):
    if p not in nid: nid[p] = len(N) // 2; N.extend(p)
    return nid[p]


for q in use:
    P = list(q['g'].coords); s = 0
    for k in range(1, len(P)):
        if cnt[key(P[k])] < 2 and k < len(P) - 1: continue
        a = P[s:k + 1]; L = LineString(a); s = k; u, v = Point(a[0]), Point(a[-1])
        if L.length < 1 or (core.contains(u) and core.contains(v)) or not (BB.contains(u) and BB.contains(v)): continue
        e = [gid(key(a[0])), gid(key(a[-1])), r1(a), round(L.length, 1), q['w'], q['c'][:3].replace('tru', 'pri'), int(q['o']), q['la']]
        if q['br']: e.append([round(float(np.interp(q['g'].project(Point(p)), np.linspace(0, q['g'].length, len(q['y'])), q['y'])), 2) for p in a])
        E.append(e)
json.dump({'n': N, 'e': E}, open(f'{O}/nav_outer.json', 'w'), separators=(',', ':')); print('nav', len(N) // 2, len(E), os.path.getsize(f'{O}/nav_outer.json'))

# ---------------- map of the city, in the same colours as the campus map
S = .4; im = np.full((int((BOX[3] - BOX[1]) * S), int((BOX[2] - BOX[0]) * S), 3), (226, 232, 236), np.uint8); F_ = lambda g: np.round((np.array(g) - [BOX[0], BOX[1]]) * S * 8).astype(np.int32)
im[cv2.resize((lakew | sea).astype(np.uint8), (im.shape[1], im.shape[0]), interpolation=cv2.INTER_LINEAR) > 0] = (214, 176, 132)
CO = dict(L=(176, 214, 186), P=(216, 218, 220), W=(150, 196, 160), S=(168, 208, 178), T=(140, 200, 150), R=(120, 130, 200), U=(224, 228, 232), N=(170, 200, 150), H=(214, 176, 132))
for a in sorted(AR, key=lambda a: (OR.index(a['k']), -a['P'].area)):
    if a['k'] in CO:
        for p in polys(a['P']): cv2.fillPoly(im, [F_(p.exterior.coords)] + ([F_(i.coords) for i in p.interiors] if a['k'] == 'H' else []), CO[a['k']], 16, 3)
for lo in (1, 0):
    for q in sorted(rd, key=lambda q: q['w']):
        if q['c'] not in FOOT: cv2.polylines(im, [F_(q['g'].coords)], False, (178, 184, 190) if lo else (255, 255, 255) if q['c'][0] != 'm' else (120, 190, 240), max(1, round(q['w'] * S)) + 2 * lo, 16, 3)
for b in BD + IB: cv2.fillPoly(im, [F_(b['p'].exterior.coords)], (200, 204, 210), 16, 3)
for q in BQ:
    if q['c'] not in FOOT: cv2.polylines(im, [F_(q['g'].coords)], False, (255, 255, 255) if q['c'][0] != 'm' else (120, 190, 240), max(2, round(q['w'] * S)), 16, 3)
cv2.imwrite(f'{O}/map_city.jpg', im, [1, 82]); print('map', im.shape, os.path.getsize(f'{O}/map_city.jpg'))
