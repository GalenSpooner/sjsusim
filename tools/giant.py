"""Builds the green giant of the chess resignation scene from MakeHuman CC0 data: a huge body for each sex, cut into skin and torn clothes.
env CH = cache dir. Output: public/assets/chars/giant_m.glb, giant_f.glb, s_giant.webp. Shares the rig and the cutting tools of tools/hero.py."""
import os
src_h = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'hero.py'), encoding='utf8').read()
A = src_h[:src_h.index("v = shape(tryt({")]; exec(compile(A, 'hero_a', 'exec'))
CUT = src_h[src_h.index('def cut('):src_h.index("u, inv = np.unique(BF.reshape")]; exec(compile(CUT, 'hero_b', 'exec'))
s0 = "'WEIGHTS_0': add(m['w'], 'VEC4', 34962)"; exec(src[src.index('def glb('):src.index('texdone = {}')].replace(s0, s0 + ", **({'_ROAR': add(m['c'][:, :3].copy(), 'VEC3', 34962)} if 'c' in m else {})"))
rng = np.random.default_rng(7)


def both(d): return {n.replace('/r-', f'/{s}-'): w for n, w in d.items() for s in 'rl'}


BULK = both({'armslegs/r-hand-scale-incr': 1.5, 'armslegs/r-hand-fingers-diameter-incr': 1.1, 'armslegs/r-foot-scale-incr': 1.1, 'armslegs/r-lowerarm-muscle-incr': 1.1, 'armslegs/r-lowerarm-scale-horiz-incr': .8, 'armslegs/r-lowerarm-scale-depth-incr': .8, 'armslegs/r-upperarm-muscle-incr': 1.1,
             'armslegs/r-upperarm-scale-horiz-incr': .7, 'armslegs/r-upperarm-scale-depth-incr': .7, 'armslegs/r-upperarm-shoulder-muscle-incr': 1.2, 'armslegs/r-upperarm-scale-vert-incr': .5, 'armslegs/r-lowerarm-scale-vert-incr': .5, 'armslegs/r-upperleg-muscle-incr': .9, 'armslegs/r-lowerleg-muscle-incr': .9, 'armslegs/r-lowerleg-scale-horiz-incr': .5})
BULK.update({'torso/torso-vshape-incr': .9, 'torso/torso-muscle-dorsi-incr': 1.1, 'torso/torso-muscle-pectoral-incr': 1, 'torso/torso-scale-horiz-incr': .7, 'torso/torso-scale-depth-incr': .5, 'stomach/stomach-tone-incr': 1, 'neck/neck-scale-horiz-incr': 1, 'neck/neck-scale-depth-incr': .8, 'neck/neck-scale-vert-decr': .6,
             'head/head-scale-horiz-decr': .25, 'head/head-scale-vert-decr': .55, 'head/head-square': .7, 'chin/chin-width-incr': .9, 'chin/chin-prominent-incr': .5, 'chin/chin-prognathism-incr': .5, 'chin/chin-height-incr': .2, 'forehead/forehead-nubian-decr': .5, 'forehead/forehead-scale-vert-decr': .5, 'eyebrows/eyebrows-angle-down': 1,
             'nose/nose-flaring-incr': .8, 'nose/nose-width1-incr': .6, 'nose/nose-width3-incr': .6, 'mouth/mouth-angles-down': .9, 'mouth/mouth-scale-horiz-incr': .6})
# Teeth bared and jaw down. Stored per vertex as _ROAR, which the game turns into a face shape.
U = 'expression/units/caucasian/'
ROAR = {U + 'mouth-open': 1.15, U + 'mouth-upward-retraction': .75, U + 'mouth-depression-retraction': .5, U + 'nose-compression': .8, U + 'eyebrows-left-down': 1, U + 'eyebrows-right-down': 1, U + 'nose-left-elevation': .7, U + 'nose-right-elevation': .7, U + 'neck-platysma': .6}
SEX = {'m': {md + 'caucasian-male-young': .5, md + 'african-male-young': .5, md + 'universal-male-young-maxmuscle-maxweight': .55, md + 'universal-male-young-maxmuscle-averageweight': .45, md + 'proportions/male-young-maxmuscle-maxweight-idealproportions': .6},
       'f': {md + 'caucasian-female-young': .5, md + 'african-female-young': .5, md + 'universal-female-young-maxmuscle-maxweight': .5, md + 'universal-female-young-maxmuscle-averageweight': .5, md + 'proportions/female-young-maxmuscle-maxweight-idealproportions': .6}}
