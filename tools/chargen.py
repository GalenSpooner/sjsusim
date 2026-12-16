"""Builds rigged, clothed students from MakeHuman CC0 data and retargets Quaternius CC0 animations onto them.
env CH = cache dir holding ual1.glb / ual2.glb. Output: public/assets/chars/*.glb (untextured), textures, anims.bin, chars.json"""
import os, sys, json, struct, io, re, requests, numpy as np, cv2
sys.path.insert(0, os.path.dirname(__file__))
from rzip import rzip
C = os.environ['CH']; O = 'public/assets/chars'; os.makedirs(O, exist_ok=True)
RAW = 'https://raw.githubusercontent.com/makehumancommunity/makehuman/master/makehuman/data/'


def raw(p):
    f = os.path.join(C, p.replace('/', '_'))
    if not os.path.exists(f):
        r = requests.get(RAW + p, timeout=120); r.raise_for_status(); open(f, 'wb').write(r.content)
    return open(f, encoding='utf8').read()


def parse_obj(t, body=False):
    V, VT, F, g = [], [], [], ''
    for l in t.splitlines():
        s = l.split()
        if not s: continue
        if s[0] == 'v': V.append([float(x) for x in s[1:4]])
        elif s[0] == 'vt': VT.append([float(x) for x in s[1:3]])
        elif s[0] == 'g': g = s[1] if len(s) > 1 else ''
        elif s[0] == 'f' and (not body or g == 'body'):
            q = [[int(x) - 1 if x else 0 for x in (p.split('/') + [''])[:2]] for p in s[1:]]
            for k in range(1, len(q) - 1): F.append([q[0], q[k], q[k + 1]])
    return np.array(V), np.array(VT if VT else [[0, 0]]), np.array(F)


BV, BT, BF = parse_obj(raw('3dobjs/base.obj'), True)


def target(n):
    idx, d = [], []
    for l in raw('targets/' + n + '.target').splitlines():
        s = l.split()
        if len(s) == 4 and s[0][0] != '#': idx.append(int(s[0])); d.append([float(x) for x in s[1:]])
    print("target", n, len(idx)); return np.array(idx, int), np.array(d).reshape(-1, 3)


def shape(mix):
    v = BV.copy()
    for n, w in mix.items(): i, d = target(n); v[i] += d * w
    return v


sk = json.loads(raw('rigs/default.mhskel')); wt = json.loads(raw('rigs/default_weights.mhw'))['weights']
BONES = [('root', None), ('pelvis', 'root'), ('spine_01', 'pelvis'), ('spine_02', 'spine_01'), ('spine_03', 'spine_02'), ('neck_01', 'spine_03'), ('Head', 'neck_01')]
for s in 'lr':
    BONES += [(a + '_' + s, b if b == 'spine_03' or b == 'pelvis' else b + '_' + s) for a, b in (('clavicle', 'spine_03'), ('upperarm', 'clavicle'), ('lowerarm', 'upperarm'), ('hand', 'lowerarm'), ('thumb_01', 'hand'), ('thumb_02', 'thumb_01'), ('thumb_03', 'thumb_02'), ('index_01', 'hand'), ('index_02', 'index_01'), ('index_03', 'index_02'), ('middle_01', 'hand'), ('middle_02', 'middle_01'), ('middle_03', 'middle_02'), ('thigh', 'pelvis'), ('calf', 'thigh'), ('foot', 'calf'), ('ball', 'foot'))]
