// Counts how often visits to a flock and crossings of wet Red Square go wrong, through the game's own update code. Run after look.js and bg.js: bg(odds).
window.odds = async () => {
  await start(); const P = G.player, E = G.geese, R = {}, now0 = G.net.now(); let T = now0; const realNow = G.net.now, prey = E.prey, launch = G.rag.launch;
  G.net.now = () => T; G.rag.launch = () => false; const f = E.list.filter(g => g.flock === 0), n = 1500; let charge = 0, rob = 0;
  E.prey = () => [{ id: 'me', x: f[0].hx + 4, y: f[0].y, z: f[0].hz, me: true }];
  for (let i = 0; i < n; i++) {
    T = now0 + i * 60000; for (const g of f) { g.mood = 'graze'; g.x = g.hx; g.z = g.hz; g.y = G.world.T.at(g.x, g.z); } G.cam.position.set(f[0].hx, 20, f[0].hz); if (E.fate(0) === 'rob') rob++;
    let hit = false; for (let k = 0; k < 8; k++) { E.update(.05); if (f.some(g => g.mood === 'chase')) hit = true; } if (hit) charge++;
  }
  E.prey = prey; G.net.now = realNow; G.rag.launch = launch; for (const g of E.list) g.mood = 'graze'; R.geese = { visits: n, charge: +(charge / n * 100).toFixed(1), rob: +(rob / n * 100).toFixed(1) };
  const S = G.rag.slip, rain = G.world.sky.cur.rain; let c = 0, here = true; S.start = () => { c++; return true; }; S.onSquare = () => here; S.free = () => true; P.mode = 'foot'; P.rag = false; const m = 4000;
  const step = k => { for (; k--;) { G.world.sky.cur.rain = 1; P.ground = true; S.watch(.5); } };
  for (let i = 0; i < m; i++) { here = true; step(50); here = false; step(30); } R.slip = { crossings: m, percent: +(c / m * 100).toFixed(1) }; c = 0; here = true; step(72000); R.staying = { minutes: 600, slips: c };
  delete S.start; delete S.onSquare; delete S.free; G.world.sky.cur.rain = rain; return R;
};
