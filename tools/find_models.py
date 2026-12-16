"""Search CC0 / CC-BY models on the public Sketchfab API that are mirrored without an account in the Objaverse dataset.
usage: find_models.py <cache dir> <sheet.jpg> "query|min faces|max faces" ...   Writes a contact sheet and cand.json."""
import sys, json, gzip, os, urllib.request, urllib.parse, io, concurrent.futures as cf
from PIL import Image, ImageDraw
sys.stdout.reconfigure(encoding='utf8'); D, out, Q = sys.argv[1], sys.argv[2], sys.argv[3:]; UA = {'User-Agent': 'uw-sim-data-fetch/0.1'}
paths = json.load(gzip.open(os.path.join(D, 'op.json.gz'))); get = lambda u: urllib.request.urlopen(urllib.request.Request(u, headers=UA), timeout=40).read()
def q1(s):
    q, lo, hi = s.split('|'); r = []
    for lic in ('by', 'cc0'):
        u = 'https://api.sketchfab.com/v3/search?' + urllib.parse.urlencode(dict(type='models', q=q, downloadable='true', license=lic, sort_by='-likeCount', count=24, min_face_count=lo, max_face_count=hi))
        for _ in range(3):
            if not u: break
            try: j = json.loads(get(u))
            except Exception as e: print('ERR', q, e); break
            r += [m for m in j['results'] if m['uid'] in paths]; u = j.get('next')
    r.sort(key=lambda m: -m['likeCount']); return q, r[:9]
def th(m):
    try: t = sorted(m['thumbnails']['images'], key=lambda t: abs(t['width'] - 256))[0]; return Image.open(io.BytesIO(get(t['url']))).convert('RGB').resize((150, 98))
    except Exception: return Image.new('RGB', (150, 98))
with cf.ThreadPoolExecutor(6) as ex:
    R = list(ex.map(q1, Q)); W = Image.new('RGB', (9 * 150, len(R) * 126), 'white'); d = ImageDraw.Draw(W); c = []
    for y, (q, r) in enumerate(R):
        d.text((4, y * 126 + 112), q, fill='red')
        for x, (m, t) in enumerate(zip(r, ex.map(th, r))):
            W.paste(t, (x * 150, y * 126)); i = len(c); c.append(dict(i=i, uid=m['uid'], name=m['name'], faces=m['faceCount'], lic=m['license']['label'], author=m['user']['displayName'], url=m['viewerUrl'], path=paths[m['uid']])); d.text((x * 150 + 2, y * 126 + 99), f"{i} {m['faceCount']//1000}k {m['name'][:18]}".encode('ascii', 'ignore').decode(), fill='black')
W.save(out, quality=82); json.dump(c, open(out[:-4] + '.json', 'w')); print(len(c))
