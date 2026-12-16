/** Lets a seated person lean over the board and move pieces by hand. Runs after the animation mixers and puts the clip's pose back first, so nothing adds up. */
import * as THREE from 'three';
import { clamp } from '../core/ctx';
import type { Person } from '../npc/chars';
import { aim, grip, lean, limb } from '../npc/pose';
const V = THREE.Vector3, NAMES = ['spine_01', 'spine_02', 'spine_03', 'neck_01', 'Head', 'clavicle_r', 'upperarm_r', 'lowerarm_r', 'hand_r', ...['index', 'middle'].flatMap(f => ['01', '02', '03'].map(i => `${f}_${i}_r`))];
export class Hand {
  private b: { o: THREE.Object3D; base: THREE.Quaternion; set: THREE.Quaternion }[]; /** How far the pose is taken over, 0 to 1. */ w = 0;
  constructor(public p: Person) { this.b = NAMES.filter(n => p.bones[n]).map(n => ({ o: p.bones[n], base: p.bones[n].quaternion.clone(), set: new THREE.Quaternion(9, 9, 9, 9) })); }
  /** at is the world point between the fingertips. shut closes the fingers. */
  pose(at: THREE.Vector3, shut: number) {
    const p = this.p, B = p.bones; for (const q of this.b) { if (!q.o.quaternion.equals(q.set)) q.base.copy(q.o.quaternion); q.o.quaternion.copy(q.base); } p.root.updateMatrixWorld(true); if (this.w < .002) { for (const q of this.b) q.set.copy(q.o.quaternion); return; }
    const w = this.w * this.w * (3 - 2 * this.w), yaw = p.root.rotation.y, f = new V(Math.sin(yaw), 0, Math.cos(yaw)), side = new V(-f.z, 0, f.x), rest = B.hand_r.getWorldPosition(new V()), sh = B.upperarm_r.getWorldPosition(new V()), fin = B.middle_01_r.getWorldPosition(new V()).sub(rest).normalize();
    const wrist = new V().copy(at).addScaledVector(f, -.085); wrist.y += .105; const t = new V().lerpVectors(rest, wrist, w), need = clamp((sh.distanceTo(t) - .46) / .5, 0, .85) * w; lean(p, 'spine_01', need * .42); lean(p, 'spine_02', need * .34); lean(p, 'spine_03', need * .24, need * .25); lean(p, 'neck_01', -need * .4); lean(p, 'Head', -need * .28);
    limb(B.upperarm_r, B.lowerarm_r, B.hand_r, t, side.multiplyScalar(.8).addScaledVector(f, -.3).setY(-.5)); B.hand_r.getWorldPosition(rest); const d = new V().copy(at).sub(rest).normalize(); d.y += .25; aim(B.hand_r, B.middle_01_r, fin.lerp(d, w)); grip(p, 'r', w * (.25 + shut * .4)); for (const q of this.b) q.set.copy(q.o.quaternion);
  }
  /** Gives the clip its bones back. */
  drop() { for (const q of this.b) if (q.o.quaternion.equals(q.set)) q.o.quaternion.copy(q.base); }
}