BN = [b[0] for b in BONES]; BI = {n: i for i, n in enumerate(BN)}; PAR = [BI[p] if p else -1 for _, p in BONES]
HEADOF = {'pelvis': 'root', 'spine_01': 'spine04', 'spine_02': 'spine03', 'spine_03': 'spine02', 'neck_01': 'neck01', 'Head': 'head'}
for s, S in (('l', 'L'), ('r', 'R')):
    HEADOF.update({f'clavicle_{s}': f'clavicle.{S}', f'upperarm_{s}': f'upperarm01.{S}', f'lowerarm_{s}': f'lowerarm01.{S}', f'hand_{s}': f'wrist.{S}', f'thigh_{s}': f'upperleg01.{S}', f'calf_{s}': f'lowerleg01.{S}', f'foot_{s}': f'foot.{S}', f'ball_{s}': f'toe1-1.{S}'})
    for k in (1, 2, 3): HEADOF.update({f'thumb_0{k}_{s}': f'finger1-{k}.{S}', f'index_0{k}_{s}': f'finger2-{k}.{S}', f'middle_0{k}_{s}': f'finger3-{k}.{S}'})


def mapbone(n):
    m = re.match(r'(.+?)(?:\.([LR]))?$', n); a, s = m[1], '_' + m[2].lower() if m[2] else ''
    if a == 'root' or a == 'pelvis' or a == 'spine05': return 'pelvis'
    if a == 'spine04': return 'spine_01'
    if a == 'spine03': return 'spine_02'
    if a in ('spine02', 'spine01', 'breast'): return 'spine_03'
    if a.startswith('neck'): return 'neck_01'
    if a.startswith('clavicle') or a.startswith('shoulder'): return 'clavicle' + s
    if a.startswith('upperarm'): return 'upperarm' + s
    if a.startswith('lowerarm'): return 'lowerarm' + s
    if a.startswith('wrist') or a.startswith('metacarpal'): return 'hand' + s
    q = re.match(r'finger(\d)-(\d)', a)
    if q: return {1: 'thumb', 2: 'index'}.get(int(q[1]), 'middle') + '_0' + q[2] + s
    if a.startswith('upperleg'): return 'thigh' + s
    if a.startswith('lowerleg'): return 'calf' + s
    if a.startswith('foot'): return 'foot' + s
    if a.startswith('toe'): return 'ball' + s
    return 'Head'


BW = np.zeros((len(BV), len(BN)))
for b, l in wt.items():
    k = BI[mapbone(b)]
    for i, w in l: BW[i, k] += w
BW[BW.sum(1) == 0, BI['Head']] = 1; BW /= BW.sum(1, keepdims=True)


def joints(v):
    J = np.zeros((len(BN), 3))
    for n, h in HEADOF.items(): J[BI[n]] = v[sk['joints'][sk['bones'][h]['head']]].mean(0)
    return J


# ---------------- packs
P = 'https://files.makehumancommunity.org/asset_packs/'; Z = {}


def zf(pack):
    if pack not in Z: Z[pack] = rzip(f'{P}{pack}/{pack}_cc0.zip')
    return Z[pack]


