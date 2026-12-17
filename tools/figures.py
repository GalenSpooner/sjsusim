"""Bronze figures for the campus statues, cast from the game's own MakeHuman (CC0) bodies: arms lowered, clothes kept, hair turned into solid sculpted locks.
usage: python tools/figures.py <cache dir of chargen.py> <output folder>   Then compress with tools/opt_washington.mjs"""
import sys, json, struct, numpy as np, scipy.ndimage as nd
from skimage.measure import marching_cubes
CH, OUT = sys.argv[1:3]; sys.argv = sys.argv[:1]
def load(f):
    b = open(f, 'rb').read(); n = struct.unpack('<I', b[12:16])[0]; g = json.loads(b[20:20 + n]); B = b[28 + n:]; T = {5126: '<f4', 5125: '<u4', 5123: '<u2', 5121: 'u1'}; K = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4, 'MAT4': 16}
    def a(i): q = g['accessors'][i]; v = g['bufferViews'][q['bufferView']]; k = K[q['type']]; return np.frombuffer(B, T[q['componentType']], q['count'] * k, v.get('byteOffset', 0) + q.get('byteOffset', 0)).reshape(-1, k)
    J = g['skins'][0]['joints']; nm = [g['nodes'][j]['name'] for j in J]; par = {c: i for i, q in enumerate(g['nodes']) for c in q.get('children', [])}
    pos = []
    for j in J:
        p = np.zeros(3); k = j
        while k is not None: p += g['nodes'][k].get('translation', [0, 0, 0]); k = par.get(k)
        pos.append(p)
    M = {}
    for m in g['meshes']: p = m['primitives'][0]; t = p['attributes']; M[m['name']] = dict(p=a(t['POSITION']).astype(float), j=a(t['JOINTS_0']).astype(int), w=a(t['WEIGHTS_0']).astype(float), i=a(p['indices']).reshape(-1, 3).astype(int))
    return nm, np.array(pos), {nm[J.index(c)]: nm[J.index(p)] for c, p in par.items() if c in J and p in J}, M
def rot(ax, a): x, y, z = ax; c, s = np.cos(a), np.sin(a); C = 1 - c; return np.array([[c + x * x * C, x * y * C - z * s, x * z * C + y * s], [y * x * C + z * s, c + y * y * C, y * z * C - x * s], [z * x * C - y * s, z * y * C + x * s, c + z * z * C]])
def pose(nm, pos, par, M, R):
    G = {}
    def glob(n):
        if n in G: return G[n]
        i = nm.index(n); A = np.eye(4); A[:3, :3] = R.get(n, np.eye(3)); A[:3, 3] = pos[i] - A[:3, :3] @ pos[i]; G[n] = glob(par[n]) @ A if n in par else A; return G[n]
    X = np.stack([glob(n) for n in nm])
    for m in M.values(): h = np.c_[m['p'], np.ones(len(m['p']))]; m['p'] = np.einsum('ij,ijkl,il->ik', m['w'], X[m['j']], h)[:, :3]
def weld(V, F): _, i, v = np.unique(np.round(V, 5), axis=0, return_index=True, return_inverse=True); F = v.reshape(-1)[F]; return V[i], F[(F[:, 0] != F[:, 1]) & (F[:, 1] != F[:, 2]) & (F[:, 0] != F[:, 2])]
def locks(V, F):
    """Hair cards become one solid, lightly grooved mass."""
    r = .0045; rng = np.random.default_rng(1); A = V[F]; ar = np.linalg.norm(np.cross(A[:, 1] - A[:, 0], A[:, 2] - A[:, 0]), axis=1); k = rng.choice(len(F), 260000, p=ar / ar.sum()); u = rng.random((len(k), 2)); u = np.where(u.sum(1, keepdims=True) > 1, 1 - u, u); P = A[k, 0] + (A[k, 1] - A[k, 0]) * u[:, :1] + (A[k, 2] - A[k, 0]) * u[:, 1:]
    lo = P.min(0) - .03; n = np.ceil((P.max(0) + .03 - lo) / r).astype(int); g = np.zeros(n, np.float32); np.add.at(g, tuple(((P - lo) / r).astype(int).T), 1); g = nd.gaussian_filter(np.minimum(g, 2), 1.25); v, f, _, _ = marching_cubes(g, .22, spacing=(r, r, r)); return v + lo, f
