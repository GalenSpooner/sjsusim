/** Parts for the shop fronts of places with a job. Everything is built in the front's own space: x runs to the reader's right, y up from the door sill, z out over the pavement.
 * The glass shows a real room: the room is built once, photographed, and the glass then works out for every pixel which wall, floor or ceiling the eye would hit (interior mapping), so it has depth without a hole in the building. */
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { G } from '../../core/ctx';
import { DISP, V, bake, cyl, grp, mesh, mt, paint, print, sb, spin, tube, write } from '../shift/stage';

export interface Style { /** Side piers, the wall under the windows, frames, the board behind the sign and its edge. */ pier: THREE.Material; low: THREE.Material; trim: string; board: string; edge: string; /** Awning stripes. */ awn?: [string, string]; /** Lamps over the sign. */ lamps?: string }
export interface Front { g: THREE.Group; /** Moving or lit parts, kept out of the baked mesh. */ live: THREE.Group; W: number; /** Middle of the door. */ dx: number; /** The window opening. */ x0: number; x1: number; sill: number; /** Runs every frame while somebody is near. */ tick: ((t: number, dt: number, night: number) => void)[]; lit: { m: THREE.MeshStandardMaterial; d: number; n: number }[]; /** Things on the pavement that stop people: x, z, width, depth, height. */ solid: [number, number, number, number, number][]; glass?: { value: number } }
export const ROOM = { h: 2.9, d: 4.2 };
/** A material that glows, more at night. */
export function lamp(f: Front, c: string, d: number, n: number, o: THREE.MeshStandardMaterialParameters = {}) { const m = new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: d, roughness: .4, ...o }); f.lit.push({ m, d, n }); return m; }

