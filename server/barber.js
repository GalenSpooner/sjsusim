// The barbershop on the Quad: who sits in which chair, who cuts, and the hair as it is cut. The server runs it for a campus; the game runs its own when you are alone.
export const CHAIRS = 6, CELLS = 480, WAIT = 4500;
const bare = () => new Uint8Array(CELLS).fill(15);
/** A haircut as text (src/npc/cut.ts): one byte per spot of the scalp. */
const unpack = s => { if (typeof s !== 'string' || s.length !== 640 || !/^[A-Za-z0-9+/]+$/.test(s)) return bare(); const b = atob(s), o = new Uint8Array(CELLS); for (let i = 0; i < CELLS; i++) o[i] = b.charCodeAt(i); return o; };
const pack = c => { let s = ''; for (const b of c) s += String.fromCharCode(b); return btoa(s); };

export class Barbers {
  constructor() { /** c: the player in the chair, npc: a student instead (a number their looks and wishes come from), b: the player cutting or 'house'. */ this.ch = Array.from({ length: CHAIRS }, () => ({ c: '', b: '', npc: 0, at: 0, next: 0, cut: null })); this.ev = []; }
  of(id) { return this.ch.findIndex(s => s.c === id || s.b === id); }
  seat(i) { return Number.isInteger(i) ? this.ch[i] : undefined; }
  /** A player sits down, with the hair they have. */
  sit(id, i, cut, now) { const s = this.seat(i); if (!s || s.c || s.npc || this.of(id) >= 0) return false; s.c = id; s.cut = unpack(cut); s.at = now; return true; }
  /** A player takes the clippers. */
  barb(id, i, now) { const s = this.seat(i); if (!s || s.b || this.of(id) >= 0) return false; s.b = id; s.next = now + WAIT; return true; }
  /** The player in the chair asks for the house barber. Their own game does the cutting. */
  house(id) { const s = this.ch[this.of(id)]; if (!s || s.c !== id || s.b) return false; s.b = 'house'; return true; }
  /** Pairs of spot (two bytes) and new value. Returns the chair, or -1 when this player may not cut here. */
  snip(id, d) {
    const i = this.of(id), s = this.ch[i]; if (!s?.cut || !(s.b === id || s.b === 'house' && s.c === id) || !(d instanceof Uint8Array) || d.length % 3 || d.length > CELLS * 3 || !d.length) return -1;
    for (let k = 0; k < d.length; k += 3) { const c = d[k] | d[k + 1] << 8; if (c < CELLS) s.cut[c] = d[k + 2]; } return i;
  }
  clear(s, now) { s.c = ''; s.npc = 0; s.cut = null; s.next = now + WAIT; if (s.b === 'house') s.b = ''; }
  /** The cut is finished: the barber says so, or the customer of the house barber. */
  done(id, now) { const i = this.of(id), s = this.ch[i]; if (!s || !(s.c || s.npc) || !(s.b === id || s.b === 'house' && s.c === id)) return false; this.ev.push({ k: 'done', i, c: s.c, npc: s.npc, b: s.b, cut: pack(s.cut) }); this.clear(s, now); return true; }
  /** Gets up, or puts the clippers down. A player keeps whatever has been cut by then. */
  leave(id, now) { const i = this.of(id), s = this.ch[i]; if (!s) return false; if (s.c === id || s.npc) this.ev.push({ k: 'up', i, c: s.c, npc: s.npc, b: s.b, cut: pack(s.cut) }); if (s.c === id) this.clear(s, now); else { s.b = ''; if (s.npc) this.clear(s, now); } return true; }
  /** Students walk up to a barber with an empty chair. */
  tick(now, rnd = Math.random) { let ch = false; for (const s of this.ch) if (s.b && s.b !== 'house' && !s.c && !s.npc && now >= s.next) { s.npc = 1 + Math.floor(rnd() * 1e6); s.cut = bare(); s.at = now; ch = true; } return ch; }
  state() { return this.ch.map(s => ({ c: s.c, b: s.b, npc: s.npc, at: s.at, cut: s.cut ? pack(s.cut) : '' })); }
  take() { return { ch: this.state(), ev: this.ev.splice(0) }; }
}
