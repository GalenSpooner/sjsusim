"""Collects freely licensed, geotagged reference photos near named UW buildings from Wikimedia Commons, for visual checking only (not shipped).
Usage: python -I tools/fetch_photos.py <cache>"""
import sys, site, os, json, time, math, urllib.request, urllib.parse
sys.path.append(site.getusersitepackages()); from pyproj import Transformer
C = sys.argv[1]; os.makedirs(C, exist_ok=True); UA = {'User-Agent': 'uw-sim-data-fetch/0.1'}; T = Transformer.from_crs('EPSG:32610', 'EPSG:4326', always_xy=True); R = Transformer.from_crs('EPSG:4326', 'EPSG:32610', always_xy=True); API = 'https://commons.wikimedia.org/w/api.php?'
def get(**k):
    u = API + urllib.parse.urlencode(dict(format='json', **k))
    for n in range(6):
        try: return json.loads(urllib.request.urlopen(urllib.request.Request(u, headers=UA), timeout=60).read())
        except Exception as e: err = e; time.sleep(int(getattr(e, 'headers', None) and e.headers.get('Retry-After') or 10 * (n + 1)))
    raise err
P = json.load(open(C + '/geo.json', encoding='utf8')) if os.path.exists(C + '/geo.json') else {}
for x in [] if P else range(-1100, 1300, 350):
    for z in range(-900, 1250, 350):
        lo, la = T.transform(552140 + x, 5278520 - z); d = get(action='query', list='geosearch', gsnamespace=6, gsradius=260, gslimit=500, gscoord=f'{la}|{lo}')
        for p in d['query']['geosearch']: a, b = R.transform(p['lon'], p['lat']); P[p['title']] = [round(a - 552140, 1), round(5278520 - b, 1)]
        time.sleep(1)
json.dump(P, open(C + '/geo.json', 'w', encoding='utf8'), ensure_ascii=False); print(len(P), 'photos')

import re
B = [b for b in json.load(open('public/data/registry.json', encoding='utf8')) if b.get('named')]; BAD = re.compile(r'map|plan|logo|portrait|interior|inside|stairs|bowling|\.pdf|\.svg|\.og|\.webm|\.mp|\.djvu|\b1[89]\d\d\b|curtis|game|coach|duck|squirrel|bird|flower|manhole', re.I); STOP = {'hall', 'building', 'university', 'of', 'washington', 'the', 'center', 'library', 'uw', 'and', 'for'}; W = {}
for b in B:
    key = [w for w in re.findall(r'[a-z]+', b['name'].lower()) if w not in STOP and len(w) > 2]; s = []
    for t, (x, z) in P.items():
        d = math.hypot(x - b['x'], z - b['z'])
        if BAD.search(t) or d > 220: continue
        hit = bool(key) and all(k in t.lower() for k in key[:2]); other = any(k in t.lower() for o in B if o is not b and abs(o['x'] - b['x']) + abs(o['z'] - b['z']) < 400 for k in [w for w in re.findall(r'[a-z]+', o['name'].lower()) if w not in STOP and len(w) > 4] if k not in key)
        if hit or (d < 45 + b['area'] ** .5 * .6 and not other): s.append((0 if hit else 1, d, t))
    W[b['i']] = [(t, h) for h, d, t in sorted(s)[:4]]
ts = sorted({t for v in W.values() for t, h in v}); I = {}
for k in range(0, len(ts), 40):
    d = get(action='query', prop='imageinfo', iiprop='url|extmetadata', iiurlwidth=330, titles='|'.join(ts[k:k + 40]))
    for p in d['query']['pages'].values():
        if 'imageinfo' in p: i = p['imageinfo'][0]; I[p['title']] = {'u': i.get('thumburl'), 'page': i['descriptionurl'], 'lic': i.get('extmetadata', {}).get('LicenseShortName', {}).get('value', '')}
    time.sleep(1)
for n, t in enumerate(ts):
    f = f'{C}/g{n}.jpg'
    if t in I and I[t]['u']:
        I[t]['f'] = f
        for a in range(4):
            if os.path.exists(f): break
            try: open(f, 'wb').write(urllib.request.urlopen(urllib.request.Request(I[t]['u'], headers=UA), timeout=40).read())
            except Exception as e: time.sleep(8 * (a + 1))
        time.sleep(.35)
json.dump({'b': W, 'i': I}, open(C + '/pick.json', 'w', encoding='utf8'), ensure_ascii=False); print('buildings', len(B), 'with a name match', sum(any(h == 0 for t, h in v) for v in W.values()), 'nearby only', sum(bool(v) and all(h for t, h in v) for v in W.values()), 'none', sum(not v for v in W.values()), 'images', len(ts))
