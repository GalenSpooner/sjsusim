"""Turns Poly Haven 4k HDR skies (CC0) into compact upper-hemisphere panoramas. Usage: python -I tools/make_skies.py <cache> <outdir>"""
import sys, os, site, json, urllib.request
sys.path.append(site.getusersitepackages())  # isolated mode hides it
import numpy as np, cv2
from PIL import Image
SK = {'clear': 'kloofendal_43d_clear_puresky', 'partly': 'kloofendal_48d_partly_cloudy_puresky', 'cloudy': 'kloofendal_overcast_puresky', 'gold': 'belfast_sunset_puresky', 'night': 'qwantani_night_puresky'}
cache, out = sys.argv[1], sys.argv[2]; os.makedirs(cache, exist_ok=True); os.makedirs(out, exist_ok=True); info = {}
for k, n in SK.items():
    f = f'{cache}/{n}.hdr'
    if not os.path.exists(f):
        q = urllib.request.Request(f'https://dl.polyhaven.org/file/ph-assets/HDRIs/hdr/4k/{n}_4k.hdr', headers={'User-Agent': 'uw-sim-data-fetch/0.1'}); open(f, 'wb').write(urllib.request.urlopen(q, timeout=120).read())
    im = cv2.imread(f, cv2.IMREAD_UNCHANGED)[:, :, ::-1].astype(np.float32); H, W = im.shape[:2]; L = im.mean(2); s = cv2.GaussianBlur(L[:H // 2], (0, 0), 6); y, x = np.unravel_index(s.argmax(), s.shape)
    up = im[:H // 2 + 24]; med = float(np.percentile(up.mean(2), 60)); e = .45 / med; v = up * e; v = np.sqrt(v / (1 + v)); Image.fromarray((np.clip(v, 0, 1) * 255 + .5).astype(np.uint8)).resize((4096 if k != 'night' else 2048, 1024 if k != 'night' else 512), Image.LANCZOS).save(f'{out}/{k}.webp', quality=86, method=6)
    info[k] = {'sun': round(float(x) / W, 4), 'el': round(90 - float(y) / H * 180, 1), 'mean': [round(float(c), 3) for c in (up * e).reshape(-1, 3).mean(0)], 'src': n}; print(k, info[k], os.path.getsize(f'{out}/{k}.webp') // 1024, 'KB')
json.dump(info, open(f'{out}/sky.json', 'w'))
