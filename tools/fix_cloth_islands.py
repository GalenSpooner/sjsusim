"""Second pass after neutral_cloth.py: trouser pieces that reach outside the trouser rectangle get the trouser brightness too.
usage: python -I tools/fix_cloth_islands.py <cache dir from fetch_cloth.py>"""
import sys, site; sys.path.append(site.getusersitepackages())
import pathlib, re, numpy as np, cv2
C = pathlib.Path(sys.argv[1]); T = pathlib.Path(__file__).parent; O = T.parent / 'public/assets/chars'
PB = eval(re.search(r'^PB = (\{.*\})$', (T / 'neutral_cloth.py').read_text(encoding='utf8'), re.M).group(1))
for n, b in PB.items():
    if not b or b == (0, 0, 1, 1): continue
    im = cv2.imread(str(C / f'c_{n}.png'), cv2.IMREAD_UNCHANGED); h, w = im.shape[:2]; L = cv2.cvtColor(im[..., :3], cv2.COLOR_BGR2GRAY).astype(np.float32) / 255
    bg = im[2, 2, :3].astype(int); fg = np.abs(im[..., :3].astype(int) - bg).max(2) > 14
    if im.shape[2] == 4 and im[..., 3].min() < 40: fg = im[..., 3] > 40
    k, lab = cv2.connectedComponents(fg.astype(np.uint8)); R = np.zeros((h, w), bool); R[int(b[1] * h):int(np.ceil(b[3] * h)), int(b[0] * w):int(np.ceil(b[2] * w))] = True; add = np.zeros((h, w), bool)
    for i in range(1, k):
        m = lab == i; a = m.sum()
        if a > h * w * .01 and (m & R).sum() > a * .75: add |= m & ~R
    if not add.any(): print(n, 'clean'); continue
    v = L[R]; f = v[v > .04] if (v > .04).sum() > 99 else v; med = np.median(f); p = str(O / f'c_{n}.webp'); out = cv2.imread(p, cv2.IMREAD_UNCHANGED); val = np.clip(.68 + (L - med) * 1.15 / max(med, .35) * .55, .12, 1) * 255; val = cv2.resize(val, (out.shape[1], out.shape[0])); add = cv2.resize(cv2.dilate(add.astype(np.uint8), np.ones((3, 3))), (out.shape[1], out.shape[0]), interpolation=cv2.INTER_NEAREST) > 0
    for c in range(3): out[..., c][add] = val[add]
    cv2.imwrite(p, out, [cv2.IMWRITE_WEBP_QUALITY, 88]); print(n, 'fixed', int(add.sum()))
