/** How people sit, stand, pedal, push and balance on small vehicles. Hands and feet are solved onto the real contact points of each model. */
import * as THREE from 'three';
import type { Person } from '../npc/chars';
import type { Baked } from '../core/assets';
import { aim, grip, lean, limb } from '../npc/pose';
export interface RideState { roll: number; lean: number; speed: number; pushing: number; air: number; trick: number; t: number; vy?: number; land?: number; pop?: number }
interface Fit { grip?: THREE.Vector3; pedL?: [number, number]; pedR?: [number, number]; ck?: [number, number]; deck: number; dx: number; seat?: THREE.Vector3 }
/** The crank turns at 0.4 of the wheel, so both are back at their start only after five turns of the wheel. */
export const WRAP = Math.PI * 10;
const fits = new Map<string, Fit>(), V = THREE.Vector3;
/** Reads contact points off the mesh once. */
export function fit(kind: string, b: Baked): Fit {
  let f = fits.get(kind); if (f) return f; const p = b.g.attributes.position, w = b.g.attributes.aB, mean = (t: (x: number, y: number, z: number, w: number) => boolean) => { const s = new V(); let n = 0; for (let i = 0; i < p.count; i++) if (t(p.getX(i), p.getY(i), p.getZ(i), w.getW(i))) { s.x += p.getX(i); s.y += p.getY(i); s.z += p.getZ(i); n++; } return n ? s.divideScalar(n) : s; };
  const top = b.size.y, half = b.size.x / 2;
  if (kind === 'bike') { const l = mean((x, _y, _z, c) => c > .9 && x > .1), r = mean((x, _y, _z, c) => c > .9 && x < -.1), g = mean(x => x > half * .93); f = { deck: 0, dx: 0, grip: new V(half * .95, g.y, g.z - .02), pedL: [l.y - b.ax![4], l.z - b.ax![3]], pedR: [r.y - b.ax![4], r.z - b.ax![3]], ck: [b.ax![4], b.ax![3]], seat: mean((x, y, z) => y > top * .9 && z < .05 && Math.abs(x) < .1) }; }
  else if (kind === 'scooter') { const g = mean((_x, y) => y > top * .955), bar = mean((x, y) => y > .8 && Math.abs(x) > half * .75); let d = 0, dx = 0, n = 0; for (let i = 0; i < p.count; i++) if (Math.abs(p.getZ(i)) < .2 && p.getY(i) < .3) { d = Math.max(d, p.getY(i)); } for (let i = 0; i < p.count; i++) if (Math.abs(p.getZ(i)) < .2 && p.getY(i) > d - .03 && p.getY(i) < .3) { dx += p.getX(i); n++; } f = { deck: d, dx: n ? dx / n : 0, grip: new V(half * .78, bar.y, (bar.z + g.z) / 2) }; }
  else { let d = 0; for (let i = 0; i < p.count; i++) if (Math.abs(p.getZ(i)) < .15) d = Math.max(d, p.getY(i)); f = { deck: d, dx: 0 }; }
  fits.set(kind, f); return f;
}
const T = new V(), P = new V(), side = new V(), q0 = new THREE.Quaternion(), q1 = new THREE.Quaternion(), E = new THREE.Euler(), mix = (a: number, b: number, t: number) => a + (b - a) * t, ss = (t: number) => t * t * (3 - 2 * t);
/** The mixer skips bones whose clip value did not change, so last frame's offsets are removed before new ones are added. */
const memo = new WeakMap<THREE.Object3D, { base: THREE.Quaternion; posed: THREE.Quaternion }>();
function unpose(pr: Person) { for (const k in pr.bones) { const b = pr.bones[k], m = memo.get(b); if (!m) memo.set(b, { base: b.quaternion.clone(), posed: new THREE.Quaternion(9, 9, 9, 9) }); else { if (b.quaternion.equals(m.posed)) b.quaternion.copy(m.base); m.base.copy(b.quaternion); } } }
/** Gives the skeleton back to the clips when the rider gets off. */
export function endPose(pr: Person) { unpose(pr); for (const k in pr.bones) memo.delete(pr.bones[k]); }
/** Bends the arms on top of whatever clip is playing. f gets the bones. Undo with endPose. */
export function armPose(pr: Person, f: (B: Person['bones']) => void) { unpose(pr); pr.root.updateWorldMatrix(true, true); f(pr.bones); for (const b in pr.bones) memo.get(pr.bones[b])!.posed.copy(pr.bones[b].quaternion); }
/** Both hands under a tray in front of the chest. */
export function holdTray(pr: Person) {
  armPose(pr, B => { const r = pr.root, y = r.rotation.y, h = pr.look.h ?? 1, f = new V(Math.sin(y), 0, Math.cos(y)), l = new V(f.z, 0, -f.x); for (const [s, m] of [['l', 1], ['r', -1]] as const) limb(B['upperarm_' + s], B['lowerarm_' + s], B['hand_' + s], r.position.clone().addScaledVector(f, .36).addScaledVector(l, m * .19).setY(r.position.y + 1.07 * h), new V(0, -1, 0).addScaledVector(l, m * .5).addScaledVector(f, -.4)); });
}
/** One or more backflips in a single jump, on foot or on wheels. a is the angle turned, n the number finished since leaving the ground. */
export class Flip {
  on = false; a = 0; n = 0; private t = 0; private dur = 1; private want = 0;
  /** Remembers a press for a moment, so the two keys need not land on the same frame. */
  ask(pressed: boolean, dt: number) { this.want = pressed ? .16 : this.want - dt; return this.want > 0; }
  /** vy: upward speed, h: height over the ground, gr: gravity. Refuses when there is no time left to come round. */
  start(vy: number, h: number, gr: number) { const t = (vy + Math.sqrt(Math.max(0, vy * vy + 2 * gr * Math.max(0, h)))) / gr; if (this.on || t < .42) return false; this.on = true; this.t = this.a = this.want = 0; this.dur = Math.min(.95, t * .93); return true; }
  /** Landing early hurries the last part, so nobody stands on their head. */
  step(dt: number, ground: boolean) { if (!this.on) return; this.t += dt * (ground ? 5 : 1); const k = Math.min(1, this.t / this.dur); this.a = mix(k, ss(k), .6) * Math.PI * 2; if (k === 1) { this.on = false; this.a = 0; this.n++; } }
  reset() { this.on = false; this.a = this.n = this.want = 0; }
  /** Turns an upright object about a point y above its base. */
  apply(o: THREE.Object3D, y: number) { P.set(0, y, 0).applyQuaternion(o.quaternion); o.position.add(P); o.rotation.x -= this.a; P.set(0, y, 0).applyQuaternion(o.quaternion); o.position.sub(P); }
}
/** Knees to chest in the middle of a flip on foot. */
export function tuck(pr: Person, a: number) {
  unpose(pr); const k = Math.min(1, Math.sin(a / 2) * 1.3); pr.root.updateWorldMatrix(true, true); lean(pr, 'spine_01', .35 * k); lean(pr, 'spine_02', .25 * k); lean(pr, 'Head', .2 * k);
  for (const s of ['l', 'r']) { lean(pr, 'thigh_' + s, -1.7 * k); lean(pr, 'calf_' + s, 1.9 * k); lean(pr, 'upperarm_' + s, -.5 * k); }
  for (const b in pr.bones) memo.get(pr.bones[b])!.posed.copy(pr.bones[b].quaternion);
}
const wn = new V(), wa = new V(), wp = new V(), wq = new THREE.Quaternion(), wf = { l: new V(), r: new V() }, wr = { l: new THREE.Quaternion(), r: new THREE.Quaternion() };
/** Running along a wall: the body leans out over its feet and the sprint's own footfalls are laid onto the wall. side 1: wall on the left. n: out of the wall. d: distance from the root to the wall. */
export function wallPose(pr: Person, side_: number, k: number, n: THREE.Vector3, d?: number) {
  unpose(pr); const B = pr.bones, root = pr.root, y0 = root.position.y, e = ss(k), tilt = .4 * e; root.updateWorldMatrix(true, true); wn.copy(n);
  for (const s of ['l', 'r'] as const) { B['foot_' + s].getWorldPosition(wf[s]).sub(root.position); B['foot_' + s].getWorldQuaternion(wr[s]); }
  wa.set(Math.sin(root.rotation.y), 0, Math.cos(root.rotation.y)); wq.setFromAxisAngle(wa, side_ * tilt); root.quaternion.premultiply(wq); const out = d === undefined ? 0 : .3 - d; root.position.addScaledVector(wn, out * e * .6); root.updateWorldMatrix(true, true);
  lean(pr, 'spine_01', .1 * e, 0, -side_ * .16 * e); lean(pr, 'Head', -.04 * e, 0, -side_ * .24 * e);
  if (d !== undefined) for (const [s, m] of [['l', 1], ['r', -1]] as const) { const f = wf[s], fwd = f.dot(wa), lift = Math.max(0, f.y - .1); wp.copy(root.position).addScaledVector(wa, fwd * .95); wp.addScaledVector(wn, -(d + out * e * .6) + .1 + lift * .75); wp.y = y0 + .3 + (m === side_ ? .16 : 0) + lift * .3; B['foot_' + s].getWorldPosition(P); wp.lerp(P, 1 - e);
    limb(B['thigh_' + s], B['calf_' + s], B['foot_' + s], wp, T.copy(wa).addScaledVector(wn, .35), side.set(1, 0, 0).applyQuaternion(root.getWorldQuaternion(q1))); wq.setFromAxisAngle(wa, side_ * 1.15 * e); q0.copy(wq).multiply(wr[s]); B['calf_' + s].getWorldQuaternion(q1); B['foot_' + s].quaternion.copy(q1.invert().multiply(q0)); B['foot_' + s].updateWorldMatrix(false, true); }
  for (const b in B) memo.get(B[b])!.posed.copy(B[b].quaternion);
}
/** Puts a bike or scooter on a wall with its wheels against it. side 1: wall on the left, d: distance to it, k: how far into the pose. */
export function wallSeat(g: THREE.Object3D, side_: number, k: number, n: THREE.Vector3, d: number) { const e = ss(Math.min(1, k)); g.rotation.z += side_ * 1.25 * e; g.position.addScaledVector(n, -(d - .03) * e); g.position.y += .7 * e; }
/** How far the tail is kicked down after an ollie starts, in radians. */
export const pop = (air: number) => air > 0 && air < .34 ? .55 * Math.sin((air / .34) ** .7 * Math.PI) : 0;
/** Call after the mixer has updated. g is the vehicle's object in the scene. */
export function ridePose(pr: Person, kind: string, b: Baked, g: THREE.Object3D, s: RideState) {
  unpose(pr); const f = fit(kind, b), B = pr.bones, it = pr.inner, root = pr.root, sc = it.scale.y; g.updateWorldMatrix(true, false); root.position.copy(g.position); root.quaternion.copy(g.quaternion); it.rotation.set(0, 0, 0); it.position.set(0, 0, 0); root.updateWorldMatrix(true, true);
  const gq = g.getWorldQuaternion(new THREE.Quaternion()), W = (x: number, y: number, z: number) => g.localToWorld(T.set(x, y, z)), D = (x: number, y: number, z: number) => P.set(x, y, z).applyQuaternion(gq), flat = { l: B.foot_l.getWorldQuaternion(new THREE.Quaternion()), r: B.foot_r.getWorldQuaternion(new THREE.Quaternion()) }, rootInv = root.getWorldQuaternion(new THREE.Quaternion()).invert();
  const foot = (k: 'l' | 'r', x: number, y: number, z: number, yaw: number, pitch: number, kx: number, kz: number) => { limb(B['thigh_' + k], B['calf_' + k], B['foot_' + k], W(x, y + .075, z), D(kx, .1, kz), side.set(1, 0, 0).applyQuaternion(it.getWorldQuaternion(q1))); q0.copy(rootInv).multiply(flat[k]); q1.setFromEuler(E.set(pitch, yaw, 0, 'YXZ')); const w = gq.clone().multiply(q1).multiply(q0); B['calf_' + k].getWorldQuaternion(q0); B['foot_' + k].quaternion.copy(q0.invert().multiply(w)); B['foot_' + k].updateWorldMatrix(false, true); };
  const hand = (k: 'l' | 'r', x: number, y: number, z: number, px: number, py: number, pz: number, ax: number, ay: number, az: number, gr = 1) => { const m = k === 'l' ? 1 : -1; limb(B['upperarm_' + k], B['lowerarm_' + k], B['hand_' + k], W(x, y, z), D(px * m, py, pz)); aim(B['hand_' + k], B['middle_01_' + k], D(ax * m, ay, az)); if (gr) grip(pr, k, gr); };
  if (kind === 'bike') {
    const wob = Math.sin(s.roll * .4) * .012; it.position.set(wob, f.seat!.y + .1 - .95 * sc, f.seat!.z + .03); root.updateWorldMatrix(false, true);
    lean(pr, 'spine_01', .3, 0, wob * 2); lean(pr, 'spine_02', .2); lean(pr, 'spine_03', .12); lean(pr, 'neck_01', -.22); lean(pr, 'Head', -.24);
    const a = s.roll * .4, cs = Math.cos(a), sn = Math.sin(a), ped = (p: [number, number]): [number, number] => [f.ck![0] + p[0] * cs - p[1] * sn, f.ck![1] + p[0] * sn + p[1] * cs];
    for (const [k, m, pd] of [['l', 1, f.pedL!], ['r', -1, f.pedR!]] as const) { const [y, z] = ped(pd), up = (y - f.ck![0]) / .15; foot(k, m * .12, y + .035, z - .11, 0, .12 - up * .16, m * .12, 1); }
    hand('l', f.grip!.x, f.grip!.y + .055, f.grip!.z - .07, .8, -.5, -.45, -.05, -.35, 1); hand('r', -f.grip!.x, f.grip!.y + .055, f.grip!.z - .07, .8, -.5, -.45, -.05, -.35, 1);
  } else if (kind === 'scooter') {
    const br = Math.sin(s.t * 1.7) * .006, cr = .05 + Math.min(.05, s.speed * .008); it.position.set(f.dx * .5 - s.lean * .05, f.deck - cr + br, -.16); it.rotation.y = -.28; root.updateWorldMatrix(false, true);
    lean(pr, 'spine_01', .1 + s.speed * .008, .12); lean(pr, 'spine_02', .06, .1); lean(pr, 'neck_01', -.06, .06); lean(pr, 'Head', -.06, .05);
    foot('l', f.dx + .045, f.deck, .08, .16, 0, .42, 1); foot('r', f.dx - .045, f.deck, -.27, -.6, 0, -.6, 1);
    const st = -s.lean * .25; hand('l', f.grip!.x, f.grip!.y + .045, f.grip!.z - .085 + st * .1, .75, -.75, -.35, -.05, -.3, 1); hand('r', -f.grip!.x, f.grip!.y + .045, f.grip!.z - .085 - st * .1, .75, -.75, -.35, -.05, -.3, 1);
  } else {
    const vy = s.vy ?? -5, up = s.air > 0 ? ss(Math.min(1, s.air / .13)) : 0, turn = (s.trick % 6.2832) / 6.2832, spin = Math.sin(turn * Math.PI) ** .6, hit = Math.sin((s.land ?? 0) ** 1.5 * Math.PI) * .16, kick = s.pop ?? 0, al = Math.abs(s.lean), quick = Math.min(1, s.speed / 9);
    const ph = s.pushing > 0 && !up ? s.pushing % 1 : 0, pu = ph > 0 ? ss(Math.min(1, Math.min(ph, 1 - ph) / .16)) : 0;
    // cr: how far the hips drop. Knees come up to the chest at the top of a jump, and the legs reach down again before landing
    const tuck = up * Math.max(.1 + .17 * (1 - Math.min(1, Math.abs(vy) / 4.5)), spin * .26), lift = up * spin * .2, cr = mix(.07 + quick * .07 + al * .22, .13, pu) + hit + tuck, yaw = mix(1.02, .12, pu), bend = cr * (1 - pu);
    it.rotation.y = yaw; it.position.set(s.lean * -.1 - bend * .16, f.deck - cr + up * .03, mix(-.02, .1, pu)); root.updateWorldMatrix(false, true);
    lean(pr, 'pelvis', bend * .55 + pu * .16); lean(pr, 'spine_01', .04 + pu * .2 + bend * .25, -yaw * .12, -s.lean * .25); lean(pr, 'spine_02', .03 + pu * .12 + bend * .2, -yaw * .16); lean(pr, 'neck_01', -bend * .35 - pu * .18, -yaw * .28); lean(pr, 'Head', -.03 - bend * .3 - pu * .2, -yaw * .38);
    foot('l', 0, f.deck + lift + Math.sin(kick) * .21, .2, mix(.95, .12, pu), -kick * .5, mix(.8, .12, pu), mix(.6, 1, pu));
    let x = 0, y = f.deck + lift - Math.sin(kick) * .1, z = -.22, pt = 0; if (ph > 0) { const ax = -.2, a = .26, b = -.6; if (ph < .24) { const k = ss(ph / .24); x = ax * k; y = mix(f.deck, 0, k) + Math.sin(k * Math.PI) * .07; z = mix(-.22, a, k); } else if (ph < .62) { const k = (ph - .24) / .38; x = ax; z = mix(a, b, k); pt = Math.max(0, k - .45) * 1.5; y = Math.sin(pt) * .1; } else { const k = ss((ph - .62) / .38); x = ax * (1 - k); y = mix(.073, f.deck, k) + Math.sin(k * Math.PI) * .16; z = mix(b, -.22, k); pt = .83 * (1 - k); } }
    foot('r', x, y, z, mix(1.3, .08, pu), pt, mix(.95, -.12, pu), mix(.1, 1, pu));
    // arms hang loose and low, open up for balance when fast, turning or airborne, and swing against the pushing leg
    const open = Math.min(1, quick * .3 + al * 1.4 + up * .8 + hit * 3), sw = Math.sin(s.t * 1.9) * .012, sh = it.position.y - f.deck, st = Math.sin((ph - .08) * 6.2832) * pu;
    hand('l', mix(mix(.2, .24, open), .3, pu), .88 + sh * .9 + open * .22 + sw + pu * .04, mix(mix(.3, .52, open), .16 - st * .3, pu), .5, -.6, -.5, .05, mix(-1, -.35, open), mix(.35, 1, open), .25);
    hand('r', mix(mix(.06, -.02, open), -.3, pu), .88 + sh * .9 + open * .2 - sw + pu * .04, mix(mix(-.32, -.54, open), .1 + st * .3, pu), .5, -.6, mix(-.4, -.5, pu), -.05, mix(-1, -.4, open), mix(-.3, -1, open) * (1 - pu) + pu * .4, .25);
  }
  for (const k in B) memo.get(B[k])!.posed.copy(B[k].quaternion);
}
