/** Builds the two kitchens as open-topped rooms seen from above: Rick's walk-up burger stand and the back of house at Pagliacheese.
 * One tile of the plan in server/kitchen.js is one metre. Tile (c, r) covers x from c to c+1 and z from r to r+1. The street is past the first row. */
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { PLACES, tiles, width, type Place } from '../../../server/kitchen.js';
import { food, leaf, steel, tile } from '../shift/food';
import { bake, ball, cyl, grp, mesh, mt, paint, print, rnd, spin, write, type Stage } from '../shift/stage';

/** A box with one cut along each edge: seen from this far, that catches the light as well as a round one and has a fifth of the triangles. */
const rb = (w: number, hh: number, d: number, m: THREE.Material, x = 0, y = 0, z = 0, r = .03) => mesh(r < .015 ? new THREE.BoxGeometry(w, hh, d) : new RoundedBoxGeometry(w, hh, d, 1, Math.min(r, w / 2.01, hh / 2.01, d / 2.01)), m, x, y, z);
/** Height of the work surfaces. */
export const TOP = .92;
export interface Room { w: number; h: number; /** Glow on each grill and in each oven: 0 cold, 1 in use. */ heat(i: number, k: number): void; /** The bell in the window. */ bell: THREE.Object3D; /** What lights up under the tile a cook is looking at. */ mark: THREE.Mesh; tick(t: number): void }

const wood = () => mt('#b98350', .6), NAMES: Record<string, string> = { bun: 'Buns', patty: 'Patties', cheese: 'Cheese', lettuce: 'Lettuce', tomato: 'Tomatoes', onion: 'Onions', dough: 'Dough', sauce: 'Sauce', mozzarella: 'Mozzarella', pepperoni: 'Pepperoni', mushroom: 'Mushrooms' };

