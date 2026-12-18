/** Things a scooter leaves in the air: sparks off the back wheel, and a rainbow ribbon. One buffer for all sparks, one ribbon per rider. */
import * as THREE from 'three';
import { G } from '../core/ctx';

const MOST = 600, SEG = 44, STRIPES = ['#ff4b4b', '#ff9f2e', '#ffe04a', '#4fd86a', '#45a8ff', '#a66bff'], RW = .34;
interface Ribbon { mesh: THREE.Mesh; pts: { x: number; y: number; z: number; sx: number; sz: number; t: number }[]; live: boolean }
class Trails {
  private g = new THREE.BufferGeometry(); private p = new Float32Array(MOST * 6); private v = new Float32Array(MOST * 6); private b = new Float32Array(MOST * 2).fill(-99); private e = new Float32Array(MOST * 2); private next = 0; private dirty = false; private u = { uT: { value: 0 } }; private ribs = new Map<string, Ribbon>(); private rm?: THREE.MeshBasicMaterial;
  init() {
    for (let i = 0; i < MOST; i++) this.e[i * 2 + 1] = 1; const A = (n: string, a: Float32Array, s: number) => this.g.setAttribute(n, new THREE.BufferAttribute(a, s).setUsage(THREE.DynamicDrawUsage)); A('position', this.p, 3); A('vel', this.v, 3); A('born', this.b, 1); A('end', this.e, 1);
    // each spark is a short streak along its own path: the tail end lags a few hundredths of a second behind
    const mk = (dot: boolean) => new THREE.ShaderMaterial({ uniforms: this.u, transparent: true, depthWrite: false, vertexShader: `attribute vec3 vel;attribute float born,end;uniform float uT;varying float k;void main(){float a=uT-born,l=.6;k=a<0.||a>l?0.:(1.-a/l)*(1.-end*.8);float q=max(0.,a-end*.045);vec3 p=position+vel*q+vec3(0.,-7.*q*q,0.);p.y=max(p.y,position.y-.04);vec4 v=modelViewMatrix*vec4(p,1.);gl_PointSize=end>.5?0.:clamp(120./max(.1,-v.z),3.,30.)*(.5+k*.5);gl_Position=k>0.?projectionMatrix*v:vec4(2.,2.,2.,1.);}`, fragmentShader: `varying float k;void main(){float g=1.;${dot ? 'float r=length(gl_PointCoord-.5)*2.;if(r>1.)discard;g=pow(1.-r,1.4);' : ''}gl_FragColor=vec4(mix(vec3(1.,.32,.0),vec3(1.,.93,.55),k*g),min(1.,k*1.6)*g);}` });
    for (const L of [new THREE.LineSegments(this.g, mk(false)), new THREE.Points(this.g, mk(true))]) { L.frustumCulled = false; L.renderOrder = 3; G.scene.add(L); } this.rm = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide, toneMapped: false });
  }
  /** n sparks from x, y, z, thrown back along yaw. */
  sparks(x: number, y: number, z: number, yaw: number, n: number, v = 3) { for (let i = 0; i < n; i++) { const k = this.next; this.next = (k + 1) % MOST; const s = (Math.random() - .5) * 2.4, b = -v * (.4 + Math.random() * .8), up = .8 + Math.random() * 2.4, vx = Math.sin(yaw) * b + Math.cos(yaw) * s, vz = Math.cos(yaw) * b - Math.sin(yaw) * s; for (const o of [0, 3]) { this.p.set([x, y, z], k * 6 + o); this.v.set([vx, up, vz], k * 6 + o); } this.b.fill(G.t, k * 2, k * 2 + 2); this.dirty = true; } }
  /** Adds to a rider's ribbon. Call every frame while it should grow. */
  ribbon(who: string, x: number, y: number, z: number, yaw: number) {
    let r = this.ribs.get(who); if (!r) { const g = new THREE.BufferGeometry(), n = SEG * (STRIPES.length + 1) * 2, ix: number[] = [], c = new Float32Array(SEG * STRIPES.length * 2 * 4), q = new THREE.Color(); void n; for (let i = 0; i < SEG; i++) STRIPES.forEach((s, j) => { q.set(s); for (const e of [0, 1]) c.set([q.r, q.g, q.b, (1 - i / SEG) * .85], (i * STRIPES.length * 2 + j * 2 + e) * 4); if (i < SEG - 1) { const a = i * STRIPES.length * 2 + j * 2, d = a + STRIPES.length * 2; ix.push(a, a + 1, d, a + 1, d + 1, d); } }); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(SEG * STRIPES.length * 2 * 3), 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('color', new THREE.BufferAttribute(c, 4)); g.setIndex(ix); r = { mesh: new THREE.Mesh(g, this.rm), pts: [], live: true }; r.mesh.frustumCulled = false; r.mesh.renderOrder = 3; G.scene.add(r.mesh); this.ribs.set(who, r); }
    r.live = true; const l = r.pts[0]; if (l && Math.hypot(x - l.x, z - l.z) > 6) r.pts.length = 0; if (!l || Math.hypot(x - l.x, y - l.y, z - l.z) > .22) { r.pts.unshift({ x, y, z, sx: Math.cos(yaw), sz: -Math.sin(yaw), t: G.t }); if (r.pts.length > SEG) r.pts.pop(); } else { l.x = x; l.y = y; l.z = z; }
  }
  stop(who: string) { const r = this.ribs.get(who); if (r) r.live = false; }
  update() {
    this.u.uT.value = G.t; if (this.dirty) { this.dirty = false; for (const n of ['position', 'vel', 'born']) (this.g.attributes[n] as THREE.BufferAttribute).needsUpdate = true; }
    for (const [k, r] of this.ribs) { while (r.pts.length && G.t - r.pts.at(-1)!.t > 1.1) r.pts.pop(); if (r.pts.length < 2) { r.mesh.visible = false; if (!r.live) { r.mesh.removeFromParent(); r.mesh.geometry.dispose(); this.ribs.delete(k); } continue; } r.mesh.visible = true; const a = r.mesh.geometry.attributes.position as THREE.BufferAttribute, n = STRIPES.length; let o = 0; for (let i = 0; i < SEG; i++) { const q = r.pts[Math.min(i, r.pts.length - 1)], up = .06 + Math.sin(G.t * 9 - i * .5) * .03 * Math.min(1, i / 6) + i * .004; for (let j = 0; j < n; j++) for (const e of [0, 1]) { const w = ((j + e) / n - .5) * RW; a.setXYZ(o++, q.x + q.sx * w, q.y + up, q.z + q.sz * w); } } a.needsUpdate = true; }
  }
}
export const trails = new Trails();
