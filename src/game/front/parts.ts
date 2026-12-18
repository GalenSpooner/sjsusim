/** Materials and furniture shared by the shop front designs. */
import * as THREE from 'three';
import { steel, tile } from '../shift/food';
import { ball, cyl, mesh, mt, paint, sb, spin, tube } from '../shift/stage';
import { ROOM, lamp, type Front, type Style } from './kit';

export interface Walls { wall: THREE.Material; floor: THREE.Material; side?: THREE.Material; ceil?: string; warm?: string; power?: number }
export interface Design { style: () => Style; look: () => Walls; room: (g: THREE.Group, w: number) => void; /** What the person at work inside wears. */ staff: 'ricks' | 'chef' | 'plain'; /** Height of the window sill. */ sill?: number; /** Sign, landmark on the roof and everything on the pavement. mid, wide: middle and width of the windows. D: the door's end, 1 right, -1 left. */ make: (f: Front, mid: number, wide: number, D: number) => void | Promise<void> }

/** Materials with a repeating picture know how many metres it covers, and the fronts are unwrapped to match. */
const laid = (map: THREE.Texture, metres: number, roughness: number) => { map.wrapS = map.wrapT = THREE.RepeatWrapping; const m = new THREE.MeshStandardMaterial({ map, roughness }); m.userData.metres = metres; return m; };
export const tiled = (a: string, b: string, n: number, metres: number, rough = .5) => laid(tile(a, b, n), metres, rough);
export const checks = (a: string, b: string, n = 8) => laid(paint(512, 512, (g, w) => { const q = w / n; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { g.fillStyle = (x + y) % 2 ? a : b; g.fillRect(x * q, y * q, q, q); } }), n * .26, .5);
export const boards = (c: string, d: string, n = 10) => laid(paint(512, 512, (g, w) => { g.fillStyle = c; g.fillRect(0, 0, w, w); const q = w / n; for (let i = 0; i < n; i++) { g.fillStyle = d; g.globalAlpha = .12 + (i * 7 % 5) * .06; g.fillRect(i * q, 0, q, w); g.globalAlpha = .8; g.fillRect(i * q, 0, 2, w); g.globalAlpha = .25; for (let k = 0; k < 7; k++) g.fillRect(i * q + (k * 13 % q), (k * 97) % w, 1.5, 90); } g.globalAlpha = 1; }), 1.6, .6);
/** Bricks in running bond. */
export const bricks = (c: string, m: string) => laid(paint(512, 512, (g, w) => { g.fillStyle = m; g.fillRect(0, 0, w, w); const H = w / 12, L = w / 4; for (let y = 0; y < 12; y++) for (let x = -1; x < 5; x++) { g.fillStyle = c; g.globalAlpha = 1; g.fillRect(x * L + (y % 2) * L / 2 + 2, y * H + 2, L - 5, H - 5); g.globalAlpha = ((x * 31 + y * 17 + 62) % 7) * .035; g.fillStyle = (x + y) % 2 ? '#000' : '#fff'; g.fillRect(x * L + (y % 2) * L / 2 + 2, y * H + 2, L - 5, H - 5); } g.globalAlpha = 1; }), .96, .88);

export const counter = (g: THREE.Group, x: number, z: number, w: number, top: THREE.Material, body: THREE.Material, h = 1) => g.add(sb(w, h - .06, .62, body, x, (h - .06) / 2, z, .01), sb(w + .08, .06, .74, top, x, h - .03, z, .02));
export const hang = (g: THREE.Group, x: number, z: number, y: number, c: string) => g.add(cyl(.008, .008, ROOM.h - y, mt('#222', .6), x, (ROOM.h + y) / 2, z), spin([[.03, .16], [.06, .15], [.2, 0], [.19, 0], [.05, .13]], mt(c, .45), 24, x, y, z), ball(.06, mt('#fff3d8', .3, 0, { emissive: '#ffe1a6', emissiveIntensity: 3 }, 'bulb'), x, y + .02, z, 12));
export const wallArt = (g: THREE.Group, x: number, y: number, w: number, h: number, f: (c: CanvasRenderingContext2D, w: number, h: number) => void, glow = 0) => { const t = paint(512, Math.round(512 * h / w), f); g.add(mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: t, roughness: .6, ...(glow ? { emissive: '#ffffff', emissiveMap: t, emissiveIntensity: glow } : {}) }), x, y, -ROOM.d + .06), sb(w + .08, h + .08, .04, mt('#2a2320', .5), x, y, -ROOM.d + .03, .01)); };
export const post = (g: THREE.Group, x: number, z: number, m: THREE.Material = steel()) => g.add(cyl(.16, .18, .04, m, x, .02, z, 28), cyl(.026, .026, .92, m, x, .48, z, 16), ball(.05, m, x, .98, z, 16));
export const rope = (g: THREE.Group, x0: number, z0: number, x1: number, z1: number, c: string) => g.add(tube([[x0, .88, z0], [(x0 + x1) / 2, .62, (z0 + z1) / 2], [x1, .88, z1]], .025, mt(c, .85), 8));

/** A row of round bulbs that chase each other. */
export function bulbs(f: Front, x0: number, x1: number, y: number, z: number, gap = .3) { const n = Math.round((x1 - x0) / gap), G1 = new THREE.SphereGeometry(.035, 8, 6), L = [0, 1, 2].map(() => new THREE.MeshStandardMaterial({ color: '#ffe9bd', emissive: '#ffcf70', emissiveIntensity: 1 })); for (let i = 0; i <= n; i++) f.live.add(mesh(G1, L[i % 3], x0 + (x1 - x0) * i / n, y, z, false)); f.tick.push((t, _, n1) => L.forEach((m, i) => { m.emissiveIntensity = (Math.floor(t * 3) % 3 === i ? 1.6 : .35) * (1 + n1 * 1.6); })); }
/** A string of lights that sags between hooks. */
export function string(f: Front, x0: number, x1: number, y: number, z: number, sags = 3) { const m = lamp(f, '#ffe1a6', 1, 3.4), n = sags * 5, at = (k: number): [number, number, number] => [x0 + (x1 - x0) * k, y - Math.sin(k * Math.PI * sags) ** 2 * .14, z], G1 = new THREE.SphereGeometry(.035, 8, 6); f.g.add(tube(Array.from({ length: n + 1 }, (_, i) => at(i / n)), .006, mt('#1d1d1f', .7), 4)); for (let i = 0; i <= n; i++) { const p = at(i / n); f.live.add(mesh(G1, m, p[0], p[1] - .04, p[2], false)); } }
/** A sign on an arm, square to the wall, that moves a little in the wind. */
export function blade(f: Front, x: number, y: number, o: THREE.Object3D) { const m = mt('#22252a', .5, .5); f.g.add(sb(.07, .34, .05, m, x, y, .5, .01), tube([[x, y + .1, .5], [x, y + .12, 1.0], [x, y + .12, 1.55]], .022, m)); o.position.set(x, y - .62, 1.08); f.live.add(o); f.tick.push(t => { o.rotation.x = Math.sin(t * 1.3 + x) * .02; }); }
