"""Recorded sound effects from Wikimedia Commons: downloads, cuts, levels and loops them, and writes credits.
usage: python -I tools/make_sounds.py <cache dir>   (needs numpy, soundfile, imageio_ffmpeg)"""
import sys, site; sys.path.append(site.getusersitepackages())
import json, time, re, subprocess, hashlib, pathlib, urllib.request, urllib.parse
import numpy as np, imageio_ffmpeg
FF = imageio_ffmpeg.get_ffmpeg_exe(); cache = pathlib.Path(sys.argv[1]); cache.mkdir(parents=True, exist_ok=True); out = pathlib.Path('public/assets/snd'); out.mkdir(parents=True, exist_ok=True); UA = {'User-Agent': 'uw-sim-data-fetch/0.1'}; SR = 44100
GS = lambda n, e='wav': f'{n} (Gravity Sound).{e}'
# name: (files, mode, gain). mode: 'n' whole clip, ('hits', count, max seconds), ('loop', start, length)
S = {
 'step_grass': ([GS('Walking on grass')], ('hits', 8, .42), .5), 'step_dirt': ([GS('Walking on gravel', 'mp3')], ('hits', 8, .4), .45), 'step_concrete': (['Pasos en escalera de caracol.ogg'], ('hits', 8, .36), .5), 'step_floor': ([GS('Wooden stairs')], ('hits', 8, .36), .42), 'step_wet': (['Bathtub water splashes.ogg'], ('hits', 6, .4), .3),
 'land': (['Dull thud.ogg'], 'n', .8), 'door': ([GS('Close door'), GS('Close door 2'), GS('Close door 3'), GS('Close bathroom door')], 'n', .6), 'crash': ([GS('Dropping item 12'), GS('Dropping item 4'), GS('Knock on bin 24'), GS('Dropping rocks on ground')], 'n', .8),
 'bikebell': (['Bicycle-bell-1.wav', 'Bicycle-bell-3.wav', '156064 marcolo91 bicycle-bell.wav'], 'n', .5), 'horn': (['Car Horn.wav'], 'n', .5), 'crow': (['Corvus brachyrhynchos - American Crow XC115429.mp3', 'Corvus brachyrhynchos - American Crow XC80525.mp3'], ('hits', 3, 1.6), .5), 'gull': (['Gull 2.ogg', 'XC707075 - European Herring Gull - Larus argentatus.mp3'], ('hits', 2, 2.4), .5),
 'ui_click': ([GS('Selection 3'), GS('Select Option 1')], 'n', .5), 'ui_open': ([GS('Menu open 3')], 'n', .5), 'ui_close': ([GS('Selection 17 back')], 'n', .5), 'ui_cash': (['Cha Ching Register-Muska666-173262285.wav'], 'n', .5), 'ui_spend': ([GS('Coins 3', 'mp3')], 'n', .5), 'ui_msg': ([GS('Notification'), GS('Message')], 'n', .5), 'ui_mission': ([GS('Completion', 'mp3')], 'n', .6), 'ui_fail': ([GS('Error Sound 11')], 'n', .5), 'ui_good': ([GS('Accept 6'), GS('Accept 3')], 'n', .5), 'ui_bad': ([GS('Error 3')], 'n', .5), 'ui_found': ([GS('Item pick up')], 'n', .5), 'ui_shutter': (['Canon T50 shutter noise.ogg'], ('hits', 2, .6), .7), 'ui_elevator': (['Elevator door closing.ogg'], 'n', .6), 'ui_scooter': (['Simple Happy Beep.ogg'], 'n', .5), 'ui_splash': (['Bathtub water splashes.ogg'], ('hits', 3, .9), .7), 'ui_eat': ([GS('Eating something crunchy 3')], 'n', .6), 'ui_ball': ([GS('Bump 3')], 'n', .8), 'ui_hoop': ([GS('Swipe grass 4')], 'n', .7),
 'roll_bike': (['Roue libre Campagnolo.oga'], ('loop', .5, 3), .35), 'roll_board': (['Patineta en la Universidad de las Artes.wav'], ('loop', 1.5, 4), .6),
 'rain': (['Rain (1).ogg'], ('loop', 5, 16), .7), 'wind': (['?wind pine forest'], ('loop', 5, 16), .6), 'crowd': (['Group discussion 3.ogg'], ('loop', 5, 22), .5), 'cafe': (['Restaurant ambience.ogg'], ('loop', 4, 24), .5), 'city': (['Sunday in the city street noise1.ogg'], ('loop', 20, 28), .5), 'birds': (['Birdsong morning 01.ogg'], ('loop', 3, 26), .5), 'night': (['Field cricket unedited.ogg'], ('loop', 1, 8), .3), 'fountain': (['Fountain in toulouse.ogg'], ('loop', 8, 14), .6), 'lake': (['Waves.ogg'], ('loop', 20, 24), .55), 'stadium': (['Arrowhead Stadium crowd noise.wav'], ('loop', 1, 14), .6),
}
BUS = {'roll_bike': 'sfx', 'roll_board': 'sfx'}; MUSIC = ['Purrple Cat - Frolic.ogg', 'Purrple Cat - Sigh.ogg', 'Coffee Jelly.ogg', 'Raspberrymusic - Lofi Hip Hop Upbeat.ogg']
def get(u):
    for k in range(7):
        try: return urllib.request.urlopen(urllib.request.Request(u, headers=UA), timeout=90).read()
        except Exception as e: print('  wait', str(e)[:60], flush=True); time.sleep(20 * (k + 1))
