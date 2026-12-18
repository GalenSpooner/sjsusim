/** The pet store on The Ave: a window counter and a pen outside with the animals for sale. Bought pets live at home until you call one; the one that is out follows you and learns tricks when you practice with it.
 * One of the pets is a goose. It regrets nothing. Other players see your pet too: the kind is part of your look, and their screen moves it along behind you. Names and tricks are saved. */
import * as THREE from 'three';
import { G } from '../core/ctx';
import { Companion, type Owner } from '../npc/companion';
import { DogBody } from '../pals/dog';
import { Walker } from '../npc/critter';
import { SHOP as GOODS } from './econ.data';
import { usd } from './econ';
import type { PetId } from './gear';
import type { Prompt } from './game';
import { kiosk, pen as penOf } from '../world/stand';

interface Kind { id: PetId; n: string; what: string; price: number; tricks: string[]; blurb: string; /** Bought in the phone shop instead of the store. */ shop?: string }
const price = (id: string) => GOODS.find(i => i.id === id)!.price;
export const PETS: Kind[] = [
  { id: 'dog', n: 'Biscuit', what: 'husky puppy', price: 300, tricks: ['sit', 'shake', 'roll over', 'play dead'], blurb: 'Good boy. Has never had a bad thought.' },
  { id: 'cat', n: 'Mittens', what: 'orange cat', price: 150, tricks: ['sit', 'ignore you on purpose', 'spin'], blurb: 'Will love you on her own schedule.' },
  { id: 'goose', n: 'Regret', what: 'goose', price: 90, tricks: ['honk on command', 'chase someone', 'stare into your soul'], blurb: 'Regrets nothing. The name is for you.' },
  { id: 'crow', n: 'Poe', what: 'crow', price: price('pet-crow'), tricks: ['caw', 'steal some fries'], blurb: 'Sits on your shoulder. Steals fries.', shop: 'pet-crow' },
  { id: 'corgi', n: 'Waffles', what: 'corgi', price: price('pet-corgi'), tricks: ['sit', 'spin', 'roll over', 'play dead'], blurb: 'Mostly loaf. Some dog.', shop: 'pet-corgi' },
];
/** The store window and the pen beside it. */
const SHOP = { x: -577.4, z: -394.5 }, PEN = { x: -576.6, z: -408.8 };
const pick = <T>(a: T[]) => a[Math.floor(Math.random() * a.length)];

