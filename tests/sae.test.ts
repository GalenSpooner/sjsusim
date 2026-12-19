import fs from 'fs';
import * as THREE from 'three';
import { buildSae, SAE_CENTER, SAE_ID } from '../src/world/sae';
import { REPLACED } from '../src/world/landmarks';
import { ZONE, inside } from '../src/world/bounds';
import { Relief, Terrain, inPoly, type RegEntry, type WorldMeta } from '../src/world/types';

const ok = (c: boolean, m: string) => { if (!c) throw new Error(m); };

function loadTerrain(): Terrain {
  const meta = JSON.parse(fs.readFileSync('public/data/world.json', 'utf8')) as WorldMeta;
  const tb = fs.readFileSync('public/data/terrain.bin');
  const ob = fs.readFileSync('public/data/outer.bin');
  const info = JSON.parse(fs.readFileSync('public/data/far.json', 'utf8'));
  const rb = fs.readFileSync('public/data/far.bin');
  const h = new Uint16Array(tb.buffer, tb.byteOffset, tb.byteLength / 2);
  const o = new Uint16Array(ob.buffer, ob.byteOffset, ob.byteLength / 2);
  const r16 = new Int16Array(rb.buffer, rb.byteOffset, rb.byteLength / 2);
  const rel = new Relief(info, Int32Array.from(r16, v => (v < -1000 ? v + 65536 : v)));
  return new Terrain(meta, h, o, rel);
}

export function saeReplacesChunkBuildingAndIsRegistered() {
  ok(REPLACED.includes(SAE_ID), 'SAE_ID missing from REPLACED');
  const reg = JSON.parse(fs.readFileSync('public/data/registry.json', 'utf8')) as RegEntry[];
  const ids = reg.map(r => r.i);
  ok(ids.every((id, i) => i === 0 || ids[i - 1] < id), 'registry.json must remain strictly sorted by i');
  const entry = reg.find(r => r.i === SAE_ID);
  ok(!!entry && entry.named && entry.name === 'Sigma Alpha Epsilon', 'missing named SAE registry entry');
  ok(entry!.aliases.includes('SAE') && entry!.ref === 'SAE', 'missing SAE alias/ref');
  ok(inside(entry!.x, entry!.z, ZONE) > 0, 'SAE center outside playable ZONE');
  const chunk = JSON.parse(fs.readFileSync('public/data/c/-3_-4.json', 'utf8'));
  const b = chunk.b.find((q: { i: number }) => q.i === SAE_ID);
  ok(!!b && b.s === 'house', 'chunk building 2359 must keep s=house so masks() preserves the front lawn');
  const main = entry!.entrances.find(e => e.main === 1);
  ok(!!main && !inPoly(main.x, main.z, b.p), 'main entrance should sit outside the footprint on the west approach');
  ok(main!.x < -281.5, 'main entrance should face west toward 17th Ave NE');
}

export function saeGeometryAndCollidersAreValidAndInBounds() {
  const T = loadTerrain();
  const { g, col, extra } = buildSae(T);
  const out = g.out();
  ok(out.pos.length > 0 && out.idx.length > 0, 'empty architecture mesh');
  const nv = out.pos.length / 3;
  let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity, minZ = Infinity, maxZ = -Infinity;
  for (let i = 0; i < out.pos.length; i += 3) {
    const x = out.pos[i] + g.ox, y = out.pos[i + 1], z = out.pos[i + 2] + g.oz;
    ok(Number.isFinite(x) && Number.isFinite(y) && Number.isFinite(z), 'non-finite arch vertex');
    minX = Math.min(minX, x); maxX = Math.max(maxX, x);
    minY = Math.min(minY, y); maxY = Math.max(maxY, y);
    minZ = Math.min(minZ, z); maxZ = Math.max(maxZ, z);
  }
  for (let i = 0; i < out.nor.length; i++) ok(Number.isFinite(out.nor[i]), 'non-finite normal');
  for (let i = 0; i < out.idx.length; i++) ok(out.idx[i] < nv, 'arch index out of range');
  // Must stay east of 17th Ave NE sidewalk center (-292.4), north of NE 45th St sidewalk (-372.5), west of alley (-255.1)
  ok(minX > -291.6 && maxX < -259.5, `arch x bounds out of lot: [${minX.toFixed(2)}, ${maxX.toFixed(2)}]`);
  ok(minZ > -422.0 && maxZ < -373.5, `arch z bounds out of lot: [${minZ.toFixed(2)}, ${maxZ.toFixed(2)}]`);
  ok(minY < 70.0 && maxY > 86.5 && maxY < 90.5, `arch y bounds unexpected: [${minY.toFixed(2)}, ${maxY.toFixed(2)}]`);
  ok(Math.hypot(minX - SAE_CENTER.x, minZ - SAE_CENTER.z) <= SAE_CENTER.r, 'NW corner exceeds culling radius');
  ok(Math.hypot(maxX - SAE_CENTER.x, maxZ - SAE_CENTER.z) <= SAE_CENTER.r, 'SE corner exceeds culling radius');

  const cv = col.v.length / 3;
  ok(cv > 0 && col.i.length > 0 && col.i.length % 3 === 0, 'invalid collider trimesh');
  for (let i = 0; i < col.v.length; i++) ok(Number.isFinite(col.v[i]), 'non-finite collider vertex');
  for (let i = 0; i < col.i.length; i++) ok(col.i[i] < cv, 'collider index out of range');

  const names = new Set<string>();
  for (const o of extra) o.traverse(c => {
    if (c.name) names.add(c.name);
    const m = c as THREE.Mesh;
    if (m.isMesh) {
      const p = m.geometry.attributes.position;
      ok(!!p && p.count > 0, `empty extra mesh ${c.name}`);
      for (let i = 0; i < p.array.length; i++) ok(Number.isFinite(p.array[i]), `non-finite vertex in ${c.name}`);
    }
  });
  ok(names.has('sae_lion_north') && names.has('sae_lion_south'), 'missing twin seated gold lions');
  return `${out.idx.length / 3} arch tris, ${col.i.length / 3} col tris`;
}
