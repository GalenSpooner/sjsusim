/** The chess corner on the Quad lawn: four folding tables with boards, pieces, chairs and lanterns. Everything is instanced or baked, so all four cost about as much as one. */
import * as THREE from 'three';
import { G } from '../core/ctx';
import { gltf } from '../core/assets';
import { cluster } from '../core/lod';
import { KM, Kit } from '../world/kit';
import { CG, grp } from '../world/world';
import { Chess, from, kind, to } from './rules';
import { SPOTS } from './cast';

export const TOP = .78, SQ = .057888, SEAT = .395, BT = TOP + .0174; const NAMES = ['', 'pawn', 'knight', 'bishop', 'rook', 'queen', 'king'];
/** Height at which fingers hold each piece, and its full height. */
export const GRAB = [0, .04, .056, .064, .046, .07, .074], TALL = [0, .054, .075, .086, .061, .09, .095];
/** One piece. Coordinates are local to its table. */
export interface Man { t: number; w: boolean; x: number; y: number; z: number; ry: number; tip: number; sq: number }
export interface Table { x: number; y: number; z: number; yaw: number; men: Man[]; /** White sits on the visitor's side. */ near: boolean; gone: [number, number] }
/** A board with its pieces, loose from the table. */
export interface Toy { g: THREE.Group; men: (THREE.Mesh & { userData: { home: THREE.Vector3; hq: THREE.Quaternion; v: THREE.Vector3; w: THREE.Vector3; r: number; king: boolean } })[]; /** Side of the visitor's pieces. */ white: boolean }
const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), ONE = new THREE.Vector3(1, 1, 1), P = new THREE.Vector3(), E = new THREE.Euler();

