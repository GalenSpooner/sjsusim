// Whole football matches played by a simple quarterback through the same calls the game makes. A player who tries should win about as often as not, and friends should help.
import assert from 'node:assert/strict';
import { Football, SNAP_BYTES } from '../server/football.js';

const STEP = 1000 / 30;
function match(n, seed) {
  let s = seed; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647, F = new Football(rnd); let t = 1e6; const ids = Array.from({ length: n }, (_, i) => 'p' + i);
  assert.ok(F.open('p0', t, n === 1)); for (const id of ids.slice(1)) assert.ok(F.join(id)); F.wish('p0', 'QB'); F.wish('p1', 'WR'); F.wish('p2', 'RB'); assert.equal(F.go('p1'), false, 'only the captain kicks off'); assert.ok(F.go('p0'));
  const t0 = t, seen = new Set(); let g = F.g, last = null, plays = 0, ph = '';
  while (F.g && t - t0 < 30 * 60000) {
    g = F.g; seen.add(g.ph); if (g.ph !== ph) { ph = g.ph; if (ph === 'live') plays++; } if (ph === 'end') last = { score: [...g.score], won: g.won, stats: g.stats };
    for (const id of ids) {
      const k = F.man(id), m = g.men[k], car = g.men[g.ball.h]; if (!m) continue;
      if (ph === 'huddle' && k === 6 && g.poss === 0 && g.t > .5) F.pick(id, F.choose()); if (ph === 'set' && k === 6 && g.t > 2.5) F.act(id); if (ph !== 'live') continue;
      if (g.play === 'fg') { if (k === 6 && g.t > 1) F.act(id, .85); continue; }
      let x = 0, y = 0; if (car === m) { if (k === 6 && !/inside|sweep|toss/.test(g.play)) { const foes = g.men.filter(q => q.t), open = i => Math.min(...foes.map(q => Math.hypot(q.x - g.men[i].x, q.y - g.men[i].y))), best = [7, 8, 9, 5, 10].sort((a, b) => open(b) - open(a))[0]; if (g.t > 1.9 && (open(best) > 2.6 || g.t > 3)) F.throwTo(id, best); x = -.3; } else { x = 1; const f = g.men.filter(q => q.t && q.eng < 0 && q.x > m.x - 1).sort((a, b) => Math.hypot(a.x - m.x, a.y - m.y) - Math.hypot(b.x - m.x, b.y - m.y))[0]; if (f && Math.hypot(f.x - m.x, f.y - m.y) < 5) y = Math.sign(m.y - f.y || 1) * .8; if (f && Math.hypot(f.x - m.x, f.y - m.y) < 1.8) F.act(id); } }
      else if (g.poss === 1 && car && car.i === 6 && k > 4 && k !== 6) { const c = g.men[11 + k]; x = c.x - 2 - m.x; y = c.y - m.y; } // stays with their man until the ball is away
      else if (g.poss === 0 && k < 5) { const f = g.men.filter(q => q.t && q.eng < 0).sort((a, b) => Math.hypot(a.x - m.x, a.y - m.y) - Math.hypot(b.x - m.x, b.y - m.y))[0]; if (f && Math.hypot(f.x - m.x, f.y - m.y) < 4) { x = f.x - m.x; y = f.y - m.y; } } // blocks whoever comes
      else if (g.poss === 1 && car) { x = car.x + car.vx * .4 - m.x; y = car.y + car.vy * .4 - m.y; if (Math.hypot(x, y) < 2) F.act(id); } else if (g.ball.air && g.ball.k === 'pass') { x = g.ball.tx - m.x; y = g.ball.ty - m.y; if (Math.hypot(x, y) < 1.5) F.act(id); } else { x = 1; }
      F.input(id, x, y, true, t);
    }
    t += STEP; F.tick(t); F.take(); if (F.g) for (const m of F.g.men) assert.ok(Number.isFinite(m.x + m.y) && Math.abs(m.x) <= 66 && Math.abs(m.y) <= 32, `everybody stays in the stadium: ${F.g.ph} ${F.g.play} ${m.t}/${m.i} ${m.x.toFixed(1)} ${m.y.toFixed(1)} ${m.st}`);
  }
  assert.ok(last, 'the match ends by itself'); assert.equal(F.g, null, 'and the field is free again'); for (const p of ['intro', 'huddle', 'set', 'live', 'dead', 'end']) assert.ok(seen.has(p), 'there was a ' + p); return { ...last, plays, min: (t - t0) / 60000 };
}

const rows = []; for (const n of [1, 4, 11]) { const R = Array.from({ length: +(process.env.N ?? 30) }, (_, i) => match(n, 1234 + i * 977)), won = R.filter(r => r.won).length / R.length, avg = k => R.reduce((a, r) => a + k(r), 0) / R.length; rows.push(`${n}: ${Math.round(won * 100)}% won, ${avg(r => r.score[0]).toFixed(1)} to ${avg(r => r.score[1]).toFixed(1)}, ${avg(r => r.min).toFixed(1)} min, ${Math.round(avg(r => r.plays))} plays`); if (!process.env.N) assert.ok(won > .3 && won < .9, `${n} players win ${won}`); }
{ // who plays where, and what the server refuses
  const F = new Football(() => .5); F.open('a', 0, false); for (let i = 0; i < 12; i++) F.join('m' + i); assert.equal(F.g.crew.length, 11, 'a team is eleven'); assert.equal(F.g.bench.length, 2, 'the rest wait on the bench'); assert.equal(F.join('a'), false);
  for (const id of ['a', 'm0', 'm1']) assert.ok(F.wish(id, 'QB')); assert.equal(F.wish('a', 'constructor'), false); assert.equal(F.wish('zz', 'QB'), false); for (const id of ['m2', 'm3', 'a']) assert.ok(F.vote(id, 'QB', 'm1')); assert.equal(F.vote('m4', 'QB', 'm5'), false, 'only for somebody who asked'); F.vote('m2', 'QB', 'm0'); F.go('a');
  assert.equal(F.g.men[6].who, 'm1', 'most votes is quarterback'); assert.equal(new Set(F.g.men.slice(0, 11).map(m => m.who)).size, 11, 'everybody has one place'); assert.ok(F.g.men.slice(11).every(m => !m.who)); F.quit('m1'); assert.ok(F.g.crew.includes('m10'), 'the bench fills a gap'); assert.equal(F.g.men.filter(m => m.who).length, 11);
  F.input('a', NaN, 1, true, 0); F.input('a', 1e9, 0, true, 0); const m = F.g.men[F.man('a')]; assert.ok(Math.hypot(m.in[0], m.in[1]) <= 1.001, 'nobody pushes harder than the stick goes'); for (const id of [...F.g.crew, ...F.g.bench]) F.quit(id); assert.equal(F.g, null, 'an empty team ends the match');
}
console.log('football: won, score, length by number of friends', rows.join(' | '), SNAP_BYTES, 'bytes a snapshot');
