/** What happens when the player resigns: they take it badly. A short film with bars: the change, the throw, space, a planet that did nothing wrong, and back to the lawn. */
import * as THREE from 'three';
import { G, clamp, damp, lerp } from '../core/ctx';
import { FX } from '../hero/fx';
import { Hold } from '../hero/ss';
import type { Pose } from '../hero/poses';
import { Face } from '../mog/face';
import { Stage } from '../mog/stage';
import type { Npc } from '../npc/crowd';
import { BIG, Giant, curlOf } from './giant';
import { SEAT, TOP, type Lawn, type Table, type Toy } from './lawn';
import { Flame, HIT, R, Space, glowTex } from './space';

const V = THREE.Vector3, Q = THREE.Quaternion, QUIT = Symbol('skipped'), UP = new V(0, 1, 0), ease = (k: number) => k * k * (3 - 2 * k), out = (k: number) => 1 - (1 - k) ** 3, part = (k: number, a: number, b: number) => clamp((k - a) / (b - a), 0, 1);
interface Cam { p: THREE.Vector3; l: THREE.Vector3; fov: number; roll: number; dof: number; focus: number }
/** Where the giant stands behind the table: the chair ends up between its feet and the fists land on both sides of the board. */
const GZ = 1.95;

export class Rage {
  on = false; /** Drawn instead of the world while the film is in space. */ view: { scene: THREE.Scene; cam: THREE.PerspectiveCamera } | null = null; fx = { dof: 0, focus: 1, mono: 0, punch: 0 };
  private slow = 1; private st?: Stage; private sp?: Space; private boom?: FX; private g!: Giant; private flame?: Flame; private cam = new THREE.PerspectiveCamera(45, 1.78, .05, 6000); private t!: Table; private npc!: Npc; private toy!: Toy; private face?: Face; private hold = new Hold(); private curl!: Pose; private cw = 0; private tremble = 0;
  private job?: { f: (dt: number) => boolean; ok: () => void; no: (e: unknown) => void }; private quit = false; private look: (t: number, c: Cam) => void = () => { }; private ct = 0; private c: Cam = { p: new V(), l: new V(), fov: 40, roll: 0, dof: 0, focus: 1 }; private shake = 0; private st0 = 0; private glow: THREE.Sprite[] = []; private star?: THREE.Sprite; private puffs: THREE.Sprite[] = []; private skin: { m: THREE.SkinnedMesh; was: THREE.Material; own: THREE.MeshStandardMaterial; base: THREE.Color }[] = []; private green = 0; private eyes = 0; private rattle = 0; private him = { x: 0, z: 0, yaw: 0 }; private big = false; private grow = 1; private you = { z: SEAT, s: 1 }; /** Hides the player while the camera sits where their head is. */ private gone = false; /** What the night lamp is needed for in this shot. */ private lit: '' | 'him' | 'both' = '';
  constructor(private lawn: Lawn) { }
  private get live() { return !G.ui.blocking; }
  /** Speed of the people on screen. */
  get rate() { return !this.on ? 1 : this.live ? this.slow : 0; }
  private W(x: number, y: number, z: number, o = new V()) { return this.lawn.world(this.t, x, y, z, o); }
  /** Direction in table space, turned into the world. */
  private D(x: number, y: number, z: number) { const s = Math.sin(this.t.yaw), c = Math.cos(this.t.yaw); return new V(x * c + z * s, y, -x * s + z * c); }

