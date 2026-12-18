/** Turns a list of rounded capsules into one seamless skin: the capsules are melted together as a distance field, the surface is pulled out of it (surface nets),
 * and every vertex takes its colour and its bones from the capsules it came from. Used for the animals that have no scanned model. */
import * as THREE from 'three';

type P3 = readonly [number, number, number];
/** A capsule from a to b, radius r to r2. f squashes it along x, y, z. k is how softly it melts into the rest, in metres. cut: carve it out instead. */
export interface Part { a: P3; b?: P3; r: number; r2?: number; bone: string; c: string; f?: P3; k?: number }
export interface BoneDef { n: string; p: P3; up?: string }
export interface Skin { g: THREE.BufferGeometry; bones: BoneDef[] }

interface Q { ax: number; ay: number; az: number; dx: number; dy: number; dz: number; l2: number; r: number; r2: number; b: number; c: THREE.Color; fx: number; fy: number; fz: number; m: number; k: number }
const prep = (P: Part[], ids: Map<string, number>): Q[] => P.map(p => { const b = p.b ?? p.a, f = p.f ?? [1, 1, 1], dx = (b[0] - p.a[0]) / f[0], dy = (b[1] - p.a[1]) / f[1], dz = (b[2] - p.a[2]) / f[2]; return { ax: p.a[0], ay: p.a[1], az: p.a[2], dx, dy, dz, l2: dx * dx + dy * dy + dz * dz, r: p.r, r2: p.r2 ?? p.r, b: ids.get(p.bone)!, c: new THREE.Color(p.c), fx: 1 / f[0], fy: 1 / f[1], fz: 1 / f[2], m: Math.min(f[0], f[1], f[2]), k: p.k ?? .03 }; });
const one = (q: Q, x: number, y: number, z: number) => { const X = (x - q.ax) * q.fx, Y = (y - q.ay) * q.fy, Z = (z - q.az) * q.fz, t = q.l2 ? Math.min(1, Math.max(0, (X * q.dx + Y * q.dy + Z * q.dz) / q.l2)) : 0; return (Math.hypot(X - q.dx * t, Y - q.dy * t, Z - q.dz * t) - (q.r + (q.r2 - q.r) * t)) * q.m; };
function field(L: Q[], x: number, y: number, z: number) { let d = 9; for (const q of L) { const e = one(q, x, y, z); if (d > 8) { d = e; continue; } const h = Math.max(0, Math.min(1, .5 + .5 * (d - e) / q.k)); d = d + (e - d) * h - q.k * h * (1 - h); } return d; }

