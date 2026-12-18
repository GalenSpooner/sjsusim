// Plays a kitchen shift in the browser with a walking bot and a clock that can run faster than real time. After look.js and bg.js: bg(() => kitchenSheet('burger', [1, 20, 40, 60])).
globalThis.kitchenOpen = async id => { const J = (await import('/src/game/econ.data.ts')).JOBS, { Cook, dist, beside } = await import('/tools/dev/cook.mjs'); Object.assign(globalThis, { KC: { Cook, dist, beside } }); if (G.kitchen.on) G.ui.close(); await G.kitchen.open(J.find(j => j.id === id)); for (let i = 0; i < 40 && !G.kitchen.on?.me.p; i++) await new Promise(r => setTimeout(r, 100)); };
/** Steps the kitchen for sec seconds. bot: walk and work through G.kitchen's own walk() and act(). */
globalThis.kitchenRun = async (sec, bot = true, hz = 60) => {
  const K = G.kitchen, o = K.on, real = Date.now, w = o.r.w; globalThis.KT ??= real(); let t = Math.max(KT, real()); Date.now = () => t; const S = globalThis.KS ??= { stuck: 0, acts: 0, why: {} }; const say = o.s.say.bind(o.s);
  try {
    for (let n = 0; n < sec * hz; n++) {
      t += 1000 / hz; K.update(1 / hz); const r = K.solo.rooms[0], m = o.me; if (bot && r?.ph === 'play') {
        const B = globalThis.KB ??= Object.assign(new KC.Cook(K.solo, 'me', 0), {}); const here = () => Math.floor(m.z) * w + Math.floor(m.x);
        if (!B.goal && (B.wait = (B.wait ?? 0) - 1) <= 0) { const a = B.think(r); if (a) { const D = KC.dist(r.place, here()); a.to = KC.beside(r.place, a.i).sort((x, y) => D.get(x) - D.get(y))[0]; a.t = 0; B.goal = a; } else B.wait = 10; }
        if (B.goal) { const a = B.goal, D = KC.dist(r.place, a.to), h = here(), tx = a.to % w + .5, tz = Math.floor(a.to / w) + .5; let gx = tx, gz = tz; if (h !== a.to) { const nx = [h - 1, h + 1, h - w, h + w].filter(i => D.has(i)).sort((x, y) => D.get(x) - D.get(y))[0]; gx = nx % w + .5; gz = Math.floor(nx / w) + .5; } const dx = gx - m.x, dz = gz - m.z, L = Math.hypot(dx, dz); a.t += 1 / hz;
          o.keys.clear(); if (h !== a.to || L > .12) { if (dx > .07) o.keys.add('d'); else if (dx < -.07) o.keys.add('a'); if (dz > .07) o.keys.add('s'); else if (dz < -.07) o.keys.add('w'); if (a.t > 8) { S.stuck++; B.goal = null; } }
          else { const fx = a.i % w + .5 - m.x, fz = Math.floor(a.i / w) + .5 - m.z; m.yaw = Math.atan2(fx, fz); if (K.target() !== a.i) (S.miss ??= []).push([a.i, K.target()]); const held = r.hands.me?.k; K.act(a.work ? 'e' : ' '); if (!a.work && held === 'dough') B.pie = a.i; S.acts++; B.goal = null; B.wait = 12; } } }
      if (n % 30 === 29) await new Promise(r => setTimeout(r, 0));
    }
  } finally { KT = t; Date.now = real; } return { ph: K.v?.ph, score: K.v?.score, served: K.v?.served, lost: K.v?.lost, ...S };
};
globalThis.kitchenSheet = async (id, times, cols = 2, bot = true) => {
  await kitchenOpen(id); KB = undefined; KS = undefined; K0 = G.kitchen; K0.solo.go('me', KT = Math.max(globalThis.KT ?? 0, Date.now())); K0.solo.rooms[0].dirty = true; const el = document.createElement('div'); el.id = '__v'; el.style.cssText = `position:fixed;inset:0;z-index:99999;background:#000;display:grid;grid-template-columns:repeat(${cols},1fr);gap:4px;align-content:start`; let t = 0, R; for (const q of times) { R = await kitchenRun(q - t, bot); t = q; const s = G.jobs.view; G.r.render(s.scene, s.cam); const c = document.createElement('canvas'); c.width = G.r.domElement.width; c.height = G.r.domElement.height; c.getContext('2d').drawImage(G.r.domElement, 0, 0); c.style.width = '100%'; el.append(c); } document.querySelector('#__v')?.remove(); document.body.append(el); const i = G.r.info.render; return { R, calls: i.calls, tris: i.triangles };
};
/** Online: this tab's player cooks in real time against the server for sec seconds, with the same walk and buttons as a person. Start it in each tab (kitchenLive(60)) and read KL. */
globalThis.kitchenLive = async sec => {
  const { Cook, dist, beside } = await import('/tools/dev/cook.mjs'), K = G.kitchen, L = globalThis.KL = { acts: 0, served: 0, score: 0, done: false, gap: 0, miss: 0 }, me = K.id, end = performance.now() + sec * 1000; let goal = null, rest = 0, mine = new Set(), last = performance.now();
  const bot = new Cook({ of: () => null }, me, 0);
  while (performance.now() < end && K.on && K.v?.ph !== 'over') {
    await new Promise(r => setTimeout(r, 12)); const now = performance.now(), dt = (now - last) / 1000; last = now; L.gap = Math.max(L.gap, dt); if (document.hidden) K.update(Math.min(dt, .05)); const o = K.on, v = K.v, m = o?.me; if (!o || v?.ph !== 'play') continue; rest -= dt; const w = o.r.w, T = K.constructor, here = Math.floor(m.z) * w + Math.floor(m.x);
    if (!goal && rest <= 0) { for (const i of mine) { if (v.cells[i].it?.in || v.cells[i].it?.k === 'dough') v.cells[i].it.own = me; else mine.delete(i); } const r = { ...v, place: o.place, pos: { [me]: [m.x, m.z] } }, a = bot.think(r); if (a) { const D = dist(o.place, here); a.to = beside(o.place, a.i).sort((x, y) => D.get(x) - D.get(y))[0]; a.t = 0; goal = a; } else rest = .25; }
    if (!goal) { o.keys.clear(); continue; } const D = dist(o.place, goal.to); let gx = goal.to % w + .5, gz = Math.floor(goal.to / w) + .5; if (here !== goal.to) { const n = [here - 1, here + 1, here - w, here + w].filter(i => D.has(i)).sort((x, y) => D.get(x) - D.get(y))[0]; gx = n % w + .5; gz = Math.floor(n / w) + .5; } const dx = gx - m.x, dz = gz - m.z; goal.t += dt; o.keys.clear();
    if (here !== goal.to || Math.hypot(dx, dz) > .16) { if (dx > .09) o.keys.add('d'); else if (dx < -.09) o.keys.add('a'); if (dz > .09) o.keys.add('s'); else if (dz < -.09) o.keys.add('w'); if (goal.t > 6) { L.miss++; goal = null; } }
    else { m.yaw = Math.atan2(goal.i % w + .5 - m.x, Math.floor(goal.i / w) + .5 - m.z); const h = v.hands[me]; if (K.target() !== goal.i) L.miss++; if (!goal.work && (h?.in || h?.k === 'dough')) { mine.add(goal.i); if (h.k === 'dough') bot.pie = goal.i; } K.act(goal.work ? 'e' : ' '); L.acts++; goal = null; rest = .3; }
    L.score = K.v?.score; L.served = K.v?.served;
  } K.on?.keys.clear(); L.done = true; L.ph = K.v?.ph; return L;
};
