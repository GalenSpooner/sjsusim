/** ODM gear: two hooks on Q and E, gas on Space, a sword swing on the left button, fresh blades on R. The same gear flies over the sea and, once earned, over campus. */
import * as THREE from 'three';
import { G, angDiff, clamp, damp } from '../core/ctx';
import { gltf } from '../core/assets';

const V = THREE.Vector3;
/** A point a hook holds on to. It is a function because giants move. */
export type Anchor = () => THREE.Vector3;
/** The place the gear is used in: what a hook can catch, and how a body moves through it. */
export interface Field {
  range: number; top: number;
  cast(from: THREE.Vector3, dir: THREE.Vector3, max: number): Anchor | null;
  /** Moves the player by d, correcting v where something is in the way. True when standing on something. */
  move(d: THREE.Vector3, v: THREE.Vector3): boolean;
}

const steel = () => new THREE.MeshStandardMaterial({ color: '#d9dde4', metalness: .85, roughness: .22 }), gold = () => new THREE.MeshStandardMaterial({ color: '#e5a823', roughness: .35, metalness: .7 });
function box(m: THREE.Material, w: number, h: number, d: number, x = 0, y = 0, z = 0) { const q = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); q.position.set(x, y, z); q.castShadow = true; return q; }
/** The blade: a CC0 low poly sword (see tools/models.json), cloned for each hand. Its tip points down -Z and the grip sits near z = 0.1. */
let blade: Promise<THREE.Object3D> | null = null;
const BLADE = .62;
function sword() { const g = new THREE.Group(); g.matrixAutoUpdate = false; blade ??= gltf.loadAsync('assets/models/blade.glb').then(f => { f.scene.traverse(o => { const m = o as THREE.Mesh; if (m.isMesh) { m.castShadow = true; m.frustumCulled = false; } }); f.scene.scale.setScalar(BLADE); f.scene.position.z = -.1 * BLADE; return f.scene; }); void blade.then(b => g.add(b.clone())); return g; }
/** Hip units: a purple casing on each side with a gas canister, a grapple launcher pointing forward and spare blades, joined by a belt. Built around the pelvis bone. */
function pack() {
  const g = new THREE.Group(), cas = new THREE.MeshStandardMaterial({ color: '#0055a2', roughness: .45, metalness: .3 }), st = steel(), au = gold(), blk = new THREE.MeshStandardMaterial({ color: '#17131f', roughness: .7 });
  const cyl = (m: THREE.Material, r: number, l: number, x: number, y: number, z: number) => { const q = new THREE.Mesh(new THREE.CylinderGeometry(r, r, l, 14), m); q.rotation.x = Math.PI / 2; q.position.set(x, y, z); q.castShadow = true; return q; };
  const belt = new THREE.Mesh(new THREE.TorusGeometry(.19, .02, 8, 28), blk); belt.rotation.x = Math.PI / 2; belt.scale.set(1, .85, 1); belt.position.y = .1; g.add(belt);
  for (const s of [1, -1]) {
    const unit = box(cas, .085, .15, .22, s * .2, .06, .02); g.add(unit, box(au, .09, .02, .2, s * .2, .14, .02), cyl(st, .036, .24, s * .2, .0, -.04), cyl(st, .02, .22, s * .2, .07, .2), cyl(au, .026, .03, s * .2, .07, .32), box(blk, .1, .03, .08, s * .15, .16, .02));
    for (let i = 0; i < 3; i++) g.add(box(st, .008, .2, .03, s * (.06 + i * .02), -.08, -.15));
  }
  return g;
}
const cable = () => { const m = new THREE.Mesh(new THREE.CylinderGeometry(.025, .025, 1, 5, 1, true).translate(0, .5, 0), new THREE.MeshBasicMaterial({ color: '#15101f' })); m.frustumCulled = false; m.visible = false; return m; };

