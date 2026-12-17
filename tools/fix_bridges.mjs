// Corrects bridge decks whose scanned heights were wrong (trees over the deck, or ends pinned to the ground
// so the span lay in the road), then copies the new heights into the traffic and walking routes.
// Usage: node tools/fix_bridges.mjs   (safe to run again)
import fs from 'fs';
const D = 'public/data/', m = JSON.parse(fs.readFileSync(D + 'world.json')), b = fs.readFileSync(D + 'terrain.bin'), h = new Uint16Array(b.buffer, b.byteOffset, b.length / 2);
const T = (x, z) => { const c = Math.min(Math.max((x - m.x0) / m.cell - .5, 0), m.w - 1.001), r = Math.min(Math.max((z - m.z0) / m.cell - .5, 0), m.h - 1.001), i = c | 0, j = r | 0, a = c - i, q = r - j, k = j * m.w + i; return m.hmin + m.hs * ((h[k] * (1 - a) + h[k + 1] * a) * (1 - q) + (h[k + m.w] * (1 - a) + h[k + m.w + 1] * a) * q); };
const load = f => JSON.parse(fs.readFileSync(D + 'c/' + f + '.json')), C = {}, chunk = k => C[k] ??= load(k), near = (a, x, z, r = 2.5) => Math.hypot(a[0] - x, a[1] - z) < r;
/** The deck of a chunk that runs between two points, in either direction. */
const find = (k, A, Z) => (chunk(k).d ?? []).findIndex(d => { const n = d.p.length, a = [d.p[0], d.p[2]], z = [d.p[n - 3], d.p[n - 1]]; return near(a, ...A) && near(z, ...Z) || near(a, ...Z) && near(z, ...A); });
/** Points every few metres along a line of [x, height, z] corners. */
const line = P => { const o = []; for (let i = 0; i + 1 < P.length; i++) { const [a, c] = [P[i], P[i + 1]], n = Math.max(1, Math.round(Math.hypot(c[0] - a[0], c[2] - a[2]) / 4)); for (let k = 0; k < n; k++) o.push(...a.map((v, j) => +(v + (c[j] - v) * k / n).toFixed(2))); } o.push(...P.at(-1).map(v => +v.toFixed(2))); return o; };
const put = (k, A, Z, P, w, c) => { const i = find(k, A, Z), l = chunk(k).d ??= [], d = { p: line(P), w, c, k: 'C' }; if (i < 0) l.push(d); else l[i] = { ...l[i], p: d.p, w }; };
const cut = (k, A, Z) => { const i = find(k, A, Z); if (i >= 0) chunk(k).d.splice(i, 1); };
/** Takes a flight of ground stairs out of every chunk that lists it, because a raised flight replaces it. */
const unstep = (x, z, x2, z2) => { for (const f of fs.readdirSync(D + 'c')) { const k = f.slice(0, -5), c = C[k] ?? load(k), n = (c.s ?? []).length + (c.r ?? []).length, hit = p => near(p, x, z) && near(p.slice(-2), x2, z2) || near(p, x2, z2) && near(p.slice(-2), x, z); c.s = c.s?.filter(s => !hit(s.p)); c.r = c.r?.filter(r => r.c !== 'ste' || !hit(r.p)); if ((c.s ?? []).length + (c.r ?? []).length !== n) C[k] = c; } };

