/** Skateboarding, written from scratch: controls, the rider's pose and the board's tricks.
 * Stance: the rider stands side-on, feet over the two truck bolts, toes pointing across the board. Regular rides left foot forward, goofy right foot forward.
 * Pushing: the back foot steps off on the toe side, pushes back along the ground and returns to the tail while the front foot turns to point forward.
 * Ollie: hold jump to crouch, let go to pop. In the air, E kickflips, Q heelflips, R pop shove-its, E with sprint does a 360 flip; land a trick unfinished and you bail. */
import * as THREE from 'three';
import type { Person } from '../npc/chars';
import type { Baked } from '../core/assets';
import { G, clamp, damp, emit, lerp } from '../core/ctx';
import { aim, grip, lean, limb } from '../npc/pose';
import { fit, keepPose, unpose, type RideState } from './ride';
import type { Ride } from './vehicles';

const V3 = THREE.Vector3, TAU = Math.PI * 2, mix = (a: number, b: number, t: number) => a + (b - a) * t, ss = (t: number) => t * t * (3 - 2 * t);
const T = new V3(), P = new V3(), S = new V3(), q0 = new THREE.Quaternion(), q1 = new THREE.Quaternion(), E = new THREE.Euler();
/** Trick names by number, as sent to other players. */
export const TRICKS = ['', 'Kickflip', 'Heelflip', 'Pop shove-it', '360 flip'] as const;
const DUR = [0, .4, .4, .36, .5];
/** Where the feet stand along the board, in metres from its middle. */
const NOSE = .2, TAIL = -.21;

/** The board's own turn under the rider: kickflips roll it along its length, shove-its turn it flat. */
export function boardTrick(m: THREE.Object3D, s: RideState) {
  const p = s.tp ?? 0, k = s.tk ?? 0, F = s.goofy ? 1 : -1, d = .09, roll = k === 1 || k === 4 ? -F * p * TAU : k === 2 ? F * p * TAU : 0, spin = k === 3 ? p * Math.PI : k === 4 ? p * TAU : 0, rise = k ? Math.sin(p * Math.PI) * .14 : 0;
  m.rotation.set(-(s.pop ?? 0), spin, roll, 'YXZ'); m.position.set(Math.sin(roll) * d, d - Math.cos(roll) * d + rise, 0);
}

