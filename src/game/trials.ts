/** Time trials: four point-to-point courses along real streets, for anything with wheels (scooter, bike, board or car; each has its own best time).
 * Boost pads, item boxes and ramps on the road, a ghost of your best run, and two computer rivals with their own styles who use items too. Local to each player: ghosts, rivals and best times live in the save.
 * The same courses can be raced against other players: see race.ts. */
import * as THREE from 'three';
import { G, clamp, damp, lerp } from '../core/ctx';
import { h } from '../ui/dom';
import { Person } from '../npc/chars';
import { ridePose, type RideState } from '../vehicles/ride';
import type { Prompt } from './game';
import { COURSES as ALL, Items } from '../../server/courses.js';

const V3 = THREE.Vector3;
/** The street courses (everything but the loop), with the time to beat on a scooter in seconds, worked out from the length. */
export const COURSES = ALL.filter(c => !c.loop).map(c => ({ id: c.id, n: c.n, pts: c.pts as [number, number][], par: Math.round(c.L / 12.5), c }));
/** Rivals: name, what they say, how fast against the gold time, and how much they push back when you pass. */
const RIVALS = [
  { n: 'Brenda "Full Send" Okoye', look: { shape: 'f1', outfit: 3, hair: 2, skin: 4, tint: '#d93a3a', pant: '#222' }, k: .97, fight: .06, hi: 'Brakes are a state of mind.', pass: 'Oh, you think so?', win: 'Again! Again!' },
  { n: 'Gary the Careful', look: { shape: 'm1', outfit: 1, hair: 4, skin: 1, tint: '#4a9a5a', pant: '#334' }, k: 1.09, fight: .02, hi: 'Helmet on. Mirrors checked. Let us begin.', pass: 'Please signal next time.', win: 'Slow and steady, friend.' },
];
const GATE = 30, REACH = 11, PAD_EVERY = 140;

const ME = 'me';
interface Run { it: Items; c: typeof COURSES[number]; kind: string; t0: number; gate: number; ghost: number[]; rec: number[]; recT: number; off: number; bots: Bot[]; pads: number[] }
interface Bot { r: typeof RIVALS[number]; p: Person; g: { g: THREE.Group; free: () => void }; s: number; v: number; done: number; st: RideState; said: number; id: string; hop: number; vy: number; spin: number; nag: number; use: number; side: number }
class Path {
  pts: THREE.Vector3[]; acc: number[] = [0]; L = 0;
  constructor(p: [number, number][]) { this.pts = p.map(([x, z]) => new V3(x, 0, z)); for (let i = 1; i < this.pts.length; i++) this.acc.push(this.acc[i - 1] + this.pts[i].distanceTo(this.pts[i - 1])); this.L = this.acc.at(-1)!; }
  at(s: number, o = new V3()) { s = clamp(s, 0, this.L); let i = 1; while (i < this.acc.length - 1 && this.acc[i] < s) i++; const k = (s - this.acc[i - 1]) / (this.acc[i] - this.acc[i - 1] || 1); o.lerpVectors(this.pts[i - 1], this.pts[i], k); o.y = G.world.T.at(o.x, o.z); return o; }
  dir(s: number) { const a = this.at(s - 1), b = this.at(s + 1); return Math.atan2(b.x - a.x, b.z - a.z); }
  /** Distance along the path of the nearest point, and how far off it is. */
  near(x: number, z: number) { let b = 0, bd = 1e9; for (let i = 0; i < this.pts.length - 1; i++) { const p = this.pts[i], q = this.pts[i + 1], sx = q.x - p.x, sz = q.z - p.z, l2 = sx * sx + sz * sz, k = clamp(((x - p.x) * sx + (z - p.z) * sz) / (l2 || 1), 0, 1), d = Math.hypot(p.x + sx * k - x, p.z + sz * k - z); if (d < bd) { bd = d; b = this.acc[i] + Math.sqrt(l2) * k; } } return { s: b, d: bd }; }
}

