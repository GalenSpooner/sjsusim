"""Sculpts the campus George Washington monument (Lorado Taft, 1909) from photographs: cloak with a shoulder cape, crossed hands on a sheathed sword, boots, on its stepped plinth.
The head is a real one: the Smithsonian's CC0 scan of Giuseppe Ceracchi's Washington bust (npg_70_4, National Portrait Gallery).
usage: python tools/washington.py <folder with d8c63fde_Low.pos and .idx, the scan decoded to raw floats>   Output: <folder>/gw.glb; compress it with tools/opt_washington.mjs"""
import sys, json, struct, numpy as np, scipy.ndimage as nd
from skimage.measure import marching_cubes
SRC = sys.argv[1]; H = 4.27  # height of the figure in metres
# everything below is in units of the figure's height, y up, facing +z; the viewer's left is -x
R = .0052; X, Y, Z = np.meshgrid(np.arange(-.31, .31, R), np.arange(-.02, .90, R), np.arange(-.26, .30, R), indexing='ij'); P = np.stack([X, Y, Z], -1)
smin = lambda a, b, k: (lambda h: b * (1 - h) + a * h - k * h * (1 - h))(np.clip(.5 + .5 * (b - a) / k, 0, 1))
ss = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
def cap(a, b, r1, r2):
    a, b = np.array(a, float), np.array(b, float); d = b - a; t = np.clip(((P - a) @ d) / (d @ d), 0, 1); return np.linalg.norm(P - a - t[..., None] * d, axis=-1) - (r1 + (r2 - r1) * t)
def ell(c, r): q = (P - c) / r; k = np.linalg.norm(q, axis=-1); return (k - 1) * min(r)
def box(c, h, r=.004, yaw=0, tilt=0):
    q = P - c; cy, sy = np.cos(yaw), np.sin(yaw); x, z = q[..., 0] * cy - q[..., 2] * sy, q[..., 0] * sy + q[..., 2] * cy; ct, st = np.cos(tilt), np.sin(tilt); y, z = q[..., 1] * ct - z * st, q[..., 1] * st + z * ct
    d = np.abs(np.stack([x, y, z], -1)) - np.array(h) + r; return np.linalg.norm(np.maximum(d, 0), axis=-1) + np.minimum(d.max(-1), 0) - r
def prof(y, k): return np.interp(y, [a for a, _ in k], [b for _, b in k])
def robe(cx, cz, rx, rz, fold):
    """Cloth as a wide ellipse whose outline is pushed in and out by folds."""
    x, z = X - cx, Z - cz; a = np.arctan2(x / rx, z / rz); k = np.sqrt((x / rx) ** 2 + (z / rz) ** 2); return (k - 1 - fold(a) / np.minimum(rx, rz)) * np.minimum(rx, rz) * .82, a
wr = lambda a, c: np.angle(np.exp(1j * (a - c)))
ridge = lambda a, c, w: np.exp(-(wr(a, c) / w) ** 2)
# ---- long cloak, closed on the viewer's right, parted over the coat on the left
drop = [(.0, 1.), (.1, .97), (.3, .9), (.5, .86), (.62, .86), (.72, .9), (.79, .78), (.83, .42), (.87, .2)]
rx, rz = .172 * prof(Y, drop), .135 * prof(Y, [(0, 1.02), (.3, .93), (.55, .95), (.72, .95), (.8, .72), (.87, .34)]); low = 1 - ss(.28, .72, Y)
def f1(a):
    w = a + .10 * np.sin(Y * 9 + 1) + .05 * np.sin(Y * 23); f = 0
    for c, d, h in [(-2.75, .13, .016), (-2.3, .11, .012), (-1.9, .14, .02), (-1.45, .1, .012), (-1.1, .12, .015), (.42, .1, .02), (.75, .11, .013), (1.05, .13, .02), (1.42, .1, .012), (1.75, .13, .018), (2.15, .1, .013), (2.5, .14, .018), (2.95, .1, .012)]: f = f + h * ridge(w, c, d * (1.15 - .3 * low))
    return f * (.35 + .95 * low) - .006
