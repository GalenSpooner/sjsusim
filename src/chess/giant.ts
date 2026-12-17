/** What a bad loser turns into: a huge green body with the player's own hair, in what is left of their clothes. Built by tools/giant.py. */
import * as THREE from 'three';
import { gltf } from '../core/assets';
import type { Person } from '../npc/chars';
import { still } from '../npc/hair';
import { U } from '../world/materials';
import { NAMES, solve, type Bones, type Pose, type Spec, type V3 } from '../hero/poses';

const V = THREE.Vector3, Q = THREE.Quaternion;
export const BIG = 2.6;
export const NOISE = `float h31(vec3 p){p=fract(p*.3183+vec3(.1,.2,.3));p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float vn(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fbm(vec3 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*vn(p);p=p*2.07+3.1;a*=.5;}return s;}`;

const out = (a: number, s = 1): V3 => [Math.sin(a) * s, 0, Math.cos(a)];
const stand = (w: number, a = .4, z = 0) => ({ lf: { p: [w, .085, z] as V3, k: [.45, 0, 1] as V3, f: out(a) }, rf: { p: [-w, .085, -z] as V3, k: [-.45, 0, 1] as V3, f: out(a, -1) } });
const SP: Record<string, Spec> = {
  /** Folded up around the anger. Also worn by the player before the change. */
  curl: { pel: [0, .84, -.08], pr: [.3, 0, 0], s1: [.3, 0, 0], s2: [.26, 0, 0], s3: [.2, 0, 0], nk: [.25, 0, 0], hd: [.3, 0, 0], ...stand(.2, .3), lh: { p: [.19, 1.08, .36], e: [1, -.5, -.2], d: [-.25, .8, .35], n: [-.5, .1, -1], c: 1 }, rh: { p: [-.19, 1.08, .36], e: [-1, -.5, -.2], d: [.25, .8, .35], n: [.5, .1, -1], c: 1 } },
  /** Chest out, arms wide, head back. */
  roar: { pel: [0, .8, .02], pr: [.04, 0, 0], s1: [-.04, 0, 0], s2: [-.05, 0, 0], s3: [-.04, 0, 0], nk: [.12, 0, 0], hd: [.02, 0, 0], cl: .12, cr: .12, ...stand(.31, .5), lh: { p: [.66, 1.2, .2], e: [.5, -1, -.5], d: [.15, .9, .35], n: [-1, .1, .2], c: .72 }, rh: { p: [-.66, 1.2, .2], e: [-.5, -1, -.5], d: [-.15, .9, .35], n: [1, .1, .2], c: .72 } },
  /** Both fists up. */
  raise: { pel: [0, .9, -.04], pr: [-.1, 0, 0], s1: [-.14, 0, 0], s2: [-.14, 0, 0], s3: [-.12, 0, 0], nk: [.1, 0, 0], hd: [.1, 0, 0], cl: .4, cr: .4, ...stand(.31, .45), lh: { p: [.3, 1.86, -.06], e: [1, .1, .3], d: [-.1, .8, -.5], n: [0, .5, .9], c: 1 }, rh: { p: [-.3, 1.86, -.06], e: [-1, .1, .3], d: [.1, .8, -.5], n: [0, .5, .9], c: 1 } },
  /** Both fists into the lawn. */
  smash: { pel: [0, .56, -.22], pr: [.62, 0, 0], s1: [.26, 0, 0], s2: [.2, 0, 0], s3: [.14, 0, 0], nk: [-.4, 0, 0], hd: [-.4, 0, 0], ...stand(.34, .5), lh: { p: [.36, .16, .52], e: [1, .5, -.3], d: [0, -1, .25], n: [-.2, -.2, -1], c: 1 }, rh: { p: [-.36, .16, .52], e: [-1, .5, -.3], d: [0, -1, .25], n: [.2, -.2, -1], c: 1 } },
  /** The board lands on an open palm. */
  hold: { pel: [0, .86, -.02], pr: [.04, -.1, 0], s1: [.04, 0, 0], s2: [.03, 0, 0], s3: [.02, 0, 0], nk: [.16, -.25, 0], hd: [.18, -.3, 0], ...stand(.28, .45, .06), lh: { p: [.5, .86, .12], e: [.7, .1, -1], d: [0, -1, .3], n: [-1, 0, .1], c: 1 }, rh: { p: [-.36, 1.12, .44], e: [-.8, -1, -.5], d: [.15, .05, 1], n: [0, 1, 0], c: .12 } },
  /** Wound up: deep knees, shoulder turned away, the palm low behind the hip. */
  wind: { pel: [.02, .6, -.12], pr: [.4, -.5, 0], s1: [.12, -.2, 0], s2: [.08, -.2, 0], s3: [.02, -.2, 0], nk: [-.5, .5, 0], hd: [-.6, .45, 0], ...stand(.34, .5, .12), lh: { p: [.34, 1.3, .46], e: [1, -.3, -.2], d: [.1, .6, .8], n: [-.5, -.7, .3], c: .3 }, rh: { p: [-.52, .62, -.18], e: [-.6, .3, -1], d: [-.5, .1, .8], n: [0, 1, 0], c: .12 } },
  /** Let go: one straight line from the toes to the fingertips. */
  toss: { pel: [0, .93, .06], pr: [-.12, .35, 0], s1: [-.12, .14, 0], s2: [-.14, .12, 0], s3: [-.14, .1, 0], nk: [-.3, -.2, 0], hd: [-.42, -.2, 0], cr: .45, ...stand(.28, .4, .12), lh: { p: [.5, .92, -.16], e: [.6, 0, -1], d: [.2, -1, -.1], n: [-1, 0, 0], c: .8 }, rh: { p: [-.24, 2.05, .2], e: [-1, -.1, 0], d: [.1, .9, -.3], n: [0, .4, 1], c: .08 } },
  /** Afterwards: spent, looking up after it. */
  look: { pel: [0, .86, 0], s1: [.02, 0, 0], s2: [0, 0, 0], s3: [-.04, 0, 0], nk: [-.3, 0, 0], hd: [-.5, 0, 0], ...stand(.27, .45, .05), lh: { p: [.46, .78, .1], e: [.6, .1, -1], d: [0, -1, .25], n: [-1, 0, .1], c: .5 }, rh: { p: [-.46, .78, .1], e: [-.6, .1, -1], d: [0, -1, .25], n: [1, 0, .1], c: .5 } },
};
export const curlOf = (b: Bones) => solve(b, SP.curl);
const cache = new Map<string, Promise<Giant>>();

