// Drives a race course by itself and reports jumps, items and the result. Needs look.js, gear.js and bg.js. Run: bg(() => kart('ave', 'car'))
window.kart = async (id, kind, opt = {}) => {
  await start(); const o = { jumps: [], items: [], spins: 0 }, C = (await import('/server/courses.js')).course(id), P = G.player, s = C.at(0);
  G.sec.stars = 0; P.teleport(s.x, G.world.T.at(s.x, s.z) + .3, s.z, 0); await new Promise(r => setTimeout(r, 2500));
  if (G.veh.cur) G.veh.leave(true); G.veh.enter(kind === 'car' ? 'hatch2' : kind, '#4b2e83', s.x, s.z, Math.atan2(s.dx, s.dz)); st(4, 30); G.econ.closed = () => '';
  const c = { id: C.id, n: C.n, pts: C.pts, par: Math.round(C.L / 12.5), c: C }; await G.trials.start(c); if (!G.trials.run) return 'no run'; o.bots = G.trials.run.bots.length;
  const I = G.input, ax = I.axis.bind(I), held = I.held.bind(I), con = I.consume.bind(I); let gas = 1, stuck = 0, back = 0, steer = 0, flip = false, use = false, air = 0, from = null, shot = 0; I.axis = () => ({ x: steer, y: gas }); I.held = k => k === 'flip' ? flip : held(k); I.consume = k => k === 'sab' && use ? (use = false, true) : con(k);
  try {
    for (let i = 0; i < (opt.max ?? 4200) && G.trials.run; i++) {
      const r = G.veh.cur; if (!r) { o.off = 'lost the vehicle'; break; } const n = C.near(r.pos.x, r.pos.z), ramp = opt.ramps !== false && C.ramps.find(q => { const d = C.near(q.x, q.z).s - n.s; return d > 1 && d < 45; }), look = C.at(n.s + 12 + Math.abs(r.speed) * .5), t = ramp && C.near(ramp.x, ramp.z).s - n.s > 2 ? { x: ramp.x + Math.sin(ramp.yaw) * 2, z: ramp.z + Math.cos(ramp.yaw) * 2 } : look;
      let a = Math.atan2(t.x - r.pos.x, t.z - r.pos.z) - r.yaw; a = Math.atan2(Math.sin(a), Math.cos(a)); steer = Math.max(-1, Math.min(1, -a * 3)); const far = C.at(n.s + 30), b0 = C.at(n.s); let bend = Math.atan2(far.dx, far.dz) - Math.atan2(b0.dx, b0.dz); bend = Math.abs(Math.atan2(Math.sin(bend), Math.cos(bend))); gas = r.speed > (Math.max(Math.abs(a), bend) > .7 ? 9 : 99) ? -1 : 1; stuck = Math.abs(r.speed) < 1.2 ? stuck + 1 : 0; if (stuck > 45 && !back) back = 40; if (back) { back--; gas = -1; steer = -steer; stuck = 0; } flip = !!opt.flip;
      if (!P.ground) { if (!air) from = r.pos.clone(); air += 1 / 30; } else if (air) { if (air > .25) o.jumps.push([+air.toFixed(2), +Math.hypot(r.pos.x - from.x, r.pos.z - from.z).toFixed(1)]); air = 0; }
      const it = G.trials.run.it.has.get('me'); if (it && i % 45 === 0) { o.items.push(it); use = true; } if (G.kart.spin > 0) o.spins++;
      st(1, 30); if (opt.shots && shot < opt.shots.length && n.s > opt.shots[shot]) { shot++; shots(P.p.clone(), r.yaw, [[[0, -8, 3.2], 8, 1, 60]], 1); keep(); }
      if (i % 120 === 0) await new Promise(r => setTimeout(r, 0));
    }
    o.left = !!G.trials.run; o.gate = G.trials.run?.gate; o.trials = Object.entries(G.s.trials).filter(([k]) => k.startsWith(id)).map(([k, v]) => [k, +v.t.toFixed(1)]); o.best = G.s.stats['best:flip'];
  } finally { I.axis = ax; I.held = held; I.consume = con; } return o;
};
