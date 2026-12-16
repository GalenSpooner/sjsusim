/** Challenges to other players: asking, answering, and the line between two browsers once a chess game or a mog battle starts. */
import { G } from '../core/ctx';
import type { Info } from './net';
import type { Other } from './others';

export type Kind = 'chess' | 'mog';
interface Wire { op: string; id: string; t?: string; n?: number; k?: string; v?: number; from?: string; game?: Kind; why?: string; slot?: 0 | 1; white?: boolean; with?: string; seed?: number }
const NAME: Record<Kind, string> = { chess: 'chess', mog: 'a mog battle' }, WAIT = 90000;

/** One running game, as this browser sees it. The other browser has the mirror image. */
export class Match {
  closed = false; why = ''; /** The other player's move, as the board's own number for it. */ onMove: (m: number) => void = () => { }; /** Something other than a move: 'resign', 'again'. */ onNote: (k: string) => void = () => { }; /** The other player is gone, or the line dropped. */ onEnd: (why: string) => void = () => { }; /** Both want another game, and white has changed hands. */ onRematch: () => void = () => { };
  private got = new Map<string, number>(); private waits = new Map<string, (v: number | null) => void>();
  constructor(readonly id: string, readonly game: Kind, readonly slot: 0 | 1, public white: boolean, readonly seed: number, readonly who: Info) { }
  private send(d: Record<string, unknown>) { if (!this.closed) void G.net.duel({ ...d, id: this.id }); }
  /** Plays a move on the other side's board. */
  move(n: number) { this.send({ op: 'msg', t: 'mv', n }); }
  note(k: string) { this.send({ op: 'msg', t: 'sy', k }); }
  again() { this.send({ op: 'again' }); }
  /** Ends the game for both: the other player wins. */
  end() { if (this.closed) return; this.send({ op: 'end' }); this.close('quit'); }
  /** Waits until the other player reaches the same point, and gives back the number they sent along. Null when they leave or take too long. */
  async sync(k: string, v = 0, ms = WAIT): Promise<number | null> {
    if (this.closed) return null; this.send({ op: 'msg', t: 'sy', k, v }); if (this.got.has(k)) { const r = this.got.get(k)!; this.got.delete(k); return r; }
    return new Promise(ok => { const t = setTimeout(() => { this.waits.delete(k); ok(null); }, ms); this.waits.set(k, v => { clearTimeout(t); ok(v); }); });
  }
  /** A message from the other player. */
  hear(d: Wire) {
    if (d.t === 'mv' && typeof d.n === 'number') this.onMove(d.n); else if (d.t === 'sy' && d.k) { const w = this.waits.get(d.k); if (w) { this.waits.delete(d.k); w(d.v ?? 0); } else if (d.k === 'resign' || d.k === 'again') this.onNote(d.k); else this.got.set(d.k, d.v ?? 0); }
  }
  /** A new game with the same player. */
  restart(white: boolean) { this.white = white; this.got.clear(); for (const w of this.waits.values()) w(null); this.waits.clear(); this.onRematch(); }
  close(why: string) { if (this.closed) return; this.closed = true; this.why = why; for (const w of this.waits.values()) w(null); this.waits.clear(); this.onEnd(why); }
}

