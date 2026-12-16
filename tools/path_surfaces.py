"""Decides brick / not brick for campus footpaths from public-domain USGS aerial photos, calibrated on paths whose surface is surveyed in OpenStreetMap.
Usage: python -I tools/path_surfaces.py <cache> [--write]"""
import sys, os, site, json, glob, math, time, urllib.request
sys.path.append(site.getusersitepackages())
import numpy as np, cv2
C = sys.argv[1]; os.makedirs(C, exist_ok=True); EX, NY = 552140, 5278520; X0, X1, Z0, Z1, S = -720, 720, -520, 1240, 320; PX = 2
H, W = (Z1 - Z0) * PX, (X1 - X0) * PX; im = np.zeros((H, W, 3), np.uint8)
for x in range(X0, X1, S):
    for z in range(Z0, Z1, S):
        w, h = min(S, X1 - x), min(S, Z1 - z); f = f'{C}/a_{x}_{z}.png'
        if not os.path.exists(f):
            u = f'https://imagery.nationalmap.gov/arcgis/rest/services/USGSNAIPPlus/ImageServer/exportImage?bbox={EX+x},{NY-z-h},{EX+x+w},{NY-z}&bboxSR=32610&imageSR=32610&size={w*PX},{h*PX}&format=png24&f=image'
            for k in range(8):
                try: b = urllib.request.urlopen(urllib.request.Request(u, headers={'User-Agent': 'uw-sim-data-fetch/0.1'}), timeout=90).read()
                except Exception as e: b = str(e).encode(); time.sleep(4 * (k + 1))
                if b[:4] == b'\x89PNG': open(f, 'wb').write(b); break
            else: print('no tile', x, z, b[:120]); continue
        t = cv2.imread(f)[:, :, :3]; im[(z - Z0) * PX:(z - Z0 + h) * PX, (x - X0) * PX:(x - X0 + w) * PX] = t
cv2.imwrite(f'{C}/campus.jpg', im); lab = cv2.cvtColor(im.astype(np.float32) / 255, cv2.COLOR_BGR2LAB)
def samples(p, w):
    o = []
    for i in range(2, len(p), 2):
        ax, az, bx, bz = p[i - 2:i + 2]; L = math.hypot(bx - ax, bz - az) or 1; n = max(1, int(L)); nx, nz = -(bz - az) / L, (bx - ax) / L
        for k in range(n):
            t = (k + .5) / n
            for s in (-.25, 0, .25):
                c, r = int((ax + (bx - ax) * t + nx * s * w - X0) * PX), int((az + (bz - az) * t + nz * s * w - Z0) * PX)
                if 0 <= r < H and 0 <= c < W: o.append(lab[r, c])
    return np.array(o).reshape(-1, 3)
def feat(p, w):
    q = samples(p, w)
    if len(q) < 4: return None
    v = q[(q[:, 0] > 22) & (q[:, 1] > -5)]  # lit and not foliage
    return None if len(v) < max(4, .2 * len(q)) else (*np.median(v, 0), len(v) / len(q), len(q))
F = {f: json.load(open(f, encoding='utf8')) for f in glob.glob('public/data/c/*.json')}; R = [(f, i, r) for f, d in F.items() for i, r in enumerate(d.get('r', [])) if r['c'] in ('foo', 'ped', 'ste', 'pat')]
K = {'B': [], 'C': [], 'A': []}; ft = {}
for f, i, r in R:
    q = feat(r['p'], r['w']); ft[f, i] = q
    if q and r['k'] in K and q[4] >= 12: K[r['k']].append(q)
for k, v in K.items():
    if v: v = np.array(v); print(k, len(v), 'L a b median', np.median(v[:, :3], 0).round(1), 'a 10/90%', np.percentile(v[:, 1], [10, 90]).round(1), 'b 10/90%', np.percentile(v[:, 2], [10, 90]).round(1))
json.dump({f'{f}|{i}': [round(float(x), 2) for x in q] if q else None for (f, i), q in ft.items()}, open(f'{C}/feat.json', 'w'))
