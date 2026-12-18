// Cooks that play whole shifts through the same calls the game makes: every layout must be reachable, winnable alone and better with friends.
import assert from 'node:assert/strict';
import { Kitchens, PLACES, tiles, width, goal, ROUND_MS, COUNT_MS } from '../server/kitchen.js';
import { Cook, beside, dist } from '../tools/dev/cook.mjs';

for (const place of Object.keys(PLACES)) {
  const T = tiles(place), w = width(place); assert.ok(PLACES[place].map.every(r => r.length === w), place + ': rows have the same length');
  const D = dist(place, T.indexOf('.')); assert.equal(D.size, T.filter(t => t === '.').length, place + ': all floor is connected'); T.forEach((t, i) => { if ('.-'.includes(t)) return; assert.ok(beside(place, i).length, `${place}: tile ${i} (${t}) can be reached`); });
  for (const [n, parts] of PLACES[place].menu) for (const p of parts) assert.ok(Object.values(PLACES[place].crates).includes(p), `${n}: there is a crate of ${p}`);
}

function shift(place, n, skill, seed) {
  let s = seed; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647, K = new Kitchens(rnd); const C = Array.from({ length: n }, (_, i) => { K.join('c' + i, place); return new Cook(K, 'c' + i, skill); }); assert.equal(K.rooms.length, 1); assert.ok(K.go('c0', 1000)); const r = K.rooms[0];
  for (let t = 1000; t < 1000 + COUNT_MS + ROUND_MS + 500; t += 50) { K.tick(t); for (const c of C) c.step(t); for (const q of K.rooms) { const v = K.view(q); if (process.env.TRACE === place + n && seed === 7919) for (const e of v.ev) console.log((t / 1000).toFixed(1), e.k, e.by ?? '', tiles(place)[e.i] ?? '', e.i ?? '', JSON.stringify(v.hands[e.by] ?? null), e.why ?? ''); q.dirty = false; } } assert.equal(r.ph, 'over'); return r;
}
const avg = (place, n, skill) => { let p = 0, v = 0, l = 0; for (let k = 1; k <= 12; k++) { const r = shift(place, n, skill, k * 7919); p += r.score; v += r.served; l += r.lost; } return { place, cooks: n, points: +(p / 12).toFixed(1), goal: goal(place, n), served: +(v / 12).toFixed(1), lost: +(l / 12).toFixed(1) }; };
const rows = []; for (const place of Object.keys(PLACES)) for (const n of [1, 2, 4]) rows.push(avg(place, n, .55)); if (process.argv.includes('-v')) console.table(rows);
for (const place of Object.keys(PLACES)) { const [a, b, d] = rows.filter(r => r.place === place); assert.ok(a.points > goal(place, 1) * .7, `${place}: one steady cook gets somewhere (${a.points})`); assert.ok(b.points > a.points * 1.2 && d.points > b.points, `${place}: more cooks get further (${a.points}, ${b.points}, ${d.points})`); }

// rules
{ const K = new Kitchens(() => 0); K.join('a', 'burger'); assert.equal(K.use('a', 0, 0), false, 'nothing works before the shift'); K.go('a', 0); K.tick(COUNT_MS); const r = K.rooms[0], T = tiles('burger'), w = width('burger'), at = (t, k = 0) => T.map((q, i) => q === t ? i : -1).filter(i => i >= 0)[k], go = i => { const f = beside('burger', i)[0]; K.move('a', f % w + .5, Math.floor(f / w) + .5); return i; }; let now = COUNT_MS;
  K.move('a', 1.5, 5.5); assert.equal(K.use('a', at('G'), now), false, 'too far away'); K.use('a', go(at('m')), now); assert.equal(r.hands.a.k, 'patty'); K.use('a', go(at('G')), now); K.tick(now += 7100); assert.equal(r.cells[at('G')].it.s, 1, 'cooked'); K.tick(now += 9100); assert.equal(r.cells[at('G')].it.s, 2, 'burnt'); K.tick(now += 6100); assert.ok(r.cells[at('G')].fire, 'on fire');
  assert.equal(K.use('a', at('G'), now), false); K.use('a', go(at('E')), now); assert.equal(r.hands.a.k, 'ext'); go(at('G')); assert.ok(K.work('a', at('G'), now)); K.tick(now += 1200); assert.equal(r.cells[at('G')].fire, 0, 'put out');
  K.use('a', go(at('E')), now); K.use('a', go(at('W')), now); assert.ok(r.hands.a.in); K.use('a', go(at('u')), now); assert.deepEqual(r.hands.a.in, ['bun'], 'a wrapper takes a bun from the crate'); assert.equal(K.use('a', go(at('l')), now), false, 'raw lettuce does not go on a burger'); assert.equal(K.use('a', go(at('P')), now), false, 'nobody ordered a bun');
  for (const i of ['bin', 99, -5, 1e9, NaN, null]) assert.equal(K.use('a', i, now), false); assert.equal(K.join('a', 'pizza'), false); assert.equal(K.join('b', 'constructor'), false); for (const c of 'bcd') K.join(c, 'burger'); assert.equal(r.crew.length, 4); K.join('e', 'burger'); assert.equal(K.rooms.length, 2, 'a fifth cook gets another kitchen'); for (const c of 'abcde') K.leave(c); assert.equal(K.rooms.length, 0); }
console.log('kitchens: every station reachable, recipes possible, shifts winnable', rows.map(r => `${r.place} ${r.cooks}: ${r.points}`).join(', '));
