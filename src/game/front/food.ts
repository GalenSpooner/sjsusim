/** Fronts of the three places that sell food: Rick's Drive-Thru, Pagliacheese Pizza and Pagliacheese Orbital. */
import * as THREE from 'three';
import { food, steel } from '../shift/food';
import { rocket } from '../shift/space';
import { bake, ball, cyl, grp, mesh, mt, print, sb, spin, tube, write } from '../shift/stage';
import { aboard, lamp, letters, neon, planter, word } from './kit';
import { blade, bricks, bulbs, checks, counter, hang, post, rope, string, tiled, wallArt, type Design } from './parts';

const burger = () => food({ k: 'tray', s: 1, in: ['bun', 'patty', 'cheese', 'lettuce', 'tomato'] }), pie = (t = 'pepperoni') => food({ k: 'pizza', s: 1, in: ['sauce', 'mozzarella', t] }), box = () => food({ k: 'pizza', s: 1, in: [], box: true });
const at = (o: THREE.Object3D, x: number, y: number, z: number, ry = 0) => { o.position.set(x, y, z); o.rotation.y = ry; return o; };

export const ricks: Design = {
  staff: 'ricks', sill: .98, look: () => ({ wall: tiled('#f7f4ea', '#cfcabb', 8, 1.2, .35), floor: checks('#b8392a', '#f3ecdc') }),
  style: () => ({ pier: tiled('#fbf7ec', '#d5cfbf', 6, 0.9, .3), low: checks('#c8321f', '#fff6e4', 4), trim: '#b9c0c6', board: '#c8321f', edge: '#fff1d6', awn: ['#c8321f', '#fff6e4'], lamps: '#c8321f' }),
  room(g, w) {
    const s = steel(); for (let i = 0; i < 5; i++) g.add(sb(w / 5 - .04, .9, .75, s, (i - 2) * w / 5, .45, -3.75)); g.add(sb(3, .6, .8, s, .6, 2.45, -3.7, .04), sb(2.8, .08, .7, mt('#26292e', .4, .6), .6, .95, -3.7)); for (let i = 0; i < 6; i++) g.add(at(food({ k: 'patty', s: i % 2 }), -.3 + (i % 3) * .75, 1, -3.8 + Math.floor(i / 3) * .28));
    counter(g, 0, -1.5, w - 1.2, mt('#e7e2d6', .3), mt('#c8321f', .5)); for (let i = 0; i < 3; i++) g.add(at(burger(), -1.8 + i * 1.3, 1, -1.45)); g.add(sb(.42, .3, .34, mt('#33363c', .4), w / 4, 1.15, -1.5, .03)); for (const x of [-w / 3, 0, w / 3]) hang(g, x, -1.5, 2.05, '#c8321f');
    wallArt(g, -w / 4 - .4, 2.2, 2.6, .8, (c, a, b) => { c.fillStyle = '#231b18'; c.fillRect(0, 0, a, b); write(c, 'BURGER  $4', a / 2, b * .3, 46, '#ffd76a'); write(c, 'other burger  $4', a / 2, b * .68, 34, '#fff3dc', 'center', a, 600); }, .5);
  },
  make(f, mid, wide, D) {
    const H = f.sill, sauce = ['#c8321f', '#e8b62c', '#f5f0e4']; f.g.add(sb(wide + .1, .06, .62, steel(), mid, H + .05, .5), sb(.16, .12, .12, steel(), f.x0 + .9, H + .14, .55)); sauce.forEach((c, i) => f.g.add(cyl(.045, .045, .2, mt(c, .4), f.x0 + .4 + i * .13, H + .18, .55, 14), cyl(.008, .03, .07, mt(c, .4), f.x0 + .4 + i * .13, H + .31, .55, 10)));
    const a = letters(f, 'Rick’s', f.W * .36, .94, '#fff6e4', '#7d180c', { font: 'italic 800', deep: .12, glow: [.25, 1.3] }), b = letters(f, 'DRIVE-THRU', f.W * .46, .5, '#ffd25c', '#7d180c', { glow: [.25, 1.3] }), c = word(f.W * .46, .2, 900, (g, w, h) => write(g, 'YOU MAY ALSO JUST WALK. EST. LAST TUITION HIKE', w / 2, h / 2, h * .8, '#fff6e4', 'center', w - 10, 700)); a.position.set(-f.W * .27, 3.31, .48); b.position.set(f.W * .18, 3.42, .48); c.position.set(f.W * .18, 3.02, .475); f.g.add(a, b, c); bulbs(f, -f.W / 2 + .1, f.W / 2 - .1, 3.82, .58);
    const big = bake(grp(burger())); big.scale.setScalar(5.2); const turn = grp(big); turn.position.set(-f.W * .27, 4.3, .35); f.live.add(turn); f.g.add(cyl(.5, .6, .3, steel(), -f.W * .27, 4.17, .35, 28)); f.tick.push(t => { turn.rotation.y = t * .35; });
    const menu = print(1.5, .95, 768, (g, w, h) => { g.fillStyle = '#231b18'; g.fillRect(0, 0, w, h); write(g, 'EAT THIS', w / 2, h * .14, 74, '#ffd25c'); [['The Rick', '$4'], ['Dean’s List', '$5'], ['Garden Dawg', '$5'], ['No Cow', '$6'], ['Cow, on request', '$900']].forEach(([n, p], i) => { write(g, n, 46, h * (.34 + i * .135), 44, '#fff3dc', 'left', w * .7, 600); write(g, p, w - 46, h * (.34 + i * .135), 44, '#fff3dc', 'right', 200, 600); }); }); menu.position.set(mid, .48, .375); menu.scale.setScalar(.9); f.g.add(menu);
    const x0 = mid - D * .2, x1 = mid - D * 1.9; for (const x of [x0, x1]) { post(f.g, x, 1.75); f.solid.push([x, 1.75, .35, .35, 1]); } rope(f.g, x0, 1.75, x1, 1.75, '#c8321f'); aboard(f, f.dx - D * 1.15, 1.35, ['Cooks wanted', 'Bring friends', 'Bring pants', 'Press E']);
  },
};

