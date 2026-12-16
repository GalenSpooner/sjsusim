"""Shared GIS helpers. Local frame: x = easting - OX, z = -(northing - OY), metres."""
import json, math, re, hashlib, numpy as np, cv2, tifffile
from scipy import ndimage as ndi
from shapely.geometry import Polygon, LineString, Point, box
from shapely.ops import unary_union, polygonize
from shapely import affinity
from pyproj import Transformer

OX, OY = 552140, 5278520
CH = 128
T = Transformer.from_crs(4326, 32610, always_xy=True)
ex = json.load(open('extent.json'))
X0, Y0, X1, Y1 = ex['x0'], ex['y0'], ex['x1'], ex['y1']
gx0, gz0 = X0 - OX, -(Y1 - OY)
dtm2 = tifffile.imread('dtm.tif').astype(np.float32)
H, W = Y1 - Y0, X1 - X0
dtm = cv2.resize(dtm2, (W, H), interpolation=cv2.INTER_LINEAR)
dsm = np.load('lidar.npz')['dsm']
_bad = dsm < -900
dsm = dsm[tuple(ndi.distance_transform_edt(_bad, return_distances=False, return_indices=True))]
aer = cv2.imread('aerial.jpg')[:, :, ::-1]


def ground(x, z):
    c = min(max(x - gx0 - .5, 0), W - 1.001); r = min(max(z - gz0 - .5, 0), H - 1.001)
    i, j = int(c), int(r); a, b = c - i, r - j
    return float((dtm[j, i] * (1 - a) + dtm[j, i + 1] * a) * (1 - b) + (dtm[j + 1, i] * (1 - a) + dtm[j + 1, i + 1] * a) * b)


def load(f):
    N, Wy, R = {}, {}, []
    for e in json.load(open(f, encoding='utf8'))['elements']:
        if e['type'] == 'node':
            x, y = T.transform(e['lon'], e['lat']); N[e['id']] = (x - OX, -(y - OY))
        elif e['type'] == 'way':
            if e['id'] not in Wy or 'tags' in e: Wy[e['id']] = e
        else: R.append(e)
    return N, Wy, R


def ring(N, w): return [N[n] for n in w['nodes'] if n in N]


def poly_of(N, Wy, r):
    def ls(inner):
        return [LineString(ring(N, Wy[m['ref']])) for m in r['members'] if m['type'] == 'way' and (m['role'] == 'inner') == inner and m['ref'] in Wy and len(ring(N, Wy[m['ref']])) > 1]
    o, i = ls(False), ls(True)
    if not o: return None
    P = unary_union(list(polygonize(unary_union(o))))
    if i: P = P.difference(unary_union(list(polygonize(unary_union(i)))))
    return None if P.is_empty else P


def polys(g):
    if g is None or g.is_empty: return []
    return [g] if g.geom_type == 'Polygon' else [p for p in getattr(g, 'geoms', []) if p.geom_type == 'Polygon']


def lines(g):
    return [g] if g.geom_type == 'LineString' else [p for p in getattr(g, 'geoms', []) if p.geom_type == 'LineString']


def r2(p): return [round(float(v), 2) for q in p for v in q]


def rp(P):
    d = {'p': r2(list(P.exterior.coords)[:-1])}
    h = [r2(list(i.coords)[:-1]) for i in P.interiors if Polygon(i).area > 3]
    if h: d['h'] = h
    return d


def mask(P, grow=0):
    """Boolean raster window (1 m cells) covered by a polygon."""
    g = P.buffer(grow) if grow else P
    if g.is_empty: return None
    x0, z0, x1, z1 = g.bounds
    c0, r0 = max(int(x0 - gx0) - 1, 0), max(int(z0 - gz0) - 1, 0)
    c1, r1 = min(int(x1 - gx0) + 2, W), min(int(z1 - gz0) + 2, H)
    if c1 <= c0 or r1 <= r0: return None
    m = np.zeros((r1 - r0, c1 - c0), np.uint8)
    f = lambda c: [np.round((np.array(c) - [gx0 + c0 + .5, gz0 + r0 + .5]) * 16).astype(np.int32)]
    for q in polys(g):
        cv2.fillPoly(m, f(q.exterior.coords), 1, shift=4)
        for h in q.interiors: cv2.fillPoly(m, f(h.coords), 0, shift=4)
    return m.astype(bool), (slice(r0, r1), slice(c0, c1))


def lp(pts): return Polygon([(gx0 + 2 * a, gz0 + 2 * b) for a, b in pts])


# Playable boundary: campus, University District, University Village (2 m raster pixels)
PLAY = lp([(112, 20), (540, 20), (700, 58), (790, 62), (800, 170), (880, 165), (1070, 250), (1215, 440), (1290, 480), (1250, 740), (1020, 860), (960, 1060), (930, 1228), (560, 1218), (430, 1135), (180, 905), (110, 875)])


def hsh(i): return int(hashlib.md5(str(i).encode()).hexdigest()[:8], 16)


