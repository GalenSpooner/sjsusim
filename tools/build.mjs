// Builds into dist-next, then copies the result over dist, so a running server never serves half a build.
// Open tabs keep working: files of the previous build stay for a while because their names carry a hash.
// node tools/build.mjs           build and publish
// node tools/build.mjs --stage   build into dist-next only
// node tools/build.mjs --publish publish what is in dist-next
import fs from 'node:fs'; import path from 'node:path';
const NEXT = 'dist-next', OUT = 'dist', KEEP_DAYS = 7, stage = process.argv.includes('--stage'), only = process.argv.includes('--publish');
const files = (d, at = '') => fs.readdirSync(path.join(d, at), { withFileTypes: true }).flatMap(f => f.isDirectory() ? files(d, path.join(at, f.name)) : [path.join(at, f.name)]);
if (!only) { process.env.OUT_DIR = NEXT; const { build } = await import('vite'); await build(); }
if (!stage) {
  if (!fs.existsSync(path.join(NEXT, 'index.html'))) throw new Error('Nothing to publish: run node tools/build.mjs first');
  const all = files(NEXT), page = f => /^index\.html/.test(f); fs.mkdirSync(OUT, { recursive: true });
  for (const f of [...all.filter(f => !page(f)), ...all.filter(page)]) { const to = path.join(OUT, f), tmp = to + '.tmp'; fs.mkdirSync(path.dirname(to), { recursive: true }); fs.copyFileSync(path.join(NEXT, f), tmp); fs.renameSync(tmp, to); }
  const now = new Set(all), old = Date.now() - KEEP_DAYS * 864e5; let gone = 0;
  for (const f of files(OUT)) if (!now.has(f) && (!f.startsWith('assets' + path.sep) || fs.statSync(path.join(OUT, f)).mtimeMs < old)) { fs.rmSync(path.join(OUT, f)); gone++; }
  fs.rmSync(NEXT, { recursive: true }); console.log(`Published ${all.length} files to ${OUT}, removed ${gone} old ones.`);
}
