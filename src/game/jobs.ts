/** Jobs: 45 second shifts on The Ave, each a small 3D minigame with a score, pay, XP and a tip for doing well. Local to each player. The two kitchens are longer, shared, and live in kitchen/.
 * Walk to the job's shop on the Ave and press E at the door. Each job needs its level (JOBS in econ.data.ts) and one shift of the job before it.
 * This file runs the shift: its screen, clock, score and pay. The games are in shift/, on the shared Stage from shift/stage.ts. */
import * as THREE from 'three';
import { G } from '../core/ctx';
import { h, btn } from '../ui/dom';
import { JOBS, SHIFT, type Job } from './econ.data';
import { usd } from './econ';
import { Stage, type Shift } from './shift/stage';
import type { Fronts } from './front/front';

type Prompt = { label: string; go: () => void; d: number; key?: 'use' | 'ride' };
/** Each job's game, loaded when first played. */
const GAMES: Record<string, () => Promise<(s: Stage) => Promise<Shift>>> = {
  qa: () => import('./shift/qa').then(m => m.qa), line: () => import('./shift/street').then(m => m.line), parking: () => import('./shift/street').then(m => m.parking),
  goose: () => import('./shift/goose').then(m => m.goose), mascot: () => import('./shift/stadium').then(m => m.mascot), dentist: () => import('./shift/giant').then(m => m.dentist), space: () => import('./shift/space').then(m => m.space),
};
const KEY: Record<string, string> = { ' ': 'Space' }, ALIAS: Record<string, string> = { ArrowLeft: 'a', ArrowRight: 'd', ArrowUp: 'w', ArrowDown: 's', Enter: ' ' }, norm = (k: string) => ALIAS[k] ?? (k.length === 1 ? k.toLowerCase() : k);
interface On { j: Job; s: Stage; g?: Shift; el: HTMLElement; score: number; best: number; run: number; left: number; state: 'ready' | 'play' | 'done'; clock?: () => void; card?: HTMLElement }

