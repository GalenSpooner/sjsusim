// Pizza runs up the Ave: one player drives, a friend stands on the roof and throws. The server runs every run on a campus; the game runs its own when you are alone.
/** Where a run starts, next to the delivery car, and where the car is parked facing. */
export const SIGN = [-564.9, -72.6], CAR = [-566.6, -84, Math.PI];
/** Doormats along the Ave, both sidewalks. A run uses STOPS of them, nearest first. */
export const MATS = [[-562, -128], [-578.2, -168], [-562, -206], [-578.2, -262], [-562, -300], [-578.2, -352], [-562, -392], [-578.2, -440], [-562, -498], [-578.2, -548], [-562, -592], [-578.2, -636]];
export const STOPS = 5, BOXES = 9, RUN_MS = 170000, SHOW_MS = 9000;
/** How close to the mat a box must land, and how far it may have been thrown. */
export const NEAR = 3.2, FAR = 45;

export class Pizza {
  constructor() { this.runs = []; this.n = 0; this.ev = []; }
  of(id) { return this.runs.find(r => r.crew.includes(id)); }
  start(id, now, rnd = Math.random) {
    if (this.of(id)) return false; const pick = MATS.map((m, i) => [rnd(), i]).sort((a, b) => a[0] - b[0]).slice(0, STOPS).map(q => q[1]).sort((a, b) => a - b);
    this.runs.push({ n: ++this.n, crew: [id], stops: pick.map(i => ({ x: MATS[i][0], z: MATS[i][1], by: '', off: 0 })), left: BOXES, startAt: now, endAt: now + RUN_MS, over: false }); return true;
  }
  /** Climbs onto the roof of the car of run n. */
  join(id, n) { const r = this.runs.find(q => q.n === n); if (!r || r.over || r.crew.length > 1 || this.of(id)) return false; r.crew.push(id); return true; }
  /** The driver ends the run for both; a thrower who goes only frees the roof. */
  quit(id) { const r = this.of(id); if (!r) return false; if (r.crew[0] === id) this.runs = this.runs.filter(q => q !== r); else r.crew.length = 1; return true; }
  /** A box thrown by id, who is at px, pz, came to rest at x, z. */
  land(id, x, z, px, pz, now) {
    const r = this.of(id); if (!r || r.over || r.left < 1 || ![x, z, px, pz].every(Number.isFinite) || Math.hypot(x - px, z - pz) > FAR * 2.5) return false; r.left--;
    const s = r.stops.filter(q => !q.by).map(q => [Math.hypot(q.x - x, q.z - z), q]).sort((a, b) => a[0] - b[0])[0]; if (s && s[0] <= NEAR) { s[1].by = id; s[1].off = +s[0].toFixed(1); this.ev.push({ k: 'hit', n: r.n, by: id, i: r.stops.indexOf(s[1]), off: s[1].off }); } else this.ev.push({ k: 'miss', n: r.n, by: id, off: s ? +s[0].toFixed(1) : 0 });
    if (!r.left || r.stops.every(q => q.by)) this.end(r, now); return true;
  }
  end(r, now) { r.over = true; r.took = now - r.startAt; r.early = Math.max(0, r.endAt - now); r.endAt = now + SHOW_MS; }
  tick(now) { let ch = false; for (const r of [...this.runs]) if (now >= r.endAt) { ch = true; if (r.over) this.runs = this.runs.filter(q => q !== r); else this.end(r, now); } return ch; }
  state() { return this.runs; }
  take() { return { runs: this.runs, ev: this.ev.splice(0) }; }
}
