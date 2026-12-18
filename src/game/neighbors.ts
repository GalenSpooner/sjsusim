/** U District neighbors: four people living on The Ave, each with a name, a personality and a small story that moves on when you help. Helping is optional and never the joke.
 * They are not part of the crowd, so nothing can knock them over, pick them up or run them over. Local to each player; progress is saved (stats n:<id>).
 * Things to bring come from windows along The Ave (food, coffee, a guitar string, a blanket) and go in your bag (bag in the save). */
import * as THREE from 'three';
import { G } from '../core/ctx'; import { small } from '../core/small';
import { Person, type Look } from '../npc/chars';
import { usd } from './econ';
import type { Prompt } from './game';
import { Walker } from '../npc/critter';
import { Walker as Feet } from '../pals/walker';
import { handsAt } from '../vehicles/ride';
import { Build, kiosk, type Goods } from '../world/stand';

type Item = 'food' | 'coffee' | 'string' | 'blanket' | 'flyer' | 'cat';
const NAMES: Record<Item, string> = { food: 'a teriyaki plate', coffee: 'a coffee', string: 'a guitar string', blanket: 'a wool blanket', flyer: 'a job flyer', cat: 'Pickles the cat' };
/** Windows along The Ave that sell what the neighbors need. */
const VENDORS: { n: string; x: number; z: number; item: Item; price: number }[] = [
  { n: 'Teri-Yaki Shack', x: -560.6, z: -267, item: 'food', price: 6 }, { n: 'Bean There Coffee', x: -580.6, z: -112, item: 'coffee', price: 4 },
  { n: 'Strum & Drang Music', x: -578.2, z: -316.3, item: 'string', price: 8 }, { n: 'Goodwill Hunting Thrift', x: -560.5, z: -235.5, item: 'blanket', price: 15 },
];
/** How each stall looks, by what it sells. */
const LOOKS: Record<string, { sub: string; color: string; goods: Goods }> = { food: { sub: 'Teriyaki plate $6 · rice · yes, more sauce', color: '#a8322a', goods: 'food' }, coffee: { sub: 'Drip $4 · oat milk · regret', color: '#4a3426', goods: 'coffee' }, string: { sub: 'Strings $8 · picks · no Wonderwall', color: '#2b4a7a', goods: 'string' }, blanket: { sub: 'Wool $15 · hats · one boot', color: '#3a6a4a', goods: 'blanket' } };
interface Step { need: Item; ask: string; thanks: string }
interface Who { id: string; n: string; about: string; look: Look; x: number; z: number; yaw: number; anim: string; steps: Step[]; done: string; idle: string[] }
const PEOPLE: Who[] = [
  { id: 'earl', n: 'Earl Whitaker', about: 'Army veteran. Does the crossword in pen.', look: { shape: 'm1', outfit: 1, hair: 4, skin: 5, tint: '#5a6648', pant: '#3a3a3a', hairTint: '#bdbdbd', h: .98 }, x: -562, z: -281, yaw: -Math.PI / 2, anim: 'Idle_Loop',
    steps: [{ need: 'food', ask: 'Haven’t eaten since yesterday. The teriyaki window up the block smells like a war crime, in a good way.', thanks: 'Now that is a plate. Thank you, friend.' }, { need: 'blanket', ask: 'Nights are getting cold. The thrift window sells blankets. Wool, if they have it.', thanks: 'Wool. You remembered. I’ll sleep tonight.' }],
    done: 'Seventeen across: “campus bird with a grudge.” Five letters. GOOSE. Watch your wallet around them.', idle: ['Nine down is “Husky.” It is always Husky.', 'Morning.', 'Pen, never pencil.'] },
  { id: 'dolores', n: 'Dolores Pham', about: 'Retired schoolteacher. Misses her cat.', look: { shape: 'f1', outfit: 2, hair: 1, skin: 2, tint: '#8a4a6a', pant: '#3b3b4a', hairTint: '#9a9a9a', h: .95 }, x: -577.8, z: -244, yaw: Math.PI / 2, anim: 'Idle_FoldArms_Loop',
    steps: [{ need: 'cat', ask: 'Have you seen Pickles? Orange, bossy, answers to nothing. Last seen near the bus stop at the Ave and 45th.', thanks: 'Pickles! You absolute menace. Thank you, thank you.' }, { need: 'food', ask: 'She’s hungry, and frankly so am I. The teriyaki window does a plate big enough for two.', thanks: 'She ate the chicken. I got the rice. Fair.' }],
    done: 'Thirty years teaching fourth grade. You’d have been the one passing notes. In a good way.', idle: ['Pickles says hello. She does not.', 'Don’t run on the sidewalk.', 'Good morning, dear.'] },
  { id: 'ray', n: 'Ray Castillo', about: 'Street musician. Knows every song but one.', look: { shape: 'm0', outfit: 3, hair: 2, skin: 3, tint: '#a8452f', pant: '#2c3e5a', hairTint: '#1d1a18', h: 1 }, x: -561.7, z: -338, yaw: -Math.PI / 2, anim: 'Idle_Loop',
    steps: [{ need: 'string', ask: 'Snapped my G string mid-song. Don’t laugh. Strum & Drang across the street sells them.', thanks: 'There she is. In tune and everything.' }, { need: 'coffee', ask: 'One more favour: a coffee. Bean There, down by 42nd. Musicians run on it.', thanks: 'Ahh. Okay. Now I can play the fast ones.' }],
    done: 'Here, this one is for you. (He plays something that sounds like rain on The Ave.)', idle: ['Request? Anything but Wonderwall.', 'Tips appreciated, smiles accepted.', 'This next one is about the bus.'] },
  { id: 'kim', n: 'Kim Osei', about: 'Line cook between kitchens.', look: { shape: 'f0', outfit: 0, hair: 3, skin: 4, tint: '#3a6a8a', pant: '#2a2a2a', hairTint: '#141414', h: 1.01 }, x: -579.6, z: -89.5, yaw: Math.PI / 2, anim: 'Idle_TalkingPhone_Loop',
    steps: [{ need: 'coffee', ask: 'Fifteen years on a line, and now I can’t get a callback. A coffee would help me think. Bean There is right there.', thanks: 'Okay. Okay. Thinking now.' }, { need: 'flyer', ask: 'Pagliacheese Pizza is hiring, I heard. Could you grab me a flyer from their sign? I don’t want to look desperate.', thanks: 'Interview’s tomorrow. Don’t jinx it.' }],
    done: 'Got the job. Back of house at Pagliacheese. If your pizza comes out perfect, that was me.', idle: ['Mise en place, always.', 'Behind!', 'Hot pan, hot pan.'] },
];

