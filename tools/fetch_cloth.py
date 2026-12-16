"""Downloads the clothes, shoe and eyebrow textures again from the MakeHuman CC0 packs (tools/chargen.py makes them together with the meshes).
usage: python -I tools/fetch_cloth.py <cache dir>"""
import sys, site; sys.path.append(site.getusersitepackages())
import re, os, pathlib, importlib.util, numpy as np, cv2
here = pathlib.Path(__file__).parent; sp = importlib.util.spec_from_file_location('rzip', here / 'rzip.py'); m = importlib.util.module_from_spec(sp); sp.loader.exec_module(m)
P = 'https://files.makehumancommunity.org/asset_packs/'; O = here.parent / 'public/assets/chars'; C = pathlib.Path(sys.argv[1]); C.mkdir(parents=True, exist_ok=True)
hair = {'short01', 'short02', 'short03', 'short04', 'afro01', 'bob01', 'bob02', 'long01', 'ponytail01', 'braid01'}
names = [f.stem[2:] for f in O.glob('c_*.webp') if f.stem[2:] not in hair]
packs = {'makehuman_system_assets': [n for n in names if not n.startswith('toigo')], 'shirts01': [n for n in names if n.startswith('toigo') and 'pants' not in n], 'pants01': [n for n in names if 'pants' in n]}
for pack, ns in packs.items():
    z = m.rzip(f'{P}{pack}/{pack}_cc0.zip'); L = [i for i in z.namelist() if not i.endswith('/')]
    for n in ns:
        own = [i for i in L if f'/{n}/' in i and 'thumb' not in i.lower()]; mats = [i for i in own if i.endswith('.mhmat')]; t = None
        for a in mats:
            q = re.search(r'^diffuseTexture\s+(.+)$', z.read(a).decode('utf8', 'ignore'), re.M)
            if q: t = next((i for i in own if os.path.basename(i) == os.path.basename(q[1].strip())), None)
            if t: break
        if not t: print('no texture', n, own); continue
        im = cv2.imdecode(np.frombuffer(z.read(t), np.uint8), cv2.IMREAD_UNCHANGED)
        if im.dtype != np.uint8: im = (im / 257).astype(np.uint8)
        im = cv2.resize(im, (512, 512), interpolation=cv2.INTER_AREA)
        if im.ndim == 3 and im.shape[2] == 4 and im[:, :, 3].min() >= 250: im = im[:, :, :3]
        cv2.imwrite(str(C / f'c_{n}.png'), im); cv2.imwrite(str(O / f'c_{n}.webp'), im, [cv2.IMWRITE_WEBP_QUALITY, 84]); print(n, im.shape, t)
