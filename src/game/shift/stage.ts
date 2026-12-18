/** The stage every job shift plays on: a small 3D scene of its own, drawn instead of the world while the shift lasts (the same switch the chess film uses for space).
 * It owns the camera, lights, tweens, particles, hit-stop, shake and the score popups, so that each job only describes its place and its rules.
 * Time: dt is scaled by hit-stop, real time drives shake and popups. Shake follows the player's camera shake setting. */
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { G } from '../../core/ctx';
import { h } from '../../ui/dom';
import type { Person } from '../../npc/chars';

export const V = THREE.Vector3, DISP = "'Bricolage Grotesque Variable','Trebuchet MS',sans-serif", BODY = "'Figtree Variable','Segoe UI',sans-serif";
export const pick = <T,>(a: readonly T[]) => a[Math.floor(Math.random() * a.length)], rnd = (a: number, b: number) => a + Math.random() * (b - a), mix = THREE.MathUtils.lerp, cl = THREE.MathUtils.clamp;
export const shuffle = <T,>(a: T[]) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
/** Easing curves: out settles, in builds up, back overshoots, io does both ends. */
export const E = { lin: (k: number) => k, out: (k: number) => 1 - (1 - k) ** 3, in: (k: number) => k ** 3, io: (k: number) => k * k * (3 - 2 * k), back: (k: number) => 1 + 2.7 * (k - 1) ** 3 + 1.7 * (k - 1) ** 2 };

/** What a job gives the stage. Keys arrive as 'a', ' ', '1'. Arrow keys arrive as w, a, s and d. */
export interface Shift {
  /** One or two short sentences shown before the clock starts. */ how: string;
  /** Buttons along the bottom: key and label. */ keys: { k: string; n: string; hold?: boolean }[];
  start(): void; update(dt: number): void; key?(k: string, down: boolean): void; point?(e: 'down' | 'up' | 'move'): void;
  /** Plays well by itself, for automated play tests. Called every frame. */ bot?(): void;
}

