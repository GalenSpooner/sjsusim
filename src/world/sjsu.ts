/** Hand-built San José State landmarks, placed and sized from the OSM footprints in public/data.
 * Each builder works in the building's own axes (local +x along its long side, local +z to its front) and the
 * returned Landmark carries world-space colliders for World to stream. Base heights come from terrain.at().
 * Source facts used: Tower Hall 1910 Spanish Revival (Sellon & Hemmings); King Library 2003, 8 floors, precast
 * concrete and glass, H-shaped plan angled 45 degrees, glass "light canyon" spine; Diaz Compean Student Union
 * 1969 cast-concrete Kump building with glass wings and a curved southwest front; Washington Square Hall 1933
 * brick; Event Center 1989 arena with a brick concourse and a metal dome; Boccardo Business Center and the
 * Business Tower, dark-glass 1990s classroom and office buildings.
 * Note: the streamed OSM boxes for these buildings should be skipped by World (ids listed in the report). */
import * as THREE from 'three';
import type { Terrain } from './types';
import { Kit, KM } from './kit';
import { Col } from './geo';
import type { Landmark } from './landmarks';

const D2R = Math.PI / 180;
const BLUE = '#0055A2', GOLD = '#E5A823', CREAM = '#efe3c7', GLASS = '#27343e';

/** One landmark under construction: the Kit in local axes, the collider set in world axes, and a group that carries them. */
interface Frame { name: string; x: number; z: number; gy: number; c: number; s: number; k: Kit; col: Col; g: THREE.Group }
function frame(name: string, x: number, z: number, T: Terrain, deg: number): Frame {
  const gy = T.at(x, z), rad = deg * D2R, c = Math.cos(rad), s = Math.sin(rad), g = new THREE.Group();
  g.name = name; g.position.set(x, gy, z); g.rotation.y = -rad;
  return { name, x, z, gy, c, s, k: new Kit(), col: new Col(), g };
}
/** Solid collision box given in the building's own axes, local to its center. */
function hit(f: Frame, lx: number, lz: number, y0: number, w: number, h: number, d: number) {
  f.col.box(f.x + lx * f.c - lz * f.s, f.gy + y0, f.z + lx * f.s + lz * f.c, w, h, d, f.c, f.s);
}
function done(f: Frame, r: number, far: number, extras: THREE.Object3D[] = []): Landmark {
  const mesh = new THREE.Mesh(f.k.geo(), KM); mesh.name = f.name + ' model'; mesh.castShadow = mesh.receiveShadow = true;
  f.g.add(mesh, ...extras);
  return { name: f.name, x: f.x, z: f.z, r, obj: f.g, col: f.col, far };
}

/** Hipped roof: eaves w x d at y = 0, ridge along x at height h. Non-indexed with normals for the Kit. */
function hipGeo(w: number, d: number, h: number): THREE.BufferGeometry {
  if (d > w) { const g = hipGeo(d, w, h); g.rotateY(Math.PI / 2); return g; }
  const hw = w / 2, hd = d / 2, rw = Math.max(0, w - d) / 2, p: number[] = [];
  const tri = (a: [number, number, number], b: [number, number, number], c: [number, number, number]) => p.push(...a, ...b, ...c);
  const A: [number, number, number] = [-hw, 0, hd], B: [number, number, number] = [hw, 0, hd], C: [number, number, number] = [-hw, 0, -hd], D: [number, number, number] = [hw, 0, -hd];
  const R1: [number, number, number] = [-rw, h, 0], R2: [number, number, number] = [rw, h, 0];
  tri(A, B, R2); tri(A, R2, R1); // front slope (+z)
  tri(D, C, R1); tri(D, R1, R2); // back slope (-z)
  tri(B, D, R2); tri(C, A, R1); // hip ends
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.computeVertexNormals(); return g;
}
/** Gable roof running along z, centered at o.p. */
function gable(k: Kit, w: number, h: number, len: number, o: { c: string; g?: number; p: [number, number, number] }) {
  k.ext([[-w / 2, 0], [w / 2, 0], [0, h]], len, { p: [o.p[0], o.p[1], o.p[2] - len / 2], c: o.c, g: o.g ?? .8 });
}
/** Window on a wall that faces +z or -z (out = 1 or -1). */
function winZ(k: Kit, x: number, y: number, z: number, w: number, h: number, out: 1 | -1, glass = GLASS, trim?: string) {
  if (trim) k.box(w + .5, h + .45, .18, { p: [x, y, z + out * .05], c: trim, g: .78 });
  k.box(w, h, .12, { p: [x, y, z + out * .13], c: glass, g: .14, m: .5, e: .07 });
}
/** Window on a wall that faces +x or -x. */
function winX(k: Kit, x: number, y: number, z: number, w: number, h: number, out: 1 | -1, glass = GLASS, trim?: string) {
  if (trim) k.box(.18, h + .45, w + .5, { p: [x + out * .05, y, z], c: trim, g: .78 });
  k.box(.12, h, w, { p: [x + out * .13, y, z], c: glass, g: .14, m: .5, e: .07 });
}

/** A readable canvas sign on an upright plane. Skipped where there is no DOM (tests). */
function signMesh(text: string, w: number, h: number, bg = BLUE, fg = '#ffffff'): THREE.Mesh | null {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas'); c.width = 1024; c.height = Math.max(64, Math.round(1024 * h / w)); const x = c.getContext('2d')!;
  x.fillStyle = bg; x.fillRect(0, 0, c.width, c.height); x.fillStyle = GOLD; const bar = Math.max(5, Math.round(c.height * .08)); x.fillRect(0, c.height - bar, c.width, bar);
  x.fillStyle = fg; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = `900 ${Math.round(c.height * .55)}px 'Bricolage Grotesque Variable',system-ui,sans-serif`; x.fillText(text, c.width / 2, c.height * .46, c.width * .93);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: t, roughness: .6, metalness: .05, emissive: '#ffffff', emissiveMap: t, emissiveIntensity: .28 }));
}
/** Clock face for the Tower Hall tower, readable from the lawn. */
let clockMat: THREE.MeshStandardMaterial | undefined;
function clockPlane(): THREE.Mesh {
  if (!clockMat) {
    if (typeof document === 'undefined') return new THREE.Mesh();
    const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d')!;
    x.fillStyle = '#f6edd4'; x.beginPath(); x.arc(128, 128, 122, 0, 7); x.fill(); x.strokeStyle = '#2a2522'; x.lineWidth = 10; x.stroke(); x.lineCap = 'round';
    for (let i = 0; i < 12; i++) { const a = i / 12 * 6.2832; x.lineWidth = i % 3 ? 6 : 13; x.beginPath(); x.moveTo(128 + Math.sin(a) * 92, 128 - Math.cos(a) * 92); x.lineTo(128 + Math.sin(a) * 112, 128 - Math.cos(a) * 112); x.stroke(); }
    const hand = (a: number, l: number, w: number) => { x.lineWidth = w; x.beginPath(); x.moveTo(128, 128); x.lineTo(128 + Math.sin(a) * l, 128 - Math.cos(a) * l); x.stroke(); }; hand(5.35, 56, 14); hand(.95, 88, 9);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
    clockMat = new THREE.MeshStandardMaterial({ map: t, emissive: '#ffe6ae', emissiveMap: t, emissiveIntensity: .55, transparent: true, alphaTest: .45, roughness: .55 });
  }
  const m = new THREE.Mesh(new THREE.PlaneGeometry(4.3, 4.3), clockMat); return m;
}

