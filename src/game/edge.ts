/** Warns at the edge of the playable map, counts down, then brings the player back to Red Square. Turning around cancels it. */
import { G } from '../core/ctx';
import { blockedAt } from '../npc/mass';
const LIMIT = 6, SPAWN = { x: -300, z: 222, yaw: Math.PI / 2 };
/** A clear spot at or near a point, so people who arrive at the same place do not stand inside each other. */
export function spread(x: number, z: number): [number, number] {
  if (!G.net.on) return [x, z]; const home = Math.hypot(x - SPAWN.x, z - SPAWN.z) < 1, y = G.world.T.at(x, z), taken = (a: number, b: number) => { for (const o of G.others.map.values()) { const s = o.buf.at(-1); if (s && Math.hypot(s.x - a, s.z - b) < 1.3) return true; } return false; };
  if (!home && !taken(x, z)) return [x, z]; for (let i = 0; i < 40; i++) { const r = 1.5 + Math.random() * (3 + i * .1), a = Math.random() * 6.283, X = x + Math.cos(a) * r, Z = z + Math.sin(a) * r; if (Math.abs(G.world.T.at(X, Z) - y) < .5 && !blockedAt(X, Z) && !taken(X, Z)) return [X, Z]; } return [x, z];
}
let left = 0, el: HTMLElement | null = null;
export function edge(dt: number) {
  const P = G.player, p = P.p, out = !G.game.scene && !G.royale?.air && !G.titan?.air && G.world.outside(p.x, p.z);
  if (!out) { if (el) { el.remove(); el = null; } left = 0; return; }
  if (!el) { left = LIMIT; el = document.createElement('div'); el.className = 'edge'; el.setAttribute('role', 'alert'); document.querySelector('#ui')!.append(el); }
  left -= dt; el.innerHTML = `<b>Leaving the map</b><span>Teleporting back to spawn in <i>${Math.max(1, Math.ceil(left))}</i></span><em>Turn around to stay</em>`;
  if (left > 0) return; G.titan?.gear.land(); if (G.veh.cur) G.veh.leave(true); const [sx, sz] = spread(SPAWN.x, SPAWN.z); P.teleport(sx, G.world.T.at(sx, sz) + .3, sz, SPAWN.yaw); P.cy = SPAWN.yaw + Math.PI; el.remove(); el = null; G.ui.toast('Back at Red Square.');
}
