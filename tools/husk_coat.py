"""Repaints the coat of "Animated Dog, Shiba Inu" (quander, CC BY 4.0) as a husky's, and draws a map of how long the fur is.
usage: python -I tools/husk_coat.py <dog.glb>   Output: public/assets/models/husk.webp (color), husk_fur.webp (fur length). Run tools/husk_mesh.mjs for the model itself."""
import sys, site; sys.path.append(site.getusersitepackages())
import io, json, struct, numpy as np, scipy.ndimage as nd
from PIL import Image
b = open(sys.argv[1], 'rb').read(); n = struct.unpack('<I', b[12:16])[0]; g = json.loads(b[20:20 + n]); B = b[28 + n:]; S = 1024


def acc(i):
    a = g['accessors'][i]; v = g['bufferViews'][a['bufferView']]; t = {5121: np.uint8, 5123: np.uint16, 5125: np.uint32, 5126: np.float32}[a['componentType']]; k = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4}[a['type']]; o = v.get('byteOffset', 0) + a.get('byteOffset', 0); s = v.get('byteStride') or np.dtype(t).itemsize * k
    return np.stack([np.frombuffer(B, t, k, o + i * s) for i in range(a['count'])])


v = g['bufferViews'][g['images'][0]['bufferView']]; im = np.asarray(Image.open(io.BytesIO(B[v.get('byteOffset', 0):][:v['byteLength']])).convert('RGB').resize((S, S)), np.float32) / 255
p = g['meshes'][0]['primitives'][0]; P, N, U = (acc(p['attributes'][k]) for k in ('POSITION', 'NORMAL', 'TEXCOORD_0')); I = acc(p['indices']).reshape(-1, 3).astype(int)
# where on the dog each texel sits, in centimeters: x to its left, y up, z ahead
pos = np.zeros((S, S, 3), np.float32); nor = np.zeros((S, S, 3), np.float32); hit = np.zeros((S, S), bool)
for t in I:
    x, y = U[t, 0] * S - .5, U[t, 1] * S - .5; x0, x1, y0, y1 = int(max(0, x.min() - 1)), int(min(S - 1, x.max() + 2)), int(max(0, y.min() - 1)), int(min(S - 1, y.max() + 2)); d = (y[1] - y[2]) * (x[0] - x[2]) + (x[2] - x[1]) * (y[0] - y[2])
    if abs(d) < 1e-9: continue
    gx, gy = np.meshgrid(np.arange(x0, x1 + 1), np.arange(y0, y1 + 1)); a = ((y[1] - y[2]) * (gx - x[2]) + (x[2] - x[1]) * (gy - y[2])) / d; c = ((y[2] - y[0]) * (gx - x[2]) + (x[0] - x[2]) * (gy - y[2])) / d; e = 1 - a - c; m = (a > -.05) & (c > -.05) & (e > -.05); w = np.stack([a, c, e], -1)
    pos[y0:y1 + 1, x0:x1 + 1][m] = (w @ P[t])[m]; nor[y0:y1 + 1, x0:x1 + 1][m] = (w @ N[t])[m]; hit[y0:y1 + 1, x0:x1 + 1][m] = True
