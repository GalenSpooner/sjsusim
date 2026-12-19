/** Driving the secret car. Nothing stops it: it knocks cars, street furniture and trees out of the way, climbs straight up any wall, crosses roofs and drives on water.
 * It moves itself instead of going through the player's collider; rays find the floor and the walls. In races and time trials it drives like any other car (drive.ts). */
import * as THREE from 'three';
import { G, angDiff, clamp, damp, emit, lerp } from '../core/ctx';
import { CARS } from './models';
import { CG, grp } from '../world/world';
import type { Ride } from './vehicles';
import { Flip } from './ride';
import { Smash } from './smash';
import { skids } from './skid';

/** Metres per second: flat out, with sprint held, and the extra from a drift boost. Normal cars do 24. */
export const TOP = 48, TURBO = 64, BOOST = 12;
export class Wild {
  smash = new Smash(); live = false; pitch = 0; roll = 0; steer = 0; flip = new Flip(); /** 0 on its wheels, 1 flat against a wall. */ climb = 0; boost = 0;
  private dir = 0; private vy = 0; private ground = true; private air = 0; private sm = 0; private charge = 0; private sliding = false; private was = new THREE.Vector3(); private ramT = 0; private at = new THREE.Vector3(); private far = new THREE.Vector3(); private loud = 0;
  start(r: Ride) { this.live = true; this.at.copy(r.pos); this.dir = r.yaw; this.vy = this.climb = this.air = this.sm = this.charge = this.boost = this.pitch = this.roll = this.steer = 0; this.ground = true; this.sliding = false; this.flip.reset(); }
  private ray(x: number, y: number, z: number, dx: number, dz: number, far: number) { return G.phys.castRayAndGetNormal(new G.R.Ray({ x, y, z }, { x: dx, y: 0, z: dz }), far, true, undefined, grp(CG.CHAR, CG.BUILD), G.player.col); }
  private floor(x: number, y: number, z: number) { const h = G.phys.castRay(new G.R.Ray({ x, y, z }, { x: 0, y: -1, z: 0 }), 160, true, undefined, grp(CG.CHAR, CG.BUILD), G.player.col), t = Math.max(G.world.T.at(x, z), G.world.meta.lake + .05); return h ? Math.max(t, y - h.timeOfImpact) : t; }
  step(r: Ride, dt: number, mesh: THREE.InstancedMesh | undefined, hold: boolean) {
    const I = G.input, P = G.player, c = CARS[r.type], p = this.at, stop = P.frozen || hold; if (!this.live || p.distanceTo(P.p) > 6) this.start(r); // a teleport moved the player
    const a = stop ? { x: 0, y: 0 } : I.axis(), th = stop ? 0 : clamp(a.y + I.pad.rt - I.pad.lt, -1, 1); if (hold) r.speed = 0;
    this.boost = Math.max(0, this.boost - dt); const top = (I.held('sprint') ? TURBO : TOP) + (this.boost ? BOOST : 0);
    if (th > .05) r.speed += (r.speed < -.3 ? 60 : r.speed < top * th ? (this.boost ? 46 : 30) * th * (1 - .75 * Math.max(0, r.speed) / top) + 3 : -12) * dt; else if (th < -.05) r.speed = r.speed > .3 ? Math.max(0, r.speed - 52 * dt) : Math.max(-16, r.speed - 16 * dt); else r.speed *= 1 - damp(.35, dt);
    const sp = Math.abs(r.speed), slide = !stop && I.held('jump') && sp > 9 && this.ground && this.climb < .1;
    // steering is direct: so many radians a second, less at speed; the handbrake swings the tail out
    this.steer = lerp(this.steer, -a.x, damp(9, dt)); r.yaw += this.steer * lerp(2.5, 1.2, clamp(sp / 55, 0, 1)) * (slide ? 1.6 : 1) * clamp(sp / 6, 0, 1) * Math.sign(r.speed || 1) * (1 - this.climb) * dt;
    this.dir += angDiff(this.dir, r.yaw) * damp(slide ? 1.9 : this.ground ? 11 : 3, dt);
    if (slide) { this.charge = Math.min(2, this.charge + Math.abs(this.steer) * dt); if (!this.sliding) { this.sliding = true; G.snd.skid(.7); } skids.wheels('me', p.x, p.y, p.z, r.yaw); if (this.charge > .5) this.smash.burst(p.x - Math.sin(r.yaw) * 1.6, p.y + .12, p.z - Math.cos(r.yaw) * 1.6, new THREE.Vector3(), 2, .05); }
    else if (this.sliding) { this.sliding = false; skids.lift('me'); G.snd.skid(0); if (this.charge > .4) { this.boost = .5 + this.charge * .7; r.speed = Math.min(top + BOOST, r.speed + 10); G.snd.hero('whoosh'); P.shake = Math.max(P.shake, .2); } this.charge = 0; }
    const f = new THREE.Vector3(Math.sin(this.dir), 0, Math.cos(this.dir)), g = Math.sign(r.speed) || 1, go = sp * dt;
    // a wall ahead: up it goes
    const half = c.len / 2, reach = lerp(half, .12, this.climb); let wall: { timeOfImpact: number; normal: { x: number; y: number; z: number } } | null = null;
    if (sp > 1.5 || this.climb > .05) for (const y of [.75, 1.5]) { const h = this.ray(p.x, p.y + y, p.z, f.x * g, f.z * g, reach + go + .05); if (h && Math.abs(h.normal.y) < .55 && (!wall || h.timeOfImpact < wall.timeOfImpact)) wall = h; }
    if (wall) {
      if (this.climb < .05) { G.snd.crash(.4); P.shake = Math.max(P.shake, .25); this.smash.dust(p.x + f.x * 2, p.y, p.z + f.z * 2, 8); }
      this.climb = Math.min(1, this.climb + dt * 9); const k = Math.max(0, wall.timeOfImpact - lerp(half, .12, this.climb)), m = Math.min(k, go + .4), side = -this.steer * sp * .5 * dt; p.x += f.x * g * m - f.z * side; p.z += f.z * g * m + f.x * side; p.y += Math.max(sp, 15) * this.climb * dt; this.vy = 0; this.ground = true; this.air = 0; if (th <= 0) r.speed = g * Math.max(0, sp - 18 * dt);
      if (sp < 2) { this.vy = -2; this.ground = false; r.speed = -4 * g; this.climb = .04; }
    } else {
      if (this.climb > .5) this.vy = Math.min(9, 3 + sp * .1); // over the edge of the roof
      this.climb = Math.max(0, this.climb - dt * 4.5); p.x += f.x * g * go; p.z += f.z * g * go;
      const lip = this.ground ? G.kart.lip(p.x, p.z, this.dir, r.speed) : 0; if (lip) { this.vy = lip * 1.2; this.ground = false; }
      if (this.ground && !stop && I.consume('flip')) { this.vy = 9.5; this.ground = false; this.flip.start(this.vy, 0, 18); G.snd.foot('jump', 1); this.smash.dust(p.x, p.y, p.z, 10); }
      const fl = this.floor(p.x, p.y + 1.3, p.z), drop = p.y - fl;
      if (this.ground && this.vy <= 0 && drop < .25 + go * .55) { this.sm += fl - p.y; p.y = fl; this.vy = 0; this.air = 0; }
      else { if (this.ground || !this.air) this.far.copy(p); this.ground = false; this.air += dt; this.vy -= 18 * dt; p.y += this.vy * dt; if (p.y <= fl) { const hard = -this.vy; p.y = fl; this.ground = true; this.vy = 0; if (this.air > .3) { G.snd.crash(Math.min(.8, .2 + hard * .03)); P.shake = Math.max(P.shake, Math.min(.5, hard * .025)); this.smash.dust(p.x, p.y, p.z, 14, 6); if (this.flip.n) { G.game.flip(this.flip.n); const d = Math.round(Math.hypot(p.x - this.far.x, p.z - this.far.z)); G.extras?.brag('flip', d, `Flipped the ${c.name} over ${d} m of campus.`, 'm'); } } this.flip.n = 0; this.air = 0; } }
    }
    this.flip.step(dt, this.ground);
    const box = { x: p.x, y: p.y, z: p.z, yaw: r.yaw, l: half + .25, w: c.w / 2 + .2 }; if (this.climb < .5 && sp > 3) { const k = this.smash.hit(box, f.clone().multiplyScalar(g), sp); if (k) P.shake = Math.max(P.shake, .12 + k * .3); }
    this.ramT -= dt; if (G.rag.ram(p, f.clone().multiplyScalar(g), Math.min(sp, 26), half + .5) && this.ramT < 0) { this.ramT = 1.5; emit('crime', { k: 'ram', x: p.x, z: p.z }); }
    if (I.consume('horn')) { if (G.gear.car().horn) G.snd.carTune(); else G.snd.horn(); }
    P.carry(p.x, p.y, p.z); P.ground = this.ground; P.yaw = r.yaw; P.speed = sp; r.pos.copy(p);
    // how it sits: nose up on a wall, along the slope on the ground
    this.sm *= 1 - damp(15, dt); const T = G.world.T, on = this.ground && p.y - T.at(p.x, p.z) < .4, slope = on ? T.at(p.x + f.x * 2, p.z + f.z * 2) - T.at(p.x - f.x * 2, p.z - f.z * 2) : 0; this.pitch = lerp(this.pitch, this.ground ? -Math.atan2(slope, 4) - G.kart.tilt(p.x, p.z, r.yaw) : clamp(-this.vy * .035, -.35, .3), damp(this.ground ? 14 : 4, dt)); this.roll = lerp(this.roll, clamp(-this.steer * sp * .0035 + angDiff(this.dir, r.yaw) * .12, -.16, .16), damp(6, dt));
    r.group.position.set(p.x, p.y - clamp(this.sm, -.8, .8), p.z); r.group.rotation.set(this.tilt(g), r.yaw, -this.roll, 'YXZ'); if (this.flip.on) this.flip.apply(r.group, .6);
    if (this.boost || I.held('sprint') && th > .1 && sp > 20) this.smash.flame(p.x - Math.sin(r.yaw) * 1.9, p.y + .42 + this.climb * 0, p.z - Math.cos(r.yaw) * 1.9, f, this.boost ? 1.3 : .8);
    r.camH = lerp(r.camH, 1.35, damp(3, dt)); r.camD = lerp(r.camD, 5.6 + sp * .035 + (this.boost ? 1 : 0), damp(3, dt)); r.fov = clamp((sp - 33) * .5, 0, 16) + (this.boost ? 5 : 0);
    this.was.copy(p); this.loud = lerp(this.loud, sp, damp(6, dt)); G.snd.roll('scooter', 1.5 + this.loud * .2, true); G.s.stats.driven = (G.s.stats.driven ?? 0) + sp * dt;
    if (mesh) { const A = mesh.geometry.attributes, w = A.aRoll as THREE.InstancedBufferAttribute | undefined, s = A.aSteer as THREE.InstancedBufferAttribute | undefined; this.spin += r.speed * dt / (c.b.ax?.[2] ?? .32); if (w) { w.array[0] = this.spin % (Math.PI * 10); w.needsUpdate = true; } if (s) { s.array[0] = this.steer * lerp(.5, .16, clamp(sp / 40, 0, 1)) - (slide ? angDiff(this.dir, r.yaw) * .7 : 0); s.needsUpdate = true; } }
    return sp;
  }
  private spin = 0;
  private tilt(g: number) { return lerp(this.pitch, -g * Math.PI / 2, this.climb); }
  wire() { return { lean: this.roll, pitch: lerp(this.pitch, -Math.PI / 2, this.climb), push: 0, trick: 0, flip: this.flip.on ? this.flip.a : 0 }; }
  stop() { this.live = false; if (this.sliding) { this.sliding = false; skids.lift('me'); G.snd.skid(0); } }
}
