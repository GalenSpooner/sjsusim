"""Builds Siddarth, the flying hero, from MakeHuman CC0 data: one muscular body cut into skin, suit, gloves, boots and belt, plus scalp hair lengths and cape anchors.
env CH = cache dir. Output: public/assets/chars/ss.glb, s_ss.webp. Shares the rig of tools/chargen.py."""
import itertools, os, sys
import scipy.ndimage as nd
from scipy.sparse import csr_matrix
from scipy.spatial import cKDTree
sys.path.insert(0, os.path.dirname(__file__))
src = open(os.path.join(os.path.dirname(__file__), 'chargen.py'), encoding='utf8').read(); head = src[:src.index("S1, SH, PA, HA")]
for a, b in (("('middle_03', 'middle_02')", "('middle_03', 'middle_02'), ('ring_01', 'hand'), ('ring_02', 'ring_01'), ('ring_03', 'ring_02'), ('pinky_01', 'hand'), ('pinky_02', 'pinky_01'), ('pinky_03', 'pinky_02')"),
             ("f'middle_0{k}_{s}': f'finger3-{k}.{S}'", "f'middle_0{k}_{s}': f'finger3-{k}.{S}', f'ring_0{k}_{s}': f'finger4-{k}.{S}', f'pinky_0{k}_{s}': f'finger5-{k}.{S}'"), ("2: 'index'}", "2: 'index', 4: 'ring', 5: 'pinky'}")): assert a in head, a; head = head.replace(a, b)  # his fists need all five fingers
exec(compile(head, 'chargen', 'exec'))
S1 = 'makehuman_system_assets'; md = 'macrodetails/'


def tryt(mix):
    o = {}
    for n, w in mix.items():
        try: raw('targets/' + n + '.target'); o[n] = w
        except Exception as e: print('missing', n, str(e)[:60])
    return o


v = shape(tryt({md + 'caucasian-male-young': .5, md + 'african-male-young': .25, md + 'asian-male-young': .25, md + 'universal-male-young-maxmuscle-averageweight': .8, md + 'universal-male-young-averagemuscle-averageweight': .2,
                md + 'proportions/male-young-maxmuscle-averageweight-idealproportions': .75, 'head/head-square': .25, 'chin/chin-width-incr': .3, 'chin/chin-prominent-incr': .2}))
J = joints(v); foot = v[np.unique(BF[:, :, 0])][:, 1].min(); k = .95 / (J[BI['pelvis'], 1] - foot); cv_ = lambda p: (p - [0, foot, 0]) * k; J2 = cv_(J); J2[0] = 0
P0 = cv_(v); JN = lambda n: J2[BI[n]]
sm = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
adj = {}
for f in BF[:, :, 0]:
    for a in range(3): adj.setdefault(f[a], set()).update((f[(a + 1) % 3], f[(a + 2) % 3]))


def relax(P, ids, n, a=.5):
    """Laplacian smoothing of some vertices."""
    ids = [i for i in ids if i in adj]
    for _ in range(n): Q = P.copy(); Q[ids] = [P[list(adj[i])].mean(0) * a + P[i] * (1 - a) for i in ids]; P = Q
    return P


P1 = P0.copy()
# ---------------- zone values per vertex: >0 is inside the zone
seg = lambda a, b: ((P1 - a) @ (b - a)) / ((b - a) @ (b - a))
zero = np.full(len(P1), -1.); glove, boot = zero.copy(), zero.copy()
VN = np.zeros_like(P1); fn = np.cross(P1[BF[:, 1, 0]] - P1[BF[:, 0, 0]], P1[BF[:, 2, 0]] - P1[BF[:, 0, 0]])
for a in range(3): np.add.at(VN, BF[:, a, 0], fn)
VN /= np.maximum(np.linalg.norm(VN, axis=1, keepdims=True), 1e-9)
for s in 'lr':
    arm = sum(BW[:, BI[n + '_' + s]] for n in ('lowerarm', 'hand', 'thumb_01', 'thumb_02', 'thumb_03', 'index_01', 'index_02', 'index_03', 'middle_01', 'middle_02', 'middle_03', 'ring_01', 'ring_02', 'ring_03', 'pinky_01', 'pinky_02', 'pinky_03')) > .02
    t = seg(JN('lowerarm_' + s), JN('hand_' + s)); ax = JN('hand_' + s) - JN('lowerarm_' + s); ax /= np.linalg.norm(ax); up = np.array([0, 1, 0]) - ax * ax[1]; up /= np.linalg.norm(up)
    glove[arm] = (t - .42 + .07 * np.clip(VN @ up, 0, 1))[arm]
    leg = BW[:, BI['calf_' + s]] + BW[:, BI['foot_' + s]] + BW[:, BI['ball_' + s]] > .02; t = seg(JN('calf_' + s), JN('foot_' + s)); boot[leg] = (t - .36 + .1 * np.clip(VN[:, 2], 0, 1) ** 2)[leg]