j = nd.distance_transform_edt(~hit, return_distances=False, return_indices=True); pos, nor = pos[j[0], j[1]], nor[j[0], j[1]]; nor /= np.maximum(np.linalg.norm(nor, axis=-1, keepdims=True), 1e-6)
X, Y, Z = np.abs(pos[..., 0]), pos[..., 1], pos[..., 2]; ny = nor[..., 1]
st = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1)); gs = lambda d, s: np.exp(-d * d / (2 * s * s))
lum = im @ [.3, .59, .11]; R, Bl = im[..., 0], im[..., 2]; yy, xx = np.mgrid[:S, :S] / S * 800
box = lambda x0, y0, x1, y1: (xx > x0) & (xx < x1) & (yy > y0) & (yy < y1)
eye, teeth, tongue = box(0, 0, 220, 121), box(302, 0, 724, 96), box(549, 700, 600, 790); hard = eye | teeth | tongue; dark = (lum < .2) & ~hard
bare = nd.binary_dilation(dark, iterations=3) | hard
# the old orange already lies where a husky is dark; white legs, then a gray that deepens towards the back
m = st(.07, .22, (R - Bl) / np.maximum(R, .05)); m = nd.gaussian_filter(m, 2) * st(20, 40, Y); rough = nd.gaussian_filter(np.random.default_rng(4).normal(size=(S, S)), 3); rough /= rough.std()
m = np.clip(m + rough * .03, 0, 1) * (1 - .8 * st(.25, .7, -ny))
head = st(33, 39, Z) * st(54, 60, Y)
cap = st(74.4, 76.4, Y + rough * .35 - 3.6 * gs(X - 4.4, 1.7) * st(45, 49, Z) + 5 * gs(X, 1.3)); line = gs(X, .95 + .4 * st(55, 48, Z)) * st(60.5, 54, Z) * st(64, 67, Y); side = st(5.6, 7.4, X + rough * .2) * st(65.5, 70, Y) * .85 * st(54, 49, Z); back = st(45, 39, Z) * st(62, 69, Y)
face = np.clip(np.maximum.reduce([cap, line * .9, side, back]), 0, 1); ear = (Y > 77) & (X > 4.5)
m = np.where(ear, m, m * (1 - head) + face * head)
deep = np.clip(.25 + .75 * st(-.1, .85, ny) + .3 * head + rough * .06, 0, 1) * st(34, 58, Y); deep = np.maximum(deep, (Z < -24) * st(.0, .6, ny) * .9)
C = lambda h: np.array([int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)])
gray = C('#8b8e95') * (1 - deep[..., None]) + C('#34363c') * deep[..., None]; white = C('#f2f0ec'); hair = np.clip(lum / np.maximum(nd.gaussian_filter(lum, 7), .08), .72, 1.3)[..., None]
out = (white * (1 - m[..., None]) + gray * m[..., None]) * (1 + (hair - 1) * .8)
inner = (box(295, 90, 371, 201) | box(0, 330, 86, 446)) & ear & (lum > .2); out = np.where(inner[..., None], out * .75 + C('#d9aa9c') * .25, out)
k = np.clip(nd.gaussian_filter(((lum < .2) & ~hard).astype(np.float32), 1.2), 0, 1)[..., None]; out = out * (1 - k) + im * .8 * k; out = np.where(hard[..., None], im, out)
# pale blue eyes with a dark rim
q = np.hypot(xx - 164, yy - 68); iris = st(21, 19.5, q) * st(.06, .14, lum + .1 * st(6, 9, q)); ring = st(16.5, 19.5, q); blue = (C('#9fdcff') * (1 - ring[..., None]) + C('#2a5f96') * ring[..., None]) * (.75 + .9 * np.clip(lum, 0, .5))[..., None]; pup = st(8.5, 7, q)[..., None]
out = np.where(eye[..., None], out * (1 - iris[..., None]) + (blue * (1 - pup) + .015 * pup) * iris[..., None], out)
j = nd.distance_transform_edt(~hit, return_distances=False, return_indices=True); out = np.clip(out, 0, 1)[j[0], j[1]]
Image.fromarray((out * 255).astype(np.uint8)).save('public/assets/models/husk.webp', quality=90, method=6)
tail = st(-19, -27, Z) * st(40, 48, Y); ruff = st(16, 26, Z) * st(40, 33, Z) * st(40, 50, Y)
L = .5 + .25 * ruff + .5 * tail; L = L * (.3 + .7 * st(14, 40, Y)); L = L * (1 - head) + head * (.12 + .3 * st(6, 9, X) * st(50, 42, Z) + .22 * back); L *= 1 - .7 * np.exp(-((Y - 63.5) * .48 + (Z - 30.5) * .88) ** 2 / 4.5) * (Y > 40)  # pressed flat under the collar
L = np.where(ear, .12, L) * st(3, 9, Y) * ~bare
L = nd.gaussian_filter(np.minimum(L, nd.minimum_filter(L, 5)), 2)[j[0], j[1]] * ~nd.binary_dilation(bare, iterations=1)
Image.fromarray((np.clip(L, 0, 1) * 255).astype(np.uint8)).resize((512, 512)).convert('RGB').save('public/assets/models/husk_fur.webp', quality=92)
Image.fromarray((out * 255).astype(np.uint8)).save(sys.argv[1].replace('.glb', '_coat.png')); print('texels', hit.mean())
