/** How a companion gets around: straight at the goal when the way is open, otherwise in the player's footsteps, around obstacles, and out of sight back to the player when lost. */
import * as THREE from 'three';
import { G, angDiff, clamp, damp } from '../core/ctx';
import { CG, grp } from '../world/world';

const V = THREE.Vector3;
const solid = () => grp(CG.CHAR, CG.BUILD | CG.PROP | CG.CAR | CG.TERRAIN);
/** Distance to the first thing in the way, or max. */
export function clearTo(a: THREE.Vector3, dx: number, dy: number, dz: number, max: number) { const h = G.phys.castRay(new G.R.Ray(a, { x: dx, y: dy, z: dz }), max, true, undefined, solid()); return h ? h.timeOfImpact : max; }
export function sees(a: THREE.Vector3, b: THREE.Vector3) { const d = b.clone().sub(a), l = d.length(); return l < .02 || clearTo(a, d.x / l, d.y / l, d.z / l, l) >= l - .01; }
/** Floor under a point, looking from a little above it. */
export function floorAt(x: number, y: number, z: number, up = .8, down = 2.6): number | null {
  const h = G.phys.castRay(new G.R.Ray({ x, y: y + up, z }, { x: 0, y: -1, z: 0 }), up + down, true, undefined, grp(CG.CHAR, CG.TERRAIN | CG.BUILD)); if (h) return y + up - h.timeOfImpact; const t = G.world.T.at(x, z); return t > y - down && t < y + up ? t : null;
}
/** Where the player has been, newest last. */
export const trail: THREE.Vector3[] = [];
/** Adds to the trail. True when the player has jumped somewhere else entirely. */
export function leaveTrail() { const p = G.player.p, l = trail.at(-1); if (l && (Math.hypot(p.x - l.x, p.z - l.z) > 6 || Math.abs(p.y - l.y) > 14)) { trail.length = 0; trail.push(p.clone()); return true; } if (!l || Math.hypot(p.x - l.x, p.z - l.z) > .7) { trail.push(p.clone()); if (trail.length > 70) trail.shift(); } return false; }