cloak, A = robe(.012, -.012, rx, rz, f1); cloak = np.maximum(cloak, .030 + .010 * np.sin(A * 5 + .6) - Y)
open_ = ridge(A, -.30, .30) * ss(.03, .1, Y) * (1 - ss(.60, .70, Y)); cloak = cloak + open_ * .052
# swags pulled across the chest toward the hands
for y0, s, q in [(.70, .9, .010), (.665, 1.1, .009), (.63, 1.3, .008)]: cloak = cloak - q * np.exp(-((Y - y0 - .10 * X * s + .35 * X * X) / .012) ** 2) * (Z > 0) * np.exp(-(X / .12) ** 4)
# ---- coat and legs seen in the opening
coat = smin(cap((-.02, .58, .01), (-.035, .27, .035), .085, .098), cap((-.02, .58, .02), (0, .76, 0), .085, .075), .03); coat = np.maximum(coat, .25 - Y)
legs = np.minimum(smin(cap((-.062, .30, .02), (-.066, .15, .038), .050, .036), cap((-.066, .15, .038), (-.072, .03, .028), .038, .026), .015), smin(cap((.062, .30, .01), (.066, .15, .022), .050, .036), cap((.066, .15, .022), (.074, .03, .02), .038, .026), .015))
boots = np.minimum(smin(ell((-.085, .016, .085), (.030, .021, .060)), ell((-.073, .030, .035), (.029, .032, .036)), .015), smin(ell((.092, .016, .075), (.030, .021, .060)), ell((.076, .030, .028), (.029, .032, .036)), .015)); boots = np.maximum(boots, -Y)
for i in range(7): coat = np.minimum(coat, ell((-.030 - .004 * i, .64 - .045 * i, .094 + .005 * i), (.0075, .0075, .006)))
# ---- shoulder cape to the elbows, flaring
cy = [(.555, 1.36), (.60, 1.31), (.66, 1.2), (.72, 1.08), (.765, .94), (.80, .70), (.825, .47), (.85, .33), (.875, .28)]
crx, crz = .178 * prof(Y, cy), .126 * prof(Y, [(.555, 1.34), (.62, 1.26), (.7, 1.14), (.77, .96), (.81, .72), (.85, .46), (.875, .36)]); cl = 1 - ss(.60, .80, Y)
def f2(a):
    w = a + .05 * np.sin(Y * 16); f = 0
    for c, d, h in [(-2.9, .15, .017), (-2.35, .13, .02), (-1.85, .14, .024), (-1.4, .11, .016), (-.98, .13, .02), (.95, .13, .02), (1.35, .11, .016), (1.8, .14, .024), (2.3, .13, .02), (2.8, .14, .017)]: f = f + h * ridge(w, c, d)
    return f * (.15 + 1.0 * cl) - .004
