/** Husk's body: fur, collar, recorded poses for sitting and tricks, and legs worked out step by step for walking, trotting and galloping. Built by tools/husk_mesh.mjs and tools/husk_coat.py. */
import * as THREE from 'three';
import { gltf } from '../core/assets'; import { small } from '../core/small';
import { angDiff, clamp, damp, lerp } from '../core/ctx';
import { limb, turnWorld } from '../npc/pose';

const V = THREE.Vector3, Q = THREE.Quaternion, X = new V(1, 0, 0), CM = .01, SHELLS = 11;
const st = THREE.MathUtils.smoothstep;
/** Step timing by speed: cycles per second, share of the cycle a paw is down, lift, body rise, and when each leg starts (left front, right front, left hind, right hind). */
interface Gait { v: number; f: number; duty: number; lift: number; bob: number; flex: number; off: number[] }
const GAITS: Gait[] = [
  { v: .5, f: 1.15, duty: .66, lift: .045, bob: .006, flex: 0, off: [.25, .75, 0, .5] }, { v: 1.3, f: 1.7, duty: .6, lift: .06, bob: .008, flex: 0, off: [.25, .75, 0, .5] },
  { v: 2.1, f: 2.25, duty: .46, lift: .085, bob: .016, flex: .03, off: [.5, 1, 0, .5] }, { v: 3.4, f: 2.6, duty: .4, lift: .1, bob: .02, flex: .05, off: [.5, 1, 0, .5] },
  { v: 4.6, f: 2.75, duty: .34, lift: .12, bob: .03, flex: .14, off: [.5, .62, 0, .12] }, { v: 8, f: 3.15, duty: .25, lift: .15, bob: .04, flex: .24, off: [.5, .62, 0, .12] }];
const LEGS = [{ c: ['L_shoulder', 'L_elbow', 'L_wrist', 'L_hand'], s: 1, f: true }, { c: ['R_shoulder', 'R_elbow', 'R_wrist', 'R_hand'], s: -1, f: true }, { c: ['L_hip', 'L_knee', 'L_ankle', 'L_foot'], s: 1, f: false }, { c: ['R_hip', 'R_knee', 'R_ankle', 'R_foot'], s: -1, f: false }];
export type Act = 'standing' | 'sitting' | 'shake' | 'rollover' | 'play_dead';

