"""Public-domain paintings for interior walls, from Wikimedia Commons, packed into one atlas.
usage: python -I tools/fetch_art.py <cache dir>"""
import sys, site; sys.path.append(site.getusersitepackages())
import json, time, urllib.request, urllib.parse, pathlib, io
from PIL import Image, ImageOps
cache = pathlib.Path(sys.argv[1]); cache.mkdir(parents=True, exist_ok=True); UA = {'User-Agent': 'uw-sim-data-fetch/0.1'}
Q = ['Hokusai Great Wave off Kanagawa', 'Van Gogh Wheat Field with Cypresses', 'Monet Water Lilies 1906', 'Bierstadt Mount Rainier', 'Cezanne Mont Sainte-Victoire painting', 'Winslow Homer Gulf Stream painting', 'Hiroshige Sudden Shower over Shin-Ohashi bridge', 'Seurat Sunday on La Grande Jatte', 'Kandinsky Composition VII', 'Turner Fighting Temeraire', 'Franz Marc Blue Horses', 'Klimt The Park painting']
def get(u):
    for k in range(6):
        try: return urllib.request.urlopen(urllib.request.Request(u, headers=UA), timeout=60).read()
        except Exception as e: print('  retry', e); time.sleep(15 * (k + 1))
    return None
atlas = Image.new('RGB', (2048, 1152)); credit = []; n = 0
for q in Q:
    p = cache / (q.replace(' ', '_') + '.json')
    if not p.exists():
        r = get('https://commons.wikimedia.org/w/api.php?' + urllib.parse.urlencode(dict(action='query', format='json', generator='search', gsrsearch=q + ' filetype:bitmap', gsrnamespace=6, gsrlimit=12, prop='imageinfo', iiprop='url|extmetadata|size', iiurlwidth=800))); time.sleep(6)
        if not r: continue
        p.write_bytes(r)
    pages = sorted(json.loads(p.read_bytes()).get('query', {}).get('pages', {}).values(), key=lambda a: a['index'])
    for g in pages:
        i = g['imageinfo'][0]; m = i['extmetadata']; lic = m.get('LicenseShortName', {}).get('value', ''); ar = i['width'] / i['height']
        if not (lic.lower().startswith('public') or lic.startswith('CC0')) or not .9 < ar < 2.2 or i['width'] < 800: continue
        f = cache / (q.replace(' ', '_') + '.img')
        if not f.exists():
            b = get(i['thumburl']); time.sleep(6)
            if not b: continue
            f.write_bytes(b)
        im = ImageOps.fit(Image.open(f).convert('RGB'), (512, 384), Image.LANCZOS); atlas.paste(im, (n % 4 * 512, n // 4 * 384)); credit.append(dict(title=g['title'], license=lic, page=i['descriptionurl'].split('?')[0])); print(n, g['title'].encode('ascii', 'replace').decode(), lic); n += 1; break
    else: print('none for', q)
for k in range(n, 12): atlas.paste(atlas.crop(((k - n) % 4 * 512, (k - n) // 4 * 384, (k - n) % 4 * 512 + 512, (k - n) // 4 * 384 + 384)), (k % 4 * 512, k // 4 * 384))
atlas.save('public/assets/tex/art.webp', quality=82); pathlib.Path('docs/art.json').write_text(json.dumps(credit, indent=1, ensure_ascii=False), encoding='utf8'); print(n, 'paintings')