/** Extruded prism from a flat local polygon [x, z], from y = 0 to y = H. */
function prismGeo(pts: [number, number][], H: number): THREE.BufferGeometry {
  const s = new THREE.Shape(pts.map(([x, z]) => new THREE.Vector2(x, -z)));
  const g = new THREE.ExtrudeGeometry(s, { depth: H, bevelEnabled: false }); g.rotateX(-Math.PI / 2); return g;
}
/** Flat polygon cap in the local x-z plane at y = 0, optionally scaled about (cx, cz) for a roof inset. */
function flatGeo(pts: [number, number][], s = 1, cx = 0, cz = 0): THREE.BufferGeometry {
  const sh = new THREE.Shape(pts.map(([x, z]) => new THREE.Vector2(cx + (x - cx) * s, -(cz + (z - cz) * s))));
  const g = new THREE.ShapeGeometry(sh); g.rotateX(-Math.PI / 2); return g;
}
interface Edge { a: [number, number]; b: [number, number]; L: number; dx: number; dz: number; nx: number; nz: number; mx: number; mz: number }
/** Edges of a local polygon with unit tangent and outward normal (from the polygon winding). */
function edges(pts: [number, number][]): Edge[] {
  let A = 0; for (let i = 0; i < pts.length; i++) { const a = pts[i], b = pts[(i + 1) % pts.length]; A += a[0] * b[1] - b[0] * a[1]; }
  const sg = A < 0 ? -1 : 1;
  return pts.map((a, i) => {
    const b = pts[(i + 1) % pts.length], dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz) || 1;
    return { a, b, L, dx: dx / L, dz: dz / L, nx: sg * dz / L, nz: -sg * dx / L, mx: (a[0] + b[0]) / 2, mz: (a[1] + b[1]) / 2 };
  });
}
/** Panel along edge e from u0 to u1 (metres from a), at height y, offset out along the outward normal. */
function panel(k: Kit, e: Edge, u0: number, u1: number, y: number, h: number, t: number, out: number, c: string, o: { g?: number; m?: number; e?: number } = {}) {
  const lo = Math.min(u0, u1), hi = Math.max(u0, u1), um = (lo + hi) / 2, len = hi - lo;
  if (len <= 0.01) return;
  k.box(len, h, t, { p: [e.a[0] + e.dx * um + e.nx * out, y, e.a[1] + e.dz * um + e.nz * out], r: [0, Math.atan2(-e.dz, e.dx), 0], c, ...o });
}
/** Band around a set of edges. */
function bands(k: Kit, es: Edge[], y: number, h: number, t: number, out: number, c: string, o: { g?: number; m?: number; e?: number } = {}) { for (const e of es) panel(k, e, 0, e.L, y, h, t, out, c, o); }
/** Row of framed windows along an edge, between margin and L - margin. */
function winRow(k: Kit, e: Edge, y: number, w: number, h: number, gap: number, margin: number, glass: string, trim?: string) {
  const span = e.L - 2 * margin; if (span < w * 0.8) return;
  const n = Math.max(1, Math.floor((span + gap) / (w + gap))), step = n > 1 ? (span - w) / (n - 1) : 0;
  for (let i = 0; i < n; i++) {
    const u = margin + w / 2 + i * step;
    if (trim) panel(k, e, u - w / 2 - .26, u + w / 2 + .26, y, h + .46, .18, .05, trim, { g: .78 });
    panel(k, e, u - w / 2, u + w / 2, y, h, .12, .14, glass, { g: .14, m: .5, e: .07 });
  }
}
/** Glazed curtain strip with top/bottom rails and mullions. */
function curtain(k: Kit, e: Edge, u0: number, u1: number, y0: number, y1: number, glass: string, mull: string, step = 2.8, out = .06) {
  const lo = Math.min(u0, u1), hi = Math.max(u0, u1), ym = (y0 + y1) / 2, h = y1 - y0, len = hi - lo; if (len < .5 || h < .5) return;
  panel(k, e, lo, hi, ym, h, .18, out + .1, glass, { g: .12, m: .58, e: .07 });
  panel(k, e, lo, hi, y1 - .17, .34, .28, out + .16, mull, { g: .35, m: .6 });
  panel(k, e, lo, hi, y0 + .17, .34, .28, out + .16, mull, { g: .35, m: .6 });
  const n = Math.max(1, Math.round(len / step));
  for (let i = 0; i <= n; i++) { const u = lo + len * i / n; panel(k, e, u - .13, u + .13, ym, h + .08, .32, out + .18, mull, { g: .35, m: .6 }); }
}
/** Vertical piers at even spacing along an edge. */
function piers(k: Kit, e: Edge, step: number, w: number, y0: number, y1: number, t: number, out: number, c: string, end = true) {
  const n = Math.max(1, Math.round(e.L / step));
  for (let i = 0; i <= n; i++) { if (!end && (i === 0 || i === n)) continue; const u = e.L * i / n; panel(k, e, u - w / 2, u + w / 2, (y0 + y1) / 2, y1 - y0, t, out, c, { g: .8 }); }
}
/** World-space collision for a local polygon: walls on every edge plus a flat roof. */
function colPoly(f: Frame, pts: [number, number][], H: number) {
  const wp: number[] = [];
  for (let i = 0; i < pts.length; i++) {
    const [lx, lz] = pts[i], [mx, mz] = pts[(i + 1) % pts.length];
    const ax = f.x + lx * f.c - lz * f.s, az = f.z + lx * f.s + lz * f.c, bx = f.x + mx * f.c - mz * f.s, bz = f.z + mx * f.s + mz * f.c;
    f.col.wall(ax, az, bx, bz, f.gy, f.gy + H); wp.push(ax, az);
  }
  f.col.flat(wp, undefined, f.gy + H);
}
/** A canvas sign placed on an edge facing outward. */
function signOn(extras: THREE.Object3D[], e: Edge, u: number, y: number, out: number, text: string, w: number, h: number, bg = BLUE, fg = '#ffffff') {
  const m = signMesh(text, w, h, bg, fg); if (!m) return;
  m.position.set(e.a[0] + e.dx * u + e.nx * out, y, e.a[1] + e.dz * u + e.nz * out); m.rotation.y = Math.atan2(e.nx, e.nz); extras.push(m);
}