export function room(s: Stage, place: Place): Room {
  const T = tiles(place), w = width(place), H = PLACES[place].map.length, B = place === 'burger', R = new THREE.Group(), st = steel(), red = mt('#c8321f', .42), cream = mt('#fff3dc', .6), green = mt('#1f7a45', .5), accent = B ? red : green, win = T.slice(0, w).map((t, i) => t === 'P' ? i : -1).filter(i => i >= 0), wl = win[0], wr = win[win.length - 1] + 1, body = B ? mt('#aab0b6', .34, .75) : mt('#7a4a2c', .62), top = B ? mt('#d5dade', .46, .55, {}, 'top') : mt('#d9c3a0', .45);

  // floor: checks at Rick's, terracotta at Pagliacheese
  const ft = paint(1024, 1024, (g, W) => { const n = 8, q = W / n; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const a = (x + y) % 2, v = rnd(-5, 5); g.fillStyle = B ? a ? `hsl(8 48% ${45 + v}%)` : `hsl(40 45% ${88 + v * .4}%)` : `hsl(${18 + v * .5} ${46 + v}% ${a ? 50 + v * .6 : 46 + v * .6}%)`; g.fillRect(x * q, y * q, q, q); g.strokeStyle = B ? '#0002' : '#d8bd9a88'; g.lineWidth = 5; g.strokeRect(x * q, y * q, q, q); } for (let i = 0; i < 500; i++) { g.fillStyle = `rgba(40,25,15,${rnd(.01, .05)})`; g.beginPath(); g.arc(rnd(0, W), rnd(0, W), rnd(2, 22), 0, 7); g.fill(); } });
  ft.wrapS = ft.wrapT = THREE.RepeatWrapping; ft.repeat.set(w / 4, H / 4); const fl = s.add(mesh(new THREE.PlaneGeometry(w, H).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: ft, roughness: .5 }), w / 2, 0, H / 2)); fl.castShadow = false;

  // walls, cut away at shoulder height, with a capped edge so the cut reads as a cut
  const wm = new THREE.MeshStandardMaterial({ map: tile(B ? '#f7f4ea' : '#f3e2c0', B ? '#cfcabb' : '#d9c39a', 8), roughness: .45 }), cap = mt(B ? '#8d1f14' : '#155c33', .6), out = B ? new THREE.MeshStandardMaterial({ map: tile('#fff6e6', '#d9d2c0', 6), roughness: .5 }) : new THREE.MeshStandardMaterial({ map: tile('#a64f36', '#cfae92', 6), roughness: .85 }), HI = 1.85;
  const wall = (x0: number, x1: number, z0: number, z1: number, h: number) => { const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, dx = x1 - x0, dz = z1 - z0, long = Math.max(dx, dz), g = new THREE.BoxGeometry(dx, h, dz), uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * long / 1.6, uv.getY(i) * h / 1.6); R.add(mesh(g, z1 <= 0 ? wm : wm, cx, h / 2, cz), rb(dx + .06, .07, dz + .06, cap, cx, h + .035, cz, .02)); };
  wall(-.18, wl - .05, -.18, 0, HI); wall(wr + .05, w + .18, -.18, 0, HI); wall(wl - .05, wr + .05, -.18, 0, TOP - .06); wall(-.18, 0, 0, H, 1.35); wall(w, w + .18, 0, H, 1.35); R.add(rb(w + .36, .16, .14, cap, w / 2, .08, H + .07, .03));
  for (const x of [wl - .05, wr + .05]) R.add(rb(.12, HI + .55, .2, accent, x, (HI + .55) / 2, -.09, .03)); // posts of the serving window
  // an awning seen from behind and above, striped like the one out on the Ave
  for (let i = 0, n = 10; i < n; i++) { const q = rb((wr - wl + .5) / n, .035, .62, i % 2 ? cream : accent, wl - .25 + (i + .5) * (wr - wl + .5) / n, HI + .4, -.42, .01); q.rotation.x = -.42; R.add(q); }

  // counters and stations
  const glow: Record<number, THREE.MeshStandardMaterial> = {}, flames: THREE.Object3D[] = [], crate = (k: string, x: number, z: number, yaw: number) => {
    const g = grp(rb(.82, .3, .82, B ? mt('#d9dde0', .4, .5) : wood(), 0, .02, 0, .03), rb(.7, .02, .7, mt('#3b3029', .9), 0, .165, 0, .02)), raw = ['bun', 'cheese', 'pepperoni', 'sauce', 'mozzarella'].includes(k) ? 1 : 0, big = k === 'sauce' || k === 'mozzarella' || k === 'dough';
    if (k === 'cheese') for (let i = 0; i < 12; i++) { const q = food({ k, s: 1 }); q.scale.setScalar(1.15); q.position.set(rnd(-.03, .03), .17 + i * .016, rnd(-.03, .03)); q.rotation.y = rnd(-.12, .12); g.add(q); }
    else { const L: [number, number, number][] = big ? [[-.17, .17, -.16], [.18, .17, -.14], [0, .17, .18]] : [[-.2, .16, -.2], [.2, .16, -.2], [-.2, .16, .2], [.2, .16, .2], [0, .27, 0]]; for (const [x1, y1, z1] of L) { const q = food({ k, s: raw }); q.scale.setScalar(big ? .85 : .84); q.position.set(x1, y1, z1); q.rotation.y = rnd(0, 6); g.add(q); } }
    const tag = print(.62, .17, 256, (c, W, h) => { c.fillStyle = B ? '#c8321f' : '#1f7a45'; c.beginPath(); c.roundRect(0, 0, W, h, 16); c.fill(); write(c, NAMES[k], W / 2, h * .55, h * .68, '#fff', 'center', W - 22); }, { transparent: true }); tag.position.set(0, .03, .424); g.add(tag); g.position.set(x, TOP + .05, z); g.rotation.y = yaw; R.add(g);
  };
  T.forEach((t, i) => {
    if (t === '.') return; const c = i % w, r = Math.floor(i / w), x = c + .5, z = r + .5, yaw = r === 0 ? 0 : c === 0 ? Math.PI / 2 : c === w - 1 ? -Math.PI / 2 : 0, k = PLACES[place].crates[t]; // faces the room
    if (t === 'X') { const g = grp(rb(.72, .8, .72, mt('#3c5a47', .5), 0, .4, 0, .08), rb(.78, .12, .78, mt('#2d4636', .5), 0, .84, 0, .05), rb(.46, .02, .46, mt('#0c0f0d', .9), 0, .901, 0, .06)); const l = print(.4, .16, 256, (q, W, h) => { q.fillStyle = '#3c5a47'; q.fillRect(0, 0, W, h); write(q, 'OOPS', W / 2, h * .55, h * .8, '#e8f1ea'); }); l.position.set(0, .5, .365); g.add(l); g.position.set(x, 0, z); g.rotation.y = yaw; R.add(g); return; }
    if (t === 'O') {
      // deck oven in brick with an arched mouth
      const g = new THREE.Group(), sh = new THREE.Shape(); sh.moveTo(-.5, 0); sh.lineTo(.5, 0); sh.lineTo(.5, 1.62); sh.lineTo(-.5, 1.62); const m = new THREE.Path(); m.moveTo(-.4, .84); m.lineTo(.4, .84); m.lineTo(.4, 1.02); m.absarc(0, 1.02, .4, 0, Math.PI, false); sh.holes.push(m); g.add(mesh(new THREE.ExtrudeGeometry(sh, { depth: .12, bevelEnabled: false, curveSegments: 24 }), out, 0, 0, .36), rb(1, .84, .9, mt('#8f452f', .85), 0, .42, -.05, .01), rb(1, .2, .9, mt('#8f452f', .85), 0, 1.52, -.05, .01), rb(1.02, .07, 1.02, mt('#e4d2b2', .7), 0, 1.65, 0, .02), rb(.92, .05, .26, mt('#b9b2a6', .7), 0, .85, .52, .015)); for (const q of [-.47, .47]) g.add(rb(.06, .8, .86, mt('#8f452f', .85), q, 1.2, -.05, .01));
      for (let a = 0; a <= 8; a++) { const p = a / 8 * Math.PI, b = rb(.1, .13, .06, mt(a % 2 ? '#d8bb94' : '#c9a47a', .8), Math.cos(p) * .455, 1.02 + Math.sin(p) * .455, .49, .01); b.rotation.z = p + Math.PI / 2; g.add(b); } g.position.set(x, 0, z); R.add(g);
      const gm = glow[i] = new THREE.MeshStandardMaterial({ color: '#2a120b', emissive: '#ff6a1e', emissiveIntensity: .25, roughness: 1 }); s.add(mesh(new THREE.PlaneGeometry(.88, .7), gm, x, 1.18, z - .42, false)); for (let f = 0; f < 4; f++) flames.push(s.add(mesh(new THREE.ConeGeometry(.06, .24, 8, 2), new THREE.MeshBasicMaterial({ color: ['#ffd36a', '#ff9a2e', '#ff5a1c'][f % 3], transparent: true, opacity: .9 }), x - .28 + f * .19, 1.0, z - .34, false))); return;
    }
    const back = r === 0 || r === H - 1 || c === 0 || c === w - 1, g = grp(rb(1, TOP - .1, back ? .94 : .9, body, 0, (TOP - .1) / 2 + .02, 0, .012), rb(1.004, .08, 1.004, top, 0, TOP - .04, 0, .018)); g.position.set(x, 0, z); g.rotation.y = yaw; R.add(g);
    if (!B) g.add(rb(.84, .6, .02, mt('#8a5633', .6), 0, .44, .472, .02)); else g.add(rb(.8, .6, .012, mt('#c3c9ce', .3, .8), 0, .44, .472, .02), rb(.3, .025, .03, mt('#6d747b', .3, .9), 0, .68, .49, .01));
    if (k) crate(k, x, z, yaw);
    else if (t === 'B') R.add(rb(.74, .045, .56, wood(), x, TOP + .022, z, .03), rb(.06, .05, .2, mt('#2a2320', .6), x + .31, TOP + .05, z - .28, .015));
    else if (t === 'G') {
      R.add(rb(.94, .1, .9, mt('#2c2f34', .45, .7), x, TOP + .03, z, .02)); const gm = glow[i] = new THREE.MeshStandardMaterial({ color: '#17181b', emissive: '#ff4a12', emissiveIntensity: 0, roughness: .38, metalness: .55 }); s.add(mesh(new THREE.BoxGeometry(.82, .02, .74), gm, x, TOP + .085, z - .02)); for (let b = -3; b < 4; b++) R.add(rb(.02, .018, .72, mt('#3a3e45', .35, .8), x + b * .11, TOP + .1, z - .02, .004)); for (const q of [-.28, 0, .28]) { const n = cyl(.05, .05, .05, red, x + q, TOP - .16, z + .5, 16); n.rotation.x = Math.PI / 2; R.add(n); }
    } else if (t === 'P') R.add(rb(1, .03, .5, st, x, TOP + .012, z - .42, .01));
    else if (t === 'W') { if (B) for (let q = 0; q < 9; q++) { const o = food({ k: 'tray', s: 1, in: [] }); o.position.set(x + rnd(-.015, .015), TOP + q * .024, z + rnd(-.015, .015)); o.rotation.y = rnd(-.05, .05); R.add(o); } else for (let q = 0; q < 6; q++) { const o = food({ k: 'pizza', s: 1, in: [], box: true }); o.position.set(x + rnd(-.02, .02), TOP + q * .09, z + rnd(-.02, .02)); o.rotation.y = rnd(-.07, .07); R.add(o); } }
    else if (t === 'E') R.add(rb(.5, .02, .5, red, x, TOP + .012, z, .05), rb(.34, .5, .02, red, x, 1.48, .02, .02), rb(.06, .26, .01, cream, x, 1.48, .034, .005), rb(.26, .06, .01, cream, x, 1.48, .034, .005));
  });

  // the back wall: hood, shelf, utensils, menu
  const gs = T.slice(0, w).map((t, i) => t === 'G' || t === 'O' ? i : -1).filter(i => i >= 0), gx = (gs[0] + gs[gs.length - 1] + 1) / 2, gw = gs.length;
  if (B) { R.add(rb(gw + .1, .5, .05, mt('#c9ced3', .25, .9), gx, 1.35, .03, .01)); for (let i = 0; i < 6; i++) { const x = gx - 1.1 + i * .44; R.add(rb(.015, .34, .02, mt('#8f959b', .3, .9), x, 1.42, .09, .004), i % 2 ? rb(.11, .12, .012, mt('#8f959b', .3, .9), x, 1.2, .09, .004) : ball(.05, mt('#8f959b', .3, .9), x, 1.2, .09, 10)); } R.add(rb(2.5, .025, .03, mt('#6d747b', .3, .9), gx, 1.6, .08, .005)); }
  else { for (let i = 0; i < 3; i++) R.add(cyl(.12, .12, .22, mt(i % 2 ? '#b8321f' : '#1f7a45', .4), wr + .45 + i * .27, TOP + .12, .2), cyl(.122, .122, .1, cream, wr + .45 + i * .27, TOP + .12, .2)); for (const x of [gx - 1, gx, gx + 1]) R.add(cyl(.13, .15, .5, mt('#8a8f95', .4, .7), x, 1.9, .42)); }
  const menu = print(1.5, .62, 768, (g, W, h) => { g.fillStyle = '#231b18'; g.fillRect(0, 0, W, h); g.strokeStyle = B ? '#e8573f' : '#e8c27a'; g.lineWidth = 10; g.strokeRect(9, 9, W - 18, h - 18); write(g, B ? 'TODAY: BURGERS' : 'OGGI: PIZZA', W / 2, h * .26, 62, '#fff3dc'); write(g, B ? 'tomorrow: burgers' : 'domani: pizza', W / 2, h * .55, 44, '#ffd98a', 'center', W - 60, 600); write(g, B ? 'no substitutions, no exceptions, no eye contact' : 'pineapple available in other countries', W / 2, h * .8, 28, '#cdbfae', 'center', W - 50, 600); }); menu.scale.setScalar(.8); menu.position.set(B ? wr + .72 : 3.1, 1.46, .02); if (!B) R.add(menu);

  // outside: pavement, kerb and street, a bench, a bin and planters, so the window opens on a real place
  R.add(rb(w + 16, .1, 2.9, mt('#b5b1a7', .95), w / 2, -.06, -1.6, .01), rb(w + 16, .13, .18, mt('#d2cfc6', .9), w / 2, -.05, -3.1, .03), rb(w + 16, .1, 6, mt('#4a4c51', .97), w / 2, -.16, -6.1, .01), rb(w + 16, .1, H + 6, mt('#8f8c86', .97), w / 2, -.12, H / 2 + 2.8, .01)); for (let i = -4; i < w + 5; i += 1.5) R.add(rb(.02, .005, 2.8, mt('#99958b', .95), i, -.006, -1.6, .002)); for (let i = -4; i < w + 5; i += 2.4) R.add(rb(1.2, .005, .12, mt('#e7e2d2', .9), i, -.105, -5.6, .002));
  for (const x of [wl - 1.5, wr + 1.5]) { const g = grp(rb(1.2, .5, .42, mt(B ? '#8d8f92' : '#7a4a2c', .8), 0, .25, 0, .04)); for (let i = 0; i < 11; i++) { const q = leaf(rnd(.14, .24), 0, .03, 7, ['#4d8a3a', '#68a648', '#3c7431'][i % 3]); q.position.set(rnd(-.48, .48), rnd(.55, .78), rnd(-.12, .12)); q.rotation.set(rnd(-.7, .7), rnd(0, 6), rnd(-.7, .7)); g.add(q); if (i % 3 === 0) g.add(ball(.045, mt(B ? '#f0c33c' : '#e0567a', .6), q.position.x, q.position.y + .12, q.position.z + .08, 8)); } g.position.set(x, 0, -.6); R.add(g); }
  // tables under umbrellas on both sides, a bin, and lines of a small lot
  for (const [x, z, a] of [[-3.1, 1.6, .2], [w + 3.1, 2.4, -.25], [-3.6, 5.6, -.15], [w + 3.5, 6.2, .3]] as const) { const g = grp(cyl(.62, .62, .06, wood(), 0, .74, 0, 32), cyl(.05, .07, 2.3, mt('#e9e4d8', .5), 0, 1.15, 0, 12), cyl(.3, .34, .07, mt('#5b5f66', .7), 0, .04, 0)); for (let i = 0; i < 4; i++) { const b = i / 4 * 6.283 + .78; g.add(cyl(.2, .2, .06, accent, Math.cos(b) * 1.02, .46, Math.sin(b) * 1.02, 20), cyl(.03, .12, .44, mt('#5b5f66', .6, .4), Math.cos(b) * 1.02, .22, Math.sin(b) * 1.02, 10)); } for (let i = 0; i < 8; i++) { const q = mesh(new THREE.CylinderGeometry(.03, 1.35, .48, 3, 1, true, i / 8 * 6.2832, 6.2832 / 8), i % 2 ? cream : accent, 0, 2.2); (q.material as THREE.MeshStandardMaterial).side = THREE.DoubleSide; g.add(q); } g.position.set(x, 0, z); g.rotation.y = a; R.add(g); }
  for (const x of [-1.15, w + 1.15]) { const g = grp(cyl(.26, .23, .8, mt('#2d4636', .5), 0, .4), cyl(.28, .28, .06, mt('#1d2f24', .5), 0, .83), cyl(.13, .13, .01, mt('#0c0f0d', .9), 0, .862)); g.position.set(x, 0, -.5); R.add(g); }
  s.add(bake(R));

  const bell = s.add(grp(cyl(.1, .11, .02, mt('#2a2320', .5), 0, .01), spin([[.09, .02], [.085, .06], [.055, .09], [0, .1]], mt('#d8b04a', .25, .9), 24), cyl(.012, .012, .03, mt('#2a2320', .5), 0, .115)), wr - .16, TOP + .02, .18);
  const mark = s.add(mesh(new THREE.RingGeometry(.43, .5, 4, 1, Math.PI / 4).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#ffe07a', transparent: true, opacity: .95, depthTest: false, side: THREE.DoubleSide }), 0, TOP + .02, 0, false)); mark.renderOrder = 5; mark.scale.set(1.36, 1, 1.36); mark.visible = false;
  const lamp = s.add(new THREE.PointLight(B ? '#ffe2b8' : '#ffb066', B ? 5 : 14, 11, 1.2), B ? w / 2 : gx, 4.4, B ? 4.6 : 1.5); lamp.castShadow = false;
  return { w, h: H, bell, mark, heat(i, k) { const m = glow[i]; if (m) m.emissiveIntensity = B ? k * .55 : .35 + k * 1.1; }, tick(t) { flames.forEach((f, i) => { const k = Math.sin(t * (8 + i % 5) + i * 2) * .5 + .5; f.scale.set(.8 + k * .5, .7 + k * .8, .8 + k * .5); f.position.y = .96 + k * .05; }); if (!B) lamp.intensity = 13 + Math.sin(t * 17) * .8 + Math.sin(t * 29) * .6; } };
}
/** A knife for chopping and a jet for the extinguisher. */
export const knife = () => bake(grp(rb(.03, .07, .24, mt('#dfe4e8', .18, .95), 0, 0, .1, .008), rb(.035, .045, .13, mt('#2a2320', .6), 0, .012, -.09, .012)));
export const puffs = ['#ffffff', '#e8edf2', '#cfd6de'];