glove *= np.linalg.norm(JN('hand_l') - JN('lowerarm_l')); boot *= np.linalg.norm(JN('foot_l') - JN('calf_l'))
nk, hd = JN('neck_01'), JN('Head'); armw = sum(BW[:, BI[n + '_' + s]] for s in 'lr' for n in ('upperarm', 'lowerarm', 'hand')) ; skin = np.where(armw > .3, -1, (P1[:, 1] - (nk[1] + .012)) + (P1[:, 2] - nk[2]) * .42)
wy = JN('spine_01')[1] + .005; belt = np.where(armw > .02, -1, .024 - np.abs(P1[:, 1] - wy - (P1[:, 2] - JN('spine_01')[2]) * -.12)); print('waist', wy, 'neck', nk, 'head', hd, 'top', P1[:, 1][BF[:, :, 0]].max())
# ---------------- hair: signed distance to the hairline (aH.x) and strand length (aH.y)
eyes, brow = asset(S1, 'low-poly'), asset(S1, 'eyebrow001'); ep, ew = fit(eyes, v); ep = cv_(ep); ey = ep.mean(0); HV = (BW[:, BI['Head']] > .5) & np.isin(np.arange(len(P1)), list(adj)); hv = P1[HV]
ear = hv[np.abs(hv[:, 0]) > np.abs(hv[:, 0]).max() - .012]; ez, eyy = ear[:, 2].mean(), ear[:, 1].mean(); crown = hv[:, 1].max(); C0 = np.array([0, eyy + .02, ez + .012]); print('eye', ey, 'ear', ez, eyy, 'crown', crown)
th = np.degrees(np.arctan2(np.abs(P1[:, 0]), P1[:, 2] - C0[2])); fh = crown - ey[1]
line = np.interp(th, [0, 22, 38, 48, 58, 66, 74, 84, 96, 108, 118, 130, 150, 180], [.60, .605, .60, .52, .36, .10, -.12, -.06, .14, .14, .0, -.30, -.50, -.56]) * fh + ey[1]
sd = np.where(HV, P1[:, 1] - line, -1.); fade = np.interp(th, [0, 40, 52, 66, 90, 120, 180], [.006, .008, .02, .05, .046, .066, .08])  # how far above the line full length begins
top = sm(ey[1] + fh * .35, ey[1] + fh * .85, P1[:, 1]); length = np.where(HV, sm(0, 1, sd / fade) ** 1.3 * (.009 + .019 * top), 0); dens = np.where(HV, np.clip(sd / fade, 0, 1), 0)
inner = HV & (np.linalg.norm((P1 - C0) * [1, .9, .85], axis=1) < .058); sd[inner] = -1  # mouth and nostril insides


def cut(M, key, keep_pos=True):
    """Clips a triangle soup {p,n,t,w,...} along key == 0; returns the part and the cut edges."""
    s = M[key] if keep_pos else -M[key]; F = M['F']; A = [a for a in M if a != 'F']; new = {a: [] for a in A}; n0 = len(M['p']); memo = {}; out, rim = [], []

    def mid(i, j):
        e = (min(i, j), max(i, j))
        if e not in memo:
            t = s[e[0]] / (s[e[0]] - s[e[1]]); memo[e] = n0 + len(memo)
            for a in A: new[a].append(M[a][e[0]] * (1 - t) + M[a][e[1]] * t)
        return memo[e]
    for f in F:
        q = s[f] > 0; c = q.sum()
        if c == 3: out.append(list(f))
        elif c == 1: i = int(np.argmax(q)); a, b, d = f[i], f[(i + 1) % 3], f[(i + 2) % 3]; x, y = mid(a, b), mid(a, d); out.append([a, x, y]); rim.append((x, y))
        elif c == 2: i = int(np.argmin(q)); a, b, d = f[i], f[(i + 1) % 3], f[(i + 2) % 3]; x, y = mid(a, b), mid(a, d); out += [[x, b, d], [x, d, y]]; rim.append((y, x))
    R = {a: np.concatenate([M[a], np.array(new[a]).reshape((-1,) + M[a].shape[1:])]) for a in A}; R['F'] = np.array(out, int).reshape(-1, 3); return R, rim


