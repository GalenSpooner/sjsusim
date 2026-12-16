/** Cheaper stand-ins for busy meshes, and the view cone used to skip what the camera cannot see. */
import * as THREE from 'three';
/** Meshes on this layer are drawn into the sun's shadow map only. */
export const SHADOW_ONLY = 1;
/** Cosine of half the horizontal view angle with some slack, set once a frame. -1 turns the test off, as when looking steeply down. */
export const view = { c: -1, set(cam: THREE.PerspectiveCamera, fy: number) { this.c = Math.abs(fy) > .55 ? -1 : Math.cos(Math.min(1.5, Math.atan(Math.tan(cam.fov * Math.PI / 360) * cam.aspect) / Math.sqrt(1 - fy * fy) + .1)); } };
/** True when something of radius r at offset (dx, dz) and distance d is outside the view. (fx, fz) is the flat view direction. */
export const hidden = (dx: number, dz: number, d: number, fx: number, fz: number, r: number) => dx * fx + dz * fz + r < d * view.c;
function pick(g: THREE.BufferGeometry, idx: number[]): THREE.BufferGeometry {
  const map = new Map<number, number>(), old: number[] = [], ix = idx.map(i => { let k = map.get(i); if (k === undefined) { k = old.length; old.push(i); map.set(i, k); } return k; }), o = new THREE.BufferGeometry();
  for (const n in g.attributes) { const a = g.attributes[n] as THREE.BufferAttribute; if ((a as unknown as THREE.InstancedBufferAttribute).isInstancedBufferAttribute) continue; const s = a.itemSize, T = a.array.constructor as new (n: number) => Float32Array, src = a.array, r = new T(old.length * s); old.forEach((v, i) => { for (let k = 0; k < s; k++) r[i * s + k] = src[v * s + k]; }); o.setAttribute(n, new THREE.BufferAttribute(r, s, a.normalized)); }
  o.setIndex(ix); return o;
}
/** Merges all vertices that share a grid cell of size s. Vertices from different parts (by tag) stay apart. */
export function cluster(g: THREE.BufferGeometry, s: number, tag: (i: number) => number = () => 0): THREE.BufferGeometry {
  const p = g.attributes.position, first = new Map<string, number>(), to = new Int32Array(p.count); for (let i = 0; i < p.count; i++) { const k = `${Math.round(p.getX(i) / s)},${Math.round(p.getY(i) / s)},${Math.round(p.getZ(i) / s)},${tag(i)}`; let f = first.get(k); if (f === undefined) first.set(k, f = i); to[i] = f; }
  const n = g.index ? g.index.count : p.count, at = (i: number) => to[g.index ? g.index.getX(i) : i], seen = new Set<string>(), out: number[] = []; for (let i = 0; i + 2 < n; i += 3) { const a = at(i), b = at(i + 1), c = at(i + 2); if (a === b || b === c || a === c) continue; const k = [a, b, c].sort((x, y) => x - y).join(); if (seen.has(k)) continue; seen.add(k); out.push(a, b, c); } return pick(g, out);
}
/** Keeps one leaf card in every `keep` and grows it so the crown stays as full. */
export function thin(g: THREE.BufferGeometry, keep: number, grow: number): THREE.BufferGeometry {
  const ix = g.index!, n = g.attributes.position.count, up = Int32Array.from({ length: n }, (_, i) => i), root = (i: number) => { while (up[i] !== i) i = up[i] = up[up[i]]; return i; }; for (let i = 0; i < ix.count; i += 3) { const a = root(ix.getX(i)); up[root(ix.getX(i + 1))] = a; up[root(ix.getX(i + 2))] = root(a); }
  const id = new Map<number, number>(), out: number[] = []; for (let i = 0; i < ix.count; i += 3) { const r = root(ix.getX(i)); let k = id.get(r); if (k === undefined) id.set(r, k = id.size); if (k % keep === 0) out.push(ix.getX(i), ix.getX(i + 1), ix.getX(i + 2)); }
  const o = pick(g, out), P = o.attributes.position, j = o.index!, m = P.count, u2 = Int32Array.from({ length: m }, (_, i) => i), r2 = (i: number) => { while (u2[i] !== i) i = u2[i] = u2[u2[i]]; return i; }; for (let i = 0; i < j.count; i += 3) { u2[r2(j.getX(i + 1))] = r2(j.getX(i)); u2[r2(j.getX(i + 2))] = r2(j.getX(i)); }
  const c = new Map<number, [number, number, number, number]>(); for (let i = 0; i < m; i++) { const q = c.get(r2(i)) ?? c.set(r2(i), [0, 0, 0, 0]).get(r2(i))!; q[0] += P.getX(i); q[1] += P.getY(i); q[2] += P.getZ(i); q[3]++; } for (let i = 0; i < m; i++) { const q = c.get(r2(i))!, x = q[0] / q[3], y = q[1] / q[3], z = q[2] / q[3]; P.setXYZ(i, x + (P.getX(i) - x) * grow, y + (P.getY(i) - y) * grow, z + (P.getZ(i) - z) * grow); } return o;
}
