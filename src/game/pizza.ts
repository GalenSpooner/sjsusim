/** The Pagliacheese pizza run: deliver boxes to doormats up the Ave by throwing them out of a moving car. One player drives; a friend can climb on the roof and throw. Alone, the driver throws too.
 * The run (stops, boxes, time, who hit what) is kept by server/pizza.js and shared, so everyone sees the customers, the crew on the roof and the flying boxes. Both of the crew are paid in full. */
import * as THREE from 'three';
import { G, clamp, damp } from '../core/ctx';
import { h } from '../ui/dom';
import { Person } from '../npc/chars';
import { CARS, PAINT } from '../vehicles/models';
import { Pizza, CAR, SIGN, BOXES, NEAR, type PizzaMsg, type Run } from '../../server/pizza.js';
import { PIZZA_PAY } from './econ.data';
import { clockText } from './race';
import type { Prompt } from './game';

const V3 = THREE.Vector3, ME = 'me';
const THANKS = ['Still warm!', 'Right on the mat. Right on the MAT.', 'Is that from a moving car? Five stars.', 'I ordered a salad. I do not care.', 'You missed my face this time!', 'My landlord saw that. He clapped.'], MISS = ['That was my neighbor’s hedge.', 'Was that for me? Was that FOR ME?', 'So close. So cheesy.', 'The birds thank you.'];
interface Spot { g: THREE.Group; ring: THREE.Mesh; p?: Person; box?: THREE.Object3D; done: boolean }