export class Gear {
  worn = false; flying = false; v = new V(); gas = 100; blades = 8; /** Seconds left in the current swing. */ swing = 0; private reload = 0; /** Out of gas: the burners stay off until a little has come back. */ private dry = false;
  private hooks: (Anchor | null)[] = [null, null]; private was = [false, false]; private tap = [0, 0]; private side = [false, false];
  private pk = pack(); private swords = [sword(), sword()]; private lines = [cable(), cable()]; private cross: HTMLElement; private range: HTMLElement; private fov = 62;
  constructor() {
    G.scene.add(this.pk, ...this.swords, ...this.lines); this.show(false);
    this.cross = document.createElement('div'); this.cross.className = 'odmx'; this.range = document.createElement('span'); this.cross.append(this.range); this.cross.hidden = true; document.querySelector('#ui')!.append(this.cross);
  }
  show(on: boolean) { this.worn = on; this.pk.visible = on; this.swords.forEach(s => s.visible = on); if (!on) { this.land(); this.lines.forEach(l => l.visible = false); if (this.cross) this.cross.hidden = true; } }
  reloadNow() { if (this.reload <= 0) { this.reload = 1; G.snd.ui('click'); } }
  refill() { this.gas = 100; this.blades = 8; this.reload = 0; this.swing = 0; }
  /** Puts the player in the air under the gear's control. */
  takeoff(v: THREE.Vector3) { const P = G.player; this.flying = true; this.v.copy(v); P.mode = 'busy'; P.v.set(0, 0, 0); P.fall = 0; P.col.setEnabled(true); G.cam.getWorldDirection(this.tmp); P.cy = Math.atan2(-this.tmp.x, -this.tmp.z); }
  land() { this.hooks = [null, null]; if (!this.flying) return; this.flying = false; const P = G.player; P.mode = 'foot'; P.v.set(this.v.x * .3, 0, this.v.z * .3); P.person.root.rotation.set(0, P.yaw, 0); G.cam.fov = 62; G.cam.updateProjectionMatrix(); }
  private tmp = new V();
  private aim(field: Field, spread: number) {
    const c = G.cam, d = c.getWorldDirection(new V()); d.applyAxisAngle(new V(0, 1, 0), spread); const from = c.position.clone(), skip = Math.max(0, G.player.p.clone().sub(from).dot(d)); from.addScaledVector(d, skip);
    const a = field.cast(from, d, field.range + 6); return a && a().distanceTo(G.player.p) <= field.range + 6 ? a : null;
  }
  update(dt: number, field: Field) {
    if (!this.worn) return; const I = G.input, P = G.player, live = I.enabled && !G.ui.blocking, keys = [I.keys.sab, I.keys.use];
    this.swing = Math.max(0, this.swing - dt); if (this.reload > 0 && (this.reload -= dt) <= 0) this.blades = 8;
    keys.forEach((k, i) => {
      const down = live && (I.down.has(k) || (I.pad.on && (i ? I.pad.rt : I.pad.lt) > .5));
      if (down && !this.was[i]) { const a = this.aim(field, i ? -.02 : .02); if (a) { this.hooks[i] = a; G.snd.ui('click'); G.snd.roy('pop'); if (!this.flying) this.takeoff(P.v.clone().setY(7)); } }
      if (!down) this.hooks[i] = null; this.was[i] = down;
    });
    if (live && I.consume('sense') && this.blades < 8 && this.reload <= 0) { this.reload = 1; G.snd.ui('click'); }
    if (live && I.click && this.swing <= 0 && this.reload <= 0) { if (this.blades > 0) { this.blades--; this.swing = .45; G.snd.hero('whoosh'); P.person.once('Punch_Jab', .45, 1.6); } else G.snd.ui('click'); }
    if (this.flying) this.fly(dt, field, live);
    this.dress(); this.hud(field);
  }
  private fly(dt: number, field: Field, live: boolean) {
    const I = G.input, P = G.player, v = this.v, look = G.cam.getWorldDirection(new V()), ax = live ? I.axis() : { x: 0, y: 0 }, fwd = new V(look.x, 0, look.z).normalize(), right = new V(-fwd.z, 0, fwd.x);
    let pulled = 0; const pull = new V();
    for (const a of this.hooks) if (a) { const d = a().sub(P.p).setY(a().y - P.p.y - 1), l = d.length(); d.divideScalar(l || 1); if (l > 3) pull.add(d); const out = v.dot(d); if (out < 0) v.addScaledVector(d, -out * Math.min(1, dt * 9)); pulled++; }
    if (pulled && pull.lengthSq() > .01) v.addScaledVector(pull.normalize(), (ax.y > .3 ? 56 : 42) * dt);
    if (this.gas <= 0) this.dry = true; else if (this.gas > 12) this.dry = false; const boost = live && I.held('jump') && !this.dry;
    if (boost) { const d = pulled ? look.clone().add(pull).normalize() : look; v.addScaledVector(d, 30 * dt); v.y += 14 * dt; this.gas = Math.max(0, this.gas - 8 * dt); } else this.gas = Math.min(100, this.gas + 11 * dt);
    v.addScaledVector(right, ax.x * (pulled ? 24 : 11) * dt); if (!pulled) v.addScaledVector(fwd, ax.y * 9 * dt); else if (ax.y < -.3) v.multiplyScalar(Math.exp(-1.6 * dt));
    // a second tap on a strafe key is a gas dash
    [ax.x < -.5, ax.x > .5].forEach((d, i) => { if (d && !this.side[i]) { if (G.t - this.tap[i] < .28 && this.gas > 6) { v.addScaledVector(right, i ? 20 : -20); this.gas -= 6; G.snd.hero('whoosh'); } this.tap[i] = G.t; } this.side[i] = d; });
    v.y -= (pulled ? 9 : 19) * dt; v.multiplyScalar(Math.exp(-(pulled ? .28 : .18) * dt)); const sp = v.length(); if (sp > field.top) v.multiplyScalar(field.top / sp);
    const ground = field.move(v.clone().multiplyScalar(dt), v);
    const flat = Math.hypot(v.x, v.z); if (flat > 2) P.yaw += angDiff(P.yaw, Math.atan2(v.x, v.z)) * damp(10, dt);
    const r = P.person.root; r.position.copy(P.p); r.rotation.set(clamp(flat * .016 - v.y * .012, -.5, .9), P.yaw + (this.swing > 0 ? (1 - this.swing / .45) * Math.PI * 2 : 0), 0, 'YXZ'); if (this.swing <= 0) P.person.play(pulled || boost ? 'Jump_Loop' : 'Emote_Glide', .2);
    if (ground && !pulled && !boost && v.y <= 1) this.land();
  }
  /** Hangs the pack, blades and cables on the body as it stands this frame. */
  private dress() {
    const P = G.player, B = P.person.bones, q = new THREE.Quaternion(); P.person.root.updateMatrixWorld(true);
    B.pelvis.getWorldPosition(this.pk.position); P.person.root.getWorldQuaternion(q); this.pk.quaternion.copy(q);
    ['r', 'l'].forEach((s, i) => {
      const hand = B['hand_' + s], fing = B['middle_01_' + s], inv = hand.matrixWorld.clone().invert(), at = fing.getWorldPosition(new V()).applyMatrix4(inv), dir = (new V(0, -1, .2)).normalize();
      // the grip closes round the hilt; the blade carries on along the forearm, swung toward the thumb and a little forward when slashing
      const q = new THREE.Quaternion().setFromUnitVectors(new V(0, 0, -1), dir).premultiply(new THREE.Quaternion().setFromAxisAngle(new V(1, 0, 0), this.swing > 0 ? .5 : .15));
      this.swords[i].matrix.copy(hand.matrixWorld).multiply(new THREE.Matrix4().compose(at.clone().multiplyScalar(.45), q, new V(1, 1, 1))); this.swords[i].matrixWorldNeedsUpdate = true;
    });
    this.lines.forEach((l, i) => { const a = this.hooks[i]; l.visible = !!a; if (!a) return; const from = this.pk.localToWorld(new V(i ? -.27 : .27, -.1, .2)), d = a().sub(from), n = d.length(); l.position.copy(from); l.scale.set(1, n, 1); l.quaternion.setFromUnitVectors(new V(0, 1, 0), d.divideScalar(n || 1)); });
  }
  private hud(field: Field) {
    this.cross.hidden = G.ui.blocking || G.game.scene; if (this.cross.hidden) return; const a = (this.fov += 1) % 4 ? undefined : this.aim(field, 0);
    if (a !== undefined) { this.cross.classList.toggle('in', !!a); this.range.textContent = a ? `${Math.round(a().distanceTo(G.player.p) * 3.281)} ft` : ''; }
  }
  /** Follows from behind, looking where the hooks will go. Returns false on foot. */
  camera(dt: number) {
    if (!this.flying) return false; const P = G.player, l = G.input.look(), c = G.cam; if (!G.ui.blocking) { P.cy -= l.x; P.cp = clamp(P.cp + l.y, -1.2, 1.2); }
    const cp = Math.cos(P.cp), back = new V(Math.sin(P.cy) * cp, Math.sin(P.cp), Math.cos(P.cy) * cp), head = P.p.clone().add(new V(0, 1.6, 0)); let d = 6.2;
    const hit = G.phys.castRay(new G.R.Ray(head, back), d, true, undefined, undefined, P.col); if (hit) d = Math.max(1.2, hit.timeOfImpact - .3);
    c.position.copy(head).addScaledVector(back, d); c.position.x += Math.cos(P.cy) * .7; c.position.z -= Math.sin(P.cy) * .7; c.up.set(0, 1, 0); c.lookAt(c.position.clone().addScaledVector(back, -10));
    const fov = 62 + clamp((this.v.length() - 15) * .55, 0, 20); c.fov += (fov - c.fov) * damp(5, dt); c.updateProjectionMatrix(); c.updateMatrixWorld(); return true;
  }
}