/** cell: size of one grid step in metres; smaller is smoother and slower. paint: last word on a vertex's colour. */
export function blob(parts: Part[], bones: BoneDef[], cell: number, paint?: (p: THREE.Vector3, n: THREE.Vector3, c: THREE.Color) => void): Skin {
  const ids = new Map(bones.map((b, i) => [b.n, i])), L = prep(parts, ids), lo = [9, 9, 9], hi = [-9, -9, -9];
  for (const p of parts) for (const e of [p.a, p.b ?? p.a]) for (let i = 0; i < 3; i++) { const r = Math.max(p.r, p.r2 ?? 0) * (p.f?.[i] ?? 1) + cell * 2 + .012; lo[i] = Math.min(lo[i], e[i] - r); hi[i] = Math.max(hi[i], e[i] + r); }
  const n = [0, 1, 2].map(i => Math.ceil((hi[i] - lo[i]) / cell) + 1), [nx, ny, nz] = n, F = new Float32Array(nx * ny * nz), at = (i: number, j: number, k: number) => i + nx * (j + ny * k);
  // blocks of four steps that the surface cannot reach are filled from their middle
  const S4 = 4, far = cell * S4 * Math.sqrt(3) / 2 + cell; for (let k0 = 0; k0 < nz; k0 += S4) for (let j0 = 0; j0 < ny; j0 += S4) for (let i0 = 0; i0 < nx; i0 += S4) {
    const mid = field(L, lo[0] + (i0 + 1.5) * cell, lo[1] + (j0 + 1.5) * cell, lo[2] + (k0 + 1.5) * cell), all = Math.abs(mid) < far + .02; for (let k = k0; k < Math.min(nz, k0 + S4); k++) for (let j = j0; j < Math.min(ny, j0 + S4); j++) for (let i = i0; i < Math.min(nx, i0 + S4); i++) F[at(i, j, k)] = all ? field(L, lo[0] + i * cell, lo[1] + j * cell, lo[2] + k * cell) : mid;
  }
  const id = new Int32Array(F.length).fill(-1), pos: number[] = [], idx: number[] = [], C: [number, number, number][] = [[0, 0, 0], [1, 0, 0], [0, 1, 0], [1, 1, 0], [0, 0, 1], [1, 0, 1], [0, 1, 1], [1, 1, 1]], E = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    const v = C.map(c => F[at(i + c[0], j + c[1], k + c[2])]); let x = 0, y = 0, z = 0, m = 0; for (const [a, b] of E) if (v[a] < 0 !== v[b] < 0) { const t = v[a] / (v[a] - v[b]); x += C[a][0] + (C[b][0] - C[a][0]) * t; y += C[a][1] + (C[b][1] - C[a][1]) * t; z += C[a][2] + (C[b][2] - C[a][2]) * t; m++; }
    if (m) { id[at(i, j, k)] = pos.length / 3; pos.push(lo[0] + (i + x / m) * cell, lo[1] + (j + y / m) * cell, lo[2] + (k + z / m) * cell); }
  }
  const quad = (a: number, b: number, c: number, d: number, flip: boolean) => { if (a < 0 || b < 0 || c < 0 || d < 0) return; if (flip) idx.push(a, c, b, a, d, c); else idx.push(a, b, c, a, c, d); };
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
    const s = F[at(i, j, k)] < 0; if (s !== F[at(i + 1, j, k)] < 0) quad(id[at(i, j - 1, k - 1)], id[at(i, j, k - 1)], id[at(i, j, k)], id[at(i, j - 1, k)], !s);
    if (s !== F[at(i, j + 1, k)] < 0) quad(id[at(i - 1, j, k - 1)], id[at(i - 1, j, k)], id[at(i, j, k)], id[at(i, j, k - 1)], !s);
    if (s !== F[at(i, j, k + 1)] < 0) quad(id[at(i - 1, j - 1, k)], id[at(i, j - 1, k)], id[at(i, j, k)], id[at(i - 1, j, k)], !s);
  }
  const N = pos.length / 3, nor = new Float32Array(N * 3), col = new Float32Array(N * 3), si = new Uint16Array(N * 4), sw = new Float32Array(N * 4), v = new THREE.Vector3(), nn = new THREE.Vector3(), c = new THREE.Color(), h = cell * .6;
  for (let i = 0; i < N; i++) {
    v.fromArray(pos, i * 3); const { x, y, z } = v; nn.set(field(L, x + h, y, z) - field(L, x - h, y, z), field(L, x, y + h, z) - field(L, x, y - h, z), field(L, x, y, z + h) - field(L, x, y, z - h)).normalize(); nn.toArray(nor, i * 3);
    const w = new Map<number, number>(); let t = 0, r = 0, g = 0, b = 0; const D = L.map(q => one(q, x, y, z)), min = Math.min(...D); L.forEach((q, j) => { const e = Math.exp(-(D[j] - min) / .012), s = Math.exp(-(D[j] - min) / .022); r += q.c.r * e; g += q.c.g * e; b += q.c.b * e; t += e; w.set(q.b, (w.get(q.b) ?? 0) + s); });
    c.setRGB(r / t, g / t, b / t, THREE.LinearSRGBColorSpace); paint?.(v, nn, c); c.toArray(col, i * 3); const top = [...w].sort((a, e) => e[1] - a[1]).slice(0, 4), S = top.reduce((a, e) => a + e[1], 0); top.forEach(([bn, e], j) => { si[i * 4 + j] = bn; sw[i * 4 + j] = e / S; });
  }
  const G3 = new THREE.BufferGeometry(); G3.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); G3.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); G3.setAttribute('color', new THREE.BufferAttribute(col, 3)); G3.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4)); G3.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4)); G3.setIndex(idx); return { g: G3, bones };
}
/** One animal from a finished skin: its own skeleton, shared geometry. */
export function rig(s: Skin, m: THREE.Material) {
  const B: Record<string, THREE.Bone> = {}, list: THREE.Bone[] = [], P = new Map(s.bones.map(b => [b.n, b.p])); let top!: THREE.Bone; for (const d of s.bones) { const b = new THREE.Bone(); b.name = d.n; const u = d.up ? P.get(d.up)! : [0, 0, 0]; b.position.set(d.p[0] - u[0], d.p[1] - u[1], d.p[2] - u[2]); if (d.up) B[d.up].add(b); else top = b; B[d.n] = b; list.push(b); }
  const mesh = new THREE.SkinnedMesh(s.g, m); mesh.add(top); mesh.updateMatrixWorld(true); mesh.bind(new THREE.Skeleton(list)); mesh.castShadow = mesh.receiveShadow = true; mesh.frustumCulled = false; return { mesh, B };
}
