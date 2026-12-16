"""Turns the clothes textures into light neutral cloth so the game can dye shirts and trousers separately, and swaps the stock chest emblem for campus prints.
usage: python -I tools/neutral_cloth.py <cache dir from fetch_cloth.py>"""
import sys, site; sys.path.append(site.getusersitepackages())
import pathlib, numpy as np, cv2
C = pathlib.Path(sys.argv[1]); O = pathlib.Path(__file__).parent.parent / 'public/assets/chars'
# trouser area on each sheet: x0, y0, x1, y1 (the same table is in src/npc/chars.ts)
PB = {'male_casualsuit01': (.34, 0, .72, 1), 'male_casualsuit02': (0, .405, .77, 1), 'male_casualsuit03': (.125, 0, .795, .595), 'male_casualsuit04': (0, .405, .79, 1), 'male_casualsuit05': (0, .555, .61, 1), 'male_casualsuit06': (0, .42, .77, 1), 'female_casualsuit01': (0, .425, .715, 1), 'female_casualsuit02': (0, .395, .715, 1), 'female_sportsuit01': (0, .425, .715, 1), 'female_elegantsuit01': None, 'toigo_basic_tucked_t-shirt': None, 'toigo_fisherman_sweater': None, 'toigo_wool_pants': (0, 0, 1, 1)}
# emblem box and what replaces it: text, size, turn
EM = {'male_casualsuit02': ((.5, .1, .62, .24), 'DAWGS', 0), 'male_casualsuit04': ((.5, .1, .62, .24), '', 0), 'male_casualsuit06': ((.09, .1, .27, .2), 'HUSKIES', 0), 'female_casualsuit01': ((.7, .13, .88, .33), '', 1), 'female_casualsuit02': ((.7, .13, .88, .33), 'DAWGS', 1)}
for n, b in PB.items():
    im = cv2.imread(str(C / f'c_{n}.png'), cv2.IMREAD_UNCHANGED); al = im[..., 3] if im.shape[2] == 4 else None; im = im[..., :3].copy(); h, w = im.shape[:2]; e = EM.get(n)
    if e:
        (x0, y0, x1, y1), t, turn = e; q = [int(x0 * w), int(y0 * h), int(x1 * w), int(y1 * h)]; m = np.zeros((h, w), np.uint8); reg = im[q[1]:q[3], q[0]:q[2]].astype(int); med = np.median(reg.reshape(-1, 3), 0); m[q[1]:q[3], q[0]:q[2]] = (np.abs(reg - med).max(2) > 22) * 255; im = cv2.inpaint(im, cv2.dilate(m, np.ones((5, 5))), 5, cv2.INPAINT_TELEA)
    L = cv2.cvtColor(im, cv2.COLOR_BGR2GRAY).astype(np.float32) / 255; P = np.zeros((h, w), bool)
    if b: P[int(b[1] * h):int(np.ceil(b[3] * h)), int(b[0] * w):int(np.ceil(b[2] * w))] = True
    out = np.zeros_like(L)
    for reg, mid, gain in ((~P, .8, .9), (P, .68, 1.15)):
        if not reg.any(): continue
        v = L[reg]; fg = v[v > .04] if (v > .04).sum() > 99 else v; med = np.median(fg); out[reg] = np.where(v > .04 if med > .1 else v >= 0, mid + (v - med) * gain / max(med, .35) * .55, mid * .8)
    out = np.clip(out, .12, 1)
    if e and e[1]:
        c = ((q[0] + q[2]) // 2, (q[1] + q[3]) // 2); s = 160; pad = np.zeros((s, s), np.uint8); f = cv2.FONT_HERSHEY_DUPLEX; fs = .8 if len(e[1]) < 6 else .72; (tw, th), _ = cv2.getTextSize(e[1], f, fs, 2); cv2.putText(pad, e[1], ((s - tw) // 2, (s + th) // 2), f, fs, 255, 2, cv2.LINE_AA); cv2.line(pad, ((s - tw) // 2, s // 2 + th), ((s + tw) // 2, s // 2 + th), 255, 2, cv2.LINE_AA)
        if e[2]: pad = cv2.rotate(pad, cv2.ROTATE_90_CLOCKWISE)
        a = pad.astype(np.float32) / 255; y, x = c[1] - s // 2, c[0] - s // 2; y = max(0, y); sl = out[y:y + s, x:min(w, x + s)]; a = a[:sl.shape[0], :sl.shape[1]]; sl[:] = sl * (1 - a) + .2 * a
    g = (out * 255).astype(np.uint8); r = np.dstack([g, g, g] + ([al] if al is not None else [])); cv2.imwrite(str(O / f'c_{n}.webp'), r, [cv2.IMWRITE_WEBP_QUALITY, 86])