/** 1. Tower Hall: Spanish Revival body in warm stucco with red tile roofs, a front arcade, end pavilions and the square clock tower. */
function towerHall(T: Terrain): Landmark {
  const f = frame('SJSU Tower Hall', -297.77, 222.65, T, 149), k = f.k;
  const ST: string = '#c9a26b', ST2: string = '#bb935d', TRIM = CREAM, TILE = '#9c4b30', TILE2 = '#7d3a25', STONE = '#d3c2a0', BRONZE = '#b38a34';
  // plinth, steps and main block (three storeys, eaves at 14.3 m)
  k.box(46, 1.0, 38, { p: [0, .5, 0], c: STONE, g: .86 });
  k.box(13.5, .32, 1.3, { p: [0, .16, -19.9], c: STONE, g: .85 }); k.box(12.5, .6, 1.2, { p: [0, .3, -19.1], c: STONE, g: .85 });
  k.box(40, 13.3, 28, { p: [0, 7.65, 0], c: ST, g: .86 });
  k.box(40.7, .7, 28.7, { p: [0, 14.2, 0], c: TRIM, g: .8 });
  // end pavilions with tile gables
  for (const sx of [-1, 1]) {
    const px = sx * 16.5;
    k.box(11, 14.9, 35, { p: [px, 8.45, 0], c: ST2, g: .86 });
    k.box(11.8, .75, 35.8, { p: [px, 15.75, 0], c: TRIM, g: .8 });
    k.box(12.8, .3, 36.4, { p: [px, 16.1, 0], c: TILE2, g: .85 });
    gable(k, 12.4, 3.4, 36, { c: TILE, p: [px, 16.2, 0] });
    k.box(.4, .4, 34, { p: [px, 19.6, 0], c: TILE2, g: .85 });
    for (const oz of [-1, 1] as const) for (const yy of [4.7, 8.6, 12.2]) for (const lx of [-2.7, 2.7]) winZ(k, px + lx, yy, oz * 17.5, 1.5, yy > 11 ? 2.0 : 2.5, oz, GLASS, TRIM);
    for (let z = -12; z <= 12; z += 6) for (const yy of [4.7, 8.6, 12.2]) winX(k, px + sx * 5.5, yy, z, 1.5, yy > 11 ? 2.0 : 2.5, sx as 1 | -1, GLASS, TRIM);
  }
  // main block windows, front (-z, toward Tower Lawn) and back
  for (const oz of [-1, 1] as const) for (const yy of [4.4, 8.2, 11.6]) for (const lx of [-8.2, -4.1, 0, 4.1, 8.2]) winZ(k, lx, yy, oz * 14, 1.7, yy > 11 ? 2.0 : 2.5, oz, GLASS, TRIM);
  // front arcade: stone columns, entablature, tile pent roof, arched portal
  for (let x = -19; x <= 19.1; x += 4.75) {
    k.box(1.3, .35, 1.3, { p: [x, 1.17, -17.2], c: TRIM, g: .8 }); k.box(.9, 4.4, .9, { p: [x, 3.55, -17.2], c: ST, g: .84 }); k.box(1.2, .3, 1.2, { p: [x, 5.9, -17.2], c: TRIM, g: .8 });
  }
  k.box(40.6, .95, 3.2, { p: [0, 6.5, -16.1], c: ST2, g: .84 }); k.box(41, .28, 3.6, { p: [0, 7.1, -16.2], c: TRIM, g: .8 }); k.box(42, .34, 4.4, { p: [0, 7.4, -16.4], c: TILE, g: .84 });
  k.box(3.6, 4.4, .18, { p: [0, 3.2, -14.12], c: '#241d18', g: .5, m: .2 }); k.tor(1.8, .3, { p: [0, 5.4, -14.2], c: TRIM, g: .8 }, Math.PI);
  for (const sx of [-1, 1]) k.box(.9, 6.6, .55, { p: [sx * 2.55, 4.3, -14.2], c: TRIM, g: .82 });
  gable(k, 6.6, 1.5, 2.8, { c: TRIM, p: [0, 7.9, -14.4] });
  // roof
  k.add(hipGeo(41.4, 29.2, 4.4), { p: [0, 14.55, 0], c: TILE, g: .82 });
  k.box(12.4, .34, 12.4, { p: [0, 18.95, 0], c: TILE2, g: .85 });
  for (const lx of [-1.5, 7.5]) { // dormers on the front slope
    k.box(2.2, 2.2, 2.4, { p: [lx, 15.9, -9.2], c: ST, g: .84 }); gable(k, 2.7, 1.15, 2.9, { c: TILE, p: [lx, 17.0, -9.2] }); k.box(1.1, 1.2, .14, { p: [lx, 15.95, -10.46], c: GLASS, g: .15, m: .5 }); k.box(1.5, .2, .2, { p: [lx, 15.25, -10.46], c: TRIM, g: .8 });
  }
  for (const [lx, lz, h] of [[10.2, 5.6, 4.6], [-2.5, 6.2, 5.0]] as const) { k.box(1.5, h, 1.5, { p: [lx, 15.4 + h / 2, lz], c: ST2, g: .84 }); k.box(1.95, .38, 1.95, { p: [lx, 15.4 + h + .19, lz], c: TRIM, g: .8 }); }
  // the clock tower at its surveyed spot (world -289.4, 222)
  const tx = -7.05, tz = -1.1;
  k.box(12.4, 21.5, 12.4, { p: [tx, 10.75, tz], c: ST, g: .86 });
  k.box(12.9, .8, 12.9, { p: [tx, 14.6, tz], c: TRIM, g: .8 });
  k.box(12.9, .7, 12.9, { p: [tx, 21.35, tz], c: TRIM, g: .8 });
  k.box(10.8, 10.3, 10.8, { p: [tx, 26.4, tz], c: ST2, g: .86 }); // belfry and clock stage
  k.box(11.4, .5, 11.4, { p: [tx, 27.85, tz], c: TRIM, g: .8 });
  k.box(12.3, .8, 12.3, { p: [tx, 31.75, tz], c: TRIM, g: .8 });
  for (const s of [0, 1, 2, 3]) { // paired arched belfry openings on each face
    for (const u of [-1.2, 1.2]) {
      const ax = s === 0 ? [tx + u, tz + 5.46] : s === 1 ? [tx - u, tz - 5.46] : s === 2 ? [tx + 5.46, tz - u] : [tx - 5.46, tz + u];
      if (s < 2) { k.box(1.2, 3.1, .14, { p: [ax[0], 24.55, ax[1]], c: '#1d1a18', g: .5 }); k.cyl(.6, .6, .14, { p: [ax[0], 26.1, ax[1]], r: [Math.PI / 2, 0, 0], c: '#1d1a18', g: .5 }, 14); k.box(1.6, .22, .22, { p: [ax[0], 22.85, ax[1]], c: TRIM, g: .8 }); }
      else { k.box(.14, 3.1, 1.2, { p: [ax[0], 24.55, ax[1]], c: '#1d1a18', g: .5 }); k.cyl(.6, .6, .14, { p: [ax[0], 26.1, ax[1]], r: [0, 0, Math.PI / 2], c: '#1d1a18', g: .5 }, 14); k.box(.22, .22, 1.6, { p: [ax[0], 22.85, ax[1]], c: TRIM, g: .8 }); }
    }
  }
  // tile pyramid and bronze finial
  k.box(12.9, .34, 12.9, { p: [tx, 32.3, tz], c: TILE2, g: .85 });
  k.cyl(0, 8.95, 8.6, { p: [tx, 36.75, tz], r: [0, Math.PI / 4, 0], c: TILE, g: .82 }, 4);
  k.cyl(1.05, .7, .8, { p: [tx, 41.1, tz], c: STONE, g: .82 }, 12); k.cyl(.3, .2, 1.5, { p: [tx, 42.1, tz], c: BRONZE, g: .35, m: .5 }, 10); k.sph(.46, { p: [tx, 43.15, tz], c: BRONZE, g: .32, m: .55 }, 14);
  const extras: THREE.Object3D[] = [];
  for (const [px, pz, ry] of [[tx, tz + 5.5, 0], [tx, tz - 5.5, Math.PI], [tx + 5.5, tz, Math.PI / 2], [tx - 5.5, tz, -Math.PI / 2]] as const) { const m = clockPlane(); m.position.set(px, 29.55, pz); m.rotation.y = ry; extras.push(m); }
  hit(f, 0, 0, 0, 44.5, 15.8, 36); hit(f, tx, tz, 0, 12.5, 33, 12.5); hit(f, 0, -19.2, 0, 13.5, 1.2, 1.6); hit(f, 0, -16.4, 0, 41, 1.8, 4.2);
  return done(f, 45, 1600, extras);
}

/** 2. Dr. Martin Luther King Jr. Library: eight floors of precast concrete and glass in an H plan set diagonally, with a glass atrium spine. */
function mlkLibrary(T: Terrain): Landmark {
  const f = frame('SJSU MLK Library', -445.74, 195.64, T, 46), k = f.k;
  const CON = '#c9c1b0', CON2 = '#b4ab99', LIGHT = '#dad3c3', G1 = '#2f4452', G2 = '#3f586a', MULL = '#8d9398', ROOF = '#6e6b64', GREEN = '#7f8a6a', H = 31.9;
  const bar = (lz: number) => {
    k.box(108, H, 21.5, { p: [0, H / 2, lz], c: CON, g: .84 });
    // end cores in lighter precast
    for (const sx of [-1, 1]) k.box(7.5, H + .5, 22.6, { p: [sx * 50.2, (H + .5) / 2, lz], c: LIGHT, g: .82 });
    for (const oz of [-1, 1] as const) {
      const z = lz + oz * 10.75;
      for (let fl = 1; fl <= 7; fl++) k.box(92, fl === 7 ? 2.9 : 2.2, .16, { p: [0, fl * 3.8 + (fl === 7 ? .2 : 0), z + oz * .06], c: fl === 7 ? G2 : G1, g: .12, m: .58, e: fl % 2 ? .05 : .1 });
      // vertical precast fins
      for (let x = -42; x <= 42; x += 12) k.box(1.2, H + .3, .85, { p: [x, H / 2 + .1, z + oz * .28], c: LIGHT, g: .8 });
      k.box(94, .55, .7, { p: [0, 3.75, z + oz * .26], c: LIGHT, g: .8 }); k.box(94, .55, .7, { p: [0, 30.9, z + oz * .26], c: LIGHT, g: .8 });
    }
    // roof parapet, deck and a planted strip
    k.box(108.6, 1.0, 22.1, { p: [0, H + .5, lz], c: CON2, g: .85 });
    k.box(102, .12, 16, { p: [0, H + 1.05, lz], c: ROOF, g: .9 }); k.box(60, .14, 7, { p: [-14, H + 1.1, lz], c: GREEN, g: .95 });
  };
  bar(23.4); bar(-23.4);
  // centre spine with the glass light canyon and the two diagonal entrances
  k.box(30, H, 68.6, { p: [0, H / 2, 0], c: CON2, g: .84 });
  for (const oz of [-1, 1] as const) {
    const z = oz * 34.3;
    k.box(28, 5.2, .5, { p: [0, 2.6, z - oz * .2], c: LIGHT, g: .82 }); // entrance base
    k.box(12.5, 4.4, .2, { p: [0, 2.3, z + oz * .05], c: '#1e262c', g: .12, m: .5, e: .1 }); // glass doors
    for (const x of [-5.2, -2.6, 0, 2.6, 5.2]) k.box(.16, 4.4, .26, { p: [x, 2.3, z + oz * .08], c: MULL, g: .35, m: .7 });
    k.box(23, .5, 7.5, { p: [0, 6.2, z + oz * 3.4], c: LIGHT, g: .7 }); // cantilevered canopy
    k.box(23.2, .28, .34, { p: [0, 5.88, z + oz * 7.15], c: '#6f757a', g: .4, m: .5 });
    for (const x of [-9.5, 9.5]) k.box(.3, 5.95, .3, { p: [x, 2.97, z + oz * 6.2], c: MULL, g: .35, m: .65 });
    for (let fl = 1; fl <= 6; fl++) k.box(27, 2.3, .16, { p: [0, fl * 3.8 + 1.4, z + oz * .05], c: fl % 2 ? G2 : G1, g: .12, m: .58, e: .06 });
    for (const x of [-12, -8, -4, 4, 8, 12]) k.box(.5, 23, .42, { p: [x, 19.6, z + oz * .16], c: LIGHT, g: .8 });
  }
  // atrium: glass tower through the spine with a skylight cap
  k.box(17, 37, 24, { p: [0, 18.5, 0], c: '#496478', g: .1, m: .58, e: .12 });
  for (const x of [-8.5, -4.25, 0, 4.25, 8.5]) { k.box(.3, 37.4, .5, { p: [x, 18.7, 12.1], c: MULL, g: .32, m: .7 }); k.box(.3, 37.4, .5, { p: [x, 18.7, -12.1], c: MULL, g: .32, m: .7 }); }
  for (let y = 6; y <= 34; y += 5.6) k.box(17.4, .32, 24.4, { p: [0, y, 0], c: MULL, g: .32, m: .7 });
  k.box(18.5, .5, 25.5, { p: [0, 37.2, 0], c: LIGHT, g: .78 }); k.box(13, .5, 18, { p: [0, 37.6, 0], c: '#bcd3e0', g: .08, m: .3, e: .3 });
  // rooftop plant on the north wing
  k.box(14, 3.0, 12, { p: [22, H + 2.5, 23.4], c: CON2, g: .82 });
  hit(f, 0, 23.4, 0, 108, H + .9, 21.5); hit(f, 0, -23.4, 0, 108, H + .9, 21.5); hit(f, 0, 0, 0, 30.2, 37.5, 68.6);
  return done(f, 62, 1800);
}

