/** A pet that follows someone: a dog, cat, goose, crow or corgi. Used for the player's own pet and for other players' pets, which every screen moves by itself from where the owner is. */
import * as THREE from 'three';
import { G, angDiff, damp } from '../core/ctx';
import type { PetId } from '../game/gear';
import { Bird } from '../game/shift/cast';
import { DogBody } from '../pals/dog';
import { gooseMaker } from './geese';
import type { Person } from './chars';
import { Flier, Walker } from './critter';

/** Whoever the pet belongs to. */
export interface Owner { x: number; y: number; z: number; yaw: number; /** Metres per second. */ pace: number; /** On foot and upright. */ foot: boolean; who?: Person }
const RUN: Record<PetId, number> = { dog: 7.5, cat: 7, goose: 6.8, crow: 13, corgi: 6.6 };
const V = new THREE.Vector3();
export class Companion {
  root: THREE.Group; dog?: DogBody; four?: Walker; goose?: Bird; crow?: Flier; /** Where the crow has been sent, if anywhere. */ errand?: { to: () => THREE.Vector3; done: () => void };
  /** Seconds left of a trick. */ trick = 0; private act = ''; private still = 0; private ray = 0; private gy = 0; private spin = 0; /** 1 right, -1 left. */ private hand = 1;
  private constructor(public kind: PetId) { this.root = new THREE.Group(); }
  static async make(kind: PetId, at: { x: number; y: number; z: number }) {
    const c = new Companion(kind); if (kind === 'dog') { c.dog = await DogBody.make(); c.dog.root.scale.setScalar(.6); c.root = c.dog.root; } else if (kind === 'goose') { const b = (await gooseMaker())(); c.goose = new Bird(b); c.root = b.root; } else if (kind === 'crow') { c.crow = new Flier('crow'); c.root = c.crow.root; } else { c.four = new Walker(kind); c.root = c.four.root; }
    c.root.position.set(at.x, at.y, at.z); c.gy = at.y; G.scene.add(c.root); return c;
  }
  /** Shows a trick for a moment. */
  perform(t: string, sec = 2.4) { this.act = t; this.trick = sec; this.spin = 0; if (this.dog) this.dog.go(t === 'sit' ? 'sitting' : t === 'shake' ? 'shake' : t === 'roll over' ? 'rollover' : 'play_dead'); if (this.goose) this.goose.honk(sec); if (this.crow) this.crow.call(); }
  update(dt: number, o: Owner) {
    if (this.crow) { this.fly(dt, o); return; } const q = this.root.position, rx = -Math.cos(o.yaw), rz = Math.sin(o.yaw), lat = (q.x - o.x) * rx + (q.z - o.z) * rz; if (lat * this.hand < -.5) this.hand = -this.hand; /* keeps to the side it is on, so it never walks through its person */ const side = (o.foot ? 1.05 : 1.5) * this.hand, tx = o.x + rx * side - Math.sin(o.yaw) * .45, tz = o.z + rz * side - Math.cos(o.yaw) * .45; let dx = tx - q.x, dz = tz - q.z, d = Math.hypot(dx, dz);
    // left far behind (a car, a wall, a jump to another place): it turns up at your side once you slow down
    if (d > 30 || d > 6 && Math.abs(q.y - o.y) > 5) { this.root.visible = false; if (o.pace < 4) { q.set(tx, o.y, tz); this.gy = o.y; this.root.visible = true; } return; } this.root.visible = true;
    this.trick -= dt; let v = 0; if (this.trick > 0 && o.pace < 2) { this.tricks(dt); } else { if (this.trick > 0) this.trick = 0; v = d > .5 ? Math.min(d * 2.2, RUN[this.kind] * (o.pace > 6 ? 1.35 : 1)) : d > .35 && o.pace > .5 ? d * 1.5 : 0; }
    if (v > .05) { const s = Math.min(d, v * dt); q.x += dx / d * s; q.z += dz / d * s; this.root.rotation.y += angDiff(this.root.rotation.y, Math.atan2(dx, dz)) * damp(9, dt); this.still = 0; } else { this.still += dt; if (this.still > .8 && this.trick <= 0 && o.foot) this.root.rotation.y += angDiff(this.root.rotation.y, Math.atan2(o.x - q.x, o.z - q.z)) * damp(2.5, dt); }
    { const ex = q.x - o.x, ez = q.z - o.z, e = Math.hypot(ex, ez), r = o.foot ? .62 : .8; if (e < r) { const k = e > .01 ? (r - e) / e * damp(10, dt) : 0; q.x += e > .01 ? ex * k : rx * .1; q.z += e > .01 ? ez * k : rz * .1; } }
    // feet on whatever the owner stands on: steps, bridges and roofs as well as ground
    this.ray -= dt; if (this.ray <= 0 && (v > .05 || this.ray < -1)) { this.ray = .07; const y = G.player.floor(q.x, Math.max(q.y, o.y) + 1.1, q.z, 7); if (Math.abs(y - o.y) < 5) this.gy = y; } q.y += (this.gy - q.y) * damp(16, dt); void dx; void dz;
    const sit = this.trick <= 0 && this.still > 3 ? 1 : 0;
    if (this.dog) { const D = this.dog; D.speed = v; D.wag = .7; if (this.trick <= 0) { const w = sit ? 'sitting' : 'standing'; if (D.act !== w) D.go(w); } D.update(dt); }
    if (this.four) { const F = this.four; F.speed = v; F.joy = this.kind === 'cat' ? .25 : .8; if (this.trick <= 0) { F.sit = sit; F.roll = 0; } F.update(dt); }
    if (this.goose) { this.goose.walk = Math.min(1.4, v / 1.6); this.goose.open = this.trick > 0 && this.act !== 'stare into your soul' ? 1 : v > 4 ? .5 : 0; this.goose.nod = sit && Math.sin(G.t * .6) > .7 ? .9 : 0; this.goose.update(dt); }
  }
  private tricks(dt: number) { const F = this.four; if (!F) return; F.joy = 1; F.sit = this.act === 'sit' || this.act === 'shake' ? 1 : 0; F.roll = this.act === 'roll over' || this.act === 'play dead' ? 1 : 0; if (this.act === 'spin') { this.spin += dt; this.root.rotation.y += dt * 8; } if (this.act === 'ignore you on purpose') { F.sit = 1; F.joy = 0; } }
  /** Crows ride on a shoulder when their person stands still, walk about if there is none to sit on, and fly alongside otherwise. */
  private fly(dt: number, o: Owner) {
    const C = this.crow!, q = this.root.position; this.root.visible = true; this.trick -= dt; const sh = o.who?.bones.upperarm_r, perch = !!sh && o.foot && o.pace < 2.2, to = V; if (this.errand) to.copy(this.errand.to()); else if (perch) { sh.getWorldPosition(to); to.y += .055; to.x += Math.cos(o.yaw) * .035; to.z -= Math.sin(o.yaw) * .035; } else to.set(o.x - Math.cos(o.yaw) * .9 + Math.sin(G.t * .9) * .5, o.y + 2.1 + Math.sin(G.t * 1.3) * .25, o.z + Math.sin(o.yaw) * .9 + Math.cos(G.t * .7) * .5);
    const d = q.distanceTo(to); if (d > 45) q.copy(to); const sat = !this.errand && perch && (d < .22 || this.still > 0 && d < .6), v = Math.min(Math.max(1.5, o.pace * 1.15 + d * 2.2), Math.max(RUN.crow, o.pace * 1.6));
    if (sat) { this.still += dt; q.copy(to); C.air = 0; C.speed = 0; this.root.rotation.y += angDiff(this.root.rotation.y, o.yaw) * damp(10, dt); this.root.rotation.x = 0; } else { this.still = 0; const dx = to.x - q.x, dy = to.y - q.y, dz = to.z - q.z, s = Math.min(d, v * dt); if (d > .01) { q.x += dx / d * s; q.y += dy / d * s; q.z += dz / d * s; } C.air = 1; C.speed = v; C.beat = .45 + Math.max(0, Math.min(1, dy + (v < 5 ? .5 : 0))) * .55; if (Math.hypot(dx, dz) > .25) this.root.rotation.y += angDiff(this.root.rotation.y, Math.atan2(dx, dz)) * damp(7, dt); else if (!this.errand) this.root.rotation.y += angDiff(this.root.rotation.y, o.yaw) * damp(4, dt); if (this.errand && d < .3) { const e = this.errand; this.errand = undefined; e.done(); } }
    C.update(dt);
  }
  dispose() { this.root.removeFromParent(); this.four?.dispose(); this.crow?.dispose(); }
}