/** Fur: the skin drawn again in thin layers, each a little further out and with fewer hairs. A picture stores how long the hair is at every spot. */
function coat(map: THREE.Texture, len: THREE.Texture) {
  const skin = new THREE.MeshStandardMaterial({ map, roughness: .86 }), fur = new THREE.MeshStandardMaterial({ map, roughness: .95 });
  fur.onBeforeCompile = s => {
    s.uniforms.uLen = { value: len };
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float aS;uniform sampler2D uLen;varying vec3 vB;varying float vS;varying float vL;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvB=position;vS=aS;vL=texture2D(uLen,uv).g;{vec3 comb=vec3(0.,-.35,-.75);comb-=normal*dot(comb,normal);transformed+=(normal*.8+comb*aS*.75)*vL*3.1*aS;}');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
varying vec3 vB;varying float vS;varying float vL;float h31(vec3 p){p=fract(p*.3183+vec3(.1,.2,.3));p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float vn(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z);}`)
      .replace('#include <map_fragment>', '#include <map_fragment>\n{if(vL<.03)discard;float n=vn(vB*vec3(6.2,5.,3.6))*.72+vn(vB*1.6+7.)*.28;if(n<mix(.26,.72,vS))discard;diffuseColor.rgb*=mix(.62,1.12,vS);}');
  }; fur.customProgramCacheKey = () => 'husk'; return { skin, fur };
}

export class DogBody {
  root = new THREE.Group(); inner!: THREE.Object3D; b: Record<string, THREE.Object3D> = {}; mouth = new THREE.Group(); furMesh!: THREE.SkinnedMesh; t = 0;
  /** Set by the owner every frame: ground speed along the body, how happy the tail is (0 to 1), how far the jaw drops, and who to look at. */
  speed = 0; wag = .4; jaw = 0; lookAt: THREE.Vector3 | null = null; /** Playful bow: front down, tail up. */ bow = 0; /** Nose to the ground. */ sniff = 0; air = 0; pitch = 0;
  private mixer!: THREE.AnimationMixer; private acts: Record<string, THREE.AnimationAction> = {}; act: Act = 'standing'; private rest: Record<string, { p: THREE.Vector3; q: THREE.Quaternion }> = {}; private ph = 0; private w = 0; private off = [.25, .75, 0, .5]; private look = new THREE.Vector2(); private bw = 0; private sn = 0; private jw = 0; private wg = 0;
  /** Counts paw falls, for sounds. */ steps = 0; private down = [true, true, true, true];

  static async make() {
    const d = new DogBody(), T = new THREE.TextureLoader(), tx = (n: string, c: boolean) => { const t = T.load(`assets/models/${n}.webp`); if (c) t.colorSpace = THREE.SRGBColorSpace; t.flipY = false; t.anisotropy = 8; return t; }, f = await gltf.loadAsync('assets/models/husk.glb'), M = coat(tx('husk', true), tx('husk_fur', false)), ms: THREE.SkinnedMesh[] = [];
    d.inner = f.scene; d.inner.scale.setScalar(CM); d.root.add(d.inner); small(d.root); f.scene.traverse(o => { if ((o as THREE.Bone).isBone) d.b[o.name] = o; if ((o as THREE.SkinnedMesh).isSkinnedMesh) ms.push(o as THREE.SkinnedMesh); });
    const sk = ms[0].skeleton; sk.bones.forEach((b, i) => { const m = sk.boneInverses[i].clone().invert(), p = new V(), q = new Q(), s = new V(); m.decompose(p, q, s); d.rest[b.name] = { p: p.multiplyScalar(CM), q }; });
    for (const m of ms) { m.frustumCulled = false; m.receiveShadow = true; if (m.name.startsWith('fur')) { const g0 = m.geometry, g = new THREE.InstancedBufferGeometry(); g.index = g0.index; for (const k in g0.attributes) g.setAttribute(k, g0.attributes[k]); g.instanceCount = SHELLS; g.setAttribute('aS', new THREE.InstancedBufferAttribute(Float32Array.from({ length: SHELLS }, (_, i) => (i + 1) / SHELLS), 1)); m.geometry = g; m.material = M.fur; d.furMesh = m; } else { m.material = M.skin; m.castShadow = true; d.collar(m); } }
    d.mixer = new THREE.AnimationMixer(f.scene); for (const c of f.animations) d.acts[c.name] = d.mixer.clipAction(c); d.acts.standing.play(); d.mouth.position.copy(new V(0, .606, .578).divideScalar(CM).applyMatrix4(sk.boneInverses[sk.bones.findIndex(b => b.name === 'jaw')])); d.mouth.scale.setScalar(1 / CM); d.b.jaw.add(d.mouth); return d;
  }
  /** A red band with a brass tag, shaped to the neck it sits on. */
  private collar(m: THREE.SkinnedMesh) {
    const P = m.geometry.attributes.position, c = new V(0, 63.5, 30.5), ax = new V(0, .48, .88).normalize(), up = new V().crossVectors(ax, X).normalize(), N = 48, r = new Float32Array(N), v = new V();
    for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).sub(c); if (Math.abs(v.dot(ax)) > 2.2) continue; const a = Math.atan2(v.dot(up), v.x), k = ((Math.round(a / (2 * Math.PI) * N) % N) + N) % N, l = Math.hypot(v.x, v.dot(up)); r[k] = Math.max(r[k], l); }
    for (let i = 0; i < N; i++) if (!r[i]) r[i] = Math.max(r[(i + N - 1) % N], r[(i + 1) % N]); for (let k = 0; k < 3; k++) { const q = r.slice(); for (let i = 0; i < N; i++) r[i] = (q[(i + N - 1) % N] + q[i] * 2 + q[(i + 1) % N]) / 4; }
    const pos: number[] = [], idx: number[] = [], prof = [[-1.4, .1], [-1.4, 1], [1.4, 1], [1.4, .1]]; for (let i = 0; i <= N; i++) { const a = i / N * 2 * Math.PI; for (const [z, h] of prof) { v.copy(c).addScaledVector(ax, z).addScaledVector(X, Math.cos(a) * (r[i % N] + h)).addScaledVector(up, Math.sin(a) * (r[i % N] + h)); pos.push(v.x, v.y, v.z); } } for (let i = 0; i < N; i++) for (let k = 0; k < 4; k++) { const a = i * 4 + k, b = i * 4 + (k + 1) % 4; idx.push(a, a + 4, b, b, a + 4, b + 4); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); const G2 = g.toNonIndexed(); G2.computeVertexNormals(); const cling = (g: THREE.BufferGeometry, one = false) => { const A = g.attributes.position, si = m.geometry.attributes.skinIndex, sw = m.geometry.attributes.skinWeight, I: number[] = [], W: number[] = [], near: number[] = []; for (let i = 0; i < P.count; i++) if (Math.abs(v.fromBufferAttribute(P, i).sub(c).dot(ax)) < 6) near.push(i); let b = 0; for (let i = 0; i < A.count; i++) { if (!i || !one) { let d = 1e9; for (const n of near) { const q = (P.getX(n) - A.getX(i)) ** 2 + (P.getY(n) - A.getY(i)) ** 2 + (P.getZ(n) - A.getZ(i)) ** 2; if (q < d) { d = q; b = n; } } } for (let k = 0; k < 4; k++) { I.push(si.getComponent(b, k)); W.push(sw.getComponent(b, k)); } } g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(I, 4)); g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(W, 4)); return g; };
    const band = new THREE.SkinnedMesh(cling(G2), new THREE.MeshStandardMaterial({ color: '#b3202a', roughness: .6, side: THREE.DoubleSide }));
    const low = r[N * 3 / 4], tp = new V().copy(c).addScaledVector(up, -(low + 2.6)).addScaledVector(ax, .9), tag = new THREE.SkinnedMesh(cling(new THREE.CylinderGeometry(1.9, 1.9, .3, 24).rotateX(Math.PI / 2 + .25).translate(tp.x, tp.y, tp.z), true), new THREE.MeshStandardMaterial({ color: '#d9a93a', roughness: .3, metalness: .85 }));
    for (const o of [band, tag]) { o.castShadow = true; o.frustumCulled = false; m.parent!.add(o); o.bind(m.skeleton, m.bindMatrix); }
  }
  /** Cross-fades to a recorded pose. Tricks play once and hold their last frame. */
  go(n: Act, T = .45, from = 0) { if (n === this.act) return; const a = this.acts[n], o = this.acts[this.act], once = n !== 'standing' && n !== 'sitting'; a.reset(); a.time = from; a.setLoop(once ? THREE.LoopOnce : THREE.LoopRepeat, once ? 1 : Infinity); a.clampWhenFinished = true; a.setEffectiveWeight(1); a.play(); a.crossFadeFrom(o, T, false); this.act = n; }
  time() { return this.acts[this.act].time; } length(n: Act) { return this.acts[n].getClip().duration; }
  at(n: string, o = new V()) { return this.b[n].getWorldPosition(o); }

  /** The recorded pose of every bone. The mixer leaves out bones whose clip did not change them, so what the gait added last frame has to be taken off first. */
  private clip: [THREE.Object3D, THREE.Vector3, THREE.Quaternion][] = [];
  /** Call after root has been placed for the frame. */
  update(dt: number) {
    this.t += dt; for (const [o, p, q] of this.clip) { o.position.copy(p); o.quaternion.copy(q); } this.mixer.update(dt); if (!this.clip.length) this.clip = Object.values(this.b).map(o => [o, new V(), new Q()]); for (const [o, p, q] of this.clip) { p.copy(o.position); q.copy(o.quaternion); } const R = this.root, v = Math.abs(this.speed), go = v > .12 || this.air > .01 ? 1 : 0; this.w += clamp(go - this.w, -dt * 5, dt * 7); R.updateWorldMatrix(true, true);
    const rq = R.getWorldQuaternion(new Q()), ri = rq.clone().invert(), E = new THREE.Euler(), turn = (n: string, x: number, y = 0, z = 0) => { const b = this.b[n]; if (b) turnWorld(b, rq.clone().multiply(new Q().setFromEuler(E.set(x, y, z, 'YXZ'))).multiply(ri)); };
    let i = 1; while (i < GAITS.length - 1 && GAITS[i].v < v) i++; const A = GAITS[i - 1], B = GAITS[i], k = st(v, A.v, B.v), mix = (f: 'f' | 'duty' | 'lift' | 'bob' | 'flex') => lerp(A[f], B[f], k), f = mix('f') * (v < .5 ? .5 + v : 1), duty = mix('duty'), want = k > .5 ? B.off : A.off;
    if (this.w > .001) {
      this.ph = (this.ph + dt * f * Math.sign(this.speed || 1)) % 1; if (this.ph < 0) this.ph++; this.off.forEach((o, j) => { this.off[j] = o + angDiff(o * 6.2832, want[j] * 6.2832) / 6.2832 * damp(7, dt); });
      const w = this.w, flex = mix('flex') * w, c = Math.cos(this.ph * 6.2832), gal = st(v, 3.6, 4.8), bob = mix('bob') * w * (gal > .5 ? -Math.cos((this.ph - .05) * 6.2832) : -Math.cos(this.ph * 12.566)), cog = this.b.COG;
      const y = (bob - .02 * w - .028 * gal * w) / CM; cog.parent!.updateWorldMatrix(true, false); const p = cog.getWorldPosition(new V()); p.y += y * CM; cog.position.copy(cog.parent!.worldToLocal(p)); cog.updateWorldMatrix(false, true);
      const tilt = -flex * .4 * Math.cos((this.ph - .1) * 6.2832); turn('COG', tilt, 0, gal > .5 ? 0 : Math.sin(this.ph * 6.2832) * .025 * w); turn('pelvis', -flex * (c * .9 + .1)); turn('spine_1', flex * c * .5); turn('chest', flex * c * .3); turn('neck_base', -flex * c * .75 - tilt * .8 + .12 * gal * w);
      const L = v * duty / Math.max(f, .1);
      LEGS.forEach((l, j) => {
        const [a, b, e, h] = l.c, r = this.rest[h].p, r3 = this.rest[e].p, u = ((this.ph - this.off[j]) % 1 + 1) % 1, on = u < duty, q = on ? u / duty : (u - duty) / (1 - duty), se = q * q * (3 - 2 * q), LL = Math.min(L, .74), cz = l.f ? -.015 + .05 * gal : .05 + .05 * gal;
        let z = on ? LL * (.5 - q) : LL * (se - .5) + LL * .08 * Math.sin(q * Math.PI * 2) * -1, yy = on ? 0 : Math.sin(Math.PI * Math.pow(q, .8)) * (mix('lift') + .02 * gal), pit = on ? lerp(-.12, l.f ? .5 : .55, q ** 2.2) : l.f ? lerp(.5, -.12, se) + Math.sin(q * Math.PI) * 1.05 : lerp(.55, -.12, se) + Math.sin(q * Math.PI) * .35;
        if (this.air > .01) { const n = this.air; z = lerp(z, l.f ? .2 : -.24, n); yy = lerp(yy, l.f ? .12 : .08, n); pit = lerp(pit, l.f ? .6 : .7, n); } if (on && !this.down[j] && w > .6) this.steps++; this.down[j] = on;
        const hand = new V(r.x * (1 - .25 * gal), r.y + yy + (on ? Math.max(0, pit) * .022 : 0), r.z + cz + z), pq = new Q().setFromAxisAngle(X, pit), wrist = r3.clone().sub(r).applyQuaternion(pq).add(hand), was = l.c.map(n => this.b[n].quaternion.clone());
        limb(this.b[a], this.b[b], this.b[e], R.localToWorld(wrist), new V(0, l.f ? -.1 : .1, l.f ? -1 : 1).applyQuaternion(rq)); const ew = this.at(e), hw = this.at(h), to = R.localToWorld(hand.clone()); turnWorld(this.b[e], new Q().setFromUnitVectors(hw.sub(ew).normalize(), to.sub(ew).normalize()));
        const hb = this.b[h], tq = rq.clone().multiply(new Q().setFromAxisAngle(X, on ? Math.max(0, pit - .25) * .5 : pit * .8)).multiply(this.rest[h].q); hb.quaternion.copy(hb.parent!.getWorldQuaternion(new Q()).invert().multiply(tq)); if (w < 1) l.c.forEach((n, m) => { const o = this.b[n].quaternion, x = o.clone(); o.copy(was[m]).slerp(x, w); }); this.b[a].updateWorldMatrix(false, true);
      });
    }
    this.bw += (this.bow - this.bw) * damp(7, dt); this.sn += (this.sniff - this.sn) * damp(8, dt); if (this.bw > .01) this.crouch(this.bw, rq);
    // head
    let yaw = 0, pit = this.sn * .9; if (this.lookAt && this.sn < .3) { const d = this.lookAt.clone().sub(this.at('head')).applyQuaternion(ri); yaw = clamp(Math.atan2(d.x, d.z), -1.15, 1.15); pit = clamp(-Math.atan2(d.y, Math.hypot(d.x, d.z)), -.95, .5); if (d.z < -.1 && Math.abs(d.x) < -d.z * .4) yaw = 0; } const q = damp(6, dt); this.look.x += (yaw - this.look.x) * q; this.look.y += (pit - this.look.y) * q;
    for (const [n, a] of [['neck_base', .35], ['neck_mid', .25], ['head', .4]] as const) turn(n, this.look.y * a, this.look.x * a);
    // tail, held up in a curl and swung from side to side
    this.wg += (this.wag - this.wg) * damp(4, dt); const tw = this.wg, rate = 7 + tw * 11, up = this.act === 'rollover' || this.act === 'play_dead' ? 0 : this.act === 'sitting' ? .05 : 1; for (let n = 1; n <= 7; n++) turn(`tail_${n}`, up * (n === 1 ? .42 : .17) * (1 - this.w * .35 * st(v, 3, 6)), Math.sin(this.t * rate - n * .45) * tw * (n < 3 ? .2 : .13));
    this.jw += (this.jaw - this.jw) * damp(26, dt); if (Math.abs(this.jw) > .01) turn('jaw', this.jw);
  }
  /** Front legs out flat, rump in the air. */
  private crouch(k: number, rq: THREE.Quaternion) {
    const R = this.root, ri = rq.clone().invert(), paws = LEGS.map(l => this.at(l.c[2])), ends = LEGS.map(l => this.b[l.c[3]].getWorldQuaternion(new Q())); turnWorld(this.b.COG, rq.clone().multiply(new Q().setFromAxisAngle(X, .52 * k)).multiply(ri)); turnWorld(this.b.neck_base, rq.clone().multiply(new Q().setFromAxisAngle(X, -.5 * k)).multiply(ri));
    const cog = this.b.COG, p = this.at('COG'); p.y -= .02 * k; cog.position.copy(cog.parent!.worldToLocal(p)); cog.updateWorldMatrix(false, true);
    LEGS.forEach((l, j) => { const t = paws[j]; if (l.f) { const q = R.worldToLocal(t.clone()); q.z += .2 * k; q.y = lerp(q.y, .05, k); t.copy(R.localToWorld(q)); } limb(this.b[l.c[0]], this.b[l.c[1]], this.b[l.c[2]], t, new V(0, 0, l.f ? -1 : 1).applyQuaternion(rq)); const h = this.b[l.c[l.f ? 2 : 3]]; if (l.f) { const a = this.at(l.c[2]), b = this.at(l.c[3]), d = new V(0, -.25, 1).applyQuaternion(rq).normalize(); turnWorld(h, new Q().setFromUnitVectors(b.sub(a).normalize(), d)); } const e = this.b[l.c[3]]; e.quaternion.copy(e.parent!.getWorldQuaternion(new Q()).invert().multiply(ends[j])); e.updateWorldMatrix(false, true); });
  }
}
