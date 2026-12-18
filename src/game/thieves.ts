/** Geese and seagulls that rob you, and the goose debt. Local to each player (other players see the geese where the shared clock puts them, not the chase).
 * Never takes more than a small share, and the money can always be won back: a goose waits at the end of its run, a gull sits on a roof until you reach it or bribe it with food.
 * The goose debt: The Goosefather lends you money you never asked for. Interest is 20% a day. While you owe him, his crew robs you more often, and each chase is a new kind:
 * a street getaway, a getaway on the water, a hideout, and finally the boss himself. */
import * as THREE from 'three';
import { G, clamp, damp } from '../core/ctx';
import { CG, grp } from '../world/world';
import { FLOCKS, type Goose } from '../npc/geese';
import { usd } from './econ';
import type { Prompt } from './game';
import { Flier } from '../npc/critter';
import { hideout } from '../world/stand';

/** Biggest share a thief takes, and the most in dollars. */
const SHARE = .1, CAP = 25, GULL_SHARE = .08, GULL_CAP = 15, FLEE = 5.4, BOSS = 6;
const KINDS = ['street', 'water', 'hideout', 'boss'] as const;
type Kind = typeof KINDS[number];
/** The Goosefather's lawn. */
const DON = { x: FLOCKS[2][0] + 6, z: FLOCKS[2][1] - 4 };
interface Chase { /** Where it stood at the last check, time to the next one, and a detour round an obstacle. */ was?: [number, number]; look?: number; via?: [number, number]; g: Goose; loot: number; kind: Kind; to: [number, number]; t: number; home: boolean; crate?: THREE.Object3D }
interface Gull { o: THREE.Group; f: Flier; loot: number; a: THREE.Vector3; b: THREE.Vector3; t: number; st: 'dive' | 'away' | 'sit' | 'eat' | 'leave'; perch: THREE.Vector3 }