export const pizza: Design = {
  staff: 'chef', look: () => ({ wall: bricks('#b96a4c', '#e2cdb0'), side: mt('#efe0c0', .8), floor: tiled('#b8653f', '#d8bd9a', 6, 1.8), warm: '#ffc98a' }),
  style: () => ({ pier: bricks('#a64f36', '#cfae92'), low: bricks('#a64f36', '#cfae92'), trim: '#20553a', board: '#1c4d34', edge: '#e6d3a8', awn: ['#1f7a45', '#fff6e4'], lamps: '#20553a' }),
  room(g, w) {
    const ov = new THREE.Shape(); ov.moveTo(-1.3, 0); ov.lineTo(1.3, 0); ov.lineTo(1.3, 1.5); ov.absarc(0, 1.5, 1.3, 0, Math.PI, false); const mo = new THREE.Path(); mo.moveTo(-.55, 1); mo.lineTo(.55, 1); mo.absarc(0, 1.05, .55, 0, Math.PI, false); ov.holes.push(mo); g.add(mesh(new THREE.ExtrudeGeometry(ov, { depth: .5, bevelEnabled: false }), mt('#9c4a30', .9), w * .12, 0, -4.1), mesh(new THREE.PlaneGeometry(1.2, .8), mt('#ff7a2a', 1, 0, { emissive: '#ff6a1e', emissiveIntensity: 2.4 }, 'oven'), w * .12, 1.35, -4.05)); for (let i = 0; i < 6; i++) g.add(mesh(new THREE.ConeGeometry(.08, .36, 8), mt('#ffd36a', 1, 0, { emissive: '#ffb03a', emissiveIntensity: 3 }, 'flame'), w * .12 - .4 + i * .16, 1.2, -3.95));
    counter(g, -.3, -1.7, w - 1.6, mt('#e9dfcb', .25), mt('#6d4327', .6)); for (let i = 0; i < 4; i++) g.add(at(pie(i % 2 ? 'pepperoni' : 'mushroom'), -w * .36 + i * .95, 1, -1.65)); for (let i = 0; i < 7; i++) g.add(at(box(), w * .33, .97 + i * .09, -1.7, i * .05)); for (const x of [-w / 3, 0, w / 3]) hang(g, x, -1.7, 1.95, '#1f7a45'); for (let i = 0; i < 5; i++) g.add(cyl(.1, .1, .22, mt(i % 2 ? '#b8321f' : '#1f7a45', .4), -w * .42 + i * .24, 2.02, -3.95)); g.add(sb(1.5, .05, .3, mt('#6d4327', .6), -w * .36, 1.88, -4));
  },
  make(f, mid, wide, D) {
    const a = letters(f, 'Pagliacheese', f.W * .62, .78, '#ffe3a1', '#0e2c1c', { font: 'italic 800', deep: .1, glow: [.25, 1.2] }), c = word(f.W * .5, .18, 900, (g, w, h) => write(g, 'PIZZA  ·  IT’S MOSTLY CHEESE  ·  SINCE THURSDAY', w / 2, h / 2, h * .85, '#fff3dc', 'center', w - 10, 700)); a.position.set(0, 3.4, .48); c.position.set(0, 2.95, .475); f.g.add(a, c); for (const s of [-1, 1]) { const q = grp(pie()); q.rotation.x = Math.PI / 2; q.position.set(s * f.W * .41, 3.36, .47); q.scale.setScalar(1.12); f.g.add(q); }
    // a slice as big as a door, dripping, on an arm over the pavement
    const sh = new THREE.Shape(); sh.moveTo(0, -.95); sh.lineTo(.62, .42); sh.quadraticCurveTo(0, .66, -.62, .42); sh.closePath(); const cs = new THREE.Shape(); cs.moveTo(0, -.8); cs.quadraticCurveTo(.1, -.95, .1, -1.12); cs.quadraticCurveTo(.16, -1.2, .2, -1.08); cs.quadraticCurveTo(.16, -.8, .3, -.42); cs.quadraticCurveTo(.36, -.7, .42, -.62); cs.quadraticCurveTo(.46, -.3, .57, .36); cs.quadraticCurveTo(0, .58, -.57, .36); cs.lineTo(-.3, -.3); cs.quadraticCurveTo(-.34, -.62, -.26, -.66); cs.quadraticCurveTo(-.18, -.6, -.2, -.4); cs.closePath();
    const sl = grp(), ex = (s: THREE.Shape, d: number, m: THREE.Material) => mesh(new THREE.ExtrudeGeometry(s, { depth: d, bevelSize: .02, bevelThickness: .02, bevelSegments: 2 }), m, 0, 0, -d / 2); sl.add(ex(sh, .12, mt('#d9a05a', .7)), ex(cs, .17, mt('#ffc94f', .35)), tube([[-.66, .44, 0], [-.33, .6, 0], [0, .65, 0], [.33, .6, 0], [.66, .44, 0]], .11, mt('#c9863c', .7), 12)); for (const z of [-1, 1]) for (const [x, y, r] of [[0, .1, .14], [-.28, .28, .12], [.28, .22, .13], [.02, -.42, .1]]) { const q = cyl(r, r, .03, mt('#b4301c', .45), x, y, z * .12, 20); q.rotation.x = Math.PI / 2; sl.add(q); } const so = bake(sl), o = grp(so, cyl(.008, .008, .3, mt('#22252a', .5), 0, .72, 0)); so.rotation.y = Math.PI / 2; blade(f, f.dx + D * .55, 4.35, o);
    string(f, f.x0, f.x1, 2.2, 1.42); planter(f, mid - D * .9, .78, 1.7, mt('#7a4a2c', .75), '#d8402c'); planter(f, mid + D * 1.2, .78, 1.1, mt('#7a4a2c', .75), '#f2c53d'); const px = D > 0 ? f.x0 + .5 : f.x1 - .5; for (let i = 0; i < 8; i++) f.g.add(at(box(), px, .02 + i * .09, .95, Math.sin(i * 3) * .08)); f.solid.push([px, .95, .85, .85, .8]);
    aboard(f, f.dx - D * 1.15, 1.35, ['Cooks wanted', 'You bake it,', 'you don’t eat it', 'Press E'], '#20553a'); void wide;
  },
};