const mats = new Map<string, THREE.MeshStandardMaterial>();
/** A shared material. o: extra settings; give it a name in key when o differs for the same colour. */
export function mt(color: string, rough = .6, metal = 0, o: THREE.MeshStandardMaterialParameters = {}, key = '') { const k = `${color}|${rough}|${metal}|${key}`; let m = mats.get(k); if (!m) mats.set(k, m = new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: metal, ...o })); return m; }
export function mesh(g: THREE.BufferGeometry, m: THREE.Material, x = 0, y = 0, z = 0, cast = true) { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = cast; o.receiveShadow = true; return o; }
/** A box with soft edges. */
export const rb = (w: number, hh: number, d: number, m: THREE.Material, x = 0, y = 0, z = 0, r = .03) => mesh(new RoundedBoxGeometry(w, hh, d, 3, Math.min(r, w / 2.01, hh / 2.01, d / 2.01)), m, x, y, z);
/** A box with one cut along each edge: from a few metres away it catches the light as well as a round one, with a fifth of the triangles. */
export const sb = (w: number, hh: number, d: number, m: THREE.Material, x = 0, y = 0, z = 0, r = .02) => mesh(r < .01 || Math.min(w, hh, d) < .03 ? new THREE.BoxGeometry(w, hh, d) : new RoundedBoxGeometry(w, hh, d, 1, Math.min(r, w / 2.01, hh / 2.01, d / 2.01)), m, x, y, z);
/** Spun from a profile of [radius, height] points. */
export const spin = (p: [number, number][], m: THREE.Material, seg = 32, x = 0, y = 0, z = 0) => mesh(new THREE.LatheGeometry(p.map(q => new THREE.Vector2(q[0], q[1])), seg), m, x, y, z);
export const cyl = (a: number, b: number, hh: number, m: THREE.Material, x = 0, y = 0, z = 0, seg = 24) => mesh(new THREE.CylinderGeometry(a, b, hh, seg), m, x, y, z);
export const ball = (r: number, m: THREE.Material, x = 0, y = 0, z = 0, seg = 20) => mesh(new THREE.SphereGeometry(r, seg, Math.ceil(seg * .7)), m, x, y, z);
export const tube = (p: [number, number, number][], r: number, m: THREE.Material, seg = 8) => mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p.map(q => new V(...q)), false, 'centripetal'), p.length * 6, r, seg), m);
export const grp = (...o: THREE.Object3D[]) => { const g = new THREE.Group(); if (o.length) g.add(...o); return g; };
/** Joins the plain meshes of a group by material, to keep draw calls down for scenery that does not move apart. */
export function bake(g: THREE.Object3D) {
  g.updateMatrixWorld(true); const inv = g.matrixWorld.clone().invert(), by = new Map<THREE.Material, THREE.BufferGeometry[]>();
  g.traverse(o => { const m = o as THREE.Mesh; if (!m.isMesh) return; const q = (m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone()).applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv, m.matrixWorld)); for (const k of Object.keys(q.attributes)) if (!['position', 'normal', 'uv'].includes(k)) q.deleteAttribute(k); const l = by.get(m.material as THREE.Material) ?? []; l.push(q); by.set(m.material as THREE.Material, l); });
  const o = new THREE.Group(); for (const [m, l] of by) { const q = new THREE.Mesh(mergeGeometries(l)!, m); q.castShadow = q.receiveShadow = true; o.add(q); } o.position.copy(g.position); o.quaternion.copy(g.quaternion); o.scale.copy(g.scale); return o;
}
/** A texture painted on a canvas. */
export function paint(w: number, hh: number, f: (g: CanvasRenderingContext2D, w: number, h: number) => void) { const c = document.createElement('canvas'); c.width = w; c.height = hh; f(c.getContext('2d')!, w, hh); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; }
/** A flat printed sign. */
export function print(w: number, hh: number, px: number, f: (g: CanvasRenderingContext2D, w: number, h: number) => void, o: THREE.MeshStandardMaterialParameters = {}) { return mesh(new THREE.PlaneGeometry(w, hh), new THREE.MeshStandardMaterial({ map: paint(px, Math.round(px * hh / w), f), roughness: .7, ...o }), 0, 0, 0, false); }
export const write = (g: CanvasRenderingContext2D, s: string, x: number, y: number, px: number, c = '#fff', al: CanvasTextAlign = 'center', max?: number, wt = 800, f = DISP) => { g.font = `${wt} ${px}px ${f}`; g.textAlign = al; g.textBaseline = 'middle'; g.fillStyle = c; g.fillText(s, x, y, max); };

interface Tw { t: number; d: number; f: (k: number) => void; e: (k: number) => number; ok?: () => void; o?: object }
interface Bit { p: THREE.Vector3; v: THREE.Vector3; t: number; d: number; s: number; r: THREE.Vector3; g: number; c: THREE.Color }
const MAX = 260, M4 = new THREE.Matrix4(), Q4 = new THREE.Quaternion(), EU = new THREE.Euler(), S3 = new V(), P3 = new V();
let env: THREE.Texture | undefined;

