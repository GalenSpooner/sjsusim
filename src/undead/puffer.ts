/** Clothes for Undead: an orange puffer jacket grown from the sweater mesh, its hood, and big black glasses. */
import * as THREE from 'three';
import type { Person } from '../npc/chars';

const V = THREE.Vector3;
const ORANGE = '#f0620f', ROW = .088, SLEEVE = .078;
const smooth = THREE.MathUtils.smoothstep;
/** Cross section of one stuffed row: a fat tube between two tight seams. */
const tube = (u: number) => Math.pow(Math.abs(Math.sin(u * Math.PI)), .55);

/** Shiny nylon. Seams are darkened by the aSeam attribute, 0 in a seam and 1 on top of a row. */
function nylon(zip: boolean) {
  const m = new THREE.MeshStandardMaterial({ color: ORANGE, roughness: .46, side: THREE.DoubleSide });
  m.onBeforeCompile = s => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float aSeam;varying float vSeam;varying vec3 vRest;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvSeam=aSeam;vRest=position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vSeam;varying vec3 vRest;')
      .replace('#include <color_fragment>', `#include <color_fragment>\ndiffuseColor.rgb*=mix(.45,1.,smoothstep(0.,.6,vSeam));if(!gl_FrontFacing)diffuseColor.rgb*=.3;${zip ? 'if(abs(vRest.x)<.007&&vRest.z>.02)diffuseColor.rgb=vec3(.02);' : ''}`)
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n{vec3 w=vRest*vec3(95.,38.,95.);float b=sin(w.x+sin(w.y)*1.6)*sin(w.z+sin(w.y*1.3)*1.4);vec3 px=dFdx(-vViewPosition),py=dFdy(-vViewPosition),r1=cross(py,normal),r2=cross(normal,px);float det=dot(px,r1);vec3 gr=sign(det)*(dFdx(b)*r1+dFdy(b)*r2)*.0016*(1.3-vSeam);normal=normalize(abs(det)*normal-gr);}');
  };
  m.customProgramCacheKey = () => 'puffer' + zip; return m;
}

/** Rest position of every joint, in meters. The rig rests with unrotated bones, so a vertex in joint space plus this is its place on the standing body. */
function rest(sk: THREE.Skeleton) {
  const k = sk.bones.findIndex(b => b.name === 'pelvis'), at = (i: number) => new V().setFromMatrixPosition(sk.boneInverses[i]), o = at(k), base = new V(0, .95, -.066);
  return sk.bones.map((_, i) => base.clone().add(o).sub(at(i)));
}

