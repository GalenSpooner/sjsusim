/** Campus security. Local to each player: everyone has their own officers and their own stars.
 * Officers walk around near the player. A crime one of them sees adds a star, up to three: one star and they jog after you, two and they sprint and more join, three and a patrol cart comes and they dive at you.
 * Getting caught costs money (FINE in econ.data.ts), never below zero. Break line of sight long enough, stand in a crowd, or change clothes out of sight to lose them.
 * Officer Bramble is your nemesis: each catch promotes them and they get more dramatic. */
import { SECRET } from '../vehicles/models';
import { CLOTHES } from './gear';
import * as THREE from 'three';
import { G, damp, lerp, on } from '../core/ctx';
import { Person } from '../npc/chars';
import { CG, grp } from '../world/world';
import { FINE, NEMESIS_RANKS } from './econ.data';
import { usd } from './econ';
import { Walker } from '../pals/walker';
import type { Route } from './route';

const V3 = THREE.Vector3, NAMES = ['Bramble', 'Okafor', 'Lindqvist', 'Pham'], LOOK = { tint: '#1d2a44', pant: '#1a1d24' };
/** Seconds out of sight needed to lose them, by stars. */
const LOSE = [0, 7, 11, 15];
interface Cop { p: Person; n: string; x: number; z: number; y: number; yaw: number; tx: number; tz: number; retarget: number; sees: boolean; dive: number; nem: boolean; /** In somebody's hands, or in the air. */ away?: boolean; w: Walker; /** Way round buildings when the straight line is blocked. */ way: [number, number][]; plan: number; /** Progress check: where they were, when, and how long they may squeeze straight on after getting wedged. */ mk?: { x: number; z: number; t: number; push: number } }

