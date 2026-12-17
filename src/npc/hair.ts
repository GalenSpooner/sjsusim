/** Hair that moves. Long styles hang on short chains around the head, simulated in world space with air drag and a body to lie on; short and curly styles get a soft lag. */
import * as THREE from 'three';

type V = THREE.Vector3; const V = THREE.Vector3, M = THREE.Matrix4, Q = THREE.Quaternion;
/** Angles of the chains around the head, 0 at the back, positive to the wearer's left. */
const COLS = [-115, -60, 0, 60, 115].map(a => a * Math.PI / 180), EAR = .045, MID = new V(0, .1, .02);
/** Everything that depends only on the mesh. Positions are metres from the head joint, with the axes of the rest pose. */
interface Rig { geo: THREE.BufferGeometry; n: number; seg: number; joint: V[][]; blend: number[]; used: boolean[]; inv: THREE.Matrix4[]; toHead: THREE.Quaternion; toSpine: THREE.Quaternion; spine: V; /** How far forward (back chains) or back (front chains) each joint may go, seen from the upper back, so hair lies on the body. */ limit: number[][] }
const rigs = new WeakMap<THREE.BufferGeometry, Rig>();
const a = new V(), b = new V(), c = new V(), d = new V(), q0 = new Q(), q1 = new Q(), q2 = new Q(), sc = new V(), hp = new V(), sp = new V(), hq = new Q(), sq = new Q();

function build(g: THREE.BufferGeometry, hd: number, nk: number, sb: number, inv: THREE.Matrix4[]): Rig {
  const P = g.attributes.position, N = P.count, at = (i: number) => new V().setFromMatrixPosition(inv[i].clone().invert()), H = at(hd), s = a.setFromMatrixColumn(inv[hd], 0).length(), toRest = new M().makeScale(s, s, s).multiply(new M().makeTranslation(-H.x, -H.y, -H.z)), rest = (i: number) => at(i).sub(H).multiplyScalar(s), rot = (i: number) => { const q = new Q(); inv[i].decompose(b, q, c); return q; };
  const pos: V[] = []; let low = 1e9; for (let i = 0; i < N; i++) { const v = new V().fromBufferAttribute(P, i).applyMatrix4(toRest); pos.push(v); low = Math.min(low, v.y); }
  const len = EAR - low, n = len < .11 ? 0 : Math.min(6, Math.max(2, Math.round(len / .1))), seg = n ? len / n : 1, ang = (v: V) => Math.atan2(v.x, -(v.z - .01)), nc = COLS.length, sum = COLS.map(() => Array.from({ length: n + 1 }, () => new V())), cnt = COLS.map(() => new Array(n + 1).fill(0));
  const col = (v: V): [number, number] => { const t = ang(v); if (t <= COLS[0]) return [0, 0]; for (let i = 1; i < nc; i++) if (t < COLS[i]) return [i - 1, (t - COLS[i - 1]) / (COLS[i] - COLS[i - 1])]; return [nc - 1, 0]; };
  const si = new Uint16Array(N * 4), sw = new Float32Array(N * 4), B = inv.length, puff = B + nc * n;
  for (let i = 0; i < N; i++) {
    const v = pos[i], f = (EAR - v.y) / seg, [c0, t] = col(v), c1 = Math.min(nc - 1, c0 + 1); if (n && f > -.4) { const k = Math.min(n, Math.max(0, Math.round(f))), j = t < .5 ? c0 : c1; sum[j][k].add(v); cnt[j][k]++; }
    if (!n || f <= -.5) { const w = THREE.MathUtils.smoothstep(v.distanceTo(MID), .108, .17) * .85; si.set([hd, puff, 0, 0], i * 4); sw.set([1 - w, w, 0, 0], i * 4); continue; }
    const k = Math.min(n - 1, Math.floor(f + .5)), u = THREE.MathUtils.smoothstep(f, k - .5, k + .5), bone = (cc: number, kk: number) => kk < 0 ? hd : B + cc * n + kk; si.set([bone(c0, k - 1), bone(c1, k - 1), bone(c0, k), bone(c1, k)], i * 4); sw.set([(1 - u) * (1 - t), (1 - u) * t, u * (1 - t), u * t], i * 4);
  }
  const joint = COLS.map((_, j) => { const L: V[] = []; for (let k = 0; k <= n; k++) { const y = EAR - k * seg; L.push(cnt[j][k] > 2 ? sum[j][k].multiplyScalar(1 / cnt[j][k]).setY(y) : k ? L[k - 1].clone().setY(y) : new V(Math.sin(COLS[j]) * .08, y, -Math.cos(COLS[j]) * .09)); } return L; });
  const R = rest(nk), S = rest(sb), y1 = R.y / 2, y0 = R.y * 1.5, blend = Array.from({ length: n + 1 }, (_, k) => THREE.MathUtils.smoothstep(y1 - (EAR - k * seg), 0, y1 - y0)), geo = new THREE.BufferGeometry(); for (const k in g.attributes) geo.setAttribute(k, g.attributes[k]); geo.setIndex(g.index); geo.name = g.name; geo.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4)); geo.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4)); geo.boundingBox = g.boundingBox; geo.boundingSphere = g.boundingSphere;
  const out: THREE.Matrix4[] = []; for (const L of joint) for (let k = 0; k < n; k++) out.push(new M().makeTranslation(-L[k].x, -L[k].y, -L[k].z).multiply(toRest)); out.push(toRest.clone());
  return { geo, n, seg, joint, blend, used: cnt.map(e => e.slice(1).some(x => x > 2)), inv: out, toHead: rot(hd), toSpine: rot(sb), spine: S, limit: joint.map((L, j) => L.map((v, k) => (v.z - S.z) + (Math.abs(COLS[j]) < 1.6 ? 1 : -1) * (.006 + .05 * (1 - blend[k])))) };
}