def asset(pack, n):
    """Cache one clothing item: mhclo, obj, diffuse image."""
    d = os.path.join(C, n)
    if not os.path.exists(d):
        z = zf(pack); os.makedirs(d)
        for i in z.namelist():
            if f'/{n}/' in i and not i.endswith('/') and 'thumb' not in i and re.search(r'\.(mhclo|obj|mhmat|png|jpe?g)$', i, re.I):
                open(os.path.join(d, os.path.basename(i)), 'wb').write(z.read(i))
    fs = os.listdir(d); mh = next(f for f in fs if f.endswith('.mhclo')); L = open(os.path.join(d, mh), encoding='utf8', errors='ignore').read().splitlines()
    sc, ve, dele, mode, obj, mat = {}, [], set(), '', None, None
    for l in L:
        s = l.split()
        if not s or s[0][0] == '#': continue
        if s[0] in ('x_scale', 'y_scale', 'z_scale'): sc[s[0][0]] = (int(s[1]), int(s[2]), float(s[3])); continue
        if s[0] == 'obj_file': obj = s[1]; continue
        if s[0] == 'material': mat = s[-1]; continue
        if s[0] == 'verts': mode = 'v'; continue
        if s[0] == 'delete_verts': mode = 'd'; s = s[1:]
        elif re.match(r'[a-zA-Z]', s[0]): mode = '' if s[0] == 'weights' else mode; continue
        if mode == 'v':
            f = [float(x) for x in s]; ve.append(f if len(f) >= 6 else [f[0], f[0], f[0], 1, 0, 0, 0, 0, 0]); ve[-1] = (ve[-1] + [0] * 9)[:9]
        elif mode == 'd':
            i = 0
            while i < len(s):
                if i + 2 < len(s) and s[i + 1] == '-': dele.update(range(int(s[i]), int(s[i + 2]) + 1)); i += 3
                else:
                    if s[i].isdigit(): dele.add(int(s[i]))
                    i += 1
    tex = None
    m = next((f for f in fs if f.endswith('.mhmat') and mat and os.path.basename(mat) == f), next((f for f in fs if f.endswith('.mhmat')), None))
    if m:
        q = re.search(r'diffuseTexture\s+(.+)', open(os.path.join(d, m), errors='ignore').read())
        if q and os.path.basename(q[1].strip()) in fs: tex = os.path.join(d, os.path.basename(q[1].strip()))
    if not tex: tex = next((os.path.join(d, f) for f in fs if re.search(r'\.(png|jpe?g)$', f, re.I) and 'normal' not in f.lower()), None)
    o = next((f for f in fs if obj and f == os.path.basename(obj)), None) or next(f for f in fs if f.endswith('.obj'))
    return dict(n=n, sc=sc, ve=np.array(ve), dele=dele, obj=parse_obj(open(os.path.join(d, o), errors='ignore').read()), tex=tex)


def fit(a, v):
    e = a['ve']; i = e[:, :3].astype(int); w = e[:, 3:6]; s = np.ones(3)
    for k, ax in enumerate('xyz'):
        if ax in a['sc']: p, q, d = a['sc'][ax]; s[k] = abs(v[p, k] - v[q, k]) / d
    pos = (v[i] * w[:, :, None]).sum(1) + e[:, 6:9] * s; return pos, (BW[i] * w[:, :, None]).sum(1)


def mesh(V, VT, F, Wt, name, push=0.):
    """Split by uv, compute normals, keep the 4 strongest bone weights."""
    fn = np.cross(V[F[:, 1, 0]] - V[F[:, 0, 0]], V[F[:, 2, 0]] - V[F[:, 0, 0]]); N = np.zeros_like(V)
    for k in range(3): np.add.at(N, F[:, k, 0], fn)
    N /= np.maximum(np.linalg.norm(N, axis=1, keepdims=True), 1e-9)
    u, inv = np.unique(F.reshape(-1, 2), axis=0, return_inverse=True); p = V[u[:, 0]] + N[u[:, 0]] * push; w = np.clip(Wt[u[:, 0]], 0, None)
    j = np.argsort(-w, 1)[:, :4]; q = np.take_along_axis(w, j, 1); q[q < .01] = 0; q /= q.sum(1, keepdims=True); t = VT[np.minimum(u[:, 1], len(VT) - 1)] * [1, -1] + [0, 1]
    return dict(name=name, p=p.astype('<f4'), n=N[u[:, 0]].astype('<f4'), t=t.astype('<f4'), j=j.astype('u1'), w=q.astype('<f4'), i=inv.reshape(-1).astype('<u4'))