/** Poses a rider on a skateboard. g is the board's group; call after the mixer has run. */
export function skatePose(pr: Person, b: Baked, g: THREE.Object3D, s: RideState) {
  unpose(pr); const f = fit('board', b), B = pr.bones, it = pr.inner, root = pr.root, sc = it.scale.y, F = s.goofy ? 1 : -1, fr = s.goofy ? 'r' : 'l', bk = s.goofy ? 'l' : 'r';
  g.updateWorldMatrix(true, false); root.position.copy(g.position); root.quaternion.copy(g.quaternion); it.rotation.set(0, 0, 0); it.position.set(0, 0, 0); root.updateWorldMatrix(true, true);
  const gq = g.getWorldQuaternion(new THREE.Quaternion()), W = (x: number, y: number, z: number) => g.localToWorld(T.set(x, y, z)), D = (x: number, y: number, z: number) => P.set(x, y, z).normalize().applyQuaternion(gq);
  const flat = { l: B.foot_l.getWorldQuaternion(new THREE.Quaternion()), r: B.foot_r.getWorldQuaternion(new THREE.Quaternion()) }, rootInv = root.getWorldQuaternion(new THREE.Quaternion()).invert();
  // the foot keeps its resting shape, turned by yaw in the board's frame (0: toes to the nose) and tipped by pitch
  const foot = (k: 'l' | 'r', x: number, y: number, z: number, yaw: number, pitch: number, pole: THREE.Vector3) => { limb(B['thigh_' + k], B['calf_' + k], B['foot_' + k], W(x, y + .075, z), pole.clone(), S.set(1, 0, 0).applyQuaternion(it.getWorldQuaternion(q1))); q0.copy(rootInv).multiply(flat[k]); q1.setFromEuler(E.set(pitch, yaw, 0, 'YXZ')); const w = gq.clone().multiply(q1).multiply(q0); B['calf_' + k].getWorldQuaternion(q0); B['foot_' + k].quaternion.copy(q0.invert().multiply(w)); B['foot_' + k].updateWorldMatrix(false, true); };

  const up = s.air > 0 ? ss(Math.min(1, s.air / .12)) : 0, vy = s.vy ?? -5, tp = s.tk ? Math.sin((s.tp ?? 0) * Math.PI) : 0, hit = Math.sin(Math.min(1, s.land ?? 0) ** 1.5 * Math.PI) * .13, kick = s.pop ?? 0, carve = Math.abs(s.lean), quick = Math.min(1, s.speed / 9);
  const ph = s.pushing > 0 && !up ? s.pushing % 1 : 0, pu = ph > 0 ? ss(Math.min(1, Math.min(ph, 1 - ph) / .15)) : 0;
  // knees: a little bent always, more when fast, carving, braking, crouching for a pop, landing, and pulled up at the top of a jump
  const tuck = up * Math.max(.1 + .16 * (1 - Math.min(1, Math.abs(vy) / 4.5)), tp * .3), bend = .1 + quick * .04 + carve * .16 + (s.crouch ?? 0) * .2 + (s.brake ?? 0) * .06 + hit + tuck, cr = bend * sc * (1 - pu * .45);
  const face = mix(F * Math.PI / 2, F * .3, pu); it.rotation.y = face;
  // the model's hips sit behind its origin, so the origin moves toward the toes to keep the hips over the board
  it.position.set(F * (.07 - .05 * bend) - s.lean * .09, f.deck - cr + up * .02, mix(-.01, NOSE - .03, pu)); root.updateWorldMatrix(false, true);
  // hips and shoulders side-on, the chest opens a little toward the nose, the head turns to look where the board goes
  const twist = -face; lean(pr, 'pelvis', bend * .3 + pu * .1); lean(pr, 'spine_01', .02 + bend * .15 + pu * .15, twist * .08, -s.lean * .22); lean(pr, 'spine_02', .01 + bend * .1 + pu * .08, twist * .1); lean(pr, 'spine_03', .02, twist * .08); lean(pr, 'neck_01', -bend * .3 - pu * .12, twist * .3); lean(pr, 'Head', -.04 - bend * .25 - pu * .15, twist * .32);
  const lift = up * (tuck * .55 + tp * .16), toe = F * Math.PI / 2;
  // front foot: over the front bolts, angled a little toward the nose; it slides up the nose as the tail pops
  foot(fr, -F * .01, f.deck + lift + Math.sin(kick) * .2, NOSE + Math.sin(kick) * .06, mix(toe - F * .4, F * .12, pu), -kick * .45, D(mix(F, F * .25, pu), .15, mix(.35, 1, pu)));
  // back foot: on the tail, square across the board, or out pushing
  let x = 0, y = f.deck + lift - Math.sin(kick) * .1, z = TAIL, yaw = toe - F * .12, pt = 0;
  if (ph > 0) { const out = F * .2; if (ph < .22) { const k = ss(ph / .22); x = out * k; y = mix(f.deck, 0, k) + Math.sin(k * Math.PI) * .08; z = mix(TAIL, .2, k); yaw = mix(toe, F * .1, k); } else if (ph < .62) { const k = (ph - .22) / .4; x = out; y = 0; z = mix(.2, -.55, k); yaw = F * .1; pt = Math.max(0, k - .5) * 1.2; } else { const k = ss((ph - .62) / .38); x = out * (1 - k); y = mix(.02, f.deck, k) + Math.sin(k * Math.PI) * .14; z = mix(-.55, TAIL, k); yaw = mix(F * .1, toe - F * .12, k); pt = .6 * (1 - k); } }
  foot(bk, x, y, z, yaw, pt, D(mix(F, F * .2, pu), .15, mix(-.35, .5, pu)));
  // arms loose at the sides, out for balance when fast, carving or in the air, swinging against the pushing leg
  const open = Math.min(1, quick * .25 + carve * 1.5 + up * .8 + hit * 3), sw = Math.sin((ph - .1) * TAU) * pu, br = Math.sin(s.t * 1.7) * .01;
  for (const [k, n] of [[fr, 1], [bk, -1]] as const) {
    const sh = g.worldToLocal(B['upperarm_' + k].getWorldPosition(T)).clone(), reach = .5 * sc;
    const tx = sh.x + F * mix(.08, .16, open) * (n > 0 ? 1 : .6), ty = sh.y - reach * mix(.92, .55, open) + br, tz = sh.z + n * mix(.06, .3, open) + n * sw * .22;
    limb(B['upperarm_' + k], B['lowerarm_' + k], B['hand_' + k], W(tx, ty, tz), D(-F * .5, -.3, n * .6)); aim(B['hand_' + k], B['middle_01_' + k], D(F * .15, -1, n * .2)); grip(pr, k, .25);
  }
  keepPose(pr);
}