export class Lawn {
  group = new THREE.Group(); tables: Table[] = []; dirty = true; private inst: THREE.InstancedMesh[] = []; private lod: [THREE.BufferGeometry, THREE.BufferGeometry][] = []; private close = true; private blob?: THREE.InstancedMesh; private boards!: THREE.InstancedMesh; private shown = true;
  async init() {
    G.scene.add(this.group); this.group.visible = false; for (const s of SPOTS) { const t: Table = { ...s, y: G.world.T.at(s.x, s.z), men: [], near: true, gone: [0, 0] }; this.tables.push(t); this.setup(t, true); }
    this.furniture(); for (const t of this.tables) for (const [z, hx, hy, hz] of [[0, .43, .4, .39], [-.76, .24, .62, .24], [.76, .22, .42, .22]]) { const s = Math.sin(t.yaw), c = Math.cos(t.yaw); G.phys.createCollider(G.R.ColliderDesc.cuboid(hx, hy, hz).setTranslation(t.x + s * z, t.y + hy, t.z + c * z).setRotation({ x: 0, y: Math.sin(t.yaw / 2), z: 0, w: Math.cos(t.yaw / 2) }).setCollisionGroups(grp(CG.PROP, 0xffff))); }
    const q = await gltf.loadAsync('assets/models/chess_pieces.glb'); q.scene.updateMatrixWorld(true);
    const get = (n: string) => { let m!: THREE.Mesh; q.scene.getObjectByName(n)!.traverse(o => { if ((o as THREE.Mesh).isMesh) m ??= o as THREE.Mesh; }); const g = new THREE.BufferGeometry(); for (const k of ['position', 'normal', 'uv']) { const a = m.geometry.attributes[k], f = new Float32Array(a.count * a.itemSize); for (let i = 0; i < a.count; i++) for (let j = 0; j < a.itemSize; j++) f[i * a.itemSize + j] = a.getComponent(i, j); g.setAttribute(k, new THREE.BufferAttribute(f, a.itemSize)); } g.setIndex(m.geometry.index); g.applyMatrix4(m.matrixWorld); g.computeBoundingSphere(); const mt = m.material as THREE.MeshStandardMaterial; if (mt.map) mt.map.anisotropy = 8; return { g, mt }; };
    const add = (g: THREE.BufferGeometry, m: THREE.Material, n: number) => { const i = new THREE.InstancedMesh(g, m, n); i.frustumCulled = false; i.receiveShadow = true; this.group.add(i); return i; };
    const b = get('board'); b.mt.roughness = 1.8; /* low sun turned the dark squares white */ const bi = this.boards = add(b.g, b.mt, this.tables.length); this.tables.forEach((t, i) => bi.setMatrixAt(i, this.at(t, 0, TOP, 0, 0))); for (const c of ['white', 'black']) for (let k = 1; k < 7; k++) { const p = get(NAMES[k] + '_' + c); const far = cluster(p.g, .0085); far.computeBoundingSphere(); this.lod.push([p.g, far]); this.inst.push(add(p.g, p.mt, 48)); }
    // a soft dark spot under each piece, since the sun's shadow map is far too coarse for them
    const cv = document.createElement('canvas'); cv.width = cv.height = 64; const x = cv.getContext('2d')!, gr = x.createRadialGradient(32, 32, 8, 32, 32, 32); gr.addColorStop(0, '#000b'); gr.addColorStop(.55, '#0006'); gr.addColorStop(1, '#0000'); x.fillStyle = gr; x.fillRect(0, 0, 64, 64);
    this.blob = add(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(cv), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), this.tables.length * 32 + 32); this.blob.receiveShadow = false; this.blob.renderOrder = 2; this.dirty = true;
  }
  /** World matrix for a spot on a table. */
  private at(t: Table, x: number, y: number, z: number, ry: number, tip = 0, s = ONE) { Q.setFromEuler(E.set(0, t.yaw + ry, tip, 'YXZ')); return M.compose(this.world(t, x, y, z, P), Q, s); }
  world(t: Table, x: number, y: number, z: number, o = new THREE.Vector3()) { const s = Math.sin(t.yaw), c = Math.cos(t.yaw); return o.set(t.x + x * c + z * s, t.y + y, t.z - x * s + z * c); }
  local(t: Table, w: THREE.Vector3, o = new THREE.Vector3()) { const s = Math.sin(t.yaw), c = Math.cos(t.yaw), x = w.x - t.x, z = w.z - t.z; return o.set(x * c - z * s, w.y - t.y, x * s + z * c); }
  private furniture() {
    const all: THREE.BufferGeometry[] = [], wood = ['#8a5a34', '#7d5230', '#916338', '#85582f'], cloth = ['#4b2e83', '#2f5d50', '#a0522d', '#33506e'], dk = '#5b3a22', IR = { c: '#3a3a3c', m: .6, g: .45 };
    this.tables.forEach((t, n) => {
      const k = new Kit(), W = { c: wood[n], g: .62 }; for (let i = 0; i < 6; i++) k.rbox(.135, .026, .76, .006, { p: [-.35 + i * .14, TOP - .013, 0], c: wood[(n + i * 3) % 4], g: .6 }); for (const z of [-.3, .3]) k.box(.78, .045, .03, { p: [0, TOP - .05, z], ...W });
      for (const x of [-.39, .39]) { k.box(.025, .045, .63, { p: [x, TOP - .05, 0], ...W }); for (const s of [-1, 1]) k.box(.03, .86, .045, { p: [x + s * .016, TOP / 2 - .04, 0], r: [s * .62, 0, 0], c: dk, g: .65 }); } k.cyl(.012, .012, .78, { p: [0, TOP / 2 - .04, 0], r: [0, 0, Math.PI / 2], c: '#9a9a9a', m: .8, g: .4 }, 8);
      for (const s of [1, -1]) { // folding chairs with a canvas seat
        const C = (w: number, h: number, d: number, x: number, y: number, z: number, rx: number, c = dk, r = .006) => k.rbox(w, h, d, r, { p: [x * s, y, (SEAT + .36 + z) * s], r: [rx * s, 0, 0], c, g: .7 }); C(.43, .035, .4, 0, .445, 0, 0, cloth[n], .016); for (const x of [-.215, .215]) { C(.025, .04, .42, x, .425, 0, 0); C(.025, .98, .035, x, .43, .085, .3); C(.025, .56, .035, x, .21, -.04, -.62); } C(.42, .17, .02, 0, .79, .205, .3, cloth[n], .01); C(.43, .025, .025, 0, .12, 0, 0);
      }
      const [lx, lz] = [-.355, .29]; k.cyl(.045, .05, .014, { p: [lx, TOP + .007, lz], ...IR }, 14); k.cyl(.034, .034, .085, { p: [lx, TOP + .056, lz], c: '#ffcf8a', g: .5, e: 1.6 }, 14); k.cyl(.02, .045, .022, { p: [lx, TOP + .109, lz], ...IR }, 14); k.tor(.028, .003, { p: [lx, TOP + .13, lz], ...IR }); for (let i = 0; i < 4; i++) k.cyl(.003, .003, .09, { p: [lx + Math.cos(i * 1.571 + .4) * .041, TOP + .056, lz + Math.sin(i * 1.571 + .4) * .041], ...IR }, 5);
      const [cx, cz] = [.355, -.29]; k.lathe([[0, 0], [.027, 0], [.036, .1], [.033, .1], [.026, .012], [0, .012]], { p: [cx, TOP, cz], c: '#f1ece0', g: .6 }, 18); k.cyl(.032, .032, .004, { p: [cx, TOP + .083, cz], c: '#3b2213', g: .25 }, 16); k.cyl(.0348, .0318, .045, { p: [cx, TOP + .05, cz], c: cloth[n], g: .8 }, 18);
      const g = k.geo(); g.applyMatrix4(this.at(t, 0, 0, 0, 0)); all.push(g);
    });
    const q = new Kit(); q.parts = all; const m = new THREE.Mesh(q.geo(), KM); m.castShadow = m.receiveShadow = true; this.group.add(m);
  }
  /** Table-local spot of a square. */
  spot(t: Table, s: number) { const k = t.near ? 1 : -1; return { x: k * ((s & 7) - 3.5) * SQ, y: BT, z: k * (3.5 - (s >> 4)) * SQ }; }
  /** Square under a table-local point, or -1. */
  sqAt(t: Table, x: number, z: number) { const k = t.near ? 1 : -1, f = Math.floor(k * x / SQ + 4), r = Math.floor(4 - k * z / SQ); return f < 0 || f > 7 || r < 0 || r > 7 ? -1 : f + r * 16; }
  /** Takes the board off a table, or puts it back. */
  bare(t: Table, on: boolean) { const i = this.tables.indexOf(t); this.at(t, 0, TOP, 0, 0); if (on) M.scale(new THREE.Vector3(0, 0, 0)); this.boards.setMatrixAt(i, M); this.boards.instanceMatrix.needsUpdate = true; }
  /** Copies board and pieces as they stand into one object that can be thrown. Its origin is the middle of the board. */
  pack(t: Table): Toy {
    const g = new THREE.Group(), b = new THREE.Mesh(this.boards.geometry, this.boards.material), rn = () => Math.random() * 2 - 1; b.castShadow = true; b.frustumCulled = false; g.add(b); const men = t.men.filter(m => m.sq >= 0).map(m => { const i = this.inst[m.t - 1 + (m.w ? 0 : 6)], o = new THREE.Mesh(i.geometry, i.material); o.position.set(m.x, m.y - TOP, m.z); o.rotation.set(0, m.ry, 0); o.castShadow = true; o.frustumCulled = false; o.userData = { home: o.position.clone(), hq: o.quaternion.clone(), v: new THREE.Vector3(m.x * 2 + rn() * .5, .45 + Math.random(), m.z * 2 + rn() * .5), w: new THREE.Vector3(rn() * 2.2, rn(), rn() * 2.2), r: Math.random(), king: m.t === 6 && m.w === t.near }; g.add(o); return o; }); g.position.copy(this.world(t, 0, TOP, 0)); g.rotation.y = t.yaw; return { g, men: men as unknown as Toy['men'], white: t.near };
  }
  setup(t: Table, near: boolean) { t.near = near; t.gone = [0, 0]; t.men = []; const g = new Chess(); for (let s = 0; s < 128; s++) if (!(s & 136) && g.b[s]) t.men.push({ t: Math.abs(g.b[s]), w: g.b[s] > 0, ...this.spot(t, s), ry: (near ? Math.PI : 0) + (Math.random() - .5) * .22, tip: 0, sq: s }); this.dirty = true; }
  man(t: Table, s: number) { return t.men.find(m => m.sq === s); }
  /** Next free spot in the rows of taken pieces. Both players collect on their own right. */
  tray(t: Table, mine: boolean) { const n = t.gone[mine ? 0 : 1]++, s = mine ? 1 : -1; return { x: s * (.312 + (n & 1) * .046), y: TOP, z: s * (.33 - (n >> 1) * .049) }; }
  /** Puts every piece where a game stands, without moving hands. */
  sync(t: Table, g: Chess) { const cur = new Chess(); this.setup(t, t.near); for (const m of g.moves) this.jump(t, cur, m); }
  private jump(t: Table, g: Chess, m: number) {
    const a = this.man(t, from(m))!, c = g.turn, k = kind(m), v = this.man(t, k === 3 ? to(m) - 16 * c : to(m)); if (v) Object.assign(v, this.tray(t, c > 0 === t.near), { sq: -1 }); Object.assign(a, this.spot(t, to(m)), { sq: to(m) }); if (m >> 14 & 7) a.t = m >> 14 & 7;
    if (k === 4) { const far = to(m) > from(m), r = this.man(t, from(m) + (far ? 3 : -4))!, q = from(m) + (far ? 1 : -1); Object.assign(r, this.spot(t, q), { sq: q }); } g.play(m); this.dirty = true;
  }
  update() {
    const p = G.cam.position, d = Math.min(...this.tables.map(t => Math.hypot(t.x - p.x, t.z - p.z))), on = d < 130; this.group.visible = on; if (!on || !this.blob) return; const near = d < 45; if (near !== this.shown) { this.shown = near; for (const i of [...this.inst, this.blob]) i.visible = near; } const close = d < 7; if (close !== this.close) { this.close = close; this.inst.forEach((i, k) => i.geometry = this.lod[k][close ? 0 : 1]); } /* full carving only for someone at a table */ if (!this.dirty || !near) return; this.dirty = false;
    const n = this.inst.map(() => 0); let b = 0; const S = new THREE.Vector3(); for (const t of this.tables) for (const m of t.men) { const i = m.t - 1 + (m.w ? 0 : 6); this.inst[i].setMatrixAt(n[i]++, this.at(t, m.x, m.y, m.z, m.ry, m.tip)); const h = Math.max(0, m.y - (m.sq < 0 ? TOP : BT)), q = (.052 + h * .25) * (Math.abs(m.tip) > .1 ? 0 : 1) * Math.max(0, 1 - h * 5); this.blob.setMatrixAt(b++, this.at(t, m.x, m.y - h + .0012, m.z, 0, 0, S.set(q, 1, q))); }
    this.inst.forEach((i, k) => { i.count = n[k]; i.instanceMatrix.needsUpdate = true; }); this.blob.count = b; this.blob.instanceMatrix.needsUpdate = true;
  }
}