/** Replaces the sweater with the jacket: same skinning, finer mesh, pushed out along its normals into stuffed rows. */
function jacket(p: Person) {
  const src = p.meshes(false).find(m => /^cloth0/.test(m.name || m.parent?.name || ''))!, sk = src.skeleton, g = src.geometry, R = rest(sk), P = g.attributes.position, SI = g.attributes.skinIndex, SW = g.attributes.skinWeight, v = new V();
  // weld by place, so texture seams do not split the cloth
  const key = new Map<string, number>(), pos: THREE.Vector3[] = [], w: Map<number, number>[] = [], id: number[] = [];
  for (let i = 0; i < P.count; i++) {
    const j0 = SI.getX(i); v.fromBufferAttribute(P, i).applyMatrix4(sk.boneInverses[j0]).add(R[j0]); const k = v.toArray().map(e => Math.round(e * 1500)).join(); let n = key.get(k);
    if (n === undefined) { n = pos.length; key.set(k, n); pos.push(v.clone()); const m = new Map<number, number>(); for (let c = 0; c < 4; c++) { const q = SW.getComponent(i, c); if (q > 0) m.set(SI.getComponent(i, c), (m.get(SI.getComponent(i, c)) ?? 0) + q); } w.push(m); } id.push(n);
  }
  let tri: number[] = []; const ix = g.index!; for (let i = 0; i < ix.count; i += 3) { const a = id[ix.getX(i)], b = id[ix.getX(i + 1)], c = id[ix.getX(i + 2)]; if (a !== b && b !== c && a !== c) tri.push(a, b, c); }
  const normals = () => { const n = pos.map(() => new V()), e = new V(), f = new V(); for (let i = 0; i < tri.length; i += 3) { const [a, b, c] = [tri[i], tri[i + 1], tri[i + 2]]; e.subVectors(pos[b], pos[a]); f.subVectors(pos[c], pos[a]); e.cross(f); n[a].add(e); n[b].add(e); n[c].add(e); } n.forEach(q => q.normalize()); return n; };
  // one split of every triangle: rows need a few vertices across
  const mid = new Map<string, number>(), half = (a: number, b: number) => { const k = a < b ? `${a},${b}` : `${b},${a}`; let n = mid.get(k); if (n === undefined) { n = pos.length; mid.set(k, n); pos.push(pos[a].clone().add(pos[b]).multiplyScalar(.5)); const m = new Map<number, number>(); for (const q of [a, b]) for (const [j, x] of w[q]) m.set(j, (m.get(j) ?? 0) + x / 2); w.push(m); } return n; };
  const fine: number[] = []; for (let i = 0; i < tri.length; i += 3) { const [a, b, c] = [tri[i], tri[i + 1], tri[i + 2]], x = half(a, b), y = half(b, c), z = half(c, a); fine.push(a, x, z, x, b, y, z, y, c, x, y, z); } tri = fine;
  // the even out pass removes the knit pattern of the sweater
  const near: Set<number>[] = pos.map(() => new Set()), edges = new Map<string, number>(); for (let i = 0; i < tri.length; i += 3) for (let k = 0; k < 3; k++) { const a = tri[i + k], b = tri[i + (k + 1) % 3]; near[a].add(b); near[b].add(a); const q = a < b ? `${a},${b}` : `${b},${a}`; edges.set(q, (edges.get(q) ?? 0) + 1); }
  const rim = new Set<number>(); for (const [k, n] of edges) if (n === 1) k.split(',').forEach(e => rim.add(+e));
  for (let r = 0; r < 6; r++) { const q = pos.map((o, i) => { const L = rim.has(i) ? [...near[i]].filter(j => rim.has(j)) : [...near[i]], s = new V(); for (const j of L) s.add(pos[j]); return s.multiplyScalar(1 / L.length).lerp(o, .4); }); q.forEach((o, i) => pos[i].copy(o)); }
  const edge = [...rim].map(i => pos[i].clone()), J = (n: string) => R[sk.bones.findIndex(b => b.name === n)], names = sk.bones.map(b => b.name), N = normals(), seam = new Float32Array(pos.length), out = pos.map(o => o.clone());
  for (let i = 0; i < pos.length; i++) {
    const o = pos[i]; let arm = 0; for (const [j, x] of w[i]) if (/^(upperarm|lowerarm|hand|thumb|index|middle|ring|pinky)/.test(names[j])) arm += x;
    const s = o.x > 0 ? 'l' : 'r', A = J('upperarm_' + s), B = J('lowerarm_' + s), C = J('hand_' + s), ab = B.clone().sub(A), bc = C.clone().sub(B), t1 = o.clone().sub(A).dot(ab) / ab.length(), t2 = o.clone().sub(B).dot(bc) / bc.length(), along = t2 > 0 ? ab.length() + t2 : Math.min(t1, ab.length());
    const body = tube((o.y - .9) / ROW), slv = tube(along / SLEEVE), k = smooth(arm, .4, .6), row = THREE.MathUtils.lerp(body, slv, k), join = .55 + .45 * smooth(Math.abs(arm - .5), 0, .22); let d = 9; for (const e of edge) d = Math.min(d, e.distanceToSquared(o)); d = smooth(Math.sqrt(d), 0, .045);
    const wob = 1 + .12 * Math.sin(o.x * 41 + o.y * 13) * Math.sin(o.z * 37 + o.y * 9); seam[i] = row * join * Math.max(.5, d); out[i].addScaledVector(N[i], THREE.MathUtils.lerp(.012, THREE.MathUtils.lerp(.026 + .04 * row * wob, .016 + .03 * row * wob, k) * join, d));
  }
  // the armpit folds hard when the arm drops, so its rows are softened
  const pit = pos.map((_, i) => { let a = 0; for (const [j, x] of w[i]) if (/^(upperarm|lowerarm)/.test(names[j])) a += x; return a > .12 && a < .88 && !rim.has(i); }); for (let r = 0; r < 3; r++) { const q = out.map((o, i) => { if (!pit[i]) return o; const s = new V(); for (const j of near[i]) s.add(out[j]); return s.multiplyScalar(1 / near[i].size).lerp(o, .4); }); q.forEach((o, i) => out[i] = o); }
  out.forEach((o, i) => pos[i].copy(o)); const n2 = normals(), n = pos.length, pa = new Float32Array(n * 3), na = new Float32Array(n * 3), si = new Uint16Array(n * 4), sw = new Float32Array(n * 4);
  for (let i = 0; i < n; i++) { pos[i].toArray(pa, i * 3); n2[i].toArray(na, i * 3); const L = [...w[i]].sort((a, b) => b[1] - a[1]).slice(0, 4), t = L.reduce((a, b) => a + b[1], 0); L.forEach(([j, x], c) => { si[i * 4 + c] = j; sw[i * 4 + c] = x / t; }); }
  const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.BufferAttribute(pa, 3)); G.setAttribute('normal', new THREE.BufferAttribute(na, 3)); G.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4)); G.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4)); G.setAttribute('aSeam', new THREE.BufferAttribute(seam, 1)); G.setIndex(tri);
  const m = new THREE.SkinnedMesh(G, nylon(true)); m.name = 'jacket'; m.castShadow = m.receiveShadow = true; m.frustumCulled = false; p.inner.add(m); m.bind(new THREE.Skeleton(sk.bones, R.map(r => new THREE.Matrix4().makeTranslation(-r.x, -r.y, -r.z))), new THREE.Matrix4());
  // the sweater itself never shows again, at any distance
  for (const L of [p.meshes(false), p.meshes(true)]) for (let i = L.length - 1; i >= 0; i--) if (/^cloth0/.test(L[i].name || L[i].parent?.name || '')) { L[i].visible = false; L.splice(i, 1); }
}

