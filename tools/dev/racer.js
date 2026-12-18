// Drives the shared race for this tab, in real time. Join two tabs with twins.js first, then on each: racer(99) (the number is the top speed). RL holds what happened.
window.racer = top => {
  const I = G.input, L = window.RL = { ban: [], ev: [], ph: [], min: 1e9, jump: 0 }; let steer = 0, gas = 0, stuck = 0, back = 0, use = 0, lp = '', at = null; I.axis = () => ({ x: steer, y: gas });
  const B = G.ui.banner.bind(G.ui); G.ui.banner = (...a) => { L.ban.push(a.slice(0, 2).join('|')); return B(...a); }; const T = G.ui.toast.bind(G.ui); G.ui.toast = (...a) => { L.ev.push(String(a[0]).slice(0, 80)); return T(...a); };
  const con = I.consume.bind(I); I.consume = k => k === 'sab' && use ? (use = 0, true) : con(k);
  return setInterval(() => {
    const s = G.race.s, r = G.veh.cur; if (s.phase !== lp) { lp = s.phase; L.ph.push([lp, Math.round(performance.now() / 100) / 10]); }
    if (!r || s.phase !== 'run' || !G.race.mine || G.race.mine.time) { gas = steer = 0; return; }
    const C = G.race.c, n = C.near(r.pos.x, r.pos.z), t = C.at(n.s + 10 + Math.abs(r.speed) * .5); let a = Math.atan2(t.x - r.pos.x, t.z - r.pos.z) - r.yaw; a = Math.atan2(Math.sin(a), Math.cos(a)); steer = Math.max(-1, Math.min(1, -a * 3)); gas = r.speed > top ? 0 : 1;
    stuck = Math.abs(r.speed) < 1 ? stuck + 1 : 0; if (stuck > 40 && !back) back = 30; if (back) { back--; gas = -1; steer = -steer; stuck = 0; } if (G.race.mine.item && Math.random() < .05) use = 1;
    for (const o of G.others.map.values()) { L.min = Math.min(L.min, Math.hypot(o.x - r.pos.x, o.z - r.pos.z)); if (at) L.jump = Math.max(L.jump, Math.hypot(o.x - at[0], o.z - at[1])); at = [o.x, o.z]; }
  }, 50);
};
