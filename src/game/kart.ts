/** What stands on a race course while you race it: item boxes, ramps, dropped bricks and homing geese. Used by the races with other players (race.ts) and the time trials (trials.ts). */
import * as THREE from 'three';
import { G, clamp, damp, lerp } from '../core/ctx';
import { CG, grp } from '../world/world';
import { h } from '../ui/dom';
import { gooseMaker, type GooseBody } from '../npc/geese';
import { GOOSE_MS, SPIN_MS, type Course, type Item, type ItemEvent, type ItemState, type Ramp } from '../../server/courses.js';

const V3 = THREE.Vector3, UP = new V3(0, 1, 0);
const ICON: Record<Item, string> = {
  boost: '<path d="M12 34 24 22l12 12M12 24 24 12l12 12" fill="none" stroke="#e5a823" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>',
  brick: '<path d="M6 20 30 12l12 7v12L18 40 6 32z" fill="#b5523a"/><path d="M6 20l12 7 24-8M18 27v13" stroke="#7a3022" stroke-width="2" fill="none"/><path d="M31 5c3 4 4 5 4 7a4 4 0 0 1-8 0c0-2 2-4 4-7z" fill="#8fd0ff"/>',
  goose: '<path d="M8 34c2-8 10-12 18-10 2-5 1-9 3-13 2-4 8-4 9 0l5 2-5 2c-1 5-1 9-2 13-1 8-8 12-16 12C14 40 9 38 8 34z" fill="#fff"/><path d="M29 11c2-4 8-4 9 0l-1 6c-3 1-6 0-8-2z" fill="#0a1930"/>',
};
export const ITEM_NAME: Record<Item, string> = { boost: 'Boost', brick: 'Wet brick', goose: 'Homing goose' };
/** Where a racer is drawn right now, and who they are to the player. */
export interface Who { pos(id: string): THREE.Vector3 | null; me: string; name(id: string): string }
interface Bird { b: GooseBody; from: THREE.Vector3; to: string; t: number; honk: number }

