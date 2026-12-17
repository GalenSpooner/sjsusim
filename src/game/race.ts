/** Lemon Loop races: joining, the start line, the arch over the next checkpoint and the race board. */
import * as THREE from 'three';
import { G } from '../core/ctx';
import { h } from '../ui/dom';
import { GATES, LENGTH, COUNT_MS, Race, at, grid, type RaceState, type Racer } from '../../server/race.js';
import type { Prompt } from './game';

const YELLOW = '#e8c547', ME = 'me';
export const clockText = (ms: number) => `${Math.floor(ms / 60000)}:${String(Math.floor(ms / 1000) % 60).padStart(2, '0')}.${Math.floor(ms / 100) % 10}`;
export const place = (n: number) => `${n}${['th', 'st', 'nd', 'rd'][n % 100 > 10 && n % 100 < 14 ? 0 : n % 10] ?? 'th'}`;

export class Races {
  s: RaceState = { phase: 'idle', startAt: 0, endAt: 0, racers: [] };
  /** Painted arrows: only for someone who is in the race. */ private marks!: THREE.InstancedMesh;
  private solo = new Race(); private lined = false; private best = 0; private gate = 0; private count = -1; private arch = new THREE.Group(); private line = new THREE.Group(); private box = h('div', 'race sh'); private big = h('div', 'count'); private t = 0;
  constructor() {
    this.paint(); this.gantry(this.line, 'LEMON LOOP'); this.gantry(this.arch, ''); this.stand(this.line, GATES[GATES.length - 1]); this.arch.visible = false; G.scene.add(this.line, this.arch);
    const ui = document.querySelector('#ui')!; this.box.style.display = this.big.style.display = 'none'; ui.append(this.box, this.big);
  }
  private get id() { return G.net.on ? G.net.pid : ME; }
  private get now() { return G.net.on ? G.net.now() : Date.now(); }
  get mine() { return this.s.racers.find(r => r.id === this.id); }
  /** Join key or the start line prompt: joins, or drops out of the race you are in. */
  toggle() {
    if (G.royale?.no('Racing')) return;
    const p = this.s.phase, inIt = !!this.mine;
    if (!inIt && (p === 'count' || p === 'run')) { G.ui.toast('Race in progress'); return; }
    if (inIt && p === 'over') return;
    if (G.net.on) { G.net.emit('race', { op: inIt ? 'quit' : 'join' }); return; }
    if (inIt) this.solo.leave(ME); else this.solo.join(ME, Date.now()); this.sync(this.solo.state());
  }
  /** Takes in the race as the server (or the solo race) sees it. */
  sync(s: RaceState | null) {
    const was = this.s.phase, had = this.mine; this.s = s ?? { phase: 'idle', startAt: 0, endAt: 0, racers: [] }; const me = this.mine;
    if (was === 'idle' && this.s.phase === 'open') G.ui.toast(me ? 'Race open' : `Race starting. ${G.input.label('race')} to join`, 'note', 'Race');
    else if (!had && me) G.ui.toast(`Joined. ${G.input.label('race')} to leave`, 'note', 'Race');
    if (me && !had) { this.gate = 0; this.lined = false; }
    if (me && me.gate > this.gate) { this.gate = me.gate; G.snd.ui(me.time ? 'found' : 'click'); if (me.time) { if (!this.best || me.time < this.best) this.best = me.time; G.ui.banner(`${place(this.standing().findIndex(r => r.id === me.id) + 1)} place`, `Lemon Loop in ${clockText(me.time)}`); } }
    if (!me || this.s.phase === 'over' || this.s.phase === 'idle') { if (G.veh) G.veh.hold = false; }
  }
  /** Puts the player on a scooter in their spot behind the line. */
  private lineUp(r: Racer) {
    this.lined = true; const p = grid(r.slot), y = G.world.T.at(p.x, p.z) + .2; G.ui.closeAll(); if (G.veh.cur) G.veh.leave(true); if (G.player.mode === 'sit') G.player.stand(); if (G.ss.flying) return;
    G.player.teleport(p.x, y, p.z, p.yaw); G.veh.enter('scooter', YELLOW, p.x, p.z, p.yaw); G.player.cy = p.yaw + Math.PI; G.veh.hold = true;
    G.ui.toast(`${G.input.label('sprint')}: drift`, 'note', 'Race');
  }
  standing() { const d = (r: Racer) => { const g = GATES[r.gate % GATES.length], o = r.id === this.id ? G.player.p : G.others.map.get(r.id); return r.gate * 1e4 - (o ? Math.hypot(o.x - g.x, o.z - g.z) : 0); }; return [...this.s.racers].sort((a, b) => (a.time || 1e12) - (b.time || 1e12) || d(b) - d(a)); }
  private name(r: Racer) { return r.id === this.id ? G.s.name || 'You' : G.net.members.get(r.id)?.name ?? '…'; }
  prompts(L: Prompt[]) { const s = GATES[GATES.length - 1], p = G.player.p; if (Math.hypot(p.x - s.x, p.z - s.z) < 8 && (this.s.phase === 'idle' || this.s.phase === 'open')) L.push({ label: this.mine ? 'Leave the race' : 'Race the Lemon Loop', go: () => this.toggle(), d: -1 }); }
  update(dt: number) {
    if (!G.playing) return;
    if (!G.net.on && this.solo.phase !== 'idle') { const p = G.player.p; let changed = this.solo.tick(Date.now()); if (G.veh.cur?.kind === 'scooter' && this.solo.move(ME, p.x, p.z, Date.now())) changed = true; if (changed) this.sync(this.solo.state()); }
    if (G.input.consume('race') && !G.ui.blocking) this.toggle();
    const me = this.mine, ph = this.s.phase, now = this.now;
    if (me && ph === 'count' && !this.lined) this.lineUp(me);
    // ground far from where they were may still be loading: keep them on top of it until the start
    if (me && G.veh.hold && G.veh.cur) { const p = grid(me.slot), y = G.world.T.at(p.x, p.z); if (G.player.p.y < y - .25) { G.player.teleport(p.x, y + .2, p.z, p.yaw); G.veh.cur.pos.copy(G.player.p); } }
    if (ph === 'run' && G.veh.hold) G.veh.hold = false;
    // the big numbers
    let big = ''; if (me && ph === 'count') big = String(Math.max(1, Math.ceil((this.s.startAt - now) / 1000))); else if (me && ph === 'run' && now - this.s.startAt < 900) big = 'GO'; const n = big === 'GO' ? 0 : big ? +big : -1; if (n !== this.count) { this.count = n; if (n >= 0) G.snd.ui(n ? 'click' : 'found'); this.big.textContent = big; this.big.style.display = big ? '' : 'none'; this.big.classList.remove('pop'); void this.big.offsetWidth; this.big.classList.add('pop'); }
    this.marks.visible = !!me && !me.time && ph !== 'over'; this.line.visible = !!me && ph !== 'over';
    // the arch over the checkpoint to head for
    const next = me && !me.time && (ph === 'run' || ph === 'count') ? me.gate % GATES.length : -1; this.arch.visible = next >= 0 && next < GATES.length - 1; if (this.arch.visible) this.stand(this.arch, GATES[next]);
    if ((this.t -= dt) > 0) return; this.t = .15;
    const show = ph !== 'idle' && !G.ui.paused; this.box.style.display = show ? '' : 'none'; if (!show) return;
    const L = this.standing(), rank = me ? L.findIndex(r => r.id === me.id) + 1 : 0, secs = Math.max(0, Math.ceil((this.s.startAt - now - COUNT_MS) / 1000));
    const head = ph === 'open' ? `Starts in ${secs + 4}s` : ph === 'count' ? 'Get ready' : ph === 'over' ? 'Results' : clockText(me?.time || Math.max(0, now - this.s.startAt));
    let sub = ph === 'open' ? (me ? `${L.length} joined` : `${L.length} joined. ${G.input.label('race')} to join`) : me && ph === 'run' ? (me.time ? `Finished ${place(rank)}` : `${place(rank)} of ${L.length} · ${Math.round(me.gate / GATES.length * 100)}%`) : this.best && ph === 'over' ? `Your best ${clockText(this.best)}` : `${L.length} racing`;
    if (me && !me.time && ph === 'run') { if (G.veh.cur?.kind !== 'scooter') sub = 'Get back on a scooter'; else { const g = GATES[me.gate], p = G.player.p, f = G.veh.cur, dot = ((g.x - p.x) * Math.sin(f.yaw) + (g.z - p.z) * Math.cos(f.yaw)) / (Math.hypot(g.x - p.x, g.z - p.z) || 1); if (dot < -.7 && Math.abs(f.speed) > 2) sub = 'Wrong way'; } }
    const rows = ph === 'run' || ph === 'over' ? L.slice(0, 6).map((r, i) => { const li = h('li', r.id === this.id ? 'me' : ''); li.append(h('span', '', `${i + 1}. ${this.name(r)}`), h('em', '', r.time ? clockText(r.time) : ph === 'over' ? 'DNF' : '')); return li; }) : [];
    const ol = h('ol'); ol.append(...rows); this.box.replaceChildren(h('b', '', head), h('small', '', sub), ol);
  }
  /** A yellow arrow every few meters, painted on the ground all the way around. */
  private paint() {
    const s = new THREE.Shape(); s.moveTo(0, .55); s.lineTo(.5, -.15); s.lineTo(.5, -.5); s.lineTo(0, .2); s.lineTo(-.5, -.5); s.lineTo(-.5, -.15); s.closePath();
    const g = new THREE.ShapeGeometry(s); g.rotateX(Math.PI / 2); const n = Math.floor(LENGTH / 7), m = new THREE.InstancedMesh(g, new THREE.MeshBasicMaterial({ color: YELLOW, transparent: true, opacity: .75, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), n), M = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), one = new THREE.Vector3(1, 1, 1);
    for (let i = 0; i < n; i++) { const p = at(i * LENGTH / n + 3), y = G.world.T.at(p.x, p.z), up = G.world.T.at(p.x + p.dx * .5, p.z + p.dz * .5) - G.world.T.at(p.x - p.dx * .5, p.z - p.dz * .5); q.setFromEuler(e.set(-Math.atan(up), Math.atan2(p.dx, p.dz), 0, 'YXZ')); m.setMatrixAt(i, M.compose(new THREE.Vector3(p.x, y + .05, p.z), q, one)); }
    m.computeBoundingSphere(); m.visible = false; this.marks = m; G.scene.add(m);
  }
  /** Two posts and a banner. Nothing to bump into. */
  private gantry(g: THREE.Group, text: string) {
    const yellow = new THREE.MeshStandardMaterial({ color: YELLOW, roughness: .5, emissive: YELLOW, emissiveIntensity: .25 }), post = new THREE.CylinderGeometry(.07, .07, 3.4, 10);
    for (const x of [-2.1, 2.1]) { const p = new THREE.Mesh(post, yellow); p.position.set(x, 1.7, 0); g.add(p); }
    const c = document.createElement('canvas'); c.width = 512; c.height = 64; const q = c.getContext('2d')!; q.fillStyle = YELLOW; q.fillRect(0, 0, 512, 64); q.fillStyle = '#1b1133';
    if (text) { q.font = '800 44px "Bricolage Grotesque Variable",sans-serif'; q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillText(text, 256, 35); } else for (let i = 0; i < 16; i++) for (let j = 0; j < 2; j++) if ((i + j) % 2) q.fillRect(i * 32, j * 32, 32, 32);
    const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; const face = new THREE.MeshBasicMaterial({ map: tex });
    const b = new THREE.Mesh(new THREE.BoxGeometry(4.34, .55, .08), [yellow, yellow, yellow, yellow, face, face]); b.position.y = 3.3; g.add(b);
  }
  private stand(g: THREE.Group, p: { x: number; z: number; dx: number; dz: number }) { g.position.set(p.x, G.world.T.at(p.x, p.z), p.z); g.rotation.y = Math.atan2(p.dx, p.dz); }
}