/** What officers go by: the outfit and what is worn over it, not the pet or the scooter trail. */
const clothes = () => JSON.stringify({ ...G.s.look, wear: (G.s.look.wear ?? 0) & CLOTHES });
export class Security {
  stars = 0; private cops: Cop[] = []; private cart?: { g: THREE.Group; free: () => void; x: number; z: number; yaw: number; v: number; w: Walker; way: [number, number][]; plan: number }; private hidden = 0; private look = ''; private ready = false; private caught = 0; private bush = false; private bushT = 0; private seenAt = new V3();
  async init() {
    const shapes = ['m0', 'f0', 'm1', 'f1']; for (let i = 0; i < 4; i++) { const p = await Person.make({ shape: shapes[i], outfit: 0, hair: i % 4, skin: (i * 2) % 6, ...LOOK }); p.root.visible = false; G.scene.add(p.root); this.cops.push({ p, n: NAMES[i], x: 0, z: 0, y: 0, yaw: 0, tx: 0, tz: 0, retarget: 0, sees: false, dive: 0, nem: i === 0, w: new Walker(.34, 1), way: [], plan: 0 }); }
    on('crime', e => this.crime(e.k, e.x, e.z)); this.look = clothes(); this.ready = true;
  }
  /** Nemesis rank name, from how many times they have caught you. */
  private get rank() { return NEMESIS_RANKS[Math.min(NEMESIS_RANKS.length - 1, G.s.stats.nemesis ?? 0)]; }
  /** An officer within reach, for picking up or bowling over. take() stops them from acting, back() puts them on their feet again. */
  near(r: number, at: { x: number; y: number; z: number } = G.player.p) { const c = this.cops.find(c => c.p.root.visible && !c.away && Math.hypot(c.x - at.x, c.z - at.z) < r && Math.abs(c.y - at.y) < 2.2); return c ? { name: c.n, p: c.p, x: c.x, y: c.y, z: c.z, yaw: c.yaw, take: () => { c.away = true; c.dive = 0; }, back: (x: number, y: number, z: number) => { c.away = false; c.x = x; c.y = y; c.z = z; c.w.put(new V3(x, y, z), c.yaw); c.way = []; c.p.root.rotation.set(0, c.yaw, 0); if (this.stars) G.ui.bark(c.p.root, 'I have been a hat. I have been somebody’s hat.'); } } : null; }
  private eye(c: Cop) { const P = G.player.p, o = new V3(c.x, c.y + 1.6, c.z), d = new V3(P.x - c.x, P.y + 1.2 - o.y, P.z - c.z), l = d.length(); if (l > 38 || this.bush && l > 3.5) return false; d.divideScalar(l); return !G.phys.castRay(new G.R.Ray(o, d), l - .5, true, undefined, grp(CG.CHAR, CG.BUILD)); }
  /** A crime at x, z: a star if an officer can see it. */
  crime(k: string, x: number, z: number) {
    if (G.rag.racing) return; // the street is closed for the race
    if (!this.ready) return; const seen = this.cops.find(c => c.p.root.visible && Math.hypot(c.x - x, c.z - z) < 38 && this.eye(c)); if (!seen) return;
    const was = this.stars; this.stars = Math.min(3, this.stars + 1); this.hidden = 0; this.seenAt.set(x, 0, z); if (this.stars > was) { G.snd.ui('click'); G.ui.toast(k === 'ram' ? 'Security saw that.' : k === 'steal' ? 'Security saw you take that car.' : 'Security saw that.', 'warn', `${'★'.repeat(this.stars)}`); }
  }
  private place(c: Cop, near: boolean) { const P = G.player.p, a = Math.random() * Math.PI * 2, r = near ? 24 + Math.random() * 14 : 45 + Math.random() * 40; c.x = P.x + Math.cos(a) * r; c.z = P.z + Math.sin(a) * r; c.y = G.world.T.at(c.x, c.z); c.tx = c.x; c.tz = c.z; c.p.root.visible = true; [c.x, c.z] = G.game.ped.snap(c.x, c.z); c.y = G.world.T.at(c.x, c.z); c.w.put(new V3(c.x, c.y, c.z), 0); c.way = []; }
  update(dt: number) {
    if (!this.ready || !G.playing) return; if (G.rag.racing && this.stars) this.clear('Security waits until the race is over. Then forgets.'); const P = G.player, pp = P.p, T = G.world.T, n = this.stars === 0 ? 2 : this.stars === 1 ? 2 : 4;
    // clothes changed while nobody watched: they are looking for someone else now
    const lk = clothes(); if (lk !== this.look) { this.look = lk; if (this.stars && !this.cops.some(c => c.sees)) { this.clear('New clothes. They walk right past you.'); } }
    // standing still inside a bush hides you from anyone who is not right on top of it
    if ((this.bushT -= dt) < 0) { this.bushT = .25; const was = this.bush; this.bush = this.stars > 0 && P.mode === 'foot' && P.speed < .5 && !!G.world.bush(pp.x, pp.z, .25); if (this.bush && !was) G.ui.toast('Hidden in the bush. Hold still.', 'note'); }
    let anySee = false;
    this.cops.forEach((c, i) => {
      if (c.away) { c.sees = false; return; }
      const on = i < n && !G.game.scene && P.mode !== 'busy'; if (!on) { c.p.root.visible = false; return; } if (!c.p.root.visible || Math.hypot(c.x - pp.x, c.z - pp.z) > 160) this.place(c, this.stars > 0);
      c.sees = this.stars > 0 && this.eye(c); if (c.sees) anySee = true;
      let sp = 1.3, clip = 'Walk_Loop';
      if (this.stars) { if (c.sees) { c.tx = pp.x; c.tz = pp.z; } else if ((c.retarget -= dt) < 0) { c.retarget = 2; c.tx = this.seenAt.x + (Math.random() - .5) * 20; c.tz = this.seenAt.z + (Math.random() - .5) * 20; } sp = this.stars === 1 ? 3.4 : 6.2; clip = this.stars === 1 ? 'Jog_Fwd_Loop' : 'Sprint_Loop'; }
      else if ((c.retarget -= dt) < 0 || Math.hypot(c.tx - c.x, c.tz - c.z) < 1) { c.retarget = 8 + Math.random() * 8; const a = Math.random() * Math.PI * 2; c.tx = pp.x + Math.cos(a) * (30 + Math.random() * 40); c.tz = pp.z + Math.sin(a) * (30 + Math.random() * 40); }
      const dx = c.tx - c.x, dz = c.tz - c.z, d = Math.hypot(dx, dz), toP = Math.hypot(pp.x - c.x, pp.z - c.z);
      // three stars: a flying tackle from a few metres out
      if (this.stars === 3 && c.sees && toP < 4.5 && !c.dive) { c.dive = .001; G.ui.toast(c.nem ? `${this.rank} ${c.n}: "${DIVE[Math.min(DIVE.length - 1, G.s.stats.nemesis ?? 0)]}"` : `Officer ${c.n} dives!`, 'warn'); }
      if (c.dive) { c.dive += dt; const k = Math.min(1, dt * 8); c.x = lerp(c.x, pp.x, k); c.z = lerp(c.z, pp.z, k); c.p.play('Jump_Loop', .1); if (c.dive > .6) c.dive = 0; }
      else { this.step(c, d, sp, dt); c.p.play(c.w.v > .3 ? clip : 'Idle_Loop', .25); }
      if (c.dive) { c.y = lerp(c.y, T.at(c.x, c.z), damp(12, dt)); c.w.put(new V3(c.x, c.y, c.z), c.yaw); } c.p.root.position.set(c.x, c.y, c.z); c.p.root.rotation.y = c.yaw; c.p.update(dt);
      if (this.stars && toP < (c.dive ? 1.6 : 1.1) && Math.abs(pp.y - c.y) < 1.6 && (P.speed < 4.5 || c.dive) && G.veh.cur?.type !== SECRET && G.t > this.caught) this.catch(c);
    });
    this.cartStep(dt, anySee);
    if (this.stars) { if (anySee) { this.hidden = 0; this.seenAt.copy(pp); } else { const crowd = G.crowd.list.filter(q => q.on && Math.hypot(q.x - pp.x, q.z - pp.z) < 3).length >= 3; this.hidden += dt * (crowd ? 2 : 1); if (this.hidden > LOSE[this.stars]) this.clear(crowd ? 'You blend into the crowd. Lost them.' : 'Lost them.'); } }
    G.ui.stars(this.stars, anySee);
  }
  /** Straight at the target while the way is clear, otherwise along the footpaths. The walker bends around whatever is right in front. */
  private step(c: Cop, d: number, sp: number, dt: number) {
    const to = new V3(c.tx, c.y, c.tz); if ((c.plan -= dt) < 0) { c.plan = .8 + Math.random() * .4; const dir = to.clone().sub(c.w.p).setY(0), l = dir.length(); dir.normalize(); const open = l < 1 || !G.phys.castRay(new G.R.Ray({ x: c.w.p.x, y: c.w.p.y + 1, z: c.w.p.z }, dir), l, true, undefined, grp(CG.CHAR, CG.BUILD)); if (open) c.way = []; else if (!c.way.length || c.w.lost > 1) { const r: Route | null = G.game.ped.find(c.w.p.x, c.w.p.z, c.tx, c.tz); c.way = r ? r.p.slice() : []; } }
    while (c.way.length && Math.hypot(c.way[0][0] - c.w.p.x, c.way[0][1] - c.w.p.z) < 1.4) c.way.shift(); if (c.way.length) to.set(c.way[0][0], c.y, c.way[0][1]);
    // swinging left and right in front of a corner counts as walking for the walker, so real progress is measured here
    const m = c.mk ??= { x: c.w.p.x, z: c.w.p.z, t: 1, push: 0 }; if ((m.t -= dt) < 0) { if (d > 2 && c.w.v > 1 && Math.hypot(c.w.p.x - m.x, c.w.p.z - m.z) < .6) m.push = 1.2; m.x = c.w.p.x; m.z = c.w.p.z; m.t = 1; }
    if (m.push > 0) { m.push -= dt; const l = Math.hypot(to.x - c.w.p.x, to.z - c.w.p.z) || 1, s = Math.min(l, 1.6 * dt); c.w.p.x += (to.x - c.w.p.x) / l * s; c.w.p.z += (to.z - c.w.p.z) / l * s; c.w.yaw = Math.atan2(to.x - c.w.p.x, to.z - c.w.p.z); c.w.p.y = G.world.T.at(c.w.p.x, c.w.p.z); }
    else if (d > .6) c.w.go(dt, to, sp, .3, false); else c.w.v = 0; if (c.w.lost > 4) { c.w.lost = 0; c.retarget = 0; if (!this.stars) this.place(c, false); } c.x = c.w.p.x; c.z = c.w.p.z; c.y = c.w.p.y; c.yaw = c.w.yaw;
  }
  /** Three stars bring the patrol cart. */
  private cartStep(dt: number, see: boolean) {
    const P = G.player.p; if (this.stars < 3) { if (this.cart) { this.cart.free(); this.cart = undefined; } return; }
    if (!this.cart) { const a = Math.random() * Math.PI * 2, [x, z] = G.game.ped.snap(P.x + Math.cos(a) * 60, P.z + Math.sin(a) * 60), w = new Walker(1.25, .9); w.put(new V3(x, G.world.T.at(x, z), z), a); this.cart = { ...G.veh.spare('police', '#ffffff'), x, z, yaw: 0, v: 0, w, way: [], plan: 0 }; G.scene.add(this.cart.g); }
    const c = this.cart, d = Math.hypot(P.x - c.x, P.z - c.z), to = P.clone(); if ((c.plan -= dt) < 0) { c.plan = 1.2; c.way = d > 25 || c.w.lost > 1 ? G.game.ped.find(c.x, c.z, P.x, P.z)?.p.slice() ?? [] : []; } while (c.way.length && Math.hypot(c.way[0][0] - c.x, c.way[0][1] - c.z) < 4) c.way.shift(); if (c.way.length) to.set(c.way[0][0], c.w.p.y, c.way[0][1]);
    if (d > 8) c.w.go(dt, to, see ? 13 : 9, .5, false); else c.w.v = 0; c.x = c.w.p.x; c.z = c.w.p.z; c.v = c.w.v; c.yaw = c.w.yaw; c.g.position.copy(c.w.p); c.g.rotation.set(-c.w.slope(1.2), c.yaw, 0, 'YXZ');
  }
  private catch(c: Cop) {
    const P = G.player, fine = Math.min(G.s.money, FINE[this.stars]); this.caught = G.t + 6; if (G.veh.cur) G.veh.leave(true); if (fine) G.econ.money(-fine, `Fine from Officer ${c.n}`);
    let line = `Officer ${c.n} catches you. Fine: ${usd(fine)}.`; if (c.nem) { const r = this.rank; G.s.stats.nemesis = (G.s.stats.nemesis ?? 0) + 1; line = `${r} ${c.n}: "${CATCH[Math.min(CATCH.length - 1, G.s.stats.nemesis - 1)]}" Fine: ${usd(fine)}. Promoted to ${this.rank}.`; }
    P.shake = .4; G.snd.fall(1); G.ui.banner('Caught', line, true); this.clear(''); void G.game.save();
  }
  private clear(msg: string) { if (msg && this.stars >= 2 && !G.rag.racing) G.secret?.escaped(); this.stars = 0; this.hidden = 0; for (const c of this.cops) { c.dive = 0; c.retarget = 0; } if (msg) G.ui.toast(msg, 'note'); }
}
const DIVE = ['Stop right there!', 'Not this time!', 'For the badge!', 'I HAVE TRAINED FOR THIS MOMENT!', 'TELL MY MOTHER I WAS BRAVE!'];
const CATCH = ['Gotcha. Rules are rules.', 'We meet again.', 'Every time. EVERY TIME.', 'I knew you would come back. I always know.', 'They gave me a medal for you. A MEDAL.', 'This campus is mine. MINE.'];