export class Giant {
  root = new THREE.Group(); bones: Bones = {}; private P: Record<string, Pose> = {}; private from: Pose = { q: {}, pel: new V() }; private to = 'curl'; private k = 1; private T = 1; private t = 0; private inner!: THREE.Object3D; private hair: THREE.Object3D[] = []; private mats: Record<string, THREE.MeshStandardMaterial> = {};
  /** Strength of the light under the skin, and of the trembling. */
  glow = { value: 0 }; tremble = 0; /** 0 shut, 1 roaring. */ mouth = 0; private faces: THREE.SkinnedMesh[] = []; look = new THREE.Vector2();
  /** A giant of its own, not the shared one the chess scene keeps. */
  static make(sex: string) { const g = new Giant(); g.redv.value = 1; return g.load(sex, false); }
  /** 1 turns the green skin red. */
  private redv = { value: 0 };
  /** Plain colours for its clothes. */
  dress(top: string, pant: string) { this.mats.top.color.set(top); this.mats.shorts.color.set(pant); }
  static get(sex: string) { let p = cache.get(sex); if (!p) cache.set(sex, p = new Giant().load(sex)); return p; }
  private async load(sex: string, horns = true) {
    const f = await gltf.loadAsync(`assets/chars/giant_${sex}.glb`), b = this.inner = f.scene, tl = new THREE.TextureLoader(), tx = (n: string) => { const t = tl.load(`assets/chars/${n}.webp`); t.colorSpace = THREE.SRGBColorSpace; t.flipY = false; t.anisotropy = 8; return t; }, map = tx('s_giant');
    const skin = new THREE.MeshStandardMaterial({ map, roughness: .5, bumpMap: map, bumpScale: 2.2 }); skin.onBeforeCompile = s => {
      s.uniforms.uGlow = this.glow; s.uniforms.uRed = this.redv; s.uniforms.uNight = U.uNight; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vB;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvB=position;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vB;uniform float uGlow,uNight,uRed;${NOISE}`).replace('#include <map_fragment>', `#include <map_fragment>
float lu=dot(diffuseColor.rgb,vec3(.3,.55,.15)),mo=fbm(vB*16.);{float k=clamp(lu*2.1,0.,1.3);vec3 g=mix(vec3(.008,.022,.008),vec3(.085,.175,.045),k);g=mix(g,vec3(.12,.16,.045),smoothstep(.45,.75,mo)*.6);g*=.6+.65*mo;g=mix(g,vec3(g.g*1.5,g.r*.5,g.b*.35),uRed);diffuseColor.rgb=g;}`).replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
{vec3 q=vB*vec3(9.,5.,9.)+vn(vB*14.)*.9;float v=1.-abs(vn(q)*2.-1.);v=smoothstep(.93,.995,v)*smoothstep(.35,.6,vn(vB*5.+4.));totalEmissiveRadiance+=mix(vec3(.14,1.,.10),vec3(1.,.14,.05),uRed)*(v*1.1+.012)*uGlow;}`).replace('#include <opaque_fragment>', 'float rm=pow(1.-max(dot(normalize(vViewPosition),normal),0.),3.);outgoingLight+=(diffuseColor.rgb*.5+vec3(.015,.05,.01)*uGlow)*rm*(1.-uNight*.5);\n#include <opaque_fragment>');
    }; skin.customProgramCacheKey = () => 'giant';
    const cloth = () => { const m = new THREE.MeshStandardMaterial({ roughness: .92, side: THREE.DoubleSide }); m.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vB;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvB=position;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vB;${NOISE}`).replace('#include <map_fragment>', '#include <map_fragment>\ndiffuseColor.rgb*=(.6+.55*fbm(vB*11.))*(.9+.1*sin((vB.x+vB.z)*900.)*sin(vB.y*900.));'); }; m.customProgramCacheKey = () => 'giantcloth'; return m; };
    this.mats = { skin, shorts: cloth(), top: cloth(), eyes: new THREE.MeshStandardMaterial({ map: tx('s_eye'), roughness: .25, emissive: '#7dff5a', emissiveIntensity: .25 }), teeth: new THREE.MeshStandardMaterial({ map: tx('s_teeth'), color: '#e6dcae', roughness: .35 }), brow: new THREE.MeshStandardMaterial({ map: tx('c_eyebrow001'), color: '#0c120a', alphaTest: .25, side: THREE.DoubleSide }) };
    b.traverse(o => { if ((o as THREE.Bone).isBone) this.bones[o.name] = o; const m = o as THREE.SkinnedMesh; if (m.isSkinnedMesh) { m.material = this.mats[m.name]; m.frustumCulled = false; m.castShadow = !['eyes', 'brow'].includes(m.name); m.receiveShadow = true; const r = m.geometry.attributes._roar as THREE.BufferAttribute | undefined; if (r) { m.geometry.deleteAttribute('_roar'); m.geometry.morphAttributes.position = [r]; m.geometry.morphTargetsRelative = true; m.updateMorphTargets(); this.faces.push(m); } } }); this.root.add(b); if (horns) this.horns(); for (const n in SP) this.P[n] = solve(this.bones, SP[n]); this.snap('curl'); return this;
  }
  /** Two horns that curve out of the hairline. */
  private horns() {
    const e = this.faces.find(m => m.name === 'eyes')!, b = new THREE.Box3().setFromBufferAttribute(e.geometry.attributes.position as THREE.BufferAttribute), c = b.getCenter(new V()).add(new V().setFromMatrixPosition(e.skeleton.boneInverses[e.skeleton.bones.findIndex(q => q.name === 'Head')])), N = 22, M = 12, mt = new THREE.MeshStandardMaterial({ color: '#ffffff', vertexColors: true, roughness: .55 });
    for (const s of [1, -1]) {
      const cv = new THREE.CatmullRomCurve3([[.034, .045, -.03], [.062, .085, -.02], [.103, .105, -.012], [.135, .145, .004], [.137, .2, .03]].map(q => new V(q[0] * s, q[1], q[2]).add(c))), fr = cv.computeFrenetFrames(N), p: number[] = [], col: number[] = [], ix: number[] = []; for (let i = 0; i <= N; i++) { const k = i / N, o = cv.getPointAt(k), r = .021 * (1 - k) ** .75 * (1 + .07 * Math.sin(k * 62)) + .0004, d = .035 + .34 * k ** 1.6; for (let j = 0; j < M; j++) { const a = j / M * 6.2832, q = o.clone().addScaledVector(fr.normals[i], Math.cos(a) * r).addScaledVector(fr.binormals[i], Math.sin(a) * r); p.push(q.x, q.y, q.z); col.push(d, d * .86, d * .62); if (i < N) { const u = i * M + j, w = i * M + (j + 1) % M; ix.push(u, w, u + M, w, w + M, u + M); } } }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(ix); g.computeVertexNormals(); mt.side = THREE.DoubleSide; const m = new THREE.Mesh(g, mt); m.castShadow = true; m.frustumCulled = false; this.bones.Head.add(m);
    }
  }
  /** Takes over the player's hair and the colors of their clothes. */
  wear(p: Person) {
    for (const h of this.hair) h.removeFromParent(); this.hair = []; this.mats.shorts.color.set(p.look.pant ?? '#5a7aa6').multiplyScalar(.8); this.mats.top.color.set(p.look.tint ?? '#e8e0ff').multiplyScalar(.85); const s = new THREE.Matrix4().makeScale(1.09, 1.02, 1.09);
    for (const m of p.meshes(false)) if (/hair/.test(m.name || m.parent?.name || '')) { const { geometry, skeleton } = still(m), c = new THREE.SkinnedMesh(geometry, m.material); c.bind(new THREE.Skeleton(skeleton.bones.map(q => this.bones[q.name] as THREE.Bone), skeleton.boneInverses.map((i, k) => (skeleton.bones[k].name === 'spine_03' ? new THREE.Matrix4().makeTranslation(0, 0, -.05) : new THREE.Matrix4()).multiply(s).multiply(i))), m.bindMatrix); c.frustumCulled = false; c.castShadow = true; this.inner.add(c); this.hair.push(c); }
  }
  go(n: string, T = .35) { for (const b of NAMES) if (this.bones[b]) (this.from.q[b] ??= new Q()).copy(this.P[this.to].q[b]).slerp(this.bones[b].quaternion, 1); this.from.pel.copy(this.bones.pelvis.position); this.to = n; this.k = 0; this.T = T; }
  snap(n: string) { this.to = n; this.k = 1; }
  at(n: string, o = new V()) { return this.bones[n].getWorldPosition(o); }
  /** Center of the right palm. */
  palm(o = new V()) { return this.at('hand_r', o).lerp(this.at('middle_01_r'), .75); }
  update(dt: number) {
    this.t += dt; this.k = Math.min(1, this.k + dt / this.T); for (const m of this.faces) m.morphTargetInfluences![0] = this.mouth; const e = this.k * this.k * (3 - 2 * this.k), P = this.P[this.to]; for (const n of NAMES) { const b = this.bones[n]; if (!b) continue; if (this.k >= 1) b.quaternion.copy(P.q[n]); else b.quaternion.slerpQuaternions(this.from.q[n], P.q[n], e); } this.bones.pelvis.position.lerpVectors(this.k < 1 ? this.from.pel : P.pel, P.pel, e);
    const br = Math.sin(this.t * 2.6) * .025, w = (n: string, s: number) => Math.sin(this.t * 41 * s + n.length) * .018 * this.tremble; this.bones.spine_03.rotateX(-br); for (const n of ['spine_02', 'neck_01', 'Head', 'upperarm_l', 'upperarm_r', 'lowerarm_l', 'lowerarm_r']) { this.bones[n].rotateX(w(n, 1)); this.bones[n].rotateZ(w(n, 1.37)); } this.bones.neck_01.rotateX(br * .6 + this.look.y * .4); this.bones.Head.rotateY(this.look.x); this.bones.Head.rotateX(this.look.y * .6); this.root.updateWorldMatrix(true, true);
  }
}
