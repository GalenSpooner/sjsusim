/** Small modelling kit: merges coloured primitives into one geometry drawn by one shared PBR material, with instancing. */
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { U } from './materials';
import { hidden } from '../core/lod';

export interface PO { p?: [number, number, number]; r?: [number, number, number]; c?: string; m?: number; g?: number; e?: number; s?: [number, number, number] }
const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), P = new THREE.Vector3(), S = new THREE.Vector3(), C = new THREE.Color();
export class Kit {
  parts: THREE.BufferGeometry[] = [];
  add(g: THREE.BufferGeometry, o: PO = {}) {
    const q = g.index ? g.toNonIndexed() : g; M.compose(P.set(...(o.p ?? [0, 0, 0])), Q.setFromEuler(E.set(...(o.r ?? [0, 0, 0]))), S.set(...(o.s ?? [1, 1, 1]))); q.applyMatrix4(M);
    const n = q.attributes.position.count, col = new Float32Array(n * 3), k = new Float32Array(n * 3); C.set(o.c ?? '#888');
    for (let i = 0; i < n; i++) { col.set([C.r, C.g, C.b], i * 3); k.set([o.g ?? .7, o.m ?? 0, o.e ?? 0], i * 3); }
    const r = new THREE.BufferGeometry(); r.setAttribute('position', q.attributes.position); r.setAttribute('normal', q.attributes.normal); r.setAttribute('color', new THREE.BufferAttribute(col, 3)); r.setAttribute('aK', new THREE.BufferAttribute(k, 3)); this.parts.push(r); return this;
  }
  box(w: number, h: number, d: number, o: PO = {}) { return this.add(new THREE.BoxGeometry(w, h, d), o); }
  rbox(w: number, h: number, d: number, r: number, o: PO = {}) { return this.add(new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 2.01, h / 2.01, d / 2.01)), o); }
  cyl(r1: number, r2: number, h: number, o: PO = {}, n = 14) { return this.add(new THREE.CylinderGeometry(r1, r2, h, n), o); }
  sph(r: number, o: PO = {}, n = 16) { return this.add(new THREE.SphereGeometry(r, n, n * .75 | 0), o); }
  tor(r: number, t: number, o: PO = {}, arc = 6.2832) { return this.add(new THREE.TorusGeometry(r, t, 8, 22, arc), o); }
  lathe(pr: [number, number][], o: PO = {}, n = 18) { return this.add(new THREE.LatheGeometry(pr.map(q => new THREE.Vector2(...q)), n), o); }
  ext(shape: [number, number][], depth: number, o: PO = {}) { const s = new THREE.Shape(shape.map(q => new THREE.Vector2(...q))); return this.add(new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: false }), o); }
  geo() { const g = mergeGeometries(this.parts)!; g.computeBoundingSphere(); return g; }
}
/** Shared material for kit geometry. aK = (roughness, metalness, emissive at night). */
export function kitMat(inst = false): THREE.MeshStandardMaterial {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true });
  m.onBeforeCompile = s => {
    s.uniforms.uNight = U.uNight;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 aK;varying vec3 vK;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvK=aK;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vK;uniform float uNight;').replace('#include <roughnessmap_fragment>', 'float roughnessFactor=vK.x;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor=vK.y;').replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance+=vColor.rgb*(vK.z>0.?vK.z*uNight:-vK.z);');
  };
  m.customProgramCacheKey = () => 'kit' + inst; return m;
}
export const KM = kitMat();

/** Distance-culled pool of one model. Items are (x, y, z, rot, scale, r, g, b). */
export class Pool {
  items = new Map<string, Float32Array>(); meshes: THREE.InstancedMesh[]; n = 0;
  constructor(scene: THREE.Object3D, geo: { g: THREE.BufferGeometry; m: THREE.Material; t?: boolean }[], public max: number, public dist: number, shadow = true, public tint = false, public min = 0) {
    this.meshes = geo.map(({ g, m, t }) => { const i = new THREE.InstancedMesh(g, m, max); i.count = 0; i.visible = false; /* an empty pool still costs a material switch */ i.castShadow = shadow; i.receiveShadow = true; i.frustumCulled = false; if (tint && t !== false) i.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(max * 3).fill(1), 3); scene.add(i); return i; });
  }
  update(cx: number, cz: number, fx: number, fz: number, scale = 1) {
    const D = this.dist * scale, D2 = D * D, M2 = this.min * this.min, a = this.meshes[0].instanceMatrix.array as Float32Array, col = this.meshes[0].instanceColor?.array as Float32Array | undefined; let n = 0;
    for (const it of this.items.values()) for (let i = 0; i < it.length && n < this.max; i += 8) {
      const dx = it[i] - cx, dz = it[i + 2] - cz, d2 = dx * dx + dz * dz; if (d2 > D2 || d2 < M2 || (d2 > 900 && hidden(dx, dz, Math.sqrt(d2), fx, fz, 8))) continue;
      const s = it[i + 4], c = Math.cos(it[i + 3]) * s, k = Math.sin(it[i + 3]) * s, o = n * 16;
      a[o] = c; a[o + 1] = 0; a[o + 2] = -k; a[o + 3] = 0; a[o + 4] = 0; a[o + 5] = s; a[o + 6] = 0; a[o + 7] = 0; a[o + 8] = k; a[o + 9] = 0; a[o + 10] = c; a[o + 11] = 0; a[o + 12] = it[i]; a[o + 13] = it[i + 1]; a[o + 14] = it[i + 2]; a[o + 15] = 1;
      if (col) { col[n * 3] = it[i + 5]; col[n * 3 + 1] = it[i + 6]; col[n * 3 + 2] = it[i + 7]; } n++;
    }
    this.meshes.forEach((m, i) => { if (i) { (m.instanceMatrix.array as Float32Array).set(a.subarray(0, n * 16)); if (col && m.instanceColor) (m.instanceColor.array as Float32Array).set(col.subarray(0, n * 3)); } m.count = n; m.visible = n > 0; m.instanceMatrix.clearUpdateRanges(); m.instanceMatrix.addUpdateRange(0, n * 16); m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; }); this.n = n;
  }
}