export class PizzaRun {
  runs: Run[] = []; private solo = new Pizza(); private spots = new Map<string, Spot>(); private box = h('div', 'race sh'); /** Where the player throws from: the roof of a friend's car, or the window of their own. */ perch: 'roof' | 'window' | null = null; private next = 0; private sent = 0; private paid = 0; private sway = 0; private t = 0; private people: Promise<unknown> = Promise.resolve();
  private get id() { return G.net.on ? G.net.pid : ME; }
  private get now() { return G.net.on ? G.net.now() : Date.now(); }
  get mine() { return this.runs.find(r => r.crew.includes(this.id)); }
  init() { const y = G.world.T.at(...SIGN), s = board(); s.position.set(SIGN[0], y, SIGN[1]); s.rotation.y = Math.PI / 2; G.scene.add(s); this.box.style.display = 'none'; document.getElementById('ui')!.append(this.box); }
  /** The car a run is being driven in, as drawn right now. */
  private car(r: Run) { const d = r.crew[0]; if (d === this.id) { const c = G.veh.cur; return c?.kind === 'car' ? { g: c.group as THREE.Object3D, type: c.type } : null; } const o = G.others.map.get(d); return o?.car ?? null; }
  /** Where the thrower of a run stands: on the car's roof. Null when pid is not one. */
  seat(pid: string) { const r = this.runs.find(q => q.crew[1] === pid), c = r && this.car(r); if (!c) return null; const s = CARS[c.type]; c.g.updateMatrixWorld(); return { p: new V3(0, s.roof - .04, -s.len * .06).applyMatrix4(c.g.matrixWorld), yaw: c.g.rotation.y }; }
  wire() { return this.perch === 'roof' ? { car: 255, paint: 255 } : null; }
  private send(m: object, own: () => boolean) { if (G.net.on) G.net.emit('pizza', m); else if (own()) this.sync(this.solo.take()); }
  prompts(L: Prompt[]) {
    const P = G.player, p = P.p, r = this.mine; if (r) { if (this.perch === 'roof') L.push({ label: 'Hop off the roof', go: () => this.send({ op: 'quit' }, () => false), d: .4 }); return; } if (P.mode !== 'foot') return;
    const d = Math.hypot(p.x - SIGN[0], p.z - SIGN[1]); if (d < 2.6) L.push({ label: 'Pizza run: throw 5 pizzas from a car', go: () => this.begin(), d });
    for (const q of this.runs) { if (q.over || q.crew.length > 1) continue; const c = this.car(q); if (!c) continue; const e = Math.hypot(c.g.position.x - p.x, c.g.position.z - p.z); if (e < 4) L.push({ label: `Climb on the roof and throw for ${G.net.members.get(q.crew[0])?.name ?? 'them'}`, go: () => this.send({ op: 'join', n: q.n }, () => false), d: .3 }); }
  }
  private begin() {
    if (G.royale?.no('Pizza runs') || G.race.mine || G.trials.run) { G.ui.toast('Finish your race first', 'note'); return; } G.sec.stars = Math.min(G.sec.stars, 5);
    const [x, z, yaw] = CAR; G.player.teleport(x, G.world.T.at(x, z) + .2, z, yaw); G.veh.owned = 'pizza'; G.veh.enter('hatch2', PAINT[5], x, z, yaw); G.player.cy = yaw + Math.PI; this.send({ op: 'start' }, () => this.solo.start(ME, Date.now()));
    G.ui.dialogue(['Five customers up the Ave, all on their doormats. They ordered “contactless”. They meant it.', `Drive. Hold ${G.input.label('sab')} and look where you want it, then let go: the box flies out of the window. Or have a friend climb on the roof and do it properly.`], 'Pagliacheese dispatcher').catch(() => { /* closed */ });
  }
  sync(m: PizzaMsg | null) {
    const was = this.mine; this.runs = m?.runs ?? []; const r = this.mine;
    if (r && !was) { this.next = G.t + .8; this.sent = 0; this.paid = 0; if (r.crew[1] === this.id) this.climb(); else G.ui.toast(`${BOXES} boxes, 5 stops`, 'note', 'Pizza run'); }
    if (r && was && r.crew.length > was.crew.length && r.crew[0] === this.id) G.ui.toast(`${G.net.members.get(r.crew[1])?.name ?? 'A friend'} is on the roof. Drive smoothly. Or do not.`, 'note', 'Pizza run');
    for (const e of m?.ev ?? []) { const q = this.runs.find(k => k.n === e.n); if (!q) continue; const i = e.k === 'hit' ? e.i : -1, s = i >= 0 ? this.spots.get(q.n + ':' + i) : undefined, own = q.crew.includes(this.id); if (e.k === 'hit') { if (s?.p) { s.p.once('Yes'); G.ui.bark(s.p.root, THANKS[(q.n + i) % THANKS.length]); } if (own) { G.snd.ui('cash'); G.ui.toast(e.off < 1 ? `Bullseye! ${e.off} m from the mat's middle` : `Delivered, ${e.off} m off`, 'note', 'Pizza run'); } } else if (own) { G.snd.ui('fail'); G.ui.toast(e.off ? `Missed by ${e.off} m. ${MISS[q.left % MISS.length]}` : 'Nobody ordered that', 'warn', 'Pizza run'); } }
    if (r?.over && this.paid !== r.n) { this.paid = r.n; const hit = r.stops.filter(s => s.by).length, two = r.crew.length > 1, all = hit === r.stops.length, $ = Math.round((hit * PIZZA_PAY.each + (all ? PIZZA_PAY.all + (r.early ?? 0) / 1000 * PIZZA_PAY.second : 0)) * (two ? PIZZA_PAY.two : 1)); if ($) G.econ.money($, 'Pizza run'); const xp = hit * PIZZA_PAY.xp; if (xp) G.econ.xp(xp); G.ui.banner(all ? 'Every pizza delivered' : `${hit} of ${r.stops.length} delivered`, `${clockText(r.took ?? 0)}${two ? ' with a friend on the roof' : ''}. +$${$}, ${xp} XP`, true); }
    if (!r) { this.off(); if (was && G.carry.holds === 'pizza') G.carry.drop(false); if (was && !was.over && was.crew[1] === this.id) G.ui.toast('You are off the roof', 'note'); }
    else if (this.perch === 'roof' && r.crew[1] !== this.id) this.off();
  }
  private climb() { const P = G.player; if (G.carry.busy) G.carry.drop(false); this.perch = 'roof'; P.mode = 'busy'; P.col.setEnabled(false); P.first = false; P.person.play('Idle_Loop', .2); G.ui.toast(`Hold ${G.input.label('sab')} to aim, let go to throw`, 'note', 'On the roof'); }
  private off() {
    if (this.perch === 'roof') { const P = G.player; P.mode = 'foot'; P.col.setEnabled(true); const s = new V3(Math.cos(P.yaw), 0, -Math.sin(P.yaw)).multiplyScalar(1.9), x = P.p.x + s.x, z = P.p.z + s.z; P.teleport(x, P.floor(x, P.p.y + 1, z, 8), z, P.yaw); P.person.play('Idle_Loop', .2); } this.perch = null;
  }
  /** The thrower's hands and eyes: called once every car has been placed for this frame. */
  late(dt: number) {
    const r = this.mine, P = G.player; if (this.perch !== 'roof' || !r) return; const s = this.seat(this.id); if (!s) { if ((this.t += dt) > 2.5) { this.t = 0; this.send({ op: 'quit' }, () => false); } return; } this.t = 0;
    const v = s.p.distanceTo(P.p) / Math.max(dt, .001), turn = Math.sin(G.t * 3.1) * clamp(v / 20, 0, 1) * .05; this.sway += (turn - this.sway) * damp(6, dt); P.p.copy(s.p); P.vis.copy(s.p); P.speed = 0; P.v.set(0, 0, 0); P.yaw = P.cy + Math.PI; const R = P.person.root; R.position.copy(s.p); R.rotation.set(this.sway, P.yaw, this.sway); R.updateMatrixWorld(true);
  }
  update(dt: number) {
    if (!G.net.on && this.solo.runs.length && this.solo.tick(Date.now())) this.sync(this.solo.take());
    const r = this.mine, P = G.player;
    if (r && !r.over) {
      const lead = r.crew[0] === this.id, alone = r.crew.length < 2; if (this.perch !== 'roof') this.perch = lead && alone && G.veh.cur?.kind === 'car' ? 'window' : null;
      if (this.perch && !G.carry.busy && G.t > this.next && r.left - this.sent > 0) { G.carry.onPizza = p => { this.sent--; const m = { op: 'land', x: p.x, z: p.z }; this.send(m, () => this.solo.land(ME, p.x, p.z, P.p.x, P.p.z, Date.now())); }; G.carry.takePizza(); this.next = G.t + 1e9; }
      if (!G.carry.busy && this.next > G.t + 100) { this.next = G.t + .7; this.sent++; } // the last one has just left the hand
      if (lead && !G.veh.cur && (this.t += dt) > 20) { this.t = 0; this.send({ op: 'quit' }, () => this.solo.quit(ME)); G.ui.toast('You left the car. Pizza run over.', 'warn'); } else if (lead && G.veh.cur) this.t = 0;
    }
    this.stand(dt);
    const show = !!r && !G.ui.paused; this.box.style.display = show ? '' : 'none'; if (!show || !r) return; const hit = r.stops.filter(s => s.by).length;
    this.box.innerHTML = `<small>Pizza run</small><b>${r.over ? clockText(r.took ?? 0) : clockText(Math.max(0, r.endAt - this.now))}</b><small>${hit} of ${r.stops.length} delivered · ${r.left} boxes left</small>${r.over ? '' : `<small>${this.perch ? G.carry.throwing ? 'Let go to throw' : `Hold ${G.input.label('sab')} to aim` : r.crew.length > 1 ? 'Keep it steady for your thrower' : 'Get back in the car'}</small>`}`;
  }
  /** Doormats with waiting customers, for every run going on. */
  private stand(dt: number) {
    const want = new Set<string>(); for (const r of this.runs) r.stops.forEach((s, i) => { const k = r.n + ':' + i; if (Math.hypot(s.x - G.player.p.x, s.z - G.player.p.z) > 240) return; want.add(k); let q = this.spots.get(k);
      if (!q) { q = mat(); const y = G.world.T.at(s.x, s.z); q.g.position.set(s.x, y, s.z); q.g.rotation.y = s.x > -570 ? -Math.PI / 2 : Math.PI / 2; G.scene.add(q.g); this.spots.set(k, q); const me = q, n = r.n * 7 + i; this.people = this.people.then(() => Person.make({ shape: (['m0', 'f0', 'm1', 'f1'] as const)[n % 4], outfit: n % 12, hair: n % 9, skin: n % 6, tint: ['#d8487a', '#2f7bea', '#e5a823', '#4a9a5a'][n % 4], pant: '#333' })).then(p => { if (!this.spots.has(k)) { p.dispose(); return; } const a = me.g.rotation.y; p.root.position.set(s.x - Math.sin(a) * 1.35, y, s.z - Math.cos(a) * 1.35); p.root.rotation.y = a; p.play('Idle_FoldArms_Loop', 0); G.scene.add(p.root); me.p = p; }); }
      if (s.by && !q.done) { q.done = true; q.ring.visible = false; } if (!q.done) { const k1 = 1 + Math.sin(G.t * 3 + i) * .06; q.ring.scale.setScalar(k1); } if (q.p) { const d = Math.hypot(s.x - G.player.p.x, s.z - G.player.p.z); if (d < 70) q.p.update(dt); if (d < 34 && !q.done && G.player.mode !== 'foot' && Math.random() < dt * .12) { q.p.once('Emote_Wave'); } } });
    for (const [k, q] of this.spots) if (!want.has(k)) { q.g.removeFromParent(); q.p?.dispose(); this.spots.delete(k); }
  }
  /** Would a box coming down here count? */
  onMat(p: THREE.Vector3) { const r = this.mine; return !!r && r.stops.some(s => !s.by && Math.hypot(s.x - p.x, s.z - p.z) < NEAR); }
  marks(): [number, number, string][] { const r = this.mine; return r && !r.over ? r.stops.filter(s => !s.by).map(s => [s.x, s.z, 'Pizza']) : []; }
}
/** A doormat with a target ring round it and a light column to see it by from the road. */
function mat(): Spot {
  const g = new THREE.Group(), cv = document.createElement('canvas'); cv.width = 256; cv.height = 160; const x = cv.getContext('2d')!; x.fillStyle = '#7a5a35'; x.fillRect(0, 0, 256, 160); x.strokeStyle = '#3c2a16'; x.lineWidth = 10; x.strokeRect(10, 10, 236, 140); x.fillStyle = '#2a1c0e'; x.font = '800 50px "Bricolage Grotesque Variable",sans-serif'; x.textAlign = 'center'; x.fillText('PIZZA', 128, 76); x.fillText('HERE', 128, 126); const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace;
  const m = new THREE.Mesh(new THREE.BoxGeometry(1.5, .03, .95), new THREE.MeshStandardMaterial({ map: t, roughness: 1 })); m.position.y = .03; m.receiveShadow = true; g.add(m);
  const M = new THREE.MeshBasicMaterial({ color: '#ffb52e', transparent: true, opacity: .8, depthWrite: false, toneMapped: false, side: THREE.DoubleSide }), ring = new THREE.Mesh(new THREE.RingGeometry(2.95, 3.2, 48).rotateX(-Math.PI / 2), M); ring.position.y = .07; const beam = new THREE.Mesh(new THREE.CylinderGeometry(.9, .9, 14, 20, 1, true).translate(0, 7, 0), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec2 u;void main(){gl_FragColor=vec4(1.,.68,.14,.42*pow(1.-u.y,1.6));}' })); ring.add(beam); g.add(ring); return { g, ring, done: false };
}
/** The dispatcher's sidewalk sign. */
function board() {
  const g = new THREE.Group(), cv = document.createElement('canvas'); cv.width = 384; cv.height = 512; const x = cv.getContext('2d')!; x.fillStyle = '#7c1f17'; x.fillRect(0, 0, 384, 512); x.strokeStyle = '#f0c766'; x.lineWidth = 12; x.strokeRect(14, 14, 356, 484); x.fillStyle = '#f0c766'; x.textAlign = 'center'; x.font = '800 62px "Bricolage Grotesque Variable",sans-serif'; x.fillText('PIZZA RUN', 192, 92); x.font = '700 31px "Bricolage Grotesque Variable",sans-serif'; x.fillStyle = '#fff'; ['Drive. Throw.', 'Do not stop.', 'Roof space for', 'one friend.'].forEach((s, i) => x.fillText(s, 192, 318 + i * 44));
  x.save(); x.translate(192, 188); x.fillStyle = '#f2c35a'; x.beginPath(); x.arc(0, 0, 66, 0, 7); x.fill(); x.lineWidth = 11; x.strokeStyle = '#b5722e'; x.stroke(); x.fillStyle = '#b8321f'; for (const [a, b] of [[-24, -20], [22, -26], [0, 10], [-30, 26], [32, 22]]) { x.beginPath(); x.arc(a, b, 11, 0, 7); x.fill(); } x.restore(); const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; const M = new THREE.MeshStandardMaterial({ map: t, roughness: .7 }), W = new THREE.MeshStandardMaterial({ color: '#4a2f1c', roughness: .9 });
  for (const s of [-1, 1]) { const b = new THREE.Group(), p = new THREE.Mesh(new THREE.BoxGeometry(.78, 1.05, .03), [W, W, W, W, s > 0 ? M : W, s > 0 ? W : M]); p.position.y = .56; p.castShadow = true; b.add(p); b.rotation.x = -s * .16; b.position.z = s * .18; g.add(b); } return g;
}
