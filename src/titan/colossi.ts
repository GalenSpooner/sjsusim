/** The Colossal Giants: the game's own green giant, blown up to the height of a tower. Each has a weak spot at the nape of the neck. */
import * as THREE from 'three';
import { G } from '../core/ctx';
import { Giant } from '../chess/giant';

const V = THREE.Vector3;
export interface Capsule { a: THREE.Vector3; b: THREE.Vector3; r: number; bone: string }
const LIMBS: [string, string, number][] = [['pelvis', 'neck_01', .085], ['neck_01', 'Head', .04], ['Head', 'Head', .062], ['upperarm_l', 'lowerarm_l', .038], ['lowerarm_l', 'hand_l', .032], ['upperarm_r', 'lowerarm_r', .038], ['lowerarm_r', 'hand_r', .032], ['thigh_l', 'calf_l', .048], ['calf_l', 'foot_l', .036], ['thigh_r', 'calf_r', .048], ['calf_r', 'foot_r', .036]];
let ring: THREE.Texture | null = null;
function ringTex() { if (ring) return ring; const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d')!; x.strokeStyle = '#e8c547'; x.lineWidth = 6; x.beginPath(); x.arc(32, 32, 24, 0, 7); x.stroke(); x.beginPath(); x.moveTo(20, 20); x.lineTo(44, 44); x.moveTo(44, 20); x.lineTo(20, 44); x.stroke(); ring = new THREE.CanvasTexture(c); ring.colorSpace = THREE.SRGBColorSpace; return ring; }

export class Colossus {
  caps: Capsule[] = LIMBS.map(([bone, , r]) => ({ a: new V(), b: new V(), r, bone })); nape = new V(); dead = false; private fall = 0; private ph = Math.random() * 6; /** Seconds until it can swat again, and the wind-up of the current swat. */ cool = 4; wind = 0;
  private mark = new THREE.Sprite(new THREE.SpriteMaterial({ map: ringTex(), depthTest: false, transparent: true, opacity: .6, sizeAttenuation: false }));
  private constructor(public g: Giant, public H: number) { this.mark.scale.setScalar(.035); this.mark.renderOrder = 9; G.scene.add(this.mark); }
  static async make(i: number, H: number) {
    const g = await Giant.make('m'); g.dress('#2b1d4d', ['#2b1d4d', '#3a2410', '#1c2433'][i % 3]);
    g.root.position.set(0, 0, 0); g.root.scale.setScalar(1); g.snap('look'); g.update(0); g.root.updateMatrixWorld(true); const tall = g.at('Head').y + .25; g.root.scale.setScalar(H / tall); g.root.visible = false; G.scene.add(g.root);
    return new Colossus(g, H);
  }
  get p() { return this.g.root.position; }
  place(x: number, y: number, z: number, yaw: number) { this.g.root.position.set(x, y, z); this.g.root.rotation.set(0, yaw, 0); this.g.root.visible = true; this.dead = false; this.fall = 0; this.cool = 4; this.wind = 0; this.g.snap('look'); this.mark.visible = false; }
  hide() { this.g.root.visible = false; this.mark.visible = false; }
  kill() { if (this.dead) return; this.dead = true; this.fall = 0; this.mark.visible = false; this.g.go('curl', .8); this.g.glow.value = 0; }
  /** Poses it for this frame; walk is its speed in m/s. */
  update(dt: number, walk: number) {
    const r = this.g.root; if (!r.visible) return; this.ph += dt * walk * .55;
    this.g.update(dt); const s = Math.sin(this.ph) * (walk > 0 && !this.dead ? .28 : 0), B = this.g.bones; B.thigh_l.rotateX(s); B.thigh_r.rotateX(-s); B.calf_l.rotateX(Math.max(0, -s)); B.calf_r.rotateX(Math.max(0, s));
    if (this.dead) { this.fall += dt; r.rotation.x = Math.min(1.45, this.fall * this.fall * .35); r.position.y -= Math.max(0, this.fall - 1.2) * 12 * dt; if (this.fall > 6) this.hide(); }
    r.updateMatrixWorld(true);
    LIMBS.forEach(([a, b, k], i) => { const c = this.caps[i]; B[a].getWorldPosition(c.a); B[b].getWorldPosition(c.b); c.r = k * this.H; });
    const yaw = r.rotation.y; B.neck_01.getWorldPosition(this.nape); this.nape.x -= Math.sin(yaw) * this.H * .058; this.nape.z -= Math.cos(yaw) * this.H * .058; this.nape.y += this.H * .012;
    this.mark.position.copy(this.nape); this.mark.visible = !this.dead && this.wantMark;
  }
  wantMark = false;
}
/** How far along a ray it first meets a capsule, or Infinity. Marched, which is plenty for bodies this large. */
export function rayCapsule(from: THREE.Vector3, dir: THREE.Vector3, c: Capsule, max: number) {
  const ab = c.b.clone().sub(c.a), p = new V(); let t = 0;
  for (let i = 0; i < 48 && t < max; i++) { p.copy(from).addScaledVector(dir, t); const d = gap(p, c, ab); if (d < .3) return t; t += Math.max(.3, d * .9); }
  return Infinity;
}
/** Distance from a point to the surface of a capsule. */
export function gap(p: THREE.Vector3, c: Capsule, ab = c.b.clone().sub(c.a)) { const l = ab.lengthSq(), k = l ? Math.max(0, Math.min(1, p.clone().sub(c.a).dot(ab) / l)) : 0; return p.distanceTo(c.a.clone().addScaledVector(ab, k)) - c.r; }
/** Moves a point out of a capsule, and takes away the speed it had into it. */
export function pushOut(p: THREE.Vector3, v: THREE.Vector3, c: Capsule, pad: number) {
  const ab = c.b.clone().sub(c.a), l = ab.lengthSq(), k = l ? Math.max(0, Math.min(1, p.clone().sub(c.a).dot(ab) / l)) : 0, near = c.a.clone().addScaledVector(ab, k), n = p.clone().sub(near), d = n.length();
  if (d >= c.r + pad || d < 1e-4) return; n.divideScalar(d); p.copy(near).addScaledVector(n, c.r + pad); const into = v.dot(n); if (into < 0) v.addScaledVector(n, -into);
}