cape, A2 = robe(0, -.010, crx, crz, f2); cape = np.maximum(cape, .572 + .020 * np.cos(A2) + .010 * np.sin(A2 * 6) - Y); inner, _ = robe(0, -.010, crx - .017, crz - .017, lambda a: f2(a) * .85); cape = np.maximum(cape, -np.maximum(inner, Y - .735))
gapc = (1 - ss(.30, .52, np.abs(A2 + .03))) * (1 - ss(.775, .80, Y)); cape = cape + gapc * .055  # open down the front
# ---- turned down collar, cravat
collar = smin(np.maximum(np.abs(np.linalg.norm((P - [0, .842, -.004]) / [1, 1, .95], axis=-1) - .064) - .007, np.abs(Y - .842 - .10 * np.clip(-Z, 0, 1)) - .024), np.minimum(box((-.050, .806, .070), (.036, .026, .008), .006, -.55, .25), box((.050, .806, .070), (.036, .026, .008), .006, .55, .25)), .012)
neck = cap((0, .78, .0), (0, .88, .012), .050, .044); cravat = np.minimum(ell((0, .815, .062), (.021, .028, .018)), ell((0, .772, .082), (.018, .034, .013)))
# ---- arms inside the cape, hands folded over the pommel
hx, hy, hz = .0, .603, .148
arms = np.minimum(smin(cap((-.135, .755, 0), (-.165, .615, .030), .048, .043), cap((-.165, .615, .030), (-.030, .598, .138), .041, .027), .02), smin(cap((.135, .755, 0), (.165, .615, .030), .048, .043), cap((.165, .615, .030), (.030, .612, .140), .041, .027), .02))
cuff = np.minimum(cap((-.066, .601, .112), (-.044, .600, .128), .037, .037), cap((.066, .613, .112), (.044, .613, .130), .037, .037))
hands = smin(ell((-.018, .598, .148), (.030, .019, .022)), ell((.014, .616, .146), (.031, .018, .024)), .008)
for i in range(4): hands = np.minimum(hands, np.minimum(smin(cap((.004 - .012 * i, .625 - .001 * i, .156 - .002 * i), (-.004 - .012 * i, .608, .172 - .002 * i), .0072, .0066), cap((-.004 - .012 * i, .608, .172 - .002 * i), (-.003 - .011 * i, .590, .166), .0066, .006), .004), cap((.008 + .011 * i, .598, .164 - .003 * i), (.010 + .011 * i, .578, .160 - .003 * i), .0068, .006)))
hands = smin(hands, cap((.020, .622, .160), (.034, .600, .168), .0085, .0068), .006)
# ---- sword in its sheath, point on the ground
sx, lean = .006, .036; zs = .160 + lean * (1 - Y / .6); q = np.stack([X - sx, np.zeros_like(X), Z - zs], -1); wd = .021 - .007 * (1 - Y / .55)
sword = np.maximum(np.maximum(np.abs(q[..., 0]) - wd, np.abs(q[..., 2]) - .0085 + .10 * np.abs(q[..., 0]) * 1.2), np.maximum(Y - .565, .004 - Y)); guard = np.minimum(cap((sx - .052, .560, .162), (sx + .052, .566, .162), .0085, .0085), np.minimum(ell((sx - .055, .557, .162), (.012, .012, .012)), ell((sx + .055, .570, .162), (.012, .012, .012)))); grip = cap((sx, .565, .160), (sx, .60, .155), .011, .011)
band = np.minimum(box((sx, .50, zs[0, int(.52 / R), 0]), (.023, .008, .011), .003), box((sx, .05, .193), (.018, .020, .011), .003))
base = np.maximum(np.maximum(np.abs(X) - .165, np.abs(Z - .025) - .200), np.maximum(Y - .006, -.02 - Y)); rocks = np.minimum(ell((.11, .010, -.13), (.06, .034, .05)), ell((-.10, .006, -.12), (.07, .028, .05)))
f = smin(cloak, coat, .006); f = np.minimum(f, smin(legs, boots, .012)); f = smin(f, arms, .016); f = np.minimum(f, cuff); f = smin(f, cape, .007); f = smin(f, smin(neck, cravat, .006), .006); f = np.minimum(f, collar); f = np.minimum(f, np.minimum(hands, np.minimum(np.minimum(sword, guard), np.minimum(grip, band)))); f = np.minimum(f, np.minimum(base, rocks))
grain = nd.gaussian_filter(np.random.default_rng(5).normal(size=f.shape).astype(np.float32), 2.2); f = f + grain / grain.std() * .0005  # worked clay
V, F, _, _ = marching_cubes(nd.gaussian_filter(f.astype(np.float32), .55), 0, spacing=(R, R, R)); V += [X.min(), Y.min(), Z.min()]
# ---- head from the scan
h = np.fromfile(SRC + '/d8c63fde_Low.pos', np.float32).reshape(-1, 3).astype(float); hf = np.fromfile(SRC + '/d8c63fde_Low.idx', np.uint32).reshape(-1, 3).astype(int); _, i1, inv = np.unique(np.round(h, 3), axis=0, return_index=True, return_inverse=True); h = h[i1]; hf = inv.reshape(-1)[hf]
top = h[:, 1].max(); full = np.ptp(h[:, 1]); cut = top - full * .50; hf = hf[(h[hf, 1] > cut).all(1)]; u, inv = np.unique(hf, return_inverse=True); h = h[u]; hf = inv.reshape(-1, 3)
face = h[h[:, 1] > top - full * .38]; h = (h - [(face[:, 0].min() + face[:, 0].max()) / 2, top, (face[:, 2].min() + face[:, 2].max()) / 2]) * [-1, 1, -1]; s = .150 / (full * .385); a = .16; h = h * s; h = np.stack([h[:, 0] * np.cos(a) + h[:, 2] * np.sin(a), h[:, 1], -h[:, 0] * np.sin(a) + h[:, 2] * np.cos(a)], 1); t = .10; h = np.stack([h[:, 0], h[:, 1] * np.cos(t) + h[:, 2] * np.sin(t), -h[:, 1] * np.sin(t) + h[:, 2] * np.cos(t)], 1) + [0, 1.0, .012]
e = np.linalg.norm(np.stack([h[:, 0], h[:, 2] - .0], 1), axis=1); keep = ~((h[:, 1] < .846) & (e > .058)); hf = hf[keep[hf].all(1)]
V2 = np.vstack([V, h]); F2 = np.vstack([F, hf + len(V)])
def normals(V, F): n = np.zeros_like(V); c = np.cross(V[F[:, 1]] - V[F[:, 0]], V[F[:, 2]] - V[F[:, 0]]); [np.add.at(n, F[:, k], c) for k in range(3)]; return n / np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-9)
N = normals(V2, F2)
vol = nd.gaussian_filter((f < 0).astype(np.float32), 6); g = ((V2 + N * .016) - [X.min(), Y.min(), Z.min()]) / R; occ = np.clip(nd.map_coordinates(vol, g.T, order=1, mode='nearest') * 1.9, 0, 1)
# ---- patina: dark bronze in the folds, worn gold brown where hands and rain polish it, verdigris running down from the edges
no = lambda s, q: (lambda v: v / v.std())(nd.map_coordinates(nd.gaussian_filter(np.random.default_rng(q).normal(size=(64, 160, 64)), s), ((V2 - [-.31, -.02, -.26]) * [100, 160, 110]).T, order=1, mode='wrap'))
run = no((1, 9, 1), 3); pat = no((4, 5, 4), 8); dark, brown, gold, green = (np.array(c) / 255 for c in ((34, 31, 27), (84, 70, 47), (142, 122, 76), (104, 130, 108)))
up = np.clip(N[:, 1], 0, 1); C = dark + (brown - dark) * np.clip(1 - occ * 1.1 + .12 * pat, 0, 1)[:, None]; C += (gold - C) * (np.clip(.55 - occ, 0, 1) * np.clip(.5 + .35 * pat, 0, 1))[:, None]; C += (green - C) * np.clip(.16 + .30 * up + .26 * run + .10 * pat - occ * .35, 0, .72)[:, None]
V2 = V2 * H
def glb(path, V, N, C, F):
    b = [V.astype('<f4').tobytes(), N.astype('<f4').tobytes(), (np.clip(np.c_[C ** 2.2, np.ones(len(C))], 0, 1) * 65535).astype('<u2').tobytes(), F.astype('<u4').tobytes()]; o = np.cumsum([0] + [len(x) for x in b]); bv = [{'buffer': 0, 'byteOffset': int(o[i]), 'byteLength': len(b[i])} for i in range(4)]
    g = {'asset': {'version': '2.0'}, 'scene': 0, 'scenes': [{'nodes': [0]}], 'nodes': [{'mesh': 0, 'name': 'washington'}], 'meshes': [{'primitives': [{'attributes': {'POSITION': 0, 'NORMAL': 1, 'COLOR_0': 2}, 'indices': 3, 'material': 0}]}], 'materials': [{'name': 'bronze', 'pbrMetallicRoughness': {'metallicFactor': .55, 'roughnessFactor': .55}}], 'buffers': [{'byteLength': int(o[-1])}], 'bufferViews': bv,
         'accessors': [{'bufferView': 0, 'componentType': 5126, 'count': len(V), 'type': 'VEC3', 'min': V.min(0).tolist(), 'max': V.max(0).tolist()}, {'bufferView': 1, 'componentType': 5126, 'count': len(V), 'type': 'VEC3'}, {'bufferView': 2, 'componentType': 5123, 'normalized': True, 'count': len(V), 'type': 'VEC4'}, {'bufferView': 3, 'componentType': 5125, 'count': int(F.size), 'type': 'SCALAR'}]}
    j = json.dumps(g).encode(); j += b' ' * (-len(j) % 4); B = b''.join(b); open(path, 'wb').write(struct.pack('<III', 0x46546C67, 2, 28 + len(j) + len(B)) + struct.pack('<II', len(j), 0x4E4F534A) + j + struct.pack('<II', len(B), 0x004E4942) + B)
glb(SRC + '/gw.glb', V2, N, C, F2); np.savez(SRC + '/gw.npz', V=V2, F=F2, C=C); print('vertices', len(V2), 'triangles', len(F2), 'height', V2[:, 1].max())