export class Jobs {
  /** The shop fronts where the jobs are. */ fronts?: Fronts; on?: On; /** Drawn instead of the world while a shift runs. */ view: { scene: THREE.Scene; cam: THREE.PerspectiveCamera } | null = null;
  /** One shift of this job done before? */
  did(id: string) { return G.s.firsts.includes('job:' + id); }
  /** Why a job is not open yet, or '' when it is. */
  locked(j: Job) { const i = JOBS.indexOf(j); if (G.econ.level < j.lvl) return `Needs level ${j.lvl}`; if (i > 0 && !this.did(JOBS[i - 1].id)) return `Do a shift as ${JOBS[i - 1].n} first`; return ''; }
  init() { void import('./front/front').then(m => (this.fronts = new m.Fronts()).init()).catch(e => console.error('fronts', e)); }
  prompts(L: Prompt[]) {
    const p = G.player.p; for (const j of JOBS) { const d = Math.hypot(p.x - j.at[0], p.z - j.at[1]); if (d > 3.5) continue; const r = G.kitchen.friends(j.id); if (r) { L.push({ label: `Join ${G.kitchen.name(r.crew[0])}’s shift at ${j.place} (${r.crew.length} of 4)`, go: () => void this.start(j), d }); continue; } const why = this.locked(j); L.push({ label: why ? `${j.place}: ${why}` : `Start a shift: ${j.n}`, go: () => why ? G.ui.toast(why, 'warn') : void this.start(j), d }); }
  }
  /** Builds the job's stage and explains it. The clock starts when the player says so. */
  async start(j: Job) {
    if (this.on) return; if (!GAMES[j.id]) { await G.kitchen.open(j); return; } const el = G.ui.modal('job', () => this.quit()); el.classList.add('clear', 'sf'); const s = new Stage(), o: On = this.on = { j, s, el, score: 0, best: 0, run: 0, left: SHIFT, state: 'ready' }, gone = () => this.on !== o;
    await G.ui.fade(true); let g: Shift; try { g = await (await GAMES[j.id]())(s); } catch (e) { console.error('shift', e); G.ui.toast('This shift was cancelled.', 'warn'); if (!gone()) G.ui.close(); await G.ui.fade(false); return; } if (gone()) { s.dispose(); await G.ui.fade(false); return; } o.g = g;
    const top = h('div', 'sfTop'), who = h('div', 'sfWho'), clock = h('div', 'sfClock'), pts = h('div', 'sfPts'), goal = h('span'), gb = h('i'), num = h('b', '', '0'), tm = h('b', '', String(SHIFT)), ring = h('i'), keys = h('div', 'sfKeys'), run = h('em'); who.append(h('strong', '', j.place), h('span', '', j.n)); clock.append(tm, ring); goal.append(gb); pts.append(num, goal, h('small', '', `Tip at ${j.good}`), run); top.append(who, clock, pts); el.append(top, s.layer, keys);
    for (const k of g.keys) { const b = h('button', k.k === ' ' ? 'wide' : ''); b.append(h('kbd', '', KEY[k.k] ?? k.k.toUpperCase()), h('span', '', k.n)); b.type = 'button'; b.tabIndex = -1; b.dataset.k = k.k; let dn = false; b.onpointerdown = e => { e.preventDefault(); e.stopPropagation(); dn = true; this.press(k.k, true); }; b.onpointerup = b.onpointerleave = () => { if (dn) { dn = false; this.press(k.k, false); } }; keys.append(b); }
    s.score = n => { if (o.state !== 'play') return; o.score = Math.max(0, o.score + n); o.run = n > 0 ? o.run + 1 : 0; o.best = Math.max(o.best, o.run); num.textContent = String(o.score); pts.classList.remove('bump', 'ouch'); void pts.offsetWidth; pts.classList.add(n > 0 ? 'bump' : 'ouch'); gb.style.transform = `scaleX(${Math.min(1, o.score / j.good)})`; pts.classList.toggle('tip', o.score >= j.good); run.textContent = o.run > 2 ? `${o.run} in a row` : ''; if (n > 0) G.snd.roy('note', 284 * 2 ** (Math.min(12, o.run) / 12)); };
    o.clock = () => { const n = Math.ceil(o.left); if (tm.textContent !== String(n)) { tm.textContent = String(n); clock.classList.toggle('low', n <= 10); if (n <= 5 && n > 0) G.snd.ui('click'); } ring.style.transform = `scaleX(${o.left / SHIFT})`; };
    const intro = h('div', 'sfCard'), go = btn('Start the shift', () => this.go(), 'btn'); intro.append(h('h2', '', j.n), h('p', '', g.how), go); el.append(intro); o.card = intro;
    const at = (e: PointerEvent) => s.ptr.set(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2); el.onpointermove = e => { at(e); g.point?.('move'); }; el.onpointerdown = e => { if (o.state !== 'play') return; at(e); s.down = true; g.point?.('down'); }; el.onpointerup = el.onpointercancel = () => { if (s.down) { s.down = false; g.point?.('up'); } };
    addEventListener('keydown', this.kd); addEventListener('keyup', this.ku); s.step(.001); try { await G.r.compileAsync(s.scene, s.cam); } catch { /* compiled on first use instead */ } if (gone()) { await G.ui.fade(false); return; } this.view = s; go.focus(); await G.ui.fade(false);
  }
  private kd = (e: KeyboardEvent) => { if (this.on?.state !== 'play' || e.key === 'Escape' || e.key === 'Tab' || e.ctrlKey || e.metaKey || e.altKey) return; e.preventDefault(); if (!e.repeat) this.press(norm(e.key), true); };
  private ku = (e: KeyboardEvent) => { if (this.on?.state === 'play') this.press(norm(e.key), false); };
  private press(k: string, d: boolean) { const o = this.on; if (!o?.g || o.state !== 'play') return; o.el.querySelector(`.sfKeys [data-k="${CSS.escape(k)}"]`)?.classList.toggle('on', d); o.g.key?.(k, d); }
  /** A gamepad, read here because the campus controls are off while a window is open. A is Space, the left stick and the d-pad are WASD. The stick also moves the pointer, for the drill. At the QA lab the d-pad picks an answer instead. */
  private pad(o: On, dt: number) {
    const g = [...navigator.getGamepads?.() ?? []].find(q => q?.connected); if (!g) { this.padOn.clear(); return; } const b = (n: number) => !!g.buttons[n]?.pressed, x = g.axes[0] ?? 0, y = g.axes[1] ?? 0, qa = o.j.id === 'qa', now = new Set<string>();
    if (b(0)) now.add(' '); if (qa) [14, 12, 15, 13].forEach((n, i) => { if (b(n)) now.add(String(i + 1)); }); else { if (x < -.5 || b(14)) now.add('a'); if (x > .5 || b(15)) now.add('d'); if (y < -.5 || b(12)) now.add('w'); if (y > .5 || b(13)) now.add('s'); }
    if (Math.hypot(x, y) > .18) o.s.ptr.set(Math.max(-1, Math.min(1, o.s.ptr.x + x * 1.5 * dt)), Math.max(-1, Math.min(1, o.s.ptr.y - y * 1.5 * dt)));
    for (const k of now) if (!this.padOn.has(k)) this.press(k, true); for (const k of this.padOn) if (!now.has(k)) this.press(k, false); this.padOn = now;
  }
  private padOn = new Set<string>();
  private go() { const o = this.on; if (!o?.g || o.state !== 'ready') return; o.state = 'play'; o.card?.remove(); (document.activeElement as HTMLElement | null)?.blur(); G.snd.ui('mission'); o.g.start(); }
  /** One frame of the shift. */
  update(real: number) { if (!this.view) this.fronts?.update(real); const o = this.on; if (!o?.g || !this.view) return; const dt = o.s.step(real); if (o.state === 'play') { this.pad(o, real); o.left = Math.max(0, o.left - real); o.clock?.(); } o.g.update(dt); if (o.state === 'play' && o.left <= 0) this.finish(); }
  private quit() { const o = this.on; if (!o) return; this.on = undefined; this.view = null; removeEventListener('keydown', this.kd); removeEventListener('keyup', this.ku); if (o.g) o.s.dispose(); }
  /** Pays for the shift and prints the pay slip. */
  private finish() {
    const o = this.on!, j = o.j, k = 'job:' + j.id; o.state = 'done'; const good = o.score >= j.good, pay = j.base + o.score * j.pay + (good ? j.tip : 0), r = G.econ.reward('job', j.id), was = G.s.stats[k] ?? 0; G.s.stats[k] = Math.max(was, o.score);
    G.econ.money(pay, `${j.n} shift at ${j.place}`); G.s.stats.shifts = (G.s.stats.shifts ?? 0) + 1; G.snd.roy(good ? 'fanfare' : 'ping'); if (good) o.s.burst(o.s.look, ['#e5a823', '#0055a2', '#fff'], 60, { v: 3, d: 1.4 });
    const c = h('div', 'sfCard slip'), t = h('table'), row = (a: string, b: string, cls = '') => { const q = h('tr', cls); q.append(h('th', '', a), h('td', '', b)); t.append(q); }; c.append(h('small', '', j.place), h('h2', '', good ? 'Great shift' : 'Shift over'), t); row('Turning up', usd(j.base)); row(`${o.score} points at ${usd(j.pay)}`, usd(o.score * j.pay)); row(good ? 'Tip' : `Tip (needs ${j.good})`, good ? usd(j.tip) : usd(0)); row('Paid', usd(pay), 'sum');
    c.append(h('p', '', `+${r.xp} XP. Best run: ${o.best} in a row.${o.score > was && was ? ` New best score, up from ${was}.` : ` Best score: ${Math.max(was, o.score)}.`}`)); const nx = JOBS[JOBS.indexOf(j) + 1]; if (nx && r.first) c.append(h('p', '', this.locked(nx) ? `Next: ${nx.n} at ${nx.place}. ${this.locked(nx)}.` : `New job open: ${nx.n} at ${nx.place}.`));
    const b = h('div', 'sfEnd'), dn = btn('Done', () => G.ui.close(), 'btn'); b.append(dn, btn('Another shift', () => { G.ui.close(); void this.start(j); }, 'btn alt')); c.append(b); o.el.append(c); dn.focus(); void G.game.save();
  }
  /** Puts a waypoint on a job's door. */
  mark(j: Job) { G.game.mark(j.at[0], j.at[1], j.place); }
}