def pack(M, name, push=0., rim=(), deep=.002):
    """Offsets a part outwards, closes its rim against the body below and writes the mesh."""
    n = M['n'] / np.maximum(np.linalg.norm(M['n'], axis=1, keepdims=True), 1e-9); p = M['p'] + n * push; F = M['F']; w = M['w']; t = M['t']; h = M['h']
    if push and len(rim):
        k0 = len(p); e = np.array(rim); a = np.unique(e); ix = {x: i for i, x in enumerate(a)}; tg = np.zeros((len(a), 3))
        for x, y in rim: d = p[y] - p[x]; tg[ix[x]] += d; tg[ix[y]] += d
        out = np.cross(tg, n[a]); c = M['p'][[i for i in np.unique(F)]].mean(0); out /= np.maximum(np.linalg.norm(out, axis=1, keepdims=True), 1e-9); sg = -1 if True else 1
        p = np.concatenate([p, p[a], M['p'][a] - n[a] * deep]); n = np.concatenate([n, out * sg, out * sg]); w = np.concatenate([w, w[a], w[a]]); t = np.concatenate([t, t[a], t[a]]); h = np.concatenate([h, h[a], h[a]]); m = len(a)
        F = np.concatenate([F, *[[[k0 + ix[y], k0 + ix[x], k0 + m + ix[x]], [k0 + ix[y], k0 + m + ix[x], k0 + m + ix[y]]] for x, y in rim]])
    us, inv = np.unique(F, return_inverse=True); w = np.clip(w[us], 0, None); j = np.argsort(-w, 1)[:, :4]; q = np.take_along_axis(w, j, 1); q[q < .01] = 0; q /= q.sum(1, keepdims=True)
    return dict(name=name, p=p[us].astype('<f4'), n=n[us].astype('<f4'), t=t[us].astype('<f4'), j=j.astype('u1'), w=q.astype('<f4'), i=inv.reshape(-1).astype('<u4'), c=h[us].astype('<f4'))