def api(**k): return json.loads(get('https://commons.wikimedia.org/w/api.php?' + urllib.parse.urlencode(dict(format='json', action='query', prop='imageinfo', iiprop='url|extmetadata|size', **k))) or '{}')
mf = cache / 'meta.json'; meta = json.loads(mf.read_text('utf8')) if mf.exists() else {}
names = sorted({f for v in S.values() for f in v[0]} | set(MUSIC)); need = [n for n in names if n not in meta and n[0] != '?']
for i in range(0, len(need), 40):
    r = api(titles='|'.join('File:' + n for n in need[i:i + 40])); time.sleep(5)
    for p in r.get('query', {}).get('pages', {}).values():
        if 'imageinfo' in p: meta[p['title'][5:]] = p['imageinfo'][0]
for n in names:
    if n[0] == '?' and n not in meta:
        r = api(generator='search', gsrsearch=n[1:] + ' filetype:audio', gsrnamespace=6, gsrlimit=8); time.sleep(5)
        for p in sorted(r.get('query', {}).get('pages', {}).values(), key=lambda a: a['index']):
            if re.match(r'(public|cc0|cc by)', p['imageinfo'][0]['extmetadata'].get('LicenseShortName', {}).get('value', ''), re.I) and 'wind' in p['title'].lower(): meta[n] = dict(p['imageinfo'][0], title=p['title']); break
