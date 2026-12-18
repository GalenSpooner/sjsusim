/** Food for the kitchens: every ingredient raw and prepared, wrapped burgers, pizzas and boxes. Real sizes in metres. */
import * as THREE from 'three';
import type { Item } from '../../../server/kitchen.js';
import { bake, ball, cyl, grp, mesh, mt, paint, rb, rnd, spin, tube, write } from './stage';

export const steel = () => mt('#c9ced3', .28, .85);
export const tile = (a: string, b: string, n = 8) => { const t = paint(512, 512, (g, w) => { g.fillStyle = b; g.fillRect(0, 0, w, w); const s = w / n; for (let y = 0; y < n * 2; y++) for (let x = -1; x < n; x++) { g.fillStyle = a; g.globalAlpha = .9 + Math.random() * .1; g.beginPath(); g.roundRect((x + (y % 2) / 2) * s + 2, y * s / 2 + 2, s - 4, s / 2 - 4, 4); g.fill(); } }); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };
const FOOD = ['Bun', 'Patty', 'Cheese', 'Lettuce', 'Tomato', 'Pickles', 'Onion', 'Sauce'] as const; type Food = typeof FOOD[number];
const HUE: Record<Food, string> = { Bun: '#d9933f', Patty: '#5b3320', Cheese: '#ffb71c', Lettuce: '#6fb53a', Tomato: '#d8321f', Pickles: '#7f9a35', Onion: '#e9d8ea', Sauce: '#e2602b' };
/** A leaf: a disc with a wavy edge. */
export function leaf(r: number, y: number, wave: number, n: number, c: string) { const g = new THREE.CylinderGeometry(r, r * .97, .012, 48, 3), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), d = Math.hypot(x, z), a = Math.atan2(z, x); if (d < .01) continue; p.setY(i, p.getY(i) + Math.sin(a * n) * wave); const k = 1 + Math.sin(a * n * .5 + 1) * .05; p.setX(i, x * k); p.setZ(i, z * k); } g.computeVertexNormals(); return mesh(g, mt(c, .6), 0, y); }
function layer(f: Food, top = false): THREE.Object3D {
  const c = HUE[f];
  if (f === 'Bun') {
    const m = mt(c, .55); if (!top) return grp(spin([[0, 0], [.2, 0], [.235, .02], [.238, .045], [.22, .07]], m), spin([[.222, .07], [0, .0725]], mt('#f4dcae', .9)));
    const g = grp(spin([[0, 0], [.225, 0], [.246, .03], [.235, .085], [.19, .135], [.11, .168], [0, .178]], m)), sd = mt('#fbeecb', .6); for (let i = 0; i < 26; i++) { const a = i * 2.4, r = .03 + .165 * Math.sqrt(i / 26), q = ball(.011, sd, Math.cos(a) * r, .178 * (1 - (r / .25) ** 2.6), Math.sin(a) * r, 6); q.scale.set(1, .5, 1.7); q.rotation.y = a; q.castShadow = false; g.add(q); } return g;
  }
  if (f === 'Patty') { const g = new THREE.CylinderGeometry(.235, .23, .065, 40, 2), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const a = Math.atan2(p.getZ(i), p.getX(i)), k = 1 + Math.sin(a * 7) * .018 + Math.sin(a * 13 + 2) * .014; p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k); } g.computeVertexNormals(); const o = grp(mesh(g, mt(c, .78), 0, .033)); for (let i = -2; i < 3; i++) o.add(rb(.36 - Math.abs(i) * .06, .006, .014, mt('#2a150c', .8), 0, .068, i * .075, .003)); return o; }
  if (f === 'Cheese') { const g = new THREE.BoxGeometry(.43, .014, .43, 10, 1, 10), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, p.getY(i) - Math.max(0, Math.hypot(p.getX(i), p.getZ(i)) - .2) * 1.05); g.computeVertexNormals(); const o = mesh(g, mt(c, .35), 0, .01); o.rotation.y = rnd(0, 1.5); return grp(o); }
  if (f === 'Lettuce') return grp(leaf(.265, .018, .016, 11, c), leaf(.24, .03, .013, 9, '#8fcb55'));
  const o = new THREE.Group();
  if (f === 'Tomato') for (const [x, z] of [[-.09, -.05], [.1, -.03], [0, .1]]) o.add(cyl(.115, .115, .026, mt(c, .35), x, .017 + x * .02, z), cyl(.095, .095, .028, mt('#ee6a4c', .4), x, .017 + x * .02, z));
  else if (f === 'Pickles') for (let i = 0; i < 6; i++) { const a = i / 6 * 6.28; o.add(cyl(.066, .066, .018, mt(c, .4), Math.cos(a) * .125, .012, Math.sin(a) * .125, 18), cyl(.052, .052, .02, mt('#a7bd5c', .5), Math.cos(a) * .125, .012, Math.sin(a) * .125, 18)); }
  else if (f === 'Onion') for (const [x, z, r] of [[-.06, 0, .13], [.08, .05, .11], [.02, -.09, .1]]) { const q = mesh(new THREE.TorusGeometry(r, .014, 8, 30), mt(c, .4), x, .014, z); q.rotation.x = Math.PI / 2; o.add(q); }
  else o.add(tube(Array.from({ length: 26 }, (_, i) => [Math.sin(i / 25 * 30) * .16, .012, -.17 + i / 25 * .34] as [number, number, number]), .014, mt(c, .25)));
  return o;
}
const TOPS = ['Pepperoni', 'Mushroom', 'Olive', 'Pineapple', 'Basil', 'Pepper'] as const; type Top = typeof TOPS[number];
function bit(t: Top): THREE.Object3D {
  if (t === 'Pepperoni') return grp(spin([[0, 0], [.066, .008], [.064, .02], [.05, .01], [0, .012]], mt('#b4301c', .4), 20), ball(.008, mt('#e07a5a', .5), .02, .014, .01, 6), ball(.007, mt('#e07a5a', .5), -.02, .014, -.018, 6));
  if (t === 'Olive') { const q = mesh(new THREE.TorusGeometry(.026, .013, 8, 18), mt('#2a2530', .3), 0, .012); q.rotation.x = Math.PI / 2; return grp(q); }
  if (t === 'Mushroom') { const sh = new THREE.Shape(); sh.moveTo(-.018, -.045); sh.lineTo(.018, -.045); sh.lineTo(.02, 0); sh.bezierCurveTo(.075, -.005, .07, .05, 0, .055); sh.bezierCurveTo(-.07, .05, -.075, -.005, -.02, 0); const q = mesh(new THREE.ExtrudeGeometry(sh, { depth: .01, bevelSize: .003, bevelThickness: .003, curveSegments: 8 }), mt('#e6d8bf', .7)); q.rotation.x = -Math.PI / 2; return grp(q); }
  if (t === 'Pineapple') return grp(mesh(new THREE.CylinderGeometry(.06, .07, .026, 5, 1, false, 0, 1.1), mt('#ffd23f', .4), -.02, .014, -.03));
  if (t === 'Basil') { const q = ball(.05, mt('#3f8a35', .55), 0, .01, 0, 14); q.scale.set(.6, .12, 1.05); return grp(q, rb(.004, .006, .08, mt('#7fb860', .6), 0, .017, 0, .002)); }
  const q = mesh(new THREE.TorusGeometry(.045, .01, 8, 22, 4.6), mt(Math.random() < .5 ? '#3f9b4c' : '#e0a020', .35), 0, .012); q.rotation.x = Math.PI / 2; q.scale.y = 1.25; return grp(q);
}