export class Stage {
  scene = new THREE.Scene(); cam = new THREE.PerspectiveCamera(45, 1, .05, 4000); root = new THREE.Group(); t = 0;
  /** Pointer, -1 to 1 on both axes, and whether it is pressed. */ ptr = new THREE.Vector2(); down = false;
  eye = new V(0, 1.6, 4); look = new V(); fov = 45; roll = 0; trauma = 0;
  key = new THREE.DirectionalLight('#fff4e2', 2.6); fill = new THREE.HemisphereLight('#dfe9ff', '#8a7663', .75);
  layer = h('div', 'sfPops'); /** Set by the job runner: changes the score. */ score: (n: number) => void = () => undefined;
  private ray = new THREE.Raycaster(); private ce = new V(0, 1.6, 4); private cl = new V(); private cf = 45; private snap = true; private stop = 0; private st = 0;
  private tws: Tw[] = []; private bits: Bit[] = []; private im: THREE.InstancedMesh; private pops: { el: HTMLElement; p: THREE.Vector3; t: number }[] = []; private folk: Person[] = []; private sayEl = h('p', 'sfSay'); private sayT = 0;
  constructor() {
    env ??= new THREE.PMREMGenerator(G.r).fromScene(new RoomEnvironment(), .04).texture; const s = this.scene; s.environment = env; s.environmentIntensity = .45; s.background = new THREE.Color('#241a3c'); s.add(this.root, this.fill, this.key, this.key.target);
    const k = this.key; k.position.set(4, 8, 5); k.castShadow = true; k.shadow.mapSize.set(1024, 1024); k.shadow.bias = -.0004; k.shadow.normalBias = .02; this.shade(6);
    this.im = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 0), new THREE.MeshStandardMaterial({ roughness: .6 }), MAX); this.im.setColorAt(0, new THREE.Color('#fff')); this.im.count = 0; this.im.frustumCulled = false; s.add(this.im); this.layer.append(this.sayEl);
  }
  /** Half the width of the area that gets shadows. */
  shade(r: number) { const c = this.key.shadow.camera; c.left = c.bottom = -r; c.right = c.top = r; c.near = .5; c.far = 60; c.updateProjectionMatrix(); }
  add<T extends THREE.Object3D>(o: T, x?: number, y?: number, z?: number) { if (x !== undefined) o.position.set(x, y ?? 0, z ?? 0); this.root.add(o); return o; }
  person(p: Person, x: number, y: number, z: number, yaw = 0) { p.root.position.set(x, y, z); p.root.rotation.y = yaw; this.root.add(p.root); this.folk.push(p); return p; }
  drop(p: Person) { p.dispose(); this.folk = this.folk.filter(q => q !== p); }
  /** Where the camera goes. It glides there unless now is set. */
  view(e: [number, number, number], l: [number, number, number], fov = 45, now = false) { this.eye.set(...e); this.look.set(...l); this.fov = fov; if (now) this.snap = true; }
  /** Runs f from 0 to 1 over d seconds. Starting another on the same o replaces it. */
  tw(d: number, f: (k: number) => void, e: (k: number) => number = E.out, ok?: () => void, o?: object) { if (o) this.tws = this.tws.filter(q => q.o !== o); this.tws.push({ t: 0, d, f, e, ok, o }); }
  after(d: number, ok: () => void) { this.tws.push({ t: 0, d, f: () => undefined, e: E.lin, ok }); }
  /** Squash and spring back to base size. */
  pop(o: THREE.Object3D, k = .3, base = 1) { this.tw(.28, q => { const s = 1 - (1 - q) * k; o.scale.set(base * (2 - s), base * s, base * (2 - s)); }, E.back, () => o.scale.setScalar(base), o); }
  /** Moves o in an arc from where it is to p. */
  toss(o: THREE.Object3D, p: THREE.Vector3, up: number, d: number, ok?: () => void, turns = 0) { const a = o.position.clone(), r = o.rotation.x; this.tw(d, k => { o.position.lerpVectors(a, p, k); o.position.y += Math.sin(k * Math.PI) * up; if (turns) o.rotation.x = r + turns * Math.PI * 2 * k; }, E.lin, ok); }
  burst(p: THREE.Vector3, colors: string | string[], n = 10, o: { v?: number; s?: number; d?: number; g?: number; up?: number } = {}) { const L = Array.isArray(colors) ? colors : [colors], v = o.v ?? 1.6; for (let i = 0; i < n && this.bits.length < MAX; i++) this.bits.push({ p: p.clone(), v: new V().randomDirection().multiplyScalar(rnd(.4, 1) * v).add(new V(0, o.up ?? v * .5, 0)), t: 0, d: (o.d ?? .7) * rnd(.6, 1.2), s: (o.s ?? .03) * rnd(.6, 1.4), r: new V().randomDirection().multiplyScalar(9), g: o.g ?? 6, c: new THREE.Color(pick(L)) }); }
  /** Impact: 1 small, 2 medium, 3 large. Shake adds up; a short freeze sells the big ones. */
  hit(tier: 1 | 2 | 3) { this.trauma = Math.min(1, this.trauma + [0, .18, .42, .8][tier]); if (tier > 1 && this.stop <= 0) this.stop = tier === 2 ? .045 : .11; }
  /** A point won or lost at a place, with a word about it. */
  mark(n: number, p: THREE.Vector3, word = '') { if (n) this.score(n); const el = h('b', n > 0 ? 'up' : n < 0 ? 'dn' : '', `${n > 0 ? '+' : ''}${n || ''}${word ? ` ${word}` : ''}`.trim()); this.layer.append(el); this.pops.push({ el, p: p.clone(), t: 0 }); }
  /** A line of text above the buttons. */
  say(t: string, d = 2) { if (t) this.sayEl.textContent = t; this.sayEl.classList.toggle('on', !!t); this.sayT = t ? d : 0; }
  /** The first of these objects under the pointer. */
  hover(L: THREE.Object3D[]) { this.ray.setFromCamera(this.ptr, this.cam); const r = this.ray.intersectObjects(L, true)[0]; if (!r) return null; let o: THREE.Object3D | null = r.object; while (o && !L.includes(o)) o = o.parent; return o ? { o, p: r.point } : null; }
  /** Where the pointer crosses a plane. */
  on(pl: THREE.Plane, out = new V()) { this.ray.setFromCamera(this.ptr, this.cam); return this.ray.ray.intersectPlane(pl, out); }
  /** Advances everything by a real dt and returns the game's dt. */
  step(real: number) {
    this.st += real; let dt = real; if (this.stop > 0) { this.stop -= real; dt = real * .04; } this.t += dt;
    for (const w of this.tws.slice()) { if (!this.tws.includes(w)) continue; w.t += dt; const k = Math.min(1, w.t / w.d); w.f(w.e(k)); if (k >= 1) { this.tws = this.tws.filter(q => q !== w); w.ok?.(); } }
    for (const p of this.folk) p.update(dt);
    let n = 0; for (const b of this.bits) { b.t += dt; b.v.y -= b.g * dt; b.p.addScaledVector(b.v, dt); const k = b.s * Math.max(0, 1 - (b.t / b.d) ** 2); M4.compose(b.p, Q4.setFromEuler(EU.set(b.r.x * b.t, b.r.y * b.t, b.r.z * b.t)), S3.setScalar(k)); this.im.setMatrixAt(n, M4); this.im.setColorAt(n++, b.c); } this.bits = this.bits.filter(b => b.t < b.d); this.im.count = n; this.im.instanceMatrix.needsUpdate = true; if (this.im.instanceColor) this.im.instanceColor.needsUpdate = true;
    const k = this.snap ? 1 : 1 - Math.exp(-7 * real); this.snap = false; this.ce.lerp(this.eye, k); this.cl.lerp(this.look, k); this.cf += (this.fov - this.cf) * k; this.trauma = Math.max(0, this.trauma - 1.7 * real);
    const s = this.trauma ** 2 * (G.set.shake ? 1 : 0), T = this.st * 30, c = this.cam, a = innerWidth / innerHeight, dist = Math.min(8, this.ce.distanceTo(this.cl));
    c.aspect = a; c.fov = a < 1.6 ? 2 * Math.atan(Math.tan(this.cf * Math.PI / 360) * 1.6 / a) * 180 / Math.PI : this.cf; c.updateProjectionMatrix(); c.position.copy(this.ce); c.lookAt(this.cl); c.rotateZ(this.roll + s * .03 * Math.sin(T * 1.1)); c.translateX(s * dist * .022 * Math.sin(T * 1.7)); c.translateY(s * dist * .018 * Math.sin(T * 2.3)); c.updateMatrixWorld();
    for (const q of this.pops) { q.t += real; P3.copy(q.p).project(c); q.el.style.transform = `translate(${(P3.x * .5 + .5) * innerWidth}px,${(.5 - P3.y * .5) * innerHeight - E.out(Math.min(1, q.t / .9)) * 70}px) translate(-50%,-50%) scale(${q.t < .16 ? E.back(q.t / .16) : 1})`; q.el.style.opacity = String(cl((1.1 - q.t) / .35, 0, 1)); if (q.t > 1.1) q.el.remove(); } this.pops = this.pops.filter(q => q.t <= 1.1);
    if (this.sayT > 0 && (this.sayT -= real) <= 0) this.say(''); return dt;
  }
  dispose() { for (const p of this.folk) p.dispose(); this.folk = []; this.tws = []; this.pops = []; this.layer.remove(); this.im.dispose(); this.key.shadow.map?.dispose(); this.root.traverse(o => { const m = o as THREE.Mesh; if (m.isMesh && !m.userData.keep) m.geometry.dispose(); }); }
}