export class Kart {
  private c: Course | null = null; private root = new THREE.Group(); private boxes: THREE.Group[] = []; private bricks = new Map<number, THREE.Group>(); private cols: { r: Ramp; y: number; col: import('@dimforge/rapier3d-compat').Collider }[] = []; private birds: Bird[] = []; private who!: Who; private slot = h('div', 'kitem'); private item?: Item;
  /** Seconds left of the player spinning out, and of a goose sitting on them. */ spin = 0; private nagged = 0; private make?: () => GooseBody; private loading = false; private off = new Set<number>();
  init() { G.scene.add(this.root); this.slot.style.display = 'none'; document.getElementById('ui')!.append(this.slot); }
  get on() { return this.c; }
  /** Puts everything out on course c, or takes it all away. */
  lay(c: Course | null, who?: Who) {
    if (who) this.who = who; if (c === this.c) return; this.clear(); this.c = c; if (!c) return; const T = G.world.T;
    if (!this.make && !this.loading) { this.loading = true; void gooseMaker().then(m => this.make = m); }
    for (const b of c.boxes) { const g = box(); g.position.set(b.x, T.at(b.x, b.z) + .95, b.z); this.root.add(g); this.boxes.push(g); }
    for (const r of c.ramps) {
      const y = Math.min(T.at(r.x, r.z), T.at(r.x - Math.sin(r.yaw) * r.l / 2, r.z - Math.cos(r.yaw) * r.l / 2)) - .03, g = wedge(r); g.position.set(r.x, y, r.z); g.rotation.y = r.yaw; this.root.add(g);
      // as ground, so wheels roll up it and the bumper probes, which look for walls, ignore it
      const w = r.w / 2, l = r.l / 2, q = new THREE.Quaternion().setFromAxisAngle(UP, r.yaw), d = G.R.ColliderDesc.convexHull(new Float32Array([-w, -.4, -l, w, -.4, -l, -w, 0, -l, w, 0, -l, -w, -.4, l, w, -.4, l, -w, r.h, l, w, r.h, l])); if (d) this.cols.push({ r, y, col: G.phys.createCollider(d.setTranslation(r.x, y, r.z).setRotation(q).setFriction(.9).setCollisionGroups(grp(CG.TERRAIN, 0xffff))) });
    }
  }
  private clear() {
    for (const c of this.cols) G.phys.removeCollider(c.col, false); this.cols = []; this.root.traverse(o => { const m = o as THREE.Mesh; if (m.isMesh && !m.userData.shared) { m.geometry.dispose(); } }); this.root.clear(); this.boxes = []; this.bricks.clear(); this.off.clear();
    for (const b of this.birds) b.b.root.removeFromParent(); this.birds = []; this.spin = this.nagged = 0; this.hold(undefined);
  }
  /** Boxes taken, bricks on the road, what the player holds. */
  sync(s: ItemState | undefined, mine?: Item) {
    if (!this.c) return; this.off = new Set(s?.off); const L = new Set(s?.bricks.map(b => b.n));
    for (const [n, g] of this.bricks) if (!L.has(n)) { g.removeFromParent(); this.bricks.delete(n); }
    for (const b of s?.bricks ?? []) if (!this.bricks.has(b.n)) { const g = brick(); g.position.set(b.x, G.world.T.at(b.x, b.z), b.z); g.rotation.y = b.n * 1.7; this.root.add(g); this.bricks.set(b.n, g); }
    this.hold(mine);
  }
  private hold(i?: Item) {
    if (i === this.item) return; this.item = i; this.slot.style.display = i ? '' : 'none'; if (!i) return;
    this.slot.innerHTML = `<svg viewBox="0 0 48 48" aria-hidden="true">${ICON[i]}</svg><div><b>${ITEM_NAME[i]}</b><small>${G.input.label('sab')} to use</small></div>`; this.slot.classList.remove('pop'); void this.slot.offsetWidth; this.slot.classList.add('pop');
  }
  /** Plays out what the rules say just happened. */
  events(L: ItemEvent[] | undefined) {
    if (!this.c) return; const me = this.who.me, cur = G.veh.cur;
    for (const e of L ?? []) {
      const p = this.who.pos(e.id), near = p ? clamp(1 - p.distanceTo(G.player.p) / 60, 0, 1) : 0;
      if (e.k === 'get') { if (e.id === me) G.snd.ui('good'); }
      else if (e.k === 'spin') { if (e.id === me) { this.spin = SPIN_MS / 1000; G.snd.slip('squeak'); G.player.shake = Math.max(G.player.shake, .25); G.ui.banner('Wet brick', 'Red Square sends its regards.'); } else if (near > 0) G.snd.slip('squeak'); }
      else if (e.item === 'boost') { if (e.id === me && cur) { cur.speed = Math.min(cur.speed * 1.3 + 5, cur.kind === 'car' ? 33 : 21); G.snd.hero('launch'); G.player.shake = Math.max(G.player.shake, .12); } }
      else if (e.item === 'brick') { if (near > 0) G.snd.foot('land', .9); }
      else if (e.item === 'goose' && e.to) {
        if (p && this.make) { const b = this.make(); b.root.position.copy(p).y += 2; G.scene.add(b.root); this.birds.push({ b, from: b.root.position.clone(), to: e.to, t: 0, honk: 0 }); }
        if (e.to === me) { this.nagged = .9 + GOOSE_MS / 1000; G.ui.banner('Goose!', `${this.who.name(e.id)} sent it. It knows your name.`); } else if (e.id === me) G.ui.toast(`Goose sent after ${this.who.name(e.to)}`, 'note', 'Race');
      }
    }
  }
  /** The upward speed for something rolling at speed v that is at the lip of a ramp, or 0. */
  lip(x: number, z: number, yaw: number, v: number) {
    if (v < 5) return 0; for (const { r } of this.cols) { const dx = x - r.x, dz = z - r.z, s = Math.sin(r.yaw), c = Math.cos(r.yaw), a = dx * s + dz * c, b = dx * c - dz * s; if (Math.abs(b) < r.w / 2 + .3 && a > r.l / 2 - Math.max(.5, v * .05) && a < r.l / 2 + .4 && Math.cos(yaw - r.yaw) > .6) return clamp(v * r.h / r.l * 1.35, 2.5, 8.5); } return 0;
  }
  /** How steep the ramp under x, z is for something facing yaw, as a pitch. */
  tilt(x: number, z: number, yaw: number) { for (const { r } of this.cols) { const dx = x - r.x, dz = z - r.z, s = Math.sin(r.yaw), c = Math.cos(r.yaw); if (Math.abs(dx * c - dz * s) < r.w / 2 && Math.abs(dx * s + dz * c) < r.l / 2) return Math.atan2(r.h, r.l) * Math.cos(yaw - r.yaw); } return 0; }
  update(dt: number) {
    if (!this.c) return; const t = G.t, r = G.veh.cur;
    this.boxes.forEach((g, i) => { const on = !this.off.has(i), k = lerp(g.scale.x, on ? 1 : .001, damp(on ? 9 : 22, dt)); g.scale.setScalar(k); g.visible = k > .02; g.rotation.y = t * 1.3 + i; g.children[0].position.y = Math.sin(t * 2.2 + i) * .09; });
    if (this.spin > 0) { this.spin -= dt; if (r) { r.yaw += Math.PI * 4 / (SPIN_MS / 1000) * dt; r.speed *= 1 - damp(2.6, dt); if (this.spin <= 0) r.speed = Math.max(r.speed, 3); } }
    if (this.nagged > 0) { this.nagged -= dt; if (r && this.nagged < GOOSE_MS / 1000) { r.speed *= 1 - damp(.75, dt); G.player.shake = Math.max(G.player.shake, .05); } }
    for (const b of this.birds) {
      b.t += dt; const p = this.who.pos(b.to), R = b.b.root; if (!p) { b.t = 99; continue; } const fly = .9, up = 1.9 + Math.sin(t * 9) * .12, old = R.position.clone();
      if (b.t < fly) { const k = b.t / fly; R.position.lerpVectors(b.from, p, k * k * (3 - 2 * k)); R.position.y += up + Math.sin(k * Math.PI) * 3; } else R.position.lerp(new V3(p.x + Math.sin(t * 5) * .5, p.y + up, p.z + Math.cos(t * 5) * .5), damp(16, dt));
      const d = R.position.clone().sub(old); if (d.x * d.x + d.z * d.z > 1e-5) R.rotation.y = Math.atan2(d.x, d.z); flap(b.b, t);
      if ((b.honk -= dt) < 0) { b.honk = .42 + Math.random() * .3; const q = R.position.distanceTo(G.cam.position); if (q < 70) G.snd.honkAt(1 / (1 + q * .07)); }
    }
    this.birds = this.birds.filter(b => { const on = b.t < .9 + GOOSE_MS / 1000; if (!on) b.b.root.removeFromParent(); return on; });
  }
}
/** Both wings beat about the shoulder, with the outer half trailing behind. */
function flap(b: GooseBody, t: number) { const a = Math.sin(t * 17) * .9; for (const w of b.wings) { w.s.rotation.z = w.k * a; w.e.rotation.z = w.k * Math.sin(t * 17 - .9) * .6; w.s.visible = true; } b.neck.rotation.x = Math.sin(t * 17) * .1; }

