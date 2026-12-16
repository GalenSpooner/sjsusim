"""Cuts Husk's barks, howl, whine, panting and sniffing out of CC0 recordings from Freesound (preview quality) and adds them to the sound list and the credits.
usage: python -I tools/make_dog_sounds.py <cache dir> [--look]   (needs numpy, imageio_ffmpeg; --look only prints where the sounds are)"""
import sys, site; sys.path.append(site.getusersitepackages())
import json, subprocess, pathlib, urllib.request, numpy as np, imageio_ffmpeg
FF = imageio_ffmpeg.get_ffmpeg_exe(); cache = pathlib.Path(sys.argv[1]); cache.mkdir(parents=True, exist_ok=True); out = pathlib.Path('public/assets/snd'); SR = 44100
SRC = {'535457': ('exe2be', 'Single bark of a dog', '535/535457_2587400'), '535458': ('exe2be', 'Husky dog barking and "talking"', '535/535458_2587400'), '155322': ('Jace', 'Dog single howl', '155/155322_60285'),
       '752093': ('qubodup', 'Malinois Dog Whining', '752/752093_71257'), '841349': ('qubodup', 'Dog Panting Loop 2', '841/841349_71257'), '528939': ('fthgurdy', 'Dog sniff 2', '528/528939_3302313')}
# name: (volume, [(recording, start, length)])
CUT = {'dog_bark': (.75, [('535457', 0, .42), ('535458', 2.65, .32), ('535458', 3.2, .32), ('535458', 3.65, .36)]), 'dog_talk': (.6, [('535458', .1, .95)]), 'dog_howl': (.55, [('155322', .12, 1.9)]),
       'dog_whine': (.4, [('752093', .92, .5), ('752093', 2.65, .75)]), 'dog_pant': (.3, [('841349', 0, 1.95)]), 'dog_sniff': (.5, [('528939', .9, .6)])}


def load(i):
    f = cache / f'{i}.mp3'
    if not f.exists(): f.write_bytes(urllib.request.urlopen(urllib.request.Request(f'https://cdn.freesound.org/previews/{SRC[i][2]}-hq.mp3', headers={'User-Agent': 'Mozilla/5.0'})).read())
    return np.frombuffer(subprocess.run([FF, '-v', 'error', '-i', str(f), '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout, np.float32)


raw = {i: load(i) for i in SRC}
if '--look' in sys.argv:
    for i, x in raw.items():
        h = 2205; e = np.sqrt([np.mean(x[k:k + h] ** 2) for k in range(0, len(x) - h, h)]); e = e / e.max(); print(i, round(len(x) / SR, 2), ''.join(' .:-=+*#%@'[min(9, int(v * 10))] for v in e))
    sys.exit()
p = out / 'sounds.json'; man = json.loads(p.read_text(encoding='utf8'))
for n, (v, L) in CUT.items():
    files = []
    for k, (i, t, d) in enumerate(L):
        x = raw[i][int(t * SR):int((t + d) * SR)].copy(); x[:200] *= np.linspace(0, 1, 200); e = min(len(x) // 3, int(.12 * SR)); x[-e:] *= np.linspace(1, 0, e); x *= .85 / np.abs(x).max()
        f = f'{n}{k}.mp3'; subprocess.run([FF, '-y', '-v', 'error', '-f', 'f32le', '-ac', '1', '-ar', str(SR), '-i', '-', '-c:a', 'libmp3lame', '-q:a', '4', str(out / f)], input=x.astype(np.float32).tobytes(), check=True); files.append(f)
    man['s'][n] = {'f': files, 'v': v}
p.write_text(json.dumps(man, separators=(',', ':')), encoding='utf8'); q = pathlib.Path('docs/sounds.json'); C = [c for c in json.loads(q.read_text(encoding='utf8')) if not any(f'/sounds/{i}/' in c.get('page', '') for i in SRC)]
for i, (who, title, _) in SRC.items(): C.append({'file': title, 'author': who, 'license': 'CC0 1.0', 'licenseUrl': 'https://creativecommons.org/publicdomain/zero/1.0/', 'page': f'https://freesound.org/people/{who}/sounds/{i}/', 'used': [n for n, (_, L) in CUT.items() if any(a[0] == i for a in L)]})
q.write_text(json.dumps(C, indent=1, ensure_ascii=False), encoding='utf8'); print({n: len(L) for n, (_, L) in CUT.items()})
