// A cook that plays a kitchen shift sensibly, for the tests and for the browser helper in kitchen.js.
import { PLACES, tiles, width, ready, SPEED } from '../../server/kitchen.js';

/** Steps from a floor tile to all others, and which floor tiles touch a station. */
export function dist(place, from) { const w = width(place), T = tiles(place), D = new Map([[from, 0]]), Q = [from]; for (const i of Q) for (const j of [i % w ? i - 1 : -1, i % w < w - 1 ? i + 1 : -1, i - w, i + w]) if (T[j] === '.' && !D.has(j)) { D.set(j, D.get(i) + 1); Q.push(j); } return D; }
export const beside = (place, i) => { const w = width(place); return [i % w ? i - 1 : -1, i % w < w - 1 ? i + 1 : -1, i - w, i + w].filter(j => tiles(place)[j] === '.'); };

/** One cook making one order at a time, walking at a human pace with a pause before each action. skill is seconds lost per action. */
export class Cook {
  constructor(K, id, skill) { Object.assign(this, { K, id, skill, free: 0, job: null, at: null }); }
  get r() { return this.K.of(this.id); }
  step(now) {
    if (now < this.free) return; const r = this.r; if (!r || r.ph !== 'play') return; if (this.todo) { const f = this.todo; this.todo = null; f(); return; } const a = this.think(r, now); if (!a) { this.free = now + 250; return; } const w = width(r.place), p = r.pos[this.id], from = Math.floor(p[1]) * w + Math.floor(p[0]), D = dist(r.place, from), to = beside(r.place, a.i).sort((x, y) => D.get(x) - D.get(y))[0];
    this.free = now + D.get(to) / SPEED * 1250 + this.skill * 1000; this.todo = () => { this.K.move(this.id, to % w + .5, Math.floor(to / w) + .5); if (a.work) { if (this.K.work(this.id, a.i, this.free)) this.busy = a.i; this.free += 100; } else { const h = r.hands[this.id]; if (this.K.use(this.id, a.i, this.free) && h?.k === 'dough') this.pie = a.i; } };
  }
  tile(r, f, near) { const w = width(r.place), p = r.pos[this.id], T = tiles(r.place), L = r.cells.map((c, i) => i).filter(i => f(T[i], r.cells[i], i) && beside(r.place, i).length); return L.sort((a, b) => Math.hypot(a % w - p[0], Math.floor(a / w) - p[1]) - Math.hypot(b % w - p[0], Math.floor(b / w) - p[1]))[0]; }
  think(r) {
    const h = r.hands[this.id], P = PLACES[r.place], go = i => i === undefined ? null : { i }, crate = k => this.tile(r, t => P.crates[t] === k), mine = r.orders.filter((o, i) => (i % r.crew.length) === r.crew.indexOf(this.id))[0] ?? (r.crew.length === 1 ? r.orders[0] : undefined);
    const on = r.cells.findIndex(c => c.by.includes(this.id)); if (on >= 0) return null;
    const fire = r.cells.findIndex(c => c.fire); if (fire >= 0) return h?.k === 'ext' ? { i: fire, work: true } : h ? go(this.tile(r, t => t === 'X')) : go(r.cells.findIndex(c => c.it?.k === 'ext')); if (h?.k === 'ext') return go(this.tile(r, t => t === 'E'));
    if (!mine) return h?.in?.length === 0 ? null : null; const want = P.menu[mine.m][1], plate = this.tile(r, (t, c, i) => c.it?.in && '-B'.includes(t) && c.it.in.every(k => want.includes(k)) && (c.it.own ?? (i === this.pie ? this.id : '')) === this.id && !c.it.box && c.it.s !== 2 && (c.it.k !== 'pizza' || !c.it.s)), put = () => go(this.tile(r, (t, c) => t === '-' && !c.it));
    if (h?.in) { h.own = this.id; if (!h.in.every(k => want.includes(k))) return go(this.tile(r, t => t === 'X')); if (h.k === 'pizza') { if (h.box) return go(this.tile(r, t => t === 'P')); if (h.s === 2) return go(this.tile(r, t => t === 'X')); if (h.s === 1) return go(this.tile(r, t => t === 'W')); return h.in.length === want.length ? go(this.tile(r, (t, c) => t === 'O' && !c.it)) : put(); } if (h.in.length === want.length) return go(this.tile(r, t => t === 'P')); return put(); }
    if (h) { if (h.s === 2) return go(this.tile(r, t => t === 'X')); if (ready(h)) return plate !== undefined && !r.cells[plate].it.in.includes(h.k) ? go(plate) : go(this.tile(r, t => t === 'X')); return h.k === 'patty' ? go(this.tile(r, (t, c) => t === 'G' && !c.it)) : go(this.tile(r, (t, c) => t === 'B' && !c.it)); }
    const out = this.tile(r, (t, c) => t === 'O' && c.it?.s === 1 && c.it.own === this.id); if (out !== undefined) return go(out); if (r.cells.some((c, i) => tiles(r.place)[i] === 'O' && c.it && !c.it.s && c.it.own === this.id)) return null;
    if (plate === undefined) { if (r.place === 'burger') return go(this.tile(r, t => t === 'W')); const raw = r.cells[this.pie]?.it?.k === 'dough' ? this.pie : undefined; return raw !== undefined ? { i: raw, work: true } : go(crate('dough')); }
    const need = want.filter(k => !r.cells[plate].it.in.includes(k)); if (!need.length) return go(plate);
    for (const k of need) { const ok = this.tile(r, (t, c) => c.it?.k === k && c.it.s === 1); if (ok !== undefined) return go(ok); const raw = this.tile(r, (t, c) => t === 'B' && c.it?.k === k && !c.it.s); if (raw !== undefined) return { i: raw, work: true }; }
    if (need.includes('patty') && !r.cells.some(c => c.it?.k === 'patty')) return go(crate('patty')); const k = need.find(q => q !== 'patty'); return k ? go(crate(k)) : null;
  }
}
const has = (a, b) => a.length === b.length && a.every(x => b.includes(x));