// Wahkiakum Overpass: level span from the campus bank, two curving flights down on the car park side
put('2_1', [249, 197], [284, 203], [[243.5, 20.75, 195.8], [249, 20.9, 197], [266, 21.2, 200], [284, 20.9, 203]], 3, 'foo');
put('2_1', [284, 203], [291, 195], [[284, 20.9, 203], [286, 19.9, 203.2], [288.4, 18.4, 202.6], [290.2, 16.8, 200], [291.4, T(291.4, 194.5), 194.5]], 2.6, 'ste');
put('2_1', [284, 203], [288.3, 216], [[284, 20.9, 203], [286.6, 19.4, 205], [288.2, 18, 207.4], [288.8, 16.8, 210], [288.3, T(288.3, 216), 216]], 2.6, 'ste');
unstep(291, 195, 284, 203); unstep(288, 215, 284, 203);
// Snohomish Overpass
put('2_-1', [327, -7], [296, -13], [[284, 19.5, -15.6], [290, 19.8, -14.2], [296, 20, -13], [311, 20.3, -10], [327, 20, -7]], 3, 'foo'); { const i = find('2_-1', [327, -7], [284, -15.6]), j = find('2_-1', [327, -7], [296, -13]); if (i >= 0 && j >= 0 && i !== j) chunk('2_-1').d.splice(j, 1); }
put('2_-1', [327, -7], [331.3, -12], [[327, 20, -7], [331.3, 16.9, -12]], 2.6, 'ste'); put('2_-1', [331.3, -12], [332.3, -18.5], [[331.3, 16.9, -12], [332.3, T(332.3, -18.5), -18.5]], 2.6, 'ste');
unstep(331, -11, 327, -7); unstep(332, -17, 331, -12);
// Hec Edmundson footbridge: from the Burke-Gilman Trail to the plaza stairs
put('1_4', [235, 591], [180, 577], [[168, 23.1, 573.3], [180, 23.5, 577], [207, 24, 584], [235, 23.7, 591]], 3.4, 'foo'); { const i = find('1_4', [235, 591], [168, 573.3]), j = find('1_4', [235, 591], [180, 577]); if (i >= 0 && j >= 0 && i !== j) chunk('1_4').d.splice(j, 1); }
put('1_4', [235, 591], [248.5, 593.4], [[235, 23.7, 591], [248.5, T(248.5, 593.4), 593.4]], 3, 'ste'); unstep(235, 591, 247, 593); unstep(244, 592, 247, 593);
// Hitchcock Bridge over Pacific Street
put('-2_5', [-246, 770], [-222, 739], [[-246, 26.6, 770], [-222, 26.6, 739], [-219, T(-219, 733) + .1, 733]], 3, 'foo'); { const i = find('-2_5', [-246, 770], [-219, 733]), j = find('-2_5', [-246, 770], [-222, 739]); if (i >= 0 && j >= 0 && i !== j) chunk('-2_5').d.splice(j, 1); }
put('-2_5', [-246, 770], [-261, 754], [[-246, 26.6, 770], [-261, T(-261, 754), 754]], 2.6, 'ste');
// 15th Avenue overpass by the Henry
put('-4_1', [-499, 188], [-462, 196], [[-499, 43.9, 188], [-480, 43.9, 191.6], [-470, 43.2, 193.5], [-450, T(-450, 197.5), 197.5]], 3.2, 'foo'); { const i = find('-4_1', [-499, 188], [-450, 197.5]), j = find('-4_1', [-499, 188], [-462, 196]); if (i >= 0 && j >= 0 && i !== j) chunk('-4_1').d.splice(j, 1); }
put('-4_1', [-508, 180], [-499, 188], [[-507.5, 39.5, 180.2], [-507.2, 41, 184.6], [-503.6, 42.3, 186.6], [-499, 43.9, 188]], 2.6, 'ste');
// footways beside More Hall were scanned from its roof; they are paths on level ground
cut('0_1', [90, 248], [94, 261]); cut('0_1', [107, 240], [107, 232]); cut('0_1', [107, 242], [107, 240]); cut('0_2', [94, 261], [102, 263]); cut('0_2', [94, 263], [92, 263]);
// NE 45th Street viaduct: one even grade, sidewalk at the level of the roadway, plain off-ramps
const via = x => { const K = [[-12, 59.71], [16, 58.2], [53, 55.2], [65, 54.2], [138, 45.2], [235, 34.1], [460, 14.62], [477, 13.2]]; let i = 0; while (i < K.length - 2 && x > K[i + 1][0]) i++; return K[i][1] + (K[i + 1][1] - K[i][1]) * Math.max(0, Math.min(1, (x - K[i][0]) / (K[i + 1][0] - K[i][0]))); };
const each = (k, A, Z, f) => { const d = chunk(k).d[find(k, A, Z)]; if (!d) throw new Error('no deck ' + k + A); for (let i = 0; i < d.p.length; i += 3) d.p[i + 1] = +f(d.p[i], d.p[i + 2], i / (d.p.length - 3)).toFixed(2); };
each('0_-3', [235, -365], [-12, -359], via); each('2_-3', [235, -365], [460, -368], via); each('0_-3', [105, -355], [-12, -353], x => via(x) + .1); each('2_-3', [464, -361], [105, -355], x => via(x) + .1);
each('3_-3', [515, -370], [460, -368], (x, z, t) => 7.3 + (14.62 - 7.3) * t); each('3_-3', [480, -353], [464, -361], (x, z, t) => 12.3 + (via(464) + .1 - 12.3) * t);

for (const k in C) { const seen = new Set(); C[k].d = C[k].d?.filter(d => { const q = d.p.slice(0, 3) + '|' + d.p.slice(-3); return !seen.has(q) && seen.add(q); }); } // running twice must not double a deck
// routes follow the decks
const N = JSON.parse(fs.readFileSync(D + 'nav.json')), all = fs.readdirSync(D + 'c').flatMap(f => (C[f.slice(0, -5)] ?? load(f.slice(0, -5))).d ?? []); let n = 0;
const at = (x, z, wide) => { let best = null, e = wide ? 3 : 2; for (const d of all) for (let i = 0; i + 5 < d.p.length; i += 3) { const ax = d.p[i], az = d.p[i + 2], dx = d.p[i + 3] - ax, dz = d.p[i + 5] - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))), q = Math.hypot(x - ax - dx * t, z - az - dz * t); if (q < e && (d.w < 6) === !wide) { e = q; best = d.p[i + 1] + (d.p[i + 4] - d.p[i + 1]) * t; } } return best; };
for (const k of ['car', 'ped']) for (const e of N[k].e) { const g = []; let any = !!e.y; for (let i = 0; i < e.p.length; i += 2) { const y = at(e.p[i], e.p[i + 1], k === 'car' || e.w >= 6); g.push(y); } if (!any && !(k === 'ped' && g.every(v => v !== null) && e.c === 'ste')) continue; const y = g.map((v, i) => +(v ?? T(e.p[i * 2], e.p[i * 2 + 1])).toFixed(2)); if (JSON.stringify(y) !== JSON.stringify(e.y)) { if (g.every(v => v === null)) delete e.y; else e.y = y; n++; } }
fs.writeFileSync(D + 'nav.json', JSON.stringify(N)); for (const k in C) fs.writeFileSync(D + 'c/' + k + '.json', JSON.stringify(C[k])); console.log('chunks', Object.keys(C).length, 'routes', n);
