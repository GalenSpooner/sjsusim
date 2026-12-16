/** Optimise downloaded GLBs: join, weld, simplify, webp textures, meshopt. usage: node tools/pack_models.mjs <cache dir> <out dir> [id ...] */
import { NodeIO } from '@gltf-transform/core'; import { ALL_EXTENSIONS, EXTTextureWebP } from '@gltf-transform/extensions';
import { dedup, flatten, join, weld, simplify, textureCompress, prune, meshopt, unpartition, dequantize, getBounds, metalRough, clearNodeTransform } from '@gltf-transform/functions';
import { MeshoptDecoder, MeshoptEncoder, MeshoptSimplifier } from 'meshoptimizer'; import sharp from 'sharp'; import draco3d from 'draco3dgltf'; import fs from 'fs'; import path from 'path';
const [D, O, ...only] = process.argv.slice(2), L = JSON.parse(fs.readFileSync(new URL('./models.json', import.meta.url))); fs.mkdirSync(O, { recursive: true }); await MeshoptDecoder.ready; await MeshoptEncoder.ready; console.info = console.warn = () => {};
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder, 'meshopt.encoder': MeshoptEncoder, 'draco3d.decoder': await draco3d.createDecoderModule() });
for (const m of L) {
  if (only.length && !only.includes(m.id)) continue;
  try {
    const d = await io.read(path.join(D, 'glb', m.id + '.glb')), r = d.getRoot(); d.setLogger({ debug() {}, info() {}, warn() {}, error: console.error }); r.listAnimations().forEach(a => a.dispose()); r.listSkins().forEach(s => s.dispose()); r.listNodes().forEach(n => { n.setSkin(null); n.getCamera() && n.setCamera(null); });
    for (const q of r.listMeshes()) for (const p of q.listPrimitives()) { p.listTargets().forEach(t => p.removeTarget(t)); if (p.getMode() !== 4) p.dispose(); else for (const s of p.listSemantics()) if (!['POSITION', 'NORMAL', 'TEXCOORD_0', 'COLOR_0'].includes(s)) p.setAttribute(s, null); }
    const ntri = () => r.listMeshes().reduce((a, q) => a + q.listPrimitives().reduce((b, p) => b + (p.getIndices()?.getCount() ?? p.getAttribute('POSITION').getCount()) / 3, 0), 0);
    await d.transform(metalRough(), dequantize(), dedup(), flatten(), join({ keepNamed: false, keepMeshes: false }), weld()); const a = ntri(), k = m.tris ?? 6000;
    if (a > k) await d.transform(simplify({ simplifier: MeshoptSimplifier, ratio: k / a, error: m.err ?? .02, lockBorder: false }));
    const s = m.tex ?? 512; await d.transform(textureCompress({ encoder: sharp, targetFormat: 'webp', resize: [s, s], quality: 82, slots: /baseColor|emissive/ }), textureCompress({ encoder: sharp, targetFormat: 'webp', resize: [s / 2, s / 2], quality: 80, slots: /normal|metal|occlusion/ }), prune(), unpartition());
    const b = getBounds(r.listScenes()[0]), mats = r.listMaterials().map(q => `${q.getName()}${q.getBaseColorTexture() ? ':T' : ''}${q.getAlphaMode() !== 'OPAQUE' ? ':' + q.getAlphaMode() : ''}`);
    await d.transform(meshopt({ encoder: MeshoptEncoder, level: 'medium' })); const f = path.join(O, m.id + '.glb'); await io.write(f, d);
    console.log(m.id, a | 0, '>', ntri() | 0, (fs.statSync(f).size >> 10) + 'KB', b.max.map((x, i) => (x - b.min[i]).toFixed(2)).join('x'), mats.slice(0, 8).join(' '));
  } catch (e) { console.log('FAIL', m.id, e.message); }
}