export class Walker {
  p = new V(); yaw = 0; /** Ground speed in m/s. */ v = 0; private via = new V(); private think = 0; private side = 1; lost = 0; private far = 0; private y = 0;
  constructor(/** Body radius and the height it looks from. */ public r: number, public h: number) { }
  put(q: THREE.Vector3, yaw: number) { this.p.copy(q); this.y = q.y; this.yaw = yaw; this.v = 0; this.lost = this.far = this.think = 0; }
  private eye(q = this.p) { return q.clone().setY(q.y + this.h); }
  /** Goes towards a point and stops there. Returns the distance that is left. */
  go(dt: number, to: THREE.Vector3, max: number, stop = .12, follow = true) {
    const d = Math.hypot(to.x - this.p.x, to.z - this.p.z); if ((this.think -= dt) < 0) { this.think = .18; this.via.copy(to); if (follow && !sees(this.eye(), this.eye(to)) && d > 1) { for (let i = trail.length - 1, n = 0; i >= 0 && n < 26; i--, n++) if (Math.hypot(trail[i].x - this.p.x, trail[i].z - this.p.z) > .5 && Math.abs(trail[i].y - this.p.y) < 3 && sees(this.eye(), this.eye(trail[i]))) { this.via.copy(trail[i]); break; } } }
    else if (this.via.distanceToSquared(to) < 4) this.via.copy(to);
    const direct = this.via.distanceToSquared(to) < .01, dx = this.via.x - this.p.x, dz = this.via.z - this.p.z, l = Math.hypot(dx, dz), want = direct ? d < stop ? 0 : Math.min(max, (d - stop) * 3.2 + .35) : max; this.v += clamp(want - this.v, -22 * dt, 13 * dt); if (d < stop && this.v < .4) this.v = 0;
    if (this.v > .01 && l > .03) this.walk(dt, Math.atan2(dx, dz), Math.min(this.v * dt, l)); this.settle(dt); return d;
  }
  /** Moves along a heading, bending around whatever is in front. */
  private walk(dt: number, a: number, s: number) {
    const e = this.eye(), reach = this.r + .3 + this.v * .16; let best = a, bd = -1; for (const o of [0, .5, -.5, 1, -1, 1.5, -1.5, 2.1, -2.1]) { const q = a + o * this.side, c = clearTo(e, Math.sin(q), 0, Math.cos(q), reach); if (c >= reach) { best = q; bd = c; if (o * this.side < 0 && o) this.side = -this.side; break; } if (c > bd) { bd = c; best = q; } }
    if (bd < this.r) s = 0; else s = Math.min(s, bd - this.r + .02); const t = angDiff(this.yaw, best); this.yaw += t * damp(this.v > 4 ? 9 : 11, dt); s *= Math.abs(t) > 1.3 ? .35 : 1; const x = this.p.x + Math.sin(best) * s, z = this.p.z + Math.cos(best) * s, y = floorAt(x, this.p.y, z), lower = G.player.p.y < this.p.y - 1;
    const ok = y !== null && y < this.p.y + .62 && (y > this.p.y - 1.1 || lower) && (y > G.world.meta.lake + .08); if (ok && s > 0) { this.p.x = x; this.p.z = z; this.y = y; } const moved = ok ? s / dt : 0; this.lost = moved < this.v * .25 && this.v > .6 ? this.lost + dt : Math.max(0, this.lost - dt * 2);
  }
  private settle(dt: number) { const y = floorAt(this.p.x, this.p.y, this.p.z); if (y !== null) this.y = y; const d = this.y - this.p.y; this.p.y = Math.abs(d) < .02 ? this.y : this.p.y + (d > 0 ? d * damp(16, dt) : Math.max(d, -Math.max(2.4, -d * 9) * dt)); }
  face(x: number, z: number, dt: number, k = 5) { if (Math.hypot(x - this.p.x, z - this.p.z) > .05) this.yaw += angDiff(this.yaw, Math.atan2(x - this.p.x, z - this.p.z)) * damp(k, dt); }
  /** Slope underfoot along the body, nose up negative. */
  slope(l: number) { const s = Math.sin(this.yaw) * l, c = Math.cos(this.yaw) * l, a = floorAt(this.p.x + s, this.p.y, this.p.z + c, .6, 1), b = floorAt(this.p.x - s, this.p.y, this.p.z - c, .6, 1); return a === null || b === null || Math.abs(a - b) > l * 1.7 ? 0 : Math.atan2(b - a, l * 2); }
  /** Steps back from anything standing on the same spot. */
  apart(o: { x: number; z: number }, r: number) { const dx = this.p.x - o.x, dz = this.p.z - o.z, d = Math.hypot(dx, dz); if (d >= r || d < .001) return; const s = (r - d) * .3, x = this.p.x + dx / d * s, z = this.p.z + dz / d * s; if (clearTo(this.eye(), dx / d, 0, dz / d, this.r + s) < this.r + s) return; const y = floorAt(x, this.p.y, z); if (y !== null && Math.abs(y - this.p.y) < .6) { this.p.x = x; this.p.z = z; } }
  /** Counts how long the player has been out of reach. True when it is time to catch up out of sight. */
  behind(dt: number) { const P = G.player.p, d = Math.hypot(P.x - this.p.x, P.z - this.p.z), dy = Math.abs(P.y - this.p.y); this.far = d > 26 || dy > 5 && d < 9 && G.player.ground ? this.far + dt : 0; return this.far > 1.2 || d > 48 || this.lost > 3.2 && d > 5; }
}
/** A free spot next to the player: to a given side (positive is the right), ahead or behind. Falls back to the player's own steps. */
export function spot(side: number, ahead: number, yaw: number, r = .35): THREE.Vector3 {
  const P = G.player.p, eye = P.clone().setY(P.y + 1); for (const [s, a] of [[side, ahead], [side * .75, ahead - .7], [side, -ahead - .6], [-side * 1.25, ahead - .5], [side * .5, -1.2], [-side * .5, -1.6], [side * 1.6, 1.2], [side * .6, .9], [-side * .6, .9]]) {
    const q = new V(P.x - Math.cos(yaw) * s + Math.sin(yaw) * a, P.y, P.z + Math.sin(yaw) * s + Math.cos(yaw) * a), y = floorAt(q.x, P.y, q.z, 1, 2); if (y === null || Math.abs(y - P.y) > .8 || y < G.world.meta.lake + .08) continue; q.y = y; if (!sees(eye, q.clone().setY(y + 1)) || !sees(eye, q.clone().setY(y + .35))) continue; if ([0, 1.57, 3.14, 4.71].some(k => clearTo(q.clone().setY(y + .4), Math.sin(k), 0, Math.cos(k), r) < r)) continue; return q;
  }
  const t = trail.at(-3) ?? trail.at(-1); return t && t.distanceTo(P) < 5 ? t.clone() : P.clone();
}