export class Duels {
  match?: Match; private asking = ''; private askedName = ''; private incoming = ''; private held?: Other;
  /** True while a mog battle is on: the others see nothing of the two fighters at the ring. */
  get hidden() { return this.match?.game === 'mog'; }
  /** Nothing else going on that a game would cut off. */
  private free() { const P = G.player; return G.playing && G.net.on && !G.net.lost && !this.match && !G.game.scene && !G.ui.blocking && !G.royale.on && !G.titan?.on && !G.mog.on && !G.chess.on && !G.ss.flying && !G.undead?.on && !G.rag.down && P.mode === 'foot' && !G.veh.cur && !P.frozen; }
  /** Offers a challenge to anyone close enough to talk to. */
  prompts(L: { label: string; go: () => void; d: number }[]) {
    if (!G.net.on || this.asking || !this.free()) return; const p = G.player.p;
    for (const o of G.others.map.values()) { if (!o.s || !o.person || o.s.mode !== 'foot' || o.s.busy || o.taken) continue; const d = Math.hypot(o.x - p.x, o.z - p.z); if (d < 3.2 && Math.abs(o.y - p.y) < 1.8) L.push({ label: `Challenge ${o.name}`, go: () => void this.pick(o), d: d + .3 }); }
  }
  private async pick(o: Other) {
    const i = await G.ui.choose(`Challenge ${o.name}`, ['Chess', 'Mog battle', 'Never mind']); if (i < 0 || i > 1 || !G.net.on || G.net.lost || this.match || this.asking) return;
    const r = await G.net.duel({ op: 'ask', to: o.info.pid, game: i ? 'mog' : 'chess' }); if (r.ok && r.id) { this.asking = r.id; this.askedName = o.name; G.ui.toast(`Asked ${o.name} to play ${NAME[i ? 'mog' : 'chess']}. They have 20 seconds.`, 'note'); return; }
    G.ui.toast(r.err === 'busy' ? `${o.name} is busy right now.` : r.err === 'slow' ? 'Give it a moment between challenges.' : r.err === 'mode' ? 'Challenges are not open on this campus.' : 'Could not reach them.', 'warn');
  }
  /** What the server says. */
  recv(d: Wire) {
    if (d.op === 'ask') void this.asked(d); else if (d.op === 'no') { if (d.id !== this.asking) return; this.asking = ''; G.ui.toast(d.why === 'late' ? `${this.askedName} did not answer.` : d.why === 'gone' ? `${this.askedName} is gone.` : `${this.askedName} said not right now.`, 'warn'); }
    else if (d.op === 'end') { if (d.id === this.incoming) { this.incoming = ''; if (G.ui.top === 'choose') G.ui.dropTop(); G.ui.toast('The challenge ran out.', 'warn'); } else if (d.id === this.match?.id) this.match.close(d.why ?? 'quit'); }
    else if (d.op === 'start') this.start(d); else if (d.op === 'msg' && d.id === this.match?.id) this.match.hear(d);
  }
  private async asked(d: Wire) {
    const who = G.net.members.get(d.from ?? ''); if (!who || !this.free() || this.incoming || this.asking) { void G.net.duel({ op: 'no', id: d.id }); return; }
    this.incoming = d.id; G.snd.ui('click'); const i = await G.ui.choose(`${who.name} challenges you to ${NAME[d.game ?? 'chess']}`, ['Accept', 'Not now']); if (this.incoming !== d.id) return; this.incoming = '';
    if (i !== 0) { void G.net.duel({ op: 'no', id: d.id }); return; } const r = await G.net.duel({ op: 'yes', id: d.id }); if (!r.ok) G.ui.toast('Too late. They are not waiting any more.', 'warn');
  }
  private start(d: Wire) {
    const M = this.match; if (M && M.id === d.id) { M.restart(!!d.white); return; }
    this.asking = ''; const who = G.net.members.get(d.with ?? ''), o = who && G.others.map.get(who.pid), id = d.id; if (!who || !o?.person || !this.free()) { void G.net.duel({ op: 'end', id }); if (who) G.ui.toast('Could not start the game.', 'warn'); return; }
    const m = this.match = new Match(id, d.game!, d.slot ?? 0, !!d.white, d.seed ?? 0, who); this.held = o; o.taken = true; o.person.root.visible = true; const done = () => { if (this.match === m) this.match = undefined; if (o.taken) { o.taken = false; o.person?.release(); } this.held = undefined; };
    void (d.game === 'chess' ? G.chess.online(m, o) : G.mog.online(m, o)).catch(e => console.error(e)).finally(done);
  }
  /** The line to the server dropped. */
  lost() { this.asking = ''; this.match?.close('lost'); }
  /** Runs the animation of the other player's character, which the game takes over while it lasts. */
  update(dt: number) { const o = this.held; if (o?.person) o.person.update(dt * (G.mog.on ? G.mog.rate : 1)); }
}