/** 3. Diaz Compean Student Union: 1969 cast-concrete building whose true plan is a 203 m bent slab, with a recessed north court, an angled glazed south front and the main entrance on the west end toward Tower Lawn. */
function studentUnion(T: Terrain): Landmark {
  const f = frame('SJSU Student Union', -65.9, 83.13, T, 149), k = f.k;
  const CON = '#bdb6a7', CON2 = '#cfc9bc', LIGHT = '#e2dccd', G1 = '#2d4354', G2 = '#3d586c', MULL = '#737a81', ROOF = '#6f6c66', H = 15.2;
  const OUT: [number, number][] = [
    [-2, 20.8], [12.3, 21.3], [12.3, 30.9], [97.4, 32.3], [97.5, 5.4], [101.6, 5.5], [101.6, -9.1], [58.1, -11.1],
    [15.9, -20.9], [15.3, -18.8], [-1.8, -19.7], [-1.8, -28.6], [-5.3, -28.6], [-6.7, -33.5], [-9.6, -34.1],
    [-64.1, -33.7], [-64.1, -30.2], [-65.8, -30.1], [-65.8, -28.6], [-67.7, -28.6], [-67.7, -33.2], [-99.2, -33.3],
    [-99.2, -28.5], [-97.6, -28.6], [-97.7, -21], [-95.3, -21], [-95.4, -19.5], [-101.5, -19.4], [-101.6, -13.8],
    [-72.2, -5.9], [-69.3, -6.4], [-69.5, 29], [-66, 29], [-66, 30.4], [-64.7, 30.4], [-64.7, 33.9], [-7.1, 34.2],
    [-7.1, 30.7], [-5.6, 30.6], [-5.5, 29.2], [-2, 29.2],
  ];
  const E = edges(OUT);
  k.add(prismGeo(OUT, H), { c: CON, g: .85 });
  k.add(flatGeo(OUT, .992, -0.7, 2), { p: [0, H + .04, 0], c: ROOF, g: .92 });
  const facade = [2, 3, 4, 5, 6, 7, 9, 10, 12, 13, 14, 20, 21, 23, 27, 28, 30, 35].map(i => E[i]);
  // parapet and floor belts
  bands(k, E, H + .25, .55, .32, .06, CON2, { g: .82 });
  for (const y of [3.8, 7.6, 11.4]) bands(k, facade, y, .42, .24, .06, CON2, { g: .82 });
  // window ribbons broken by concrete piers (floors at 3.8 m)
  const ribbon = (i: number, y: number, h: number, glass: string, step = 8.5) => {
    const e = E[i]; if (e.L < 6) return; const n = Math.max(1, Math.round(e.L / step));
    for (let j = 0; j < n; j++) { const lo = j * e.L / n + 1.15, hi = (j + 1) * e.L / n - 1.15; curtain(k, e, lo, hi, y - h / 2, y + h / 2, glass, MULL, 2.6); }
  };
  for (const [i, glass] of [[2, G1], [35, G2], [30, G2], [14, G1], [20, G2]] as const) for (const y of [5.7, 9.5]) ribbon(i, y, 2.15, glass, i === 35 ? 7.2 : 8.6);
  ribbon(2, 13.15, 1.65, G2, 8.6); ribbon(35, 13.15, 1.65, G1, 7.2); ribbon(30, 13.15, 1.65, G1, 8.8);
  // ground-floor glazing on the south front, the diagonal NW wall and the step walls
  ribbon(6, 2.1, 2.9, G1, 7.4); ribbon(7, 2.1, 2.9, G2, 7.3); ribbon(14, 2.1, 2.7, G2, 9.0); ribbon(20, 2.1, 2.7, G1, 7.8);
  ribbon(28, 5.75, 2.0, G2, 7.6); ribbon(28, 9.55, 2.1, G1, 7.6); ribbon(28, 2.1, 2.8, G1, 7.6);
  ribbon(10, 5.75, 2.0, G1, 8.9); ribbon(10, 9.55, 2.0, G2, 8.9); ribbon(10, 2.1, 2.9, G2, 8.9);
  ribbon(9, 5.75, 2.0, G2, 8.5); ribbon(9, 9.55, 2.0, G1, 8.5); ribbon(9, 2.1, 2.9, G1, 8.5);
  // continuous upper glazing on the angled south front (east half)
  for (const i of [6, 7]) for (const y of [5.7, 9.5]) curtain(k, E[i], .9, E[i].L - .9, y - 1.1, y + 1.1, i === 6 ? G2 : G1, MULL, 2.7);
  // concrete piers on the main facades
  for (const [i, step] of [[2, 8.6], [35, 7.2], [14, 9.0], [20, 7.8], [6, 7.4], [7, 7.3], [28, 7.6], [9, 8.5], [10, 8.9], [30, 8.8]] as const) piers(k, E[i], step, 1.25, 0, H + .4, .55, .12, CON2);
  for (const i of [21, 23, 27]) piers(k, E[i], 4.2, 1.2, 0, H + .4, .5, .12, CON2);
  // main entrance on the +x end bay (toward Tower Lawn): full-height glazing, canopy with blue fascia and sign
  const e5 = E[5];
  curtain(k, e5, .5, e5.L - .5, .45, 5.7, G1, MULL, 2.2);
  winRow(k, e5, 8.7, 2.3, 2.0, .85, 1.3, G2, CON2); winRow(k, e5, 12.25, 2.3, 1.55, .85, 1.3, G1, CON2);
  for (const u of [0.7, e5.L - 0.7]) panel(k, e5, u - .72, u + .72, H / 2, H + .3, .7, .22, LIGHT, { g: .8 });
  k.box(8.2, .5, 19, { p: [105.4, 5.95, -1.8], c: LIGHT, g: .6, m: .15 });
  k.box(.42, 1.85, 19.1, { p: [109.35, 6.2, -1.8], c: BLUE, g: .55 });
  k.box(.48, .16, 19.1, { p: [109.36, 5.28, -1.8], c: GOLD, g: .4, m: .3 });
  for (const z of [-10.1, -1.8, 6.5]) k.box(.42, 5.7, .42, { p: [108.6, 2.85, z], c: '#63696f', g: .4, m: .55 });
  const extras: THREE.Object3D[] = [];
  const sg = signMesh('DIAZ COMPEAN STUDENT UNION', 16.8, 1.25); if (sg) { sg.position.set(109.6, 6.22, -1.8); sg.rotation.y = Math.PI / 2; extras.push(sg); }
  // roof: skylit atrium over the centre and plant rooms
  k.box(30, 3.4, 15, { p: [-12, H + 1.7, 4], c: '#496478', g: .1, m: .58, e: .12 });
  for (const x of [-26.8, -21.3, -15.8, -10.3, -4.8, 2.7]) k.box(.32, 3.5, 15.4, { p: [x, H + 1.75, 4], c: MULL, g: .32, m: .7 });
  for (const z of [-3.3, 4, 11.3]) k.box(30.4, .32, .36, { p: [-12, H + 1.75, z], c: MULL, g: .32, m: .7 });
  k.box(31.5, .45, 16.4, { p: [-12, H + 3.6, 4], c: LIGHT, g: .75 }); k.box(27, .35, 12, { p: [-12, H + 3.95, 4], c: '#cfe2ec', g: .08, m: .25, e: .35 });
  k.box(10, 2.6, 8, { p: [-84, H + 1.3, -22], c: '#8c8578', g: .8 }); k.box(8, 2.2, 7, { p: [-38, H + 1.1, 12], c: '#8c8578', g: .8 }); k.box(6, 1.9, 6, { p: [70, H + .95, 20], c: '#9a9386', g: .8 });
  colPoly(f, OUT, H);
  hit(f, 105.4, -1.8, 5.6, 8.2, 1.7, 19.1);
  for (const z of [-10.1, -1.8, 6.5]) hit(f, 108.6, z, 0, .5, 5.7, .5);
  hit(f, -12, 4, H, 30, 4.0, 15);
  return done(f, 118, 2000, extras);
}

