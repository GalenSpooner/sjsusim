/** Husk the dog and Bob the Mongoose: called with one key, they follow the player everywhere and help out. */
import * as THREE from 'three';
import type RAPIER from '@dimforge/rapier3d-compat';
import { G, angDiff, clamp, damp, lerp } from '../core/ctx';
import { CG, grp } from '../world/world';
import { DUCKS } from '../game/data';
import { turnWorld } from '../npc/pose';
import { DogBody, type Act } from './dog';
import { BobBody } from './bob';
import { Walker, floorAt, leaveTrail, sees, spot, trail } from './walker';
import * as L from './lines';

const V = THREE.Vector3, Q = THREE.Quaternion, rnd = (a: number, b: number) => a + Math.random() * (b - a), BALL = .034;
const last: Record<string, number> = {}, pick = (a: string[]) => { let i = Math.floor(Math.random() * a.length); if (a.length > 1 && i === last[a[0]]) i = (i + 1) % a.length; last[a[0]] = i; return a[i]; };
type Job = 'heel' | 'chase' | 'grab' | 'bring' | 'trick' | 'pet' | 'lead' | 'stay';
interface Bit { s: THREE.Sprite; v: THREE.Vector3; t: number; T: number; r: number; o: number }

export class Pals {
  on = false; dog: DogBody | null = null; bob: BobBody | null = null; private making: Promise<void> | null = null;
  // Husk
  private hw = new Walker(.26, .38); private job: Job = 'heel'; private jt = 0; private idle = 0; private woofT = 12; private jaw = 0; private glad = 0; private pant = 0; private pantT = 0; private steps = 0; private hop = 0; private ballT = 0; private path: [number, number][] = []; private pi = 0; private goal: { x: number; z: number; id: string; n: string } | null = null; private sniffT = 0; private stay = { dog: false, bob: false }; private tilt = 0; private dy = 0;
  // the ball
  private ball = new THREE.Mesh(new THREE.SphereGeometry(BALL, 20, 14), new THREE.MeshStandardMaterial({ color: '#c8e23a', roughness: .95 })); private rb: RAPIER.RigidBody | null = null; private where: 'none' | 'hand' | 'free' | 'mouth' = 'none'; private throwT = -1; private again = 0;
  // Bob
  private bw = new Walker(.3, .9); private chatT = 25; private asked = 0; private wild = 0; private wildT = 0; private bark = 0; private faint = 0; private ssWas = false; private flyWas = false; private hidden = false; private look = new THREE.Vector2(); private hopT = 0; private arms = 0; private bt = 0; private wonT = false; private petT = 18;
  private bits: Bit[] = []; private tex: Record<string, THREE.Texture> = {};

