/** Bob the Mongoose's costume: golden cape, blue eye mask, lanyard and badge, all fitted to the body he is wearing. */
import * as THREE from 'three';
import { Person, type Look } from '../npc/chars';
import { COLS, PIN, Cape } from '../hero/cape';

const V = THREE.Vector3, BLUE = '#1f5fd6', GOLD = '#e2a41f';
export const LOOK: Look = { shape: 'm0', outfit: 5, hair: 3, skin: 2, tint: '#2f7bea', pant: '#80522f', hairTint: '#2a1e18', h: 1 };
interface Hit { p: THREE.Vector3; n: THREE.Vector3; si: number[]; sw: number[] }
/** Triangles of some of the body's parts, in the resting pose and in meters, seen from one bone. The bones all rest unrotated. */
class Shell {
  private P: THREE.Vector3[] = []; private S: number[][] = []; private W: number[][] = []; private F: number[] = [];
  constructor(ms: THREE.SkinnedMesh[], bone: string, keep: (w: (b: string) => number) => boolean) {
    for (const m of ms) {
      const g = m.geometry, sk = m.skeleton, M = sk.boneInverses[sk.bones.findIndex(b => b.name === bone)], A = g.attributes.position, si = g.attributes.skinIndex, sw = g.attributes.skinWeight, ix = g.index!, b0 = this.P.length, ok: boolean[] = [];
      for (let i = 0; i < A.count; i++) { this.P.push(new V().fromBufferAttribute(A, i).applyMatrix4(M)); const s = [0, 1, 2, 3].map(k => si.getComponent(i, k)), w = [0, 1, 2, 3].map(k => sw.getComponent(i, k)); this.S.push(s); this.W.push(w); ok.push(keep(n => s.reduce((a, j, k) => a + (sk.bones[j].name === n ? w[k] : 0), 0))); }
      for (let i = 0; i < ix.count; i += 3) { const t = [ix.getX(i), ix.getX(i + 1), ix.getX(i + 2)]; if (t.every(q => ok[q])) this.F.push(...t.map(q => q + b0)); }
    }
  }
  /** Outermost surface along a ray that starts inside. */
  ray(o: THREE.Vector3, d: THREE.Vector3): Hit | null {
    const r = new THREE.Ray(o, d), q = new V(), F = this.F, P = this.P; let best = -1, t = -1; for (let i = 0; i < F.length; i += 3) { if (r.intersectTriangle(P[F[i]], P[F[i + 1]], P[F[i + 2]], false, q)) { const l = q.distanceToSquared(o); if (l > t) { t = l; best = i; } } } if (best < 0) return null;
    const p = o.clone().addScaledVector(d, Math.sqrt(t)), f = [F[best], F[best + 1], F[best + 2]], n = P[f[1]].clone().sub(P[f[0]]).cross(P[f[2]].clone().sub(P[f[0]])).normalize(), c = f.slice().sort((a, b) => P[a].distanceToSquared(p) - P[b].distanceToSquared(p))[0]; if (n.dot(d) < 0) n.negate(); return { p, n, si: this.S[c], sw: this.W[c] };
  }
  get points() { return this.P; }
}
function card() {
  const c = document.createElement('canvas'); c.width = 320; c.height = 460; const x = c.getContext('2d')!; x.fillStyle = '#f6f4ee'; x.fillRect(0, 0, 320, 460); x.fillStyle = BLUE; x.fillRect(0, 0, 320, 92); x.fillStyle = '#fff'; x.textAlign = 'center'; x.font = '800 46px Arial, sans-serif'; x.fillText('PRESIDENT', 160, 62);
  x.fillStyle = '#cfdcf4'; x.fillRect(95, 112, 130, 140); x.fillStyle = '#3a2e29'; x.beginPath(); x.arc(160, 168, 40, 0, 7); x.fill(); x.fillStyle = '#c48f65'; x.beginPath(); x.ellipse(160, 180, 32, 39, 0, 0, 7); x.fill(); x.fillStyle = BLUE; x.fillRect(124, 164, 72, 20); x.fillStyle = '#fff'; x.beginPath(); x.ellipse(143, 174, 9, 5, 0, 0, 7); x.ellipse(177, 174, 9, 5, 0, 0, 7); x.fill(); x.fillStyle = '#2f7bea'; x.fillRect(112, 226, 96, 26);
  x.fillStyle = '#16181d'; x.font = '800 40px Arial, sans-serif'; x.fillText('BOB', 160, 300); x.font = '600 25px Arial, sans-serif'; x.fillText('THE MONGOOSE', 160, 332); x.font = '500 20px Arial, sans-serif'; x.fillStyle = '#555'; x.fillText('Club name:', 160, 372);
  x.strokeStyle = '#111'; x.lineWidth = 9; x.lineJoin = 'round'; x.beginPath(); for (let i = 0; i <= 26; i++) x.lineTo(52 + i * 8.3, i % 2 ? 392 : 424); x.stroke(); x.beginPath(); for (let i = 0; i <= 20; i++) x.lineTo(54 + i * 10.6, i % 2 ? 420 : 396); x.stroke(); // he crossed it out himself
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
export class BobBody {
  cape!: Cape; capeMesh!: THREE.Mesh; clasps: THREE.Mesh[] = []; private pins: { p: THREE.Vector3; si: number[]; sw: number[] }[] = []; private at: THREE.Vector3[] = []; private sk!: THREE.Skeleton; private badge = new THREE.Group(); private blushM!: THREE.MeshBasicMaterial; private t = 0; private last = new V(); private sway = 0; private ms: THREE.Matrix4[] = [];
  /** 0 to 1: how embarrassed he is. */ blush = 0; private bl = 0; gust = new V(); floor = -99;
  private constructor(public person: Person) { }
  static async make(scene: THREE.Scene) { const b = new BobBody(await Person.make({ ...LOOK })); scene.add(b.person.root); b.fit(); scene.add(b.capeMesh, ...b.clasps); return b; }
  private fit() {
    const p = this.person, L = p.meshes(false), nm = (m: THREE.Object3D) => m.name || m.parent?.name || '', body = L.filter(m => /^(body|cloth)/.test(nm(m))), B = p.bones; this.sk = body[0].skeleton;
    const own = (m: THREE.SkinnedMesh) => { const o = m.material as THREE.MeshStandardMaterial, c = o.clone(); c.onBeforeCompile = o.onBeforeCompile; c.customProgramCacheKey = o.customProgramCacheKey; return m.material = c; }, cloth = new THREE.TextureLoader().load('assets/chars/c_bob.webp'); cloth.colorSpace = THREE.SRGBColorSpace; cloth.flipY = false; cloth.anisotropy = 8;
    for (const m of [...L, ...p.meshes(true)]) { const n = nm(m); if (/^shoes/.test(n)) { const c = own(m); c.map = null; c.color.set('#0c0c0e'); c.roughness = .55; } else if (/^cloth0/.test(n)) own(m).map = cloth; else if (/^body/.test(n)) own(m).color.set('#f2caa4'); }
    // cape, held along the shoulders
    const up = B.neck_01.position.clone(), T = new Shell(body, 'spine_03', w => w('Head') < .3 && w('upperarm_l') + w('upperarm_r') < .6), O = new V(0, up.y - .06, up.z - .005), I3 = this.sk.boneInverses[this.sk.bones.findIndex(b => b.name === 'spine_03')].clone().invert(); let last: Hit | null = null;
    for (let r = 0; r < PIN; r++) for (let c = 0; c < COLS; c++) { const f = (c / (COLS - 1) - .5) * 2, k = r / (PIN - 1), ph = THREE.MathUtils.degToRad(118 - 26 * k) * f, side = Math.sin(ph) ** 2, el = THREE.MathUtils.degToRad(46 * (1 - k) + (4 + 24 * side) * k), h: Hit | null = T.ray(O, new V(Math.sin(ph) * Math.cos(el), Math.sin(el), -Math.cos(ph) * Math.cos(el))) ?? last; if (!h) continue; last = h; this.pins.push({ p: h.p.clone().addScaledVector(h.n, .016).applyMatrix4(I3), si: h.si, sw: h.sw }); }
    this.ms = this.sk.bones.map(() => new THREE.Matrix4()); p.root.updateWorldMatrix(true, true); this.readPins(); this.cape = new Cape(this.at); const gold = new THREE.MeshStandardMaterial({ color: '#dd9d18', roughness: .42, metalness: .45, side: THREE.DoubleSide }); this.capeMesh = new THREE.Mesh(this.cape.g, gold); this.capeMesh.castShadow = this.capeMesh.receiveShadow = true; this.capeMesh.frustumCulled = false;
    for (let i = 0; i < 2; i++) { const g = new THREE.SphereGeometry(.018, 16, 10); g.scale(1, .55, 1); const c = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: GOLD, roughness: .3, metalness: .85 })); c.castShadow = true; this.clasps.push(c); }
    this.lanyard(T, up); this.mask(L, nm);
  }
  /** A ribbon from behind the neck, over both collarbones, to a card on the chest. */
  private lanyard(T: Shell, up: THREE.Vector3) {
    const S3 = this.person.bones.spine_03, yb = up.y - .235, mat = new THREE.MeshStandardMaterial({ color: '#143f9c', roughness: .7, side: THREE.DoubleSide });
    for (const s of [-1, 1]) {
      const pts: Hit[] = []; for (let i = 0; i <= 30; i++) { const t = i / 30; let h: Hit | null; if (t < .4) { const a = (1 - t / .4); h = T.ray(new V(s * .062, up.y - .11, up.z + .01), new V(0, Math.cos(a * 1.9 - .95), -Math.sin(a * 1.9 - .95)).normalize()); } else { const k = (t - .4) / .6; h = T.ray(new V(s * (.062 * (1 - k) ** 1.1 + .003), THREE.MathUtils.lerp(up.y - .045, yb, k), up.z), new V(0, 0, 1)); } if (h) pts.push(h); }
      const C = pts.map(h => h.p.clone().addScaledVector(h.n, .006)); for (let k = 0; k < 4; k++) for (let i = 1; i + 1 < C.length; i++) C[i].lerp(C[i - 1].clone().add(C[i + 1]).multiplyScalar(.5), .5); const pos: number[] = [], idx: number[] = []; C.forEach((c, i) => { const d = C[Math.min(i + 1, C.length - 1)].clone().sub(C[Math.max(0, i - 1)]).normalize(), w = d.cross(pts[i].n).normalize().multiplyScalar(.0065); pos.push(c.x - w.x, c.y - w.y, c.z - w.z, c.x + w.x, c.y + w.y, c.z + w.z); if (i) { const a = i * 2; idx.push(a - 2, a - 1, a, a, a - 1, a + 1); } });
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); const m = new THREE.Mesh(g, mat); m.castShadow = true; m.receiveShadow = true; S3.add(m); if (s === 1) this.badge.position.copy(C[C.length - 1]);
    }
    const face = new THREE.MeshStandardMaterial({ map: card(), roughness: .35 }), rim = new THREE.MeshStandardMaterial({ color: '#e9e7e0', roughness: .4 }), steel = new THREE.MeshStandardMaterial({ color: '#c8ccd2', roughness: .3, metalness: .9 }), c = new THREE.Mesh(new THREE.BoxGeometry(.066, .095, .0025), [rim, rim, rim, rim, face, rim]), k = new THREE.Mesh(new THREE.BoxGeometry(.014, .02, .006), steel); c.position.y = -.062; k.position.y = -.008; c.castShadow = true; this.badge.position.z += .006; this.badge.add(c, k); S3.add(this.badge);
  }
  /** A domino mask wrapped around the face, with the eyes cut out. */
  private mask(L: THREE.SkinnedMesh[], nm: (m: THREE.Object3D) => string) {
    const H = this.person.bones.Head, skin = new Shell(L.filter(m => nm(m).startsWith('body')), 'Head', w => w('Head') > .5), eyes = new Shell(L.filter(m => nm(m).startsWith('eyes')), 'Head', () => true).points, eb = new THREE.Box3().setFromPoints(eyes), ye = (eb.min.y + eb.max.y) / 2, xe = eb.max.x - .0145, zc = .01, ez = eb.max.z, ea = Math.atan2(xe, ez - zc), A = 1.2, HI = .04, NX = 72, NY = 24;
    const c = document.createElement('canvas'); c.width = 1024; c.height = 256; const x = c.getContext('2d')!, U = (a: number) => 512 + a / A * 512, W = (y: number) => 128 - y / HI * 128, shape = (path: [number, number][]) => { x.beginPath(); path.forEach(([a, y], i) => i ? x.lineTo(U(a), W(y)) : x.moveTo(U(a), W(y))); x.closePath(); };
    const top = (a: number) => .0135 + .0115 * Math.exp(-(((a - ea - .28) / .34) ** 2)) - .006 * Math.exp(-((a / .16) ** 2)), low = (a: number) => -.0135 - .0085 * Math.exp(-(((a - ea + .02) / .3) ** 2)) + .0095 * Math.exp(-((a / .13) ** 2)) + .02 * Math.max(0, (a - ea - .22) / .5), end = 1.12, P: [number, number][] = []; for (let i = -60; i <= 60; i++) { const a = i / 60 * end, q = Math.abs(a); P.push([a, Math.max(low(q), top(q)) === top(q) ? top(q) : low(q)]); } for (let i = 60; i >= -60; i--) { const a = i / 60 * end; P.push([a, Math.min(low(Math.abs(a)), top(Math.abs(a)) - .002)]); }
    x.fillStyle = BLUE; shape(P); x.fill(); x.strokeStyle = '#123a8c'; x.lineWidth = 7; x.lineJoin = 'round'; x.stroke(); x.globalCompositeOperation = 'destination-out'; for (const s of [-1, 1]) { const E: [number, number][] = []; for (let i = 0; i < 48; i++) { const t = i / 48 * 6.2832, k = Math.cos(t); E.push([s * (ea + .01 + k * .185), Math.sin(t) * (.0088 - .0016 * k) + k * .0022 + .0008]); } shape(E); x.fill(); x.globalCompositeOperation = 'source-atop'; x.lineWidth = 9; x.strokeStyle = '#0e2f75'; x.stroke(); x.globalCompositeOperation = 'destination-out'; }
    const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8; const R: number[][] = [], N: number[] = [], pos: number[] = [], uv: number[] = [], idx: number[] = [];
    for (let j = 0; j <= NY; j++) { R.push([]); for (let i = 0; i <= NX; i++) { const a = (i / NX * 2 - 1) * A, h = skin.ray(new V(0, ye + (1 - j / NY * 2) * HI, zc), new V(Math.sin(a), 0, Math.cos(a))); R[j].push(h ? h.p.clone().setY(0).sub(new V(0, 0, zc)).length() : R[j][i - 1] ?? .08); } }
    // it bridges the eye sockets instead of sinking into them
    for (let j = 0; j <= NY; j++) for (let i = 0; i <= NX; i++) { const a = Math.abs((i / NX * 2 - 1) * A), y = (1 - j / NY * 2) * HI, k = Math.exp(-(((a - ea) / .2) ** 2)) * Math.exp(-((y / .012) ** 2)); R[j][i] = Math.max(R[j][i], (ez - zc + .0015) / Math.cos(Math.min(a, .9)) * (1 - .02 * Math.max(0, a - ea)) * k + R[j][i] * (1 - k)); }
    for (let k = 0; k < 3; k++) { const Q = R.map(r => r.slice()); for (let j = 0; j <= NY; j++) for (let i = 0; i <= NX; i++) { const g = (b: number, d: number) => Q[THREE.MathUtils.clamp(b, 0, NY)][THREE.MathUtils.clamp(d, 0, NX)]; R[j][i] = Math.max(Q[j][i], (g(j - 1, i) + g(j + 1, i) + g(j, i - 1) + g(j, i + 1)) / 4); } }
    for (let j = 0; j <= NY; j++) for (let i = 0; i <= NX; i++) { const a = (i / NX * 2 - 1) * A, r = R[j][i] + .0032; pos.push(Math.sin(a) * r, ye + (1 - j / NY * 2) * HI, zc + Math.cos(a) * r); uv.push(i / NX, 1 - j / NY); if (i < NX && j < NY) { const q = j * (NX + 1) + i; idx.push(q, q + NX + 1, q + 1, q + 1, q + NX + 1, q + NX + 2); } } void N;
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map, alphaTest: .5, roughness: .55, side: THREE.DoubleSide })); m.castShadow = false; m.receiveShadow = true; H.add(m);
    // warm cheeks for when the club comes up
    const bc = document.createElement('canvas'); bc.width = bc.height = 64; const bx = bc.getContext('2d')!, gr = bx.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,60,60,1)'); gr.addColorStop(1, 'rgba(255,60,60,0)'); bx.fillStyle = gr; bx.fillRect(0, 0, 64, 64); this.blushM = new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(bc), transparent: true, opacity: 0, depthWrite: false });
    for (const s of [-1, 1]) { const q = new THREE.PlaneGeometry(.044, .03, 8, 6), A2 = q.attributes.position; for (let i = 0; i < A2.count; i++) { const a = s * .5 + A2.getX(i) / .09, y = ye - .036 + A2.getY(i), h = skin.ray(new V(0, y, zc), new V(Math.sin(a), 0, Math.cos(a))); if (h) { h.p.addScaledVector(h.n, .0012); A2.setXYZ(i, h.p.x, h.p.y, h.p.z); } } const b = new THREE.Mesh(q, this.blushM); H.add(b); }
  }
  set visible(v: boolean) { this.person.root.visible = this.capeMesh.visible = v; for (const c of this.clasps) c.visible = v; if (!v) this.cape.fresh = true; }
  get visible() { return this.person.root.visible; }
  private readPins() { const R = this.person.root.position, v = new V(), used = new Set(this.pins.flatMap(p => p.si)); for (const i of used) this.ms[i].multiplyMatrices(this.sk.bones[i].matrixWorld, this.sk.boneInverses[i]); this.pins.forEach((p, i) => { const o = this.at[i] ??= new V(); o.set(0, 0, 0); let s = 0; for (let k = 0; k < 4; k++) if (p.sw[k]) { o.addScaledVector(v.copy(p.p).applyMatrix4(this.ms[p.si[k]]), p.sw[k]); s += p.sw[k]; } o.divideScalar(s || 1).sub(R); }); }
  /** Call after the person has been posed and placed for the frame. */
  update(dt: number, wind: THREE.Vector3, dist = 3, seen = true) {
    if (!this.visible || dt <= 0) return; this.t += dt; const p = this.person, r = p.root, B = p.bones, R = r.position; r.updateWorldMatrix(true, true); this.bl += (this.blush - this.bl) * (1 - Math.exp(-4 * dt)); this.blushM.opacity = this.bl * .55; if (!seen || dist > 45) { this.capeMesh.position.copy(R); this.last.copy(R); return; } this.cape.hz = dist < 7 ? 70 : 55; this.cape.its = dist < 7 ? 4 : 3; this.readPins();
    const bone = (n: string) => B[n].getWorldPosition(new V()).sub(R), caps: number[][] = [], cap = (a: THREE.Vector3, b: THREE.Vector3, q: number) => caps.push([a.x, a.y, a.z, b.x, b.y, b.z, q]), sq = B.spine_03.getWorldQuaternion(new THREE.Quaternion()), X = new V(1, 0, 0).applyQuaternion(sq), F = new V(0, 0, 1).applyQuaternion(sq), pe = bone('pelvis'), s3 = bone('spine_03').addScaledVector(F, .02), nk = bone('neck_01');
    cap(pe.clone(), nk.clone().addScaledVector(F, .02), .135); for (const s of [-1, 1]) { const o2 = X.clone().multiplyScalar(s * .07), m = s3.clone().addScaledVector(X, s * .075); cap(pe.clone().add(o2), m, .135); cap(m, nk.clone().add(o2).addScaledVector(F, .01), .115); } for (const k of ['l', 'r']) { cap(bone('thigh_' + k), bone('calf_' + k), .105); cap(bone('calf_' + k), bone('foot_' + k), .08); cap(bone('upperarm_' + k), bone('lowerarm_' + k), .068); cap(bone('lowerarm_' + k), bone('hand_' + k), .055); }
    const vel = R.clone().sub(this.last).divideScalar(dt); this.last.copy(R); if (vel.length() > 30) vel.set(0, 0, 0); const w = vel.clone().negate().add(wind).add(this.gust); this.gust.multiplyScalar(Math.exp(-2 * dt));
    this.cape.step(dt, this.at, w, new V(0, -1, 0).applyQuaternion(r.quaternion), new V(0, 0, -1).applyQuaternion(r.quaternion), caps, [F.x, F.y, F.z, nk.dot(F) + .02], this.floor - R.y, this.t); this.capeMesh.position.copy(R); this.clasps.forEach((c, i) => { c.position.copy(R).add(this.at[(PIN - 2) * COLS + (i ? COLS - 1 : 0)]); c.quaternion.copy(sq); });
    const s = vel.dot(F); this.sway += (Math.min(.2, Math.abs(s) * .03) * Math.sin(this.t * 9) - this.sway) * Math.min(1, dt * 9); this.badge.rotation.set(-.06 - Math.abs(this.sway) * .6, 0, this.sway);
  }
}