/** 4. Washington Square Hall: 1933 brick teaching building on its true L-shaped plan, with stone base, cream cornice, tall windows, corner piers and a stone entry portico on the front bay. */
function washingtonSquare(T: Terrain): Landmark {
  const f = frame('SJSU Washington Square Hall', -369.5, 322.51, T, 150), k = f.k;
  const BRICK = '#a35a41', BRICK2 = '#8f4b36', STONE = '#d9cbb0', STONE2 = '#c7b797', TRIM = '#e7dcc2', ROOF = '#6a6058', GLASS = '#28343d', H = 13.5;
  const OUT: [number, number][] = [[10.8, -1.5], [-34, -1.3], [-34.1, -24.4], [-10.8, -24.6], [-10.8, -29.8], [5.3, -29.8], [5.3, -24.9], [33.7, -25.2], [34.1, 18.9], [25, 19], [25.1, 29.8], [11.1, 29.8]];
  const E = edges(OUT);
  k.add(prismGeo(OUT, H), { c: BRICK, g: .86 });
  k.add(flatGeo(OUT, .985, 0, -4), { p: [0, H + .04, 0], c: ROOF, g: .92 });
  // stone base, cornice and parapet
  bands(k, E, .8, 1.6, .36, .12, STONE2, { g: .86 });
  bands(k, E, 12.95, .85, .46, .18, TRIM, { g: .8 });
  bands(k, E, H + .45, .85, .3, .06, BRICK2, { g: .86 });
  // tall windows on three storeys
  for (const [yy, hh] of [[3.25, 2.35], [7.05, 2.35], [10.4, 1.8]] as const) for (const [i, w, gap, mg] of [[0, 1.6, 2.35, 1.8], [1, 1.6, 2.6, 2.2], [2, 1.6, 2.25, 1.7], [3, 1.25, 1.1, 1.2], [4, 1.5, 2.1, 1.6], [5, 1.25, 1.1, 1.2], [6, 1.6, 2.2, 1.6], [7, 1.6, 2.5, 2.0], [8, 1.5, 1.8, 1.2], [9, 1.5, 1.7, 1.2], [10, 1.5, 2.0, 1.5], [11, 1.6, 2.7, 1.9]] as const) winRow(k, E[i], yy, w, hh, gap, mg, GLASS, TRIM);
  // stone corner piers
  for (const [x, z] of [[10.8, -1.5], [-34, -1.3], [-34.1, -24.4], [-10.8, -29.8], [5.3, -29.8], [33.7, -25.2], [34.1, 18.9], [25.1, 29.8], [11.1, 29.8]] as const) k.box(1.15, 12.4, 1.15, { p: [x, 6.2, z], c: STONE, g: .85 });
  // stone entry portico on the front (-z) of the front bay
  const px = -2.75;
  k.box(12.6, .55, 4.2, { p: [px, .28, -31.7], c: STONE2, g: .86 });
  k.box(9.6, .3, 1.8, { p: [px, .15, -34.6], c: STONE, g: .86 }); k.box(9.0, .3, 1.6, { p: [px, .45, -33.8], c: STONE, g: .86 });
  for (const x of [px - 5.15, px - 1.75, px + 1.75, px + 5.15]) {
    k.box(.96, .5, .96, { p: [x, .75, -32.6], c: STONE, g: .84 }); k.box(.64, 5.4, .64, { p: [x, 3.7, -32.6], c: STONE2, g: .84 }); k.box(.92, .36, .92, { p: [x, 6.58, -32.6], c: TRIM, g: .8 });
  }
  k.box(12.6, 1.05, 3.9, { p: [px, 7.28, -31.5], c: STONE, g: .82 });
  k.box(13.3, .38, 4.3, { p: [px, 7.98, -31.5], c: TRIM, g: .8 });
  gable(k, 13.0, 2.15, 2.2, { c: STONE, p: [px, 8.15, -31.3] });
  k.box(3.6, 4.7, .25, { p: [px, 2.85, -29.86], c: '#231d19', g: .45, m: .2 });
  k.tor(1.8, .3, { p: [px, 5.2, -30.02], c: TRIM, g: .8 }, Math.PI);
  for (const sx of [-1, 1]) k.box(.5, 4.9, .5, { p: [px + sx * 2.15, 2.95, -30.05], c: STONE, g: .82 });
  // roof plant
  k.box(8, 2.5, 6, { p: [-15, H + 1.3, -12], c: '#8d857a', g: .8 }); k.box(5.5, 1.9, 4.5, { p: [18.5, H + 1.0, 8], c: '#8d857a', g: .8 }); k.box(5, 1.6, 4, { p: [18, H + .85, 24.5], c: '#8d857a', g: .8 });
  colPoly(f, OUT, H);
  hit(f, px, -32.2, 0, 12.8, 8.2, 3.9);
  hit(f, px, -34.3, 0, 9.8, .7, 2.4);
  return done(f, 46, 1500);
}

