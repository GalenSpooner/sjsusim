/** City buses in ordinary traffic, drawn with the Dawg Metro model when they are near: doors that open at stops, a driver, wheels that roll. Far ones keep the cheap model.
 * Where they are and when they stop is up to the traffic (vehicles.ts), so like all traffic they are local to each player. Only route 45 (transit.ts) takes riders. */
import * as THREE from 'three';
import { G, clamp } from '../core/ctx';
import { Person } from '../npc/chars';
import { busMaker, type BusView } from './busmodel';

const MAX = 3, NEAR = 160, SIGNS = ['Drop off only', 'To terminal', '67  Drop off only'];
export interface Pose { p: THREE.Vector3; yaw: number; pitch: number; roll: number; /** Seconds spent waiting at a stop. */ rest?: number }
interface Unit { v: BusView; open: number; driver?: Person; asked: boolean; of?: Pose; roll: number }

export class CityBuses {
  private units: Unit[] = []; private make?: () => BusView; private t = 0;
  /** Takes over the nearest buses and returns them; the caller draws the others. */
  draw(all: Pose[]): Set<Pose> {
    const cam = G.cam.position, dt = clamp(G.t - this.t, 0, .1); this.t = G.t; const L = all.map(c => ({ c, d: c.p.distanceTo(cam) })).filter(q => q.d < NEAR).sort((a, b) => a.d - b.d).slice(0, MAX), took = new Set(L.map(q => q.c));
    for (const u of this.units) if (u.of && !took.has(u.of)) { u.of = undefined; u.v.g.visible = false; }
    for (const { c, d } of L) {
      let u = this.units.find(q => q.of === c) ?? this.units.find(q => !q.of); if (!u) { if (this.units.length >= MAX) continue; this.make ??= busMaker(); const v = this.make(); v.sign(SIGNS[this.units.length % SIGNS.length]); G.scene.add(v.g); this.units.push(u = { v, open: 0, asked: false, roll: 0 }); }
      if (u.of !== c) { u.of = c; u.open = 0; } const v = u.v; v.g.visible = true; v.g.position.copy(c.p); v.g.rotation.set(c.pitch, c.yaw, 0, 'YXZ'); v.inside.visible = d < 70;
      const wait = c.rest ?? 0; u.open = clamp(u.open + (wait > .4 && wait < 6.6 ? dt : -dt) / 1.1, 0, 1); v.doors(u.open); for (const w of v.wheels) w.rotation.x = c.roll * (w.parent!.userData.flip as number);
      if (!u.asked && d < 60) { u.asked = true; const me = u, i = this.units.indexOf(u); void Person.make({ shape: i % 2 ? 'f1' : 'm1', outfit: 1, hair: 1 + i, skin: 1 + i, hairTint: '#3a2e29', tint: '#4b2e83', pant: '#1d1f26', h: 1 }).then(p => { p.play('Sitting_Desk_Loop', 0); p.root.position.copy(me.v.cab); me.v.g.add(p.root); me.driver = p; }); }
      if (u.driver) { u.driver.root.visible = d < 70; if (d < 70) u.driver.update(dt); }
    }
    return took;
  }
}
