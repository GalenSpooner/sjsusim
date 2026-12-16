/** Rubber left on the ground by sliding scooters. One ring of short quads; the oldest are written over, and all of them fade. */
import * as THREE from 'three';
import { G } from '../core/ctx';

const MOST = 4000, LIFE = 45, WIDE = .05, AXLE = .46;
class Skids {
  private geo = new THREE.BufferGeometry(); private pos = new Float32Array(MOST * 18); private born = new Float32Array(MOST * 6).fill(-1e6); private next = 0; private dirty = false; private now = { value: 0 }; private last = new Map<string, number[]>();
  init() {
    const g = this.geo; g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('born', new THREE.BufferAttribute(this.born, 1).setUsage(THREE.DynamicDrawUsage));
    const m = new THREE.MeshBasicMaterial({ color: '#0d0b0c', transparent: true, opacity: .72, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 });
    m.onBeforeCompile = s => { s.uniforms.uNow = this.now; s.vertexShader = 'attribute float born; varying float vBorn;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvBorn = born;'); s.fragmentShader = 'uniform float uNow; varying float vBorn;\n' + s.fragmentShader.replace('#include <opaque_fragment>', `diffuseColor.a *= clamp((${LIFE}.0 - (uNow - vBorn)) / 15.0, 0.0, 1.0);\n#include <opaque_fragment>`); };
    const mesh = new THREE.Mesh(g, m); mesh.frustumCulled = false; mesh.renderOrder = 2; G.scene.add(mesh);
  }
  /** Extends both wheel tracks of one rider to where the scooter is now. yaw is where its nose points. */
  wheels(who: string, x: number, y: number, z: number, yaw: number) {
    const fx = Math.sin(yaw) * AXLE, fz = Math.cos(yaw) * AXLE, now = [x + fx, z + fz, x - fx, z - fz, y + .025], was = this.last.get(who);
    if (!was) { this.last.set(who, now); return; }
    if (Math.hypot(now[0] - was[0], now[1] - was[1]) < .22) return; // short pieces only once there is something to draw
    for (const k of [0, 2]) this.quad(was[k], was[4], was[k + 1], now[k], now[4], now[k + 1]);
    this.last.set(who, now);
  }
  lift(who: string) { this.last.delete(who); }
  private quad(ax: number, ay: number, az: number, bx: number, by: number, bz: number) {
    const l = Math.hypot(bx - ax, bz - az); if (l < .01 || l > 3) return; const sx = -(bz - az) / l * WIDE, sz = (bx - ax) / l * WIDE, i = this.next; this.next = (i + 1) % MOST;
    this.pos.set([ax + sx, ay, az + sz, ax - sx, ay, az - sz, bx + sx, by, bz + sz, bx + sx, by, bz + sz, ax - sx, ay, az - sz, bx - sx, by, bz - sz], i * 18); this.born.fill(G.t, i * 6, i * 6 + 6); this.dirty = true;
  }
  update(t: number) { this.now.value = t; if (!this.dirty) return; this.dirty = false; (this.geo.attributes.position as THREE.BufferAttribute).needsUpdate = true; (this.geo.attributes.born as THREE.BufferAttribute).needsUpdate = true; }
}
export const skids = new Skids();