u, inv = np.unique(BF.reshape(-1, 2), axis=0, return_inverse=True); g = u[:, 0]
B = dict(p=P1[g], n=VN[g], t=BT[u[:, 1]] * [1, -1] + [0, 1], w=BW[g], glove=glove[g], boot=boot[g], skin=skin[g], belt=belt[g], h=np.stack([sd, length, dens, np.where(HV, 1., 0)], 1)[g], F=inv.reshape(-1, 3))
out = []
Sk, _ = cut(B, 'skin'); Rs, _ = cut(B, 'skin', False); GL, r1 = cut(Rs, 'glove'); Rs, _ = cut(Rs, 'glove', False); Rs, _ = cut(Rs, 'boot', False); BE, r3 = cut(Rs, 'belt'); collar = None
for q in 'lr': BE['w'][:, BI['thigh_' + q]] *= .12
BE['w'] /= BE['w'].sum(1, keepdims=True)
out += [pack(Sk, 'skin'), pack(Rs, 'suit', .002), pack(GL, 'gloves', .005, r1), pack(BE, 'belt', .013, r3, .012)]
def boots(h=.0075, close=.02, off=.009):
    """Wraps each lower leg in a smooth closed shell: toe gaps filled, sole flat with a low heel. Sampled on a grid, then meshed with surface nets."""
    P, N, W, F, key, base = [], [], [], [], [], 0; top = JN('calf_l')[1] + .02
    for s in 'lr':
        leg = (BW[:, BI['calf_' + s]] + BW[:, BI['foot_' + s]] + BW[:, BI['ball_' + s]] > .05) & (P0[:, 1] < top + .06); T = BF[:, :, 0]; T = T[leg[T].all(1)]; q = P0[T]
        lo, hi = q.min((0, 1)) - .04, q.max((0, 1)) + .04; n = np.ceil((hi - lo) / h).astype(int); m = 9; u, w = np.meshgrid(np.arange(m + 1) / m, np.arange(m + 1) / m); ok = u + w <= 1.001; u, w = u[ok], w[ok]
        pts = (q[:, None, 0] + (q[:, None, 1] - q[:, None, 0]) * u[None, :, None] + (q[:, None, 2] - q[:, None, 0]) * w[None, :, None]).reshape(-1, 3); g = np.zeros(n, bool); i = ((pts - lo) / h).astype(int); g[i[:, 0], i[:, 1], i[:, 2]] = True
        for y in range(n[1]): g[:, y] = nd.binary_fill_holes(nd.binary_closing(g[:, y], iterations=1))
        y0 = int(-lo[1] / h); k = int(.026 / h); sole = g[:, y0:y0 + k].any(1); g[:, y0:y0 + k] |= sole[:, None]
        D = nd.distance_transform_edt(~g) * h < close; f = nd.distance_transform_edt(D) * h - (close - off); f = np.minimum(f, (lo[1] + (np.arange(n[1]) + .5) * h)[None, :, None] + .0); f = nd.gaussian_filter(f, 1.25)
        # surface nets: one vertex per cell that the surface crosses
        sgn = f > 0; c = np.stack([sgn[a:a - 1 or None, b:b - 1 or None, d:d - 1 or None] for a in (0, 1) for b in (0, 1) for d in (0, 1)]); cell = c.any(0) & ~c.all(0); idx = -np.ones(cell.shape, int); ci = np.argwhere(cell); idx[cell] = np.arange(len(ci)); acc = np.zeros((len(ci), 3)); cnt = np.zeros(len(ci))
        for a0 in itertools.product((0, 1), repeat=3):
            for ax in range(3):
                if a0[ax]: continue
                b0 = list(a0); b0[ax] = 1; A = ci + a0; B_ = ci + b0; fa, fb = f[tuple(A.T)], f[tuple(B_.T)]; x = (fa > 0) != (fb > 0); t = fa[x] / (fa[x] - fb[x]); e = A[x].astype(float); e[:, ax] += t; acc[x] += e; cnt[x] += 1
        p = lo + (acc / cnt[:, None] + .5) * h; tri = []
        for ax in range(3):
            o = [0, 0, 0]; o[ax] = 1; a, b_ = (ax + 1) % 3, (ax + 2) % 3; E = np.argwhere(sgn[:n[0] - o[0], :n[1] - o[1], :n[2] - o[2]] != sgn[o[0]:, o[1]:, o[2]:]); E = E[(E[:, a] > 0) & (E[:, b_] > 0) & (E[:, a] < n[a] - 1) & (E[:, b_] < n[b_] - 1)]; da, db = np.eye(3, dtype=int)[a], np.eye(3, dtype=int)[b_]
            v = [idx[tuple((E - x).T)] for x in (da + db, db, 0 * da, da)]; up = sgn[tuple(E.T)]; v = np.stack(v, 1); v[~up] = v[~up][:, ::-1]; tri += [v[:, [0, 1, 2]], v[:, [0, 2, 3]]]
        tri = np.concatenate(tri); ed = np.concatenate([tri[:, [0, 1]], tri[:, [1, 2]], tri[:, [2, 0]]]); A = csr_matrix((np.ones(len(ed)), (ed[:, 0], ed[:, 1])), (len(p), len(p))); A = ((A + A.T) > 0).astype(float); dg = np.asarray(A.sum(1)).ravel()[:, None]
        for it in range(12): p = p + (.5 if it % 2 == 0 else -.52) * ((A @ p) / dg - p)  # Taubin smoothing keeps the volume
        gr = np.stack(np.gradient(f, h), -1); nn = -np.stack([nd.map_coordinates(gr[..., a], ((p - lo) / h - .5).T, order=1) for a in range(3)], 1); nn /= np.maximum(np.linalg.norm(nn, axis=1, keepdims=True), 1e-9)
        for _ in range(3): nn = nn + (A @ nn) / dg; nn /= np.linalg.norm(nn, axis=1, keepdims=True)
        L = np.where(leg)[0]; d, j = cKDTree(P0[L]).query(p, 6); wt = 1 / (d + .004) ** 2; ww = (BW[L][j] * wt[..., None]).sum(1); ww /= ww.sum(1, keepdims=True); front = np.clip(nn[:, 2], 0, 1)
        kn, an = JN('calf_' + s), JN('foot_' + s); t = ((p - kn) @ (an - kn)) / ((an - kn) @ (an - kn)); P.append(p); N.append(nn); W.append(ww); key.append((t - .36 + .1 * front ** 2) * .4); F.append(tri + base); base += len(p)
    P = np.concatenate(P); return dict(p=P, n=np.concatenate(N), t=np.zeros((len(P), 2)), w=np.concatenate(W), h=np.zeros((len(P), 4)), key=np.concatenate(key), F=np.concatenate(F))


