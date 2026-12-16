// Challenges between two players on one campus: who asked whom, who is playing, and what they pass to each other.
// The server only relays. Each browser checks the other's moves itself, so a bad move ends the game and the other player wins.
import crypto from 'node:crypto';
import { isObj } from './validate.js';

export const GAMES = ['chess', 'mog'], ASK_MS = 20000;
const KEY = /^[a-z0-9]{1,8}$/;
export class Duels {
  constructor(campus) { this.c = campus; this.asks = new Map(); this.games = new Map(); this.asking = new Map(); this.playing = new Map(); this.last = new Map(); }
  tell(pid, d) { this.c.members.get(pid)?.socket?.emit('duel', d); }
  free(pid) { return !this.asking.has(pid) && !this.playing.has(pid); }
  /** One request from a player. Always answers with { ok }. */
  handle(m, d) {
    switch (d.op) {
      case 'ask': return this.ask(m, d);
      case 'yes': return this.answer(m, d.id, true);
      case 'no': return this.answer(m, d.id, false);
      case 'msg': return this.relay(m, d);
      case 'again': return this.again(m, d.id);
      case 'end': return this.end(m, d.id);
      default: return { ok: false };
    }
  }
  ask(m, d) {
    const to = typeof d.to === 'string' ? this.c.members.get(d.to) : null, now = Date.now();
    if (this.c.mode !== 'hang' || !GAMES.includes(d.game)) return { ok: false, err: 'mode' };
    if (!to || !to.socket || to === m) return { ok: false, err: 'none' };
    if (!this.free(m.pid) || !this.free(to.pid)) return { ok: false, err: 'busy' };
    if (now - (this.last.get(m.pid) ?? 0) < 2500) return { ok: false, err: 'slow' };
    this.last.set(m.pid, now); const id = crypto.randomBytes(6).toString('base64url'), timer = setTimeout(() => this.drop(id, 'late'), ASK_MS); timer.unref?.();
    this.asks.set(id, { id, from: m.pid, to: to.pid, game: d.game, timer }); this.asking.set(m.pid, id); this.asking.set(to.pid, id);
    this.tell(to.pid, { op: 'ask', id, from: m.pid, game: d.game }); return { ok: true, id };
  }
  /** Forgets a request and tells the one who made it why it ended. */
  drop(id, why) { const a = this.asks.get(id); if (!a) return; clearTimeout(a.timer); this.asks.delete(id); this.asking.delete(a.from); this.asking.delete(a.to); this.tell(a.from, { op: 'no', id, why }); if (why === 'late') this.tell(a.to, { op: 'end', id, why }); }
  answer(m, id, yes) {
    const a = this.asks.get(id); if (!a || a.to !== m.pid && a.from !== m.pid) return { ok: false, err: 'gone' };
    if (!yes) { if (a.from === m.pid) { clearTimeout(a.timer); this.asks.delete(id); this.asking.delete(a.from); this.asking.delete(a.to); this.tell(a.to, { op: 'end', id, why: 'cancel' }); } else this.drop(id, 'no'); return { ok: true }; }
    if (a.to !== m.pid) return { ok: false, err: 'gone' };
    clearTimeout(a.timer); this.asks.delete(id); this.asking.delete(a.from); this.asking.delete(a.to);
    const g = { id, game: a.game, p: [a.from, a.to], again: new Set(), seed: crypto.randomInt(1 << 30), white: crypto.randomInt(2) }; this.games.set(id, g); this.playing.set(a.from, id); this.playing.set(a.to, id); this.start(g); return { ok: true };
  }
  /** Tells both players the game begins. slot 0 asked, slot 1 was asked. */
  start(g) { g.again.clear(); g.p.forEach((pid, i) => this.tell(pid, { op: 'start', id: g.id, game: g.game, slot: i, white: i === g.white, with: g.p[1 - i], seed: g.seed })); }
  relay(m, d) {
    const g = this.games.get(d.id); if (!g || !g.p.includes(m.pid) || !isObj(d)) return { ok: false };
    const o = { op: 'msg', id: g.id, t: d.t }; if (d.t === 'mv') { if (!Number.isInteger(d.n) || d.n < 0 || d.n >= 1 << 22) return { ok: false }; o.n = d.n; } else if (d.t === 'sy') { if (typeof d.k !== 'string' || !KEY.test(d.k)) return { ok: false }; o.k = d.k; if (d.v !== undefined) { if (!Number.isFinite(d.v) || Math.abs(d.v) > 1e5) return { ok: false }; o.v = d.v; } } else return { ok: false };
    this.tell(g.p[g.p[0] === m.pid ? 1 : 0], o); return { ok: true };
  }
  again(m, id) { const g = this.games.get(id); if (!g || !g.p.includes(m.pid)) return { ok: false }; g.again.add(m.pid); const o = g.p[g.p[0] === m.pid ? 1 : 0]; if (g.again.size === 2) { g.white = 1 - g.white; this.start(g); } else this.tell(o, { op: 'msg', id, t: 'sy', k: 'again' }); return { ok: true }; }
  end(m, id) { const g = this.games.get(id); if (!g || !g.p.includes(m.pid)) return { ok: false }; this.over(g, m.pid, 'quit'); return { ok: true }; }
  over(g, by, why) { this.games.delete(g.id); for (const p of g.p) this.playing.delete(p); for (const p of g.p) if (p !== by) this.tell(p, { op: 'end', id: g.id, why }); }
  /** Someone left the campus or lost their line. */
  leave(pid) {
    this.last.delete(pid); const a = this.asking.get(pid); if (a) { const q = this.asks.get(a); if (q) { clearTimeout(q.timer); this.asks.delete(a); this.asking.delete(q.from); this.asking.delete(q.to); this.tell(q.from === pid ? q.to : q.from, q.from === pid ? { op: 'end', id: a, why: 'left' } : { op: 'no', id: a, why: 'gone' }); } }
    const g = this.games.get(this.playing.get(pid)); if (g) this.over(g, pid, 'left');
  }
}
