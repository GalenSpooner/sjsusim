/** Builds two sitting loops from the seated idle with the hands solved onto a table top: working at a desk, and waiting with folded hands at a chess board. */
import * as THREE from 'three';
import { Person, addClip, clip } from './chars';
import { aim, grip, lean, limb, turnWorld } from './pose';

const TOP = .79, REACH = .4, N = 40;
export async function makeDeskClip() { await make('Sitting_Desk_Loop', false); await make('Sitting_Chess_Loop', true); }
async function make(name: string, fold: boolean) {
  if (clip(name)) return; const base = clip('Sitting_Idle_Loop'); if (!base) return;
  const p = await Person.make({ shape: 'm0', outfit: 0, hair: 0, skin: 0, h: 1 }), names = Object.keys(p.bones), T = new Float32Array(N + 1), Q = names.map(() => new Float32Array((N + 1) * 4)), O = new Float32Array((N + 1) * 3), D = Math.max(4, base.duration);
  const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z), w = (n: string) => p.bones[n].getWorldPosition(new THREE.Vector3());
  const src = base.tracks.map(t => ({ b: p.bones[t.name.split('.')[0]], pos: t.name.endsWith('.position'), i: (t as unknown as { createInterpolant(r?: unknown): { evaluate(t: number): ArrayLike<number> } }).createInterpolant() })).filter(x => x.b);
  const rest = (t: number) => { for (const x of src) { const v = x.i.evaluate(t); if (x.pos) x.b.position.set(v[0], v[1], v[2]); else x.b.quaternion.set(v[0], v[1], v[2], v[3]).normalize(); } p.root.updateMatrixWorld(true); };
  for (let i = 0; i <= N; i++) {
    rest((i % N) / N * base.duration); const t = i % N / N * Math.PI * 2;
    lean(p, 'spine_01', .07); lean(p, 'spine_02', .06 + Math.sin(t) * .008); lean(p, 'neck_01', .08); lean(p, 'Head', .07 + Math.sin(t) * .02, Math.sin(t) * .05);
    const c = w('pelvis'); for (const [s, m, ph] of [['l', 1, 0], ['r', -1, 1.9]] as const) {
      const tap = fold ? 0 : Math.max(0, Math.sin(t * 5 + ph)) * .012, at = fold ? V(c.x + m * .105, TOP + (m > 0 ? .052 : .022), c.z + REACH - (m > 0 ? .02 : 0)) : V(c.x + m * (.115 + Math.sin(t * 2 + ph) * .012), TOP + .035 + tap, c.z + REACH + Math.sin(t * 3 + ph) * .008), h = p.bones['hand_' + s];
      limb(p.bones['upperarm_' + s], p.bones['lowerarm_' + s], h, at, V(m * .75, -.6, -.35)); aim(h, p.bones['middle_01_' + s], fold ? V(-m, -.12, .3) : V(-m * .12, -.1 - tap * 4, 1));
      const f = w('middle_01_' + s).sub(w('hand_' + s)).normalize(), k = w('index_01_' + s).sub(w('middle_01_' + s)); k.addScaledVector(f, -k.dot(f)).normalize(); const g = fold ? V(0, 0, 1) : V(-m, 0, 0); g.addScaledVector(f, -g.dot(f)).normalize(); turnWorld(h, new THREE.Quaternion().setFromAxisAngle(f, Math.atan2(f.dot(k.clone().cross(g)), k.dot(g)))); grip(p, s, .45);
    }
    T[i] = i / N * D; names.forEach((n, j) => { const q = p.bones[n].quaternion, a = Q[j]; if (i && a[i * 4 - 4] * q.x + a[i * 4 - 3] * q.y + a[i * 4 - 2] * q.z + a[i * 4 - 1] * q.w < 0) q.set(-q.x, -q.y, -q.z, -q.w); q.toArray(a, i * 4); }); p.bones.pelvis.position.toArray(O, i * 3);
  }
  addClip(new THREE.AnimationClip(name, D, [...names.map((n, j) => new THREE.QuaternionKeyframeTrack(n + '.quaternion', T as unknown as number[], Q[j] as unknown as number[])), new THREE.VectorKeyframeTrack('pelvis.position', T as unknown as number[], O as unknown as number[])])); p.dispose();
}
