// Has geese from every flock rob the player and reports how close each gets to where it was running. Needs look.js and bg.js. Run: bg(() => thiefTest())
window.thiefTest = async (kind = 'hideout', max = 12) => {
  await start(); const o = []; G.s.stats.gdebt = 0;
  const flocks = [...new Set(G.geese.list.map(g => g.flock))].slice(0, max);
  for (const f of flocks) {
    const g = G.geese.list.find(q => q.flock === f && !q.ctl && q !== G.thieves.don); if (!g) continue;
    G.s.money = 500; await G.game.travel(g.hx + 3, g.hz + 3); await new Promise(r => setTimeout(r, 900)); st(10, 30); G.thieves.rob(g, kind); const c = G.thieves.chase; if (!c) { o.push([f, 'no chase']); continue; }
    const d0 = Math.hypot(g.x - c.to[0], g.z - c.to[1]); let n = 0; while (!c.home && n < 1000) { st(10, 30); n += 10; if (n % 100 === 0) await new Promise(r => setTimeout(r, 0)); }
    const left = Math.hypot(g.x - c.to[0], g.z - c.to[1]); G.player.teleport(g.x + .5, g.y + .2, g.z + .5, 0); st(30, 30); o.push([f, Math.round(d0), +(n / 30).toFixed(1), +left.toFixed(1), G.s.money === 500 ? 'caught' : 'not caught']);
  }
  return o;
};
