// Serves the built game and runs multiplayer. Start with: npm start
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import fs from 'node:fs';
import { Server } from 'socket.io';
import { config } from './config.js';
import { Lobby } from './lobby.js';
import { registerSockets } from './sockets.js';

const dist = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../dist'), started = Date.now();
export function createServer(over = {}) {
  const cfg = { ...config, ...over }, app = express(); app.disable('x-powered-by'); app.set('trust proxy', cfg.trustProxy);
  app.use((_q, r, next) => { r.setHeader('X-Content-Type-Options', 'nosniff'); r.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin'); r.setHeader('Permissions-Policy', 'microphone=(self), camera=(), geolocation=()'); next(); });
  const server = http.createServer(app), io = new Server(server, { maxHttpBufferSize: 32 * 1024, pingInterval: 10000, pingTimeout: 8000, cors: cfg.corsOrigins.length ? { origin: cfg.corsOrigins } : undefined }), lobby = new Lobby(io, cfg); registerSockets(io, lobby, cfg);
  app.get('/health', (_q, r) => { r.setHeader('Cache-Control', 'no-store'); r.json({ status: 'ok', uptime: Math.round((Date.now() - started) / 1000), ...lobby.stats() }); });
  // Vite puts a hash in the names of scripts and styles, so those can be kept forever. Models and map data keep their names.
  // The build leaves a .gz next to large files. Sending that costs a small host nothing.
  const TYPE = { js: 'text/javascript', css: 'text/css', json: 'application/json', bin: 'application/octet-stream', wasm: 'application/wasm', html: 'text/html' }, packed = new Set(); const walk = d => { for (const f of fs.existsSync(d) ? fs.readdirSync(d, { withFileTypes: true }) : []) if (f.isDirectory()) walk(path.join(d, f.name)); else if (f.name.endsWith('.gz')) packed.add('/' + path.relative(dist, path.join(d, f.name)).split(path.sep).join('/').slice(0, -3)); }; walk(dist);
  app.use((q, r, next) => { if (q.path === '/' || /^\/[A-Za-z]{4}$/.test(q.path)) return next(); if (packed.has(q.path) && q.acceptsEncodings('gzip')) { r.setHeader('Content-Type', TYPE[q.path.split('.').pop()] + (/\.(js|css|html)$/.test(q.path) ? '; charset=utf-8' : '')); r.setHeader('Content-Encoding', 'gzip'); r.setHeader('Vary', 'Accept-Encoding'); q.url = q.url.replace(q.path, q.path + '.gz'); } next(); });
  app.use(express.static(dist, { index: false, setHeaders: (r, p) => r.setHeader('Cache-Control', /[\\/]assets[\\/][^\\/]+-[\w-]{8}\.(js|css|wasm|woff2)(\.gz)?$/.test(p) ? 'public, max-age=31536000, immutable' : 'no-cache' /* kept, but checked for a newer version each time */) }));
  // The game, and links to a friend's campus such as /ABCD.
  app.get(/^\/([A-Za-z]{4})?$/, (_q, r) => { r.setHeader('Cache-Control', 'no-cache'); r.sendFile(path.join(dist, 'index.html')); });
  app.use((_q, r) => r.status(404).json({ error: 'Not found' })); app.use((e, _q, r, _n) => { console.error(e); r.status(500).json({ error: 'Server error' }); });
  return { app, server, io, lobby, cfg };
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const { server, io, lobby, cfg } = createServer(); server.listen(cfg.port, cfg.host, () => console.log(`UW Simulator on http://localhost:${cfg.port} · ${cfg.hardCap} players per campus, ${cfg.maxServers} campuses`));
  let off = false; const stop = () => { if (off) return; off = true; io.emit('bye', { why: 'restart' }); lobby.close(); setTimeout(() => { io.close(); server.close(() => process.exit(0)); }, 300); setTimeout(() => process.exit(0), 4000).unref(); };
  process.on('SIGTERM', stop); process.on('SIGINT', stop); process.on('unhandledRejection', e => console.error('unhandled rejection', e));
}
