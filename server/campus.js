// One running copy of campus ("server" in the game's menus) and everyone on it.
import crypto from 'node:crypto';
import { STATE } from './validate.js';
import { Race } from './race.js';
import { Royale } from './royale.js';
import { Duels } from './duel.js';
import { Pals } from './pals.js';
import { Missions } from './mission.js';

const id = n => crypto.randomBytes(n).toString('base64url');
export class Member {
  constructor(slot, socket, name, look) { this.pid = id(6); this.token = id(18); this.slot = slot; this.socket = socket; this.name = name; this.look = look; this.state = null; this.fresh = false; this.leftAt = 0; this.activeAt = Date.now(); }
  get on() { return !!this.socket; }
  info() { return { pid: this.pid, slot: this.slot, name: this.name, look: this.look, on: this.on }; }
}

export class Campus {
  /** mode is 'hang' for the open campus or 'royale' for UW Royale matches. */
  constructor(io, code, cfg, open, mode = 'hang') { this.io = io; this.code = code; this.cfg = cfg; this.open = open; this.mode = mode; this.cap = mode === 'royale' ? cfg.royaleCap : cfg.hardCap; this.members = new Map(); this.emptyAt = Date.now(); this.race = new Race(); this.duels = new Duels(this); this.pals = new Pals(crypto.randomInt(2 ** 31), Date.now()); this.mis = new Missions(); this.roy = mode === 'royale' ? new Royale({ min: cfg.royaleMin, lobbyMs: cfg.royaleLobbyMs }) : null; }
  sendRace() { this.io.to(this.code).emit('race', this.race.state()); }
  sendPals() { this.emit('pals', this.pals.state()); }
  sendMis() { this.emit('mis', this.mis.state()); }
  sendRoy() { if (this.roy) this.io.to(this.code).emit('roy', this.roy.state()); }
  get size() { return this.members.size; }
  emit(ev, data, but) { const r = but ? but.to(this.code) : this.io.to(this.code); r.emit(ev, data); }
  add(socket, name, look) {
    const used = new Set([...this.members.values()].map(m => m.slot)); let slot = 0; while (used.has(slot)) slot++;
    const taken = new Set([...this.members.values()].map(m => m.name)); let n = name; for (let i = 2; taken.has(n); i++) n = `${name.slice(0, 13)} ${i}`;
    const m = new Member(slot, null, n, look); this.members.set(m.pid, m); this.seat(m, socket); return m;
  }
  /** Connects a socket to a member, new or returning. */
  seat(m, socket) { const old = m.socket; if (old && old !== socket) { old.data.member = old.data.campus = null; old.leave(this.code); old.emit('bye', { why: 'elsewhere' }); old.disconnect(true); } m.socket = socket; m.leftAt = 0; m.activeAt = Date.now(); socket.data.member = m; socket.data.campus = this; socket.join(this.code); this.emit('in', m.info(), socket); }
  /** The line dropped. The seat stays theirs for a while. */
  drop(m) { if (this.mis.drop(m.pid, Date.now())) this.sendMis(); this.duels.leave(m.pid); if (this.pals.drop(m.pid, Date.now())) this.sendPals(); m.socket = null; m.state = null; m.leftAt = Date.now(); this.emit('off', { pid: m.pid }); }
  remove(m) { if (!this.members.delete(m.pid)) return; if (this.mis.drop(m.pid, Date.now())) this.sendMis(); this.duels.leave(m.pid); if (this.pals.drop(m.pid, Date.now())) this.sendPals(); if (this.race.leave(m.pid)) this.sendRace(); if (m.socket) { m.socket.data.member = m.socket.data.campus = null; m.socket.leave(this.code); m.socket = null; } this.emit('out', { pid: m.pid }); if (!this.size) this.emptyAt = Date.now(); }
  /** Sends everyone the latest positions of those who moved, as one packet: time, then slot and state for each. */
  tick(now) {
    // the race is judged from the positions players report; only a scooter (mode 2 in byte 16) counts
    if (this.roy && this.roy.tick(now, [...this.members.keys()])) this.sendRoy();
    if (this.mis.tick(now)) this.sendMis();
    let changed = this.race.tick(now); for (const m of this.members.values()) if (m.fresh && m.state && m.state[16] === 2 && this.race.move(m.pid, m.state.readFloatLE(0), m.state.readFloatLE(8), now)) changed = true; if (changed) this.sendRace();
    const L = []; for (const m of this.members.values()) if (m.fresh && m.state && m.socket) { L.push(m); m.fresh = false; } if (!L.length || this.size < 2) return;
    const b = Buffer.allocUnsafe(8 + L.length * (STATE + 1)); b.writeDoubleLE(now, 0); let o = 8; for (const m of L) { b.writeUInt8(m.slot, o); m.state.copy(b, o + 1); o += STATE + 1; } this.io.to(this.code).volatile.emit('s', b);
  }
  /** The last known position of everyone, for someone who just arrived. */
  snapshot(now) { const L = [...this.members.values()].filter(m => m.state && m.socket), b = Buffer.alloc(8 + L.length * (STATE + 1)); b.writeDoubleLE(now, 0); L.forEach((m, i) => { b.writeUInt8(m.slot, 8 + i * (STATE + 1)); m.state.copy(b, 9 + i * (STATE + 1)); }); return b; }
}