let boxG: THREE.BufferGeometry | undefined, boxM: THREE.Material[] | undefined;
/** A see-through crate with a paw on every side. */
function box() {
  boxG ??= new THREE.BoxGeometry(.92, .92, .92); boxM ??= (() => {
    const cv = document.createElement('canvas'); cv.width = cv.height = 128; const x = cv.getContext('2d')!; x.fillStyle = 'rgba(75,46,131,.55)'; x.fillRect(0, 0, 128, 128); x.strokeStyle = '#e5a823'; x.lineWidth = 12; x.strokeRect(6, 6, 116, 116); x.fillStyle = '#fff'; x.beginPath(); x.ellipse(64, 80, 21, 17, 0, 0, 7); x.fill(); for (const [a, b] of [[37, 58], [54, 42], [75, 42], [92, 58]]) { x.beginPath(); x.ellipse(a, b, 8.500, 11, 0, 0, 7); x.fill(); }
    const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace; return [new THREE.MeshStandardMaterial({ map: tx, transparent: true, side: THREE.DoubleSide, emissive: '#ffffff', emissiveMap: tx, emissiveIntensity: .45, roughness: .25, depthWrite: false })];
  })();
  const g = new THREE.Group(), m = new THREE.Mesh(boxG, boxM[0]); m.rotation.set(.5, 0, .5); m.userData.shared = true; g.add(m); return g;
}
/** Plywood on a frame, painted with chevrons pointing up it. Its low edge is at -l/2. */
function wedge(r: Ramp) {
  const g = new THREE.Group(), w = r.w / 2, l = r.l / 2, cv = document.createElement('canvas'); cv.width = 128; cv.height = 256; const x = cv.getContext('2d')!; x.fillStyle = '#b98a55'; x.fillRect(0, 0, 128, 256); x.strokeStyle = 'rgba(80,50,25,.35)'; for (let i = 1; i < 4; i++) { x.beginPath(); x.moveTo(0, i * 64); x.lineTo(128, i * 64); x.stroke(); } x.strokeStyle = '#0055a2'; x.lineWidth = 20; for (let i = 0; i < 3; i++) { x.beginPath(); x.moveTo(20, 84 + i * 72); x.lineTo(64, 40 + i * 72); x.lineTo(108, 84 + i * 72); x.stroke(); }
  const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace; const top = new THREE.BufferGeometry(), len = Math.hypot(r.l, r.h); void len;
  top.setAttribute('position', new THREE.Float32BufferAttribute([w, .02, -l, -w, .02, -l, -w, r.h, l, w, r.h, l], 3)); top.setAttribute('uv', new THREE.Float32BufferAttribute([1, 0, 0, 0, 0, 1, 1, 1], 2)); top.setIndex([0, 1, 2, 0, 2, 3]); top.computeVertexNormals();
  const t = new THREE.Mesh(top, new THREE.MeshStandardMaterial({ map: tx, roughness: .8, side: THREE.DoubleSide })); t.castShadow = t.receiveShadow = true; g.add(t);
  const wood = new THREE.MeshStandardMaterial({ color: '#8a6238', roughness: .85, side: THREE.DoubleSide }), side = new THREE.BufferGeometry(); side.setAttribute('position', new THREE.Float32BufferAttribute([w, 0, -l, w, 0, l, w, r.h, l, -w, 0, -l, -w, r.h, l, -w, 0, l, -w, 0, l, -w, r.h, l, w, r.h, l, -w, 0, l, w, r.h, l, w, 0, l], 3)); side.computeVertexNormals(); const s = new THREE.Mesh(side, wood); s.castShadow = true; g.add(s); return g;
}
/** One red brick in a puddle. */
function brick() {
  const g = new THREE.Group(), p = new THREE.Mesh(new THREE.CircleGeometry(1.15, 22), new THREE.MeshStandardMaterial({ color: '#34506a', roughness: .04, metalness: .1, transparent: true, opacity: .62, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3 })); p.rotation.x = -Math.PI / 2; p.scale.set(1, .78, 1); p.position.y = .05; g.add(p);
  for (const [x, z, a] of [[0, 0, .2], [.34, .22, 1.2], [-.3, .18, -.5]]) { const b = new THREE.Mesh(new THREE.BoxGeometry(.42, .14, .2), new THREE.MeshStandardMaterial({ color: '#a5452f', roughness: .25 })); b.position.set(x, .1, z); b.rotation.y = a; b.castShadow = true; g.add(b); } return g;
}