/** Hood up: a stuffed shell around the skull with a fat rim, plus a collar that hides where it meets the jacket. Built around the head joint. */
const HOOD = new V(0, .055, 0), RX = .104, RY = .124, RZ = .12;
function hood(p: Person) {
  const U = 48, W = 36, a0 = 1.1, pos: number[] = [], seam: number[] = [], ix: number[] = [], c = HOOD;
  for (let j = 0; j <= W; j++) for (let i = 0; i <= U; i++) {
    const t = j / W, th = i / U * Math.PI * 2, rimT = .13; let a: number, r: number, s: number;
    if (t < rimT) { const q = t / rimT * Math.PI * 1.25; a = a0 + .02 - Math.cos(q - .6) * .075; r = 1 + Math.sin(q - .6) * .13; s = .35 + .65 * Math.sin(Math.min(1, t / rimT) * Math.PI); } // the rolled rim around the face
    else { const q = (t - rimT) / (1 - rimT); a = a0 + .03 + q * (Math.PI - a0 - .03); s = tube(q * 4); r = 1.02 + .085 * s; }
    const sn = Math.sin(a), low = Math.max(0, -Math.sin(th)) * sn, x = RX * r * sn * Math.cos(th) * (1 - low * .12), y = RY * r * sn * Math.sin(th) * (Math.sin(th) > 0 ? 1 - .12 * smooth(a0 + .75 - a, 0, .75) : 1 + .25 * smooth(a0 + .6 - a, 0, .6)) + (1 - Math.cos(a)) * .006, z = RZ * r * Math.cos(a) - Math.max(0, Math.sin(th)) * Math.max(0, -Math.cos(a)) * .02;
    pos.push(c.x + x, c.y + y, c.z + z); seam.push(s);
  }
  for (let j = 0; j < W; j++) for (let i = 0; i < U; i++) { const a = j * (U + 1) + i, b = a + 1, d = a + U + 1, e = d + 1; ix.push(a, d, b, b, d, e); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('aSeam', new THREE.Float32BufferAttribute(seam, 1)); g.setIndex(ix); g.computeVertexNormals();
  const m = new THREE.Mesh(g, nylon(false)); m.name = 'hood'; m.castShadow = m.receiveShadow = true; p.bones.Head.add(m);
  const collar = new THREE.Group(); for (const [y, r, f] of [[-.034, .118, .036], [.014, .104, .032]]) { const t = new THREE.TorusGeometry(r, f, 14, 40); t.rotateX(Math.PI / 2); t.scale(1.06, 1, 1); t.setAttribute('aSeam', new THREE.Float32BufferAttribute(new Float32Array(t.attributes.position.count).fill(1), 1)); const q = new THREE.Mesh(t, nylon(false)); q.position.set(0, y, .012); q.castShadow = q.receiveShadow = true; collar.add(q); }
  collar.rotation.x = .3; /* lower in front, clear of the chin */ p.bones.neck_01.add(collar);
}

/** Thick black frames with clear lenses, placed on this head's own eyes. */
function glasses(p: Person) {
  const e = p.meshes(false).find(m => /^eyes/.test(m.name || m.parent?.name || ''))!, hd = e.skeleton.bones.findIndex(b => b.name === 'Head'), B = new THREE.Box3(), v = new V(), P = e.geometry.attributes.position; for (let i = 0; i < P.count; i++) B.expandByPoint(v.fromBufferAttribute(P, i).applyMatrix4(e.skeleton.boneInverses[hd]));
  const eye = B.getCenter(new V()), ex = (B.max.x - B.min.x) / 2 - .012, W = .028, H = .0235, T = .007, black = new THREE.MeshStandardMaterial({ color: '#08080a', roughness: .22 }), lens = new THREE.MeshStandardMaterial({ color: '#050507', roughness: .06, transparent: true, opacity: .16, side: THREE.DoubleSide }), o = new THREE.Group();
  const box = (s: THREE.Shape | THREE.Path, w: number, h: number, r: number) => { s.moveTo(-w + r, -h); s.lineTo(w - r, -h); s.quadraticCurveTo(w, -h, w, -h + r); s.lineTo(w, h - r); s.quadraticCurveTo(w, h, w - r, h); s.lineTo(-w + r, h); s.quadraticCurveTo(-w, h, -w, h - r); s.lineTo(-w, -h + r); s.quadraticCurveTo(-w, -h, -w + r, -h); return s; };
  for (const s of [1, -1]) {
    const f = box(new THREE.Shape(), W + T, H + T, .014) as THREE.Shape; f.holes.push(box(new THREE.Path(), W, H, .011) as THREE.Path); const x = s * Math.max(ex, W + T + .002);
    const fr = new THREE.Mesh(new THREE.ExtrudeGeometry(f, { depth: .007, bevelEnabled: true, bevelSize: .0015, bevelThickness: .0015, bevelSegments: 2, curveSegments: 8 }), black), ln = new THREE.Mesh(new THREE.ShapeGeometry(box(new THREE.Shape(), W, H, .011) as THREE.Shape, 8), lens); fr.position.set(x, 0, 0); ln.position.set(x, 0, .004); fr.castShadow = true;
    const arm = new THREE.Mesh(new THREE.BoxGeometry(.005, .011, .1), black); arm.position.set(s * (Math.abs(x) + W + T - .002), .012, -.048); o.add(fr, ln, arm);
  }
  const br = new THREE.Mesh(new THREE.BoxGeometry(.02, .008, .007), black); br.position.set(0, .008, .0035); o.add(br); o.position.set(0, eye.y - .002, B.max.z + .012); o.name = 'glasses'; p.bones.Head.add(o);
}

/** Presses the hair flat where the hood sits on it, and leaves the fringe in the opening alone. */
function tuckHair(p: Person) {
  for (const L of [p.meshes(false), p.meshes(true)]) for (const m of L) {
    if ((m.material as THREE.Material).customProgramCacheKey() !== 'charfalsetruefalsefalse' || m.userData.tucked) continue; m.userData.tucked = true; const g = m.geometry = m.geometry.clone(), P = g.attributes.position, j = m.skeleton.bones.findIndex(b => b.name === 'Head'), inv = m.skeleton.boneInverses[j], back = inv.clone().invert(), v = new V(), o = new Float32Array(P.count * 3);
    for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).applyMatrix4(inv).sub(HOOD); const k = Math.hypot(v.x / RX, v.y / RY, v.z / RZ) / .95; if (k > 1) { const z = v.z; v.multiplyScalar(1 / k); if (z > .06) v.z = Math.min(z, .112); } v.add(HOOD).applyMatrix4(back).toArray(o, i * 3); }
    g.setAttribute('position', new THREE.BufferAttribute(o, 3));
  }
}

