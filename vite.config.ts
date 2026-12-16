import { defineConfig, type Plugin } from 'vite';
import fs from 'node:fs'; import path from 'node:path'; import zlib from 'node:zlib';
/** Leaves a .gz next to every large text or map file, so the game server never has to compress while people play. */
const gz: Plugin = { name: 'gz', apply: 'build', closeBundle() { const walk = (d: string) => { for (const f of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, f.name); if (f.isDirectory()) walk(p); else if (/\.(js|css|json|bin|wasm|html)$/.test(f.name) && fs.statSync(p).size > 1400) { const a = fs.readFileSync(p), b = zlib.gzipSync(a, { level: 9 }); if (b.length < a.length * .92) fs.writeFileSync(p + '.gz', b); } } }; walk('dist'); } };
// npm run server starts multiplayer on port 3000. The dev server passes its traffic on.
export default defineConfig({ base: './', plugins: [gz], build: { target: 'es2022', chunkSizeWarningLimit: 4000 }, worker: { format: 'es' }, server: { port: 5199, strictPort: true, proxy: { '/socket.io': { target: 'http://127.0.0.1:3000', ws: true } } } });