  // ---- preparation
  private ready?: Promise<void>; private sex = '';
  /** Loads everything and compiles the materials while the question is on screen, so that no shot stutters. */
  prep() { const s = G.player.person.look.shape[0]; if (s !== this.sex) { this.sex = s; this.ready = undefined; } return this.ready ??= this.load().catch(e => { this.ready = undefined; throw e; }); }
  private async load() {
    this.g = await Giant.get(G.player.person.look.shape[0] === 'f' ? 'f' : 'm'); if (!this.sp) { const gt = glowTex(), spr = (c: THREE.Color, add = true) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: gt, color: c, transparent: true, depthWrite: false, blending: add ? THREE.AdditiveBlending : THREE.NormalBlending, fog: false })); s.visible = false; G.scene.add(s); return s; }; this.sp = new Space(); this.boom = new FX(); this.flame = new Flame(7, .5); this.flame.g.visible = false; G.scene.add(this.boom.group, this.flame.g); this.glow = [0, 1].map(() => spr(new THREE.Color(.5, 3.4, .35))); this.star = spr(new THREE.Color(6, 4.2, 2.4)); this.puffs = Array.from({ length: 30 }, () => { const s = spr(new THREE.Color(.8, .84, .9), false); s.material = (s.material as THREE.SpriteMaterial).clone(); return s; }); }
    if (this.g.root.parent !== G.scene) { G.scene.add(this.g.root); this.g.root.visible = false; } await new Promise(ok => setTimeout(ok, 60));
    const rt = new THREE.WebGLRenderTarget(64, 36, { type: THREE.HalfFloatType }), r = G.r, sp = this.sp!, was = this.g.root.visible, draw = (s: THREE.Scene, c: THREE.Camera) => { r.setRenderTarget(rt); r.render(s, c); r.setRenderTarget(null); }; sp.stage('drift'); sp.hitT = sp.burstT = .2; sp.flame.g.visible = true; sp.update(.01); this.cam.position.set(0, 0, 160); this.cam.lookAt(0, 0, 0); this.cam.updateMatrixWorld(); draw(sp.scene, this.cam);
    this.g.root.visible = this.flame!.g.visible = true; const vis = [...this.glow, this.star!, this.puffs[0]]; for (const s of vis) s.visible = true; draw(G.scene, G.cam); this.g.root.visible = was; this.flame!.g.visible = false; for (const s of vis) s.visible = false; rt.dispose();
  }

  // ---- timeline
  private run(sec: number, f: (k: number, dt: number, t: number) => void = () => { }) { let t = 0; return new Promise<void>((ok, no) => { if (this.quit) { no(QUIT); return; } this.job = { f: dt => { t += dt; f(Math.min(1, t / sec), dt * this.slow, t); return t >= sec; }, ok, no }; }); }
  private shot(f: (t: number, c: Cam) => void) { Object.assign(this.c, { roll: 0, dof: 0, focus: 1, fov: 40 }); this.look = f; this.ct = 0; }
  private kick(v: number) { this.shake = Math.min(1, Math.max(this.shake, v)); }

  async play(t: Table, n: Npc, who: string) {
    const P = G.player, S = this.st ??= new Stage(); this.t = t; this.npc = n; await this.prep(); this.quit = false; this.slow = 1; this.shake = 0; this.big = false; this.grow = 1; this.green = this.eyes = this.rattle = this.tremble = this.cw = 0; this.you = { z: SEAT, s: 1 }; this.him = { x: 0, z: -SEAT, yaw: 0 };
    this.g.wear(P.person); this.curl = curlOf(P.person.bones); this.face = new Face(P.person); this.skin = P.person.meshes(false).filter(m => /^body/.test(m.name || m.parent?.name || '')).map(m => { const a = m.material as THREE.MeshStandardMaterial, own = a.clone(); own.onBeforeCompile = a.onBeforeCompile; own.customProgramCacheKey = a.customProgramCacheKey; m.material = own; return { m, was: a, own, base: a.color.clone() }; });
    this.toy = this.lawn.pack(t); this.toy.g.visible = false; G.scene.add(this.toy.g); G.game.scene = true; this.on = true; S.open(true); S.skippable(true); P.person.setLod(0);
    try { await this.film(who); } catch (e) { if (e !== QUIT) console.error(e); await G.ui.fade(true); this.back(); this.seated(); this.close(); void G.ui.fade(false); return; }
    this.close();
  }
  private back() {
    this.view = null; this.slow = 1; this.big = false; this.cw = this.tremble = this.green = this.eyes = this.rattle = this.shake = 0; this.you = { z: SEAT, s: 1 }; this.him = { x: 0, z: -SEAT, yaw: 0 }; this.g.root.visible = false; this.toy.g.removeFromParent(); this.flame!.g.visible = false; this.star!.visible = false; for (const s of this.puffs) s.visible = false; const P = G.player; P.person.inner.position.set(0, 0, 0); P.person.root.scale.setScalar(1); P.person.play('Sitting_Chess_Loop', 0); this.npc.p.release(); this.npc.p.play('Sitting_Chess_Loop', 0); G.snd.hush(false); this.hold.end(P.person.bones); this.st!.caption('');
  }
  /** The table as it is left: no board, and one king that came back down. */
  private seated() { const t = this.t; this.lawn.bare(t, true); t.men = []; this.lawn.dirty = true; }
  private close() { for (let i = 0; i < 150; i++) this.boom!.update(.1); this.st!.open(false); this.face?.drop(); this.face = undefined; for (const s of this.skin) { s.m.material = s.was; s.own.dispose(); } this.skin = []; for (const s of this.glow) s.visible = false; this.job = undefined; this.on = this.gone = false; this.lit = ''; G.game.scene = false; G.player.person.root.scale.setScalar(1); this.fx.dof = this.fx.punch = 0; }

  // ---- the film
  private async film(who: string) {
    const S = this.st!, P = G.player, g = this.g, n = this.npc, t = this.t, W = this.W.bind(this), snd = G.snd, fem = n.look?.shape[0] === 'f', says = (l: string) => { S.caption(l, who); snd.voice(fem ? 1.25 : .8, l.length * .6); }, head = (p: { bones: Record<string, THREE.Object3D> }) => p.bones.Head.getWorldPosition(new V()).add(new V(0, .07, 0)), toy = this.toy, T = toy.g;
    this.gone = true; // 1. The other player is kind about it, which makes it worse
    this.shot((s, c) => { const h = head(n.p); c.p.copy(h).add(this.D(.34 - s * .02, .02, 1.25 - s * .05)); c.l.copy(h).add(this.D(.05, -.04, 0)); c.fov = 27; c.dof = .8; c.focus = 1.3; }); says('Good game. Want to know where you went wrong?'); await this.run(2.5); S.caption('');
    // 2. The face
    this.gone = false; this.face!.want.hunt = 1; snd.rage('heart'); snd.rage('growl'); this.shot((s, c) => { const h = head(P.person), k = out(Math.min(1, s / 2.9)); c.p.copy(h).add(this.D(-.2 + k * .06, -.1, -1.1 + k * .42)); c.l.copy(h).add(this.D(0, -.035, 0)); c.fov = 29; c.roll = -.05 * k; c.dof = .9; c.focus = .8; });
    await this.run(2.9, k => { this.tremble = k * .8; this.green = ease(part(k, .42, .95)) * .75; this.eyes = part(k, .72, .95); this.fx.punch = k * .5; if (k > .72 && !this.st0) { this.st0 = 1; snd.rage('eyes'); this.kick(.35); } }); this.st0 = 0;
    // 3. The table feels it
    this.shot((s, c) => { c.p.copy(W(.36 - s * .05, TOP + .085, .34)); c.l.copy(W(-.04, TOP + .03, -.02)); c.fov = 34; c.dof = .6; c.focus = .42; }); snd.rage('rattle'); await this.run(1.35, k => { this.rattle = .25 + k * .75; this.kick(.16 + k * .2); });
    this.shot((s, c) => { const h = head(n.p); c.p.copy(h).add(this.D(-.3, -.03, 1.15 + s * .08)); c.l.copy(h).add(this.D(0, -.05, 0)); c.fov = 30; c.dof = .7; c.focus = 1.2; }); this.gone = true; says('It’s… just a game.'); this.kick(.3); await this.run(1.25); S.caption(''); this.gone = false;
    // 4. Up, and then up some more
    P.person.play('Idle_Loop', 0); this.you.z = 1.5; this.cw = 1; this.tremble = 1; this.shot((s, c) => { const k = ease(Math.min(1, s / 1.9)); c.p.copy(W(-1.75 + k * .3, .62, -1.15)); c.l.copy(W(0, .98 + k * .16, 1.4)); c.fov = 40; c.roll = .04; }); snd.rage('growl', .9);
    let rips = 0; await this.run(1.9, k => { this.green = .75 + k * .25; this.eyes = 1 + k; const w = Math.max(0, Math.sin(k * 15)) ** 3; this.you.s = 1 + k * .17 + w * .05; this.kick(.15 + w * .3); if (k > .3 + rips * .22) { rips++; snd.rage('rip', .6 + rips * .15); this.boom!.puff(...W(0, 0, 1.5).toArray(), 6, 2, .5); } });
    // 5. The change
    const at = W(0, 0, GZ); g.root.position.copy(at); g.root.rotation.set(0, t.yaw + Math.PI, 0); g.snap('curl'); g.tremble = 1; g.glow.value = 1.6; g.mouth = 0; g.look.set(0, 0); this.big = true; g.root.visible = true; this.rattle = 0; this.boom!.impact(at.x, t.y, at.z); this.boom!.puff(at.x, t.y + 1, at.z, 24, 9, 1, 2, 1.2, 1); S.flash('#b6ff8a', .85, 480); snd.rage('burst'); this.kick(1); this.flee(at); this.him = { x: -1.5, z: -3.3, yaw: .28 }; n.p.play('Idle_Loop', 0); n.p.once('Hit_Knockback'); P.person.root.visible = false;
    this.shot((s, c) => { const k = out(Math.min(1, s / .7)); c.p.copy(W(lerp(-1.45, -3.2, k), lerp(.62, .4, k), lerp(-1.15, -2.5, k))); c.l.copy(W(0, lerp(1.14, 1.95, k), 1.6)); c.fov = lerp(40, 56, k); c.roll = .04 * (1 - k); }); this.slow = .45; await this.run(1.7, (k, _d, s) => { const q = Math.min(1, s / .85); this.grow = lerp(.42, 1, 1 + Math.pow(2, -9 * q) * Math.sin((q * 9 - .75) * 2.1)); this.slow = lerp(.45, 1, part(k, .25, .6)); if (s > .95) { g.glow.value = lerp(1.6, .6, part(k, .55, 1)); } }); this.grow = 1;
    // 6. The roar
    g.go('roar', .42); this.shot((s, c) => { c.p.copy(W(1.15 - s * .12, 1.35, -2.2 + s * .22)); c.l.copy(W(0, 3.15, 1.7)); c.fov = 58; c.roll = -.07; }); await this.run(.3); snd.rage('roar'); S.flash('#eaffdd', .22, 300); await this.run(2.5, k => { g.mouth = Math.min(1, k * 9) * (1 - part(k, .86, 1)); g.tremble = .7; this.kick(.62 * (1 - part(k, .7, 1))); g.glow.value = .6 + Math.sin(k * 18) * .25; if (Math.random() < .3) this.boom!.puff(...W((Math.random() - .5) * 2, 0, .4).toArray(), 1, 5, .5, .4); });
    this.shot((s, c) => { const h = head(n.p); c.p.copy(h).add(this.D(.75, .02, 1.5 - s * .1)); c.l.copy(h).add(this.D(0, -.1, 0)); c.fov = 34; c.dof = .6; c.focus = 1.6; }); this.lit = 'him'; says('Okay. Okay! Rematch?'); await this.run(1.35); S.caption(''); this.lit = '';
    // 7. Fists down, board up
    g.go('raise', .36); g.tremble = .3; this.shot((s, c) => { c.p.copy(W(-4.7, .8, -2.1 - s * .05)); c.l.copy(W(0, 2.1, 1.1)); c.fov = 54; }); snd.rage('swing', .55); await this.run(.62); g.go('smash', .15); await this.run(.15);
    for (const x of [-.94, .94]) { const p = W(x, 0, .6); this.boom!.impact(p.x, t.y, p.z); } snd.rage('smash'); this.kick(1); S.flash('#fff6df', .4, 260); t.men = []; this.lawn.bare(t, true); this.lawn.dirty = true; T.visible = true; const spin = new V(.5, .9, -.35), tp = new V(0, TOP, 0); let sq = 0;
    const fly = (d: number, lim: number) => { sq += d; tp.y = Math.min(lim, TOP + 2.9 * out(Math.min(1, sq / .62))); T.position.copy(W(tp.x, tp.y, tp.z)); T.rotation.set(spin.x * .34 * Math.sin(sq * 2.4), t.yaw + spin.y * .25 * sq, spin.z * .4 * Math.sin(sq * 2)); for (const m of toy.men) { const a = m.userData as Toy['men'][0]['userData']; m.position.copy(a.home).addScaledVector(a.v, Math.sin(Math.min(1, sq / 1.25) * Math.PI) * .2); m.position.y += Math.sin(Math.min(1, sq / 1.25) * Math.PI) * (.07 + a.r * .16); m.rotation.x = Math.sin(Math.min(1, sq / 1.25) * Math.PI) * a.w.x * .4; m.rotation.z = Math.sin(Math.min(1, sq / 1.25) * Math.PI) * a.w.z * .4; } };
    await this.run(.42, (_k, d) => fly(d, 9));
    // 8. It hangs there for a moment, and then there is a hand under it
    this.slow = .3; g.go('hold', .34); g.look.set(0, -.2); this.shot((s, c) => { const k = ease(Math.min(1, s / 2)); c.p.copy(W(-2.5 + k * .35, 2.55 + k * .25, -2)); c.l.copy(W(.3, 3.65 - k * .25, .75)); c.fov = 50; c.dof = .25; c.focus = 4; }); snd.rage('hang'); const from = new V(), fq = new Q(), lq = new Q().setFromAxisAngle(UP, t.yaw); await this.run(1.35, (_k, d) => fly(d, 9));
    from.copy(T.position); fq.copy(T.quaternion); const keep = (k = 1, lift = .13) => { g.palm(T.position).add(new V(0, lift, 0)); if (k < 1) T.position.lerpVectors(from, T.position.clone(), k); T.quaternion.slerpQuaternions(fq, lq, k); }; let sat = false; const a0 = toy.men.map(m => ({ p: m.position.clone(), q: m.quaternion.clone() }));
    this.slow = 1; await this.run(.95, k => { const e = ease(Math.min(1, k / .3)); keep(e); toy.men.forEach((m, i) => { const a = m.userData as Toy['men'][0]['userData'], f = Math.min(1, k / .34) ** 2; m.position.lerpVectors(a0[i].p, a.home, f); m.quaternion.slerpQuaternions(a0[i].q, a.hq, f); }); if (e >= 1 && !sat) { sat = true; snd.rage('catch'); this.kick(.3); } });
    // 9. The throw
    g.go('wind', .6); g.tremble = .4; g.look.set(0, 0); snd.rage('growl', .8); this.shot((s, c) => { const k = ease(Math.min(1, s / 1)); c.p.copy(W(4.3 - k * .5, .55, -1.5)); c.l.copy(W(.5, lerp(2.3, 1.9, k) + part(s, 1, 1.12) * 1.5, 1.6)); c.fov = 54; c.roll = .05; }); await this.run(1, k => { keep(1); g.glow.value = .6 + k * 1.4; g.mouth = part(k, .6, 1) * .6; this.kick(k * .3); });
    g.go('toss', .17); snd.rage('swing'); await this.run(.13, () => keep(1)); snd.rage('throw'); this.boom!.impact(at.x, t.y, at.z); this.boom!.puff(at.x, t.y, at.z, 40, 12, 1.3, 2.4, 1.6, 1.2); this.kick(1); S.flash('#fff', .5, 260); const t0 = T.position.clone(); let up = 0;
    this.shot((s, c) => { c.p.copy(W(2.1, .45, 4.9)); c.l.copy(T.position).lerp(W(.2, 3.4, 1.8), Math.exp(-s * 5) * .8 + .12); c.fov = 66; c.roll = -.05; }); g.mouth = 1; await this.run(.95, (k, d) => { up += d * (60 + up * 2.2); T.position.copy(t0).add(this.D(0, up, -up * .16)); T.rotateY(d * 7); this.fire(T.position, this.D(0, 1, -.16).normalize(), Math.min(1, k * 8), 2.4 + up * .02); g.mouth = 1 - part(k, .4, .9); g.glow.value = 2 - k * 1.6; g.look.y = -.15; });
    // 10. Riding up with it
    const sky = new V(this.D(0, 1, -.1).x, 1, this.D(0, 1, -.1).z).normalize(); let h = 26; this.puffs.forEach((p, i) => { const a = i * 2.4, r = 16 + (i * 37 % 60); p.visible = true; p.position.copy(at).addScaledVector(sky, 620 + i * 34).add(new V(Math.cos(a) * r, 0, Math.sin(a) * r)); p.scale.set(150, 70, 1); (p.material as THREE.SpriteMaterial).opacity = .5; (p.material as THREE.SpriteMaterial).color.setScalar(.12 + .75 * (1 - G.world.sky.night)); }); snd.rage('climb');
    this.shot((s, c) => { c.p.copy(T.position).add(this.D(Math.cos(s * .5) * 1.25, 1.35 + s * .1, Math.sin(s * .5) * 1.25)); c.l.copy(T.position).add(new V(0, -.5, 0)); c.fov = 70; c.roll = s * .12; }); await this.run(2.7, (k, d) => { h += d * (30 + h * 1.55); T.position.copy(at).addScaledVector(sky, h); T.rotateY(d * 2.4); this.loose(d, .12); this.fire(T.position.clone().addScaledVector(sky, -.75), sky, 1, 1.15, .9); this.kick(.42); if (k > .9) G.world.sky.night < .5 && S.flash('#fff', part(k, .9, 1), 500); });
    // 11. Space
    const sp = this.sp!, c0 = this.cam; for (const p of this.puffs) p.visible = false; this.flame!.g.visible = false; snd.hush(true); snd.rage('space'); this.kick(0); this.shake = 0; S.flash('#fff', .9, 700); sp.stage('earth'); sp.earth.scale.setScalar(900); sp.earth.position.set(-260, -985, -420); sp.earth.rotation.set(.5, 2.1, .1); sp.scene.add(T); T.rotation.set(.75, .4, .2); c0.near = .05; this.view = { scene: sp.scene, cam: c0 };
    this.shot((s, c) => { c.p.set(.55, .3, 1.35); c.l.copy(T.position).lerp(new V(-6, -5, -22), .35 * Math.exp(-s)); c.fov = 50; c.roll = -.12 + s * .03; }); await this.run(2.7, (k, d) => { const e = out(k); T.position.set(lerp(-34, .3, e), lerp(-60, .2, e), lerp(-120, 0, e)); T.rotateY(d * 2.6); sp.update(d); sp.flame.set(T.position, new V(34, 60, 120).normalize(), sp.t, Math.max(0, 1 - k * 1.7), 1); this.loose(d, .5); });
    // 12. Quiet
    sp.stage('earth'); sp.earth.scale.setScalar(260); sp.earth.position.set(300, -70, -900); T.position.set(0, 0, 0); T.rotation.set(.62, .5, -.22); snd.rage('drift'); const king = toy.men.find(m => m.userData.king)!; this.shot((s, c) => { const a = .55 - s * .1; c.p.set(Math.sin(a) * 1.15, .42 - s * .05, Math.cos(a) * 1.15); c.l.set(.06, .03, 0); c.fov = 43; c.roll = .1 - s * .03; }); await this.run(3.9, (_k, d) => { T.rotateY(d * .22); T.rotateX(d * .05); sp.update(d); this.loose(d, 1); king.position.addScaledVector(new V(.05, .06, .05), d); });
    // 13. Something is in the way
    sp.stage('planet'); c0.near = .3; const far = new V(HIT.z, 0, -HIT.x).normalize(), way = HIT.clone().addScaledVector(far, .16).normalize(), q0 = HIT.clone().multiplyScalar(R), neg = way.clone().negate(); snd.rage('near'); this.shot((s, c) => { const k = Math.min(1, s / 2.7); c.p.copy(T.position).addScaledVector(way, 2 + k * 1.4).addScaledVector(far, .55).add(new V(0, .62, 0)); c.l.copy(T.position).lerp(new V(), .5); c.fov = 46 + k * 16; c.roll = .06 * k; }); await this.run(2.7, (k, d) => { T.position.copy(q0).addScaledVector(way, lerp(230, 16, k ** 2.1)); T.rotateX(d * (.6 + k * 5)); T.rotateY(d * .5); sp.update(d); sp.flame.set(T.position, neg, sp.t, part(k, .62, 1) * .4, .5); this.loose(d, .4); this.kick(part(k, .5, 1) * .5); });
    // 14. Contact
    c0.near = 1; snd.rage('dive'); this.shot((s, c) => { c.p.copy(HIT).multiplyScalar(R * 1.95).addScaledVector(far, R * 1.25).add(new V(0, R * .12, 0)); c.l.copy(HIT).multiplyScalar(R * .8); c.fov = 48; c.roll = -.08; void s; }); T.scale.setScalar(3); await this.run(.42, (k, d) => { T.position.copy(q0).addScaledVector(way, lerp(70, 0, k)); sp.update(d); sp.flame.set(T.position, neg, sp.t, 1.5, 2.6); }); T.visible = false; sp.flame.g.visible = false; sp.strike(); snd.rage('hit'); this.kick(1); S.flash('#ffe2b8', .7, 380); await this.run(1.75, (k, d) => { sp.update(d); this.kick(.35 + k * .3); });
    // 15. Goodbye, planet
    this.shot((s, c) => { const k = out(Math.min(1, s / 5)); c.p.set(-.52, .2, 1).normalize().multiplyScalar(R * lerp(4.1, 6.4, k)); c.p.applyAxisAngle(UP, s * .035); c.l.set(0, 0, 0); c.fov = 44; c.roll = .05 + s * .012; }); snd.rage('crack'); await this.run(.75, (k, d) => { sp.update(d); this.kick(.3 + k * .4); }); sp.burst(); snd.rage('boom'); this.kick(1); S.flash('#fff3d6', .8, 620); this.slow = .4; await this.run(4.2, (k, d) => { this.slow = lerp(.4, .95, part(k, .06, .3)); sp.update(d); this.kick(.75 * (1 - part(k, 0, .65)) ** 1.5); }); this.slow = 1;
    // 16. Seen from the lawn
    this.view = null; snd.hush(false); this.shake = 0; T.removeFromParent(); g.snap('look'); g.mouth = 0; g.tremble = 0; g.glow.value = .25; const st = this.star!, sd = this.D(.02, .62, -1).normalize(); st.visible = true; this.shot((s, c) => { c.p.copy(W(1.9, 1.15, 5.2 - s * .1)); c.l.copy(c.p).add(this.D(-.5, .42, -1)); c.fov = 50; }); snd.rage('far'); S.flash('#fff0d8', .3, 500); let said = false; await this.run(3.4, (k, _d, s) => { st.position.copy(G.cam.position).addScaledVector(sd, 700); const q = Math.min(1, s / .12) * Math.exp(-s * .9) + .05; st.scale.setScalar(60 + q * 420); (st.material as THREE.SpriteMaterial).opacity = Math.min(1, q * 1.6 + .25); if (!said && k > .45) { said = true; S.caption('Good game.', G.s.name); snd.rage('gg'); g.mouth = .2; } if (k > .7) g.mouth = 0; });
    // 17. Sitting down again
    await G.ui.fade(true); this.back(); this.seated(); this.lit = 'both'; this.face!.want.hunt = 0; this.shot((s, c) => { c.p.copy(W(-2.3 + s * .05, 1.22, -.5)); c.l.copy(W(0, .86, 0)); c.fov = 38; c.roll = 0; }); await G.ui.fade(false); await this.run(.9);
    const m = { t: 6, w: toy.white, x: .07, y: 3, z: .06, ry: .4, tip: 0, sq: -1 }; t.men = [m]; let v = -4, hit = 0; await this.run(1.5, (_k, d) => { if (hit < 3) { v -= 14 * d; m.y += v * d; m.tip += d * (hit ? 4 : 9); if (m.y < TOP + .012) { m.y = TOP + .012; v = Math.abs(v) * .22; if (hit++ < 2) snd.chess(hit > 1 ? 'knock' : 'fall'); if (hit >= 3) { m.y = TOP + .017; m.tip = 1.5; } } m.z += (hit ? .05 : 0) * d; this.lawn.dirty = true; } }); m.y = TOP + .017; m.tip = 1.5; this.lawn.dirty = true;
    says('I’ll take that as a resignation.'); await this.run(2.6); S.caption('');
  }
  private fire(p: THREE.Vector3, dir: THREE.Vector3, a: number, s: number, dim = 1) { this.flame!.set(p, dir, G.t, a * dim, s); }
  /** Pieces that slowly part from the board. */
  private loose(d: number, k: number) { for (const m of this.toy.men) { const a = m.userData as Toy['men'][0]['userData']; m.position.addScaledVector(a.v, d * .055 * k); m.rotateX(a.w.x * d * .5 * k); m.rotateZ(a.w.z * d * .5 * k); } }
  /** People on foot nearby leave in a hurry. */
  private flee(at: THREE.Vector3) { for (const n of G.crowd.list) if (n.on && !n.actor && n.act !== 'sit' && n.act !== 'spot' && Math.hypot(n.x - at.x, n.z - at.z) < 26) { n.act = 'flee'; n.until = G.t + 3.5 + Math.random(); n.yaw = Math.atan2(n.x - at.x, n.z - at.z) + (Math.random() - .5) * .6; n.v = 5.4; n.p.play('Sprint_Loop', .1); } }

  // ---- every frame
  update(dt: number) {
    if (!this.live) return; if (G.input.consume('jump')) { this.quit = true; const j = this.job; this.job = undefined; j?.no(QUIT); }
    const j = this.job; if (j && j.f(dt) && this.job === j) { this.job = undefined; j.ok(); } const d = dt * this.slow, P = G.player, t = this.t, n = this.npc, p = P.person, a = this.W(0, 0, this.you.z); this.ct += dt;
    P.p.copy(this.W(0, 0, SEAT)); P.yaw = t.yaw + Math.PI; p.root.visible = !this.big && !this.gone; p.root.position.copy(a); p.root.rotation.set(0, P.yaw, 0); p.root.scale.setScalar(this.you.s); if (this.cw > 0) this.hold.apply(p.bones, this.curl, this.cw); const q = this.tremble, r = (s: number) => Math.sin(G.t * 43 * s) * .014 * q; p.bones.Head.rotateX(.1 * Math.min(1, q * 1.5) + r(1)); p.bones.Head.rotateZ(r(1.31)); p.bones.spine_02.rotateZ(r(.83) * .6); p.root.updateWorldMatrix(true, true);
    const b = this.W(this.him.x, 0, this.him.z); const by = this.him.z < -2 ? G.world.T.at(b.x, b.z) : t.y; Object.assign(n, { x: b.x, y: by, z: b.z, yaw: t.yaw + this.him.yaw }); n.p.root.position.set(b.x, by, b.z); n.p.root.rotation.set(0, n.yaw, 0); n.p.setLod(0);
    for (const s of this.skin) s.own.color.copy(s.base).lerp(new THREE.Color(.2, .62, .1), this.green); this.face?.update(dt, 5);
    this.glow.forEach((s, i) => { s.visible = !this.big && !this.gone && this.eyes > .02 && !!this.face; if (!s.visible) return; const k = i ? 'R' : 'L'; s.position.copy(this.face!.at('in' + k)).lerp(this.face!.at('out' + k), .5); s.position.addScaledVector(G.cam.position.clone().sub(s.position).normalize(), .03); s.scale.setScalar((.05 + .02 * this.eyes) * (1 + Math.sin(G.t * 31) * .08)); (s.material as THREE.SpriteMaterial).opacity = Math.min(1, this.eyes) * .85; });
    if (this.rattle > 0) { t.men.forEach((m, i) => { const w = Math.abs(Math.sin(G.t * (19 + i % 5 * 2.3) + i * 1.7)) * this.rattle * .011; if (m.sq >= 0) { m.y = this.lawn.spot(t, m.sq).y + w; m.ry += Math.sin(G.t * 23 + i) * dt * 1.2 * this.rattle; } }); this.lawn.dirty = true; }
    if (this.big) { this.g.root.scale.setScalar(BIG * this.grow); this.g.update(d); } this.boom!.update(d); this.shake = Math.max(0, this.shake - dt * .95);
    const l = P.light!; if (l.visible && (this.gone || this.lit)) { l.color.set(0xffd2a0); const h = this.lit === 'both', x = this.him.x, z = this.him.z; l.intensity = h ? 26 : 9; if (h) { this.W(-2.1, 2.3, -.1, l.position); this.W(0, .85, 0, l.target.position); } else { this.W(x + .9, 1.75, z + 1.2, l.position); this.W(x, 1.2, z, l.target.position); } l.target.updateMatrixWorld(); } else if (l.visible) { l.color.set(this.big ? 0xd9ffc4 : 0xffc58a); l.intensity = this.big ? 150 : 6; if (this.big) { this.W(-3.6, 5.2, -3.4, l.position); this.W(0, 2.3, 1.6, l.target.position); } else { this.W(-.5, TOP + .62, -.1, l.position); this.W(.05, TOP + .2, this.you.z, l.target.position); } l.target.updateMatrixWorld(); }
  }
  camera(dt: number) {
    const c = this.c, w = this.view ? this.cam : G.cam; this.look(this.ct, c); const tall = innerWidth / innerHeight < 1.15 ? 1.25 : 1, s = this.shake ** 2 * (G.set.shake ? 1 : .2), T = performance.now() / 1000 * 30; w.position.copy(c.p); w.up.set(0, 1, 0); w.lookAt(c.l); w.rotateZ(c.roll + s * .035 * Math.sin(T * 1.1)); w.rotateX(s * .03 * Math.sin(T * 2.3)); w.rotateY(s * .03 * Math.sin(T * 1.7)); w.fov = Math.min(100, c.fov * tall); w.aspect = innerWidth / innerHeight; w.updateProjectionMatrix(); w.updateMatrixWorld(); this.fx.dof = this.view ? 0 : c.dof; this.fx.focus = c.focus; if (!this.big && !this.view) void 0; else this.fx.punch = lerp(this.fx.punch, .25, damp(2, dt));
  }
}
