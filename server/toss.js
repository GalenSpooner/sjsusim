// Picking things up and throwing them, as other players see it. The browser of whoever throws works out the flight; the server checks that the thing,
// the place and the speed are possible, and passes it on. Other players can never be picked up.
import { cleanLook, isObj } from './validate.js';

/** Everything that can be lifted, with its mass in kilograms (heavier things slow the carrier and fly less far). */
export const MASS = { npc: 68, cop: 82, scooter: 24, bike: 14, bench: 95, bin: 38, recycle: 60, aframe: 12, aframe2: 12, block: 90, picnic: 110, bookcase: 55, pizza: 2 };
export const FAST = 22, REACH = 5, FLY = 90;
/** How hard something of mass m can be thrown: 1 for a person. */
export const heft = m => Math.min(1.35, Math.max(.55, Math.sqrt(68 / m)));
/** Walking speed while carrying it, as a share of normal. */
export const slow = m => 1 - Math.min(.5, .06 + m / 260);

const vec = (a, n) => Array.isArray(a) && a.length === n && a.every(v => typeof v === 'number' && Number.isFinite(v));
/** Checks one message against what the member holds and where they stand. Returns the message to pass on, or null. */
export function toss(m, d, now, all = []) {
  if (!isObj(d) || !m.state) return null; const at = [m.state.readFloatLE(0), m.state.readFloatLE(4), m.state.readFloatLE(8)], near = (p, r) => Math.hypot(p[0] - at[0], p.at(-1) - at[2]) <= r;
  if (d.op === 'lift') {
    if (typeof d.k !== 'string' || !Object.hasOwn(MASS, d.k) || m.held) return null; const h = vec(d.h, 2) && near(d.h, REACH) ? d.h : null;
    // Two people reached for the same thing at once: whoever was first has it.
    if (h) for (const o of all) if (o !== m && o.held?.h && o.held.k === d.k && now - o.held.at < 1500 && Math.hypot(o.held.h[0] - h[0], o.held.h[1] - h[1]) < .8) return { op: 'taken', k: d.k };
    m.held = { k: d.k, h, at: now }; return { op: 'lift', k: d.k, h, look: d.k === 'npc' || d.k === 'cop' ? cleanLook(d.look) : undefined };
  }
  if (d.op === 'throw' || d.op === 'drop') {
    const k = m.held?.k; if (!k) return null; m.held = null; const id = m.tossed = (m.tossed ?? 0) + 1; if (!vec(d.p, 3) || !near(d.p, REACH) || Math.abs(d.p[1] - at[1]) > 5) return { op: 'gone', k }; m.flew = { id, x: d.p[0], z: d.p[2], at: now };
    const v = d.op === 'throw' && vec(d.v, 3) ? d.v : [0, 0, 0], s = Math.hypot(...v), f = s > FAST ? FAST / s : 1; return { op: d.op, id, k, p: d.p, v: v.map(q => q * f), yaw: Number.isFinite(d.yaw) ? d.yaw : 0 };
  }
  // where it came to rest, so that everyone ends up with it in the same place
  if (d.op === 'rest') { const f = m.flew; if (!f || f.id !== m.tossed || !vec(d.p, 3) || Math.hypot(d.p[0] - f.x, d.p[2] - f.z) > FLY || now - f.at > 15000) return null; m.flew = null; return { op: 'rest', id: f.id, p: d.p, yaw: Number.isFinite(d.yaw) ? d.yaw : 0 }; }
  return null;
}
