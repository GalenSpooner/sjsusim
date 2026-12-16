"""Builds the view beyond the playable map: real relief (AWS terrarium elevation tiles), real downtown and neighbourhood buildings and highways (OpenStreetMap).
Usage: python -I tools/make_far.py <cache> <outdir>"""
import sys, os, site, json, math, time, io, urllib.request, urllib.parse
sys.path.append(site.getusersitepackages())
import numpy as np
from PIL import Image
from pyproj import Transformer
C, O = sys.argv[1], sys.argv[2]; os.makedirs(C, exist_ok=True); UA = {'User-Agent': 'uw-sim-data-fetch/0.1'}; EX, NY = 552140, 5278520
inv = Transformer.from_crs(32610, 4326, always_xy=True); fwd = Transformer.from_crs(4326, 32610, always_xy=True)
def get(u, f, data=None):
    f = f'{C}/{f}'
    if not os.path.exists(f):
        for k in range(4):
            try: b = urllib.request.urlopen(urllib.request.Request(u, data=data, headers=UA), timeout=180).read(); break
            except Exception as e:
                print('retry', u[:70], e); time.sleep(6 * (k + 1))
        else: raise SystemExit('failed ' + u)
        open(f, 'wb').write(b)
    return f
TI = {}
def tile(z, x, y):
    k = (z, x, y)
    if k not in TI: TI[k] = np.asarray(Image.open(get(f'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png', f't{z}_{x}_{y}.png')).convert('RGB')).astype(np.float32) @ np.array([256, 1, 1 / 256], np.float32) - 32768
    return TI[k]
def height(x, z, Z):
    """Bilinear elevation at local metres."""
    lo, la = inv.transform(np.asarray(x) + EX, NY - np.asarray(z)); n = 2 ** Z * 256; px = (lo + 180) / 360 * n - .5; s = np.sin(np.radians(la)); py = (.5 - np.log((1 + s) / (1 - s)) / (4 * np.pi)) * n - .5
    ix, iy = np.floor(px).astype(int), np.floor(py).astype(int); fx, fy = px - ix, py - iy; r = 0
    for dx, dy, w in ((0, 0, (1 - fx) * (1 - fy)), (1, 0, fx * (1 - fy)), (0, 1, (1 - fx) * fy), (1, 1, fx * fy)):
        X, Y = ix + dx, iy + dy; h = np.zeros(X.shape, np.float32); tx, ty = X // 256, Y // 256
        for t in {(a, b) for a, b in zip(tx.ravel().tolist(), ty.ravel().tolist())}: m = (tx == t[0]) & (ty == t[1]); h[m] = tile(Z, *t)[Y[m] % 256, X[m] % 256]
        r = r + h * w
    return r
# 1. polar relief around the campus, finer near the middle
A = 900; rad = np.concatenate([np.linspace(0, 2400, 25), np.geomspace(2500, 170000, 120)]); ang = np.arange(A) / A * 2 * np.pi; R, T = np.meshgrid(rad, ang, indexing='ij'); X, Zz = np.sin(T) * R, np.cos(T) * R; H = np.zeros(X.shape, np.float32)
for lo, hi, z in ((0, 15000, 12), (15000, 45000, 10), (45000, 2e5, 8)): m = (R >= lo) & (R < hi); H[m] = height(X[m], Zz[m], z)
# 2. Rainier at 130 m
rx, ry = fwd.transform(-121.7603, 46.8523); cx, cz = rx - EX, NY - ry; N = 230; g = (np.arange(N) / (N - 1) - .5) * 30000; GX, GZ = np.meshgrid(cx + g, cz + g); RH = height(GX, GZ, 11); print('Rainier top', RH.max(), 'distance km', math.hypot(cx, cz) / 1000)
np.concatenate([H.ravel(), RH.ravel()]).clip(-5, 4500).__mul__(8).astype('<i2').tofile(f'{O}/far.bin')
# 3. buildings
def op(q, f): return json.load(open(get('https://overpass-api.de/api/interpreter', f, urllib.parse.urlencode({'data': q}).encode()), encoding='utf8'))['elements']
def num(v):
    try: return float(str(v).replace('m', '').split()[0].split("'")[0])
    except Exception: return None