for g, mix in SEX.items():
    v = shape(tryt({**mix, **BULK})); v2 = shape(tryt({**mix, **BULK, **ROAR})); J = joints(v); foot = v[np.unique(BF[:, :, 0])][:, 1].min(); k = .95 / (J[BI['pelvis'], 1] - foot); cv_ = lambda p: (p - [0, foot, 0]) * k; J2 = cv_(J); J2[0] = 0; P1 = cv_(v); JN = lambda n: J2[BI[n]]
    VN = np.zeros_like(P1); fn = np.cross(P1[BF[:, 1, 0]] - P1[BF[:, 0, 0]], P1[BF[:, 2, 0]] - P1[BF[:, 0, 0]])
    for a in range(3): np.add.at(VN, BF[:, a, 0], fn)
    VN /= np.maximum(np.linalg.norm(VN, axis=1, keepdims=True), 1e-9)
    # torn edges: a saw of random teeth around each leg and around the chest
    def teeth(a, n, amp):
        t = (a / (2 * np.pi) % 1) * n; h = rng.random(n + 1) ** 1.6; i = t.astype(int) % n; f = t - t.astype(int); return amp * np.where(f < .5, h[i] * (1 - 2 * f), h[(i + 1) % n] * (2 * f - 1))
    arm = sum(BW[:, BI[n + '_' + s]] for s in 'lr' for n in ('upperarm', 'lowerarm', 'hand', *(f'{f}_0{i}' for f in ('thumb', 'index', 'middle', 'ring', 'pinky') for i in (1, 2, 3)))); wy = JN('spine_01')[1] + .02; ky = JN('calf_l')[1]; hy = JN('thigh_l')[1]; hem = np.zeros(len(P1))
    for s, q in (('l', P1[:, 0] >= 0), ('r', P1[:, 0] < 0)): c = JN('thigh_' + s); hem[q] = (ky + (hy - ky) * .12 + teeth(np.arctan2(P1[:, 2] - c[2], P1[:, 0] - c[0]) + np.pi, 13, .13))[q]
    short = np.where(arm > .02, -1, np.minimum(P1[:, 1] - hem, wy + (P1[:, 2]) * .12 - P1[:, 1])); s3, nk = JN('spine_03')[1], JN('neck_01')[1]
    lo = s3 + .0 + teeth(np.arctan2(P1[:, 2], P1[:, 0]) + np.pi, 15, .09) - .05; hi = nk - .085 + .055 * np.clip(np.abs(P1[:, 0]) / .12, 0, 1) - .02 * (VN[:, 2] > 0); top = np.where(arm > .5, -1, np.minimum(P1[:, 1] - lo, np.maximum(hi - P1[:, 1], .035 - np.abs(np.abs(P1[:, 0]) - .155)))); top = np.minimum(top, .42 - arm)
    u, inv = np.unique(BF.reshape(-1, 2), axis=0, return_inverse=True); q = u[:, 0]
    B = dict(p=P1[q], n=VN[q], t=BT[u[:, 1]] * [1, -1] + [0, 1], w=BW[q], short=short[q], top=top[q], h=np.pad(((v2 - v) * k)[q], ((0, 0), (0, 1))), F=inv.reshape(-1, 3)); out = [pack(B, 'skin')]
    S, r = cut(B, 'short'); out.append(pack(S, 'shorts', .011, r, .004))
    if g == 'f': S, r = cut(B, 'top'); out.append(pack(S, 'top', .011, r, .004))
    for a, nm in ((asset(S1, 'low-poly'), 'eyes'), (asset(S1, 'eyebrow001'), 'brow'), (asset(S1, 'teeth_base'), 'teeth')):
        e, w = fit(a, v); m = mesh(cv_(e), a['obj'][1], a['obj'][2], w, nm); e2, _ = fit(a, v2); m['c'] = np.pad(mesh(cv_(e2), a['obj'][1], a['obj'][2], w, nm)['p'] - m['p'], ((0, 0), (0, 1))).astype('<f4'); out.append(m)
    for m in out: print(g, m['name'], len(m['p']), len(m['i']) // 3)
    glb(f'{O}/giant_{g}.glb', out, J2); print('size', os.path.getsize(f'{O}/giant_{g}.glb'), 'height', P1[np.unique(BF[:, :, 0])][:, 1].max(), 'reach', np.linalg.norm(JN('hand_l') - JN('upperarm_l')))
f = os.path.join(C, 'middleage_caucasian_male.png')
if not os.path.exists(f): z = zf(S1); open(f, 'wb').write(z.read(next(i for i in z.namelist() if '/middleage_caucasian_male/' in i and i.endswith('.png'))))
tex(f, 's_giant', 2048)
a = asset(S1, 'teeth_base'); print('teeth', a['tex']); tex(a['tex'], 's_teeth', 256)