BO, r2 = cut(boots(), 'key')
# scalp, split once more for a smooth hairline
SC = dict(B); SC['sdf'] = B['h'][:, 0] + .004; SC, _ = cut(SC, 'sdf'); out += [pack(SC, 'scalp'), pack(BO, 'boots', 1e-5, r2, .011)]
for a, nm in ((eyes, 'eyes'), (brow, 'brow')):
    q, w = fit(a, v); m = mesh(cv_(q), a['obj'][1], a['obj'][2], w, nm); m['c'] = np.zeros((len(m['p']), 4), '<f4'); out.append(m)
# ---------------- collar band and cape anchors
TF = B['F']; T3 = B['p'][TF]; Bt = (B['w'][:, BI['Head']][TF].max(1) < .3) & ((B['w'][:, BI['upperarm_l']] + B['w'][:, BI['upperarm_r']])[TF].max(1) < .6); TF, T3 = TF[Bt], T3[Bt]


def ray(o, d):
    """Outermost hit on the torso from inside it, with normal and weights."""
    a, e1, e2 = T3[:, 0], T3[:, 1] - T3[:, 0], T3[:, 2] - T3[:, 0]; h = np.cross(d, e2); det = (e1 * h).sum(1); det[np.abs(det) < 1e-12] = 1e-12; s = o - a; u = (s * h).sum(1) / det; q = np.cross(s, e1); v = (q @ d) / det; t = (e2 * q).sum(1) / det; ok = np.where((u >= 0) & (v >= 0) & (u + v <= 1) & (t > 0))[0]
    m = ok[np.argmax(t[ok])]; f = TF[m]; c = np.array([1 - u[m] - v[m], u[m], v[m]]); n = c @ B['n'][f]; return o + d * t[m], n / np.linalg.norm(n), c @ B['w'][f]


COLS, ROWS = 21, 5; ap, aw = [], []; O0 = np.array([0, nk[1] - .06, nk[2] - .005])
for r in range(ROWS):
    for c in range(COLS):
        f = (c / (COLS - 1) - .5) * 2; k = r / (ROWS - 1); ph = np.radians(118 - 26 * k) * f; side = np.sin(ph) ** 2; el = np.radians(46 * (1 - k) + (4 + 24 * side) * k); p, n, w = ray(O0, np.array([np.sin(ph) * np.cos(el), np.sin(el), -np.cos(ph) * np.cos(el)])); ap.append(p + n * .014); aw.append(w)
ap, aw = np.array(ap), np.array(aw); j = np.argsort(-aw, 1)[:, :4]; q = np.take_along_axis(aw, j, 1); q /= q.sum(1, keepdims=True)
F = [[a, a + 1, a + COLS] for r in range(ROWS - 1) for a in range(r * COLS, r * COLS + COLS - 1)]
out.append(dict(name='anchors', p=ap.astype('<f4'), n=np.tile([0, 1, 0], (len(ap), 1)).astype('<f4'), t=np.zeros((len(ap), 2), '<f4'), j=j.astype('u1'), w=q.astype('<f4'), i=np.array(F, '<u4').reshape(-1), c=np.zeros((len(ap), 4), '<f4')))
for m in out: print(m['name'], len(m['p']), len(m['i']) // 3)
s0 = "'WEIGHTS_0': add(m['w'], 'VEC4', 34962)"; gs = src[src.index('def glb('):src.index('texdone = {}')].replace(s0, s0 + ", '_HAIR': add(m['c'], 'VEC4', 34962)"); exec(gs)
glb(O + '/ss.glb', out, J2); z = zf(S1); n = 'young_asian_male'; f = os.path.join(C, n + '.png')
if not os.path.exists(f): open(f, 'wb').write(z.read(next(i for i in z.namelist() if f'/{n}/' in i and i.endswith('.png'))))
tex(f, 's_ss', 1024); print('size', os.path.getsize(O + '/ss.glb'), 'eye', ey.tolist())