/** 5. Event Center: brick and concrete arena concourse with a shallow metal dome, lower brick wings, glazed entry and marquee. */
function eventCenter(T: Terrain): Landmark {
  const f = frame('SJSU Event Center', -14.25, 225.46, T, 149), k = f.k;
  const BRICK = '#9c5a3f', CONC = '#c7bfb0', CONC2 = '#b5ad9d', METAL = '#9aa1a8', G1 = '#2c3f4c', G2 = '#3e5668', BLUE = '#0055A2', GOLD = '#E5A823', MULL = '#7c8389';
  const round = (r: number, y: number, h: number, c: string, g: number, m = 0) => { for (const sx of [-1, 1]) k.cyl(r, r, h, { p: [sx * 17, y, 0], c, g, m }, 30); k.box(34, h, r * 2, { p: [0, y, 0], c, g, m }); };
  // brick base of the arena bowl
  round(27, 2.4, 4.8, BRICK, .86);
  for (const sx of [-1, 1]) { k.box(16, 4.8, .3, { p: [sx * 17, 2.4, 27.08], c: G1, g: .13, m: .55, e: .07 }); for (let u = -6; u <= 6; u += 3) k.box(.22, 4.6, .34, { p: [sx * 17 + u, 2.4, 27.14], c: MULL, g: .35, m: .65 }); }
  k.box(12, 3.6, .3, { p: [0, 1.9, 27.1], c: '#1d2429', g: .12, m: .5 });
  // concrete concourse and upper bowl
  round(27.4, 6.1, 2.6, CONC, .84); k.box(35, 2.6, 55.4, { p: [0, 6.1, 0], c: CONC, g: .84 });
  round(26.2, 11.6, 8.4, CONC2, .84); k.box(33, 8.4, 53, { p: [0, 11.6, 0], c: CONC2, g: .84 });
  for (const sx of [-1, 1]) for (const a of [-.7, -.35, 0, .35, .7]) { const x = sx * 17 + Math.sin(a) * 26.4, z = Math.cos(a) * 26.4; k.box(.7, 8.2, .5, { p: [x, 11.6, z], r: [0, a, 0], c: CONC, g: .84 }); }
  // ring beam and shallow metal dome
  round(26.8, 16.1, .9, '#828990', .5, .45);
  k.add(new THREE.SphereGeometry(1, 32, 14, 0, Math.PI * 2, 0, Math.PI / 2), { p: [0, 16.5, 0], s: [45, 13.5, 29.5], c: METAL, g: .42, m: .45 });
  for (const a of [-1.05, -.7, -.35, 0, .35, .7, 1.05]) { // standing-seam ribs over the dome, front and back
    for (const sz of [-1, 1]) { const seg = 6; for (let i = 0; i < seg; i++) { const t0 = i / seg * Math.PI / 2, t1 = (i + 1) / seg * Math.PI / 2, ym = (t0 + t1) / 2; const x0 = Math.sin(a) * 45 * Math.cos(ym), z0 = Math.cos(a) * 29.5 * Math.cos(ym), y0 = 16.5 + 13.5 * Math.sin(ym); const len = 0.5; k.box(len, .28, len * 1.3, { p: [x0, y0, z0 * sz], r: [sz * ym * .7, 0, 0], c: '#888f96', g: .45, m: .45 }); } } }
  k.cyl(5.4, 4.6, 1.8, { p: [0, 30.7, 0], c: '#8b9299', g: .45, m: .45 }, 20); k.cyl(5.8, 5.8, .35, { p: [0, 31.7, 0], c: '#767d84', g: .45, m: .45 }, 20);
  // lower brick wings left and right (service, fitness, meeting rooms)
  for (const sx of [-1, 1]) {
    const wx = sx * 62;
    k.box(26, 2.2, 62, { p: [wx, 1.1, 0], c: CONC2, g: .84 }); k.box(26, 6.8, 62, { p: [wx, 5.6, 0], c: BRICK, g: .86 });
    k.box(26.8, .8, 62.8, { p: [wx, 9.3, 0], c: CONC, g: .82 }); k.box(25, .12, 60, { p: [wx, 9.74, 0], c: '#6f6a62', g: .9 });
    for (const oz of [-1, 1] as const) {
      k.box(20, 1.9, .16, { p: [wx, 6.6, oz * 31.1], c: G2, g: .13, m: .55, e: .06 });
      for (let u = -8; u <= 8; u += 4) k.box(.22, 2.0, .28, { p: [wx + u, 6.6, oz * 31.15], c: MULL, g: .35, m: .65 });
      k.box(7, 1.9, .16, { p: [wx, 3.2, oz * 31.1], c: G1, g: .13, m: .55, e: .06 });
      k.box(4.2, 3.6, .2, { p: [wx + sx * -6, 2.0, oz * 31.12], c: '#2b3238', g: .4, m: .35 }); // service doors
    }
    for (const e of [1, -1]) { k.box(.3, 4.4, 1.5, { p: [sx * 49.2 + (sx > 0 ? 0 : 0), 6.0, e * 22], c: e > 0 ? BLUE : GOLD, g: .6, m: .1 }); }
  }
  // glazed entry wing and marquee on the front (+z)
  k.box(34, 9.6, 8, { p: [0, 4.8, 33], c: CONC, g: .84 }); k.box(34.6, 1.0, 8.6, { p: [0, 9.9, 33], c: CONC2, g: .82 }); k.box(34.2, 3.4, .3, { p: [0, 7.7, 37.06], c: BLUE, g: .55 }); k.box(34.2, .22, .34, { p: [0, 5.9, 37.08], c: GOLD, g: .4, m: .3 });
  k.box(24, 5.0, .2, { p: [0, 3.1, 37.08], c: '#1f2830', g: .12, m: .52, e: .08 });
  for (const x of [-10, -6, -2, 2, 6, 10]) k.box(.22, 5.0, .28, { p: [x, 3.1, 37.14], c: MULL, g: .35, m: .65 });
  k.box(26, .55, 7.5, { p: [0, 6.25, 41.0], c: '#cfd2d6', g: .55, m: .3 }); k.box(26.2, .3, .36, { p: [0, 5.92, 44.6], c: '#6e757b', g: .4, m: .5 });
  for (const x of [-11, 11]) k.box(.42, 5.95, .42, { p: [x, 2.98, 43.4], c: '#676e75', g: .4, m: .55 });
  for (let x = -14; x <= 14; x += 5.6) k.box(2.0, .3, 2.0, { p: [x, .15, 37.8], c: CONC2, g: .85 });
  const extras: THREE.Object3D[] = []; const sg = signMesh('SJSU EVENT CENTER', 24, 1.6); if (sg) { sg.position.set(0, 7.75, 37.24); extras.push(sg); }
  hit(f, 0, 0, 0, 90, 18.6, 54); hit(f, -62, 0, 0, 26, 9.7, 62); hit(f, 62, 0, 0, 26, 9.7, 62); hit(f, 0, 33, 0, 34, 10.2, 8.2); hit(f, 0, 37, 0, 26, 6.3, 7.5);
  return done(f, 88, 1700, extras);
}

/** 6. Boccardo Business Center: dark-glass classroom block on its true L-shaped plan (59 m x 49 m), with precast bands, piers, roof plant and a canopy over the entrance in the west wing's east wall. */
function boccardo(T: Terrain): Landmark {
  const f = frame('SJSU Boccardo Business Center', 106.44, 64.09, T, 149), k = f.k;
  const GL = '#44596a', GL2 = '#36495a', FR = '#d2cabb', CON = '#b7af9f', MULL = '#9aa0a5', ROOF = '#6f6c66', NAVY = '#1c3f66', GOLD = '#E5A823', H = 16.4;
  const OUT: [number, number][] = [[-29.6, 24.5], [-29.6, -24.6], [29.6, -23.8], [29.6, -.4], [-8.1, -.5], [-8.1, 24.6]];
  const E = edges(OUT);
  k.add(prismGeo(OUT, H), { c: GL, g: .16, m: .52, e: .05 });
  k.add(flatGeo(OUT, .98, -5, -5), { p: [0, H + .04, 0], c: ROOF, g: .92 });
  // horizontal precast bands and parapet
  bands(k, E, 4.1, .62, .34, .12, FR, { g: .8 }); bands(k, E, 8.2, .62, .34, .12, FR, { g: .8 }); bands(k, E, 12.3, .62, .34, .12, FR, { g: .8 });
  bands(k, E, H + .3, .85, .36, .08, CON, { g: .82 });
  const e4 = E[4];
  for (const e of E) if (e !== e4) piers(k, e, 7.6, 1.3, 0, H + .4, .72, .2, FR);
  for (const u of [0.65, 9.5, 20.1, e4.L - .65]) panel(k, e4, u - .65, u + .65, H / 2 + .1, H + .4, .72, .2, FR, { g: .8 });
  // glazed stair bays and dark glass strips between the bands
  for (const [i, u0, u1] of [[1, 10, 18], [1, 41, 49], [0, 18, 30], [2, 6, 17.4], [3, 8, 30], [5, 4, 17]] as const) for (const y of [2.0, 6.15, 10.25, 14.2]) curtain(k, E[i], u0, u1, y - 1.05, y + 1.05, GL2, MULL, 2.6);
  // entrance in the west wing's east wall (edge 4, facing +x)
  curtain(k, e4, 10.4, 19.2, .45, 5.75, '#2b3f4c', MULL, 2.2);
  panel(k, e4, 12.9, 16.7, 1.95, 3.4, .24, .18, '#1b252d', { g: .12, m: .5, e: .1 });
  for (const u of [13.85, 14.8, 15.75]) panel(k, e4, u - .11, u + .11, 1.95, 3.4, .3, .22, MULL, { g: .35, m: .65 });
  k.box(4.9, .46, 12.8, { p: [-5.7, 6.0, 14.6], c: FR, g: .68, m: .1 });
  k.box(.26, .95, 12.9, { p: [-3.28, 6.05, 14.6], c: NAVY, g: .55 });
  k.box(.3, .15, 12.9, { p: [-3.28, 5.56, 14.6], c: GOLD, g: .4, m: .3 });
  for (const z of [9.4, 19.8]) k.box(.36, 5.75, .36, { p: [-3.7, 2.87, z], c: '#6c7278', g: .4, m: .55 });
  // roof plant
  k.box(9.5, 2.5, 8, { p: [-13, H + 1.29, -13.5], c: '#8c8578', g: .8 }); k.box(7, 2.1, 7, { p: [10, H + 1.09, -12], c: '#8c8578', g: .8 }); k.box(4.5, 1.6, 5, { p: [-19.5, H + .84, 11], c: '#8c8578', g: .8 });
  const extras: THREE.Object3D[] = [];
  signOn(extras, e4, 14.6, 6.05, 5.02, 'BOCCARDO BUSINESS CENTER', 10.6, .82, '#1c3f66');
  colPoly(f, OUT, H);
  hit(f, -5.7, 14.6, 5.7, 4.9, .7, 12.8);
  hit(f, -3.7, 9.4, 0, .42, 5.75, .42); hit(f, -3.7, 19.8, 0, .42, 5.75, .42);
  return done(f, 42, 1500, extras);
}