def glb(path, meshes, J):
    bin_, views, acc, ms, nodes = b'', [], [], [], []

    def add(a, typ, tgt=None, mm=False):
        nonlocal bin_
        bin_ += b'\0' * (-len(bin_) % 4); views.append({'buffer': 0, 'byteOffset': len(bin_), 'byteLength': a.nbytes, **({'target': tgt} if tgt else {})}); bin_ += a.tobytes()
        d = {'bufferView': len(views) - 1, 'componentType': {'f': 5126, 'u1': 5121, 'u4': 5125}['f' if a.dtype.kind == 'f' else 'u%d' % a.dtype.itemsize], 'count': a.size if typ == 'SCALAR' else len(a), 'type': typ}
        if mm: d['min'], d['max'] = a.min(0).tolist(), a.max(0).tolist()
        acc.append(d); return len(acc) - 1
    nb = len(BN)
    for i, n in enumerate(BN):
        d = {'name': n, 'translation': (J[i] - (J[PAR[i]] if PAR[i] >= 0 else 0)).tolist()}; ch = [k for k in range(nb) if PAR[k] == i]
        if ch: d['children'] = ch
        nodes.append(d)
    ib = np.tile(np.eye(4, dtype='<f4'), (nb, 1, 1)); ib[:, 3, :3] = -J
    for m in meshes:
        ms.append({'name': m['name'], 'primitives': [{'attributes': {'POSITION': add(m['p'], 'VEC3', 34962, True), 'NORMAL': add(m['n'], 'VEC3', 34962), 'TEXCOORD_0': add(m['t'], 'VEC2', 34962), 'JOINTS_0': add(m['j'], 'VEC4', 34962), 'WEIGHTS_0': add(m['w'], 'VEC4', 34962)}, 'indices': add(m['i'], 'SCALAR', 34963), 'material': len(ms)}]}); nodes.append({'name': m['name'], 'mesh': len(ms) - 1, 'skin': 0})
    g = {'asset': {'version': '2.0'}, 'scene': 0, 'scenes': [{'nodes': [0] + list(range(nb, len(nodes)))}], 'nodes': nodes, 'meshes': ms, 'materials': [{'name': m['name']} for m in meshes], 'skins': [{'joints': list(range(nb)), 'skeleton': 0, 'inverseBindMatrices': add(ib.reshape(nb, 16), 'MAT4')}], 'accessors': acc, 'bufferViews': views, 'buffers': [{'byteLength': len(bin_)}]}
    j = json.dumps(g, separators=(',', ':')).encode(); j += b' ' * (-len(j) % 4); bin_ += b'\0' * (-len(bin_) % 4)
    open(path, 'wb').write(struct.pack('<III', 0x46546C67, 2, 28 + len(j) + len(bin_)) + struct.pack('<II', len(j), 0x4E4F534A) + j + struct.pack('<II', len(bin_), 0x004E4942) + bin_)


texdone = {}


def tex(path, name, size=512):
    if path and name not in texdone:
        im = cv2.imdecode(np.fromfile(path, np.uint8), cv2.IMREAD_UNCHANGED)
        if im is None: texdone[name] = None; return None
        if im.dtype != np.uint8: im = (im / 257).astype(np.uint8)
        im = cv2.resize(im, (size, size), interpolation=cv2.INTER_AREA); a = im.ndim == 3 and im.shape[2] == 4 and im[:, :, 3].min() < 250
        if im.ndim == 3 and im.shape[2] == 4 and not a: im = im[:, :, :3]
        cv2.imwrite(f'{O}/{name}.webp', im, [cv2.IMWRITE_WEBP_QUALITY, 82]); texdone[name] = {'f': name, 'a': int(a)}
    return texdone.get(name)