export function dressUndead(p: Person) { tuckHair(p); jacket(p); hood(p); glasses(p); }

/** Tripod with a phone in portrait, screen toward +z. The screen texture is drawn by the caller. */
export function tripod(screen: THREE.Texture) {
  const g = new THREE.Group(), dark = new THREE.MeshStandardMaterial({ color: '#17171a', roughness: .5, metalness: .3 }), up = new V(0, 1, 0), bar = (a: THREE.Vector3, b: THREE.Vector3, r: number) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, a.distanceTo(b), 10), dark); m.position.copy(a).add(b).multiplyScalar(.5); m.quaternion.setFromUnitVectors(up, b.clone().sub(a).normalize()); m.castShadow = true; g.add(m); };
  for (let i = 0; i < 3; i++) { const a = i / 3 * Math.PI * 2 + Math.PI, x = Math.sin(a), z = Math.cos(a), k = .45; bar(new V(x * .03, .92, z * .03), new V(x * .42 * k + x * .03 * (1 - k), .92 * (1 - k), z * .42 * k + z * .03 * (1 - k)), .013); bar(new V(x * .2, .515, z * .2), new V(x * .42, .012, z * .42), .009); bar(new V(x * .012, .56, z * .012), new V(x * .165, .6, z * .165), .005); }
  bar(new V(0, .5, 0), new V(0, 1.2, 0), .012); bar(new V(0, .86, 0), new V(0, .96, 0), .035); bar(new V(0, 1.17, 0), new V(0, 1.23, 0), .022);
  const ph = new THREE.Group(), body = new THREE.Mesh(new THREE.BoxGeometry(.078, .16, .009), dark), face = new THREE.Mesh(new THREE.PlaneGeometry(.072, .152), new THREE.MeshBasicMaterial({ map: screen, toneMapped: false })), clampM = new THREE.Mesh(new THREE.BoxGeometry(.09, .022, .022), dark); face.position.z = .0052; clampM.position.set(0, -.08, -.002); body.castShadow = true; ph.add(body, face, clampM); ph.position.y = 1.325; g.add(ph); return g;
}