/** 7. Business Tower: thirty-metre dark-glass office and classroom tower with precast floor bands, corner piers and a louvred plant screen. */
function businessTower(T: Terrain): Landmark {
  const f = frame('SJSU Business Tower', 98.06, 21.76, T, 149), k = f.k;
  const GL = '#3d515d', FR = '#d4cdbe', CON = '#b8b0a0', H = 30.2;
  k.box(31, H, 30, { p: [0, H / 2, 0], c: GL, g: .14, m: .55, e: .05 });
  for (let y = 3.8; y < H; y += 3.8) k.box(31.7, .62, 30.7, { p: [0, y, 0], c: FR, g: .8 });
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) k.box(1.9, H + .2, 1.9, { p: [sx * 14.7, H / 2 + .1, sz * 14.2], c: FR, g: .8 });
  k.box(32.4, 1.0, 31.4, { p: [0, H + .5, 0], c: CON, g: .82 });
  k.box(21, 3.6, 20, { p: [0, H + 2.8, 0], c: '#9d988d', g: .78 });
  for (let z = -9; z <= 9; z += 2.25) { k.box(21.1, 2.8, .45, { p: [0, H + 2.8, z], c: '#6f6b63', g: .7 }); k.box(.45, 2.8, 20.1, { p: [z * 1.05, H + 2.8, 0], c: '#6f6b63', g: .7 }); }
  k.box(11, 4.8, .3, { p: [0, 2.4, -15.15], c: '#1c242b', g: .12, m: .5, e: .1 });
  for (let x = -4.4; x <= 4.4; x += 2.2) k.box(.22, 4.8, .36, { p: [x, 2.4, -15.22], c: '#979ca1', g: .35, m: .65 });
  k.box(13, .45, 5.2, { p: [0, 5.2, -17.5], c: FR, g: .7 }); for (const x of [-5.6, 5.6]) k.box(.34, 4.98, .34, { p: [x, 2.49, -19.8], c: '#6c7278', g: .4, m: .55 });
  hit(f, 0, 0, 0, 31, H + 1, 30); hit(f, 0, -17.5, 0, 13, 5.2, 5.2);
  return done(f, 26, 1300);
}

/** 8. Hammer Theatre Center: bright blue modern playhouse on its true 60 m x 56 m footprint at the Paseo corner, with a taller stage house on the north-west, a full-height glazed prow lobby, canopy and corner sign pylon. */
function hammerTheatre(T: Terrain): Landmark {
  const f = frame('SJSU Hammer Theatre Center', -574.51, 388.83, T, 62), k = f.k;
  const BLUE = '#1c5ca8', BLUE2 = '#164b8b', NAVY = '#0e2f5c', GLASS = '#22323d', GLASS2 = '#2f4656', STEEL = '#8d969d', LIGHT = '#d9d7d0', ROOF = '#8f8d88', GOLD = '#E5A823', H = 15.2, HS = 22.0;
  const OUT: [number, number][] = [[-29.9, -26.4], [-28.4, -7.6], [-29.5, -1.4], [-28.6, 11], [-27.6, 17], [-28.6, 24.8], [-11.7, 23.8], [-11.7, 22.6], [-1.9, 23.5], [10.1, 25.6], [16, 28.2], [16.5, 25], [19.5, 25.5], [22.7, 7.3], [29.5, -3.5], [24.7, -4.5], [25.7, -10.2], [16.9, -11.9], [16, -28.2]];
  const STAGE: [number, number][] = [[-29.7, -26.6], [15.8, -28.0], [16.8, -12.0], [-28.5, -12.0]];
  const E = edges(OUT), ES = edges(STAGE);
  k.add(prismGeo(OUT, H), { c: BLUE, g: .55 });
  k.add(flatGeo(OUT, .985, -3.3, -1), { p: [0, H + .04, 0], c: ROOF, g: .92 });
  // blue panel seams, vertical ribs and parapet
  const seams = [0, 1, 2, 3, 4, 5, 7, 8, 9, 12, 13, 15, 16, 17, 18].map(i => E[i]);
  for (const y of [4.5, 8.85, 13.2]) bands(k, seams, y, .24, .26, .09, BLUE2, { g: .5 });
  bands(k, E, H + .26, .6, .34, .05, BLUE2, { g: .5 });
  for (const i of [0, 2, 5, 8, 12, 17, 18]) piers(k, E[i], 5.2, .26, 0, H, .3, .13, BLUE2);
  // stage house rising above the main roof
  k.add(prismGeo(STAGE, HS - H + .15), { p: [0, H - .15, 0], c: BLUE2, g: .5 });
  k.add(flatGeo(STAGE, .975, -6.5, -20), { p: [0, HS + .04, 0], c: ROOF, g: .92 });
  bands(k, ES, HS + .28, .65, .34, .05, '#123f78', { g: .5 });
  for (const y of [17.6, 19.8]) bands(k, ES, y, .22, .26, .08, '#123f78', { g: .5 });
  for (const e of ES) piers(k, e, 4.4, .3, H, HS, .34, .14, '#123f78', false);
  // glazed lobby on the east wall and the south-east prow
  const e12 = E[12], e13 = E[13], e15 = E[15], e16 = E[16];
  curtain(k, e12, 1.0, e12.L - 1.0, .45, 6.0, GLASS, STEEL, 2.4);
  curtain(k, e13, .4, e13.L - .4, .45, 12.7, GLASS2, STEEL, 1.65);
  panel(k, e13, .4, e13.L - .4, 6.45, .55, .3, .2, BLUE2, { g: .5 });
  curtain(k, e15, .5, e15.L - .5, .45, 6.0, GLASS, STEEL, 2.0);
  curtain(k, e16, .8, e16.L - .8, .45, 5.9, GLASS, STEEL, 2.2);
  panel(k, e12, 7.1, 10.9, 1.95, 3.3, .24, .2, '#16212a', { g: .12, m: .5, e: .1 });
  // canopy over the prow: slab, blue fascia, gold line, steel posts, sign
  const can = (du: number, off: number, y: number, w: number, h: number, d: number, ang: Edge, c: string, o: { g?: number; m?: number; e?: number } = {}) =>
    k.box(w, h, d, { p: [ang.mx + ang.dx * du + ang.nx * off, y, ang.mz + ang.dz * du + ang.nz * off], r: [0, Math.atan2(-ang.dz, ang.dx), 0], c, ...o });
  can(0, 2.75, 6.55, 15.2, .46, 5.0, e13, LIGHT, { g: .6, m: .15 });
  can(0, 5.35, 6.2, 15.4, 1.25, .28, e13, BLUE2, { g: .5 });
  can(0, 5.52, 5.55, 15.4, .15, .3, e13, GOLD, { g: .42, m: .3 });
  const extras: THREE.Object3D[] = [];
  signOn(extras, e13, e13.L / 2, 6.25, 5.68, 'HAMMER THEATRE', 11.2, .9, '#0d3b73');
  const post = (u: number, off: number) => { const x = e13.a[0] + e13.dx * u + e13.nx * off, z = e13.a[1] + e13.dz * u + e13.nz * off; k.box(.38, 6.35, .38, { p: [x, 3.18, z], c: '#676e75', g: .4, m: .55 }); return [x, z] as const; };
  const postA = post(2.3, 4.9), postB = post(e13.L - 2.3, 4.9);
  // tall navy sign pylon on the corner plaza
  const px = 34.2, pz = 2.2;
  k.box(2.1, .4, 2.1, { p: [px, .2, pz], c: '#b9b6ad', g: .85 });
  k.box(1.5, 9.2, 1.5, { p: [px, 4.8, pz], c: NAVY, g: .45 });
  k.box(.4, 1.95, 6.5, { p: [px, 10.35, pz], c: NAVY, g: .45 });
  k.box(.52, .2, 6.7, { p: [px, 11.4, pz], c: GOLD, g: .42, m: .3 });
  for (const sx of [-1, 1] as const) { const m = signMesh('HAMMER', 6.0, 1.5, '#0d3b73'); if (m) { m.position.set(px + sx * .21, 10.35, pz); m.rotation.y = sx * Math.PI / 2; extras.push(m); } }
  // roof plant on the auditorium roof and the stage house roof
  k.box(9, 2.5, 7, { p: [-6, H + 1.3, 4], c: STEEL, g: .5, m: .3 }); k.box(5.5, 1.9, 5, { p: [7, H + 1.0, 14], c: STEEL, g: .5, m: .25 }); k.box(4.5, 1.6, 4, { p: [1, H + .85, 21], c: STEEL, g: .5, m: .25 });
  k.box(7, 1.7, 5.5, { p: [-12, HS + .9, -20], c: STEEL, g: .5, m: .3 }); k.box(4.5, 1.4, 4, { p: [2, HS + .74, -22], c: STEEL, g: .5, m: .25 });
  colPoly(f, OUT, H); colPoly(f, STAGE, HS);
  // canopy collider in world space, plus posts and pylon
  const tangW = [e13.dx * f.c - e13.dz * f.s, e13.dx * f.s + e13.dz * f.c], cxL = e13.mx + e13.nx * 2.75, czL = e13.mz + e13.nz * 2.75;
  f.col.box(f.x + cxL * f.c - czL * f.s, f.gy + 6.3, f.z + cxL * f.s + czL * f.c, 15.2, .55, 5.0, tangW[0], tangW[1]);
  for (const [x, z] of [postA, postB]) hit(f, x, z, 0, .45, 6.3, .45);
  hit(f, px, pz, 0, 2.0, 9.4, 2.0);
  return done(f, 46, 1700, extras);
}

