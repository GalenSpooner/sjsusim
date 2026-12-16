"""Applies path-surface findings to the chunk data. Keeps surveyed OpenStreetMap tags; adds confident aerial matches, short shaded gaps between brick paths, and Red Square's pale bands (traced by eye from public-domain USGS aerials). Safe to re-run.
Usage: python -I tools/apply_surfaces.py <cache>"""
import sys, json, glob, math
F = {f.replace('\\', '/'): json.load(open(f, encoding='utf8')) for f in glob.glob('public/data/c/*.json')}; ft = {k.replace('\\', '/'): v for k, v in json.load(open(sys.argv[1] + '/feat.json')).items()}
BANDS = [(2.4, [-314, 196.5, -262, 208]), (.55, [-316, 200, -308, 235, -304, 238, -299, 234, -268, 210]), (.55, [-341, 222, -313, 238, -311, 243, -314, 249]), (.55, [-246, 228, -291, 238, -295, 241, -294, 246]), (.55, [-298, 244, -255, 262.5]), (.55, [-259, 205, -245, 190]), (.55, [-256, 209, -242, 204]), (.55, [-258, 213, -246, 223]), (.55, [-307, 178, -313, 190])]
WALK = ('foo', 'ped', 'ste', 'pat'); n = m = 0; ends = set(); key = lambda x, z: (round(x), round(z)); L = lambda p: sum(math.dist(p[i:i + 2], p[i + 2:i + 4]) for i in range(0, len(p) - 2, 2))
for f, d in F.items(): d['r'] = [r for r in d.get('r', []) if not r.get('band')]
for f, d in F.items():
    for i, r in enumerate(d['r']):
        if r['c'] not in WALK: continue
        q = ft.get(f'{f}|{i}')
        if r['k'] in 'CA' and q and q[4] >= 14 and q[3] > .35 and q[1] > 3.6 and q[2] < 20: r['k'] = 'B'; n += 1
        if r['k'] == 'B': ends |= {key(*r['p'][:2]), key(*r['p'][-2:])}
for d in F.values():
    for r in d['r']:
        if r['c'] in WALK and r['k'] in 'CA' and L(r['p']) < 22 and key(*r['p'][:2]) in ends and key(*r['p'][-2:]) in ends and abs(r['p'][0]) < 420 and -60 < r['p'][1] < 560: r['k'] = 'B'; m += 1
for w, p in BANDS:
    cs = {(math.floor((x + a) / 128), math.floor((z + b) / 128)) for x, z in zip(p[::2], p[1::2]) for a in (-2, 2) for b in (-2, 2)}
    for c in cs: F[f'public/data/c/{c[0]}_{c[1]}.json']['r'].append({'k': 'C', 'c': 'pat', 'w': w, 'p': p, 'band': 1})
# Paving in front of Suzzallo: photos show brick up to the steps, the source map left it blank.
for c in ((-2, 1), (-2, 2), (-3, 1), (-3, 2)):
    d = F[f'public/data/c/{c[0]}_{c[1]}.json']; d['a'] = [a for a in d.get('a', []) if not a.get('fix')] + [{'k': 'B', 'p': [-262, 203, -226, 203, -237, 274, -262, 274], 'fix': 1}]
for f, d in F.items(): json.dump(d, open(f, 'w', encoding='utf8'), separators=(',', ':'), ensure_ascii=False)
print('brick by photo', n, 'gap fills', m, 'bands', len(BANDS))