def normals(V, F): n = np.zeros_like(V); c = np.cross(V[F[:, 1]] - V[F[:, 0]], V[F[:, 2]] - V[F[:, 0]]); [np.add.at(n, F[:, k], c) for k in range(3)]; return n / np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-9)
src = open(__file__.replace('figures.py', 'washington.py'), encoding='utf8').read(); exec(src[src.index('def glb('):src.index('glb(SRC')])
def cast(name, body, hair, R, crop=None, tall=1.83):
    nm, pos, par, M = load(f'{CH}/out_{body}.glb'); H = load(f'{CH}/out_{hair}.glb')[3]['hair']; M['hair'] = H; pose(nm, pos, par, M, R); Vs, Fs, o = [], [], 0
    for k, m in M.items():
        if k in ('lash', 'brow'): continue
        v, f = locks(m['p'], m['i']) if k == 'hair' else weld(m['p'], m['i']); Vs.append(v); Fs.append(f + o); o += len(v)
    V, F = np.vstack(Vs), np.vstack(Fs); s = tall / np.ptp(V[:, 1]); V = (V - [0, V[:, 1].min(), 0]) * s
    if crop:  # a bust: cut through the chest in a curve, the way busts are
        y, w = crop; cut = y + .9 * np.clip(np.abs(V[:, 0]) - .05, 0, 1) ** 1.6 * w; keep = (V[:, 1] > cut) & (np.abs(V[:, 0]) < .235); F = F[keep[F].any(1)]; V[:, 0] = np.clip(V[:, 0], -.235, .235); V[:, 1] = np.maximum(V[:, 1], cut); u, v = np.unique(F, return_inverse=True); V, F = V[u], v.reshape(-1, 3); V[:, 1] -= y
    N = normals(V, F); r = .02; lo = V.min(0) - .2; n = np.ceil((V.max(0) + .2 - lo) / r).astype(int); g = np.zeros(n, np.float32); g[tuple(((V - lo) / r).astype(int).T)] = 1; g = nd.gaussian_filter(nd.binary_fill_holes(nd.binary_closing(g > 0, iterations=2)).astype(np.float32), 2.2); occ = np.clip(nd.map_coordinates(g, (((V + N * .045) - lo) / r).T, order=1) * 2.2, 0, 1)
    q = lambda s, sd: (lambda v: v / v.std())(nd.map_coordinates(nd.gaussian_filter(np.random.default_rng(sd).normal(size=(48, 96, 48)), s), (V * 48 + 20).T, order=1, mode='wrap')); dark, brown, gold, green = (np.array(c) / 255 for c in ((36, 31, 25), (92, 72, 44), (150, 122, 72), (96, 120, 100)))
    C = dark + (brown - dark) * np.clip(1.05 - occ + .10 * q(3, 1), 0, 1)[:, None]; C += (gold - C) * (np.clip(.5 - occ, 0, 1) * .7)[:, None]; C += (green - C) * np.clip(.05 + .2 * np.clip(N[:, 1], 0, 1) + .14 * q((1, 7, 1), 2) - occ * .2, 0, .5)[:, None]
    glb(f'{OUT}/{name}.glb', V, N, C, F); np.savez(f'{OUT}/{name}.npz', V=V, F=F, C=C); print(name, len(F))
Z, X, Y = (0, 0, 1), (1, 0, 0), (0, 1, 0); dn = lambda a, f=.12, e=.35: {'upperarm_l': rot(Z, -a) @ rot(X, -f), 'upperarm_r': rot(Z, a) @ rot(X, f * .4), 'lowerarm_l': rot(X, -e), 'lowerarm_r': rot(X, -e * .7)}
cast('fig_man', 'm0_7', 'm0_h_short02', dn(.62, .05, .16)); cast('fig_bust', 'm1_7', 'm1_h_short02', dn(.62), (1.30, 1.1)); cast('fig_girl', 'f0_3', 'f0_h_ponytail01', dn(.60, .08, .3), None, 1.5)