export const orbital: Design = {
  staff: 'chef', look: () => ({ wall: mt('#d7dde3', .35, .4), side: mt('#bcc5ce', .35, .4), floor: checks('#2a2f3a', '#3a4150'), ceil: '#20242e', warm: '#bfe4ff' }),
  style: () => ({ pier: mt('#dfe5ea', .25, .85), low: mt('#c8321f', .35, .2), trim: '#aeb8c2', board: '#171a2c', edge: '#dfe5ea' }),
  room(g, w) {
    const lit = ['#ff5136', '#39d98a', '#ffc94f', '#58b7ff']; counter(g, 0, -3.2, w * .8, mt('#eef2f5', .3, .3), mt('#8f9aa6', .35, .6)); for (let i = 0; i < 18; i++) g.add(cyl(.03, .03, .03, mt(lit[i % 4], .3, 0, { emissive: lit[i % 4], emissiveIntensity: 1.6 }, 'btn'), -w * .34 + i * w * .04, 1.02, -3.05));
    wallArt(g, 0, 2.05, 3, 1.15, (c, a, b) => { c.fillStyle = '#05070f'; c.fillRect(0, 0, a, b); for (let i = 0; i < 120; i++) { c.fillStyle = i % 3 ? '#fff' : '#9fc3ff'; c.fillRect((i * 97.3) % a, (i * 57.7) % b, 2, 2); } const e = c.createRadialGradient(a * .68, b * .5, 4, a * .74, b * .56, 70); e.addColorStop(0, '#8fd0ff'); e.addColorStop(.6, '#2a6fd0'); e.addColorStop(1, '#0a1a40'); c.fillStyle = e; c.beginPath(); c.arc(a * .74, b * .56, 62, 0, 7); c.fill(); write(c, 'T-MINUS CHEESE', a * .3, b * .5, 34, '#ffd76a'); }, 1.1);
    for (let i = 0; i < 9; i++) g.add(at(box(), -w * .36 + (i % 3) * .02, i * .09, -1.8)); for (const x of [-w * .1, w * .25]) { const p = pie(); p.position.set(x, 1.7 + x * .1, -1.6); p.rotation.set(.9, 0, .3); g.add(p); }
  },
  make(f, mid, wide, D) {
    const a = letters(f, 'PAGLIACHEESE', f.W * .46, .36, '#ffd76a', '#5a2a08', { deep: .06, glow: [.5, 1.6] }), b = letters(f, 'ORBITAL', f.W * .5, .56, '#ffffff', '#c8321f', { font: 'italic 800', deep: .1, glow: [.5, 1.7] }), st = word(f.W - .2, 1, 900, (g, w, h) => { for (let i = 0; i < 90; i++) { g.fillStyle = i % 4 ? '#ffffff' : '#9fc3ff'; g.globalAlpha = .3 + (i * 7 % 10) / 14; const r = 1 + i % 3; g.fillRect((i * 131.7) % w, (i * 43.3) % h, r, r); } g.globalAlpha = 1; }); a.position.set(-f.W * .16, 3.62, .48); b.position.set(-f.W * .14, 3.18, .48); st.position.set(0, 3.31, .466); f.g.add(a, b, st);
    const cx = f.W * .34, pl = grp(bake(grp(pie()))); pl.children[0].rotation.x = Math.PI / 2; pl.scale.setScalar(1.05); pl.position.set(cx, 3.35, .5); f.live.add(pl, neon(f, Array.from({ length: 33 }, (_, i): [number, number, number] => { const q = i / 32 * Math.PI * 2; return [cx + Math.cos(q) * .95, 3.35 + Math.sin(q) * .24 + Math.cos(q) * .2, .58 + Math.sin(q) * .1]; }), '#58d7ff', .022)); f.tick.push(t => { pl.rotation.z = t * .3; });
    // the delivery rocket on its pad
    const rk = rocket(), rg = grp(rk), rx = f.W * .22; rk.rotation.x = Math.PI / 2; rk.scale.setScalar(1.75); rg.position.set(rx, 6.1, .25); f.live.add(rg); f.g.add(cyl(.75, .9, .18, mt('#8f9aa6', .35, .7), rx, 4.14, .28, 32)); for (let i = 0; i < 3; i++) { const q = i / 3 * 6.283 + .5; f.g.add(tube([[rx + Math.cos(q) * .7, 4.2, .28 + Math.sin(q) * .35], [rx + Math.cos(q) * .3, 4.75, .28 + Math.sin(q) * .2]], .04, steel())); }
    for (const x of [f.x0 + .02, f.x1 - .02]) f.live.add(neon(f, [[x, .7, .33], [x, 2.66, .33]], '#ff6a50')); const ph = lamp(f, '#7fd3ff', .5, 1.8); for (let i = 0; i < 4; i++) { const x = f.x0 + wide * (i + .5) / 4; f.g.add(mesh(new THREE.TorusGeometry(.2, .035, 10, 28), steel(), x, .3, .35)); f.live.add(mesh(new THREE.CircleGeometry(.18, 24), ph, x, .3, .345, false)); }
    // a pilot in a suit, holding the order
    const w1 = mt('#f4f6f8', .5), hm = grp(ball(.34, mt('#f4f6f8', .3), 0, 1.45, 0, 24), sb(.62, .7, .4, w1, 0, .85, 0, .12), sb(.2, .56, .24, w1, -.17, .28, 0, .07), sb(.2, .56, .24, w1, .17, .28, 0, .07), sb(.3, .16, .05, mt('#c8321f', .5), 0, .95, .21)), vz = ball(.28, mt('#1a2338', .05, .6), 0, 1.46, .12, 22); vz.scale.set(1, .8, .9); hm.add(vz); for (const s of [-1, 1]) { const q = sb(.17, .56, .2, w1, s * .42, .95, .1, .07); q.rotation.set(-.7, 0, s * .12); hm.add(q); } const bx = box(); bx.position.set(0, .92, .48); bx.scale.setScalar(.75); hm.add(bx); hm.position.set(mid - D * .9, 0, .95); f.g.add(hm, spin([[0, 0], [.5, 0], [.5, .03], [0, .03]], mt('#8f9aa6', .35, .7), 28, mid - D * .9, 0, .95)); f.solid.push([mid - D * .9, .95, .8, .8, 1.7]);
    aboard(f, f.dx - D * 1.15, 1.35, ['Pilots wanted', '30 light-minutes', 'or it’s free', 'Press E'], '#171a2c');
  },
};