S1, SH, PA, HA = 'makehuman_system_assets', 'shirts01', 'pants01', 'hair01'
md = 'macrodetails/'
SHAPES = {
    'm0': {md + 'caucasian-male-young': .6, md + 'asian-male-young': .4, md + 'universal-male-young-averagemuscle-averageweight': 1},
    'm1': {md + 'african-male-young': .6, md + 'caucasian-male-young': .4, md + 'universal-male-young-averagemuscle-averageweight': .45, md + 'universal-male-young-averagemuscle-maxweight': .55},
    'f0': {md + 'caucasian-female-young': .5, md + 'asian-female-young': .5, md + 'universal-female-young-averagemuscle-averageweight': 1},
    'f1': {md + 'african-female-young': .6, md + 'caucasian-female-young': .4, md + 'universal-female-young-averagemuscle-averageweight': .5, md + 'universal-female-young-averagemuscle-maxweight': .5},
}
OUT = {'m': [('Plaid & Denim', [(S1, 'male_casualsuit01')], 'shoes04'), ('Street Casual', [(S1, 'male_casualsuit02')], 'shoes01'), ('Layered', [(S1, 'male_casualsuit03')], 'shoes02'), ('Lab Partner', [(S1, 'male_casualsuit04')], 'shoes05'), ('Weekender', [(S1, 'male_casualsuit05')], 'shoes06'), ('Campus Tee', [(S1, 'male_casualsuit06')], 'shoes03'), ('Facilities', [(S1, 'male_worksuit01')], 'shoes06'), ('Interview Suit', [(S1, 'male_elegantsuit01')], 'shoes03'), ('Fisherman Sweater', [(SH, 'toigo_fisherman_sweater'), (PA, 'toigo_wool_pants')], 'shoes02')],
       'f': [('Easy Layers', [(S1, 'female_casualsuit01')], 'shoes01'), ('Jeans & Tee', [(S1, 'female_casualsuit02')], 'shoes04'), ('Gameday Sport', [(S1, 'female_sportsuit01')], 'shoes05'), ('Interview Dress', [(S1, 'female_elegantsuit01')], 'shoes02'), ('Rowing Sweater', [(SH, 'toigo_fisherman_sweater'), (PA, 'toigo_wool_pants')], 'shoes06'), ('Tucked Tee', [(SH, 'toigo_basic_tucked_t-shirt'), (PA, 'toigo_wool_pants')], 'shoes01')]}
