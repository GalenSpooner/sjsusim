// Paste into the console of a ?debug page: runs the traffic for ms real milliseconds and counts cars that overlap cars (tt), buses (tb) and parked cars (tp).
// Everything that moves runs off one clock here: the lights (G.t), the buses and the cars. Pedestrians are left out, because they only walk in a full frame.
window.trafficTest = async (ms = 15000) => {
  const H = await import('/src/vehicles/hit.ts'), n = { tt: 0, tb: 0, tp: 0, secs: 0, moving: 0, seen: 0, longest: 0, ex: [] }, stuck = new Map(), small = c => ({ ...c, l: c.l - .1, w: c.w - .1 }); let ck = 1000, i = 0; const t0 = performance.now();
  Object.defineProperty(G.transit, 'clock', { get: () => ck, configurable: true }); const own = Object.getOwnPropertyDescriptor(G.crowd, 'positions'); Object.defineProperty(G.crowd, 'positions', { get: () => [], set() {}, configurable: true });
  for (; performance.now() - t0 < ms; i++) { ck += .05; G.t += .05; G.transit.update(.05); G.veh.trafficUpdate(.05); if (i % 5) continue; const P = G.player.p, all = G.veh.solids(P.x, P.z, 220), tr = all.filter(b => b.car);
    tr.forEach((a, k) => { n.seen++; if (a.car.v < .1) stuck.set(a.car, (stuck.get(a.car) ?? 0) + .25); else { stuck.delete(a.car); n.moving++; } n.longest = Math.max(n.longest, stuck.get(a.car) ?? 0);
      for (const b of all) { const j = tr.indexOf(b); if (a === b || (j >= 0 && j <= k)) continue; const q = H.push(small(a), small(b)); if (q && q.d > .15) { const t = b.car ? 'tt' : b.l === 6.1 ? 'tb' : 'tp'; n[t]++; if (n.ex.filter(e => e[0] === t).length < 6) n.ex.push([t, a.x | 0, a.z | 0, +q.d.toFixed(2), +Math.cos(a.yaw - b.yaw).toFixed(2), +a.car.v.toFixed(1), b.car ? +b.car.v.toFixed(1) : '']); } } }); }
  delete G.transit.clock; delete G.crowd.positions; if (own) Object.defineProperty(G.crowd, 'positions', own); n.secs = i * .05; n.moving = +(n.moving / n.seen).toFixed(2); return n;
};
