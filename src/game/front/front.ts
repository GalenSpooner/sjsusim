/** Builds the shop fronts of the nine jobs on their walls along the Ave, and keeps their lights and moving parts going.
 * Local to each player: nothing here changes the game. The walls behind them are left blank by src/world/ave.ts (kind x in avedata.ts). */
import * as THREE from 'three';
import { G } from '../../core/ctx';
import { CG, grp as mask } from '../../world/world';
import { wear } from '../../npc/suit';
import { JOBS, type Job } from '../econ.data';
import { folk } from '../shift/cast';
import { grp } from '../shift/stage';
import { dress, front, pack, photo, type Front } from './kit';
import { orbital, pizza, ricks } from './food';
import { dental, fines, honk, qa, queue, stunts } from './offices';
import type { Design } from './parts';

const DESIGNS: Record<string, Design> = { burger: ricks, pizza, qa, line: queue, goose: honk, mascot: stunts, parking: fines, dentist: dental, space: orbital }, NEAR = 190, SEE = 300;
interface Shop { j: Job; f: Front; root: THREE.Group; shadow?: boolean }

export class Fronts {
  shops: Shop[] = [];
  async init() { for (const j of JOBS) { try { await this.build(j); } catch (e) { console.error('front', j.id, e); } await new Promise(r => setTimeout(r, 30)); } }
  private async build(j: Job) {
    const [x, z, w, side] = j.shop, d = DESIGNS[j.id], T = G.world.T, root = new THREE.Group(), yaw = side * Math.PI / 2, wx = (lx: number, lz: number) => [x + side * lz, z - side * lx] as const; let hi = -1e9, lo = 1e9; for (let i = -4; i <= 4; i++) { const y = T.at(...wx(i / 8 * w, .7)); hi = Math.max(hi, y); lo = Math.min(lo, y); }
    // the door goes to the uphill end, where the pavement meets the floor
    const D = T.at(...wx(w / 2 - 1, .8)) >= T.at(...wx(-w / 2 + 1, .8)) ? 1 : -1, f = front(w, d.sill), y = Math.max(T.at(...wx(D * (w / 2 - 1.2), .8)), hi - .12) + .02;
    j.at = [...wx(f.dx || D * (w / 2 - 1.2), 1.7)]; const man = await folk(j.id === 'goose'); if (d.staff !== 'plain') wear(man, d.staff); man.play('Idle_Loop', 0); man.update(.6); man.root.position.set(.5, 0, -2.75); man.root.rotation.set(0, 0, 0); man.root.traverse(o => { o.userData.keep = true; });
    const tex = photo(f.W, g => { d.room(g, f.W); g.add(man.root); g.updateMatrixWorld(true); }, d.look()); man.root.removeFromParent(); man.dispose();
    dress(f, d.style(), D, lo - y, tex); await d.make(f, (f.x0 + f.x1) / 2, f.x1 - f.x0, D);
    const still = grp(...f.live.children.filter(o => (o as THREE.Mesh).isMesh && !o.userData.solo)); root.add(pack(f.g), f.live, pack(still)); root.children[2].traverse(o => { o.castShadow = false; }); root.position.set(x, y, z); root.rotation.y = yaw; root.updateMatrixWorld(true); G.scene.add(root); this.shops.push({ j, f, root });
    const box = (lx: number, ly: number, lz: number, a: number, b: number, c: number) => { const [px, pz] = wx(lx, lz); G.phys.createCollider(G.R.ColliderDesc.cuboid(a / 2, b / 2, c / 2).setTranslation(px, y + ly, pz).setRotation({ x: 0, y: Math.sin(yaw / 2), z: 0, w: Math.cos(yaw / 2) }).setCollisionGroups(mask(CG.BUILD, 0xffff))); }; box(0, 1.9, .2, f.W, 5, .44); for (const [lx, lz, a, c, h] of f.solid) box(lx, h / 2 - .2, lz, a, h + .4, c);
  }
  update(dt: number) {
    const p = G.cam.position, n = G.world.sky.night; for (const s of this.shops) {
      const d = Math.hypot(p.x - s.root.position.x, p.z - s.root.position.z); s.root.visible = d < SEE; s.f.live.visible = d < 150; if (d > NEAR) continue; const near = d < 70; if (s.shadow !== near) { s.shadow = near; s.root.traverse(o => { const m = o as THREE.Mesh; if (!m.isMesh) return; m.userData.sh ??= m.castShadow; m.castShadow = near && m.userData.sh; }); }
      for (const l of s.f.lit) l.m.emissiveIntensity = l.d + (l.n - l.d) * n; if (s.f.glass) s.f.glass.value = .55 + n * .75; for (const t of s.f.tick) t(G.t, dt, n);
    }
  }
}
