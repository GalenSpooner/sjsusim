// Ground height for the movement checks: the same survey grids the game draws (public/data/terrain.bin and outer.bin).
// Outside both grids the answer is null and height checks are skipped there.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { readGrid } from './grid.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

function sample(g, d, x, z) {
  const { x0, z0, w, h, cell, hmin, hs } = g;
  const c = Math.min(Math.max((x - x0) / cell - .5, 0), w - 1.001), r = Math.min(Math.max((z - z0) / cell - .5, 0), h - 1.001);
  const i = c | 0, j = r | 0, a = c - i, b = r - j, k = j * w + i;
  return hmin + hs * ((d[k] * (1 - a) + d[k + 1] * a) * (1 - b) + (d[k + w] * (1 - a) + d[k + w + 1] * a) * b);
}
const inside = (g, x, z) => x > g.x0 && z > g.z0 && x < g.x0 + g.w * g.cell && z < g.z0 + g.h * g.cell;

export class Ground {
  /** dir holds world.json, terrain.bin and outer.bin. A missing folder gives a Ground that knows nothing. */
  constructor(dir) {
    try {
      this.m = JSON.parse(fs.readFileSync(path.join(dir, 'world.json'), 'utf8'));
      const u16 = f => readGrid(fs.readFileSync(path.join(dir, f)));
      this.d = u16('terrain.bin'); this.o = u16('outer.bin');
    } catch { this.m = null; }
  }
  /** Height of the ground (or the lake surface) in metres, or null where nothing is known. */
  at(x, z) {
    const m = this.m; if (!m) return null;
    let y = null; if (inside(m, x, z)) y = sample(m, this.d, x, z); else if (m.outer && inside(m.outer, x, z)) y = sample(m.outer, this.o, x, z);
    return y === null ? null : Math.max(y, m.lake ?? -Infinity);
  }
}

let shared;
/** One Ground for the whole server: the built copy first, then the source copy. */
export function ground() {
  if (!shared) { const built = path.join(root, 'dist', 'data'); shared = new Ground(fs.existsSync(path.join(built, 'terrain.bin')) ? built : path.join(root, 'public', 'data')); }
  return shared;
}