/** 9. Spartan Memorial: small Spanish Revival campus chapel in warm stucco, hipped red tile roof, arched doorway and a side bell tower. */
function spartanMemorial(T: Terrain): Landmark {
  const f = frame('SJSU Spartan Memorial', -298.94, 335.46, T, 51), k = f.k;
  const ST = '#d8c6a4', ST2 = '#c8b48f', STONE = '#d5c7ab', STONE2 = '#bfae90', TRIM = '#ece0c6', TILE = '#9c4b30', TILE2 = '#81391f', GLASS = '#2b3238', BRONZE = '#6b5a3a';
  // paved forecourt and low planters
  k.box(27, .22, 18, { p: [0, .1, 0], c: STONE, g: .9 });
  for (const x of [-3.2, 3.2]) k.box(4.6, .55, 1.6, { p: [x, .45, -9.2], c: STONE2, g: .88 });
  // nave
  k.box(16.2, .9, 9.0, { p: [0, .55, 0], c: STONE2, g: .86 });
  k.box(15.6, 4.9, 8.4, { p: [0, 3.1, 0], c: ST, g: .86 });
  k.box(16.3, .42, 9.1, { p: [0, 5.7, 0], c: TRIM, g: .8 });
  k.add(hipGeo(17.0, 9.9, 3.0), { p: [0, 5.9, 0], c: TILE, g: .84 });
  k.box(6.4, .22, .34, { p: [0, 8.92, 0], c: TILE2, g: .85 });
  // front porch and arched doorway on -z
  k.box(6.0, 4.4, 1.5, { p: [0, 2.5, -4.65], c: ST2, g: .86 });
  gable(k, 6.6, 1.5, 1.9, { c: TILE, p: [0, 5.95, -4.4] });
  k.box(2.6, 3.3, .2, { p: [0, 2.05, -5.45], c: '#2b221c', g: .5, m: .15 });
  k.tor(1.3, .2, { p: [0, 3.7, -5.52], r: [0, 0, 0], c: STONE, g: .82 }, Math.PI);
  for (const sx of [-1, 1]) { k.box(.42, 3.6, .5, { p: [sx * 1.75, 2.15, -5.5], c: TRIM, g: .82 }); k.box(.62, .28, .66, { p: [sx * 1.75, 4.05, -5.52], c: STONE, g: .82 }); }
  k.box(3.4, .3, .8, { p: [0, .5, -5.9], c: STONE2, g: .86 }); k.box(4.2, .3, .8, { p: [0, .2, -6.4], c: STONE, g: .86 });
  k.cyl(.95, .95, .16, { p: [0, 5.0, -4.98], r: [Math.PI / 2, 0, 0], c: STONE, g: .82 }, 18); k.cyl(.62, .62, .18, { p: [0, 5.0, -5.02], r: [Math.PI / 2, 0, 0], c: GLASS, g: .14, m: .5 }, 16);
  // tall arched windows along the walls
  for (const oz of [-1, 1] as const) for (const x of [-5.2, -1.8, 1.8, 5.2]) {
    if (oz < 0 && Math.abs(x) < 3) continue;
    winZ(k, x, 3.25, oz * 4.2, 1.05, 2.1, oz, GLASS, TRIM);
    k.cyl(.66, .66, .14, { p: [x, 4.55, oz * 4.34], r: [Math.PI / 2, 0, 0], c: GLASS, g: .14, m: .5 }, 14);
    k.box(.16, 2.3, .1, { p: [x, 3.25, oz * 4.4], c: TRIM, g: .75 }); k.box(1.25, .16, .1, { p: [x, 3.25, oz * 4.4], c: TRIM, g: .75 });
  }
  // bell tower (campanario) at one end
  k.box(2.9, 9.2, 2.9, { p: [6.5, 4.7, 0], c: ST, g: .86 });
  k.box(3.2, .34, 3.2, { p: [6.5, 8.5, 0], c: TRIM, g: .8 });
  k.box(2.45, 2.7, 2.45, { p: [6.5, 10.0, 0], c: ST2, g: .86 });
  for (const s of [0, 1]) for (const t of [-1, 1]) {
    const w = t * 1.06;
    if (s === 0) k.box(1.05, 1.8, .14, { p: [6.5 + w, 9.85, t * 1.24], c: '#231d19', g: .5 });
    else k.box(.14, 1.8, 1.05, { p: [6.5 + t * 1.24, 9.85, w], c: '#231d19', g: .5 });
  }
  k.box(2.9, .34, 2.9, { p: [6.5, 11.5, 0], c: TRIM, g: .8 });
  k.cyl(0, 2.05, 2.3, { p: [6.5, 12.8, 0], r: [0, Math.PI / 4, 0], c: TILE, g: .84 }, 4);
  k.box(.14, 1.5, .14, { p: [6.5, 14.5, 0], c: BRONZE, g: .5, m: .3 }); k.box(.82, .14, .14, { p: [6.5, 14.78, 0], c: BRONZE, g: .5, m: .3 });
  hit(f, 0, 0, 0, 16.5, 6.2, 9.2); hit(f, 0, -5.0, 0, 6.2, 6.0, 2.2); hit(f, 6.5, 0, 0, 3.0, 14.8, 3.0);
  return done(f, 22, 1200);
}

/** All hand-built SJSU landmarks, positioned in world space. Colliders are world-space triangles for World to stream. */
export function sjsuLandmarks(terrain: Terrain): Landmark[] {
  return [towerHall(terrain), mlkLibrary(terrain), studentUnion(terrain), washingtonSquare(terrain), eventCenter(terrain), boccardo(terrain), businessTower(terrain), hammerTheatre(terrain), spartanMemorial(terrain)];
}

/** Older entry point, kept so callers that only want the models drawn can still use it. */
export function addSjsuLandmarks(scene: THREE.Scene, terrain: Terrain) {
  for (const l of sjsuLandmarks(terrain)) scene.add(l.obj);
}