mf.write_text(json.dumps(meta), 'utf8'); strip = lambda h: re.sub(r'\s+', ' ', re.sub('<[^>]+>', '', h or '')).strip()
def load(n):
    if n not in meta: print('missing', n); return None
    i = meta[n]; lic = i['extmetadata'].get('LicenseShortName', {}).get('value', '')
    if not re.match(r'(public|cc0|cc by)', lic, re.I) or re.search('NC|ND', lic): print('licence refused', n, lic); return None
    f = cache / hashlib.md5(n.encode()).hexdigest()
    if not f.exists():
        b = get(i['url']); time.sleep(3)
        if not b: return None
        f.write_bytes(b)
    raw = subprocess.run([FF, '-v', 'error', '-i', str(f), '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True).stdout; return np.frombuffer(raw, np.float32).copy()
def trim(x):
    e = np.abs(x); k = np.where(e > e.max() * .025)[0]; return x[max(0, k[0] - 200):k[-1] + 2000] if len(k) else x
def fade(x, a=80, b=1500): x = x.copy(); a = min(a, len(x) // 4); b = min(b, len(x) // 2); x[:a] *= np.linspace(0, 1, a); x[-b:] *= np.linspace(1, 0, b); return x
def norm(x, pk=.85): return x * (pk / max(1e-4, np.abs(x).max()))
def hits(x, n, d):
    h = 256; e = np.sqrt(np.convolve(x ** 2, np.ones(1024) / 1024, 'same'))[::h]; o = []; c = e.copy(); w = int(d * SR / h)
    while len(o) < n and c.max() > e.max() * .16:
        k = int(c.argmax()); j = k
        while j > 1 and k - j < w // 3 and e[j - 1] > e[k] * .12: j -= 1
        o.append((j, float(e[k]))); c[max(0, k - w):k + w] = 0
    return [fade(norm(x[max(0, j * h - 250):j * h + int(d * SR)]), 80, int(d * SR * .4)) for j, _ in o]
def save(x, f, q): p = subprocess.run([FF, '-y', '-v', 'error', '-f', 'f32le', '-ac', '1', '-ar', str(SR), '-i', '-', '-c:a', 'libmp3lame', '-q:a', str(q), str(out / f)], input=x.astype(np.float32).tobytes(), capture_output=True); assert not p.returncode, p.stderr
man, used = {}, {}
for name, (files, mode, g) in S.items():
    clips = []; L = 0
    for n in files:
        x = load(n)
        if x is None or len(x) < 500: continue
        used.setdefault(n, []).append(name)
        if mode == 'n': clips.append(fade(norm(trim(x)[:int(SR * 3.2)])))
        elif mode[0] == 'hits': clips += hits(x, mode[1], mode[2])
        else:
            a, L = int(mode[1] * SR), int(min(mode[2], len(x) / SR - mode[1] - 1.2) * SR)
            if L < SR: a, L = 0, int(len(x) * .7)
            f = min(int(1.0 * SR), len(x) - a - L); y = x[a:a + L].copy(); t = np.linspace(0, 1, f); y[:f] = y[:f] * np.sqrt(t) + x[a + L:a + L + f] * np.sqrt(1 - t); rms = np.sqrt((y ** 2).mean()); y = np.clip(y * min(.16 / max(rms, 1e-4), .95 / np.abs(y).max()), -1, 1); clips.append(np.concatenate([y, y[:int(.3 * SR)]]))
    fs = []
    for i, c in enumerate(clips): f = f'{name}{i}.mp3'; save(c, f, 5); fs.append(f)
    if fs: man[name] = dict(f=fs, v=g, **({'loop': BUS.get(name, 'amb'), 'len': L / SR} if mode[0] == 'loop' else {}))
    print(name, len(fs), flush=True)
mus = []
for i, n in enumerate(MUSIC):
    if load(n) is None: continue
    f = f'music{i}.mp3'; subprocess.run([FF, '-y', '-v', 'error', '-i', str(cache / hashlib.md5(n.encode()).hexdigest()), '-vn', '-map_metadata', '-1', '-ac', '2', '-ar', '44100', '-b:a', '88k', str(out / f)], check=True); mus.append(dict(f=f, t=re.sub(r'\.\w+$', '', n))); used.setdefault(n, []).append('music')
(out / 'sounds.json').write_text(json.dumps(dict(s=man, music=mus), separators=(',', ':')), 'utf8')
cr = [dict(file=meta[n].get('title', 'File:' + n), author=strip(meta[n]['extmetadata'].get('Artist', {}).get('value')), license=meta[n]['extmetadata']['LicenseShortName']['value'], licenseUrl=meta[n]['extmetadata'].get('LicenseUrl', {}).get('value', ''), page=meta[n]['descriptionurl'].split('?')[0], used=u) for n, u in used.items()]
pathlib.Path('docs/sounds.json').write_text(json.dumps(cr, indent=1, ensure_ascii=False), 'utf8'); print(len(man), 'sounds,', len(cr), 'sources,', sum(f.stat().st_size for f in out.iterdir()) // 1024, 'KB')
