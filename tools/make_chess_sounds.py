"""Cuts the chess sounds, and those of the resignation scene, out of CC0 recordings from Freesound (preview quality) and adds them to the sound list and the credits.
usage: python -I tools/make_chess_sounds.py <cache dir>   (needs numpy, imageio_ffmpeg)"""
import sys, site; sys.path.append(site.getusersitepackages())
import json, subprocess, pathlib, urllib.request, numpy as np, imageio_ffmpeg
FF = imageio_ffmpeg.get_ffmpeg_exe(); cache = pathlib.Path(sys.argv[1]); cache.mkdir(parents=True, exist_ok=True); out = pathlib.Path('public/assets/snd'); SR = 44100
SRC = {'733932': ('JJTaynos', 'Chess Pieces Move (Far)', '733/733932_15803939'), '733927': ('JJTaynos', 'Chess Pieces Move (Close)', '733/733927_15803939'), '755250': ('IENBA', 'Chess Pieces Drop', '755/755250_9616576'),
       '398908': ('quadraslayer', 'Monster Roar 2', '398/398908_5411212'), '411752': ('Tmd17', 'Generic Growl', '411/411752_6370876'), '733120': ('SamsterBirdies', 'HUGE EXPLOSION', '733/733120_5487341'), '587886': ('SamsterBirdies', 'Explosion large', '587/587886_5487341'), '539968': ('Za-Games', 'Deep Boom', '539/539968_12029332')}
# name: (volume, [(recording, start, length)])
CUT = {'chess_place': (.6, [('733932', 14.36, .3), ('733932', 19.49, .3), ('733932', 22.21, .3), ('733932', 25.08, .3), ('733932', 30.51, .3), ('733927', 24.41, .3), ('733927', 30.13, .3), ('733927', 38.44, .3)]),
       'chess_knock': (.42, [('755250', 8.40, .2), ('755250', 10.10, .18), ('755250', 12.35, .12), ('755250', 14.66, .14)]),
       'chess_fall': (.5, [('755250', .08, 1.2), ('755250', 1.84, 1.1)]), 'chess_setup': (.5, [('733932', 1.1, 3.1)]),
       'rage_roar': (.9, [('398908', 1.42, 3.3)]), 'rage_growl': (.8, [('411752', .2, 4.1)]), 'rage_boom': (1, [('733120', .03, 8.6)]), 'rage_hit': (.8, [('587886', .03, 3.8), ('539968', .03, 3.1)])}
def load(i):
    f = cache / f'{i}.mp3'
    if not f.exists(): f.write_bytes(urllib.request.urlopen(urllib.request.Request(f'https://cdn.freesound.org/previews/{SRC[i][2]}-hq.mp3', headers={'User-Agent': 'Mozilla/5.0'})).read())
    return np.frombuffer(subprocess.run([FF, '-v', 'error', '-i', str(f), '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout, np.float32)
raw = {i: load(i) for i in SRC}; p = out / 'sounds.json'; man = json.loads(p.read_text(encoding='utf8'))
for n, (v, L) in CUT.items():
    files = []
    for k, (i, t, d) in enumerate(L):
        a = int((t - .03) * SR); x = raw[i][a:a + int((d + .03) * SR)].copy(); on = int(np.argmax(np.abs(x[:int(.09 * SR)]) > .12 * np.abs(x).max())); x = x[max(0, on - 130):]; x[:90] *= np.linspace(0, 1, 90); e = min(len(x) // 3, int(.25 * SR)); x[-e:] *= np.linspace(1, 0, e) ** 2; x *= .85 / np.abs(x).max()
        f = f'{n}{k}.mp3'; subprocess.run([FF, '-y', '-v', 'error', '-f', 'f32le', '-ac', '1', '-ar', str(SR), '-i', '-', '-c:a', 'libmp3lame', '-q:a', '4', str(out / f)], input=x.astype(np.float32).tobytes(), check=True); files.append(f)
    man['s'][n] = {'f': files, 'v': v}
p.write_text(json.dumps(man, separators=(',', ':')), encoding='utf8'); q = pathlib.Path('docs/sounds.json'); C = [c for c in json.loads(q.read_text(encoding='utf8')) if not any(f'/sounds/{i}/' in c.get('page', '') for i in SRC)]
for i, (who, title, _) in SRC.items(): C.append({'file': title, 'author': who, 'license': 'CC0 1.0', 'licenseUrl': 'https://creativecommons.org/publicdomain/zero/1.0/', 'page': f'https://freesound.org/people/{who}/sounds/{i}/', 'used': [n for n, (_, L) in CUT.items() if any(a[0] == i for a in L)]})
q.write_text(json.dumps(C, indent=1, ensure_ascii=False), encoding='utf8'); print({n: len(L) for n, (_, L) in CUT.items()})
