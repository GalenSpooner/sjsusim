/** People and animals for the job shifts. */
import { Person, randomLook } from '../../npc/chars';
import { gooseMaker, type GooseBody } from '../../npc/geese';
import { cl, mix, type Stage } from './stage';

export const folk = (formal = false) => Person.make(randomLook(Math.floor(Math.random() * 1e6), formal));
/** A goose that can walk in place, stretch its neck, honk and spread its wings. */
export class Bird {
  open = 0; /** 0 relaxed to 1 stretched at someone. */ reach = 0; walk = 0; nod = 0; private o = 0; private r = 0; private w = 0; private honkT = 0; private st = Math.random() * 6;
  constructor(public b: GooseBody) { b.root.visible = true; }
  get root() { return this.b.root; }
  /** Opens up and stretches for d seconds. */
  honk(d: number) { this.honkT = d; }
  update(dt: number) {
    const b = this.b, k = (a: number, v: number, r: number) => mix(a, v, 1 - Math.exp(-r * dt)); this.honkT -= dt; const h = this.honkT > 0 ? 1 : 0; this.o = k(this.o, Math.max(this.open, h * .55), 14); this.r = k(this.r, Math.max(this.reach, h), 18); this.w = k(this.w, this.walk, 8); this.st += dt * 10 * Math.max(.2, this.w);
    b.neck.rotation.x = this.r * .75 + this.nod + Math.sin(this.st) * .05 * this.w; b.head.rotation.x = -this.r * .55 + (h ? Math.sin(this.st * 9) * .05 : 0); b.tilt.rotation.set(this.r * .12, 0, Math.sin(this.st) * .1 * cl(this.w, 0, 1)); b.legs[0].rotation.x = Math.sin(this.st) * .6 * this.w; b.legs[1].rotation.x = -Math.sin(this.st) * .6 * this.w;
    const beat = Math.sin(this.st * 2.4); for (const { s, e, k: q } of b.wings) { const on = this.o > .05; s.visible = on; if (!on) continue; s.scale.setScalar(.35 + this.o * .65); s.rotation.set(0, q * (1 - this.o) * 1.35, q * (.35 + beat * .5 * this.o)); e.rotation.set(0, -(1 - this.o) * 1.1, beat * .3); }
  }
}
export async function bird(s: Stage, x: number, y: number, z: number, yaw: number, size = 1) { const b = new Bird((await gooseMaker())()); b.b.mesh.userData.keep = true; b.root.traverse(o => { o.userData.keep = true; }); b.root.scale.setScalar(size); b.root.position.set(x, y, z); b.root.rotation.y = yaw; s.root.add(b.root); return b; }
