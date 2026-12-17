/** Lava rocks on their way to campus: burning boulders with a tail of fire and smoke, what is left when one is shot, and what happens when one lands. */
import * as THREE from 'three';
import { G } from '../core/ctx';
import { TARGETS, rockAt, rocks, type RainierState, type Rock } from '../../server/mission.js';
import type { Dust } from './kit';

const V = THREE.Vector3, NOISE = 'float h3(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}float n3(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}';
export interface Flying { r: Rock; p: THREE.Vector3; v: THREE.Vector3; /** Share of the way done. */ u: number; left: number }
interface Body { g: THREE.Group; m: THREE.Mesh; tail: THREE.Mesh; mat: THREE.ShaderMaterial; id: number; spin: THREE.Vector3; puff: number }
interface Bit { p: THREE.Vector3; v: THREE.Vector3; r: THREE.Euler; s: number; t: number }

export class Rocks {
  list: Flying[] = []; /** Beam damage done here that the server has not confirmed yet. */ hurt = new Map<number, number>(); plan: Rock[] = []; private seed = NaN; private pool: Body[] = []; private bits: THREE.InstancedMesh; private bs: Bit[] = []; private over = new Set<number>(); private tmp: number[] = [0, 0, 0]; private fires: { p: THREE.Vector3; t: number }[] = []; onBreak: (r: Rock, p: THREE.Vector3) => void = () => undefined; onLand: (r: Rock, p: THREE.Vector3) => void = () => undefined;
  constructor(private smoke: Dust, private fire: Dust) {
    const geo = new THREE.IcosahedronGeometry(1, 12), a = geo.attributes.position, v = new V(); for (let i = 0; i < a.count; i++) { v.fromBufferAttribute(a, i); const w = (f: number, o: number) => Math.sin(v.x * f + o) * Math.sin(v.y * f * 1.3 + o * 2) * Math.sin(v.z * f * .9 + o * 3); v.multiplyScalar(1 + w(2.3, 1) * .28 + w(5.1, 4) * .13 + w(11, 2) * .05); a.setXYZ(i, v.x, v.y, v.z); } geo.computeVertexNormals();
    const tail = new THREE.ConeGeometry(1, 1, 18, 1, true).translate(0, .5, 0); for (let i = 0; i < 9; i++) {
      const mat = new THREE.ShaderMaterial({ uniforms: { t: { value: 0 }, hot: { value: 0 }, day: { value: 1 } }, vertexShader: 'varying vec3 o,n;void main(){o=position;n=normalize(mat3(modelMatrix)*normal);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `varying vec3 o,n;uniform float t,hot,day;${NOISE}void main(){vec3 q=o*3.1;float a=abs(n3(q)-.5)*2.,b=abs(n3(q*2.3+7.)-.5)*2.,g=n3(q*7.);float c=min(a,b*1.25);float w=mix(.16,.95,hot);float l=1.-smoothstep(w*.25,w,c);vec3 rock=mix(vec3(.05,.04,.038),vec3(.17,.135,.12),g)*(.35+.65*max(0.,n.y*.6+.4))*mix(.45,1.,day);vec3 lava=mix(vec3(1.9,.16,.02),vec3(4.2,1.7,.35),l*l)*(.8+.35*sin(t*5.+g*9.));gl_FragColor=vec4(mix(rock,lava,l)+vec3(1.1,.2,.03)*hot*.6,1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}` });
      const g = new THREE.Group(), m = new THREE.Mesh(geo, mat), tl = new THREE.Mesh(tail, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { t: mat.uniforms.t }, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `varying vec2 u;uniform float t;${NOISE}void main(){float y=u.y;float f=n3(vec3(cos(u.x*6.283)*2.2,sin(u.x*6.283)*2.2,y*5.-t*7.));float a=pow(1.-y,1.7)*smoothstep(.1+y*.45,.95,f+.35*(1.-y));gl_FragColor=vec4(mix(vec3(2.2,.28,.03),vec3(4.,2.2,.8),f*(1.-y)),a*.85);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}` })); m.frustumCulled = tl.frustumCulled = false; tl.renderOrder = 4; g.add(m, tl); g.visible = false; G.scene.add(g); this.pool.push({ g, m, tail: tl, mat, id: -1, spin: new V(), puff: 0 });
    }
    this.bits = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(1, 0), new THREE.MeshStandardMaterial({ color: '#2a201c', roughness: .95, flatShading: true, emissive: '#ff6a1c', emissiveIntensity: .16 }), 160); this.bits.count = 0; this.bits.frustumCulled = false; G.scene.add(this.bits);
  }
  /** Everything here follows from the mission's seed and clock, so it needs no messages of its own. */
  update(dt: number, M: RainierState | null, now: number, show: boolean) {
    if (!M) { if (!Number.isNaN(this.seed)) { this.seed = NaN; this.plan = []; this.list = []; this.over.clear(); this.hurt.clear(); this.fires.length = 0; } } else if (M.seed !== this.seed) { this.seed = M.seed; this.plan = rocks(M.seed); this.over.clear(); this.hurt.clear(); this.fires.length = 0; for (const k in M.gone) this.over.add(+k); }
    this.list = []; if (M && M.phase !== 'intro') { const t = now - M.runAt; for (const r of this.plan) {
      const g = M.gone[r.id]; if (g) { if (!this.over.has(r.id)) { this.over.add(r.id); this.hurt.delete(r.id); const u = Math.min(1, Math.max(0, (t - r.at) / r.fly)), p = new V().fromArray(rockAt(r, g === 2 ? 1 : u, this.tmp)); if (show) { if (g === 1) this.shatter(r, p); else this.land(r, p); } } continue; }
      const u = (t - r.at) / r.fly; if (M.phase !== 'run' || u < 0 || u > 1.04) continue; const p = new V().fromArray(rockAt(r, u, this.tmp)), v = new V().fromArray(rockAt(r, Math.min(1.05, u + .01), this.tmp)).sub(p).multiplyScalar(100000 / r.fly); this.list.push({ r, p, v, u, left: Math.max(0, (M.left[r.id] ?? 1) - (this.hurt.get(r.id) ?? 0)) });
    } }
    for (const b of this.pool) if (b.id >= 0 && !this.list.some(f => f.r.id === b.id) || !show) { b.id = -1; b.g.visible = false; } if (show) for (const f of this.list) {
      let b = this.pool.find(q => q.id === f.r.id); if (!b) { b = this.pool.find(q => q.id < 0); if (!b) continue; b.id = f.r.id; b.spin.set(Math.random() * 2 - 1, Math.random() * 2 - 1, Math.random() - .5).multiplyScalar(f.r.boss ? .35 : 1.6); b.puff = 0; }
      const R = f.r.r, d = f.v.clone().normalize(), grow = Math.min(1, f.u * 12); b.g.visible = true; b.g.position.copy(f.p); b.m.rotation.x += b.spin.x * dt; b.m.rotation.y += b.spin.y * dt; b.m.rotation.z += b.spin.z * dt; b.m.scale.setScalar(R * grow * (1 + (1 - f.left) * .05 * Math.sin(G.t * 40))); b.tail.quaternion.setFromUnitVectors(new V(0, 1, 0), d.clone().negate()); b.tail.scale.set(R * 1.12 * grow, R * (f.r.boss ? 5 : 9) * grow, R * 1.12 * grow); const u = b.mat.uniforms; u.t.value = G.t % 500; u.hot.value = 1 - f.left; u.day.value = 1 - G.world.sky.night;
      for (b.puff += dt * (f.r.boss ? 26 : 13); b.puff > 1; b.puff--) { const o = () => (Math.random() - .5) * R; this.smoke.add({ x: f.p.x - d.x * R * 2 + o(), y: f.p.y - d.y * R * 2 + o(), z: f.p.z - d.z * R * 2 + o(), vy: 2, s: R * 1.8, e: R * 5, T: 3.4, c: [.13, .11, .11], a: .55 }); if (Math.random() < .6) this.fire.add({ x: f.p.x + o() * 1.4, y: f.p.y + o() * 1.4, z: f.p.z + o() * 1.4, vx: f.v.x * .4 + o(), vy: f.v.y * .4 + o(), vz: f.v.z * .4 + o(), s: R * .3, e: 0, T: 1.2, c: [3, .9, .15], a: .9 }); }
    }
    // landmarks that were hit keep smoking for the rest of the mission
    for (const f of this.fires) if ((f.t -= dt) < 0) { f.t = .16; this.smoke.add({ x: f.p.x + (Math.random() - .5) * 5, y: f.p.y, z: f.p.z + (Math.random() - .5) * 5, vx: 1.6, vy: 6 + Math.random() * 3, s: 4, e: 17, T: 5, c: [.1, .09, .09], a: .5 }); this.fire.add({ x: f.p.x + (Math.random() - .5) * 5, y: f.p.y - 1, z: f.p.z + (Math.random() - .5) * 5, vy: 3 + Math.random() * 3, s: 2.6, e: .5, T: .9, c: [2.4, .7, .12], a: .7 }); }
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new V(); for (let i = this.bs.length; i--;) { const b = this.bs[i]; b.t += dt; b.v.y -= 16 * dt; b.p.addScaledVector(b.v, dt); b.r.x += dt * 5; b.r.z += dt * 4; if (b.t > 4 || b.p.y < G.world.T.at(b.p.x, b.p.z)) this.bs.splice(i, 1); } this.bits.count = this.bs.length; this.bs.forEach((b, i) => this.bits.setMatrixAt(i, m.compose(b.p, q.setFromEuler(b.r), s.setScalar(b.s)))); if (this.bs.length) this.bits.instanceMatrix.needsUpdate = true;
  }
  private chunks(p: THREE.Vector3, n: number, sp: number, s: number, up = 0) { for (let i = 0; i < n && this.bs.length < 160; i++) { const v = new V(Math.random() * 2 - 1, Math.random() * 2 - 1, Math.random() * 2 - 1).normalize().multiplyScalar(sp * (.4 + Math.random())); v.y += up; this.bs.push({ p: p.clone().addScaledVector(v, .03), v, r: new THREE.Euler(Math.random() * 6, Math.random() * 6, 0), s: s * (.3 + Math.random() * .9), t: 0 }); } }
  private shatter(r: Rock, p: THREE.Vector3) {
    const k = r.r; this.chunks(p, r.boss ? 150 : 26, r.boss ? 70 : 30, k * .2); this.fire.add({ x: p.x, y: p.y, z: p.z, s: k * 7, e: k * 11, T: .45, c: [4, 2.4, 1], a: 1 }); this.fire.burst(p.x, p.y, p.z, r.boss ? 130 : 34, k * 6, { s: k * .55, e: 0, T: 1.3, c: [3.4, 1, .16], drag: 1.2, g: 8 }); this.smoke.burst(p.x, p.y, p.z, r.boss ? 50 : 15, k * 2.4, { s: k * 1.5, e: k * 5, T: 3, c: [.16, .13, .12], a: .6, drag: 1.4 }); this.onBreak(r, p);
  }
  private land(r: Rock, p: THREE.Vector3) {
    const k = r.r; this.chunks(p, r.boss ? 150 : 40, 26, k * .16, 18); this.fire.add({ x: p.x, y: p.y, z: p.z, s: k * 9, e: k * 13, T: .5, c: [4, 2, .7], a: 1 }); this.fire.burst(p.x, p.y, p.z, 46, k * 5, { s: k * .6, e: 0, T: 1.5, c: [3.2, .8, .12], drag: 1, g: 12 }, 14); this.smoke.burst(p.x, p.y, p.z, 36, k * 3, { s: k * 2, e: k * 7, T: 4.5, c: [.2, .17, .15], a: .75, drag: 1.2 }, 5); this.fires.push({ p: p.clone(), t: 0 }); if (this.fires.length > 5) this.fires.shift(); this.onLand(r, p);
  }
  /** The rock nearest to a line of sight, within a small angle of it. */
  aim(from: THREE.Vector3, dir: THREE.Vector3, range: number): Flying | null { let best: Flying | null = null, score = 1; const o = new V(); for (const f of this.list) { o.copy(f.p).sub(from); const l = o.length(); if (l > range + f.r.r) continue; const a = Math.acos(Math.min(1, o.dot(dir) / l)), ok = Math.atan(f.r.r * 1.15 / l) + .045; if (a / ok < score) { score = a / ok; best = f; } } return best; }
  name(r: Rock) { return TARGETS[r.k].n; }
}