bb = lambda x0, z0, x1, z1: (lambda a, b: f'{min(a[1], b[1])},{min(a[0], b[0])},{max(a[1], b[1])},{max(a[0], b[0])}')(inv.transform(x0 + EX, NY - z0), inv.transform(x1 + EX, NY - z1))
B = []
def add(E, lowest, inner):
    for e in E:
        if 'geometry' not in e: continue
        t = e.get('tags', {}); h = num(t.get('height')) or (num(t.get('building:levels')) or 0) * 3.5 or (6.5 if inner else 9)
        if h < lowest: continue
        q = np.array([(p['lon'], p['lat']) for p in e['geometry'] if p]); x, y = fwd.transform(q[:, 0], q[:, 1]); x = x - EX; z = NY - y; P = np.stack([x, z], 1); d = P[1:] - P[:-1]
        if len(d) < 3: continue
        L = np.hypot(*d.T); k = L.argmax(); a = math.atan2(d[k][1], d[k][0]); c, s = math.cos(a), math.sin(a); U = P @ np.array([[c, -s], [s, c]]); lo, hi = U.min(0), U.max(0); w, dp = hi - lo; m = (lo + hi) / 2; ar = abs(np.dot(x[:-1], z[1:]) - np.dot(z[:-1], x[1:])) / 2; f = math.sqrt(max(.35, min(1, ar / max(w * dp, 1)))); w, dp = w * f, dp * f
        if w * dp < 45: continue
        B.append((m[0] * c - m[1] * s, m[0] * s + m[1] * c, w, dp, h, a))
Q = bb(-6500, 1800, 1500, 9500); T2 = op(f'[out:json][timeout:170];(way["building"]["height"]({Q});way["building"]["building:levels"]({Q});way["building:part"]["height"]({Q}););out geom tags;', 'tall2.json')
for e in op(f'[out:json][timeout:170];relation["building"]({Q});out geom tags;', 'tallr.json'):  # multipolygons: use the longest outer ring
    m = [w for w in e.get('members', []) if w.get('role') == 'outer' and 'geometry' in w]
    if m: T2.append({'geometry': max(m, key=lambda w: len(w['geometry']))['geometry'], 'tags': e.get('tags', {})})
add(T2, 20, False); n1 = len(B)
for i, b in enumerate([(-3000, -3000, 0, 0), (0, -3000, 3600, 0), (-3000, 0, 0, 3200), (0, 0, 3600, 3200)]): add(op(f'[out:json][timeout:170];way["building"]({bb(*b)});out geom tags;', f'near{i}.json'), 3, True)
B = np.array(B); _, i = np.unique(np.round(B[:, :2] / 2), axis=0, return_index=True); B = B[np.sort(i)]; y = height(B[:, 0], B[:, 1], 14 if False else 12); BB = np.column_stack([B[:, 0], y, B[:, 1], B[:, 2], B[:, 3], B[:, 4], B[:, 5]]).astype('<f4'); BB.tofile(f'{O}/farb.bin'); print('tall', n1, 'all', len(BB), 'highest', B[:, 4].max())
# 4. highways
W = []
for e in op(f'[out:json][timeout:170];way["highway"~"^(motorway|trunk)$"]({bb(-7000, -5000, 9000, 9000)});out geom tags;', 'road.json'):
    q = e.get('geometry'); t = e['tags']
    if not q or t.get('tunnel'): continue
    x, y = fwd.transform([p['lon'] for p in q], [p['lat'] for p in q]); x = np.array(x) - EX; z = NY - np.array(y); W.append({'p': [round(float(v), 1) for v in np.stack([x, z, np.maximum(height(x, z, 12), 5)], 1).ravel()], 'b': 1 if t.get('bridge') else 0, 'w': max(7, 3.6 * (num(t.get('lanes')) or 2)), 'n': t.get('bridge:name', t.get('name', ''))})
json.dump({'A': A, 'rad': [round(float(r), 1) for r in rad], 'rn': {'x': round(cx, 1), 'z': round(cz, 1), 'n': N, 's': 30000}, 'roads': W}, open(f'{O}/far.json', 'w'), separators=(',', ':')); print('roads', len(W))