/** Solid lettering: the outline stacked a few times in the side colour, with the face in front. */
export function letters(f: Front, s: string, w: number, h: number, face: string, side: string, o: { font?: string; glow?: [number, number]; deep?: number; px?: number } = {}) {
  const W = o.px ?? 1024, H = Math.round(W * h / w), cut = (c: string, grow: number) => paint(W, H, g => { let px = H * .82; g.font = `${o.font ?? '800'} ${px}px ${DISP}`; const k = Math.min(1, W * .95 / g.measureText(s).width); px *= k; g.font = `${o.font ?? '800'} ${px}px ${DISP}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; if (grow) { g.strokeStyle = c; g.lineWidth = grow * px; g.strokeText(s, W / 2, H * .54); } g.fillStyle = c; g.fillText(s, W / 2, H * .54); });
  const deep = o.deep ?? .07, back = new THREE.MeshStandardMaterial({ map: cut(side, .05), alphaTest: .5, roughness: .6 }), ft = cut(face, 0), front = lamp(f, '#ffffff', (o.glow ?? [.12, .9])[0], (o.glow ?? [.12, .9])[1], { map: ft, emissiveMap: ft, alphaTest: .5, color: '#ffffff' }), g = grp(), n = 6; for (let i = 0; i < n; i++) g.add(mesh(new THREE.PlaneGeometry(w, h), back, 0, 0, i / n * deep, false)); g.add(mesh(new THREE.PlaneGeometry(w, h), front, 0, 0, deep, false)); return g;
}
/** A glowing glass tube. */
export const neon = (f: Front, p: [number, number, number][], c: string, r = .018) => tube(p, r, lamp(f, c, .9, 3.2), 6);
export const word = (w: number, h: number, px: number, f: (g: CanvasRenderingContext2D, w: number, h: number) => void) => print(w, h, px, f, { transparent: true, depthWrite: false });

const FLAT = ([['matte', .78, 0], ['satin', .42, 0], ['metal', .32, .8]] as const).map(([n, roughness, metalness]) => [n, new THREE.MeshStandardMaterial({ vertexColors: true, roughness, metalness })] as const);
/** Joins a whole front into a few meshes: everything of one plain colour goes into three shared materials that take the colour from the corners, the rest is joined by material. */
export function pack(g: THREE.Object3D) {
  const o = bake(g), by = FLAT.map(() => [] as THREE.BufferGeometry[]); for (const q of [...o.children] as THREE.Mesh[]) { const m = q.material as THREE.MeshStandardMaterial; if (m.map || m.transparent || m.emissiveIntensity * (m.emissive.r + m.emissive.g + m.emissive.b) > 0 || m.side !== THREE.FrontSide) continue; const n = q.geometry.attributes.position.count, c = new Float32Array(n * 3); for (let i = 0; i < n; i++) m.color.toArray(c, i * 3); q.geometry.setAttribute('color', new THREE.BufferAttribute(c, 3)); by[m.metalness > .5 ? 2 : m.roughness < .6 ? 1 : 0].push(q.geometry); q.removeFromParent(); }
  by.forEach((l, i) => { if (l.length) { const q = mesh(mergeGeometries(l)!, FLAT[i][1]); o.add(q); } }); return o;
}
/** Unwraps a mesh straight on from each side, in metres, for materials with a repeating picture. */
export function lay(o: THREE.Mesh) { const M = (o.material as THREE.Material).userData.metres as number | undefined; if (!M) return o; const g = o.geometry, p = g.attributes.position, n = g.attributes.normal, uv = g.attributes.uv; for (let i = 0; i < p.count; i++) { const a = Math.abs(n.getX(i)), b = Math.abs(n.getY(i)), c = Math.abs(n.getZ(i)), x = p.getX(i) + o.position.x, y = p.getY(i) + o.position.y, z = p.getZ(i) + o.position.z; uv.setXY(i, (a > b && a > c ? z : x) / M, (b > a && b > c ? z : y) / M); } return o; }
/** Photographs a room through its open front. */
export function photo(w: number, fill: (g: THREE.Group) => void, look: { wall: THREE.Material; floor: THREE.Material; side?: THREE.Material; ceil?: string; warm?: string; power?: number }) {
  const { h, d } = ROOM, s = new THREE.Scene(), g = new THREE.Group(), plane = (a: number, b: number, m: THREE.Material, x: number, y: number, z: number, rx = 0, ry = 0) => { const q = mesh(new THREE.PlaneGeometry(a, b), m, 0, 0, 0, false); lay(q); q.position.set(x, y, z); q.rotation.set(rx, ry, 0); g.add(q); };
  plane(w, h, look.wall, 0, h / 2, -d); plane(d, h, look.side ?? look.wall, -w / 2, h / 2, -d / 2, 0, Math.PI / 2); plane(d, h, look.side ?? look.wall, w / 2, h / 2, -d / 2, 0, -Math.PI / 2); plane(w, d, look.floor, 0, 0, -d / 2, -Math.PI / 2); plane(w, d, mt(look.ceil ?? '#e9e4da', .9), 0, h, -d / 2, Math.PI / 2); fill(g); s.add(g);
  s.background = new THREE.Color('#15120f'); s.environment = G.scene.environment; s.environmentIntensity = .35; const c = look.warm ?? '#ffe3bd', k = look.power ?? 1; s.add(new THREE.HemisphereLight('#fff8ee', '#8d7a66', 1.1 * k)); for (const x of [-w / 4, w / 4]) { const l = new THREE.PointLight(c, 11 * k, 12, 1.7); l.position.set(x, h - .35, -d * .42); s.add(l); }
  const cam = new THREE.PerspectiveCamera(2 * Math.atan(h / 2 / d) * 180 / Math.PI, w / h, d * .97, d * 2.1), T = new THREE.WebGLRenderTarget(1024, Math.round(1024 * h / w), { type: THREE.HalfFloatType, samples: 4, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter }); T.texture.anisotropy = 8; cam.position.set(0, h / 2, d); cam.updateMatrixWorld();
  const r = G.r, old = r.getRenderTarget(), au = r.shadowMap.autoUpdate; r.shadowMap.autoUpdate = false; r.setRenderTarget(T); r.clear(); r.render(s, cam); r.setRenderTarget(old); r.shadowMap.autoUpdate = au; g.traverse(o => { const q = o as THREE.Mesh; if (q.isMesh && !q.userData.keep) q.geometry.dispose(); }); return T.texture;
}
/** Window glass over a photographed room. The geometry must be in the front's space. */
export function glazing(f: Front, geo: THREE.BufferGeometry, w: number, tex: THREE.Texture) {
  const m = new THREE.MeshStandardMaterial({ color: '#0b0e10', roughness: .07, metalness: 0 }), k = f.glass = { value: .8 };
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, { rMap: { value: tex }, rBox: { value: new V(w, ROOM.h, ROOM.d) }, rK: k });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 rP; varying vec3 rD;').replace('#include <begin_vertex>', '#include <begin_vertex>\nrP = position; rD = position - (inverse(modelMatrix) * vec4(cameraPosition, 1.)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 rP; varying vec3 rD; uniform sampler2D rMap; uniform vec3 rBox; uniform float rK;').replace('#include <emissivemap_fragment>', `
      vec3 d = normalize(rD); d += vec3(equal(d, vec3(0.))) * 1e-4; d.z = min(d.z, -1e-3); vec2 hs = rBox.xy * .5; vec3 p = vec3(rP.x, rP.y - hs.y, 0.);
      vec2 tw = (sign(d.xy) * hs - p.xy) / d.xy; float t = min(min(tw.x, tw.y), -rBox.z / d.z); vec3 q = p + d * max(t, 0.); vec2 uv = .5 + .5 * q.xy / hs * rBox.z / (rBox.z - q.z);
      totalEmissiveRadiance += texture2D(rMap, uv).rgb * rK;`);
  }; m.customProgramCacheKey = () => 'room-glass'; const o = mesh(geo, m, 0, 0, 0, false); o.receiveShadow = false; o.userData.solo = true; return o;
}

/** A striped awning with a scalloped edge on a metal frame. */
export function awning(f: Front, x: number, w: number, y: number, out: number, drop: number, c: [string, string]) {
  const n = Math.max(6, Math.round(w / .34)) | 1, a = mt(c[0], .85, 0, { side: THREE.DoubleSide }, 'awn'), b = mt(c[1], .85, 0, { side: THREE.DoubleSide }, 'awn'), sl = Math.hypot(out, drop), k = w / n;
  for (let i = 0; i < n; i++) { const m = i % 2 ? b : a, cx = x - w / 2 + (i + .5) * k, p = mesh(new THREE.PlaneGeometry(k, sl), m, cx, y - drop / 2, .3 + out / 2); p.rotation.x = -Math.atan2(out, drop); f.g.add(p); const sh = new THREE.Shape(); sh.moveTo(-k / 2, 0); sh.lineTo(-k / 2, -.13); sh.absarc(0, -.13, k / 2, Math.PI, 0, false); sh.lineTo(k / 2, 0); f.g.add(mesh(new THREE.ShapeGeometry(sh, 8), m, cx, y - drop, .3 + out)); }
  for (const s of [-1, 1]) { const t = new THREE.Shape(); t.moveTo(0, 0); t.lineTo(out, -drop); t.lineTo(out, -drop - .13); t.lineTo(0, -drop - .13); const q = mesh(new THREE.ShapeGeometry(t), a, x + s * w / 2, y, .3); q.rotation.y = -Math.PI / 2; f.g.add(q); } f.g.add(cyl(.016, .016, w, mt('#d8dade', .35, .8), x, y - drop, .3 + out).rotateZ(Math.PI / 2));
}
/** A box of plants: soil, leaves and flowers. */
export function planter(f: Front, x: number, z: number, w: number, m: THREE.Material, bloom: string, solid = true) {
  f.g.add(sb(w, .48, .4, m, x, .24, z, .03), sb(w - .08, .03, .32, mt('#33271d', 1), x, .475, z, .005)); let k = x * 7 + z; const r = () => (k = (k * 16807 + 11) % 2147, Math.abs(k) / 2147); const lg = new THREE.SphereGeometry(.5, 6, 4); lg.scale(1, .16, .42); const G1 = ['#4c7f35', '#679f42', '#3a6a2d'].map(c => mt(c, .85));
  for (let i = 0; i < w * 46; i++) { const a = r() * 6.28, e = .25 + r() * .9, l = mesh(lg, G1[i % 3], x + (r() - .5) * (w - .16), .5 + r() * .2, z + (r() - .5) * .26); l.scale.setScalar(.2 + r() * .14); l.rotation.set(0, a, e); f.g.add(l); } for (let i = 0; i < w * 11; i++) { const q = mesh(new THREE.IcosahedronGeometry(.035 + r() * .02, 1), mt(i % 4 ? bloom : '#fff2d0', .7), x + (r() - .5) * (w - .14), .68 + r() * .13, z + (r() - .5) * .3); f.g.add(q); } if (solid) f.solid.push([x, z, w, .4, .9]);
}
/** A folding chalk board on the pavement. */
export function aboard(f: Front, x: number, z: number, L: string[], frame = '#8a5a34') {
  const draw = (g: CanvasRenderingContext2D, w: number, h: number) => { g.fillStyle = '#26302d'; g.fillRect(0, 0, w, h); g.globalAlpha = .07; g.fillStyle = '#fff'; for (let i = 0; i < 30; i++) g.fillRect((i * 97) % w, (i * 61) % h, 120, 14); g.globalAlpha = 1; L.forEach((s, i) => write(g, s, w / 2, h * (i + .75) / (L.length + .5), i ? 46 : 66, i ? '#f2efe4' : '#ffd76a', 'center', w - 40, i ? 600 : 800)); };
  for (const s of [1, -1]) { const b = grp(sb(.66, 1.02, .035, mt(frame, .7), 0, .51, 0, .012)), p = print(.56, .86, 384, draw); p.position.set(0, .55, .02); b.add(p); if (s < 0) b.rotation.y = Math.PI; const o = grp(b); b.rotation.x = -.2; b.position.z = s * .21; f.g.add(o); o.position.set(x, 0, z); } f.solid.push([x, z, .66, .5, 1]);
}
export const front = (w: number, sill = .62): Front => ({ g: new THREE.Group(), live: new THREE.Group(), W: w - .24, dx: 0, x0: 0, x1: 0, sill, tick: [], lit: [], solid: [] });
/** The shell every front shares: piers, the wall under the windows, frames, the door, the board for the sign with a cornice, and lamps. D: which end the door is at, 1 right, -1 left. */
export function dress(f: Front, st: Style, D: number, lowest: number, tex: THREE.Texture) {
  const g = f.g, W = f.W, pw = .42, dw = 1.24, T = mt(st.trim, .42, .35), L = lowest - .25, bd = mt(st.board, .5), ed = mt(st.edge, .45), q = (x: number, y: number, z: number, w: number, h: number, d: number, m: THREE.Material, r = .012) => g.add(lay(sb(w, h, d, m, x, y, z, r)));
  f.dx = D * (W / 2 - pw - dw / 2); const in0 = -D * (W / 2 - pw), in1 = f.dx - D * (dw / 2 + .3); f.x0 = Math.min(in0, in1); f.x1 = Math.max(in0, in1); const wide = f.x1 - f.x0, mid = (f.x0 + f.x1) / 2, top = 2.72;
  for (const x of [-W / 2 + pw / 2, W / 2 - pw / 2, f.dx - D * (dw / 2 + .15)]) { const mid1 = Math.abs(x - f.dx) < 1 && Math.abs(x) < W / 2 - pw, a = mid1 ? .3 : pw, up = mid1 ? 2.76 : 3.9; q(x, (up + L) / 2, mid1 ? .21 : .24, a, up - L, mid1 ? .42 : .48, st.pier); q(x, .16, .27, a + .07, .32, .56, ed); q(x, 2.72, .27, a + .07, .12, .56, ed); }
  q(mid, (f.sill + L) / 2, .17, wide, f.sill - L, .34, st.low); q(mid, f.sill + .02, .25, wide, .07, .36, ed, .02); q(f.dx, L / 2 - .005, .46, dw, -L + .01, .92, mt('#a9a59b', .95)); q(f.dx, .008, .3, dw - .1, .03, .4, mt('#3b3d42', .5, .6));
  // frames
  const n = Math.max(2, Math.round(wide / 1.5)); for (let i = 0; i <= n; i++) q(f.x0 + wide * i / n, (f.sill + top) / 2, .2, i % n ? .055 : .08, top - f.sill, .13, T); q(mid, top, .2, wide, .09, .14, T); q(mid, 2.2, .2, wide, .045, .1, T); q(mid, f.sill + .07, .2, wide, .07, .13, T);
  for (const s of [-1, 1]) { q(f.dx + s * (dw / 2 - .03), 1.36, .22, .07, top, .16, T); q(f.dx + s * (dw / 2 - .13), 1.1, .23, .1, 2.14, .06, T); } q(f.dx, 2.2, .22, dw, .08, .16, T); q(f.dx, top, .22, dw, .09, .16, T); q(f.dx, 2.1, .23, dw - .2, .1, .06, T); q(f.dx, .17, .23, dw - .2, .28, .06, T); q(f.dx, .98, .25, dw - .2, .05, .05, T); const bar = cyl(.016, .016, .62, mt('#e3c173', .22, 1), f.dx - D * .4, 1.18, .315); g.add(bar); for (const y of [.92, 1.44]) g.add(cyl(.011, .011, .07, mt('#e3c173', .22, 1), f.dx - D * .4, y, .285).rotateX(Math.PI / 2));
  // glass in one piece: windows, the strip over them, the door and the light above it
  const rect = (a: number, b: number, c: number, d: number) => { const r = new THREE.PlaneGeometry(b - a, d - c); r.translate((a + b) / 2, (c + d) / 2, .17); return r; }; const geos = [rect(f.x0, f.x1, f.sill, top), rect(f.dx - dw / 2, f.dx + dw / 2, .1, top)]; f.live.add(glazing(f, mergeGeometries(geos)!, W, tex));
  // the board, its frame and a cornice
  q(0, 3.31, .235, W - .02, 1.1, .47, bd); for (const y of [2.8, 3.82]) q(0, y, .3, W + .06, .09, .52, ed, .03); q(0, 3.93, .32, W + .18, .12, .64, ed, .04); q(0, 4.02, .28, W + .1, .07, .52, ed, .02);
  if (st.lamps) { const c = mt(st.lamps, .4, .5), b = lamp(f, '#ffe2ac', .5, 3), k = Math.round(W / 2.2); for (let i = 0; i < k; i++) { const x = (i + .5) * W / k - W / 2; g.add(tube([[x, 3.98, .5], [x, 4.28, .62], [x, 4.3, .95], [x, 4.16, 1.05]], .017, c, 8)); const s = spin([[.02, .1], [.05, .09], [.16, 0], [.15, 0], [.045, .08]], c, 20, x, 4.06, 1.05); g.add(s); f.live.add(mesh(new THREE.SphereGeometry(.05, 10, 8), b, x, 4.06, 1.05, false)); } }
  if (st.awn) awning(f, mid, wide + .2, 2.78, 1.15, .5, st.awn);
  // the light that falls out of the windows after dark
  const wash = new THREE.MeshBasicMaterial({ color: '#ffcf8a', transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, map: paint(128, 64, (c, a, b) => { const r = c.createLinearGradient(0, 0, 0, b); r.addColorStop(0, '#fff'); r.addColorStop(1, '#000'); c.fillStyle = '#000'; c.fillRect(0, 0, a, b); c.filter = 'blur(6px)'; c.fillStyle = r; c.fillRect(10, 2, a - 20, b - 10); }) }), pool = mesh(new THREE.PlaneGeometry(W, 2.6).rotateX(-Math.PI / 2), wash, 0, .035, 1.8, false); pool.receiveShadow = false; pool.userData.solo = true; f.live.add(pool); f.tick.push((_, __, night) => { wash.opacity = night * .3; pool.visible = night > .02; });
}