  /** Loads both of them ahead of time, so the first call is instant. */
  init() {
    return this.making ??= (async () => {
      const [d, b] = await Promise.all([DogBody.make(), BobBody.make(G.scene)]); this.dog = d; this.bob = b; G.scene.add(d.root); d.root.rotation.order = 'YXZ'; d.root.visible = false; b.visible = false; this.ball.castShadow = true; this.ball.visible = false; G.scene.add(this.ball); (this.ball.material as THREE.MeshStandardMaterial).map = this.seam();
      const soft = this.paint((x, g) => { g.addColorStop(0, 'rgba(255,255,255,.9)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); }), heart = this.paint(x => { x.fillStyle = '#ff4d6d'; x.beginPath(); x.moveTo(32, 56); x.bezierCurveTo(-8, 28, 10, 2, 32, 20); x.bezierCurveTo(54, 2, 72, 28, 32, 56); x.fill(); }); this.tex = { soft, heart };
      for (let i = 0; i < 34; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: soft, transparent: true, depthWrite: false })); s.visible = false; G.scene.add(s); this.bits.push({ s, v: new V(), t: 1, T: 1, r: 1, o: 1 }); }
    })().catch(e => { this.making = null; throw e; });
  }
  private paint(f: (x: CanvasRenderingContext2D, g: CanvasGradient) => void) { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d')!; f(x, x.createRadialGradient(32, 32, 0, 32, 32, 32)); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }
  /** The white curve around a tennis ball. */
  private seam() { const c = document.createElement('canvas'); c.width = 128; c.height = 64; const x = c.getContext('2d')!; x.fillStyle = '#fff'; x.fillRect(0, 0, 128, 64); x.strokeStyle = '#e9ffd0'; x.lineWidth = 4; x.beginPath(); for (let i = 0; i <= 128; i++) x.lineTo(i, 32 + Math.sin(i / 128 * 12.566) * 15); x.stroke(); x.globalCompositeOperation = 'multiply'; x.globalAlpha = .1; for (let i = 0; i < 500; i++) { x.fillStyle = '#667700'; x.fillRect(Math.random() * 128, Math.random() * 64, 1, 2); } const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }
  private puff(p: THREE.Vector3, n: number, kind: 'soft' | 'heart', size = .5, sp = 1.4) { for (const b of this.bits) { if (n <= 0) return; if (b.t < b.T) continue; n--; const a = Math.random() * 6.283, h = kind === 'heart'; b.s.material.map = this.tex[kind]; b.s.material.color.set(h ? '#fff' : '#e9edf2'); b.s.position.copy(p).add(new V(Math.cos(a) * .12, Math.random() * (h ? .1 : .5), Math.sin(a) * .12)); b.v.set(Math.cos(a) * sp * (h ? .25 : 1), h ? rnd(.35, .7) : rnd(.1, .8), Math.sin(a) * sp * (h ? .25 : 1)); b.t = h ? -Math.random() * .5 : 0; b.T = h ? 1.5 : rnd(.5, .9); b.r = size * rnd(.7, 1.2); b.o = h ? 1 : .55; b.s.visible = b.t >= 0; } }
  private say(t: string) { if (!this.bob?.visible) return; G.ui.bark(this.bob.person.root, t); G.snd.voice(1.08, t.length); this.chatT = rnd(34, 62); }
  private woof(t = pick(L.WOOF), n = 1) { if (!this.dog?.root.visible) return; G.ui.bark(this.dog.root, t); const d = this.hw.p.distanceTo(G.player.p); for (let i = 0; i < n; i++) setTimeout(() => { this.jaw = .5; G.snd.dog(t === L.HOWL ? 'howl' : 'bark', 1 / (1 + d * .07)); }, i * 330); if (t === L.HOWL) this.jaw = 1.9; this.woofT = rnd(16, 34); }

  // ---------------- coming and going
  /** The O key: calls them, or asks what to do when they are already here. */
  async call() { if (G.royale?.no('Husk and Bob')) return;
    if (G.game.scene || G.ui.blocking || G.ss.flying || G.mog.on || G.chess.on || G.player.mode === 'busy') return; if (!this.dog || !this.bob) { await this.init(); if (G.game.scene || G.ui.blocking) return; }
    if (!this.on) { this.come(); return; } const far = Math.max(this.hw.p.distanceTo(G.player.p), this.bw.p.distanceTo(G.player.p)) > 9; if (far || this.stay.dog || this.stay.bob) { this.stay = { dog: false, bob: false }; this.quit(); this.warp(); G.ui.toast('Husk and Bob are back at your side.', 'note'); return; }
    const i = await G.ui.choose('Husk and Bob', ['Throw the ball', 'Husk', 'Bob', 'Wait here', 'Go home', 'Never mind']); if (i === 0) this.toss(); else if (i === 1) await this.withDog(); else if (i === 2) await this.talk(); else if (i === 3) { this.stay = { dog: true, bob: true }; this.say('Guarding this exact spot. Like a president.'); G.ui.toast('Waiting here', 'note'); } else if (i === 4) this.leave();
  }
  private come() {
    const d = this.dog!, b = this.bob!, P = G.player; this.on = true; this.hidden = false; this.stay = { dog: false, bob: false }; leaveTrail(); d.root.visible = true; b.visible = true; b.cape.fresh = true; this.place(1.15); this.quit(); this.puff(this.hw.p, 12, 'soft'); this.puff(this.bw.p, 14, 'soft', .7); d.go('standing', .01); this.glad = 4; b.person.play('Idle_Loop', 0); b.person.once('Yes', 1.4, 1.2); G.s.stats.pals = (G.s.stats.pals ?? 0) + 1; this.ssWas = G.ss.on; this.wild = 0; this.faint = 0;
    this.woof('Woof! Woof!', 2); setTimeout(() => { if (this.on) this.say(G.ss.on ? L.WILD[0] : pick(L.HELLO)); }, 900); this.woofT = 14; if (G.ss.on) this.wildOn(); if (P.mode === 'foot') this.hw.yaw = this.bw.yaw = P.yaw; if (G.s.stats.pals === 1) G.ui.toast(`Husk and Bob follow you now. ${G.input.label('pals')} again for tricks, fetch and favors.`, 'note', 'Husk and Bob');
  }
  /** Puts them at the player's sides. */
  private place(ahead = -.2) { const P = G.player, y = P.mode === 'foot' && ahead > 0 ? P.cy + Math.PI : P.yaw, a = spot(-1.25, ahead, y), b = spot(1.35, ahead + .25, y); if (a.distanceTo(b) < .7) b.copy(spot(-.4, -1.7, y)); this.hw.put(a, y); this.bw.put(b, y); this.dog!.root.position.copy(a); this.bob!.person.root.position.copy(b); this.bob!.cape.fresh = true; this.dy = 0; }
  private warp() { this.place(G.player.speed > 2 || G.player.mode === 'vehicle' ? -3 : -.4); if (G.player.mode === 'vehicle') { this.hw.v = this.bw.v = 8; } }
  private leave() { this.say(pick(L.BYE)); this.woof(); this.bob!.person.play('Idle_Talking_Loop', .2); setTimeout(() => { if (!this.on) return; this.on = false; this.puff(this.hw.p, 12, 'soft'); this.puff(this.bw.p, 14, 'soft', .7); this.dog!.root.visible = false; this.bob!.visible = false; this.quit(); }, 1500); }
  /** Drops whatever Husk was doing. */
  private quit() { this.job = 'heel'; this.jt = 0; this.goal = null; this.again = 0; this.throwT = -1; this.free(); this.where = 'none'; this.ball.visible = false; if (this.dog) { this.dog.bow = this.dog.sniff = 0; if (this.dog.act !== 'standing') this.dog.go('standing'); } }
  private free() { if (this.rb) { G.phys.removeRigidBody(this.rb); this.rb = null; } }

  // ---------------- menus
  prompts(O: { label: string; go: () => void; d: number; key?: 'ride' | 'use' }[]) {
    if (!this.on || this.hidden || !this.dog) return; const P = G.player, ang = (p: THREE.Vector3) => Math.abs(angDiff(P.yaw, Math.atan2(p.x - P.p.x, p.z - P.p.z))), hd = this.hw.p.distanceTo(P.p), bd = this.bw.p.distanceTo(P.p);
    if (this.again > 0 && hd < 2.6) O.push({ label: 'Throw it again', go: () => this.toss(), d: -.6 }); else if (hd < 1.8 && ang(this.hw.p) < 1 && (this.job === 'heel' || this.job === 'stay')) O.push({ label: 'Pet Husk', go: () => void this.withDog(), d: 1.4 + hd * .5 });
    if (bd < 2.1 && ang(this.bw.p) < .9 && !this.faint) O.push({ label: 'Talk to Bob', go: () => void this.talk(), d: 1.3 + bd * .5 });
  }
  private async withDog() {
    const i = await G.ui.choose('Husk', ['Good boy (pet)', 'Fetch', 'Shake a paw', 'Lie down', 'Play dead', 'Speak', 'Sniff something out', this.stay.dog ? 'Come' : 'Stay', 'Never mind']);
    if (i === 0) this.pet(); else if (i === 1) this.toss(); else if (i >= 2 && i <= 4) this.trick((['shake', 'rollover', 'play_dead'] as Act[])[i - 2]); else if (i === 5) { this.woof(Math.random() < .35 ? L.HOWL : 'Woof! Woof! Woof!', 3); this.glad = 3; } else if (i === 6) this.sniff(); else if (i === 7) { this.stay.dog = !this.stay.dog; this.woof('Woof.'); }
  }
  private pet() { const P = G.player; this.quit(); this.job = 'pet'; this.jt = 0; this.glad = 6; if (P.mode === 'foot') P.face(this.hw.p.x, this.hw.p.z); P.person.once('PickUp_Table', undefined, .55); G.snd.dog('whine', .5); const s = G.s.stats; s.pets = (s.pets ?? 0) + 1; }
  private trick(a: Act) { this.quit(); this.job = 'trick'; this.jt = 0; this.dog!.go(a, .55); if (a === 'shake' && G.player.mode === 'foot') G.player.face(this.hw.p.x, this.hw.p.z); }
  /** Follows his nose to the nearest rubber duck that nobody has found yet. */
  private sniff() {
    const P = G.player.p; let b = -1, d = 1e9; DUCKS.forEach(([x, z], i) => { const q = Math.hypot(x - P.x, z - P.z); if (!G.s.found.includes('d' + i) && q < d) { d = q; b = i; } }); if (b < 0) { this.woof('Woof.'); G.ui.toast('All found', 'note'); return; }
    const [x, z, n] = DUCKS[b], r = G.game.ped.find(P.x, P.z, x, z); this.quit(); this.path = [...(r?.p ?? []), [x, z]]; this.pi = 0; this.goal = { x, z, id: 'd' + b, n }; this.job = 'lead'; this.sniffT = 1.3; G.snd.dog('sniff', .8); G.ui.toast(`Husk has a scent. Follow him. About ${Math.max(50, Math.round(d * 3.281 / 50) * 50).toLocaleString()} ft.`, 'note', 'Husk');
  }
  private async talk() {
    const b = this.bob!, U = G.ui, P = G.player, s = G.s; if (P.mode === 'foot') P.face(this.bw.p.x, this.bw.p.z); const tell = (l: string[], a = 'Idle_Talking_Loop') => { b.person.play(a, .25); return U.dialogue(l.map(t => 'them|' + t), 'Bob the Mongoose'); }; this.bt = 1;
    try {
      for (; ;) {
        const i = await U.choose('Bob the Mongoose', ['Hype me up', 'Tell me about your club', 'What is the club called?', 'Where do you get your money?', 'What do you think of S.S.?', this.stay.bob ? 'Come with me' : 'Wait here', 'Bye']);
        if (i === 0) { b.person.once('Dance_Loop', 2.6); G.snd.ui('good'); this.say(pick(['You are the main character! I am a very close second!', 'Look at you! Walking! Breathing! Enrolled!', 'If my club had a hall of fame, you would be in it. It does. You are. Next to me.'])); return; } else if (i === 1) await tell(L.BOAST[(s.stats.bobBoast = (s.stats.bobBoast ?? -1) + 1) % L.BOAST.length]);
        else if (i === 2) { b.blush = 1; const k = this.asked++ % L.NAME.length; await tell(L.NAME[k], 'Idle_No_Loop'); await U.dialogue([pick(['*|Bob studies the sky with great interest.', '*|Bob is the color of a stop sign.', '*|Bob adjusts a mask that does not need adjusting.'])], 'Bob the Mongoose'); }
        else if (i === 3) await tell(L.INCOME[(s.stats.bobCash = (s.stats.bobCash ?? -1) + 1) % L.INCOME.length]); else if (i === 4) await tell(G.ss.on ? ['HE IS RIGHT THERE. ACT NORMAL. WHY ARE YOU NOT SCREAMING?'] : Math.random() < .35 ? [L.CALLSS] : L.FAN[(s.stats.bobFan = (s.stats.bobFan ?? -1) + 1) % L.FAN.length]);
        else { if (i === 5) { this.stay.bob = !this.stay.bob; this.say(this.stay.bob ? 'Guarding this exact spot. Like a president.' : 'The Mongoose moves out.'); } return; }
        b.blush = 0;
      }
    } finally { b.blush = 0; this.bt = 0; b.person.play('Idle_Loop', .3); this.chatT = rnd(20, 40); }
  }

  // ---------------- fetch
  toss() { const P = G.player; if (!this.on || this.throwT >= 0) return; if (P.mode !== 'foot') { G.ui.toast('Get on your feet to throw.', 'note'); return; } this.stay.dog = false; this.quit(); this.where = 'hand'; this.ball.visible = true; this.throwT = 0; P.yaw = P.cy + Math.PI; P.person.once('OverhandThrow', undefined, 1.5); this.dog!.bow = 1; this.glad = 8; }
  private launch() {
    const P = G.player, a = this.ball.position.clone(), f = new V(-Math.sin(P.cy), 0, -Math.cos(P.cy)), up = clamp(.42 - P.cp * .7, .1, .95), sp = 15.5; this.where = 'free'; this.free(); const chest = P.p.clone().setY(P.p.y + 1.35); if (!sees(chest, a)) a.copy(chest);
    const rb = this.rb = G.phys.createRigidBody(G.R.RigidBodyDesc.dynamic().setTranslation(a.x, a.y, a.z).setLinvel(f.x * sp, up * sp, f.z * sp).setAngvel({ x: f.z * 20, y: 0, z: -f.x * 20 }).setLinearDamping(.12).setAngularDamping(1.6).setCcdEnabled(true)); G.phys.createCollider(G.R.ColliderDesc.ball(BALL).setRestitution(.58).setFriction(.9).setDensity(400).setCollisionGroups(grp(64, CG.TERRAIN | CG.BUILD | CG.PROP | CG.CAR)), rb);
    this.dog!.bow = 0; this.job = 'chase'; this.jt = -.18; this.ballT = 0; this.woof('Woof!'); G.snd.foot('jump', .5);
  }
  private balls(dt: number) {
    const b = this.ball, d = this.dog!; if (this.throwT >= 0) { this.throwT += dt; const h = G.player.person.bones, p = h.hand_r.getWorldPosition(new V()), q = h.middle_01_r.getWorldPosition(new V()); b.position.copy(p.lerp(q, .9)); if (this.throwT > .36) { this.throwT = -1; this.launch(); } return; }
    if (this.where === 'mouth') { d.mouth.getWorldPosition(b.position); d.mouth.getWorldQuaternion(b.quaternion); }
    else if (this.where === 'free' && this.rb) { const t = this.rb.translation(), q = this.rb.rotation(); b.position.set(t.x, t.y, t.z); b.quaternion.set(q.x, q.y, q.z, q.w); if (G.world.ready(t.x, t.z)) { const y = G.world.T.at(t.x, t.z); if (t.y < y - .6) { this.rb.setTranslation({ x: t.x, y: y + .1, z: t.z }, true); this.rb.setLinvel({ x: 0, y: 0, z: 0 }, true); } } if (this.again > 0 && (this.again -= dt) <= 0) { this.free(); this.where = 'none'; b.visible = false; } }
  }

  // ---------------- every frame
  update(dt: number) {
    if (G.input.consume('pals')) void this.call(); for (const b of this.bits) if (b.t < b.T) { b.t += dt; const k = clamp(b.t / b.T, 0, 1); b.s.visible = b.t > 0 && k < 1; b.s.position.addScaledVector(b.v, dt); if (b.s.material.map === this.tex.soft) b.v.multiplyScalar(Math.exp(-3 * dt)); b.s.scale.setScalar(b.r * (b.s.material.map === this.tex.heart ? Math.min(1, k * 6) : .5 + k)); b.s.material.opacity = b.o * (1 - k * k); }
    const d = this.dog, b = this.bob; if (!this.on || !d || !b) return; const away = G.ss.flying || G.mog.on || G.chess.rage.on || G.player.mode === 'busy' && G.player.col.isEnabled() === false && G.ss.flying;
    if (G.ss.flying && !this.flyWas) { this.say(L.LEFT); this.flyT = 1.6; } this.flyWas = G.ss.flying; if (this.flyT > 0) this.flyT -= dt;
    const hide = away && !(G.ss.flying && this.flyT > 0); if (hide !== this.hidden) { this.hidden = hide; d.root.visible = !hide; b.visible = !hide; if (hide) this.quit(); else { trail.length = 0; leaveTrail(); this.warp(); if (G.s.stats.flights !== this.flights) { this.flights = G.s.stats.flights ?? 0; setTimeout(() => this.say(pick(L.BACK)), 900); } } } this.flights ??= G.s.stats.flights ?? 0; if (hide) return;
    if (leaveTrail()) { if (!this.stay.dog || !this.stay.bob) { this.quit(); this.stay = { dog: false, bob: false }; this.warp(); } }
    this.balls(dt); this.husk(dt, d); this.mongoose(dt, b); this.hw.apart(this.bw.p, .75); this.bw.apart(this.hw.p, .75); if (this.job !== 'pet') this.hw.apart(G.player.p, .62); this.bw.apart(G.player.p, .7); for (const n of G.crowd.list) if (n.on && Math.abs(n.x - this.bw.p.x) < 1 && Math.abs(n.z - this.bw.p.z) < 1) this.bw.apart(n, .6); G.crowd.positions.push(this.hw.p.x, this.hw.p.z, this.bw.p.x, this.bw.p.z);
  }
  private flyT = 0; private flights: number | undefined;
  /** Where somebody belongs while the player moves, or null when he may stay where he is. */
  private heel(w: Walker, side: number, ahead: number, near: number, far: number): THREE.Vector3 | null {
    const P = G.player, veh = P.mode === 'vehicle', sp = veh ? Math.abs(G.veh.cur?.speed ?? 0) : P.speed, yaw = veh ? G.veh.cur?.yaw ?? P.yaw : P.yaw, d = Math.hypot(w.p.x - P.p.x, w.p.z - P.p.z); if (sp < .5 && d < far && d > near && Math.abs(w.p.y - P.p.y) < 1.2) return null; const s = side * (veh ? 1.7 : 1), a = ahead + (sp > .5 ? sp * .16 : 0);
    const t = new V(P.p.x - Math.cos(yaw) * s + Math.sin(yaw) * a, P.p.y, P.p.z + Math.sin(yaw) * s + Math.cos(yaw) * a), eye = P.p.clone().setY(P.p.y + .9); if (sp < .5 && d >= far) { const q = w.p.clone().sub(P.p).setY(0).normalize().multiplyScalar((near + far) / 2).add(P.p); return q; } if (!sees(eye, t.clone().setY(t.y + .9)) || floorAt(t.x, t.y, t.z, 1, 2) === null) return P.p.clone().addScaledVector(new V(Math.sin(yaw), 0, Math.cos(yaw)), -1); return t;
  }
  private husk(dt: number, d: DogBody) {
    const w = this.hw, P = G.player, sp = P.mode === 'vehicle' ? Math.abs(G.veh.cur?.speed ?? 0) : P.speed, top = Math.max(9.5, sp + 3.5), head = P.person.bones.Head.getWorldPosition(new V()); this.jt += dt; d.lookAt = null; d.sniff = 0; if (this.sniffT > 0) this.sniffT -= dt; let want: Act = 'standing'; const ballP = this.ball.position;
    if (this.job === 'heel' && this.stay.dog) { w.go(dt, w.p, 0); w.face(P.p.x, P.p.z, dt, 3); want = 'sitting'; d.lookAt = w.p.distanceTo(P.p) < 12 ? head : null; }
    else if (this.job === 'heel') {
      const t = this.heel(w, -1.15, .35, .75, 2.6); if (t) { w.go(dt, t, top, .25); this.idle = 0; } else { w.go(dt, w.p, 0); this.idle += dt; } if (w.behind(dt) && !this.inView(w.p)) { const q = spot(-.9, P.mode === 'vehicle' ? -5 : -2.6, P.cy + Math.PI); w.put(q, P.yaw); w.v = sp; }
      if (w.v < .3) { d.lookAt = head; if (this.idle > 1 && this.idle < 1.1 + dt) this.glad = Math.max(this.glad, 1); if (this.idle > .6) w.face(P.p.x, P.p.z, dt, 2.2); const play = this.throwT >= 0; if (play) { this.idle = .7; d.bow = 1; d.lookAt = ballP; } if (this.idle > 2.4) want = 'sitting'; if (this.idle > 24 && this.idle < 27) { want = 'standing'; d.sniff = 1; d.lookAt = null; } else if (this.idle > 33 && this.idle < 35) { want = 'standing'; d.bow = 1; } else { if (!play) d.bow = 0; if (this.idle > 36) this.idle = 2.5; } } else d.bow = 0;
      const bad = G.crowd.list.find(n => n.on && n.actor === 'villain' && Math.hypot(n.x - w.p.x, n.z - w.p.z) < 9); if (bad) { w.face(bad.x, bad.z, dt, 7); want = 'standing'; if (this.woofT > 3) this.woof('WOOF! WOOF!', 2), this.woofT = 2.4; } if ((this.woofT -= dt) < 0) { if (G.s.hour > 21 && Math.random() < .4) this.woof(L.HOWL); else this.woof(); }
    } else if (this.job === 'chase') {
      this.ballT += dt; const v = this.rb?.linvel() ?? { x: 0, y: 0, z: 0 }, f = Math.hypot(v.x, v.z), l = new V(ballP.x - w.p.x, 0, ballP.z - w.p.z).length(), lead = Math.min(.5, l / 12), to = new V(ballP.x + v.x * lead, w.p.y, ballP.z + v.z * lead); d.lookAt = ballP; if (this.jt > 0) w.go(dt, to, 10.5, .05, false); else w.face(ballP.x, ballP.z, dt, 8); const low = ballP.y - w.p.y;
      if (l < .62 && low < .55 && f < 5.5) { this.job = 'grab'; this.jt = 0; } else if (l < .95 && low > .4 && low < 1.15 && v.y < 0 && this.ballT > .5) { this.hop = 1; this.mouthful(); this.woofT = 9; this.glad = 8; G.ui.toast('Caught it in the air. Good boy.', 'note', 'Husk'); } else if (this.ballT > 13 || w.lost > 2.5 && this.ballT > 4 || ballP.y < w.p.y - 8) { if (!this.inView(w.p) || this.ballT > 18) this.mouthful(); }
    } else if (this.job === 'grab') { w.go(dt, new V(ballP.x - Math.sin(w.yaw) * .42, w.p.y, ballP.z - Math.cos(w.yaw) * .42), 1.6, .04, false); w.face(ballP.x, ballP.z, dt, 9); d.sniff = 1; if (this.jt > .52) this.mouthful(); }
    else if (this.job === 'bring') {
      const f = new V(Math.sin(P.yaw), 0, Math.cos(P.yaw)), t = P.p.clone().addScaledVector(f, 1.05), l = w.go(dt, P.speed > 1 || !sees(P.p.clone().setY(P.p.y + .8), t.clone().setY(P.p.y + .8)) ? P.p : t, 7.5, .2); if (w.behind(dt) && !this.inView(w.p)) w.put(spot(.5, -2.4, P.cy + Math.PI), P.yaw); d.lookAt = w.v < 1 ? head : null;
      if (w.p.distanceTo(P.p) < 1.6 && (l < .35 || w.v < .4) && P.speed < 1.2) { const m = d.mouth.getWorldPosition(new V()); this.free(); const rb = this.rb = G.phys.createRigidBody(G.R.RigidBodyDesc.dynamic().setTranslation(m.x, m.y, m.z).setLinvel(Math.sin(w.yaw) * .5, .2, Math.cos(w.yaw) * .5).setLinearDamping(.6).setAngularDamping(3)); G.phys.createCollider(G.R.ColliderDesc.ball(BALL).setRestitution(.35).setFriction(1).setDensity(400).setCollisionGroups(grp(64, CG.TERRAIN | CG.BUILD | CG.PROP)), rb); this.where = 'free'; this.again = 14; this.job = 'heel'; this.idle = 1; this.glad = 7; this.woof('Woof!'); const s = G.s.stats; s.fetch = (s.fetch ?? 0) + 1; }
    } else if (this.job === 'pet') { const a = Math.atan2(w.p.x - P.p.x, w.p.z - P.p.z), t = new V(P.p.x + Math.sin(a) * .85, P.p.y, P.p.z + Math.cos(a) * .85); w.go(dt, t, 2.5, .08, false); w.face(P.p.x, P.p.z, dt, 8); want = 'sitting'; d.lookAt = head; if (this.jt > .7 && this.jt - dt <= .7) this.puff(this.dog!.at('head').add(new V(0, .15, 0)), 6, 'heart', .16); if (this.jt > 3.4 || P.speed > 1) { this.job = 'heel'; this.idle = 3; } }
    else if (this.job === 'trick') { w.go(dt, w.p, 0); want = d.act; if (this.jt < .6) w.face(P.p.x, P.p.z, dt, 8); const l = d.length(d.act), k = d.act === 'shake'; if (k) d.lookAt = head; if (k && this.jt > 1.1 && this.jt - dt <= 1.1) G.player.person.once('Interact', 1.3, 1.1); if (this.jt > l - .3 || P.speed > 1.6 && this.jt > 1) { this.job = 'heel'; this.idle = 3; want = 'sitting'; this.woof('Woof!'); this.glad = 5; } }
    else if (this.job === 'lead') this.leadOn(dt, d, w, sp);
    if (this.job !== 'trick' && d.act !== want && !(want === 'standing' && d.act === 'standing')) d.go(want, want === 'sitting' ? .55 : .3); if (w.v > .5 && d.act !== 'standing') d.go('standing', .22);
    // body
    d.speed = w.v; this.glad = Math.max(0, this.glad - dt); d.wag = this.glad > 0 ? 1 : w.v > 4 ? .25 : this.job === 'heel' && w.v < .3 ? .55 : .4; this.jaw = Math.max(0, this.jaw - dt); this.pant = clamp(this.pant + (w.v > 5 ? dt * .2 : -dt * .06), 0, 1); d.jaw = this.where === 'mouth' ? .2 : this.jaw > 1 ? .34 : this.jaw > 0 ? .5 * Math.abs(Math.sin(this.jaw * 12)) : w.v < 2 ? this.pant * (.2 + .08 * Math.sin(G.t * 19)) : .05;
    if (this.pant > .35 && w.v < 2 && this.jaw <= 0 && this.where !== 'mouth') { if ((this.pantT -= dt) < 0) { this.pantT = 2.1; G.snd.dog('pant', this.pant / (1 + w.p.distanceTo(P.p) * .25)); } } this.hop = Math.max(0, this.hop - dt * 2.2); d.air = Math.sin(this.hop * Math.PI); const R = d.root; this.tilt = lerp(this.tilt, d.act === 'standing' ? w.slope(.3) : 0, damp(8, dt)); this.dy = this.hop ? Math.sin(this.hop * Math.PI) * .5 : 0;
    R.position.copy(w.p); R.position.y += this.dy; R.rotation.set(this.tilt - d.air * .35, w.yaw, 0); R.visible = !this.inLens(w.p, .65, .55); const cd = G.cam.position.distanceTo(w.p); d.furMesh.visible = cd < (G.set.quality === 'low' ? 5 : 16); if (cd < 90) d.update(dt); if (d.steps !== this.steps) { this.steps = d.steps; if (cd < 14 && w.v > 1) G.snd.foot('grass', .16); }
  }
  private mouthful() { this.free(); this.where = 'mouth'; this.job = 'bring'; this.jt = 0; G.snd.dog('sniff', .4); }
  /** Runs ahead along the paths, waits for the player, and sits down at the find. */
  private leadOn(dt: number, d: DogBody, w: Walker, sp: number) {
    const g = this.goal!, P = G.player.p, home = Math.hypot(g.x - P.x, g.z - P.z), wait = w.p.distanceTo(P) > 9; if (G.s.found.includes(g.id)) { this.job = 'heel'; this.goal = null; this.glad = 8; this.woof('Woof! Woof!', 2); return; } while (this.pi < this.path.length - 1 && Math.hypot(this.path[this.pi][0] - w.p.x, this.path[this.pi][1] - w.p.z) < 1.6) this.pi++;
    if (Math.hypot(g.x - w.p.x, g.z - w.p.z) < 1.5) { d.lookAt = null; w.go(dt, w.p, 0); w.face(g.x, g.z, dt); d.sniff = home > 6 ? 0 : 1; this.glad = 2; if ((this.woofT -= dt) < 0) { this.woof('Woof!'); this.woofT = 3.2; } return; }
    if (this.sniffT > 0) { d.sniff = 1; w.go(dt, w.p, 0); return; } if (wait) { w.go(dt, w.p, 0); w.face(P.x, P.z, dt); d.lookAt = G.player.person.bones.Head.getWorldPosition(new V()); if ((this.woofT -= dt) < 0 || this.woofT > 5) { this.woof('Woof!'); this.woofT = 3.5; } if (w.p.distanceTo(P) > 45) w.put(spot(-1, 1.5, G.player.yaw), G.player.yaw); return; }
    const next = this.path[this.pi]; w.go(dt, new V(next[0], w.p.y, next[1]), Math.max(3.2, sp + 1.2), .3, false); if (w.lost > 2) { w.lost = 0; this.pi = Math.min(this.pi + 1, this.path.length - 1); }
  }
  /** The camera is so close that it would look into somebody, as on narrow stairs. */
  private inLens(p: THREE.Vector3, h: number, r = .75) { const c = G.cam.position; return Math.hypot(c.x - p.x, c.z - p.z) < r && c.y > p.y - .2 && c.y < p.y + h + .25; }
  private inView(p: THREE.Vector3) { const q = p.clone().setY(p.y + .6).project(G.cam); return q.z < 1 && Math.abs(q.x) < 1.1 && Math.abs(q.y) < 1.1 && sees(G.cam.position.clone(), p.clone().setY(p.y + .6)); }

  private fan: THREE.Vector3 | null = null; private fanOk = false;
  /** A place at S.S.'s side, out of the way of whoever is talking to him. */
  private beside(s: THREE.Vector3, me: THREE.Vector3) { const d = G.player.p.clone().sub(s).setY(0).normalize(); if (!this.fan || this.fan.dot(d) > .75) { this.fan = new V(d.z, 0, -d.x); if (this.fan.dot(me.clone().sub(s)) < 0) this.fan.negate(); } const q = this.fan.clone().multiplyScalar(1.85).add(s); q.y = me.y; return q; }
  private wildOn() { this.fan = null; this.wild = 1; this.wildT = 0; this.bark = .3; this.faint = 0; this.wonT = false; }
  private mongoose(dt: number, b: BobBody) {
    const w = this.bw, P = G.player, p = b.person, S = G.ss, sp = P.mode === 'vehicle' ? Math.abs(G.veh.cur?.speed ?? 0) : P.speed, top = Math.max(8.2, sp + 3); let anim = '', rate = 1, hop = 0, eyes: THREE.Vector3 | null = null; const head = P.person.bones.Head.getWorldPosition(new V());
    if (S.on !== this.ssWas) { this.ssWas = S.on; if (S.on) this.wildOn(); else if (this.wild) { this.wild = 0; this.faint = 0; p.release(); if (!S.flying) this.say(pick(L.GONE)); } }
    const landed = S.on && !S.flying && S.hero && Math.abs(S.p.y - w.p.y) < 3, quiet = G.game.scene; if (this.wild && S.hero) eyes = S.hero.root.position.clone().setY(S.hero.root.position.y + 1.7);
    if (this.wild && landed && !quiet && !this.stay.bob) {
      this.wildT += dt; const T = this.wildT, ds = Math.hypot(S.p.x - w.p.x, S.p.z - w.p.z); if ((this.bark -= dt) < 0 && !this.faint) { this.bark = T < 11 ? 1.7 : rnd(7, 13); this.say(pick(T < 11 ? L.WILD : L.STARE)); }
      if (this.faint > 0) { const f0 = this.faint; this.faint -= dt; w.go(dt, w.p, 0); if (f0 > 2.2 && this.faint <= 2.2) p.once('LayToIdle', undefined, .9); if (this.faint <= 0) { this.faint = 0; this.say(pick(L.WOKE)); this.hopT = 2.4; this.bark = 4; } }
      else if (T < 8.5) { const a = Math.atan2(w.p.x - S.p.x, w.p.z - S.p.z) + .8, r = 2.5; w.go(dt, new V(S.p.x + Math.sin(a) * r, S.p.y, S.p.z + Math.cos(a) * r), 5.6, .02, false); hop = ds < 4 && w.v > 2 ? Math.abs(Math.sin(T * 5.2)) * .16 : 0; }
      else if (this.beside(S.p, w.p).distanceTo(w.p) > (this.fanOk ? 1.3 : .4) && !(T > 20 && P.p.distanceTo(S.p) > 10)) { this.fanOk = false; w.go(dt, this.beside(S.p, w.p), 6, .15, false); }
      else if (P.p.distanceTo(S.p) > 10 && T > 20) { const t = this.heel(w, 1.35, -.35, 1, 3.2); w.go(dt, t ?? w.p, t ? top : 0, .25); }
      else { this.fanOk = true; w.go(dt, w.p, 0); w.face(S.p.x, S.p.z, dt, 8); if (!this.wonT && T > 11.5) { this.wonT = true; G.ui.bark(S.hero!.root, pick(L.NOTICED)); G.snd.voice(.62, 9); setTimeout(() => { if (this.on && this.wild && !G.game.scene) { p.once('Death01', undefined, 1.15, true); this.faint = 5.2; this.say('...'); } }, 1100); } else { anim = T % 16 < 5 ? 'Dance_Loop' : 'Idle_Talking_Loop'; rate = 1.15; if (T < 12 || T % 9 < 1.6) this.hopT = Math.max(this.hopT, .1); } }
    } else if (this.wild && !this.stay.bob) { w.go(dt, w.p, 0); w.face(S.p.x, S.p.z, dt, 6); anim = 'Dance_Loop'; rate = 1.3; hop = Math.abs(Math.sin(G.t * 7)) * .14; }
    else if (this.stay.bob) { w.go(dt, w.p, 0); w.face(P.p.x, P.p.z, dt, 2); anim = 'Idle_FoldArms_Loop'; eyes = head; }
    else if (this.bt) { w.go(dt, w.p, 0); w.face(P.p.x, P.p.z, dt, 7); anim = p.cur; eyes = b.blush ? w.p.clone().add(new V(Math.sin(w.yaw + 1) * 2, 2.6, Math.cos(w.yaw + 1) * 2)) : head; }
    else {
      const t = this.heel(w, 1.35, -.35, 1, 3.2); if (t) { w.go(dt, t, top, .25); this.arms = 0; } else { w.go(dt, w.p, 0); this.arms += dt; if (w.p.distanceTo(P.p) < 5) { eyes = head; if (this.arms > .5) w.face(P.p.x, P.p.z, dt, 2); } } if (w.behind(dt) && !this.inView(w.p)) { w.put(spot(1.1, P.mode === 'vehicle' ? -6 : -3, P.cy + Math.PI), P.yaw); w.v = sp; b.cape.fresh = true; } anim = this.arms > 7 && this.arms % 24 < 15 ? 'Idle_FoldArms_Loop' : 'Idle_Loop'; this.chatter(dt, sp);
    }
    if (this.hopT > 0) { this.hopT -= dt; hop = Math.max(hop, Math.abs(Math.sin(this.hopT * 8)) * .22); }
    const v = w.v; if (v > .25) { if (v < 2) p.play('Walk_Loop', .2, v / 1.35); else if (v < 5) p.play('Jog_Fwd_Loop', .18, v / 3.3); else p.play('Sprint_Loop', .18, clamp(v / 6.4, .8, 2.1)); } else p.play(anim && anim !== 'Walk_Loop' && !/Jog|Sprint/.test(anim) ? anim : 'Idle_Loop', .3, rate);
    const R = p.root; R.position.copy(w.p); R.position.y += hop; R.rotation.set(0, w.yaw, 0); const cd = G.cam.position.distanceTo(w.p); p.setLod(cd > 26 ? 1 : 0); const near = this.inLens(w.p, 1.75); if (b.visible === near) b.visible = !near; if (cd > 90 || near) return; p.update(dt); R.updateWorldMatrix(true, true); this.gaze(p.bones, this.faint ? null : eyes, w.yaw, dt); const rain = G.world.sky.cur.rain * 2.2, i = .7 + rain; b.floor = w.p.y; if (hop > .05) b.gust.y += dt * 8; b.update(dt, new V(Math.sin(G.t * .31) * i, 0, Math.cos(G.t * .23) * i), cd, this.ahead(w.p));
  }
  /** Roughly in front of the camera. */
  private ahead(p: THREE.Vector3) { const e = G.cam.matrixWorld.elements, x = p.x - G.cam.position.x, z = p.z - G.cam.position.z; return -(e[8] * x + e[10] * z) > -2; }
  /** Turns the head towards something, within reason. */
  private gaze(B: Record<string, THREE.Object3D>, at: THREE.Vector3 | null, yaw: number, dt: number) {
    let y = 0, x = 0; if (at) { const d = at.clone().sub(B.Head.getWorldPosition(new V())); y = angDiff(yaw, Math.atan2(d.x, d.z)); if (Math.abs(y) > 1.9) y = 0; y = clamp(y, -1, 1); x = clamp(-Math.atan2(d.y, Math.hypot(d.x, d.z)), -.6, .5); } const k = damp(6, dt); this.look.x += (y - this.look.x) * k; this.look.y += (x - this.look.y) * k; if (Math.abs(this.look.x) + Math.abs(this.look.y) < .01) return; const r = new Q().setFromAxisAngle(new V(0, 1, 0), yaw), ri = r.clone().invert(); for (const [n, f] of [['neck_01', .4], ['Head', .6]] as const) turnWorld(B[n], r.clone().multiply(new Q().setFromEuler(new THREE.Euler(this.look.y * f, this.look.x * f, 0, 'YXZ'))).multiply(ri));
  }
  /** Small talk, and help he offers without being asked. */
  private chatter(dt: number, sp: number) {
    const P = G.player, s = G.s, g = G.game; if (g.scene || G.ui.blocking) return; if ((this.petT -= dt) < 0) { this.petT = rnd(40, 80); const n = G.crowd.list.find(q => q.on && !q.actor && !q.p.busy && Math.hypot(q.x - this.hw.p.x, q.z - this.hw.p.z) < 5); if (n) G.crowd.bark(n, pick(L.PETS)); }
    if ((this.chatT -= dt) > 0) return;
    this.say(pick(P.mode === 'vehicle' && sp > 4 ? L.RIDE : G.world.sky.cur.rain > .3 && Math.random() < .5 ? L.RAIN : (s.hour > 21 || s.hour < 5) && Math.random() < .5 ? L.NIGHT : L.CHAT));
  }
}