export class Pets {
  private c?: Companion; private show: { dog?: DogBody; cat?: Walker } = {}; private busy = false; private label = ''; private fries = 40; private fry?: THREE.Mesh; private own: Owner = { x: 0, y: 0, z: 0, yaw: 0, pace: 0, foot: true };
  private get mine() { return G.s.pet ?? null; }
  async init() {
    const T = G.world.T, s = kiosk({ name: 'Pets ’R’ Ours', sub: 'Puppies · cats · one goose', color: '#2a6a4a', goods: 'pets' }); s.position.set(SHOP.x, T.at(SHOP.x, SHOP.z), SHOP.z); s.rotation.y = Math.PI / 2; G.scene.add(s); const f = penOf(2.6); f.position.set(PEN.x, T.at(PEN.x, PEN.z), PEN.z); G.scene.add(f);
    const d = await DogBody.make(); d.root.scale.setScalar(.6); d.root.position.set(PEN.x - .5, T.at(PEN.x, PEN.z) + .04, PEN.z - .5); d.root.rotation.y = 1; G.scene.add(d.root); d.go('sitting'); const c = new Walker('cat'); c.root.position.set(PEN.x + .55, T.at(PEN.x, PEN.z) + .04, PEN.z + .4); c.root.rotation.y = 2; c.sit = 1; c.joy = .2; G.scene.add(c.root); this.show = { dog: d, cat: c };
    // a pet from before there was a kennel moves into it
    const K = (G.s.kennel ??= []); if (this.mine && !K.some(k => k.id === this.mine!.id)) K.push(this.mine); for (const k of PETS) if (k.shop && G.s.owned.includes(k.shop) && !K.some(q => q.id === k.id)) K.push({ id: k.id, name: k.n, tricks: 0 });
    if (this.mine) await this.out(this.mine.id); else G.gear.apply(false);
  }
  /** Adds a pet to the kennel and calls it. */
  async adopt(id: PetId) { const k = PETS.find(q => q.id === id)!, K = (G.s.kennel ??= []); if (!K.some(q => q.id === id)) K.push({ id, name: k.n, tricks: 0 }); G.econ.xp(30); await this.out(id); G.ui.toast(id === 'goose' ? 'Regret is yours now. It regrets nothing.' : id === 'crow' ? 'Poe lands on your shoulder. He has plans for your fries. Everyone’s fries.' : `${k.n} follows you home. Well, everywhere.`, 'note'); }
  /** Brings one pet out, or sends the one that is out home (no id). */
  async out(id?: PetId) {
    if (this.busy) return; this.busy = true; this.c?.dispose(); this.c = undefined; this.fry = undefined; const r = id ? (G.s.kennel ??= []).find(k => k.id === id) : undefined; G.s.pet = r ?? null; this.label = ''; G.gear.apply(false);
    const p = G.player.p; if (r) this.c = await Companion.make(r.id, { x: p.x + 1, y: p.y, z: p.z + 1 }); this.busy = false; void G.game.save();
  }
  update(dt: number) {
    const P = G.player, p = P.p; if (Math.hypot(p.x - PEN.x, p.z - PEN.z) < 60) { this.show.dog?.update(dt); this.show.cat?.update(dt); } const C = this.c; if (!C || !this.mine) return;
    const o = this.own; o.x = p.x; o.y = p.y; o.z = p.z; o.yaw = P.yaw; o.pace = P.speed; o.foot = P.mode === 'foot' || P.mode === 'sit' || P.mode === 'busy'; o.who = P.person; C.update(dt, o);
    if (C.kind !== 'crow' || C.errand || P.mode !== 'foot' || G.game.scene) return; this.fries -= dt; if (this.fries < 0) { this.fries = 45 + Math.random() * 45; this.raid(); }
  }
  /** The crow flies to somebody nearby, takes a fry and brings it back. Every so often it leaves a coin, as crows do. */
  private raid(): boolean {
    const C = this.c!, p = G.player.p, n = G.crowd.list.filter(q => q.on && !q.actor && Math.hypot(q.x - p.x, q.z - p.z) < 18).sort((a, b) => Math.hypot(a.x - p.x, a.z - p.z) - Math.hypot(b.x - p.x, b.z - p.z))[0]; if (!n) return false; const at = new THREE.Vector3();
    C.errand = { to: () => at.set(n.x, n.y + 1.25, n.z), done: () => { C.crow!.call(); G.snd.foot('jump', .3); G.crowd.bark(n, pick(['My fries!', 'Hey! That bird!', 'Is that bird with you?', 'It took a fry. It looked at me first.'])); this.fry ??= new THREE.Mesh(new THREE.BoxGeometry(.075, .0085, .0085), new THREE.MeshStandardMaterial({ color: '#f2c14a', roughness: .7 })); C.crow!.mouth.add(this.fry); setTimeout(() => { this.fry?.removeFromParent(); G.s.stats.fries = (G.s.stats.fries ?? 0) + 1; if (G.s.stats.fries % 3 === 0) { G.econ.money(1, 'A coin from your crow'); G.ui.toast('Poe ate the fry and gave you a dollar. Do not ask where it is from.', 'note'); } }, 9000); } }; return true;
  }
  prompts(L: Prompt[]) {
    const p = G.player.p; if (Math.hypot(p.x - SHOP.x, p.z - SHOP.z) < 3) L.push({ label: 'Pets ’R’ Ours: buy a pet', go: () => void this.store(), d: .3 });
    const m = this.mine, C = this.c; if (!m || !C || C.trick > 0 || C.errand || G.player.mode !== 'foot' || G.player.speed > .6) return; const o = C.root.position; if (Math.hypot(p.x - o.x, p.z - o.z) < 2.2) { const k = PETS.find(q => q.id === m.id)!; this.label ||= m.tricks < k.tricks.length ? `Practice a trick with ${m.name}` : `${m.name}: ${pick(k.tricks)}!`; L.push({ label: this.label, go: () => this.practice(k), d: 1.4 }); }
  }
  private async store() {
    const K = (G.s.kennel ??= []), W = PETS.filter(k => !k.shop), i = await G.ui.dialogue(['them|Welcome to Pets ’R’ Ours. Every animal comes with a name and no refunds.', ...W.map(k => `*|${k.n}, ${k.what}, ${usd(k.price)}. ${k.blurb}`)], 'Pets ’R’ Ours', [...W.map(k => K.some(q => q.id === k.id) ? `${k.n} is yours already` : `Adopt ${k.n} (${usd(k.price)})`), 'Just looking'], 'Puppies · cats · one goose');
    const k = W[i]; if (!k) return; if (K.some(q => q.id === k.id)) { void this.out(k.id); return; } if (!G.econ.spend(k.price, `Adopted ${k.n}`)) return; await this.adopt(k.id);
  }
  /** One try at a new trick (it sticks about half the time), or a known trick on demand. */
  private practice(k: Kind) {
    const m = this.mine!, C = this.c!, done = this.label; this.label = ''; let n = m.tricks, t = k.tricks.find(q => done.endsWith(`: ${q}!`)); if (n < k.tricks.length) { if (Math.random() < .5) { m.tricks++; n = m.tricks; t = k.tricks[n - 1]; G.ui.toast(`${m.name} learned to ${t}!`, 'note'); G.econ.xp(10); void G.game.save(); } else { G.ui.toast(k.id === 'cat' ? `${m.name} considered it. No.` : `${m.name} tried. Almost.`, 'note'); C.trick = .6; return; } }
    t ??= pick(k.tricks.slice(0, n)); if (t === 'steal some fries') { if (!this.raid()) G.ui.toast('Nobody near enough has fries.', 'note'); return; } C.perform(t); if (k.id === 'goose') { G.snd.roy('honk'); if (t === 'chase someone') { const o = C.root.position, q = G.crowd.list.find(q => q.on && !q.actor && Math.hypot(q.x - o.x, q.z - o.z) < 15); if (q) G.rag.hit(q, new THREE.Vector3(0, 4, 0)); } } else if (k.id === 'dog' || k.id === 'corgi') G.snd.dog('bark');
    if (k.id === 'cat') G.ui.bark(C.root, t === 'ignore you on purpose' ? '…' : t === 'sit' ? '(sits, resentfully)' : '(why not)'); P_face(C.root.position);
  }
}
/** Turns the player to look at the pet. */
const P_face = (o: THREE.Vector3) => { if (G.player.mode === 'foot') { G.player.face(o.x, o.z); G.player.person.once('Wave', undefined, 1.2); } };
