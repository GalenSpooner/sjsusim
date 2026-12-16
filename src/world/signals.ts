/** Traffic lights: one controller per junction, two phases, and the lit lens on every head. */
import * as THREE from 'three';
import { G } from '../core/ctx';

type Sig = [edge: number, into: 1 | -1, phase: 0 | 1, controller: number, stop: number];
const CYCLE = 28, COL = ['#ff2414', '#ffb31a', '#22ff8a'].map(c => new THREE.Color(c).multiplyScalar(2.4));
export class Signals {
  private by = new Map<number, number>(); private mesh: THREE.InstancedMesh; private t = 0; private at = new Map<number, [number, number, number, number]>();
  constructor(private list: Sig[]) {
    list.forEach((s, k) => this.by.set(s[0] * 2 + (s[1] > 0 ? 1 : 0), k));
    this.mesh = new THREE.InstancedMesh(new THREE.CircleGeometry(.115, 14), new THREE.MeshBasicMaterial({ toneMapped: false }), 160); this.mesh.frustumCulled = false; this.mesh.count = 0; G.scene.add(this.mesh);
  }
  /** Remembers where the posts of a chunk stand. */
  place(props: [string, number, number, number, ...unknown[]][]) { for (const p of props) if (p[0] === 'signal') this.at.set(p[4] as number, [p[1], G.world.T.at(p[1], p[2]), p[2], p[3]]); }
  /** 0 red, 1 amber, 2 green. */
  state(k: number) { const s = this.list[k], u = (G.t + s[3] * 7.3 + (s[2] ? CYCLE / 2 : 0)) % CYCLE; return u < 10 ? 2 : u < 12.6 ? 1 : 0; }
  /** Distance before the junction where a car on this approach must stop now, or -1 to drive on. */
  hold(edge: number, dir: number, rem: number) { const k = this.by.get(edge * 2 + (dir > 0 ? 1 : 0)); if (k === undefined) return -1; const s = this.state(k), L = this.list[k][4]; return s === 2 || rem < L - 1 || (s === 1 && rem < L + 7) ? -1 : L; }
  has(edge: number, dir: number) { return this.by.has(edge * 2 + (dir > 0 ? 1 : 0)); }
  update(dt: number) {
    this.t -= dt; if (this.t > 0) return; this.t = .2; const c = G.cam.position, m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1); let n = 0;
    for (const [k, [x, y, z, a]] of this.at) { if (n > 157 || Math.hypot(x - c.x, z - c.z) > 320) continue; const s = this.state(k), ca = Math.cos(a), sa = Math.sin(a); q.setFromEuler(e.set(0, a + Math.PI / 2, 0)); for (const lz of [2.6, 4.9]) { const lx = .25; m.compose(v.set(x + ca * lx + sa * lz, y + 5.72 - s * .32, z - sa * lx + ca * lz), q, one); this.mesh.setMatrixAt(n, m); this.mesh.setColorAt(n++, COL[s]); } }
    this.mesh.count = n; this.mesh.instanceMatrix.needsUpdate = true; if (this.mesh.instanceColor) this.mesh.instanceColor.needsUpdate = true;
  }
}
