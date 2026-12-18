// The rules of a race. The server runs one per campus, on any of the courses; the game runs its own when you are alone.
import { COURSES, Items, LOOP, MAX, course } from './courses.js';
const LEMON = COURSES[0];
export const PATH = LOOP, LENGTH = LEMON.L, GATES = LEMON.gates, REACH = LEMON.reach;
export const at = d => LEMON.at(d), grid = slot => LEMON.grid(slot);

export const OPEN_MS = 15000, COUNT_MS = 4000, LINGER_MS = 60000, MOST_MS = 8 * 60000, SHOW_MS = 14000, BOARD = 8;
/** idle, open (anyone may join), count (lined up), run, over (results). All times are the shared clock in ms. */
export class Race {
  constructor() { this.phase = 'idle'; this.course = 'lemon'; this.startAt = 0; this.endAt = 0; this.racers = new Map(); this.items = new Items(LEMON); /** Fastest times on this campus since it opened, by course. */ this.boards = {}; }
  get c() { return course(this.course); }
  /** id joins. The first one picks the course. */
  join(id, now, on = 'lemon', name = '') {
    if (this.phase === 'over') this.reset();
    if (this.phase === 'idle') { this.course = course(on).id; this.items = new Items(this.c); this.phase = 'open'; this.startAt = now + OPEN_MS + COUNT_MS; }
    if (this.phase !== 'open' || this.racers.has(id) || this.racers.size >= MAX) return false;
    let slot = 0; const used = new Set([...this.racers.values()].map(r => r.slot)); while (used.has(slot)) slot++;
    this.racers.set(id, { id, slot, gate: 0, time: 0, name, x: 0, z: 0, yaw: 0 }); return true;
  }
  leave(id) { if (!this.racers.delete(id)) return false; this.items.has.delete(id); if (!this.racers.size) this.reset(); return true; }
  reset() { this.phase = 'idle'; this.startAt = this.endAt = 0; this.racers.clear(); this.items.clear(); }
  /** Racers from first to last. */
  order() { const G = this.c.gates, d = r => { const g = G[Math.min(r.gate, G.length - 1)]; return Math.hypot(r.x - g.x, r.z - g.z); }; return [...this.racers.values()].sort((a, b) => (a.time || 1e15) - (b.time || 1e15) || b.gate - a.gate || d(a) - d(b)); }
  /** Feeds a racer's position. True when they passed a checkpoint, took a box or hit a brick. */
  move(id, x, z, now, yaw = 0) {
    const r = this.phase === 'run' && this.racers.get(id); if (!r || r.time) return false; const c = this.c, G = c.gates; r.x = x; r.z = z; r.yaw = yaw; let hit = false;
    for (let k = 0; k <= c.skip && r.gate + k < G.length; k++) { const g = G[r.gate + k]; if (Math.hypot(x - g.x, z - g.z) > c.reach) continue; r.gate += k + 1; hit = true; if (r.gate >= G.length) { r.time = now - this.startAt; this.endAt = Math.min(this.endAt, now + LINGER_MS); this.items.has.delete(id); this.post(r); return true; } break; }
    if (c.boxes.length) { const L = this.order().filter(q => !q.time), i = L.indexOf(r); if (this.items.move(id, x, z, now, L.length > 1 ? i / (L.length - 1) : 0)) hit = true; }
    return hit;
  }
  /** Uses the item id holds. */
  use(id, now) { const r = this.phase === 'run' && this.racers.get(id); if (!r || r.time) return false; const L = this.order().filter(q => !q.time), i = L.indexOf(r); return this.items.use(id, r.x, r.z, r.yaw, now, L[i - 1]?.id); }
  post(r) { if (!r.name) return; const L = this.boards[this.course] ??= [], was = L.find(e => e.n === r.name); if (was) { if (was.t <= r.time) return; was.t = r.time; } else L.push({ n: r.name, t: r.time }); L.sort((a, b) => a.t - b.t); if (L.length > BOARD) L.length = BOARD; }
  /** Moves the race on by the clock. True when something changed. */
  tick(now) {
    const was = this.phase;
    if (this.phase === 'open' && now >= this.startAt - COUNT_MS) this.phase = 'count';
    else if (this.phase === 'count' && now >= this.startAt) { this.phase = 'run'; this.endAt = this.startAt + MOST_MS; }
    else if (this.phase === 'run' && (now >= this.endAt || [...this.racers.values()].every(r => r.time))) { this.phase = 'over'; this.endAt = now + SHOW_MS; }
    else if (this.phase === 'over' && now >= this.endAt) this.reset();
    return (this.phase === 'run' && this.items.tick(now)) || was !== this.phase;
  }
  state() { return { phase: this.phase, course: this.course, startAt: this.startAt, endAt: this.endAt, racers: [...this.racers.values()].map(({ id, slot, gate, time }) => ({ id, slot, gate, time, item: this.items.has.get(id) })), items: this.items.state(), boards: this.boards }; }
  /** The state plus what just happened. Each thing is reported once. */
  take() { return { ...this.state(), ev: this.items.ev.splice(0) }; }
}
