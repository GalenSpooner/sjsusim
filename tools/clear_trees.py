"""Keeps trees off paths, roads, plazas, steps, walls and bridges, and keeps their crowns out of buildings.
Paints the same ground map as the game (masks() in src/world/gen.worker.ts) at 25 cm. A tree on paving moves to the nearest free soil, up to 3.5 m away,
or is removed. Street trees of the U District stay beside the kerb, where the game draws a tree pit. A crown that has no room is narrowed, and the tree made shorter to match.
Lamps, signs and other street furniture standing in a roadway move to its edge.
usage: python tools/clear_trees.py [reach in chunks]   (after process.py and make_outer.py; safe to run again)"""
import glob, json, math, os, re, sys, time, numpy as np, cv2
from scipy import ndimage as ndi
from shapely.geometry import Polygon, Point
from shapely.strtree import STRtree
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'public', 'data', 'c'); CH, S, M = 128, 4, 8  # chunk size, pixels per metre, margin in metres
D = {tuple(map(int, os.path.basename(f)[:-5].split('_'))): json.load(open(f, encoding='utf8')) for f in glob.glob(ROOT + '/*.json')}
WALK = {'foo', 'pat', 'ste', 'ped', 'cyc'}; HARD = set('AMCBPQUJNR'); MINR = {0: .2, 1: .13, 2: .42}; N = (CH + 2 * M) * S
poly = lambda p: np.array(p, float).reshape(-1, 2)
B = [Polygon(poly(b['p']), [poly(h) for h in b.get('h', [])]).buffer(0) for d in D.values() for b in d.get('b', [])]; BT = STRtree(B)
gap = lambda x, z, r: min((B[i].distance(Point(x, z)) for i in BT.query(Point(x, z).buffer(r))), default=1e9)
ART = [(p['x'], p['z'], {'Broken Obelisk': 6.5, 'George Washington': 4.6}.get(p['n'], 2.6)) for p in json.load(open(os.path.join(ROOT, '..', 'world.json'), encoding='utf8'))['places'] if re.search(r'Bust|Statue|George Washington|Obelisk|^W$|Sundial|Memorial|Medal|Volunteers|Totem|PLUMA|Stetho|Blocked Out|Metamorphosis|Breaking Away|Dancer|Seated|Stairway|Stronghold|Everything That|Stereotype|Townsend|Untitled|Sparky|Explorer|Sadako|Hammered|Sasquatch|Reflect|Sea Turtles|Husky Spirit|UW Husky|Don James|Jim Owens|Water Break|Coming Home|Time Frame', p['n'])]
n = dict(trees=0, moved=0, off=0, wall=0, narrowed=0, props=0)
for (cx, cz), d in D.items():
    if not d.get('t') and not d.get('p') or len(sys.argv) > 1 and max(abs(cx), abs(cz)) > int(sys.argv[1]): continue
    x0, z0 = cx * CH - M, cz * CH - M; px = lambda q: np.round((poly(q) - [x0, z0]) * S * 16).astype(np.int32)
    near = [D[k] for k in ((cx + i, cz + j) for i in (0, -1, 1) for j in (0, -1, 1)) if k in D]; hard = np.zeros((N, N), np.uint8); lane = hard.copy(); walk = hard.copy(); solid = hard.copy()
    fill = lambda im, a, v: cv2.fillPoly(im, [px(a['p'])] + [px(h) for h in a.get('h', [])], v, cv2.LINE_8, 4)
    line = lambda im, p, w, v=1: cv2.polylines(im, [px(p)], False, v, max(1, round(w * S)), cv2.LINE_8, 4)
    for e in near:
        for b in e.get('b', []):
            for o in (b.get('ov') or {}).get('o', []): fill(hard, o, 1)
    for e in near:
        for a in e.get('a', []): fill(hard, a, int(a['k'] in HARD))
    for e in near:
        for r in e.get('r', []):
            if r['k'] == 'G' and r['c'] in WALK: line(walk, r['p'], r['w'])
            else: line(walk if r['c'] in WALK else lane, r['p'], r['w'])
        for b in e.get('d', []): q = poly([b['p'][i] for j in range(0, len(b['p']), 3) for i in (j, j + 2)]); line(solid, q, b['w'] + 1.6)
        for w in e.get('w', []): line(solid, w['p'], .5)
    for x, z, r in ART:
        if abs(x - x0 - N / S / 2) < N / S / 2 + 8 and abs(z - z0 - N / S / 2) < N / S / 2 + 8: cv2.circle(solid, (int((x - x0) * S), int((z - z0) * S)), int(r * S), 1, -1)
    strip = np.zeros_like(hard)
    for e in near:  # shopping streets paved to the shop fronts
        for r in e.get('r', []):
            if r['c'] in ('sec', 'ter', 'pri') and r['p'][0] < -520 and -760 < r['p'][1] < 330: line(strip, r['p'], r['w'] + 9)
    stop = (hard | lane | walk | solid) > 0; dist = ndi.distance_transform_edt(~stop) / S; dl = ndi.distance_transform_edt(~((lane | walk | solid) > 0)) / S; free = (dist >= .65) & (strip == 0)
    near_free = ndi.distance_transform_edt(~free, return_indices=True)[1] if free.any() else None; t, out = d.get('t', []), []
    for i in range(0, len(t), 5):
        x, z, h, k, r = t[i:i + 5]; n['trees'] += 1; a, b = int((x - x0) * S), int((z - z0) * S)
        if not (0 <= a < N and 0 <= b < N): continue
        pit = strip[b, a] and dl[b, a] >= .55
        if dist[b, a] < .5 and not pit:
            if near_free is None: n['off'] += 1; continue
            v, u = near_free[0][b, a], near_free[1][b, a]; X, Z = x0 + (u + .5) / S, z0 + (v + .5) / S
            if math.hypot(X - x, Z - z) > 3.5 or not (cx * CH <= X < cx * CH + CH and cz * CH <= Z < cz * CH + CH) or any(math.hypot(out[j] - X, out[j + 1] - Z) < 2 for j in range(0, len(out), 5)): n['off'] += 1; continue
            x, z = round(X, 2), round(Z, 2); n['moved'] += 1
        lim = max(r, h * MINR[k]); g = gap(x, z, lim * 1.15 + 1)
        if g < 1.5: n['wall'] += 1; continue
        room = (g - .15) / 1.12  # leaves reach about 12% past the nominal crown
        if lim > room:
            n['narrowed'] += 1; r = min(r, room); h = min(h, room / MINR[k])
            if h < 2.6: n['wall'] += 1; continue
        out += [x, z, round(h, 1), k, round(max(r, h * MINR[k]), 2)]
    if 't' in d: d['t'] = out
    dr = ndi.distance_transform_edt(lane, return_indices=True) if d.get('p') else None
    for p in d.get('p', []):
        if p[0] not in ('streetlamp', 'lamp', 'avelamp', 'bench', 'bin', 'recycle', 'bikerack', 'picnic', 'postbox', 'hydrant', 'signal', 'stop', 'busstop', 'vending'): continue
        a, b = int((p[1] - x0) * S), int((p[2] - z0) * S)
        if not (0 <= a < N and 0 <= b < N) or not lane[b, a]: continue
        v, u = dr[1][0][b, a], dr[1][1][b, a]; w = dr[0][b, a] / S
        if w > 6: continue
        l = math.hypot(u - a, v - b) or 1; p[1] = round(p[1] + (u - a) / l * (w + .45), 2); p[2] = round(p[2] + (v - b) / l * (w + .45), 2); n['props'] += 1
for (a, b), d in D.items():
    f, t = f'{ROOT}/{a}_{b}.json', json.dumps(d, separators=(',', ':'), ensure_ascii=False)
    if open(f, encoding='utf8').read() == t: continue
    for k in range(20):  # a virus scanner may hold the file for a moment
        try: open(f + '.tmp', 'w', encoding='utf8').write(t); os.replace(f + '.tmp', f); break
        except OSError: time.sleep(.25)
    else: raise SystemExit('could not write ' + f)
print(n)