export class Thieves {
  private chase: Chase | null = null; private gull: Gull | null = null; private next = 150; private don?: Goose; private hat?: THREE.Mesh;
  private get debt() { return G.s.stats.gdebt ?? 0; }
  init() {
    // The Goosefather is the first goose of the flock by the HUB lawn, bigger and in a hat.
    this.don = G.geese.list.find(g => g.flock === 2);
    if (this.don) { this.don.root.scale.setScalar(1.45); this.hat = new THREE.Mesh(new THREE.CylinderGeometry(.09, .11, .1, 12), new THREE.MeshStandardMaterial({ color: '#1a1a1a', roughness: .6 })); const brim = new THREE.Mesh(new THREE.CylinderGeometry(.16, .16, .015, 16), this.hat.material); brim.position.y = -.05; this.hat.add(brim); this.hat.position.set(0, .12, 0); this.don.head.add(this.hat); this.park(); }
    this.interest();
  }
  /** The Goosefather stands on his lawn unless he is out robbing you himself. */
  private park() { if (this.don && this.chase?.g !== this.don) this.don.ctl = { x: DON.x, z: DON.z, v: 1.2, open: 0, face: Math.atan2(G.player.p.x - DON.x, G.player.p.z - DON.z) }; }
  /** Interest: 20% for every game day since it was last added. */
  private interest() { const d = G.s.day, last = G.s.stats.gday ?? d; if (this.debt > 0 && d > last) G.s.stats.gdebt = Math.ceil(this.debt * 1.2 ** (d - last)); G.s.stats.gday = d; }
  update(dt: number) {
    if (!G.playing) return; const P = G.player, p = P.p; this.interest();
    if (this.don && this.don.ctl && this.chase?.g !== this.don) { this.don.ctl.face = Math.atan2(p.x - this.don.x, p.z - this.don.z); this.don.ctl.open = Math.hypot(p.x - DON.x, p.z - DON.z) < 6 ? .4 + .4 * Math.sin(G.t * 3) : 0; }
    if (this.chase) this.run(dt); if (this.gull) this.fly(dt);
    const calm = P.mode === 'foot' && !G.game.scene && !G.mog.on && !G.race.mine && !G.trials.run && !G.ui.blocking && !G.rag.down && G.s.money >= 20;
    if (this.chase || this.gull || !calm) return; this.next -= dt; if (this.next > 0) return;
    const g = G.geese.list.filter(o => !o.ctl && (o.mood === 'graze' || o.mood === 'warn') && o !== this.don).sort((a, b) => Math.hypot(a.x - p.x, a.z - p.z) - Math.hypot(b.x - p.x, b.z - p.z))[0];
    if (g && Math.hypot(g.x - p.x, g.z - p.z) < 7) { if (this.debt <= 0) { if (G.geese.fate(g.flock) !== 'rob') return; G.geese.sated(g.flock); } this.rob(g, this.debt > 0 ? KINDS[(G.s.stats.gchase ?? 0) % 4] : 'street'); }
    else if (Math.random() < dt * .05 && !G.world.outside(p.x, p.z)) this.swoop();
  }
  // ---------------- geese
  private rob(g: Goose, kind: Kind) {
    const p = G.player.p; if (kind === 'boss' && this.don) { g = this.don; g.x = p.x + 4; g.z = p.z + 4; g.y = G.world.T.at(g.x, g.z); }
    const loot = Math.min(Math.floor(G.s.money * SHARE), CAP * (kind === 'boss' ? 2 : 1)); if (loot < 1) return;
    const to = this.where(kind, g); if (Math.hypot(to[0] - g.x, to[1] - g.z) < 8) { this.next = 20; return; } G.econ.money(-loot, 'Robbed by a goose'); if (kind === 'water' && G.world.T.at(to[0], to[1]) >= G.world.meta.lake - .4) kind = 'street'; let crate: THREE.Object3D | undefined; if (kind === 'hideout') { crate = hideout(); crate.position.set(to[0], G.world.T.at(to[0], to[1]), to[1]); G.scene.add(crate); }
    this.chase = { g, loot, kind, to, t: 0, home: false, crate }; g.ctl = { x: to[0], z: to[1], v: FLEE, open: 1 }; G.snd.roy('honk'); G.player.shake = .4;
    G.ui.toast({ street: `A goose took ${usd(loot)} and ran. Chase it down!`, water: `A goose took ${usd(loot)} and is heading for the water!`, hideout: `A goose took ${usd(loot)}. It's running for the crew's hideout.`, boss: `The Goosefather himself took ${usd(loot)}. “Interest.”` }[kind], 'warn');
    G.game.mark(to[0], to[1], kind === 'hideout' ? 'Goose hideout' : 'Thief goose');
  }
  /** How far a goose can run along this heading before a wall or a prop, up to d metres. */
  private open(g: Goose, yaw: number, d: number) { const T = G.world.T, s = 6; let x = g.x, z = g.z; for (let n = 0; n < d; n += s) { const X = g.x + Math.sin(yaw) * (n + s), Z = g.z + Math.cos(yaw) * (n + s), y = T.at(x, z) + .5, v = new THREE.Vector3(X - x, T.at(X, Z) + .5 - y, Z - z), l = v.length(); v.divideScalar(l); if (G.phys.castShape({ x, y, z }, { x: 0, y: 0, z: 0, w: 1 }, v, new G.R.Ball(.3), 0, l, true, undefined, grp(CG.CHAR, CG.BUILD | CG.PROP), G.player.col)) return n; x = X; z = Z; } return d; }
  /** A blocked thief runs along the obstacle: the open heading that ends nearest to where it is going. */
  private around(g: Goose, to: [number, number]): [number, number] { let best: [number, number] = to, bd = 1e9; for (let k = 0; k < 16; k++) { const b = k / 16 * Math.PI * 2, n = Math.min(14, this.open(g, b, 18)); if (n < 5) continue; const x = g.x + Math.sin(b) * n, z = g.z + Math.cos(b) * n, d = Math.hypot(to[0] - x, to[1] - z) + Math.random() * 8; if (d < bd) { bd = d; best = [x, z]; } } return best; }
  /** Where the thief runs. Water if there is lake within reach, a hideout 50 to 70 m off, otherwise straight away from you. */
  private where(kind: Kind, g: Goose): [number, number] {
    const p = G.player.p, a = Math.atan2(g.x - p.x, g.z - p.z), T = G.world.T, lake = G.world.meta.lake;
    if (kind === 'water') { let best: [number, number] | null = null, bd = 1e9; for (let r = 20; r <= 140; r += 10) for (let k = 0; k < 16; k++) { const b = k / 16 * Math.PI * 2, x = g.x + Math.sin(b) * r, z = g.z + Math.cos(b) * r; if (T.at(x, z) < lake - .4 && r < bd) { bd = r; best = [x, z]; } } if (best) return best; }
    const d = kind === 'hideout' ? 60 : kind === 'boss' ? 70 : 45; let far = 0, best: [number, number] = [g.x, g.z];
    // the first open run wins; with none, the longest one, stopping short of whatever ends it
    for (let k = 0; k < 18; k++) { const b = a + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * .35, r = this.open(g, b, d), n = r < d ? r - 2 : d, x = g.x + Math.sin(b) * n, z = g.z + Math.cos(b) * n; if (n <= far || T.at(x, z) <= lake || G.world.outside(x, z) || !G.world.ready(x, z)) continue; far = n; best = [x, z]; if (n === d) break; }
    return best;
  }
  private run(dt: number) {
    const C = this.chase!, g = C.g, p = G.player.p, d = Math.hypot(g.x - p.x, g.z - p.z), at = Math.hypot(g.x - C.to[0], g.z - C.to[1]); C.t += dt;
    if (!C.home && (at < 3 || C.t > 30)) { C.home = true; G.game.mark(g.x, g.z, 'Thief goose'); }
    // a goose on the water gets bored after 25 s and paddles back to the nearest shore, so it is always reachable on foot
    if (C.kind === 'water' && C.home && C.t > 25 && G.world.T.at(g.x, g.z) < G.world.meta.lake) { const s = this.where('street', g); C.to = s; C.home = false; C.t = 0; G.game.mark(s[0], s[1], 'Thief goose'); }
    if (!C.home && (C.look = (C.look ?? 1.2) - dt) <= 0) { const w = C.was; if (w && Math.hypot(g.x - w[0], g.z - w[1]) < 1.5) C.via = this.around(g, C.to); C.was = [g.x, g.z]; C.look = .8; }
    if (C.via && Math.hypot(g.x - C.via[0], g.z - C.via[1]) < 1) C.via = undefined;
    const way = C.via ?? C.to; g.ctl!.x = way[0]; g.ctl!.z = way[1]; g.ctl!.v = C.home ? 0 : (C.kind === 'boss' ? BOSS : FLEE) * clamp(d / 6, .55, 1); g.ctl!.open = C.home ? .5 + .5 * Math.sin(C.t * 4) : 1; if (C.home) g.ctl!.face = Math.atan2(p.x - g.x, p.z - g.z);
    if (d < 1.6 && Math.abs(p.y - g.y) < 1.8) this.caught();
  }
  private caught() {
    const C = this.chase!; this.chase = null; C.g.ctl = undefined; C.g.mood = 'home'; C.g.t = 0; if (C.crate) { G.scene.remove(C.crate); } G.s.waypoint = null;
    G.econ.money(C.loot, 'Took it back from a goose'); G.snd.roy('honk'); G.econ.xp(15 + (C.kind === 'boss' ? 60 : 0));
    if (this.debt > 0) G.s.stats.gchase = (G.s.stats.gchase ?? 0) + 1; if (C.g === this.don) this.park();
    G.ui.toast(C.kind === 'boss' ? `You got ${usd(C.loot)} back from The Goosefather. He respects you now. A little.` : `Got your ${usd(C.loot)} back. The goose pretends nothing happened.`, 'note'); this.next = this.debt > 0 ? 90 + Math.random() * 60 : 240 + Math.random() * 160; void G.game.save();
  }
  // ---------------- seagulls
  private swoop() {
    const p = G.player.p, loot = Math.min(Math.floor(G.s.money * GULL_SHARE), GULL_CAP); if (loot < 1) return; const perch = this.perch(); if (!perch) return;
    const f = new Flier('gull'), o = f.root; G.scene.add(o); const a = new THREE.Vector3(p.x - 30, p.y + 25, p.z - 10); o.position.copy(a);
    this.gull = { o, f, loot, a, b: new THREE.Vector3(p.x, p.y + 1.6, p.z), t: 0, st: 'dive', perch };
  }
  /** A roof or ledge 4 to 25 m up within 35 m: a ray straight down from the sky. */
  private perch() {
    const p = G.player.p; for (let k = 0; k < 40; k++) { const a = Math.random() * 6.28, r = 10 + Math.random() * 25, x = p.x + Math.sin(a) * r, z = p.z + Math.cos(a) * r, h = G.phys.castRay(new G.R.Ray({ x, y: p.y + 60, z }, { x: 0, y: -1, z: 0 }), 80, true, undefined, grp(CG.CHAR, CG.BUILD)); if (!h) continue; const y = p.y + 60 - h.timeOfImpact, up = y - G.world.T.at(x, z); if (up > 4 && up < 25) return new THREE.Vector3(x, y, z); }
    return null;
  }
  private fly(dt: number) {
    const U = this.gull!, o = U.o, p = G.player.p; U.t += dt; U.f.air = U.st === 'sit' ? 0 : 1; U.f.beat = U.st === 'dive' && U.t < 1.5 ? .15 : 1; U.f.update(dt); if (U.st === 'sit' && Math.random() < dt * .15) U.f.call();
    const go = (b: THREE.Vector3, sec: number) => { const k = Math.min(1, U.t / sec), e = k * k * (3 - 2 * k); o.position.lerpVectors(U.a, b, e); o.position.y += Math.sin(k * Math.PI) * 3; const dx = b.x - U.a.x, dz = b.z - U.a.z; o.rotation.y = Math.atan2(dx, dz); return k >= 1; };
    if (U.st === 'dive') { U.b.set(p.x, p.y + 1.6, p.z); if (go(U.b, 2.2)) { G.econ.money(-U.loot, 'Robbed by a seagull'); G.player.shake = .3; G.ui.toast(`A seagull took ${usd(U.loot)}! It's on a roof now. Climb up, or bribe it with food.`, 'warn'); U.st = 'away'; U.a.copy(o.position); U.t = 0; G.game.mark(U.perch.x, U.perch.z, 'Seagull'); } }
    else if (U.st === 'away') { if (go(U.perch, 3)) { U.st = 'sit'; U.t = 0; } }
    else if (U.st === 'sit') { o.rotation.y += damp(2, dt) * Math.sin(U.t * .7) * .3; if (o.position.distanceTo(p) < 2.4) this.back('You grabbed it. The gull drops your money and acts like it was a joke.'); }
    else if (U.st === 'eat') { if (go(U.b, 2)) { U.st = 'leave'; U.a.copy(o.position); U.b.set(o.position.x + 60, o.position.y + 40, o.position.z + 30); U.t = 0; this.back('The gull trades your money for the food. Fair, by gull standards.'); } }
    else if (U.st === 'leave') { if (go(U.b, 3)) { U.f.dispose(); this.gull = null; } }
  }
  private back(msg: string) { const U = this.gull!; if (!U.loot) return; G.econ.money(U.loot, 'Got it back from a seagull'); G.econ.xp(15); U.loot = 0; G.s.waypoint = null; G.ui.toast(msg, 'note'); this.next = 240 + Math.random() * 160; if (U.st === 'sit') { U.st = 'leave'; U.a.copy(U.o.position); U.b.set(U.o.position.x + 60, U.o.position.y + 40, U.o.position.z + 30); U.t = 0; } }
  prompts(L: Prompt[]) {
    const p = G.player.p, U = this.gull, bag = (G.s.bag ??= []) as string[];
    if (U?.st === 'sit' && U.o.position.distanceTo(p) < 45 && bag.includes('food')) L.push({ label: 'Throw your teriyaki to the seagull', go: () => { bag.splice(bag.indexOf('food'), 1); U.st = 'eat'; U.a.copy(U.o.position); U.b.set(p.x + Math.sin(G.player.cy + Math.PI) * 3, G.world.T.at(p.x, p.z) + .1, p.z + Math.cos(G.player.cy + Math.PI) * 3); U.t = 0; }, d: .5 });
    if (Math.hypot(p.x - DON.x, p.z - DON.z) < 3 && !(this.chase?.g === this.don)) L.push({ label: 'Talk to The Goosefather', go: () => void this.talk(), d: .2 });
  }
  private async talk() {
    const D = this.debt, N = 'The Goosefather', tag = 'Lends money. Nobody asked.';
    if (!G.s.stats.gmet) { G.s.stats.gmet = 1; G.s.stats.gdebt = 50; G.s.stats.gday = G.s.day; await G.ui.dialogue(['them|You walked on my lawn.', 'them|That’s a service. Lawn-walking. Fifty dollars.', '*|You did not agree to this.', 'them|Interest is twenty percent a day. My associates will remind you.'], N, undefined, tag); return; }
    if (D <= 0) { const k = await G.ui.dialogue(['them|We’re square. For now.'], N, ['Borrow $100 (20% a day)', 'Leave'], tag); if (k === 0) { G.s.stats.gdebt = 120; G.s.stats.gday = G.s.day; G.econ.money(100, 'Loan from The Goosefather'); await G.ui.dialogue(['them|One hundred. You owe one twenty. Starting yesterday.'], N, undefined, tag); } return; }
    const k = await G.ui.dialogue([`them|You owe me ${usd(D)}.`, G.s.money >= D ? 'them|I see the money. I can smell it.' : 'them|You don’t have it. I can tell. Your pockets are quiet.'], N, G.s.money >= D ? [`Pay ${usd(D)}`, 'Not today'] : ['Not today'], tag);
    if (k === 0 && G.s.money >= D && G.econ.spend(D, 'Paid The Goosefather')) { G.s.stats.gdebt = 0; G.econ.xp(80); await G.ui.dialogue(['them|Paid in full. My associates will stop… most of it.', '*|He honks once. It sounds like a receipt.'], N, undefined, tag); void G.game.save(); }
  }
}
