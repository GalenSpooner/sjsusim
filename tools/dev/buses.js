// Runs traffic near a point with plenty of city buses until some wait at a stop, and takes two pictures of each. After look.js, bg.js: bg(() => cityBuses()).
window.cityBuses = async (x = -562, z = -185, want = 3) => {
  await start(); await G.game.travel(x, z); st(20, 30); await new Promise(r => setTimeout(r, 1500)); const V = G.veh, R = { at: [] }; let ck = 1000, n = 0; Object.defineProperty(G.transit, 'clock', { get: () => ck, configurable: true }); V.initTraffic();
  for (let i = 0; i < 12000 && n < want; i++) {
    ck += .05; G.t += .05; G.transit.update(.05); V.trafficUpdate(.05); const p = G.player.p; if (V.traffic.filter(c => c.type === 'bus').length < 6) { const c = V.traffic.find(c => c.type !== 'bus' && Math.hypot(c.p.x - p.x, c.p.z - p.z) > 60); if (c) { c.type = 'bus'; if (c.col) { G.phys.removeCollider(c.col, false); c.col = undefined; } } }
    for (const c of V.traffic) if (c.type === 'bus' && c.rest > 4 && c.rest < 4.06 && Math.hypot(c.p.x - p.x, c.p.z - p.z) < 110) { n++; G.cam.position.set(c.p.x, c.p.y + 3, c.p.z + 3); for (let k = 0; k < 3; k++) V.drawTraffic(); await new Promise(r => setTimeout(r, 1500)); for (let k = 0; k < 25; k++) { G.t += .05; V.drawTraffic(); } shots(c.p.clone(), c.yaw, [[[15, 4, 3], 2, 1, 50], [[12, -5, 5], 1, 1, 55]], 2); keep(); R.at.push([c.p.x | 0, c.p.z | 0]); }
  }
  delete G.transit.clock; sheet2(2); return R;
};
