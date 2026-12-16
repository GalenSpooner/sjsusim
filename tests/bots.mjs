// Fills a campus with walking bots, for load tests: node tests/bots.mjs <how many> [campus code] [server address]
import { io } from 'socket.io-client';
const [n = '10', code = '', url = 'http://127.0.0.1:3000'] = process.argv.slice(2), SIZE = 28, WALK = 1, JOG = 2, BOARD = 1, A = { x: -290, z: 225 }, T = Math.PI * 2;
const wait = ms => new Promise(r => setTimeout(r, ms)), rnd = (a, b) => a + Math.random() * (b - a), stat = { in: 0, queue: 0, no: 0, bytes: 0 };
for (let i = 0; i < +n; i++) {
  const s = io(url, { transports: ['websocket'], forceNew: true }), shape = ['m0', 'm1', 'f0', 'f1'][i % 4], look = { shape, outfit: i % 6, hair: i % 4, skin: i % 6 }; let skew = 0, on = false, y = 47.16, k = rnd(0, T), kind = i % 5 === 4 ? 'board' : i % 3 === 0 ? 'jog' : 'walk', R = rnd(4, 17), v = kind === 'board' ? 6 : kind === 'jog' ? 3.6 : 1.5;
  const seated = r => { on = true; stat.in++; skew = r.now - Date.now(); };
  s.on('seat', seated); s.on('bye', d => { on = false; console.log('bot', i, 'left:', d.why); }); s.on('s', b => stat.bytes += b.length);
  /* a campus can be full of seats held for players who just dropped, so keep trying */ const join = () => s.emit('join', { name: 'Bot ' + (i + 1), look, ...(code ? { code } : {}) }, r => r.ok ? seated(r) : r.err === 'queue' ? stat.queue++ : (stat.no++, setTimeout(join, 4000))); s.on('connect', join);
  let t = Date.now(); setInterval(() => { const now = Date.now(), dt = (now - t) / 1000; t = now; if (!on) return; k += v / R * dt; const b = Buffer.alloc(SIZE), yaw = Math.atan2(Math.cos(k), -Math.sin(k)); b.writeFloatLE(A.x + Math.cos(k) * R, 0); b.writeFloatLE(y, 4); b.writeFloatLE(A.z + Math.sin(k) * R, 8); b.writeInt16LE(Math.round(yaw * 10000), 12); b[14] = kind === 'board' ? 0 : kind === 'jog' ? JOG : WALK; b[15] = 60; b[16] = kind === 'board' ? BOARD : 0; b[17] = 1; b.writeUInt16LE((now + skew) % 65536, 26); s.volatile.emit('m', b); }, 83);
  setInterval(() => { if (on && Math.random() < .3) s.emit('chat', { t: ['hi', 'who wants to play chess', 'anyone at the fountain?', 'nice board'][i % 4] }); }, 9000 + i * 300); await wait(40);
}
await wait(1500); console.log(stat); setInterval(() => { console.log(`${Math.round(stat.bytes / 5 / Math.max(1, stat.in) / 102.4) / 10} KB/s to each player`); stat.bytes = 0; }, 5000); stat.bytes = 0;