HAIR = {'m': ['short01', 'short02', 'short03', 'short04', 'afro01'], 'f': ['bob01', 'bob02', 'long01', 'ponytail01', 'braid01', 'afro01']}
SKIN = {'m': ['young_caucasian_male', 'young_african_male', 'young_asian_male', 'young_caucasian_male2', 'middleage_caucasian_male', 'middleage_african_male'], 'f': ['young_caucasian_female', 'young_african_female', 'young_asian_female', 'young_caucasian_female2', 'middleage_asian_female', 'middleage_african_female']}
man = {'shapes': {}, 'skins': {}, 'hair': {}}; REF = None
for sn, mix in SHAPES.items():
    v = shape(mix); g = sn[0]; J = joints(v); base = BW; foot = v[np.unique(BF[:, :, 0])][:, 1].min(); k = .95 / (J[BI['pelvis'], 1] - foot)
    cv_ = lambda p: (p - [0, foot, 0]) * k
    J2 = cv_(J); J2[0] = 0
    if sn == 'm0': REF = J2
    eyes = asset(S1, 'low-poly'); brow = asset(S1, 'eyebrow001' if g == 'm' else 'eyebrow010'); lst = []
    for oi, (nm, parts, shoe) in enumerate(OUT[g]):
        ps = [asset(*p) for p in parts] + [asset(S1, shoe)]; dele = set().union(*[p['dele'] for p in ps])
        keep = np.array([f for f in BF if not any(int(x) in dele for x in f[:, 0])]); M = [mesh(cv_(v), BT, keep, BW, 'body')]; pt = []
        for p, role in [(eyes, 'eyes'), (brow, 'brow')] + [(q, 'shoes' if i == len(ps) - 1 else 'cloth%d' % i) for i, q in enumerate(ps)]:
            q, w = fit(p, v); M.append(mesh(cv_(q), p['obj'][1], p['obj'][2], w, role, .002 if role == 'cloth0' and len(ps) > 2 else 0))
            pt.append({'r': role, **(tex(p['tex'], 'c_' + p['n']) or {})})
        glb(f'{C}/out_{sn}_{oi}.glb', M, J2); lst.append({'name': nm, 'glb': f'{sn}_{oi}', 'parts': pt}); print(sn, nm, [(m['name'], len(m['i']) // 3) for m in M])
    man['shapes'][sn] = lst; hs = []
    for h in HAIR[g]:
        a = asset(S1, h); q, w = fit(a, v); w = np.zeros_like(w); w[:, BI['Head']] = 1
        glb(f'{C}/out_{sn}_h_{h}.glb', [mesh(cv_(q), a['obj'][1], a['obj'][2], w, 'hair')], J2); hs.append({'glb': f'{sn}_h_{h}', 'name': h, **(tex(a['tex'], 'c_' + h) or {})})
    man['hair'][sn] = hs
z = zf(S1)
for g, l in SKIN.items():
    man['skins'][g] = []
    for n in l:
        f = os.path.join(C, n + '.png')
        if not os.path.exists(f): open(f, 'wb').write(z.read(next(i for i in z.namelist() if f'/{n}/' in i and i.endswith('.png'))))
        man['skins'][g].append(tex(f, 's_' + n, 1024)['f'])


# ---------------- animation retarget
def qm(a, b):
    x1, y1, z1, w1 = np.moveaxis(a, -1, 0); x2, y2, z2, w2 = np.moveaxis(b, -1, 0)
    return np.stack([w1 * x2 + x1 * w2 + y1 * z2 - z1 * y2, w1 * y2 - x1 * z2 + y1 * w2 + z1 * x2, w1 * z2 + x1 * y2 - y1 * x2 + z1 * w2, w1 * w2 - x1 * x2 - y1 * y2 - z1 * z2], -1)


inv_ = lambda q: q * [-1, -1, -1, 1]
rot = lambda q, v: qm(qm(q, np.concatenate([v, np.zeros(v.shape[:-1] + (1,))], -1)), inv_(q))[..., :3]


def between(a, b):
    a, b = a / np.linalg.norm(a), b / np.linalg.norm(b); q = np.append(np.cross(a, b), 1 + a @ b); return q / np.linalg.norm(q)


MAIN = {'pelvis': 'spine_01', 'spine_01': 'spine_02', 'spine_02': 'spine_03', 'spine_03': 'neck_01', 'neck_01': 'Head'}
for s in 'lr': MAIN.update({a + '_' + s: b + '_' + s for a, b in (('clavicle', 'upperarm'), ('upperarm', 'lowerarm'), ('lowerarm', 'hand'), ('hand', 'middle_01'), ('thigh', 'calf'), ('calf', 'foot'), ('thumb_01', 'thumb_02'), ('thumb_02', 'thumb_03'), ('index_01', 'index_02'), ('index_02', 'index_03'), ('middle_01', 'middle_02'), ('middle_02', 'middle_03'))})
CL = {1: 'Dance_Loop Driving_Loop Fixing_Kneeling Idle_Loop Idle_Talking_Loop Interact Jog_Fwd_Loop Jump_Land Jump_Loop Jump_Start PickUp_Table Push_Loop Sitting_Enter Sitting_Exit Sitting_Idle_Loop Sitting_Talking_Loop Sprint_Loop Swim_Fwd_Loop Swim_Idle_Loop Walk_Formal_Loop Walk_Loop Death01 Hit_Chest Punch_Jab'.split(), 2: 'Consume Idle_FoldArms_Loop Idle_No_Loop Idle_Rail_Loop Idle_TalkingPhone_Loop OverhandThrow Walk_Carry_Loop Yes LayToIdle Hit_Knockback Slide_Loop Farm_PlantSeed Chest_Open'.split()}
FPS = 24; blob = b''; hdr = {'fps': FPS, 'bones': BN, 'clips': []}
for u in (1, 2):
    b = open(f'{C}/ual{u}.glb', 'rb').read(); n = struct.unpack('<I', b[12:16])[0]; j = json.loads(b[20:20 + n]); bb = b[28 + n:]

    def ac(i):
        a = j['accessors'][i]; v = j['bufferViews'][a['bufferView']]; o = v.get('byteOffset', 0) + a.get('byteOffset', 0); m = {'SCALAR': 1, 'VEC3': 3, 'VEC4': 4}[a['type']]
        return np.frombuffer(bb, '<f4', a['count'] * m, o).reshape(-1, m).astype(float)
    ns = j['nodes']; par = {c: i for i, q in enumerate(ns) for c in q.get('children', [])}; id_ = {q['name']: i for i, q in enumerate(ns) if 'name' in q}
    def up(i):
        l = []
        while i is not None: l.append(i); i = par.get(i)
        return l[::-1]
    def glob(i, R, Tt):
        q = np.array([0, 0, 0, 1.]); p = np.zeros(3)
        for k in up(i):
            r = R.get(k, np.array(ns[k].get('rotation', [0, 0, 0, 1.]))); t = Tt.get(k, np.array(ns[k].get('translation', [0, 0, 0.]))); p = p + rot(q, np.broadcast_to(t, np.broadcast_shapes(t.shape, q.shape[:-1] + (3,)))); q = qm(*np.broadcast_arrays(q, r))
        return q, p
    rest = {n_: glob(id_[n_], {}, {}) for n_ in BN}; A = {}
    for n_ in BN:
        c = MAIN.get(n_); A[n_] = between(REF[BI[c]] - REF[BI[n_]], rest[c][1] - rest[n_][1]) if c else None
    for i, n_ in enumerate(BN):
        if A[n_] is None: A[n_] = A[BN[PAR[i]]] if PAR[i] >= 0 and n_ not in ('Head', 'root') and not n_.startswith(('foot', 'ball')) else np.array([0, 0, 0, 1.])
    ph = rest['pelvis'][1][1]
    for an in j['animations']:
        if an['name'] not in CL[u]: continue
        R, Tt, dur = {}, {}, 0
        for c in an['channels']: dur = max(dur, ac(an['samplers'][c['sampler']]['input'])[-1, 0])
        nf = max(2, int(round(dur * FPS)) + 1); t = np.linspace(0, dur, nf)
        for c in an['channels']:
            sm = an['samplers'][c['sampler']]; x, y = ac(sm['input'])[:, 0], ac(sm['output']).copy(); pth = c['target']['path']
            if pth == 'scale': continue
            if pth == 'rotation':
                for k in range(1, len(y)):
                    if y[k] @ y[k - 1] < 0: y[k] *= -1
            o = np.stack([np.interp(t, x, y[:, k]) for k in range(y.shape[1])], 1)
            if pth == 'rotation': R[c['target']['node']] = o / np.linalg.norm(o, axis=1, keepdims=True)
            else: Tt[c['target']['node']] = o
        G = {}
        for n_ in BN: q, p = glob(id_[n_], R, Tt); q = np.broadcast_to(q, (nf, 4)); G[n_] = (qm(qm(q, np.broadcast_to(inv_(rest[n_][0]), (nf, 4))), np.broadcast_to(A[n_], (nf, 4))), np.broadcast_to(p, (nf, 3)))
        qs = np.zeros((nf, len(BN), 4))
        for i, n_ in enumerate(BN): q = G[n_][0]; q = qm(inv_(G[BN[PAR[i]]][0]), q) if PAR[i] >= 0 else q; qs[:, i] = q / np.linalg.norm(q, axis=1, keepdims=True)
        pv = G['pelvis'][1] * (.95 / ph); hdr['clips'].append({'n': an['name'], 'f': nf, 'd': round(float(dur), 4), 'o': len(blob)}); blob += np.round(qs * 32767).astype('<i2').tobytes() + pv.astype('<f4').tobytes()
h = json.dumps(hdr, separators=(',', ':')).encode(); h += b' ' * (-len(h) % 4); open(O + '/anims.bin', 'wb').write(struct.pack('<I', len(h)) + h + blob)
json.dump(man, open(O + '/chars.json', 'w'), separators=(',', ':')); print('clips', len(hdr['clips']), len(blob))