export class Trials {
  private paths = new Map<string, Path>(); run: Run | null = null; private box = h('div', 'race sh'); private big = h('div', 'count'); private rings: THREE.Mesh[] = []; private pads = new THREE.Group(); private ghost?: { g: THREE.Group; free: () => void }; private count = -1;
  private get best() { return (G.s.trials ??= {}); }
  init() {
    for (const c of COURSES) { const p = new Path(c.pts); this.paths.set(c.id, p); c.par = Math.round(p.L / 12.5); G.scene.add(arch(p.at(0), p.dir(0), c.n, '#e5a823'), arch(p.at(p.L), p.dir(p.L), 'FINISH', '#ffffff')); }
    for (let i = 0; i < 2; i++) { const r = new THREE.Mesh(new THREE.TorusGeometry(5, .25, 8, 40), new THREE.MeshBasicMaterial({ color: i ? '#ffffff' : '#e5a823', transparent: true, opacity: i ? .35 : .8 })); r.visible = false; G.scene.add(r); this.rings.push(r); }
    G.scene.add(this.pads); this.box.style.display = 'none'; this.big.style.display = 'none'; document.getElementById('ui')!.append(this.box, this.big);
  }
  prompts(L: Prompt[]) {
    if (this.run || G.race.mine || G.net.on && G.race.s.phase !== 'idle' && G.race.s.phase !== 'over') return; const p = G.player.p; for (const c of COURSES) { const s = this.paths.get(c.id)!.at(0); if (Math.hypot(p.x - s.x, p.z - s.z) > 9) continue; const r = G.veh.cur, k = r?.kind ?? '', b = this.best[c.id + ':' + k]; if (G.net.on && !G.econ.closed(c.id)) { const t = G.race.s.boards[c.id]?.[0]; L.push({ label: `Race: ${c.n}${t ? ` (fastest here: ${t.n}, ${fmt(t.t / 1000)})` : ''}`, go: () => void G.ui.choose(c.n, ['Race other players', 'Time trial against Brenda and Gary']).then(i => { if (i === 0) G.race.toggle(c.id); else if (i === 1) { if (G.veh.cur) void this.start(c); else G.ui.toast('Get on a scooter, bike, board or car, then start here.', 'note'); } }), d: .5, key: 'use' }); continue; } L.push({ label: G.econ.closed(c.id) ? `Time trial: ${c.n}. ${G.econ.closed(c.id)}` : r ? `Time trial: ${c.n}${b ? ` (best ${fmt(b.t)})` : ''}` : `Time trial: ${c.n}. Ride something first`, go: () => r ? void this.start(c) : G.ui.toast('Get on a scooter, bike, board or car, then start here.', 'note'), d: .5, key: 'use' }); }
  }
  private who = { me: ME, pos: (id: string) => id === ME ? G.player.p : this.run?.bots.find(b => b.id === id)?.g.g.position ?? null, name: (id: string) => id === ME ? 'You' : this.run?.bots.find(b => b.id === id)?.r.n ?? 'Someone' };
  private async start(c: typeof COURSES[number]) {
    { const no = G.econ.closed(c.id); if (no) { G.ui.toast(`${c.n}: ${no.toLowerCase()}.`, 'warn'); return; } }
    if (G.race.mine && G.race.s.phase !== 'over') { G.ui.toast('You are already in a race', 'note'); return; }
    const r = G.veh.cur!, P = this.paths.get(c.id)!, s = P.at(0), yaw = P.dir(0), kind = r.kind === 'car' ? 'car' : r.kind; r.pos.set(s.x, s.y + .2, s.z); r.yaw = yaw; r.speed = 0; G.player.teleport(s.x, s.y + .2, s.z, yaw);
    const best = this.best[c.id + ':' + kind]; this.run = { c, kind, t0: G.t + 3, gate: 1, ghost: best?.g ?? [], rec: [], recT: 0, off: 0, bots: [], pads: [], it: new Items(c.c) }; G.kart.lay(null); G.kart.lay(c.c, this.who); this.count = 3;
    // boost pads along the course, on the right of the centre line
    this.pads.clear(); for (let d = PAD_EVERY; d < P.L - 40; d += PAD_EVERY) { const q = P.at(d), a = P.dir(d), pad = boostPad(); pad.position.set(q.x + Math.cos(a) * -1.6, q.y + .04, q.z - Math.sin(a) * -1.6); pad.rotation.y = a; this.pads.add(pad); this.run.pads.push(d); }
    if (best?.g?.length) { this.ghost = G.veh.spare(r.kind === 'car' ? r.type : r.type, '#88ccff'); this.ghost.g.traverse(o => { const m = (o as THREE.Mesh).material as THREE.MeshStandardMaterial | undefined; if (m) { m.transparent = true; m.opacity = .35; m.depthWrite = false; } }); G.scene.add(this.ghost.g); }
    const R = this.run; if (kind === 'scooter' || kind === 'car') for (const [i, rv] of RIVALS.entries()) { const p = await Person.make(rv.look), g = kind === 'car' ? G.veh.spare(i ? 'wagon' : 'hatch2', i ? '#4a9a5a' : '#d93a3a') : G.veh.spare('scooter', '#f5d90a'); if (this.run !== R) { g.free(); return; } p.root.visible = kind !== 'car'; G.scene.add(p.root, g.g); R.bots.push({ r: rv, p, g, s: -2 - i * 2.5, v: 0, done: 0, st: { roll: 0, lean: 0, speed: 0, pushing: 0, air: 0, trick: 0, t: 0 }, said: 0, id: 'bot' + i, hop: 0, vy: 0, spin: 0, nag: 0, use: 0, side: (i ? -1 : 1) * (kind === 'car' ? 3.2 : 1.4) }); G.ui.bark(p.root, rv.hi); }
    this.box.style.display = ''; this.big.style.display = ''; G.snd.ui('click');
  }
  update(dt: number) {
    const R = this.run; if (!R) return; const r = G.veh.cur, P = this.paths.get(R.c.id)!, pl = G.player.p;
    if (!r) { this.stop('You got off. Trial over.'); return; }
    const left = R.t0 - G.t; if (left > 0) { r.speed = 0; const n = Math.ceil(left); if (n !== this.count) { this.count = n; this.big.textContent = String(n); this.big.classList.remove('pop'); void this.big.offsetWidth; this.big.classList.add('pop'); G.snd.ui('click'); } }
    else if (this.count > 0) { this.count = 0; this.big.textContent = 'GO!'; setTimeout(() => { if (this.count === 0) this.big.textContent = ''; }, 700); }
    const t = Math.max(0, G.t - R.t0), at = P.near(pl.x, pl.z);
    this.play(R, r, at.s, left, dt);
    // gates every 30 m in order; the next two show as rings. Up to three may be cut off by a shorter way round
    if (left <= 0) for (let k = 0; k <= R.c.c.skip; k++) { const gs = Math.min((R.gate + k) * GATE, P.L), g = P.at(gs); if (Math.hypot(pl.x - g.x, pl.z - g.z) < REACH) { if (gs >= P.L) { this.finish(t); return; } R.gate += k + 1; break; } if (gs >= P.L) break; }
    for (const [i, ring] of this.rings.entries()) { const d = Math.min((R.gate + i) * GATE, P.L), q = P.at(d); ring.visible = d <= P.L && (i === 0 || d < P.L); ring.position.set(q.x, q.y + 2.5, q.z); ring.rotation.y = P.dir(d); }
    // boost pads
    for (const d of R.pads) { const q = P.at(d); if (Math.hypot(pl.x - q.x, pl.z - q.z) < 2.6 && r.speed > 2 && left <= 0) { r.speed = Math.min(r.speed * 1.35 + 3, 30); G.snd.ui('found'); R.pads = R.pads.filter(x => x !== d); break; } }
    // off course for too long ends it
    R.off = at.d > 45 ? R.off + dt : 0; if (R.off > 5) { this.stop('Off course. Trial over.'); return; }
    // record and play the ghost
    if (left <= 0 && (R.recT -= dt) <= 0) { R.recT = .1; R.rec.push(Math.round(pl.x * 10), Math.round(pl.z * 10), Math.round(r.yaw * 100)); }
    if (this.ghost && R.ghost.length && left <= 0) { const k = t * 10, i = Math.min(Math.floor(k), R.ghost.length / 3 - 2), f = k - i, A = R.ghost, x = lerp(A[i * 3], A[i * 3 + 3], f) / 10, z = lerp(A[i * 3 + 1], A[i * 3 + 4], f) / 10; this.ghost.g.position.set(x, G.world.T.at(x, z), z); this.ghost.g.rotation.y = A[i * 3 + 2] / 100 + (r.kind === 'car' ? 0 : 0); this.ghost.g.visible = i >= 0; }
    // rivals ride the course at their own pace, with a little rubber band
    for (const b of R.bots) {
      const car = R.kind === 'car', goal = P.L / (R.c.par * (car ? .64 : 1) * b.r.k), you = at.s, gap = you - b.s, want = left > 0 ? 0 : goal * (1 + clamp(gap / 120, -.15, .15) * (b.r.fight / .06)) * (b.done ? 0 : 1) * (b.spin > 0 ? 0 : b.nag > 0 ? .55 : 1); b.v = lerp(b.v, want, damp(b.spin > 0 ? 5 : 1.2, dt)); b.spin -= dt; b.nag -= dt; b.s += b.v * dt;
      if (!b.done && b.s >= P.L) { b.done = t; G.ui.bark(b.p.root, b.r.win); }
      if (gap > 3 && gap < 8 && b.said < G.t) { b.said = G.t + 20; G.ui.bark(b.p.root, b.r.pass); }
      const q = P.at(b.s + 0), side = b.side, a = P.dir(b.s), bx = q.x - Math.cos(a) * side, bz = q.z + Math.sin(a) * side, lip = G.kart.lip(bx, bz, a, b.v); if (lip && b.hop <= .02) b.vy = lip; b.vy -= 13.5 * dt; b.hop = Math.max(0, b.hop + b.vy * dt); if (!b.hop) b.vy = Math.max(b.vy, -1); b.g.g.position.set(bx, G.world.T.at(bx, bz) + b.hop, bz); b.g.g.rotation.set(-clamp(b.hop ? b.vy * .05 : 0, -.3, .3), a + Math.max(0, b.spin) * 9.6, 0, 'YXZ'); if (car) { b.st.roll += b.v * dt * 3; const m = b.g.g.children[0] as THREE.InstancedMesh, w = m.geometry.attributes.aRoll as THREE.InstancedBufferAttribute | undefined; if (w) { w.array[0] = b.st.roll % (Math.PI * 10); w.needsUpdate = true; } if (G.ui && b.said > G.t + 19.9) G.snd.hornAt(bx, 0, bz); continue; } b.st.speed = b.v; b.st.t = G.t; b.st.roll += b.v * dt * 3; b.p.play('Idle_Loop', .2); b.p.update(dt); const bk = G.veh.baked('scooter'); if (bk) ridePose(b.p, 'scooter', bk, b.g.g, b.st);
    }
    const ahead = R.bots.filter(b => b.s > at.s).length; this.box.innerHTML = `<small>${R.c.n}</small><b>${fmt(t)}</b><small>Gate ${R.gate} of ${Math.ceil(P.L / GATE)}${R.bots.length ? ` · ${ahead ? `${['1st', '2nd', '3rd'][ahead]}` : '1st'}` : ''}</small>`;
  }
  /** Items: who picks what up, who uses it on whom. The same rules the server runs, with the rivals fed in. */
  private play(R: Run, r: { yaw: number; speed: number }, mine: number, left: number, dt: number) {
    if (left > 0) return; const now = G.t * 1000, pos = [{ id: ME, s: mine, yaw: r.yaw }, ...R.bots.filter(b => !b.done).map(b => ({ id: b.id, s: b.s, yaw: b.g.g.rotation.y }))].sort((a, b) => b.s - a.s); R.it.tick(now);
    pos.forEach((q, i) => { const p = this.who.pos(q.id)!; R.it.move(q.id, p.x, p.z, now, pos.length > 1 ? i / (pos.length - 1) : .5); });
    const use = (id: string) => { const i = pos.findIndex(q => q.id === id), p = this.who.pos(id)!; return R.it.use(id, p.x, p.z, pos[i].yaw, now, pos[i - 1]?.id); };
    if (R.it.has.get(ME) && !G.ui.blocking && G.input.consume('sab')) use(ME);
    for (const b of R.bots) { if (b.done || !R.it.has.has(b.id)) { b.use = 1.5 + Math.random() * 3; continue; } if ((b.use -= dt) < 0) { use(b.id); b.use = 1; } }
    const ev = R.it.ev.splice(0); for (const e of ev) { const b = R.bots.find(q => q.id === e.id), to = e.k === 'use' && e.to ? R.bots.find(q => q.id === e.to) : undefined; if (b && e.k === 'spin') b.spin = 1.3; if (b && e.k === 'use' && e.item === 'boost') b.v = b.v * 1.3 + 4; if (to) to.nag = 4; }
    G.kart.events(ev); G.kart.sync(R.it.state(), R.it.has.get(ME));
  }
  private finish(t: number) {
    const R = this.run!, key = R.c.id + ':' + R.kind, b = this.best[key], better = !b || t < b.t, beat = R.bots.length ? R.bots.every(q => !q.done || q.done > t) : t <= R.c.par;
    if (beat) G.secret?.raced();
    if (better) this.best[key] = { t, g: R.rec.slice(0, 6000) }; const top = (this.best[key].top ??= []) as number[]; top.push(t); top.sort((a, c) => a - c); top.length = Math.min(5, top.length);
    const rw = G.econ.reward(beat ? 'raceWin' : 'race', 'trial:' + R.c.id); const rows = [...R.bots.map(q => [q.r.n, q.done || Infinity] as [string, number]), ['You', t] as [string, number]].sort((a, c) => a[1] - c[1]);
    G.ui.banner(beat ? 'You win!' : 'Finished', `${R.c.n}: ${fmt(t)}${better ? ' · new best' : ` · best ${fmt(b!.t)}`}\n${rows.map((q, i) => `${i + 1}. ${q[0]} ${q[1] < Infinity ? fmt(q[1]) : '(still riding)'}`).join('\n')}\n+${rw.xp} XP${rw.money ? `, ${'$' + rw.money}` : ''}`, true);
    this.stop(''); void G.game.save();
  }
  private stop(msg: string) {
    const R = this.run; if (!R) return; for (const b of R.bots) { b.p.root.removeFromParent(); b.g.free(); } this.ghost?.free(); this.ghost = undefined; this.pads.clear(); for (const r of this.rings) r.visible = false; G.kart.lay(null); this.run = null; this.box.style.display = 'none'; this.big.style.display = 'none'; this.count = -1; if (msg) G.ui.toast(msg, 'warn');
  }
  /** Best times for the phone: course, vehicle, time. */
  table() { return Object.entries(this.best).map(([k, v]) => { const [id, kind] = k.split(':'); return { n: COURSES.find(c => c.id === id)?.n ?? id, kind, t: v.t, top: v.top ?? [v.t] }; }); }
}
export const fmt = (t: number) => `${Math.floor(t / 60)}:${(t % 60).toFixed(1).padStart(4, '0')}`;
/** Start and finish: two posts and a banner across the street. */
function arch(p: THREE.Vector3, yaw: number, t: string, c: string) {
  const g = new THREE.Group(), M = new THREE.MeshStandardMaterial({ color: '#2b1a52', roughness: .5 }); for (const s of [-1, 1]) { const m = new THREE.Mesh(new THREE.CylinderGeometry(.18, .18, 5.6), M); m.position.set(s * 6.5, 2.8, 0); m.castShadow = true; g.add(m); }
  const cv = document.createElement('canvas'); cv.width = 1024; cv.height = 128; const x = cv.getContext('2d')!; x.fillStyle = '#2b1a52'; x.fillRect(0, 0, 1024, 128); x.fillStyle = c; x.font = 'bold 64px system-ui'; x.textAlign = 'center'; x.fillText(t.toUpperCase(), 512, 86, 990); const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace;
  const b = new THREE.Mesh(new THREE.BoxGeometry(13, 1.2, .12), [M, M, M, M, new THREE.MeshStandardMaterial({ map: tx }), new THREE.MeshStandardMaterial({ map: tx })]); b.position.y = 5.2; g.add(b); g.position.copy(p); g.rotation.y = yaw; return g;
}
/** A glowing chevron on the road. */
function boostPad() {
  const cv = document.createElement('canvas'); cv.width = 128; cv.height = 256; const x = cv.getContext('2d')!; x.fillStyle = '#ff8a1a'; x.fillRect(0, 0, 128, 256); x.fillStyle = '#fff6b0'; for (let i = 0; i < 3; i++) { x.beginPath(); const y = 40 + i * 70; x.moveTo(14, y + 40); x.lineTo(64, y); x.lineTo(114, y + 40); x.lineTo(114, y + 62); x.lineTo(64, y + 22); x.lineTo(14, y + 62); x.fill(); }
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; const m = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 4.4), new THREE.MeshStandardMaterial({ map: t, emissive: '#ff8a1a', emissiveIntensity: .8, transparent: true, opacity: .95, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 })); m.rotation.x = -Math.PI / 2; m.rotation.z = Math.PI; const g = new THREE.Group(); g.add(m); return g;
}