const RED = '#c8321f', patty = (c: string, dark: string) => { const o = layer('Patty'); o.traverse(q => { const m = q as THREE.Mesh; if (m.isMesh) m.material = (m.material as THREE.MeshStandardMaterial).color.getHexString() === '5b3320' ? mt(c, .75) : mt(dark, .8); }); return o; };
const bowl = (c: string, inner: THREE.Object3D) => grp(spin([[0, 0], [.1, 0], [.19, .07], [.205, .13], [.19, .13], [.16, .07], [0, .04]], mt(c, .35), 28), inner);
const stem = (x: number, y: number, z: number) => { const g = new THREE.Group(); for (let i = 0; i < 5; i++) { const q = rb(.07, .008, .02, mt('#3f7a2c', .6), 0, 0, 0, .003), a = i / 5 * 6.28; q.position.set(x + Math.cos(a) * .03, y, z + Math.sin(a) * .03); q.rotation.y = -a; g.add(q); } return g; };
/** One ingredient as it comes out of its crate (s 0), prepared (1) or burnt (2). */
function single(k: string, s: number): THREE.Object3D {
  if (k === 'bun') { const a = layer('Bun'), b = layer('Bun', true); b.position.y = .075; return grp(a, b); }
  if (k === 'patty') return s === 2 ? patty('#17110e', '#060404') : s ? layer('Patty') : patty('#c9655a', '#a84a42');
  if (k === 'cheese') return layer('Cheese');
  if (k === 'lettuce') { if (s) { const g = new THREE.Group(); for (let i = 0; i < 14; i++) { const q = leaf(rnd(.05, .085), .02 + i * .006, .012, 5, ['#6fb53a', '#8fcb55', '#a9d977'][i % 3]), a = i * 2.4, r = .15 * Math.sqrt(i / 14); q.position.x = Math.cos(a) * r; q.position.z = Math.sin(a) * r; q.rotation.set(rnd(-.4, .4), a, rnd(-.4, .4)); g.add(q); } return g; } const g = grp(ball(.15, mt('#8fcb55', .65), 0, .15)); for (let i = 0; i < 7; i++) { const q = leaf(.17, 0, .03, 9, i % 2 ? '#6fb53a' : '#7fc148'), a = i / 7 * 6.28; q.scale.set(.9, 1, .75); q.position.set(Math.cos(a) * .1, .13, Math.sin(a) * .1); q.rotation.set(0, -a, -1.1, 'YXZ'); g.add(q); } return g; }
  if (k === 'tomato') { if (s) return layer('Tomato'); const b = ball(.14, mt('#d8321f', .3), 0, .12); b.scale.y = .86; return grp(b, stem(0, .238, 0)); }
  if (k === 'onion') { if (s) return layer('Onion'); const b = ball(.125, mt('#a24a86', .35), 0, .12); return grp(b, spin([[.02, 0], [.012, .06], [.02, .09]], mt('#caa56a', .8), 10, 0, .23)); }
  if (k === 'dough') { const b = ball(.17, mt('#f1dcae', .8), 0, .1); b.scale.y = .62; return grp(b); }
  if (k === 'sauce') return bowl('#f2ead9', cyl(.175, .16, .02, mt('#b8261a', .3), 0, .1, 0, 28));
  if (k === 'mozzarella') { const g = new THREE.Group(); for (let i = 0; i < 34; i++) { const a = i * 2.4, r = .15 * Math.sqrt(i / 34), q = mesh(new THREE.BoxGeometry(.07, .014, .014), mt(i % 3 ? '#fff6d6' : '#ffedb0', .5), Math.cos(a) * r, .1 + (1 - r / .15) * .06, Math.sin(a) * r); q.rotation.set(rnd(-.4, .4), rnd(0, 3), rnd(-.4, .4)); g.add(q); } return bowl('#7f9fb5', g); }
  if (k === 'pepperoni') { const g = new THREE.Group(); for (let i = 0; i < 7; i++) { const q = bit('Pepperoni'); q.scale.setScalar(1.5); q.position.set(Math.cos(i * 2.4) * .1 * (i ? 1 : 0), i * .012, Math.sin(i * 2.4) * .1 * (i ? 1 : 0)); g.add(q); } return g; }
  if (k === 'mushroom') { const g = new THREE.Group(); if (s) for (let i = 0; i < 7; i++) { const q = bit('Mushroom'); q.scale.setScalar(1.35); q.position.set(Math.cos(i * 2.4) * .11 * (i ? 1 : 0), i * .012, Math.sin(i * 2.4) * .11 * (i ? 1 : 0)); q.rotation.y = i * 1.7; g.add(q); } else for (const [x, z, c] of [[-.07, .04, 1], [.08, .03, .85], [0, -.08, .95]] as const) { const q = grp(spin([[.035, 0], [.03, .08], [.034, .1]], mt('#efe3cc', .8), 14), spin([[0, .07], [.09, .08], [.1, .11], [.07, .16], [0, .185]], mt('#c9a883', .7), 20)); q.position.set(x, 0, z); q.scale.setScalar(c); g.add(q); } return g; }
  const g = grp(cyl(.085, .09, .34, mt('#d02318', .3), 0, .18), ball(.085, mt('#d02318', .3), 0, .35), cyl(.03, .03, .07, mt('#20232a', .5, .4), 0, .44), rb(.16, .03, .035, mt('#20232a', .5, .4), .03, .49, 0, .01), tube([[.03, .44, 0], [.14, .42, 0], [.15, .25, .02], [.13, .12, .05]], .014, mt('#17181c', .7)), rb(.1, .1, .01, mt('#fff6e0', .6), 0, .22, .086, .004)); return g;
}
const STACK = ['bun', 'patty', 'cheese', 'onion', 'tomato', 'lettuce'], PIE = [['#f1dcae', '#fff0b8'], ['#d08a3a', '#ffc64a'], ['#2b1a12', '#3f2615']];
let paper: THREE.MeshStandardMaterial | undefined, lid: THREE.MeshStandardMaterial | undefined;
/** A checked paper with whatever has been put on it, in the order a burger goes together. */
function tray(L: string[]) {
  paper ??= new THREE.MeshStandardMaterial({ roughness: .85, side: THREE.DoubleSide, map: paint(256, 256, g => { g.fillStyle = '#fff8ea'; g.fillRect(0, 0, 256, 256); g.fillStyle = '#d8432f'; for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) if ((x + y) % 2) g.fillRect(x * 32, y * 32, 32, 32); }) }); const g = grp(rb(.6, .02, .5, mt('#8b2a1d', .5), 0, .01, 0, .01), mesh(new THREE.PlaneGeometry(.54, .44).rotateX(-Math.PI / 2), paper, 0, .022)); let y = .025;
  const put = (o: THREE.Object3D, h: number) => { o.position.y = y; g.add(o); y += h; }; if (L.includes('bun')) put(layer('Bun'), .073); for (const k of STACK.slice(1)) if (L.includes(k)) put(layer(({ patty: 'Patty', cheese: 'Cheese', onion: 'Onion', tomato: 'Tomato', lettuce: 'Lettuce' } as const)[k as 'patty']), k === 'patty' ? .07 : .035); if (L.includes('bun')) { const b = layer('Bun', true); if (L.length < 3) { b.rotation.z = .5; b.position.x = .1; } put(b, .1); if (L.length < 3) b.position.x = .12; } return g;
}
function pie(L: string[], s: number) {
  const [d, c] = PIE[s], g = grp(spin([[0, 0], [.36, 0], [.395, .025], [.39, .05], [.36, .058], [.335, .038], [0, .034]], mt(d, .75), 44)); if (L.includes('sauce')) g.add(cyl(.335, .335, .008, mt(s === 2 ? '#1c0d09' : RED, .4), 0, .038, 0, 44));
  if (L.includes('mozzarella')) { if (s) { const q = leaf(.318, .046, .004, 7, c); g.add(q); } else for (let i = 0; i < 70; i++) { const a = i * 2.4, r = .3 * Math.sqrt(i / 70), q = mesh(new THREE.BoxGeometry(.06, .01, .012), mt(i % 2 ? '#fff6d6' : '#ffedb0', .5), Math.cos(a) * r, .047, Math.sin(a) * r); q.rotation.y = i * 1.3; g.add(q); } }
  for (const [k, t, off] of [['pepperoni', 'Pepperoni', 0], ['mushroom', 'Mushroom', 1.2]] as const) if (L.includes(k)) for (let i = 0; i < 8; i++) { const a = i * 2.4 + off, r = .27 * Math.sqrt((i + .6) / 8), q = bit(t); q.position.set(Math.cos(a) * r, .05 + off * .006, Math.sin(a) * r); q.rotation.y = i * 1.9; if (s === 2) q.traverse(o => { if ((o as THREE.Mesh).isMesh) (o as THREE.Mesh).material = mt('#1b100c', .9); }); g.add(q); }
  return g;
}
function box() {
  lid ??= new THREE.MeshStandardMaterial({ roughness: .8, map: paint(512, 512, (g, w) => { g.fillStyle = '#f3ead6'; g.fillRect(0, 0, w, w); g.strokeStyle = '#1f7a45'; g.lineWidth = 16; g.strokeRect(22, 22, w - 44, w - 44); write(g, 'Pagliacheese', w / 2, w * .4, 66, '#b8261a', 'center', w - 90); write(g, 'it’s mostly cheese', w / 2, w * .56, 34, '#1f7a45', 'center', w - 90, 600); }) }); return grp(rb(.8, .085, .8, mt('#d9bd8e', .85), 0, .043, 0, .01), mesh(new THREE.PlaneGeometry(.77, .77).rotateX(-Math.PI / 2), lid, 0, .0875));
}
const made = new Map<string, THREE.Object3D>();
/** A copy of the model for an item. Copies share their geometry until clearFood(). */
export function food(it: Item) {
  const key = it.k === 'tray' ? 'tray:' + STACK.filter(k => it.in!.includes(k)) : it.k === 'pizza' ? it.box ? 'box' : `pizza${it.s}:${[...it.in!].sort()}` : it.k + it.s; let o = made.get(key);
  if (!o) { o = bake(it.k === 'tray' ? tray(it.in!) : it.k === 'pizza' ? it.box ? box() : pie(it.in!, it.s) : single(it.k, it.s)); o.traverse(q => { q.userData.keep = true; }); made.set(key, o); } return o.clone();
}
export function clearFood() { for (const o of made.values()) o.traverse(q => (q as THREE.Mesh).geometry?.dispose()); made.clear(); }
