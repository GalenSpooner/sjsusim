// Plays a pizza run alone: parks by every stop, finds the throw that lands on the mat the way a player would (by the ring), and throws. Needs look.js, gear.js and bg.js. Run: bg(() => pizzaTest())
window.pizzaTest = async (views = 3) => {
  await start(); const o = { hits: [] }, P = G.player, Z = G.pizza, C = G.carry, T = G.world.T, V = window.D.THREE.Vector3; P.teleport(-579.5, T.at(-579.5, -72) + .2, -72, 0); await new Promise(r => setTimeout(r, 1500)); st(5, 30);
  const L = [], m0 = G.s.money; Z.prompts(L); L[0].go(); st(40, 30); G.ui.closeAll();
  for (const [i, s] of Z.mine.stops.entries()) {
    const z = s.z + 7, x = s.x > -570 ? -567 : -573, c = G.veh.cur, y = T.at(x, z) + .2; c.pos.set(x, y, z); P.teleport(x, y, z, Math.PI); c.yaw = Math.PI; c.speed = 0; await new Promise(r => setTimeout(r, 1800)); for (let k = 0; k < 60 && !C.holds; k++) st(1, 30);
    const a = Math.atan2(s.x - P.p.x, s.z - P.p.z); P.cy = a + Math.PI; P.cp = .12; let best = [1e9, 0]; for (let q = .01; q < 1.15; q += .04) { C.charge = q; P.camera(.03); C.aim.show(C.start(), C.velocity()); const d = Math.hypot(C.aim.spot.x - s.x, C.aim.spot.z - s.z); if (C.aim.ring.visible && d < best[0]) best = [d, q]; }
    C.charge = best[1]; if (i < views) { C.aim.show(C.start(), C.velocity()); C.aim.good(Z.onMat(C.aim.spot)); shots(P.p.clone(), a, [[[-5, 2.4, 3], 7, 1, 62]], 1); keep(); } C.drop(true); for (let k = 0; k < 130 && C.bodies.some(b => !b.done); k++) st(1, 30); if (i < views) { shots(new V(s.x, T.at(s.x, s.z), s.z), a, [[[-5, 1.4, 1.8], 2, .9, 55]], 1); keep(); } o.hits.push([+best[0].toFixed(1), !!s.by, Z.mine?.stops[i].by ? 1 : 0, Z.mine?.left]);
  }
  st(30, 30); o.paid = G.s.money - m0; return o;
};