def num(s, d=None):
    m = re.findall(r'[\d.]+', s or '')
    try: return float(m[0])
    except Exception: return d


def domang(P):
    """Dominant wall direction in radians, folded to 90 degrees."""
    c = np.array(P.exterior.coords); d = np.diff(c, axis=0); l = np.hypot(*d.T); a = np.degrees(np.arctan2(d[:, 1], d[:, 0]))
    off = lambda q: ((a - q + 45) % 90) - 45
    best = max(np.arange(0, 90, 1.), key=lambda q: np.sum(l * (np.abs(off(q)) < 2.5)))
    m = np.abs(off(best)) < 2.5
    return math.radians(best + np.average(off(best)[m], weights=l[m])) if m.any() else 0.


def rects(P, ang, mx=7):
    """Cover a polygon with large inscribed rectangles in its own frame. Returns [[cx,cz,w,l]], uncovered fraction."""
    c = P.centroid; Q = affinity.rotate(P, -ang, origin=c, use_radians=True); x0, y0, x1, y1 = Q.bounds; s = .5
    if (x1 - x0) * (y1 - y0) * 4 > 60000: s = 1.
    w, h = int((x1 - x0) / s) + 2, int((y1 - y0) / s) + 2
    m = np.zeros((h, w), np.uint8); f = lambda g: np.round((np.array(g.coords) - [x0, y0]) / s - .5).astype(np.int32)
    cv2.fillPoly(m, [f(Q.exterior)], 1)
    for i in Q.interiors: cv2.fillPoly(m, [f(i)], 0)
    left = m.copy(); tot = m.sum(); out = []
    for _ in range(mx):
        if left.sum() < .06 * tot: break
        best = (0,); hh = np.zeros(w, int)
        I = np.pad(left.astype(np.int64).cumsum(0).cumsum(1), ((1, 0), (1, 0)))
        for r in range(h):
            hh = np.where(m[r], hh + 1, 0); st = []; hl = hh.tolist() + [0]
            for q in range(w + 1):
                v = hl[q]; s0 = q
                while st and st[-1][1] >= v:
                    s0, hv = st.pop()
                    if hv * (q - s0) > best[0] and min(hv, q - s0) * s > 2.4:
                        g = I[r + 1, q] - I[r + 1 - hv, q] - I[r + 1, s0] + I[r + 1 - hv, s0]
                        if g > best[0]: best = (g, s0, r + 1 - hv, q, r + 1)
                st.append((s0, v))
        if best[0] < max(.05 * tot, 10 / s / s): break
        _, a, b, c1, d = best; left[b:d, a:c1] = 0
        ctr = affinity.rotate(Point(x0 + (a + c1) / 2 * s, y0 + (b + d) / 2 * s), ang, origin=c, use_radians=True)
        out.append([ctr.x, ctr.y, (c1 - a) * s, (d - b) * s])
    return out, left.sum() / max(tot, 1)


def tiers(P, g0, ang, eh, mn=45):
    """Stacked volumes from lidar: regions standing clearly above the main roof plane, snapped to the building axes."""
    r = mask(P, -.8)
    if r is None: return []
    m, s = r; h = ndi.median_filter(np.where(m, dsm[s] - g0, 0), 5); out = []; v = h[m]
    if len(v) < 30: return []
    lv = eh; mxh = np.percentile(v, 99.3)
    for _ in range(4):
        if mxh - lv < 2.6: break
        up = (h > lv + 2.2) & m; up = ndi.binary_closing(ndi.binary_opening(up, iterations=2), iterations=2)
        if up.sum() < mn: break
        top = float(np.percentile(h[up], 45))
        if top < lv + 2: break
        lab, n = ndi.label(up); got = []
        for k in range(1, n + 1):
            q = (lab == k).astype(np.uint8)
            if q.sum() < mn: continue
            cs, _h = cv2.findContours(cv2.resize(q, None, fx=4, fy=4, interpolation=0), cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)
            c = max(cs, key=cv2.contourArea)[:, 0, :] / 4. + [gx0 + s[1].start, gz0 + s[0].start]
            G = affinity.rotate(Polygon(c).buffer(0), -ang, origin=(0, 0), use_radians=True); bb = G.bounds
            cells = [box(a, b, a + 2, b + 2) for a in np.arange(bb[0], bb[2] + 2, 2.) for b in np.arange(bb[1], bb[3] + 2, 2.) if G.contains(Point(a + 1, b + 1))]
            if not cells: continue
            S = max(polys(unary_union(cells).buffer(.01).buffer(-.01).simplify(1.1)), key=lambda z: z.area)
            S = affinity.rotate(S, ang, origin=(0, 0), use_radians=True).intersection(P.buffer(-.25))
            got += [z for z in polys(S) if z.area > mn * .6]
        if not got: break
        out += [dict(**rp(z), y0=round(lv, 1), y1=round(top, 1)) for z in got]; lv = top
    return out