/** The player's board: speed, steering, pushing, ollies and tricks. Writes what other players see into the host's ride state. */
export class Skate {
  speed = 0; private push = 0; private crouch = 0; private air = 0; private vy = -2; private land = 0; private tk = 0; private tp = 0; private popT = -1; private lean = 0; private pitch = 0; private roll = 0; private brake = 0; private up = new V3(); st: RideState = { roll: 0, lean: 0, speed: 0, pushing: 0, air: 0, trick: 0, t: 0 };
  get goofy() { return G.set.stance === 'goofy'; }
  start(r: Ride) { this.push = this.crouch = this.air = this.land = this.tk = this.tp = this.lean = this.pitch = this.brake = 0; this.popT = -1; this.vy = -2; this.up.copy(r.pos); }
  /** What goes out to other players. */
  wire() { return { lean: this.lean, pitch: this.pitch, push: this.push % 1, trick: this.tp * TAU, tk: this.tk, goofy: this.goofy }; }
  step(r: Ride, dt: number, b: Baked, mesh: THREE.InstancedMesh | undefined, hold: boolean) {
    const I = G.input, Pl = G.player, a = Pl.frozen || hold ? { x: 0, y: 0 } : I.axis(), fast = I.held('sprint'), max = fast ? 9.5 : 6.8, f = new V3(Math.sin(r.yaw), 0, Math.cos(r.yaw)), Tr = G.world.T, slope = Tr.at(r.pos.x + f.x, r.pos.z + f.z) - Tr.at(r.pos.x - f.x, r.pos.z - f.z), gnd = Pl.ground && this.vy <= 0;
    if (hold) r.speed = 0;
    // pushing: each push is one step off the board; only the part with the foot on the ground adds speed
    if (gnd && a.y > .1 && !this.push && r.speed < max * .92 && !this.crouch) this.push = .001;
    if (this.push) { const was = this.push; this.push += dt / (fast ? .82 : 1.02); if (!gnd) this.push = 0; else if (this.push > .22 && was < .62) r.speed = Math.min(max, r.speed + (max * 1.15 - r.speed) * 1.5 * dt * a.y); if (this.push >= 1) this.push = gnd && a.y > .1 && r.speed < max * .92 ? .001 : 0; }
    // S drags the tail to slow down, rolling down a slope speeds up, grass is slow going
    this.brake = lerp(this.brake, a.y < -.1 && gnd ? 1 : 0, damp(8, dt)); if (a.y < -.1 && gnd) r.speed = r.speed > .2 ? Math.max(0, r.speed - 6.5 * dt) : Math.max(-1.2, r.speed - 1.5 * dt);
    r.speed *= 1 - damp(.08, dt); if (gnd) r.speed -= slope * 2.4 * dt; if (gnd && Pl.surface() === 'grass' && !G.race.mine) r.speed *= 1 - damp(r.speed > 2 ? 1.2 : 0, dt); r.speed = clamp(r.speed, -2, 15);
    // carving: leaning on the heels or toes turns the board, tighter when slow; in the air the rider can turn the board around
    const sp = Math.abs(r.speed), turn = -a.x * (gnd ? lerp(2.4, 1.1, clamp(sp / 10, 0, 1)) * clamp(sp / 1.5, .3, 1) * (r.speed < -.1 ? -1 : 1) : 3.4); r.yaw += turn * dt; this.lean = lerp(this.lean, gnd ? clamp(turn * sp * .05, -.4, .4) : 0, damp(7, dt));
    // ollie: hold to crouch, let go to pop, higher the longer the crouch (up to a third of a second)
    if (gnd) {
      if (this.air > .3) { G.snd.foot('land', .8); this.land = 1; Pl.shake = Math.max(Pl.shake, .12); }
      if (this.tk && this.air > 0) { if (this.tp < .82) { this.tk = this.tp = 0; this.air = 0; G.snd.crash(.3); if (G.rag.crash(f, Math.max(5, sp))) return; } else { G.game.trick(1); G.econ.reward('trick', TRICKS[this.tk]); G.ui.toast(TRICKS[this.tk]); } }
      this.air = 0; this.tk = this.tp = 0; this.popT = -1; this.land = Math.max(0, this.land - dt / .4); this.vy = -2;
      if (!Pl.frozen && !hold && I.consume('jump')) { this.crouch = .001; this.push = 0; }
      if (this.crouch) { this.crouch = Math.min(1, this.crouch + dt / .3); if (!I.held('jump') || this.crouch >= 1) { this.vy = 4.3 + this.crouch * 2; this.crouch = 0; this.popT = 0; G.snd.foot('jump', 1); } }
    } else {
      this.air += dt; this.vy -= 13.5 * dt; if (this.popT >= 0) this.popT += dt; this.crouch = 0;
      if (!this.tk && this.air > .05 && !Pl.frozen) { const k = I.consume('use') ? (fast ? 4 : 1) : I.consume('sab') ? 2 : I.consume('sense') ? 3 : 0; if (k) { this.tk = k; this.tp = 0; } }
      if (this.tk) this.tp = Math.min(1, this.tp + dt / DUR[this.tk]);
    }
    const go = Pl.clear(f.x, f.z, r.speed * dt, .5, dt), m = Pl.move(new V3(f.x * go, this.vy * dt, f.z * go)), real = (m.x * f.x + m.z * f.z) / Math.max(dt, 1e-4);
    if (Math.abs(real) < Math.abs(r.speed) * .45 && Math.abs(r.speed) > 3.5) { G.snd.crash(.3); Pl.shake = .3; if (r.speed > 7 && G.rag.crash(f, r.speed)) return; r.speed *= -.15; } else if (Math.abs(real) < Math.abs(r.speed) * .7) r.speed = lerp(r.speed, real, damp(6, dt));
    Pl.unsink();
    if (G.rag.ram(Pl.p, f, Math.abs(r.speed))) { emit('crime', { k: 'ram', x: Pl.p.x, z: Pl.p.z }); r.speed *= .8; Pl.shake = Math.max(Pl.shake, .25); }
    r.pos.copy(Pl.p); Pl.yaw = r.yaw; Pl.speed = Math.abs(r.speed); this.speed = r.speed; this.up.set(Pl.p.x, Math.abs(Pl.p.y - this.up.y) > .8 ? Pl.p.y : lerp(this.up.y, Pl.p.y, damp(16, dt)), Pl.p.z); r.group.position.copy(this.up);
    this.pitch = lerp(this.pitch, Pl.ground ? -Math.atan2(slope, 2) : lerp(this.pitch, -.08, damp(5, dt)), damp(9, dt)); r.group.rotation.set(this.pitch, r.yaw + r.slip, -this.lean, 'YXZ');
    const popA = this.popT >= 0 && this.popT < .34 ? .55 * Math.sin((this.popT / .34) ** .7 * Math.PI) : 0;
    this.st = { roll: this.roll, lean: this.lean, speed: Math.abs(r.speed), pushing: this.push, air: Pl.ground ? 0 : this.air, trick: this.tp * TAU, t: G.t, vy: this.vy, land: this.land, pop: popA, crouch: this.crouch, brake: this.brake, tk: this.tk, tp: this.tp, goofy: this.goofy };
    boardTrick(r.group.children[0], this.st); this.roll += r.speed * dt / (b.ax?.[2] ?? .06); this.st.roll = this.roll; if (mesh) { const at = mesh.geometry.attributes.aRoll as THREE.InstancedBufferAttribute; at.array[0] = this.roll % (Math.PI * 10); at.needsUpdate = true; }
    Pl.person.play('Idle_Loop', .2); skatePose(Pl.person, b, r.group, this.st);
    G.snd.skid(this.brake > .5 && sp > 2 ? clamp(sp / 9, .3, .8) : 0); G.snd.roll('board', sp, Pl.ground); G.s.stats.rolled = (G.s.stats.rolled ?? 0) + sp * dt;
  }
}
