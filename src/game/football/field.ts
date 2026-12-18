/** Everything drawn on the grass during a match: routes, the line of scrimmage, the line to gain, and rings under players. */
import * as THREE from 'three';
import { G } from '../../core/ctx';
import { toWorld, YD } from './stands';

const V = THREE.Vector3, LIFT = .07;
const flat = (c: string, a: number) => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: a, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4, toneMapped: false });

export class Marks {
  g = new THREE.Group(); private los: THREE.Mesh; private gain: THREE.Mesh; private at = [NaN, NaN]; private routes = new THREE.Group(); private key = ''; private rings: THREE.Mesh[] = []; private drop: THREE.Mesh; private ringN = 0; private tmp = new V();
  constructor() {
    const line = (c: string, w: number) => { const g = new THREE.PlaneGeometry(1, w, 24, 1), m = new THREE.Mesh(g, flat(c, .8)); (m.material as THREE.Material).side = THREE.DoubleSide; g.userData.w = w; m.frustumCulled = false; m.renderOrder = 1; return m; };
    this.los = line('#4f8dff', .24); this.gain = line('#ffd21f', .3); const ring = new THREE.RingGeometry(.52, .68, 40).rotateX(-Math.PI / 2); for (let i = 0; i < 14; i++) { const m = new THREE.Mesh(ring, flat('#ffffff', .9)); m.renderOrder = 2; this.rings.push(m); this.g.add(m); }
    this.drop = new THREE.Mesh(new THREE.RingGeometry(.9, 1.2, 44).rotateX(-Math.PI / 2), flat('#ffffff', .95)); this.drop.renderOrder = 2; this.g.add(this.los, this.gain, this.routes, this.drop); this.g.visible = false; G.scene.add(this.g);
  }
  lines(los: number, gain: number, on: boolean) { this.los.visible = on; this.gain.visible = on && Math.abs(gain) < 50; [[this.los, los], [this.gain, gain]].forEach(([m, x], i) => { if (this.at[i] === x) return; this.at[i] = x as number; const g = (m as THREE.Mesh).geometry, P = g.attributes.position, w = g.userData.w as number; for (let j = 0; j < 50; j++) { toWorld((x as number) + (j < 25 ? w : -w) / 2 / YD, (j % 25 / 24 - .5) * 53.33, this.tmp); P.setXYZ(j, this.tmp.x, this.tmp.y + LIFT, this.tmp.z); } P.needsUpdate = true; }); }
  /** Paths of the play that was called, as arrows on the grass. key: what they were drawn for. */
  path(key: string, L: { pts: number[][]; c: string }[]) {
    if (key === this.key) return; this.key = key; for (const m of this.routes.children as THREE.Mesh[]) { m.geometry.dispose(); (m.material as THREE.Material).dispose(); } this.routes.clear();
    for (const r of L) {
      const P: number[] = [], I: number[] = [], p = r.pts, w = .17; let n = 0; const quad = (a: number[], b: number[], wa: number, wb: number) => { const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, nx = -dy / l, ny = dx / l; for (const [q, s] of [[a, wa], [a, -wa], [b, wb], [b, -wb]] as [number[], number][]) { toWorld(q[0] + nx * s, q[1] + ny * s, this.tmp); P.push(this.tmp.x, this.tmp.y + LIFT, this.tmp.z); } I.push(n, n + 1, n + 2, n + 1, n + 3, n + 2); n += 4; };
      for (let i = 0; i + 1 < p.length; i++) { const a = p[i], b = p[i + 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]), k = Math.max(1, Math.floor(l / 1.6)); for (let j = 0; j < k; j++) { const s = j / k, e = (j + .66) / k; quad([a[0] + (b[0] - a[0]) * s, a[1] + (b[1] - a[1]) * s], [a[0] + (b[0] - a[0]) * e, a[1] + (b[1] - a[1]) * e], w, w); } }
      const a = p[p.length - 2], b = p[p.length - 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; quad(b, [b[0] + (b[0] - a[0]) / l * 1.5, b[1] + (b[1] - a[1]) / l * 1.5], .65, .01);
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); const m = new THREE.Mesh(g, flat(r.c, .7)); (m.material as THREE.Material).side = THREE.DoubleSide; m.renderOrder = 1; m.frustumCulled = false; this.routes.add(m);
    }
  }
  begin() { this.ringN = 0; }
  ring(x: number, y: number, c: string, s = 1) { const m = this.rings[this.ringN++]; if (!m) return; toWorld(x, y, m.position); m.position.y += LIFT + .02; m.scale.setScalar(s); (m.material as THREE.MeshBasicMaterial).color.set(c); m.visible = true; }
  end() { for (let i = this.ringN; i < this.rings.length; i++) this.rings[i].visible = false; }
  /** Where the pass comes down. k: share of the flight that is left. */
  land(p: [number, number] | null, k: number) { this.drop.visible = !!p; if (p) { toWorld(p[0], p[1], this.drop.position); this.drop.position.y += LIFT + .03; this.drop.scale.setScalar(.7 + k * 2.2); } }
}