/** Steady wind with slow gusts, shared by everyone. */
export const breeze = (t: number, x: number, out: V) => { const k = .55 + .45 * Math.sin(t * .7 + x * .05) + .35 * Math.sin(t * 1.9 + x * .13); return out.set(.9 * k, .12 * Math.sin(t * 2.7 + x), .5 * k + .3 * Math.sin(t * 1.3)); };
const wind = new V();
class FlowSkeleton extends THREE.Skeleton {
  private p: V[][]; private o: V[][]; private was: V[][]; private puff = new V(); private pv = new V(); private ph = new V(); private t = 0; private first = true;
  constructor(real: THREE.Bone[], inv: THREE.Matrix4[], private rig: Rig, private head: THREE.Bone, private spine: THREE.Bone) {
    super([...real, ...rig.inv.map((_, i) => { const e = new THREE.Bone(); e.name = 'flow' + i; e.matrixAutoUpdate = e.matrixWorldAutoUpdate = false; return e; })], [...inv, ...rig.inv]); this.p = rig.joint.map(L => L.map(v => v.clone())); this.o = rig.joint.map(L => L.map(v => v.clone())); this.was = rig.joint.map(L => L.map(v => v.clone()));
  }
  update() {
    if (!this.rig) { super.update(); return; } const now = performance.now() / 1000, dt = Math.min(1 / 30, now - this.t); if (dt > .003) { this.t = now; this.step(dt, now); } super.update();
  }
  private step(dt: number, now: number) {
    const G = this.rig, { n } = G, B = this.bones.length - G.inv.length; this.head.matrixWorld.decompose(hp, hq, sc); const k = sc.x; this.spine.matrixWorld.decompose(sp, sq, sc); hq.multiply(G.toHead); sq.multiply(G.toSpine); breeze(now, hp.x, wind).multiplyScalar(k); const sub = Math.max(1, Math.ceil(dt / .0085)), h = dt / sub, jump = this.first || this.ph.distanceTo(hp) > 4 * k;
    { // the crown: one soft spring
      a.copy(MID).applyQuaternion(hq).multiplyScalar(k).add(hp); if (jump) { this.puff.copy(a); this.pv.set(0, 0, 0); } for (let i = 0; i < sub; i++) { this.pv.addScaledVector(d.copy(a).sub(this.puff), 420 * h).multiplyScalar(Math.exp(-13 * h)); this.puff.addScaledVector(this.pv, h); } d.copy(this.puff).sub(a); const m = .02 * k, l = d.length(); if (l > m) { d.multiplyScalar(m / l); this.puff.copy(a).add(d); this.pv.multiplyScalar(.9); }
      this.bones[this.bones.length - 1].matrixWorld.compose(c.copy(hp).add(d), hq, sc.setScalar(k));
    }
    for (let j = 0; j < G.joint.length; j++) {
      const J = G.joint[j], back = Math.abs(COLS[j]) < 1.6, p = this.p[j], o = this.o[j], w = this.was[j], L = G.limit[j];
      for (let i = 0; i <= n; i++) { // where each joint would rest: near the ears it follows the head, lower down the back
        a.copy(J[i]).applyQuaternion(hq).multiplyScalar(k).add(hp); b.copy(J[i]).sub(G.spine).applyQuaternion(sq).multiplyScalar(k).add(sp); a.lerp(b, G.blend[i]); if (jump || !i) { p[i].copy(a); o[i].set(0, 0, 0); w[i].copy(a); continue; }
        if (!G.used[j]) { p[i].copy(a); continue; }
        const e = i / n, K = 95 - 62 * e, Cr = 7.5 - 2.5 * e, Ca = 1.2 + 3 * e; b.copy(a).sub(w[i]).divideScalar(Math.max(dt, 1e-3)); const sp2 = b.length(), mx = 14 * k; if (sp2 > mx) b.multiplyScalar(mx / sp2);
        for (let m = 0; m < sub; m++) { c.copy(w[i]).lerp(a, (m + 1) / sub); d.copy(c).sub(p[i]).multiplyScalar(K); d.addScaledVector(b, Cr).addScaledVector(wind, Ca); o[i].addScaledVector(d, h).multiplyScalar(1 / (1 + (Cr + Ca) * h)); p[i].addScaledVector(o[i], h); } w[i].copy(a);
      }
      if (n && G.used[j] && !jump) for (let i = 1; i <= n; i++) { // keep the length, then keep it out of the head and back
        c.copy(p[i]); const len = J[i].distanceTo(J[i - 1]) * k; d.copy(p[i]).sub(p[i - 1]); d.multiplyScalar(len / (d.length() || 1)); p[i].copy(p[i - 1]).add(d);
        q1.copy(sq).invert(); d.copy(p[i]).sub(sp).applyQuaternion(q1).divideScalar(k); const z = d.z; d.z = back ? Math.min(z, L[i]) : Math.max(z, L[i]); if (d.z !== z) p[i].copy(d.multiplyScalar(k).applyQuaternion(sq).add(sp)); if (G.blend[i] < .95) { q1.copy(hq).invert(); d.copy(p[i]).sub(hp).applyQuaternion(q1).divideScalar(k); const y = d.z, f = J[i].z + (back ? .012 : -.012) + G.blend[i] * (back ? .03 : -.03); d.z = back ? Math.min(y, f) : Math.max(y, f); if (d.z !== y) p[i].copy(d.multiplyScalar(k).applyQuaternion(hq).add(hp)); } let l: number;
        a.copy(MID).applyQuaternion(hq).multiplyScalar(k).add(hp); d.copy(p[i]).sub(a); l = d.length(); const r = Math.min(.1, J[i].distanceTo(MID) * .97) * k; if (l < r) p[i].copy(a).addScaledVector(d, r / (l || 1)); o[i].addScaledVector(d.copy(p[i]).sub(c), Math.min(.6 / dt, 30));
      }
      for (let i = 0; i < n; i++) { q0.copy(hq).slerp(sq, G.blend[i]); a.copy(J[i + 1]).sub(J[i]).normalize().applyQuaternion(q0); b.copy(p[i + 1]).sub(p[i]).normalize(); q2.setFromUnitVectors(a, b).multiply(q0); this.bones[B + j * n + i].matrixWorld.compose(p[i], q2, sc.setScalar(k)); }
    }
    this.ph.copy(hp); this.first = false;
  }
}
/** Swaps a head-bound hair mesh onto moving bones. The still version stays in userData for code that bakes or copies hair. */
export function flow(m: THREE.SkinnedMesh, bones: THREE.Bone[], inv: THREE.Matrix4[]) {
  const ix = (n: string) => bones.findIndex(e => e.name === n), hd = ix('Head'), nk = ix('neck_01'), sb = ix('spine_03'), g = m.geometry; m.userData.still = { geometry: g, skeleton: undefined }; if (hd < 0 || nk < 0 || sb < 0) return new THREE.Skeleton(bones, inv); let r = rigs.get(g); if (!r) rigs.set(g, r = build(g, hd, nk, sb, inv)); m.userData.still.skeleton = { bones, boneInverses: inv }; m.geometry = r.geo; return new FlowSkeleton(bones, inv, r, bones[hd], bones[sb]);
}
/** The mesh data without moving bones. */
export const still = (m: THREE.SkinnedMesh) => (m.userData.still?.skeleton ? m.userData.still : m) as { geometry: THREE.BufferGeometry; skeleton: { bones: THREE.Bone[]; boneInverses: THREE.Matrix4[] } };