export class Neighbors {
  private ps = new Map<string, Person>(); private cat?: THREE.Group; private puss?: Walker; private catOn = false; private strolls = new Map<string, { f: Feet; to: THREE.Vector3; next: number; home: boolean }>(); private props: THREE.Object3D[] = [];
  private get bag() { return (G.s.bag ??= []) as Item[]; }
  private step(id: string) { return G.s.stats['n:' + id] ?? 0; }
  async init() {
    const all = await Promise.all(PEOPLE.map(w => Person.make(w.look)));
    PEOPLE.forEach((w, i) => { const p = all[i], y = G.world.T.at(w.x, w.z); p.root.position.set(w.x, y, w.z); p.root.rotation.y = w.yaw; p.play(w.anim, .1); G.scene.add(p.root); this.ps.set(w.id, p); const pk = pack(w.id); pk.position.set(w.x + Math.sin(w.yaw + 1.2) * .8, y, w.z + Math.cos(w.yaw + 1.2) * .8); G.scene.add(pk); small(pk, 1); this.props.push(pk); });
    for (const v of VENDORS) { const s = kiosk({ name: v.n, ...LOOKS[v.item as Goods] }); s.position.set(v.x, G.world.T.at(v.x, v.z), v.z); s.rotation.y = v.x > -570 ? -Math.PI / 2 : Math.PI / 2; G.scene.add(s); this.props.push(s); }
    this.puss = new Walker('cat'); this.puss.sit = 1; this.cat = this.puss.root; this.cat.visible = false; G.scene.add(this.cat); this.placeCat();
    // Kim works at the pizza place once her story is done
    for (const w of PEOPLE) { const f = new Feet(.32, 1), q = this.ps.get(w.id)!.root.position; f.put(q, w.yaw); this.strolls.set(w.id, { f, to: q.clone(), next: 12 + Math.random() * 25, home: true }); }
    if (this.step('kim') >= 2) this.hire(); if (this.step('ray') >= 2) this.busk();
  }
  private placeCat() { const lost = this.step('dolores') === 0 && !this.bag.includes('cat'); this.cat!.visible = lost || this.catOn; if (lost) { this.cat!.position.set(-590, G.world.T.at(-590, -372), -372); this.cat!.rotation.y = 1; } }
  private hire() { const p = this.ps.get('kim')!; const x = -579.9, z = -65; p.root.position.set(x, G.world.T.at(x, z), z); p.root.rotation.y = Math.PI / 2; this.strolls.delete('kim'); p.play('Idle_FoldArms_Loop', .2); }
  update(dt: number) {
    const pl = G.player.p; for (const [id, p] of this.ps) { const d = p.root.position.distanceTo(pl); if (d > 90) continue; this.stroll(id, p, d, dt); p.update(dt); if (id === 'ray' && this.gtr) { if (d < 45) strum(p, this.gtr, G.t); if (d < 16 && (this.song -= dt) < 0) { this.song = .225; const n = this.bar++, C = [[0, 4, 7, 12], [-3, 0, 4, 9], [-7, -3, 0, 5], [-5, -1, 2, 7]][Math.floor(n / 8) % 4], k = [0, 2, 3, 1, 2, 3, 2, 1][n % 8]; if (n % 16 !== 15) G.snd.pluck(220 * 2 ** (C[k] / 12), d); } } if (d < 6 && Math.random() < dt * .04) { const w = PEOPLE.find(q => q.id === id)!; G.ui.bark(p.root, w.idle[Math.floor(Math.random() * w.idle.length)]); } }
    // Pickles follows at your heels once picked up
    if (this.cat?.visible && this.puss && Math.hypot(pl.x - this.cat.position.x, pl.z - this.cat.position.z) < 60) this.puss.update(dt);
    if (this.catOn && this.cat && this.puss) { this.puss.speed = 0; const c = this.cat.position, dx = pl.x - c.x, dz = pl.z - c.z, d = Math.hypot(dx, dz); if (d > 1.2) { const s = Math.min(d - 1.2, (d > 6 ? 9 : 4) * dt); c.x += dx / d * s; c.z += dz / d * s; this.puss.speed = s / Math.max(dt, .001); this.cat.rotation.y = Math.atan2(dx, dz); } if (d > 30) c.set(pl.x, pl.y, pl.z); c.y = G.world.T.at(c.x, c.z); this.puss.sit = d > 1.3 ? 0 : 1; }
  }
  /** Everybody takes a short walk along their stretch of sidewalk now and then, and stops to face you when you come up. They only set off once the street around them is loaded, because the walker feels for walls. */
  private stroll(id: string, p: Person, d: number, dt: number) {
    const s = this.strolls.get(id), w = PEOPLE.find(q => q.id === id)!; if (!s || d > 60 || !G.world.ready(w.x, w.z) || p.busy) return; const f = s.f, r = p.root, idle = id === 'ray' && this.gtr ? 'Idle_Loop' : w.anim;
    if (d < 4 || G.ui.blocking && d < 8) { f.v = 0; f.face(G.player.p.x, G.player.p.z, dt); r.rotation.y = f.yaw; p.play(idle, .25); return; }
    if ((s.next -= dt) < 0) { s.home = !s.home; s.next = s.home ? 30 + Math.random() * 40 : 14 + Math.random() * 12; s.to.set(w.x, f.p.y, w.z + (s.home ? 0 : (Math.random() < .5 ? -1 : 1) * (5 + Math.random() * 6))); }
    const left = f.go(dt, s.to, 1.15, .25, false); if (f.lost > 1.5) { s.next = 0; f.lost = 0; } if (left < .4 && s.home) f.yaw += Math.atan2(Math.sin(w.yaw - f.yaw), Math.cos(w.yaw - f.yaw)) * Math.min(1, dt * 4); r.position.copy(f.p); r.rotation.y = f.yaw; p.play(f.v > .25 ? 'Walk_Loop' : idle, .25, f.v > .25 ? f.v / 1.35 : 1);
  }
  private gtr?: THREE.Object3D; private song = 0; private bar = 0;
  /** Ray plays for the street once his story is done: the guitar moves from its stand to his hands. */
  private busk() { const i = PEOPLE.findIndex(w => w.id === 'ray'); if (this.gtr) return; const old = this.props[i], q = old.position.clone(), yaw = old.rotation.y; old.removeFromParent(); const pk = pack('rayplain'); pk.position.copy(q); pk.rotation.y = yaw; G.scene.add(pk); this.props[i] = pk; this.gtr = guitar(); G.scene.add(this.gtr); this.strolls.delete('ray'); }
  /** Tuning by ear: each string plays the right note, then Ray's, and you say which way to turn the peg. */
  private async tune(): Promise<boolean> {
    let ok = 0; const S = [['E', 329.6], ['B', 246.9], ['G', 196]] as const; for (const [n, hz] of S) {
      let off = (Math.random() < .5 ? -1 : 1) * (1.3 + Math.random()); for (let go = 0; go < 4; go++) {
        G.snd.roy('note', hz); setTimeout(() => G.snd.roy('note', hz * 2 ** (off / 12)), 650);
        const i = await G.ui.dialogue([`them|${go ? 'And now?' : `Here’s the ${n} off my tuner… and here’s mine. Which way?`}`], 'Ray Castillo', ['Too low: tighten it', 'Too high: loosen it', 'Play them again'], 'First note is right. Second is the string.');
        if (i < 0) return false; if (i === 2) { go--; continue; } if ((i === 0) === off < 0) { ok++; G.snd.roy('note', hz); break; } off *= 1.4; G.ui.toast('Further off now. Listen again.', 'note');
      }
    } await G.ui.dialogue([ok === 3 ? 'them|Every string. You’ve got better ears than my last drummer.' : 'them|Close enough for jazz.'], 'Ray Castillo'); return true;
  }
  prompts(L: Prompt[]) {
    if (!this.cat) return;
    const p = G.player.p, near = (x: number, z: number, r = 2.6) => Math.hypot(p.x - x, p.z - z) < r;
    for (const v of VENDORS) if (near(v.x, v.z)) L.push({ label: this.bag.includes(v.item) ? `${v.n}: you already have ${NAMES[v.item]}` : `Buy ${NAMES[v.item]} at ${v.n} (${usd(v.price)})`, go: () => { if (this.bag.includes(v.item)) return; if (G.econ.spend(v.price, `${v.n}`)) { this.bag.push(v.item); G.ui.toast(`Got ${NAMES[v.item]}.`, 'note'); } }, d: .4 });
    for (const w of PEOPLE) { const pp = this.ps.get(w.id); if (!pp) continue; const r = pp.root.position; if (near(r.x, r.z, 2.4)) L.push({ label: `Talk to ${w.n.split(' ')[0]}`, go: () => void this.talk(w), d: .2 }); }
    if (this.cat?.visible && !this.catOn && near(this.cat.position.x, this.cat.position.z, 1.8)) L.push({ label: 'Pick up Pickles', go: () => { this.catOn = true; this.bag.push('cat'); G.ui.toast('Pickles allows it. She follows you, judging.', 'note'); }, d: .1 });
    if (this.step('kim') === 1 && !this.bag.includes('flyer') && near(-580, -61, 3.5)) L.push({ label: 'Ask Pagliacheese for a job flyer', go: () => { this.bag.push('flyer'); G.ui.toast('“Now hiring: line cook. Must love cheese.”', 'note'); }, d: .3 });
  }
  private async talk(w: Who) {
    const s = this.step(w.id), st = w.steps[s], p = this.ps.get(w.id)!;
    if (!st) { await G.ui.dialogue([`them|${w.done}`], w.n, undefined, w.about); return; }
    if (this.bag.includes(st.need)) {
      if (st.need === 'string' && !await this.tune()) return; this.bag.splice(this.bag.indexOf(st.need), 1); if (st.need === 'cat') { this.catOn = false; this.cat!.visible = false; } G.s.stats['n:' + w.id] = s + 1; p.once('Wave', undefined, 1);
      await G.ui.dialogue([`*|You give ${w.n.split(' ')[0]} ${NAMES[st.need]}.`, `them|${st.thanks}`, ...(w.steps[s + 1] ? [`them|${w.steps[s + 1].ask}`] : [`them|${w.done}`])], w.n, undefined, w.about);
      G.econ.reward('help', w.id + ':' + s); if (w.id === 'kim' && s + 1 >= 2) this.hire(); if (w.id === 'ray' && s + 1 >= 2) this.busk(); void G.game.save(); return;
    }
    await G.ui.dialogue([`them|${st.ask}`], w.n, undefined, w.about);
  }
}
/** What each neighbor keeps beside them: a packed backpack with a sleeping bag strapped under it, and Ray's guitar on a stand. */
function pack(id: string) {
  const b = new Build(), c = { earl: '#4a5a3a', dolores: '#7a4a6a', ray: '#7a4a2a', kim: '#2f5a6a' }[id] ?? '#4a5a3a', d = '#' + new THREE.Color(c).multiplyScalar(.6).getHexString();
  b.box(.34, .46, .2, c, [0, .39, 0], [-.08, 0, 0], .07).box(.26, .2, .08, d, [0, .3, .125], [-.08, 0, 0], .035).box(.32, .1, .22, d, [0, .6, -.01], [-.08, 0, 0], .045).cyl(.085, .085, .42, '#35506f', [0, .09, .02], [0, 0, Math.PI / 2]).cyl(.03, .03, .425, '#e9e2d0', [0, .09, .02], [0, 0, Math.PI / 2]); for (const s of [-1, 1]) b.box(.03, .22, .24, '#23201c', [s * .1, .1, .02], undefined, .01).box(.018, .05, .012, '#c9ccd1', [s * .08, .5, .115], [-.08, 0, 0], .004); b.cyl(.033, .033, .16, '#3d6f8a', [.2, .37, .02]).cyl(.02, .02, .03, '#e9e6df', [.2, .465, .02]);
  if (id === 'ray') { const w = '#b5662a', x = -.5; b.add(new THREE.SphereGeometry(.19, 24, 14), w, [x, .36, 0], [-.18, 0, 0], [1, .95, .28]).add(new THREE.SphereGeometry(.145, 24, 14), w, [x, .6, -.045], [-.18, 0, 0], [1, .95, .34]).cyl(.05, .05, .012, '#120d0a', [x, .5, .034], [Math.PI / 2 - .18, 0, 0]).box(.05, .5, .028, '#4a2f1e', [x, .87, -.06], [-.18, 0, 0], .008).box(.07, .14, .024, '#7a4420', [x, 1.17, -.118], [-.18, 0, 0], .01).box(.11, .022, .02, '#2c1c16', [x, .33, .058], [-.18, 0, 0], .006); for (const s of [-1, 1]) b.cyl(.011, .011, .5, '#26282c', [x + s * .13, .22, .02], [.25, 0, s * .4], 8); b.cyl(.011, .011, .42, '#26282c', [x, .2, -.14], [-.5, 0, 0], 8); b.box(.5, .07, .36, '#26282c', [x + .05, .035, .55], undefined, .03).box(.44, .02, .3, '#7a2b3a', [x + .05, .075, .55], undefined, .008); for (let i = 0; i < 9; i++) b.cyl(.012, .012, .004, i % 3 ? '#b9a15a' : '#c9ccd1', [x + .05 + Math.sin(i * 2.4) * .13, .088, .55 + Math.cos(i * 2.4) * .09], undefined, 10); }
  return b.mesh();
}
/** Holds the guitar against the chest, one hand on the neck and the other strumming. */
function strum(p: Person, g: THREE.Object3D, t: number) {
  const r = p.root; r.updateWorldMatrix(true, true); g.position.copy(r.localToWorld(new THREE.Vector3(-.06, 1.02, .2))); g.rotation.set(-.12, r.rotation.y, .22 + Math.sin(t * 1.1) * .02, 'YXZ'); g.updateMatrixWorld(true);
  const bar = Math.floor(t / 1.8) % 4, k = Math.sin(t * 7.2); handsAt(p, { l: g.localToWorld(new THREE.Vector3(.5 - [0, .06, .12, .04][bar], -.045, -.01)), r: g.localToWorld(new THREE.Vector3(-.03, .02 + k * .06, .1)) }, .7, .8, .8, B => { B.Head.rotation.x += .1 + Math.sin(t * 3.6) * .04; });
}
const GW = '#b5662a';
/** The guitar on its own, lying across: body at the player's right hip, neck to the left. Its middle is the sound hole. */
function guitar() {
  const b = new Build(), R = (x: number, y: number, z: number): [number, number, number] => [y, -x, z]; // built upright on the stand, so turned a quarter here
  b.add(new THREE.SphereGeometry(.19, 24, 14), GW, R(0, -.14, 0), [0, 0, 0], [.95, 1, .28]).add(new THREE.SphereGeometry(.145, 24, 14), GW, R(0, .11, 0), [0, 0, 0], [.95, 1, .34]).cyl(.05, .05, .012, '#120d0a', [0, 0, .05], [Math.PI / 2, 0, 0]).box(.5, .05, .028, '#4a2f1e', [.4, 0, .035], undefined, .008).box(.14, .07, .024, '#7a4420', [.71, 0, .03], undefined, .01).box(.03, .11, .014, '#2a1a10', [-.16, 0, .055]);
  for (let i = 0; i < 6; i++) b.box(.82, .0016, .0016, '#e8e2d2', [.25, -.0175 + i * .007, .062]); const m = b.mesh(); m.castShadow = true; return m;
}
