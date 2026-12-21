/**
 * Sigma Alpha Epsilon (Washington Alpha), 4506 17th Ave NE (building id 2359).
 * 1925 Tudor-Jacobethan brick house by Stuart & Wheatley, 1968 north addition
 * by Walker & McGough, NW courtyard, front approach and twin gold seated lions.
 * Placed on the OSM/Seattle GIS footprint and sized to 2021 USGS lidar heights.
 */
import * as THREE from 'three';
import { Geo, Col, type V3 } from './geo';
import { PLAIN, GLASS, layer, type LAYERS } from './spec';
import { Kit, KM } from './kit';
import { Rng, type Terrain } from './types';

export const SAE_ID = 2359;
export const SAE_CENTER = { x: -271.5, z: -404.0, r: 42 };

// Local building frame anchored at the NW corner of the 1925 west wall (v0 -> v1 of #2359).
// t runs south (left-to-right when facing the front from 17th Ave NE); e runs east (into the lot).
const OX = -281.69, OZ = -403.79;
const DX = -281.01 - OX, DZ = -379.45 - OZ, WL = Math.hypot(DX, DZ); // 24.3495 m
const UX = DX / WL, UZ = DZ / WL;
const EX = UZ, EZ = -UX;
const YAW = Math.atan2(UX, UZ); // maps local (x=e, y, z=t) to world (x, y, z)

const P = (l: typeof LAYERS[number]) => PLAIN + layer(l);
const toW = (t: number, e: number): [number, number] => [OX + UX * t + EX * e, OZ + UZ * t + EZ * e];
const toV = (t: number, e: number, y: number): V3 => [OX + UX * t + EX * e, y, OZ + UZ * t + EZ * e];

// 2nd-floor south sunroom deck facing NE 45th St (centered between the two 2nd-floor windows).
const Y_UPPER_DECK = 77.82;
const DJ_E = 6.55, DJ_T = 26.14;
const [djX, djZ] = toW(DJ_T, DJ_E);
/** World-space standing spot and facing yaw (south, toward NE 45th St) for the SAE DJ. */
export const SAE_DJ = { x: djX, y: Y_UPPER_DECK, z: djZ, yaw: YAW };
/** World-space positions for the two beat-synced LED PAR lenses on the DJ booth front corners. */
export const SAE_DJ_LIGHTS: V3[] = [
  toV(26.952, DJ_E - 0.80, Y_UPPER_DECK + 1.03),
  toV(26.952, DJ_E + 0.80, Y_UPPER_DECK + 1.03),
];
const toN = (dt: number, de: number, dy = 0): V3 => {
  const l = Math.hypot(dt, de, dy) || 1;
  return [(UX * dt + EX * de) / l, dy / l, (UZ * dt + EZ * de) / l];
};

// Palette (sRGB 0..255 for the shared architecture shader, calibrated for bright ACES daylight).
// Cast-stone trim uses 'concrete' because the 'stone' layer tints brown and adds 1.15 m ashlar joints.
const BRICK_25: V3 = [128, 90, 66];
const BRICK_25D: V3 = [104, 72, 52];
const BRICK_68: V3 = [118, 76, 58];
const STONE: V3 = [182, 168, 144];
const STONE_D: V3 = [146, 134, 114];
const HOOD_D: V3 = [76, 70, 62];
const FOUND: V3 = [66, 68, 72];
const SLATE: V3 = [72, 76, 84];
const ROOF_68: V3 = [182, 180, 174];
const ROOF_FLAT: V3 = [112, 110, 106];
const FRAME: V3 = [36, 38, 40];
const CONC: V3 = [150, 148, 142];
const CONC_D: V3 = [124, 122, 116];
const PED: V3 = [38, 37, 48];
const CURB_PU: V3 = [58, 52, 74];
const WALL_GR: V3 = [124, 122, 118];
const WALK_BR: V3 = [132, 88, 72];
const FASCIA_68: V3 = [176, 172, 162];
const DARK_68: V3 = [54, 48, 42];
const SOFFIT_68: V3 = [158, 144, 124];
const DECK: V3 = [132, 88, 50];
const ROCK: V3 = [82, 80, 76];
const WOOD_DOOR: V3 = [64, 36, 22];
const POT: V3 = [148, 82, 54];

// Key elevations (meters, matching 2021 USGS lidar: g=71.12, gm=73.28, eave=82.33, peak=86.82).
const Y_SKIRT = 69.2;
const Y_BASE = 74.02;
const Y_F1 = 74.28;
const Y_EAVE_C = 82.05;
const Y_EAVE_W = 83.10;
const Y_SHLD = 83.45;
const Y_RIDGE = 86.78;
const Y_PEAK = 87.08;
const Y_COURT = 73.52;
const Y_SOFFIT = 76.75;
const Y_ROOF68 = 84.05;
const Y_PAR68 = 84.45;

// 17th Ave NE east sidewalk centerline in local e(t); sidewalk width is 2.5 m.
const swE = (t: number) => -10.60 - 0.0341 * t;

type Pt = [number, number];
type WinStyle = 'stone' | 'quoin' | 'hood' | 'ornate' | 'plain' | 'modern' | 'basement';
interface Win {
  s: number; w: number; y0: number; y1: number;
  cols?: number; rows?: number; transom?: number;
  style?: WinStyle; lit?: boolean; stoneMullion?: boolean;
  arch?: number;
}

const rectCCW = (s0: number, s1: number, y0: number, y1: number): Pt[] => [[s0, y0], [s1, y0], [s1, y1], [s0, y1]];
const rectCW = (s0: number, s1: number, y0: number, y1: number): Pt[] => [[s0, y0], [s0, y1], [s1, y1], [s1, y0]];

/** Four-centered / soft Tudor arch outline, CW from bottom-left over crown to bottom-right. */
function archCW(c: number, hw: number, y0: number, ys: number, rise: number, n = 10): Pt[] {
  const out: Pt[] = [[c - hw, y0]];
  for (let i = 0; i <= n; i++) {
    const a = Math.PI * (1 - i / n);
    const x = Math.cos(a) * hw;
    // Slight vertical fullness near the haunches gives a Tudor-round arch silhouette.
    const y = ys + Math.pow(Math.max(0, Math.sin(a)), 0.78) * rise;
    out.push([c + x, y]);
  }
  out.push([c + hw, y0]);
  return out;
}

/** Upright wall plane: s runs left-to-right when viewed from outside, o runs outward. */
class Wall {
  readonly L: number;
  readonly st: number; readonly se: number;
  readonly nt: number; readonly ne: number;
  readonly wn: V3; readonly wux: number; readonly wuz: number;
  constructor(public g: Geo, public t0: number, public e0: number, t1: number, e1: number, public base = Y_F1) {
    const dt = t1 - t0, de = e1 - e0;
    this.L = Math.hypot(dt, de);
    this.st = dt / this.L; this.se = de / this.L;
    // With (e, y, t) right-handed, outward normal = right x up = (se, 0, st) x (0, 1, 0) = (-st, 0, se) in (e, y, t).
    this.nt = this.se; this.ne = -this.st;
    this.wn = toN(this.nt, this.ne);
    this.wux = UX * this.st + EX * this.se;
    this.wuz = UZ * this.st + EZ * this.se;
  }
  pt(s: number, o = 0): [number, number] { return toW(this.t0 + this.st * s + this.nt * o, this.e0 + this.se * s + this.ne * o); }
  p(s: number, y: number, o = 0): V3 { const q = this.pt(s, o); return [q[0], y, q[1]]; }
  face(out: Pt[], holes: Pt[][], o = 0) {
    const v2 = (r: Pt[]) => r.map(q => new THREE.Vector2(q[0], q[1]));
    const all = [...out, ...holes.flat()];
    for (const [i, j, k] of THREE.ShapeUtils.triangulateShape(v2(out), holes.map(v2))) {
      const A = all[i], B = all[j], C = all[k];
      this.g.tri(this.p(A[0], A[1], o), this.p(B[0], B[1], o), this.p(C[0], C[1], o), this.wn,
        [A[0], A[1] - this.base, B[0], B[1] - this.base, C[0], C[1] - this.base]);
    }
  }
  /** Extrudes a ribbon between depths o0 and o1 along r; side = 1 faces inward (reveal), -1 outward. */
  band(r: Pt[], o0: number, o1: number, side: number, close = false) {
    let cx = 0, cy = 0;
    for (const q of r) { cx += q[0] / r.length; cy += q[1] / r.length; }
    let u = 0;
    const lim = r.length + (close ? 1 : 0);
    for (let i = 0; i + 1 < lim; i++) {
      const A = r[i], B = r[(i + 1) % r.length], l = Math.hypot(B[0] - A[0], B[1] - A[1]);
      if (l < 1e-3) continue;
      let a = -(B[1] - A[1]) / l, b = (B[0] - A[0]) / l;
      if ((a * (cx - A[0]) + b * (cy - A[1])) * side < 0) { a = -a; b = -b; }
      const n: V3 = [a * this.wux, b, a * this.wuz];
      const d = Math.abs(o1 - o0);
      this.g.quad(this.p(A[0], A[1], o0), this.p(B[0], B[1], o0), this.p(B[0], B[1], o1), this.p(A[0], A[1], o1),
        n, [u, 0, u + l, 0, u + l, d, u, d]);
      u += l;
    }
  }
  bar(s: number, y0: number, w: number, h: number, o: number, d: number) {
    const q = this.pt(s, o);
    this.g.box(q[0], y0, q[1], w, h, d, this.wux, this.wuz, true);
  }
  /** Moulded band around an open CW arch outline (bottom-left -> crown -> bottom-right). */
  archTrim(r: Pt[], w: number, o0: number, o1: number) {
    const n = r.length;
    const big = r.map((q, i): Pt => {
      if (i === 0) return [q[0] - w, q[1]];
      if (i === n - 1) return [q[0] + w, q[1]];
      const a = r[i - 1], b = r[i + 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
      return [q[0] - (b[1] - a[1]) / l * w, q[1] + (b[0] - a[0]) / l * w];
    });
    this.face([...r, ...big.slice().reverse()], [], o1);
    this.band(big, o0, o1, -1);
    this.band(r, o0, o1, 1);
  }
  /** Draws a wall polygon with recessed glazed windows, frames, mullions and stone trim. */
  build(out: Pt[], mat: number, col: V3, wins: Win[], o = 0, depth = 0.2) {
    const g = this.g;
    const holes = wins.map(w => w.arch
      ? archCW(w.s, w.w / 2, w.y0, w.y1 - w.arch, w.arch, 8)
      : rectCW(w.s - w.w / 2, w.s + w.w / 2, w.y0, w.y1));
    g.set(mat, col);
    this.face(out, holes, o);
    wins.forEach((w, idx) => {
      const h = w.y1 - w.y0, hw = w.w / 2, st = w.style ?? 'stone', hole = holes[idx];
      const rec = st === 'basement' ? 0.14 : depth;
      // Reveal lining
      if (st === 'stone' || st === 'quoin' || st === 'ornate') g.set(P('concrete'), STONE_D);
      else if (st === 'modern') g.set(P('concrete'), FASCIA_68);
      else g.set(mat, st === 'basement' ? [52, 54, 58] : BRICK_25D);
      this.band(hole, o - rec, o, 1, true);
      // Interior-mapped glass pane
      const a = this.pt(w.s - hw, o - rec + 0.01), b = this.pt(w.s + hw, o - rec + 0.01);
      g.set(GLASS, FRAME, w.w, h, w.lit ? 3 : 2);
      g.wall(a[0], a[1], b[0], b[1], w.y0, w.y1, this.wn[0], this.wn[2], w.y0);
      // Dark outer sash, mullions, transom and thin muntins
      const fo = o - rec + 0.045;
      g.set(P('metal'), FRAME);
      const ft = 0.055;
      this.bar(w.s, w.y0, w.w, ft, fo, 0.07);
      if (!w.arch) this.bar(w.s, w.y1 - ft, w.w, ft, fo, 0.07);
      this.bar(w.s - hw + ft / 2, w.y0, ft, h - (w.arch ?? 0), fo, 0.07);
      this.bar(w.s + hw - ft / 2, w.y0, ft, h - (w.arch ?? 0), fo, 0.07);
      const cols = w.cols ?? 1;
      for (let c = 1; c < cols; c++) {
        const sx = w.s - hw + (w.w * c) / cols;
        if (w.stoneMullion) {
          g.set(P('concrete'), STONE_D);
          this.bar(sx, w.y0, 0.085, h, o - rec * 0.48, rec * 0.78);
          g.set(P('concrete'), FRAME);
          this.bar(sx - 0.055, w.y0, 0.032, h, fo + 0.005, 0.06);
          this.bar(sx + 0.055, w.y0, 0.032, h, fo + 0.005, 0.06);
          g.set(P('metal'), FRAME);
        } else {
          this.bar(sx, w.y0, 0.075, h, fo + 0.01, 0.08);
        }
      }
      if (w.transom) {
        if (w.stoneMullion) {
          g.set(P('concrete'), STONE_D);
          this.bar(w.s, w.transom - 0.04, w.w, 0.08, o - rec * 0.50, rec * 0.75);
          g.set(P('metal'), FRAME);
        } else {
          this.bar(w.s, w.transom - 0.035, w.w, 0.07, fo + 0.01, 0.08);
        }
      }
      const rows = w.rows ?? 1;
      const topY = w.transom ?? (w.y1 - (w.arch ?? 0));
      for (let r = 1; r < rows; r++) {
        this.bar(w.s, w.y0 + ((topY - w.y0) * r) / rows - 0.015, w.w, 0.03, fo + 0.005, 0.04);
      }
      if (w.arch) {
        g.set(P('metal'), FRAME);
        this.archTrim(hole.slice(1, -1), 0.05, fo - 0.02, fo + 0.03);
      }
      // Exterior trim
      if (st === 'stone' || st === 'quoin' || st === 'ornate') {
        const tw = 0.15;
        g.set(P('concrete'), STONE_D);
        this.bar(w.s, w.y0 - 0.13, w.w + tw * 2 + 0.12, 0.13, o + 0.03, 0.16);
        g.set(P('concrete'), STONE);
        if (w.arch) {
          this.archTrim(hole, tw, o - 0.01, o + 0.07);
        } else {
          this.bar(w.s, w.y1, w.w + tw * 2 + 0.04, 0.16, o + 0.035, 0.09);
          for (const sg of [-1, 1]) {
            this.bar(w.s + sg * (hw + tw / 2), w.y0, tw, h, o + 0.03, 0.08);
            if (st === 'quoin') {
              const nq = Math.max(2, Math.floor(h / 0.42));
              for (let q = 0; q < nq; q += 2) {
                const qy = w.y0 + (q + 0.15) * (h / nq), qh = Math.min(0.24, h / nq * 0.75);
                this.bar(w.s + sg * (hw + tw + 0.045), qy, 0.09, qh, o + 0.025, 0.07);
              }
            }
          }
        }
        if (st === 'ornate') {
          // Carved cast-stone pediment/crest above the center 3rd-floor north-gable window.
          g.set(P('concrete'), STONE);
          this.bar(w.s, w.y1 + 0.16, w.w + 0.48, 0.10, o + 0.06, 0.14);
          this.bar(w.s, w.y1 + 0.26, w.w * 0.78, 0.34, o + 0.055, 0.12);
          this.bar(w.s, w.y1 + 0.60, w.w * 0.42, 0.24, o + 0.06, 0.13);
          g.set(P('concrete'), STONE_D);
          this.bar(w.s, w.y1 + 0.32, w.w * 0.42, 0.24, o + 0.09, 0.08);
          for (const sg of [-1, 1]) this.bar(w.s + sg * (hw + 0.18), w.y1 + 0.26, 0.14, 0.22, o + 0.05, 0.11);
        }
      } else if (st === 'hood') {
        g.set(P('concrete'), STONE_D);
        this.bar(w.s, w.y0 - 0.10, w.w + 0.18, 0.10, o + 0.03, 0.14);
        g.set(P('concrete'), HOOD_D);
        this.bar(w.s, w.y1 + 0.02, w.w + 0.28, 0.12, o + 0.05, 0.13);
        for (const sg of [-1, 1]) this.bar(w.s + sg * (hw + 0.09), w.y1 - 0.14, 0.10, 0.18, o + 0.045, 0.12);
      } else if (st === 'modern') {
        g.set(P('concrete'), FASCIA_68);
        this.bar(w.s, w.y0 - 0.10, w.w + 0.14, 0.10, o + 0.04, 0.14);
        this.bar(w.s, w.y1, w.w + 0.18, 0.18, o + 0.07, 0.20);
      } else if (st === 'plain') {
        g.set(P('concrete'), STONE_D);
        this.bar(w.s, w.y0 - 0.09, w.w + 0.12, 0.09, o + 0.025, 0.12);
      }
    });
  }
}

/** Creates a CanvasTexture when running in a browser; returns null during Node SSR tests. */
function makeTex(w: number, h: number, draw: (x: CanvasRenderingContext2D, w: number, h: number) => void, srgb = true): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const x = c.getContext('2d');
  if (!x) return null;
  draw(x, w, h);
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

/** Draws a classic heraldic shield silhouette centered at (cx, cy). */
function shieldPath(x: CanvasRenderingContext2D, cx: number, cy: number, w: number, h: number) {
  x.beginPath();
  x.moveTo(cx - w / 2, cy - h * 0.48);
  x.lineTo(cx + w / 2, cy - h * 0.48);
  x.lineTo(cx + w / 2, cy + h * 0.02);
  x.quadraticCurveTo(cx + w * 0.44, cy + h * 0.34, cx, cy + h * 0.52);
  x.quadraticCurveTo(cx - w * 0.44, cy + h * 0.34, cx - w / 2, cy + h * 0.02);
  x.closePath();
}

/** Carved cast-stone SAE coat-of-arms relief texture for the panel above the front door. */
function stoneCrestTex(): THREE.CanvasTexture | null {
  return makeTex(256, 256, (x, w, h) => {
    x.fillStyle = '#9c8e74';
    x.fillRect(0, 0, w, h);
    // Deep recessed stone niche shadow so carving reads clearly in bright afternoon sun
    x.strokeStyle = '#5a4f3d'; x.lineWidth = 12; x.strokeRect(8, 8, w - 16, h - 16);
    x.strokeStyle = '#b9aa8f'; x.lineWidth = 4; x.strokeRect(18, 18, w - 36, h - 36);
    // Flowing carved acanthus mantling scrolls framing the shield
    for (const sg of [-1, 1]) {
      x.save();
      x.translate(w / 2, h / 2);
      x.scale(sg, 1);
      for (const [px, py, rx, ry, rot] of [
        [68, -42, 30, 18, -0.5], [82, -8, 28, 20, 0.3], [78, 30, 26, 18, -0.4],
        [58, 62, 24, 15, 0.5], [44, -68, 26, 16, -0.2],
      ]) {
        x.fillStyle = '#534937';
        x.beginPath(); x.ellipse(px + 4, py + 6, rx, ry, rot, 0, Math.PI * 2); x.fill();
        x.fillStyle = '#c4b59a';
        x.beginPath(); x.ellipse(px, py, rx, ry, rot, 0, Math.PI * 2); x.fill();
        x.strokeStyle = '#6e614b'; x.lineWidth = 3.5; x.stroke();
      }
      x.restore();
    }
    // Helm & crest crown
    x.fillStyle = '#554b39'; x.beginPath(); x.ellipse(131, 58, 30, 24, 0, 0, Math.PI * 2); x.fill();
    x.fillStyle = '#c9bba1'; x.beginPath(); x.ellipse(128, 52, 28, 22, 0, 0, Math.PI * 2); x.fill();
    x.strokeStyle = '#685b46'; x.lineWidth = 3.5; x.stroke();
    // Main shield with strong carved drop shadow and quartered relief
    shieldPath(x, 133, 137, 118, 132); x.fillStyle = '#4a4030'; x.fill();
    shieldPath(x, 128, 130, 116, 130); x.fillStyle = '#c9bba1'; x.fill();
    x.lineWidth = 6; x.strokeStyle = '#665944'; x.stroke();
    shieldPath(x, 128, 130, 92, 104); x.fillStyle = '#a6987e'; x.fill();
    x.strokeStyle = '#5f533f'; x.lineWidth = 4; x.stroke();
    // Quartering cross and center escutcheon
    x.fillStyle = '#cec0a7';
    x.fillRect(121, 78, 14, 102);
    x.fillRect(82, 122, 92, 13);
    x.fillStyle = '#6c5f49';
    for (const [qx, qy] of [[102, 102], [154, 102], [104, 152], [152, 152]]) {
      x.beginPath(); x.arc(qx, qy, 9, 0, Math.PI * 2); x.fill();
    }
    shieldPath(x, 128, 129, 34, 38); x.fillStyle = '#d1c4ac'; x.fill();
    x.lineWidth = 3.5; x.strokeStyle = '#564b38'; x.stroke();
    // Ribbon scroll at base
    x.fillStyle = '#c2b398'; x.strokeStyle = '#594e3b'; x.lineWidth = 3.5;
    x.beginPath(); x.roundRect(44, 202, 168, 24, 8); x.fill(); x.stroke();
    x.fillStyle = '#483e2e'; x.font = 'bold 16px Georgia, serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
    x.fillText('Σ  Α  Ε', 128, 215);
  });
}

/** Carved square cast-stone relief plaque on the 2-story canted bay window. */
function bayPlaqueTex(): THREE.CanvasTexture | null {
  return makeTex(128, 128, (x, w, h) => {
    x.fillStyle = '#b9aa8f'; x.fillRect(0, 0, w, h);
    x.strokeStyle = '#6c604b'; x.lineWidth = 8; x.strokeRect(10, 10, w - 20, h - 20);
    x.strokeStyle = '#ccc0a7'; x.lineWidth = 3; x.strokeRect(18, 18, w - 36, h - 36);
    x.fillStyle = '#9c8e74'; x.fillRect(22, 22, w - 44, h - 44);
    // Stylized Tudor quatrefoil / rosette medallion
    for (let i = 0; i < 4; i++) {
      const a = i * Math.PI / 2 + Math.PI / 4;
      x.fillStyle = '#c7b99f';
      x.beginPath(); x.arc(64 + Math.cos(a) * 18, 64 + Math.sin(a) * 18, 14, 0, Math.PI * 2); x.fill();
      x.strokeStyle = '#685c47'; x.lineWidth = 3; x.stroke();
    }
    x.fillStyle = '#cfc2aa';
    x.beginPath(); x.arc(64, 64, 12, 0, Math.PI * 2); x.fill();
    x.strokeStyle = '#5f533f'; x.lineWidth = 3; x.stroke();
  });
}

/** Heavy arched dark-walnut plank front door with understated brass S.A.E. lettering. */
function frontDoorTex(): THREE.CanvasTexture | null {
  return makeTex(256, 448, (x, w, h) => {
    x.fillStyle = '#311a0f'; x.fillRect(0, 0, w, h);
    const np = 7, pw = w / np;
    for (let i = 0; i < np; i++) {
      const shade = ['#2d170d', '#3a2013', '#30190e', '#3e2214', '#2c160c', '#371e11', '#2f180d'][i];
      x.fillStyle = shade; x.fillRect(i * pw, 0, pw, h);
      x.fillStyle = '#160a04'; x.fillRect(i * pw, 0, 3, h);
      x.fillStyle = 'rgba(255,220,180,0.035)'; x.fillRect(i * pw + 3, 0, 4, h);
    }
    const gr = x.createRadialGradient(w / 2, h * 0.48, 30, w / 2, h * 0.5, h * 0.56);
    gr.addColorStop(0, 'rgba(0,0,0,0)');
    gr.addColorStop(1, 'rgba(0,0,0,0.5)');
    x.fillStyle = gr; x.fillRect(0, 0, w, h);
    x.fillStyle = '#1a1614';
    for (const hy of [140, 355]) {
      x.fillRect(0, hy, 56, 12);
      for (const sx of [12, 30, 48]) { x.beginPath(); x.arc(sx, hy + 6, 3.5, 0, Math.PI * 2); x.fill(); }
    }
    // Small antique-brass S.A.E. letters across the middle of the door (per Seattle Historical Sites)
    x.font = 'bold 24px Georgia, serif';
    x.textAlign = 'center'; x.textBaseline = 'middle';
    x.fillStyle = '#180c05'; x.fillText('S · A · E', w / 2 + 2, 238);
    x.fillStyle = '#b9933b'; x.fillText('S · A · E', w / 2, 236);
  });
}

/** Painted gold-and-purple SAE crest mural under the 1968 north wing courtyard overhang. */
function courtyardCrestTex(): THREE.CanvasTexture | null {
  return makeTex(256, 300, (x, w, h) => {
    x.clearRect(0, 0, w, h);
    // Sweeping acanthus-leaf heraldic mantling in muted antique gold and deep purple
    const leaf = (pts: [number, number][], fill: string) => {
      x.beginPath();
      x.moveTo(pts[0][0], pts[0][1]);
      for (let i = 1; i + 1 < pts.length; i += 2) x.quadraticCurveTo(pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1]);
      x.closePath();
      x.fillStyle = fill; x.fill();
      x.strokeStyle = '#c8a038'; x.lineWidth = 1.6; x.stroke();
    };
    for (const sg of [-1, 1]) {
      x.save(); x.translate(w / 2, 148); x.scale(sg, 1);
      leaf([[18, -82], [68, -102], [86, -68], [62, -52], [44, -60], [28, -68], [18, -82]], '#b58d2c');
      leaf([[34, -60], [92, -64], [108, -24], [78, -14], [58, -32], [42, -42], [34, -60]], '#301954');
      leaf([[48, -28], [106, -24], [102, 18], [76, 20], [60, 0], [50, -14], [48, -28]], '#be9632');
      leaf([[50, 8], [102, 22], [88, 62], [64, 54], [56, 30], [50, 18], [50, 8]], '#301954');
      leaf([[42, 42], [84, 62], [62, 92], [38, 82], [36, 62], [38, 50], [42, 42]], '#b58d2c');
      x.restore();
    }
    // Gold helm, torse and small crest above shield
    x.fillStyle = '#bd9430';
    x.beginPath(); x.ellipse(128, 68, 22, 18, 0, 0, Math.PI * 2); x.fill();
    x.fillStyle = '#301954'; x.fillRect(108, 48, 40, 6);
    x.fillStyle = '#c8a038'; x.beginPath(); x.moveTo(116, 48); x.lineTo(122, 26); x.lineTo(136, 30); x.lineTo(140, 48); x.closePath(); x.fill();
    // Shield border & quarters
    shieldPath(x, 128, 154, 114, 134); x.fillStyle = '#281447'; x.fill();
    x.lineWidth = 4.5; x.strokeStyle = '#c59d36'; x.stroke();
    x.save();
    shieldPath(x, 128, 154, 90, 106); x.clip();
    x.fillStyle = '#bf9630'; x.fillRect(75, 95, 53, 59);
    x.fillStyle = '#d4cec0'; x.fillRect(128, 95, 53, 59);
    x.fillStyle = '#d4cec0'; x.fillRect(75, 154, 53, 62);
    x.fillStyle = '#bf9630'; x.fillRect(128, 154, 53, 62);
    x.fillStyle = '#301954'; x.beginPath(); x.moveTo(128, 95); x.lineTo(181, 148); x.lineTo(181, 128); x.lineTo(148, 95); x.closePath(); x.fill();
    x.fillStyle = '#8f2c23';
    for (const [cx, cy] of [[96, 118], [112, 118], [104, 134]]) { x.fillRect(cx - 5, cy - 2, 10, 4); x.fillRect(cx - 2, cy - 5, 4, 10); }
    x.fillStyle = '#b6b1a6'; x.fillRect(122, 95, 12, 120); x.fillRect(75, 148, 106, 12);
    x.restore();
    shieldPath(x, 128, 154, 28, 34); x.fillStyle = '#1b1426'; x.fill();
    x.lineWidth = 2.5; x.strokeStyle = '#cfa740'; x.stroke();
    // Curved ribbon scroll banner
    x.fillStyle = '#281447'; x.strokeStyle = '#c59d36'; x.lineWidth = 3;
    x.beginPath();
    x.moveTo(32, 232); x.quadraticCurveTo(128, 252, 224, 232);
    x.lineTo(214, 264); x.quadraticCurveTo(128, 282, 42, 264);
    x.closePath(); x.fill(); x.stroke();
    x.fillStyle = '#d4ad46'; x.font = 'bold 19px Georgia, serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
    x.fillText('Σ  Α  Ε', 128, 256);
  });
}

/** Small white front-lawn house sign box (just north of the left lion in UW IFC photo). */
function lawnSignTex(): THREE.CanvasTexture | null {
  return makeTex(256, 128, (x, w, h) => {
    x.fillStyle = '#e5e0d5'; x.fillRect(0, 0, w, h);
    x.fillStyle = '#331c59'; x.fillRect(0, 0, w, 14);
    x.fillStyle = '#b8902e'; x.fillRect(0, 14, w, 5);
    x.strokeStyle = '#4a4640'; x.lineWidth = 4; x.strokeRect(2, 2, w - 4, h - 4);
    x.fillStyle = '#241240'; x.textAlign = 'center'; x.textBaseline = 'middle';
    x.font = 'bold 42px Georgia, serif'; x.fillText('Σ Α Ε', w / 2, 54);
    x.font = 'bold 22px sans-serif'; x.fillStyle = '#262422'; x.fillText('4506 17th Ave NE', w / 2, 96);
  });
}

/** Alpha-tested broadleaf foliage card texture matching src/world/trees.ts, optionally with pink rhododendron trusses. */
function foliageTex(withPink: boolean): THREE.CanvasTexture | null {
  return makeTex(256, 256, (x, n) => {
    const R = new Rng(withPink ? 4506 : 1925);
    x.clearRect(0, 0, n, n);
    for (let i = 0; i < 165; i++) {
      const a = R.r(0, Math.PI * 2), d = Math.sqrt(R.n()) * n * 0.42;
      const px = n / 2 + Math.cos(a) * d, py = n / 2 + Math.sin(a) * d, l = R.r(15, 26);
      const L = (withPink ? 20 : 23) + R.r(-6, 15);
      x.save(); x.translate(px, py); x.rotate(R.r(0, Math.PI * 2));
      x.fillStyle = `hsl(${(withPink ? 104 : 92) + R.r(-12, 16)},${34 + R.r(-8, 12)}%,${L}%)`;
      x.beginPath();
      x.moveTo(0, -l * 0.6); x.quadraticCurveTo(l * 0.46, -l * 0.08, 0, l * 0.6);
      x.quadraticCurveTo(-l * 0.46, -l * 0.08, 0, -l * 0.6);
      x.fill();
      x.strokeStyle = `hsla(88,38%,${L + 14}%,0.45)`; x.lineWidth = 1;
      x.beginPath(); x.moveTo(0, -l * 0.5); x.lineTo(0, l * 0.55); x.stroke();
      x.restore();
    }
    if (withPink) {
      // Rhododendron flower trusses (clusters of 5-petal rose-pink & blush blossoms)
      for (let t = 0; t < 11; t++) {
        const a = R.r(0, Math.PI * 2), d = Math.sqrt(R.n()) * n * 0.33;
        const tx = n / 2 + Math.cos(a) * d, ty = n / 2 + Math.sin(a) * d;
        for (let f = 0; f < 6; f++) {
          const fa = f * 1.05 + R.r(-0.2, 0.2), fd = f === 0 ? 0 : R.r(7, 13);
          const fx = tx + Math.cos(fa) * fd, fy = ty + Math.sin(fa) * fd, pl = R.r(6, 9);
          x.save(); x.translate(fx, fy); x.rotate(R.r(0, Math.PI * 2));
          x.fillStyle = `hsl(${336 + R.r(-8, 10)},${68 + R.r(-12, 14)}%,${62 + R.r(-10, 18)}%)`;
          for (let p = 0; p < 5; p++) {
            x.rotate(1.2566);
            x.beginPath(); x.ellipse(0, pl * 0.55, pl * 0.38, pl * 0.55, 0, 0, Math.PI * 2); x.fill();
          }
          x.fillStyle = '#f8e6ec'; x.beginPath(); x.arc(0, 0, 2, 0, Math.PI * 2); x.fill();
          x.restore();
        }
      }
    }
  });
}

/** Small courtyard wall letters ("ΣΑΕ") painted in muted gold-cream beside the crest. */
function courtLettersTex(): THREE.CanvasTexture | null {
  return makeTex(256, 96, (x, w, h) => {
    x.clearRect(0, 0, w, h);
    x.font = 'bold 72px Georgia, serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
    x.fillStyle = '#d8c89e'; x.fillText('Σ Α Ε', w / 2, h / 2 + 2);
  });
}

/** Custom-painted 4x8 ft SAE dye (beer die) tabletop: purple/gold field, midline, crest & 4 corner cup rings. */
function dyeTableTex(): THREE.CanvasTexture | null {
  return makeTex(512, 1024, (x, w, h) => {
    // Rich royal-purple sealed plywood base with subtle diagonal racing stripes
    x.fillStyle = '#2b1650'; x.fillRect(0, 0, w, h);
    x.save();
    x.fillStyle = '#361d63';
    for (let i = -h; i < w + h; i += 140) {
      x.beginPath(); x.moveTo(i, 0); x.lineTo(i + 58, 0); x.lineTo(i + 58 - h * 0.35, h); x.lineTo(i - h * 0.35, h); x.closePath(); x.fill();
    }
    x.restore();
    // Subtle dark wood-edge vignette
    const vg = x.createRadialGradient(w / 2, h / 2, 120, w / 2, h / 2, 580);
    vg.addColorStop(0, 'rgba(255,230,170,0.06)');
    vg.addColorStop(1, 'rgba(10,4,20,0.34)');
    x.fillStyle = vg; x.fillRect(0, 0, w, h);
    // Double gold and cream outer border
    x.strokeStyle = '#d6ae42'; x.lineWidth = 18; x.strokeRect(20, 20, w - 40, h - 40);
    x.strokeStyle = '#f0ece1'; x.lineWidth = 5; x.strokeRect(38, 38, w - 76, h - 76);
    // Center dividing line (classic dye-table midline)
    x.fillStyle = '#f0ece1'; x.fillRect(38, h / 2 - 5, w - 76, 10);
    x.fillStyle = '#d6ae42'; x.fillRect(38, h / 2 - 14, w - 76, 4); x.fillRect(38, h / 2 + 10, w - 76, 4);
    // Center medallion with bold Σ Α Ε and 4506
    x.beginPath(); x.arc(w / 2, h / 2, 126, 0, Math.PI * 2);
    x.fillStyle = '#200f3d'; x.fill();
    x.lineWidth = 10; x.strokeStyle = '#d6ae42'; x.stroke();
    x.beginPath(); x.arc(w / 2, h / 2, 108, 0, Math.PI * 2);
    x.lineWidth = 3; x.strokeStyle = '#f0ece1'; x.stroke();
    x.fillStyle = '#e5c158'; x.textAlign = 'center'; x.textBaseline = 'middle';
    x.font = 'bold 64px Georgia, serif'; x.fillText('Σ Α Ε', w / 2, h / 2 - 8);
    x.fillStyle = '#f0ece1'; x.font = 'bold 22px sans-serif'; x.fillText('4506 · EST. 1906', w / 2, h / 2 + 48);
    // End-zone diamond accents & "DYE" wordmarks (oriented toward each team)
    for (const [cy, rot] of [[210, 0], [h - 210, Math.PI]] as const) {
      x.save(); x.translate(w / 2, cy); x.rotate(rot);
      x.strokeStyle = 'rgba(214,174,66,0.65)'; x.lineWidth = 4;
      x.beginPath(); x.moveTo(0, -48); x.lineTo(96, 0); x.lineTo(0, 48); x.lineTo(-96, 0); x.closePath(); x.stroke();
      x.fillStyle = 'rgba(240,236,225,0.88)'; x.font = 'bold 20px Georgia, serif';
      x.textAlign = 'center'; x.textBaseline = 'middle';
      x.fillText('WA ALPHA', 0, 1);
      x.restore();
    }
    // Four corner cup target rings (matches the 4 red party cups)
    for (const cx of [78, w - 78]) for (const cy of [82, h - 82]) {
      x.beginPath(); x.arc(cx, cy, 34, 0, Math.PI * 2);
      x.fillStyle = 'rgba(214,174,66,0.16)'; x.fill();
      x.lineWidth = 5; x.strokeStyle = '#d6ae42'; x.stroke();
      x.beginPath(); x.arc(cx, cy, 24, 0, Math.PI * 2);
      x.lineWidth = 2.5; x.strokeStyle = '#f0ece1'; x.stroke();
    }
  });
}

/** Front facade banner for the upper-deck DJ booth (dark matte cloth with gold/purple equalizer & ΣΑΕ). */
function djFacadeTex(): THREE.CanvasTexture | null {
  return makeTex(512, 256, (x, w, h) => {
    x.fillStyle = '#14121c'; x.fillRect(0, 0, w, h);
    x.strokeStyle = '#5a3899'; x.lineWidth = 8; x.strokeRect(10, 10, w - 20, h - 20);
    // Subtle stylized equalizer bars along the bottom
    const bars = [3, 6, 9, 5, 11, 8, 13, 10, 7, 12, 14, 9, 6, 11, 8, 13, 7, 10, 5, 4];
    const bw = (w - 80) / bars.length;
    bars.forEach((v, i) => {
      const bh = v * 7.5, bx = 40 + i * bw + 3;
      const gr = x.createLinearGradient(0, h - 24 - bh, 0, h - 24);
      gr.addColorStop(0, i % 3 === 0 ? '#22d3ee' : '#e5a823');
      gr.addColorStop(1, '#5b2d9e');
      x.fillStyle = gr; x.fillRect(bx, h - 24 - bh, bw - 6, bh);
    });
    x.fillStyle = '#e5a823'; x.font = 'bold 66px Georgia, serif';
    x.textAlign = 'center'; x.textBaseline = 'middle';
    x.fillText('Σ Α Ε', w / 2, 82);
  });
}

/** Glowing dual-deck waveform screen for the DJ's laptop. */
function djScreenTex(): THREE.CanvasTexture | null {
  return makeTex(256, 160, (x, w, h) => {
    x.fillStyle = '#0e111a'; x.fillRect(0, 0, w, h);
    const R = new Rng(128);
    for (const [cy, col] of [[38, '#22d3ee'], [76, '#f59e0b']] as const) {
      x.fillStyle = col;
      for (let i = 10; i < w - 10; i += 4) {
        const amp = 4 + R.n() * 14;
        x.fillRect(i, cy - amp, 2.5, amp * 2);
      }
    }
    x.fillStyle = '#ffffff'; x.fillRect(w / 2 - 1, 14, 2, 82);
    for (const [cx, col] of [[68, '#22d3ee'], [188, '#a855f7']] as const) {
      x.strokeStyle = col; x.lineWidth = 5;
      x.beginPath(); x.arc(cx, 128, 20, 0, Math.PI * 2); x.stroke();
    }
  });
}

/**
 * Sculpts one seated antique-gold SAE lion in local coordinates:
 * base of plinth at y = 0, facing +z, ~1.48 m tall (matching the 4506 17th Ave NE pair).
 * The mane is a continuously displaced mesh with dark-bronze patina baked into the lock grooves.
 */
function buildLionGeo(tailSide: 1 | -1): THREE.BufferGeometry {
  const k = new Kit();
  const hi = { c: '#b89542', m: 0.72, g: 0.36 };
  const md = { c: '#9b7b32', m: 0.68, g: 0.42 };
  const dk = { c: '#634b1b', m: 0.60, g: 0.54 };
  const pl = { c: '#8f712d', m: 0.62, g: 0.48 };

  // Single weathered gold-painted rectangular plinth
  k.rbox(0.64, 0.10, 1.06, 0.018, { p: [0, 0.05, 0], ...pl });

  // Seated rump, pelvis and smoothly blended upright muscular torso
  k.sph(0.25, { p: [0, 0.27, -0.26], s: [0.96, 0.84, 1.00], ...md }, 14);
  k.sph(0.23, { p: [0, 0.44, -0.17], r: [0.52, 0, 0], s: [0.92, 1.25, 0.96], ...md }, 14);
  k.sph(0.24, { p: [0, 0.63, -0.06], r: [0.44, 0, 0], s: [0.92, 1.22, 0.94], ...md }, 14);
  k.sph(0.27, { p: [0, 0.83, 0.07], r: [0.24, 0, 0], s: [0.98, 1.12, 0.98], ...hi }, 14);
  k.sph(0.18, { p: [0, 0.40, 0.00], r: [0.58, 0, 0], s: [0.80, 1.15, 0.72], ...dk }, 10);

  // Folded hind haunches (tucked smoothly into the flank), shins and hind paws
  for (const sg of [-1, 1]) {
    k.sph(0.185, { p: [sg * 0.155, 0.30, -0.20], r: [-0.42, sg * 0.08, sg * 0.08], s: [0.64, 1.18, 1.18], ...md }, 12);
    k.sph(0.135, { p: [sg * 0.175, 0.25, -0.10], r: [0.2, 0, 0], s: [0.62, 0.92, 1.15], ...hi }, 10);
    k.cyl(0.082, 0.068, 0.32, { p: [sg * 0.175, 0.16, -0.04], r: [1.42, 0, 0], ...md }, 10);
    k.sph(0.078, { p: [sg * 0.175, 0.145, 0.10], s: [0.92, 0.56, 1.22], ...md }, 10);
    // Tapered muscular front legs angled slightly forward
    k.sph(0.135, { p: [sg * 0.16, 0.69, 0.16], r: [-0.15, 0, 0], s: [0.80, 1.22, 0.95], ...md }, 12);
    k.cyl(0.102, 0.082, 0.34, { p: [sg * 0.152, 0.51, 0.21], r: [-0.20, 0, 0], ...hi }, 12);
    k.cyl(0.082, 0.068, 0.28, { p: [sg * 0.150, 0.27, 0.26], r: [-0.12, 0, 0], ...md }, 12);
    k.sph(0.074, { p: [sg * 0.150, 0.20, 0.275], s: [0.92, 0.85, 1.05], ...md }, 10);
    // Broad sculpted front paw + 4 toes
    k.sph(0.094, { p: [sg * 0.150, 0.148, 0.345], s: [1.04, 0.58, 1.26], ...hi }, 10);
    for (let ti = 0; ti < 4; ti++) {
      const tx = sg * 0.150 + (ti - 1.5) * 0.042;
      const tz = 0.435 - Math.abs(ti - 1.5) * 0.014;
      k.sph(0.028, { p: [tx, 0.132, tz], s: [0.82, 0.78, 1.28], ...hi }, 8);
    }
  }

  // Curled tail resting along the plinth beside the haunch
  const tailPts: [number, number, number][] = [
    [0, 0.17, -0.45], [tailSide * 0.15, 0.135, -0.44], [tailSide * 0.25, 0.13, -0.32],
    [tailSide * 0.26, 0.13, -0.12], [tailSide * 0.24, 0.135, 0.07], [tailSide * 0.20, 0.145, 0.19],
  ];
  k.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(tailPts.map(p => new THREE.Vector3(...p))), 16, 0.028, 7, false), md);
  k.sph(0.044, { p: [tailSide * 0.19, 0.15, 0.22], s: [0.85, 0.72, 1.45], ...hi }, 8);

  // Continuously sculpted flowing mane with wavy vertical locks & crevice patina
  {
    const mg = new THREE.SphereGeometry(1, 36, 26);
    const pos = mg.attributes.position as THREE.BufferAttribute;
    const cols = new Float32Array(pos.count * 3);
    const aks = new Float32Array(pos.count * 3);
    const cDk = new THREE.Color('#4f3a12'), cMd = new THREE.Color('#9a7a31'), cHi = new THREE.Color('#c6a34c'), tmp = new THREE.Color();
    for (let i = 0; i < pos.count; i++) {
      const ux = pos.getX(i), uy = pos.getY(i), uz = pos.getZ(i);
      const v = (uy + 1) * 0.5; // 0 = bottom of chest/shoulder ruff, 1 = crown
      const phi = Math.atan2(ux, uz);
      // Flowing wavy locks sweeping slightly back and cascading in soft overlapping tiers
      const sway = Math.sin(v * 6.2 + Math.abs(phi) * 1.4) * 0.65;
      const w1 = Math.sin(phi * 12 + sway);
      const w2 = Math.sin(phi * 20 - v * 5.0 + 0.7);
      const tier = Math.sin(v * 18.0 + Math.cos(phi * 6) * 1.1);
      const ridge = THREE.MathUtils.clamp(0.5 + 0.28 * w1 + 0.14 * w2 + 0.12 * tier, 0, 1);
      const poleFade = Math.sin(Math.min(1, Math.max(0.02, v)) * Math.PI);
      // Silhouette: broad over shoulders/cheeks, domed crown, tapered bib down the front chest
      const front = Math.max(0, uz);
      const rx = 0.285 * (0.76 + 0.34 * Math.sin(v * Math.PI * 0.88)) * (1 - 0.18 * Math.pow(1 - v, 2));
      const rz = 0.295 * (0.78 + 0.30 * Math.sin(v * Math.PI * 0.85));
      let y = 1.03 + uy * 0.42 - front * (1 - v) * 0.14 + (1 - front) * (1 - v) * 0.08;
      // Carve a soft recess where the face emerges on the upper front
      const fx = ux / 0.58, fy = (y - 1.18) / 0.19;
      const faceMask = uz > 0.25 ? Math.max(0, 1 - (fx * fx + fy * fy)) : 0;
      const disp = (1 + (ridge - 0.48) * 0.20 * poleFade) * (1 - 0.30 * faceMask);
      const x = ux * rx * disp;
      const z = 0.11 + uz * rz * disp + (v - 0.5) * 0.05;
      if (v > 0.88) y += (ridge - 0.5) * 0.03 * (1 - v) * 5;
      pos.setXYZ(i, x, y, z);
      const shade = THREE.MathUtils.clamp(ridge * (0.78 + 0.28 * v) - faceMask * 0.25, 0, 1);
      if (shade < 0.5) tmp.copy(cDk).lerp(cMd, shade * 2);
      else tmp.copy(cMd).lerp(cHi, (shade - 0.5) * 2);
      cols.set([tmp.r, tmp.g, tmp.b], i * 3);
      aks.set([0.56 - 0.22 * shade, 0.60 + 0.15 * shade, 0], i * 3);
    }
    mg.setAttribute('color', new THREE.BufferAttribute(cols, 3));
    mg.setAttribute('aK', new THREE.BufferAttribute(aks, 3));
    mg.computeVertexNormals();
    const ni = mg.toNonIndexed();
    const r = new THREE.BufferGeometry();
    r.setAttribute('position', ni.attributes.position);
    r.setAttribute('normal', ni.attributes.normal);
    r.setAttribute('color', ni.attributes.color);
    r.setAttribute('aK', ni.attributes.aK);
    k.parts.push(r);
  }
  // Subtle sculpted crown crest framing the forehead
  for (const sg of [-1, 1]) {
    k.sph(0.088, { p: [sg * 0.095, 1.385, 0.17], r: [-0.35, sg * 0.2, -sg * 0.28], s: [0.88, 0.72, 1.35], ...hi }, 10);
  }

  // Noble, stern classical lion head facing +z
  k.sph(0.175, { p: [0, 1.20, 0.24], s: [0.92, 0.98, 1.06], ...md }, 14);
  k.rbox(0.20, 0.14, 0.16, 0.055, { p: [0, 1.23, 0.29], r: [0.12, 0, 0], ...hi });
  for (const sg of [-1, 1]) {
    // Tucked rounded ears nestled into the upper mane
    k.sph(0.052, { p: [sg * 0.165, 1.33, 0.20], r: [0, sg * 0.35, -sg * 0.2], s: [0.82, 0.90, 0.48], ...md }, 8);
    // Stern brow ridge (inner brow slightly lower than outer brow)
    k.rbox(0.105, 0.042, 0.09, 0.018, { p: [sg * 0.068, 1.248, 0.375], r: [0.18, -sg * 0.22, sg * 0.20], ...hi });
    // Deep-set eye socket and subtle almond eye
    k.sph(0.040, { p: [sg * 0.072, 1.212, 0.378], s: [1.05, 0.62, 0.58], ...dk }, 8);
    k.sph(0.022, { p: [sg * 0.070, 1.212, 0.394], s: [1.1, 0.75, 0.7], ...hi }, 8);
    // Sculpted angular cheekbone & squared whisker pad
    k.sph(0.068, { p: [sg * 0.102, 1.158, 0.335], r: [0.2, sg * 0.25, 0], s: [0.68, 0.85, 1.12], ...md }, 8);
    k.rbox(0.088, 0.082, 0.135, 0.032, { p: [sg * 0.046, 1.122, 0.425], r: [0.08, sg * 0.10, 0], ...hi });
  }
  // Straight proud nasal bridge, broad nose leather, mouth seam and firm squared chin
  k.rbox(0.092, 0.095, 0.21, 0.030, { p: [0, 1.188, 0.395], r: [0.30, 0, 0], ...hi });
  k.rbox(0.086, 0.048, 0.055, 0.018, { p: [0, 1.162, 0.482], r: [0.25, 0, 0], ...dk });
  k.rbox(0.115, 0.022, 0.095, 0.008, { p: [0, 1.084, 0.425], ...dk });
  k.rbox(0.108, 0.062, 0.145, 0.024, { p: [0, 1.055, 0.400], ...md });

  return k.geo();
}

/** Builds the complete SAE fraternity house, grounds, colliders and extra meshes. */
export function buildSae(T: Terrain): { g: Geo; col: Col; extra: THREE.Object3D[] } {
  const g = new Geo(OX, OZ);
  const col = new Col();
  const k = new Kit(); // local (x=e, y=worldY, z=t)
  const extra: THREE.Object3D[] = [];
  const localGroup = new THREE.Group();
  localGroup.position.set(OX, 0, OZ);
  localGroup.rotation.y = YAW;
  localGroup.matrixAutoUpdate = false;
  localGroup.updateMatrix();

  const tat = (t: number, e: number) => { const [x, z] = toW(t, e); return T.at(x, z); };
  const lbox = (t0: number, t1: number, e0: number, e1: number, y0: number, y1: number, bottom = false) => {
    const [x, z] = toW((t0 + t1) / 2, (e0 + e1) / 2);
    g.box(x, y0, z, t1 - t0, y1 - y0, e1 - e0, UX, UZ, bottom);
  };
  const cbox = (t0: number, t1: number, e0: number, e1: number, y0: number, y1: number) => {
    const [x, z] = toW((t0 + t1) / 2, (e0 + e1) / 2);
    col.box(x, y0, z, t1 - t0, y1 - y0, e1 - e0, UX, UZ);
  };
  const cwall = (t0: number, e0: number, t1: number, e1: number, y0: number, y1: number) => {
    const a = toW(t0, e0), b = toW(t1, e1);
    col.wall(a[0], a[1], b[0], b[1], y0, y1);
  };
  const roofQuad = (a: [number, number, number], b: [number, number, number], c: [number, number, number], d: [number, number, number], collide = true) => {
    const A = toV(...a), B = toV(...b), C = toV(...c), D = toV(...d);
    const e1 = [B[0] - A[0], B[1] - A[1], B[2] - A[2]], e2 = [D[0] - A[0], D[1] - A[1], D[2] - A[2]];
    let nx = e1[1] * e2[2] - e1[2] * e2[1], ny = e1[2] * e2[0] - e1[0] * e2[2], nz = e1[0] * e2[1] - e1[1] * e2[0];
    if (ny < 0) { nx = -nx; ny = -ny; nz = -nz; }
    const nl = Math.hypot(nx, ny, nz) || 1;
    const u = Math.hypot(e1[0], e1[1], e1[2]), v = Math.hypot(e2[0], e2[1], e2[2]);
    g.quad(A, B, C, D, [nx / nl, ny / nl, nz / nl], [0, 0, u, 0, u, v, 0, v]);
    if (collide) col.quad(A, B, C, D);
  };
  const flatRect = (t0: number, t1: number, e0: number, e1: number, y: number, up = 1, collide = false) => {
    const A = toV(t0, e0, y), B = toV(t1, e0, y), C = toV(t1, e1, y), D = toV(t0, e1, y);
    const wt = t1 - t0, we = e1 - e0;
    g.quad(A, B, C, D, [0, up, 0], [0, 0, wt, 0, wt, we, 0, we]);
    if (collide) col.quad(A, B, C, D);
  };
  const decal = (tex: THREE.CanvasTexture | null, w: number, h: number, e: number, y: number, t: number, ry: number, opts: { bump?: number; rough?: number; alpha?: boolean } = {}) => {
    if (!tex) return;
    const mat = new THREE.MeshStandardMaterial({
      map: tex,
      roughness: opts.rough ?? 0.85,
      metalness: 0.05,
      ...(opts.bump ? { bumpMap: tex, bumpScale: opts.bump } : {}),
      ...(opts.alpha ? { transparent: true, alphaTest: 0.12 } : {}),
      polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1,
    });
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
    m.position.set(e, y, t);
    m.rotation.y = ry;
    m.receiveShadow = true;
    m.matrixAutoUpdate = false;
    m.updateMatrix();
    localGroup.add(m);
  };
  /** Adds a parapeted gable with flat kneeler shoulders, cast-stone coping, upper stringcourse and slit vent. */
  const gableCoping = (w: Wall, s0: number, s1: number, shW: number, ySh: number, yPk: number, thick: number, withVent: boolean) => {
    const mid = (s0 + s1) / 2;
    const back = new Wall(g, w.t0 + w.st * w.L - w.nt * thick, w.e0 + w.se * w.L - w.ne * thick, w.t0 - w.nt * thick, w.e0 - w.ne * thick, w.base);
    // Inner/back face of the parapet above the roof slope
    const bs0 = w.L - s1, bs1 = w.L - s0, bmid = (bs0 + bs1) / 2;
    g.set(P('brickold'), BRICK_25);
    back.face([[bs0, ySh - 0.5], [bs1, ySh - 0.5], [bs1, ySh], [bs1 - shW, ySh], [bmid, yPk], [bs0 + shW, ySh], [bs0, ySh]], [], 0);
    // Side edges of parapet and cast-stone coping along shoulders & rakes
    g.set(P('concrete'), STONE);
    const oMid = -thick / 2 + 0.02, cpD = thick + 0.14;
    w.bar(s0 + shW / 2 - 0.02, ySh, shW + 0.10, 0.16, oMid, cpD);
    w.bar(s1 - shW / 2 + 0.02, ySh, shW + 0.10, 0.16, oMid, cpD);
    for (const [a, b] of [[[s0 + shW - 0.03, ySh + 0.06], [mid, yPk + 0.08]], [[s1 - shW + 0.03, ySh + 0.06], [mid, yPk + 0.08]]] as const) {
      const p0 = w.p(a[0], a[1], oMid), p1 = w.p(b[0], b[1], oMid);
      g.beam(p0, p1, 0.22);
      // Wider flat coping cap spanning the full parapet thickness
      const p0b = w.p(a[0], a[1] + 0.05, -thick - 0.04), p1b = w.p(b[0], b[1] + 0.05, -thick - 0.04);
      const p0f = w.p(a[0], a[1] + 0.05, 0.08), p1f = w.p(b[0], b[1] + 0.05, 0.08);
      const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
      const sg = b[0] > a[0] ? -1 : 1;
      const ds = (b[1] - a[1]) / len * sg, dy = Math.abs(b[0] - a[0]) / len;
      g.quad(p0f, p1f, p1b, p0b, [w.wux * ds, dy, w.wuz * ds], [0, 0, len, 0, len, cpD, 0, cpD]);
    }
    if (withVent) {
      const yBand = ySh + (yPk - ySh) * 0.49;
      const frac = (yPk - yBand) / (yPk - ySh);
      const bw = (s1 - s0 - 2 * shW) * frac;
      g.set(P('concrete'), STONE);
      w.bar(mid, yBand, bw, 0.16, 0.04, 0.10);
      // Narrow vertical cast-stone-framed slit vent near apex
      const vy = yBand + 0.24, vh = Math.min(1.05, (yPk - yBand) * 0.56);
      w.bar(mid, vy, 0.46, vh, 0.035, 0.09);
      g.set(P('metal'), [32, 34, 36]);
      w.bar(mid, vy + 0.10, 0.18, vh - 0.20, 0.06, 0.06);
      g.set(P('concrete'), STONE_D);
      for (let i = 1; i <= 3; i++) w.bar(mid, vy + 0.10 + (vh - 0.20) * i / 4, 0.20, 0.035, 0.075, 0.05);
    }
  };
  /** Metal perimeter railing along a line in local (t, e) coords. */
  const railing = (t0: number, e0: number, t1: number, e1: number, y0: number, h = 0.96, colC: V3 = FRAME) => {
    const L = Math.hypot(t1 - t0, e1 - e0), np = Math.max(2, Math.round(L / 1.4));
    g.set(P('metal'), colC);
    g.beam(toV(t0, e0, y0 + h), toV(t1, e1, y0 + h), 0.05);
    g.beam(toV(t0, e0, y0 + 0.12), toV(t1, e1, y0 + 0.12), 0.035);
    for (let i = 0; i <= np; i++) {
      const f = i / np, [x, z] = toW(t0 + (t1 - t0) * f, e0 + (e1 - e0) * f);
      g.box(x, y0, z, 0.05, h, 0.05, UX, UZ);
    }
    const nb = Math.max(2, Math.round(L / 0.24));
    for (let i = 1; i < nb; i++) {
      const f = i / nb, [x, z] = toW(t0 + (t1 - t0) * f, e0 + (e1 - e0) * f);
      g.box(x, y0 + 0.12, z, 0.022, h - 0.12, 0.022, UX, UZ);
    }
    cwall(t0, e0, t1, e1, y0, y0 + h);
  };
  /** Brick wall-dormer breaking a pitched roof eave. */
  const wallDormer = (tc: number, eFront: number, eBack: number, dirE: -1 | 1, yEave: number, width = 2.18) => {
    const hw = width / 2, sh = 0.28, ySh = yEave + 1.05, yPk = yEave + 2.28;
    const tA = dirE < 0 ? tc - hw : tc + hw, tB = dirE < 0 ? tc + hw : tc - hw;
    const w = new Wall(g, tA, eFront, tB, eFront);
    const out: Pt[] = [[0, yEave - 0.9], [width, yEave - 0.9], [width, ySh], [width - sh, ySh], [hw, yPk], [sh, ySh], [0, ySh]];
    w.build(out, P('brickold'), BRICK_25, [
      { s: hw, w: 1.06, y0: yEave - 0.68, y1: yEave + 0.92, cols: 1, rows: 3, style: 'plain' },
    ], 0, 0.18);
    // Dark lintel & stone coping
    g.set(P('concrete'), HOOD_D);
    w.bar(hw, yEave + 0.92, 1.24, 0.10, 0.04, 0.10);
    gableCoping(w, 0, width, sh, ySh, yPk, 0.28, false);
    // Side cheeks and pitched slate dormer roof running back into the main roof
    const e0 = Math.min(eFront, eBack), e1 = Math.max(eFront, eBack);
    g.set(P('brickold'), BRICK_25);
    lbox(tc - hw + 0.06, tc - hw + 0.26, e0, e1, yEave - 0.1, ySh - 0.18);
    lbox(tc + hw - 0.26, tc + hw - 0.06, e0, e1, yEave - 0.1, ySh - 0.18);
    g.set(P('shingle'), SLATE);
    const eR = eFront - dirE * 0.22;
    roofQuad([tc - hw + sh * 0.6, eR, ySh - 0.12], [tc - hw + sh * 0.6, eBack, ySh - 0.12], [tc, eBack, yPk - 0.18], [tc, eR, yPk - 0.18], false);
    roofQuad([tc + hw - sh * 0.6, eR, ySh - 0.12], [tc + hw - sh * 0.6, eBack, ySh - 0.12], [tc, eBack, yPk - 0.18], [tc, eR, yPk - 0.18], false);
  };
  /** Dark smooth downspout with hopper head. */
  const downspout = (t: number, e: number, y0: number, y1: number) => {
    g.set(P('concrete'), FRAME);
    lbox(t - 0.055, t + 0.055, e - 0.055, e + 0.055, y0, y1);
    lbox(t - 0.13, t + 0.13, e - 0.11, e + 0.11, y1 - 0.28, y1, true);
  };

  // =========================================================================
  // 1. 1925 MAIN HOUSE: WEST (FRONT, 17th Ave NE) FACADE
  // =========================================================================
  const T_NG = 8.30, T_SG = 16.00, T_END = WL; // 24.35 m
  const E_REC = 0.75; // center section recessed 0.75 m east of the two flanking gables

  // Bay 1: North front gable wing (t = 0..8.30, e = 0.00), 3 window columns
  {
    const w = new Wall(g, 0, 0, T_NG, 0);
    w.build(rectCCW(0, T_NG, Y_SKIRT, Y_BASE), P('concrete'), FOUND, []);
    const out: Pt[] = [[0, Y_BASE], [T_NG, Y_BASE], [T_NG, Y_SHLD], [T_NG - 0.55, Y_SHLD], [T_NG / 2, Y_PEAK], [0.55, Y_SHLD], [0, Y_SHLD]];
    const cols = [1.72, 4.15, 6.58];
    const wins: Win[] = [];
    for (const s of cols) {
      wins.push({ s, w: 1.56, y0: 74.55, y1: 77.05, cols: 2, rows: 3, transom: 76.22, style: 'quoin', stoneMullion: true });
      wins.push({ s, w: 1.56, y0: 78.32, y1: 80.22, cols: 2, rows: 3, style: 'quoin', stoneMullion: true });
    }
    wins.push({ s: cols[0], w: 0.98, y0: 81.28, y1: 82.92, cols: 1, rows: 3, style: 'hood' });
    wins.push({ s: cols[1], w: 1.04, y0: 81.28, y1: 82.92, cols: 1, rows: 3, style: 'ornate' });
    wins.push({ s: cols[2], w: 0.98, y0: 81.28, y1: 82.92, cols: 1, rows: 3, style: 'hood' });
    w.build(out, P('brickold'), BRICK_25, wins);
    gableCoping(w, 0, T_NG, 0.55, Y_SHLD, Y_PEAK, 0.36, true);
    // Return wall from e=0 back to recessed center e=0.75 at t=T_NG (facing south)
    const ret = new Wall(g, T_NG, 0, T_NG, E_REC);
    ret.build(rectCCW(0, E_REC, Y_SKIRT, Y_BASE), P('concrete'), FOUND, []);
    ret.build(rectCCW(0, E_REC, Y_BASE, Y_EAVE_W), P('brickold'), BRICK_25, []);
  }

  // Bay 4: South front gable wing (t = 16.00..24.35, e = 0.00), 2 window columns + twin 3rd-floor window
  {
    const W = T_END - T_SG; // 8.35 m
    const w = new Wall(g, T_SG, 0, T_END, 0);
    const sA = 2.55, sB = 5.75;
    // Exposed dark charcoal-grey basement wall with 2 low horizontal windows
    w.build(rectCCW(0, W, Y_SKIRT, Y_BASE), P('concrete'), FOUND, [
      { s: sA, w: 1.65, y0: 73.06, y1: 73.80, cols: 2, rows: 1, style: 'basement' },
      { s: sB, w: 1.65, y0: 73.02, y1: 73.78, cols: 2, rows: 1, style: 'basement' },
    ]);
    const out: Pt[] = [[0, Y_BASE], [W, Y_BASE], [W, Y_SHLD], [W - 0.55, Y_SHLD], [W / 2, Y_PEAK], [0.55, Y_SHLD], [0, Y_SHLD]];
    const wins: Win[] = [
      { s: sA, w: 1.98, y0: 74.48, y1: 77.12, cols: 2, rows: 3, transom: 76.26, style: 'quoin', stoneMullion: true, lit: true },
      { s: sB, w: 1.98, y0: 74.48, y1: 77.12, cols: 2, rows: 3, transom: 76.26, style: 'quoin', stoneMullion: true },
      { s: sA, w: 1.96, y0: 78.32, y1: 80.22, cols: 2, rows: 3, style: 'quoin', stoneMullion: true },
      { s: sB, w: 1.96, y0: 78.32, y1: 80.22, cols: 2, rows: 3, style: 'quoin', stoneMullion: true },
      // Twin 3rd-floor windows separated by a brick pier beneath one continuous Tudor label mold
      { s: W / 2 - 0.92, w: 1.18, y0: 81.28, y1: 83.00, cols: 1, rows: 3, style: 'plain' },
      { s: W / 2 + 0.92, w: 1.18, y0: 81.28, y1: 83.00, cols: 1, rows: 3, style: 'plain' },
    ];
    w.build(out, P('brickold'), BRICK_25, wins);
    // Continuous dark weathered Tudor label-mold lintel with drop ends over the twin 3rd-floor windows
    g.set(P('concrete'), HOOD_D);
    w.bar(W / 2, 83.02, 3.38, 0.14, 0.055, 0.14);
    for (const sg of [-1, 1]) w.bar(W / 2 + sg * 1.63, 82.82, 0.12, 0.22, 0.05, 0.13);
    g.set(P('concrete'), STONE_D);
    w.bar(W / 2, 81.18, 3.22, 0.10, 0.03, 0.13);
    gableCoping(w, 0, W, 0.55, Y_SHLD, Y_PEAK, 0.36, true);
    // Return wall from e=0.75 to e=0 at t=T_SG (facing north)
    const ret = new Wall(g, T_SG, E_REC, T_SG, 0);
    ret.build(rectCCW(0, E_REC, Y_SKIRT, Y_BASE), P('concrete'), FOUND, []);
    ret.build(rectCCW(0, E_REC, Y_BASE, Y_EAVE_W), P('brickold'), BRICK_25, []);
    // Small stone-capped brick finial/stack at the SW gable shoulder (visible in front photos)
    g.set(P('brickold'), BRICK_25);
    lbox(T_END - 0.48, T_END + 0.02, 0.04, 0.54, Y_SHLD, Y_SHLD + 1.12);
    g.set(P('concrete'), STONE_D);
    lbox(T_END - 0.54, T_END + 0.08, -0.02, 0.60, Y_SHLD + 1.12, Y_SHLD + 1.28, true);
  }

  // Bays 2 & 3: Recessed center wall (t = 8.30..16.00, e = 0.75)
  const T_DOOR = 13.92, T_BAY = 10.40;
  {
    const W = T_SG - T_NG; // 7.70 m
    const w = new Wall(g, T_NG, E_REC, T_SG, E_REC);
    const sd = T_DOOR - T_NG; // 5.62
    const outerArch = archCW(sd, 0.92, Y_F1, 76.10, 0.88, 12);
    // Foundation & main brick wall (cut out outer portal arch, 2nd-floor window, and lower parts of dormer windows)
    w.build(rectCCW(0, W, Y_SKIRT, Y_BASE), P('concrete'), FOUND, []);
    const win2: Win = { s: sd, w: 1.78, y0: 78.32, y1: 80.22, cols: 2, rows: 3, style: 'quoin', stoneMullion: true };
    const w2Hole = rectCW(win2.s - win2.w / 2, win2.s + win2.w / 2, win2.y0, win2.y1);
    g.set(P('brickold'), BRICK_25);
    // Stop main center wall at y = Y_EAVE_C - 0.9 under the two dormers so dormer windows are never blocked.
    const d1 = T_BAY - T_NG, d2 = sd, dhw = 1.09;
    const out: Pt[] = [
      [0, Y_BASE], [W, Y_BASE], [W, Y_EAVE_C],
      [d2 + dhw, Y_EAVE_C], [d2 + dhw, Y_EAVE_C - 0.9], [d2 - dhw, Y_EAVE_C - 0.9], [d2 - dhw, Y_EAVE_C],
      [d1 + dhw, Y_EAVE_C], [d1 + dhw, Y_EAVE_C - 0.9], [d1 - dhw, Y_EAVE_C - 0.9], [d1 - dhw, Y_EAVE_C],
      [0, Y_EAVE_C],
    ];
    w.face(out, [outerArch, w2Hole], 0);
    // Build the 2nd-floor window details inside w2Hole
    w.build(rectCCW(win2.s - 0.94, win2.s + 0.94, win2.y0 - 0.04, win2.y1 + 0.04), P('concrete'), STONE, [win2], 0.002, 0.20);

    // Tudor/round-arched cast-stone main entrance portal with 3 receding orders & carved crest
    const pHW = 1.24, pTop = 77.22;
    g.set(P('concrete'), STONE);
    w.face(rectCCW(sd - pHW, sd + pHW, Y_F1 - 0.16, pTop), [outerArch], 0.12);
    w.band(rectCW(sd - pHW, sd + pHW, Y_F1 - 0.16, pTop), -0.02, 0.12, -1, true);
    // Quoined side blocks along the portal jambs
    for (const sg of [-1, 1]) {
      for (let q = 0; q < 5; q++) {
        if (q % 2 === 1) continue;
        w.bar(sd + sg * (pHW + 0.06), Y_F1 + 0.25 + q * 0.54, 0.12, 0.30, 0.05, 0.12);
      }
    }
    // Stepped square hood mold + raised center frame for the SAE coat-of-arms
    g.set(P('concrete'), STONE_D);
    w.bar(sd, pTop, pHW * 2 + 0.18, 0.13, 0.10, 0.22);
    for (const sg of [-1, 1]) w.bar(sd + sg * (pHW + 0.04), pTop - 0.24, 0.10, 0.26, 0.09, 0.20);
    // Three receding moulded arch orders
    for (let r = 0; r < 3; r++) {
      const ar = archCW(sd, 0.92 - r * 0.09, Y_F1, 76.10 + r * 0.01, 0.88 - r * 0.08, 12);
      const oF = 0.12 - r * 0.18, oB = oF - 0.18;
      g.set(P('concrete'), r % 2 ? STONE_D : STONE);
      w.band(ar, oB, oF, 1);
      if (r < 2) w.archTrim(archCW(sd, 0.92 - (r + 1) * 0.09, Y_F1, 76.11 + r * 0.01, 0.88 - (r + 1) * 0.08, 12), 0.095, oB - 0.01, oB + 0.01);
    }
    // Raised rectangular stone crest surround + 3D beveled shield backing
    g.set(P('concrete'), STONE);
    w.bar(sd, 77.04, 1.24, 1.04, 0.10, 0.22);
    g.set(P('concrete'), STONE_D);
    w.bar(sd, 78.06, 1.38, 0.12, 0.12, 0.26);
    for (const sg of [-1, 1]) w.bar(sd + sg * 0.62, 77.04, 0.11, 1.04, 0.13, 0.24);
    decal(stoneCrestTex(), 1.08, 0.96, E_REC - 0.22, 77.56, T_DOOR, -Math.PI / 2, { bump: 0.08, rough: 0.88 });

    // Heavy arched dark-brown wood front door recessed inside the portal
    g.set(P('planks'), WOOD_DOOR);
    w.face(rectCCW(sd - 0.78, sd + 0.78, Y_F1, 76.90), [], -0.44);
    decal(frontDoorTex(), 1.48, 2.58, E_REC + 0.425, Y_F1 + 1.29, T_DOOR, -Math.PI / 2, { bump: 0.03, rough: 0.72 });
    // Brass lion's-head knocker + handle on the front door
    k.sph(0.075, { p: [E_REC + 0.40, Y_F1 + 1.62, T_DOOR], s: [0.45, 1.1, 0.95], c: '#d4af4f', m: 0.78, g: 0.30 }, 10);
    k.tor(0.055, 0.014, { p: [E_REC + 0.385, Y_F1 + 1.53, T_DOOR], r: [0, Math.PI / 2, 0], c: '#d4af4f', m: 0.78, g: 0.28 });
    k.rbox(0.06, 0.22, 0.04, 0.01, { p: [E_REC + 0.39, Y_F1 + 1.02, T_DOOR + 0.52], c: '#c8a244', m: 0.78, g: 0.32 });
    // Small stone-and-brick stepped corner buttress tucked beside the south gable (seen in photos)
    g.set(P('brickold'), BRICK_25);
    lbox(T_SG - 0.48, T_SG, E_REC - 0.42, E_REC, Y_BASE, 77.75);
    g.set(P('concrete'), STONE);
    lbox(T_SG - 0.52, T_SG, E_REC - 0.48, E_REC, 77.75, 77.96, true);
    // Wrought-iron wall lantern right of the portal (glows warmly at night)
    k.box(0.18, 0.04, 0.04, { p: [E_REC - 0.09, 76.42, T_DOOR + 1.44], c: '#232528', m: 0.7, g: 0.45 });
    k.cyl(0.09, 0.065, 0.24, { p: [E_REC - 0.20, 76.28, T_DOOR + 1.44], c: '#ffe2a0', g: 0.25, e: 2.2 }, 6);
    k.cyl(0.01, 0.13, 0.10, { p: [E_REC - 0.20, 76.45, T_DOOR + 1.44], c: '#232528', m: 0.7, g: 0.45 }, 6);
    k.cyl(0.07, 0.02, 0.06, { p: [E_REC - 0.20, 76.13, T_DOOR + 1.44], c: '#232528', m: 0.7, g: 0.45 }, 6);

    // Center eave dark fascia/gutter overhang (interrupted by the two brick wall-dormers)
    g.set(P('concrete'), FRAME);
    for (const [a, b] of [[T_NG, T_BAY - dhw], [T_BAY + dhw, T_DOOR - dhw], [T_DOOR + dhw, T_SG]] as const) {
      lbox(a, b, E_REC - 0.42, E_REC + 0.04, Y_EAVE_C - 0.18, Y_EAVE_C + 0.04, true);
    }
    // Two gabled brick wall-dormers on the recessed center roof
    wallDormer(T_BAY, E_REC, 3.65, -1, Y_EAVE_C);
    wallDormer(T_DOOR, E_REC, 3.65, -1, Y_EAVE_C);
    // Downspouts in the inner corners and between the canted bay and portal
    downspout(T_NG + 0.12, E_REC - 0.08, Y_BASE - 0.8, Y_EAVE_C - 0.05);
    downspout(12.34, E_REC - 0.08, Y_F1, Y_EAVE_C - 0.05);
    downspout(T_SG - 0.12, E_REC - 0.08, Y_BASE - 0.8, Y_EAVE_C - 0.05);
  }

  // Bay 2: Two-story projecting canted (3-sided) bay window (t = 8.55..12.25, e = 0.75 -> -0.10)
  {
    const pts: [number, number][] = [[8.55, E_REC], [9.38, -0.10], [11.42, -0.10], [12.25, E_REC]];
    const yTop = 81.28;
    const plaque = bayPlaqueTex();
    for (let i = 0; i < 3; i++) {
      const [t0, e0] = pts[i], [t1, e1] = pts[i + 1];
      const fw = new Wall(g, t0, e0, t1, e1);
      const mid = i === 1, ww = mid ? 1.56 : 0.74, cols = mid ? 2 : 1;
      fw.build(rectCCW(0, fw.L, Y_SKIRT, Y_BASE), P('concrete'), FOUND, []);
      fw.build(rectCCW(0, fw.L, Y_BASE, yTop), P('brickold'), BRICK_25, [
        { s: fw.L / 2, w: ww, y0: 74.52, y1: 77.12, cols, rows: 3, transom: 76.26, style: 'plain', stoneMullion: mid, lit: true },
        { s: fw.L / 2, w: ww, y0: 78.32, y1: 80.22, cols, rows: 3, style: 'plain', stoneMullion: mid },
      ], 0, 0.16);
      // Continuous horizontal cast-stone bands (sill, spandrel bottom/top, frieze cornice, parapet cap)
      for (const [by, bh, bo, bd, c] of [
        [74.38, 0.14, 0.04, 0.14, STONE_D],
        [77.12, 0.16, 0.05, 0.16, STONE],
        [78.18, 0.15, 0.05, 0.16, STONE],
        [80.22, 0.18, 0.06, 0.18, STONE],
        [yTop - 0.16, 0.20, 0.07, 0.24, STONE],
      ] as const) {
        g.set(P('concrete'), c);
        fw.bar(fw.L / 2, by, fw.L + 0.10, bh, bo, bd);
      }
      // Subtle battlement/merlon coping blocks along the top rim
      g.set(P('concrete'), STONE_D);
      fw.bar(fw.L / 2, yTop + 0.04, mid ? 0.72 : 0.36, 0.10, 0.05, 0.20);
      // Heavy cast-stone quoined corner strips on each facet edge
      g.set(P('concrete'), STONE);
      for (const sg of [0, 1]) {
        const es = sg === 0 ? 0.12 : fw.L - 0.12;
        fw.bar(es, Y_BASE, 0.24, yTop - Y_BASE - 0.16, 0.03, 0.09);
        // Alternating wider quoin teeth in the spandrel and frieze
        const dir = sg === 0 ? 1 : -1;
        for (const qy of [77.36, 77.82, 80.48, 80.86]) {
          fw.bar(es + dir * 0.14, qy, 0.10, 0.22, 0.025, 0.08);
        }
      }
      if (mid) {
        // Carved square cast-stone relief plaques in the spandrel and upper frieze
        g.set(P('concrete'), STONE);
        fw.bar(fw.L / 2, 77.40, 0.72, 0.64, 0.03, 0.08);
        fw.bar(fw.L / 2, 80.48, 0.66, 0.54, 0.03, 0.08);
        decal(plaque, 0.66, 0.58, -0.175, 77.72, T_BAY, -Math.PI / 2, { bump: 0.05, rough: 0.88 });
        decal(plaque, 0.60, 0.48, -0.175, 80.75, T_BAY, -Math.PI / 2, { bump: 0.05, rough: 0.88 });
      }
      cwall(t0, e0, t1, e1, Y_SKIRT, yTop);
    }
    // Flat roof cap of the canted bay
    g.set(P('gravelroof'), ROOF_FLAT);
    const ring = [...pts, [12.25, E_REC + 0.1], [8.55, E_REC + 0.1]].flatMap(([t, e]) => toW(t, e));
    g.flat(ring, undefined, yTop - 0.12);
    col.flat(ring, undefined, yTop - 0.12);
  }

  // =========================================================================
  // 2. 1925 MAIN HOUSE: SOUTH (NE 45th St), EAST (ALLEY) & NORTH WALLS + ROOFS
  // =========================================================================
  // South wall (t = 24.35, e = 0..14.50; SE portion matches v5-v6 at t = 24.66 for e = 10.16..14.50)
  {
    const wSW = new Wall(g, T_END, 0, T_END, 10.16);
    wSW.build(rectCCW(0, 10.16, Y_SKIRT, Y_BASE), P('concrete'), FOUND, [
      { s: 1.55, w: 1.35, y0: 72.75, y1: 73.68, cols: 2, rows: 1, style: 'basement' },
    ]);
    wSW.build(rectCCW(0, 10.16, Y_BASE, Y_EAVE_W), P('brickold'), BRICK_25, [
      { s: 1.55, w: 1.48, y0: 74.55, y1: 77.05, cols: 2, rows: 3, transom: 76.22, style: 'quoin' },
      { s: 1.55, w: 1.48, y0: 78.32, y1: 80.22, cols: 2, rows: 3, style: 'quoin' },
      { s: 4.95, w: 1.56, y0: 78.15, y1: 80.25, cols: 2, rows: 3, style: 'stone' },
      { s: 8.15, w: 1.56, y0: 78.15, y1: 80.25, cols: 2, rows: 3, style: 'stone' },
      { s: 1.55, w: 1.02, y0: 81.25, y1: 82.65, cols: 1, rows: 2, style: 'hood' },
      { s: 4.95, w: 1.15, y0: 81.25, y1: 82.65, cols: 2, rows: 2, style: 'hood' },
      { s: 8.15, w: 1.15, y0: 81.25, y1: 82.65, cols: 2, rows: 2, style: 'hood' },
    ]);
    // SE south wall (e = 10.16..14.50, t = 24.66)
    const wSE = new Wall(g, 24.66, 10.16, 24.66, 14.50);
    wSE.build(rectCCW(0, 4.34, Y_SKIRT, Y_BASE), P('concrete'), FOUND, [
      { s: 2.95, w: 1.35, y0: 72.10, y1: 73.35, cols: 2, rows: 1, style: 'basement' },
    ]);
    wSE.build(rectCCW(0, 4.34, Y_BASE, Y_EAVE_W), P('brickold'), BRICK_25, [
      { s: 2.95, w: 1.42, y0: 74.55, y1: 77.05, cols: 2, rows: 3, transom: 76.22, style: 'quoin' },
      { s: 2.95, w: 1.42, y0: 78.32, y1: 80.22, cols: 2, rows: 3, style: 'quoin' },
      { s: 2.95, w: 1.00, y0: 81.25, y1: 82.65, cols: 1, rows: 2, style: 'hood' },
    ]);
    // Small step return at e = 10.16 between t = 24.35 and 24.66
    g.set(P('brickold'), BRICK_25);
    lbox(T_END, 24.66, 10.16, 14.50, Y_EAVE_W - 0.15, Y_EAVE_W);
    const wStep = new Wall(g, T_END, 10.16, 24.66, 10.16);
    wStep.build(rectCCW(0, 0.31, Y_SKIRT, Y_EAVE_W), P('brickold'), BRICK_25, []);
    // South eave fascia/gutter
    g.set(P('concrete'), FRAME);
    lbox(T_END - 0.05, T_END + 0.38, 0.30, 14.50, Y_EAVE_W - 0.18, Y_EAVE_W + 0.04, true);

    // Prominent stepped exterior brick chimney on the south elevation (e = 10.65..12.15)
    g.set(P('concrete'), FOUND);
    lbox(24.45, 25.36, 10.56, 12.24, Y_SKIRT, Y_BASE);
    g.set(P('concrete'), STONE_D);
    lbox(24.42, 25.40, 10.52, 12.28, Y_BASE - 0.08, Y_BASE + 0.06, true);
    g.set(P('brickold'), BRICK_25);
    lbox(24.45, 25.32, 10.60, 12.20, Y_BASE, 78.20);
    lbox(24.45, 25.18, 10.75, 12.05, 78.20, 83.20);
    lbox(24.40, 25.08, 10.88, 11.92, 83.20, 88.20);
    g.set(P('concrete'), STONE_D);
    lbox(24.42, 25.38, 10.55, 12.25, 78.18, 78.34, true);
    lbox(24.42, 25.24, 10.70, 12.10, 83.18, 83.34, true);
    lbox(24.32, 25.16, 10.78, 12.02, 88.20, 88.44, true);
    g.set(P('brick'), POT);
    for (const pe of [11.08, 11.40, 11.72]) lbox(24.60, 24.88, pe - 0.11, pe + 0.11, 88.44, 89.02);
    cbox(24.40, 25.32, 10.60, 12.20, Y_SKIRT, 88.5);

    // South-facing gabled roof dormer sitting cleanly above the south cross-gable slope (y=83.53 at t=24.15)
    const dE = 6.55, dW = 2.30, dT = 24.15, yDS = 85.00, yDP = 86.08;
    const wd = new Wall(g, dT, dE - dW / 2, dT, dE + dW / 2);
    wd.build([[0, 83.25], [dW, 83.25], [dW, yDS], [dW / 2, yDP], [0, yDS]], P('brickold'), BRICK_25, [
      { s: dW / 2, w: 1.18, y0: 83.62, y1: 84.82, cols: 2, rows: 2, style: 'plain' },
    ], 0, 0.16);
    g.set(P('concrete'), HOOD_D);
    wd.bar(dW / 2, 84.82, 1.34, 0.10, 0.04, 0.10);
    g.set(P('concrete'), STONE);
    g.beam(toV(dT + 0.04, dE - dW / 2 - 0.06, yDS), toV(dT + 0.04, dE, yDP + 0.06), 0.16);
    g.beam(toV(dT + 0.04, dE + dW / 2 + 0.06, yDS), toV(dT + 0.04, dE, yDP + 0.06), 0.16);
    g.set(P('brickold'), BRICK_25);
    lbox(21.1, dT, dE - dW / 2, dE - dW / 2 + 0.22, 83.3, yDS);
    lbox(21.1, dT, dE + dW / 2 - 0.22, dE + dW / 2, 83.3, yDS);
    g.set(P('shingle'), SLATE);
    roofQuad([dT + 0.08, dE - dW / 2 - 0.10, yDS - 0.04], [20.9, dE - dW / 2 - 0.10, yDS - 0.04], [20.9, dE, yDP + 0.04], [dT + 0.08, dE, yDP + 0.04], false);
    roofQuad([dT + 0.08, dE + dW / 2 + 0.10, yDS - 0.04], [20.9, dE + dW / 2 + 0.10, yDS - 0.04], [20.9, dE, yDP + 0.04], [dT + 0.08, dE, yDP + 0.04], false);

    // 1-story-above-daylight-basement south sunroom projection (t = 24.35..27.47, e = 3.07..10.16)
    const ySP = 77.95;
    const spS = new Wall(g, 27.47, 3.07, 27.47, 10.16);
    spS.build(rectCCW(0, 7.09, Y_SKIRT, Y_BASE), P('concrete'), FOUND, [
      { s: 1.85, w: 1.45, y0: 71.85, y1: 73.15, cols: 2, rows: 1, style: 'basement' },
      { s: 5.25, w: 1.45, y0: 71.85, y1: 73.15, cols: 2, rows: 1, style: 'basement' },
    ]);
    spS.build(rectCCW(0, 7.09, Y_BASE, ySP), P('brickold'), BRICK_25, [
      { s: 1.50, w: 1.52, y0: 74.55, y1: 77.05, cols: 2, rows: 3, arch: 0.42, style: 'stone', lit: true },
      { s: 3.55, w: 1.62, y0: 74.55, y1: 77.05, cols: 2, rows: 3, arch: 0.46, style: 'stone', lit: true },
      { s: 5.60, w: 1.52, y0: 74.55, y1: 77.05, cols: 2, rows: 3, arch: 0.42, style: 'stone' },
    ]);
    // Cast-stone frieze medallions & coping
    g.set(P('concrete'), STONE);
    for (const ms of [1.50, 3.55, 5.60]) spS.bar(ms, 77.36, 0.36, 0.30, 0.03, 0.08);
    const spW = new Wall(g, T_END, 3.07, 27.47, 3.07);
    spW.build(rectCCW(0, 3.12, Y_SKIRT, Y_BASE), P('concrete'), FOUND, []);
    spW.build(rectCCW(0, 3.12, Y_BASE, ySP), P('brickold'), BRICK_25, [
      { s: 1.56, w: 1.46, y0: 74.55, y1: 77.05, cols: 2, rows: 3, arch: 0.38, style: 'stone' },
    ]);
    const spE = new Wall(g, 27.47, 10.16, 24.35, 10.16);
    spE.build(rectCCW(0, 3.12, Y_SKIRT, Y_BASE), P('concrete'), FOUND, []);
    spE.build(rectCCW(0, 3.12, Y_BASE, ySP), P('brickold'), BRICK_25, [
      { s: 1.56, w: 1.46, y0: 74.55, y1: 77.05, cols: 2, rows: 3, arch: 0.38, style: 'stone' },
    ]);
    g.set(P('concrete'), STONE);
    lbox(27.20, 27.55, 2.99, 10.24, ySP - 0.14, ySP + 0.06, true);
    lbox(T_END, 27.55, 2.99, 3.32, ySP - 0.14, ySP + 0.06, true);
    lbox(T_END, 27.55, 9.91, 10.24, ySP - 0.14, ySP + 0.06, true);
    g.set(P('planks'), [118, 92, 66]);
    flatRect(T_END, 27.25, 3.25, 9.98, Y_UPPER_DECK, 1, true);
    cbox(T_END, 27.47, 3.07, 10.16, Y_SKIRT, Y_UPPER_DECK);
    railing(T_END + 0.1, 3.15, 27.38, 3.15, ySP + 0.06);
    railing(27.38, 3.15, 27.38, 10.08, ySP + 0.06);
    railing(27.38, 10.08, 24.66, 10.08, ySP + 0.06);

    // South upper-deck DJ booth, twin CDJ controller, laptop stand, subwoofer & 2 tripod PA speakers (facing NE 45th St, +t)
    const yd = Y_UPPER_DECK, tbT = 26.68, tbH = 0.94, tbY = yd + tbH;
    const blk = { c: '#181920', g: 0.52, m: 0.25 }, mtl = { c: '#262932', g: 0.38, m: 0.65 };
    k.rbox(1.82, tbH, 0.64, 0.02, { p: [DJ_E, yd + tbH / 2, tbT], ...blk });
    k.rbox(1.88, 0.045, 0.70, 0.01, { p: [DJ_E, tbY + 0.01, tbT], c: '#23242c', g: 0.42, m: 0.35 });
    // Glowing front facade banner (faces +z = south toward NE 45th St)
    const facTex = djFacadeTex();
    if (facTex) {
      const fm = new THREE.Mesh(
        new THREE.PlaneGeometry(1.68, 0.78),
        new THREE.MeshStandardMaterial({
          map: facTex, emissiveMap: facTex, emissive: new THREE.Color('#ffffff'),
          emissiveIntensity: 0.55, roughness: 0.55,
          polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1,
        }),
      );
      fm.position.set(DJ_E, yd + 0.50, tbT + 0.326);
      fm.matrixAutoUpdate = false;
      fm.updateMatrix();
      localGroup.add(fm);
    }
    cbox(tbT - 0.34, tbT + 0.34, DJ_E - 0.93, DJ_E + 0.93, yd, tbY + 0.06);
    // Twin-CDJ controller + 4-channel mixer on the tabletop (DJ stands on -z side)
    const cy = tbY + 0.032, ct = 26.62;
    k.rbox(1.02, 0.065, 0.40, 0.012, { p: [DJ_E, cy + 0.032, ct], c: '#15161c', g: 0.36, m: 0.5 });
    for (const sg of [-1, 1] as const) {
      const jx = DJ_E + sg * 0.31;
      k.cyl(0.115, 0.12, 0.022, { p: [jx, cy + 0.072, ct - 0.02], c: '#2d313b', g: 0.3, m: 0.75 }, 18);
      k.tor(0.105, 0.008, { p: [jx, cy + 0.084, ct - 0.02], r: [Math.PI / 2, 0, 0], c: sg < 0 ? '#a855f7' : '#22d3ee', g: 0.2, e: -1.1 }, Math.PI * 2);
      k.cyl(0.042, 0.042, 0.026, { p: [jx, cy + 0.074, ct - 0.02], c: '#111318', g: 0.25 }, 12);
      for (let p = 0; p < 4; p++) {
        k.box(0.032, 0.01, 0.026, { p: [jx - 0.06 + p * 0.04, cy + 0.068, ct - 0.145], c: ['#22d3ee', '#e5a823', '#ec4899', '#a855f7'][p], e: -0.9 });
      }
      k.box(0.16, 0.012, 0.07, { p: [jx, cy + 0.072, ct + 0.13], r: [-0.35, 0, 0], c: '#38bdf8', e: -0.8 });
    }
    for (let f = -1.5; f <= 1.5; f += 1) {
      k.box(0.016, 0.018, 0.09, { p: [DJ_E + f * 0.055, cy + 0.07, ct - 0.04], c: '#9aa0ac', m: 0.7, g: 0.3 });
      k.box(0.014, 0.008, 0.10, { p: [DJ_E + f * 0.055, cy + 0.068, ct + 0.08], c: Math.abs(f) < 1 ? '#22c55e' : '#f59e0b', e: -0.95 });
    }
    // Angled open silver laptop on a raised black stand (screen faces the DJ at -z, clear of PAR light)
    const lx = DJ_E - 0.68, lz = tbT - 0.02, lYaw = -0.24;
    k.box(0.24, 0.20, 0.03, { p: [lx + Math.sin(lYaw) * 0.05, cy + 0.10, lz + Math.cos(lYaw) * 0.05], r: [0, lYaw, 0], ...mtl });
    k.rbox(0.34, 0.018, 0.24, 0.005, { p: [lx, cy + 0.21, lz], r: [-0.18, lYaw, 0], c: '#c4c9d2', m: 0.75, g: 0.28 });
    k.box(0.28, 0.006, 0.12, { p: [lx + Math.sin(lYaw) * 0.03, cy + 0.222, lz + Math.cos(lYaw) * 0.03], r: [-0.18, lYaw, 0], c: '#1b1d24', g: 0.6 });
    const lidX = lx + Math.sin(lYaw) * 0.115, lidZ = lz + Math.cos(lYaw) * 0.115;
    k.rbox(0.34, 0.22, 0.014, 0.004, { p: [lidX, cy + 0.32, lidZ], r: [0.24, lYaw, 0], c: '#c4c9d2', m: 0.75, g: 0.28 });
    const scrTex = djScreenTex();
    if (scrTex) {
      const sg = new THREE.PlaneGeometry(0.31, 0.19);
      sg.rotateY(Math.PI);
      const sm = new THREE.Mesh(sg, new THREE.MeshBasicMaterial({ map: scrTex }));
      sm.position.set(lidX - Math.sin(lYaw) * 0.011, cy + 0.322, lidZ - Math.cos(lYaw) * 0.011);
      sm.rotation.set(0.24, lYaw, 0);
      sm.matrixAutoUpdate = false;
      sm.updateMatrix();
      localGroup.add(sm);
    }
    // Compact PAR light housings on the front corners (pulsing lenses sit in SaeDj)
    for (const sg of [-1, 1] as const) {
      k.cyl(0.082, 0.082, 0.11, { p: [DJ_E + sg * 0.80, yd + 1.03, tbT + 0.22], r: [Math.PI / 2, 0, 0], ...mtl }, 16);
    }
    // Subwoofer tucked beside the booth (facing south)
    k.rbox(0.48, 0.56, 0.48, 0.02, { p: [DJ_E + 1.24, yd + 0.28, tbT], ...blk });
    k.cyl(0.17, 0.14, 0.03, { p: [DJ_E + 1.24, yd + 0.28, tbT + 0.235], r: [Math.PI / 2, 0, 0], c: '#2b2e36', g: 0.65 }, 14);
    // Two PA speakers on tall tripod stands flanking the booth, facing south toward NE 45th St
    for (const [sx, yawS] of [[4.20, 0.16], [8.90, -0.16]] as const) {
      const sz = 26.62;
      k.cyl(0.024, 0.028, 1.38, { p: [sx, yd + 0.69, sz], ...mtl }, 8);
      for (let li = 0; li < 3; li++) {
        const a = li * (Math.PI * 2 / 3) + 0.4;
        const fx = Math.cos(a) * 0.34, fz = Math.sin(a) * 0.34;
        const cv = new THREE.LineCurve3(new THREE.Vector3(sx, yd + 0.44, sz), new THREE.Vector3(sx + fx, yd + 0.02, sz + fz));
        k.add(new THREE.TubeGeometry(cv, 1, 0.016, 6, false), mtl);
      }
      const spY = yd + 1.64;
      k.rbox(0.42, 0.66, 0.34, 0.03, { p: [sx, spY, sz], r: [0.06, yawS, 0], ...blk });
      const nx = Math.sin(yawS) * 0.168, nz = Math.cos(yawS) * 0.168;
      k.cyl(0.15, 0.115, 0.03, { p: [sx + nx, spY - 0.10, sz + nz], r: [Math.PI / 2 + 0.06, 0, -yawS], c: '#2f323b', g: 0.6 }, 14);
      k.cyl(0.05, 0.05, 0.036, { p: [sx + nx, spY - 0.10, sz + nz], r: [Math.PI / 2 + 0.06, 0, -yawS], c: '#111216', g: 0.4 }, 10);
      k.box(0.25, 0.11, 0.025, { p: [sx + nx, spY + 0.16, sz + nz + 0.01], r: [0.06, yawS, 0], c: '#2a2d35', g: 0.5 });
      k.sph(0.016, { p: [sx + nx, spY - 0.26, sz + nz - 0.005], c: '#22c55e', e: -1.4 }, 6);
    }
  }

  // East (rear, alley-facing) wall of 1925 block
  {
    // SE bump-out (t = 15.04..24.66, e = 14.50) with east-facing parapeted south gable (t = 16.00..24.35)
    const wES = new Wall(g, 24.66, 14.50, 15.04, 14.50); // s=0 is t=24.66 (south), s=9.62 is t=15.04 (north)
    wES.build(rectCCW(0, 9.62, Y_SKIRT, Y_BASE), P('concrete'), FOUND, [
      { s: 2.35, w: 1.50, y0: 72.10, y1: 73.35, cols: 2, rows: 1, style: 'basement' },
      { s: 5.55, w: 1.50, y0: 72.25, y1: 73.45, cols: 2, rows: 1, style: 'basement' },
      { s: 8.15, w: 1.25, y0: 72.35, y1: 73.45, cols: 2, rows: 1, style: 'basement' },
    ]);
    const g0 = 24.66 - T_END, g1 = 24.66 - T_SG, gMid = (g0 + g1) / 2; // 0.31 .. 8.66
    const outES: Pt[] = [
      [0, Y_BASE], [9.62, Y_BASE], [9.62, Y_EAVE_C], [g1, Y_EAVE_C],
      [g1, Y_SHLD], [g1 - 0.55, Y_SHLD], [gMid, Y_PEAK], [g0 + 0.55, Y_SHLD], [g0, Y_SHLD], [g0, Y_EAVE_W], [0, Y_EAVE_W],
    ];
    wES.build(outES, P('brickold'), BRICK_25, [
      { s: 2.65, w: 1.72, y0: 74.55, y1: 77.00, cols: 2, rows: 3, style: 'stone' },
      { s: 6.10, w: 1.72, y0: 74.55, y1: 77.00, cols: 2, rows: 3, style: 'stone' },
      { s: 2.65, w: 1.72, y0: 78.32, y1: 80.22, cols: 2, rows: 3, style: 'stone' },
      { s: 6.10, w: 1.72, y0: 78.32, y1: 80.22, cols: 2, rows: 3, style: 'stone' },
      { s: gMid - 0.88, w: 1.08, y0: 81.28, y1: 82.92, cols: 1, rows: 2, style: 'hood' },
      { s: gMid + 0.88, w: 1.08, y0: 81.28, y1: 82.92, cols: 1, rows: 2, style: 'hood' },
    ]);
    gableCoping(wES, g0, g1, 0.55, Y_SHLD, Y_PEAK, 0.34, true);
    // Step return at t = 15.04 from e = 14.50 to 13.50 (facing north) + flat cap for t = 15.04..16.00
    const wER = new Wall(g, 15.04, 14.50, 15.04, 13.50);
    wER.build(rectCCW(0, 1.0, Y_SKIRT, Y_BASE), P('concrete'), FOUND, []);
    wER.build(rectCCW(0, 1.0, Y_BASE, Y_EAVE_C), P('brickold'), BRICK_25, []);
    g.set(P('gravelroof'), ROOF_FLAT);
    flatRect(15.04, T_SG, 13.45, 14.50, Y_EAVE_C, 1, true);
    // Center-north east wall (t = 1.28..15.04, e = 13.50)
    const wEN = new Wall(g, 15.04, 13.50, 1.28, 13.50); // s=0 is t=15.04, s=13.76 is t=1.28
    const sDoor = 5.4; // t = 9.64 rear service door
    wEN.build(rectCCW(0, 13.76, Y_SKIRT, Y_BASE), P('concrete'), FOUND, [
      { s: 2.3, w: 1.35, y0: 72.45, y1: 73.55, cols: 2, rows: 1, style: 'basement' },
      { s: 8.6, w: 1.35, y0: 72.70, y1: 73.60, cols: 2, rows: 1, style: 'basement' },
      { s: 11.6, w: 1.35, y0: 72.80, y1: 73.65, cols: 2, rows: 1, style: 'basement' },
    ]);
    // Rear service door with crisp stone surround, handle & concrete stoop
    const yRD = tat(15.04 - sDoor, 13.9), dH = 1.98;
    g.set(P('concrete'), STONE_D);
    wEN.bar(sDoor, yRD + 0.05, 1.24, dH + 0.12, 0.03, 0.10);
    g.set(P('planks'), WOOD_DOOR);
    wEN.bar(sDoor, yRD + 0.05, 0.98, dH, 0.045, 0.09);
    g.set(P('concrete'), STONE);
    wEN.bar(sDoor, yRD + 0.05 + dH, 1.32, 0.14, 0.06, 0.14);
    k.rbox(0.05, 0.16, 0.03, 0.01, { p: [13.60, yRD + 1.00, 15.04 - sDoor + 0.34], c: '#b89542', m: 0.75, g: 0.35 });
    g.set(P('concrete'), CONC);
    lbox(15.04 - sDoor - 0.85, 15.04 - sDoor + 0.85, 13.50, 14.55, yRD - 0.6, yRD + 0.08);
    // East wall upper floors + north-end east gable above t = 1.28..8.30
    const ng0 = 15.04 - T_NG; // 6.74 (t=8.30)
    const ngMid = 15.04 - T_NG / 2; // 10.89 (t=4.15)
    const yAt128 = (Y_EAVE_W - 0.02) + ((1.28 + 0.32) / (T_NG / 2 + 0.32)) * (Y_RIDGE - (Y_EAVE_W - 0.02));
    const outEN: Pt[] = [
      [0, Y_BASE], [13.76, Y_BASE], [13.76, yAt128], [ngMid, Y_RIDGE], [ng0, Y_EAVE_W],
      [ng0, Y_EAVE_C], [0, Y_EAVE_C],
    ];
    // Notch out lower half of two east-facing wall-dormers (t = 10.4, 13.4 -> s = 4.64, 1.64)
    const ed1 = 15.04 - 13.35, ed2 = 15.04 - 10.35, edh = 1.02;
    const outEN2: Pt[] = [
      ...outEN.slice(0, 6),
      [ed2 + edh, Y_EAVE_C], [ed2 + edh, Y_EAVE_C - 0.9], [ed2 - edh, Y_EAVE_C - 0.9], [ed2 - edh, Y_EAVE_C],
      [ed1 + edh, Y_EAVE_C], [ed1 + edh, Y_EAVE_C - 0.9], [ed1 - edh, Y_EAVE_C - 0.9], [ed1 - edh, Y_EAVE_C],
      [0, Y_EAVE_C],
    ];
    wEN.build(outEN2, P('brickold'), BRICK_25, [
      { s: 2.1, w: 1.60, y0: 74.55, y1: 76.95, cols: 2, rows: 3, style: 'stone' },
      { s: 5.4, w: 1.60, y0: 74.55, y1: 76.95, cols: 2, rows: 3, style: 'stone' },
      { s: 8.8, w: 1.60, y0: 74.55, y1: 76.95, cols: 2, rows: 3, style: 'stone' },
      { s: 11.8, w: 1.50, y0: 74.55, y1: 76.95, cols: 2, rows: 3, style: 'stone' },
      { s: 2.1, w: 1.60, y0: 78.32, y1: 80.20, cols: 2, rows: 3, style: 'stone' },
      { s: 5.4, w: 1.60, y0: 78.32, y1: 80.20, cols: 2, rows: 3, style: 'stone' },
      { s: 8.8, w: 1.60, y0: 78.32, y1: 80.20, cols: 2, rows: 3, style: 'stone' },
      { s: 11.8, w: 1.50, y0: 78.32, y1: 80.20, cols: 2, rows: 3, style: 'stone' },
      { s: 9.2, w: 1.10, y0: 81.25, y1: 82.80, cols: 1, rows: 2, style: 'hood' },
      { s: 11.8, w: 1.10, y0: 81.25, y1: 82.80, cols: 1, rows: 2, style: 'hood' },
    ]);
    wallDormer(10.35, 13.50, 10.60, 1, Y_EAVE_C, 2.04);
    wallDormer(13.35, 13.50, 10.60, 1, Y_EAVE_C, 2.04);
    g.set(P('concrete'), FRAME);
    for (const [a, b] of [[T_NG, 10.35 - edh], [10.35 + edh, 13.35 - edh], [13.35 + edh, 15.04]] as const) {
      lbox(a, b, 13.46, 13.86, Y_EAVE_C - 0.16, Y_EAVE_C + 0.04, true);
    }
    g.set(P('concrete'), STONE);
    g.beam(toV(1.28, 13.50, yAt128 + 0.04), toV(T_NG / 2, 13.50, Y_RIDGE + 0.05), 0.20);
    g.beam(toV(T_NG, 13.50, Y_EAVE_W + 0.04), toV(T_NG / 2, 13.50, Y_RIDGE + 0.05), 0.20);
    // Return wall for north side of south-gable SE bump (t = 16.00, e = 13.50..14.50, y = 82.05..83.10)
    const wSR = new Wall(g, T_SG, 14.50, T_SG, 13.50);
    wSR.build(rectCCW(0, 1.0, Y_EAVE_C, Y_EAVE_W), P('brickold'), BRICK_25, []);
  }

  // North wall of 1925 block (t = 0.00, e = 0..6.93 facing NW courtyard) + 1-story north porch/sunroom
  {
    const wN = new Wall(g, 0, 6.93, 0, 0); // s=0 is e=6.93, s=6.93 is e=0
    wN.build(rectCCW(0, 6.93, Y_SKIRT, Y_EAVE_W), P('brickold'), BRICK_25, [
      { s: 3.45, w: 1.15, y0: 78.35, y1: 79.85, cols: 2, rows: 2, style: 'plain' },
      { s: 3.45, w: 1.05, y0: 81.25, y1: 82.45, cols: 1, rows: 2, style: 'plain' },
    ]);
    g.set(P('concrete'), FRAME);
    lbox(-0.34, 0.04, 0.30, 6.93, Y_EAVE_W - 0.16, Y_EAVE_W + 0.04, true);

    // 1-story flat-roofed brick north porch/sunroom (t = -2.34..0.00, e = 0.00..5.55), from sae+house+2.jpg
    const yNP = 77.95;
    const npN = new Wall(g, -2.34, 5.55, -2.34, 0.00);
    npN.build(rectCCW(0, 5.55, Y_SKIRT, Y_BASE), P('concrete'), FOUND, []);
    npN.build(rectCCW(0, 5.55, Y_BASE, yNP), P('brickold'), BRICK_25, [
      { s: 1.35, w: 1.08, y0: 74.30, y1: 76.78, cols: 1, rows: 3, transom: 76.12, style: 'plain', lit: true },
      { s: 2.75, w: 1.14, y0: 74.30, y1: 76.78, cols: 1, rows: 3, transom: 76.12, style: 'plain', lit: true },
      { s: 4.15, w: 1.08, y0: 74.30, y1: 76.78, cols: 1, rows: 3, transom: 76.12, style: 'plain' },
    ]);
    // Continuous stone lintel & 3 decorative square cast-stone frieze medallions
    g.set(P('concrete'), STONE);
    npN.bar(2.75, 76.78, 4.15, 0.15, 0.04, 0.12);
    for (const ms of [1.1, 2.75, 4.4]) npN.bar(ms, 77.26, 0.30, 0.28, 0.03, 0.08);
    // West face of north porch (visible on far left of the straight-on 17th Ave NE photo)
    const npW = new Wall(g, -2.34, 0.00, 0.00, 0.00);
    npW.build(rectCCW(0, 2.34, Y_SKIRT, Y_BASE), P('concrete'), FOUND, []);
    npW.build(rectCCW(0, 2.34, Y_BASE, yNP), P('brickold'), BRICK_25, [
      { s: 1.17, w: 1.28, y0: 74.55, y1: 76.78, cols: 2, rows: 2, transom: 76.12, style: 'stone', stoneMullion: true },
    ]);
    // East closure of north porch
    const npE = new Wall(g, 0.00, 5.55, -2.34, 5.55);
    npE.build(rectCCW(0, 2.34, Y_SKIRT, yNP), P('brickold'), BRICK_25, []);
    g.set(P('concrete'), STONE);
    lbox(-2.42, -2.10, -0.06, 5.60, yNP - 0.14, yNP + 0.06, true);
    lbox(-2.42, 0.00, -0.06, 0.26, yNP - 0.14, yNP + 0.06, true);
    g.set(P('gravelroof'), ROOF_FLAT);
    flatRect(-2.15, 0.00, 0.22, 5.55, yNP - 0.22, 1, true);
    cbox(-2.34, 0.00, 0.00, 5.55, Y_SKIRT, yNP - 0.15);
    // 2nd-floor balcony metal railing
    railing(-2.26, 0.08, -2.26, 5.45, yNP + 0.06);
    railing(-2.26, 0.08, -0.04, 0.08, yNP + 0.06);
  }

  // 1925 Main pitched slate roof (north & south cross-gables + central N-S ridge)
  {
    g.set(P('shingle'), SLATE);
    const nMid = T_NG / 2, sMid = (T_SG + T_END) / 2, eMid = 6.75;
    // North cross-gable (e = 0.28..13.50)
    roofQuad([-0.32, 0.28, Y_EAVE_W - 0.02], [-0.32, 13.50, Y_EAVE_W - 0.02], [nMid, 13.50, Y_RIDGE], [nMid, 0.28, Y_RIDGE]);
    roofQuad([T_NG - 0.15, 0.28, Y_EAVE_W], [T_NG - 0.15, 13.50, Y_EAVE_W], [nMid, 13.50, Y_RIDGE], [nMid, 0.28, Y_RIDGE]);
    // South cross-gable (e = 0.28..14.22)
    roofQuad([T_SG + 0.15, 0.28, Y_EAVE_W], [T_SG + 0.15, 14.22, Y_EAVE_W], [sMid, 14.22, Y_RIDGE], [sMid, 0.28, Y_RIDGE]);
    roofQuad([T_END + 0.36, 0.28, Y_EAVE_W - 0.02], [T_END + 0.36, 14.22, Y_EAVE_W - 0.02], [sMid, 14.22, Y_RIDGE], [sMid, 0.28, Y_RIDGE]);
    // Central N-S roof (extends to nMid..sMid inside the cross-gables for watertight valleys)
    roofQuad([nMid, E_REC, Y_EAVE_C + 0.28], [sMid, E_REC, Y_EAVE_C + 0.28], [sMid, eMid, Y_RIDGE], [nMid, eMid, Y_RIDGE]);
    for (const [a, b] of [[T_NG, T_BAY - 1.09], [T_BAY + 1.09, T_DOOR - 1.09], [T_DOOR + 1.09, T_SG]] as const) {
      roofQuad([a, E_REC - 0.40, Y_EAVE_C], [b, E_REC - 0.40, Y_EAVE_C], [b, E_REC + 0.02, Y_EAVE_C + 0.30], [a, E_REC + 0.02, Y_EAVE_C + 0.30], false);
    }
    roofQuad([nMid, 13.50, Y_EAVE_C + 0.22], [sMid, 13.50, Y_EAVE_C + 0.22], [sMid, eMid, Y_RIDGE], [nMid, eMid, Y_RIDGE]);
    for (const [a, b] of [[T_NG, 10.35 - 1.02], [10.35 + 1.02, 13.35 - 1.02], [13.35 + 1.02, 15.04]] as const) {
      roofQuad([a, 13.84, Y_EAVE_C], [b, 13.84, Y_EAVE_C], [b, 13.48, Y_EAVE_C + 0.24], [a, 13.48, Y_EAVE_C + 0.24], false);
    }
    // Ridge caps
    g.set(P('metal'), [68, 72, 78]);
    g.beam(toV(nMid, 0.28, Y_RIDGE + 0.04), toV(nMid, 13.50, Y_RIDGE + 0.04), 0.16);
    g.beam(toV(sMid, 0.28, Y_RIDGE + 0.04), toV(sMid, 14.22, Y_RIDGE + 0.04), 0.16);
    g.beam(toV(nMid, eMid, Y_RIDGE + 0.04), toV(sMid, eMid, Y_RIDGE + 0.04), 0.16);
    // Inner side-wall caps where cross-gables meet the lower center roof
    g.set(P('brickold'), BRICK_25);
    lbox(T_NG - 0.30, T_NG, 0.0, 2.2, Y_EAVE_C, Y_EAVE_W);
    lbox(T_SG, T_SG + 0.30, 0.0, 2.2, Y_EAVE_C, Y_EAVE_W);
    // Tall north-slope brick chimney (visible in rear/north-side photos)
    g.set(P('brickold'), BRICK_25);
    lbox(1.55, 2.75, 7.60, 8.70, 83.5, 88.65);
    g.set(P('concrete'), STONE_D);
    lbox(1.46, 2.84, 7.52, 8.78, 88.65, 88.88, true);
    g.set(P('brick'), POT);
    for (const pt of [1.90, 2.40]) lbox(pt - 0.12, pt + 0.12, 8.03, 8.27, 88.88, 89.40);
    cbox(1.55, 2.75, 7.60, 8.70, 83.5, 89.0);
  }
  // 1925 main block colliders
  cbox(0, T_NG, 0, 13.50, Y_SKIRT, Y_EAVE_W);
  cbox(T_NG, T_SG, E_REC, 13.50, Y_SKIRT, Y_EAVE_C);
  cbox(T_SG, T_END, 0, 14.50, Y_SKIRT, Y_EAVE_W);
  cbox(15.04, T_SG, 13.50, 14.50, Y_SKIRT, Y_EAVE_C);
  cbox(T_END, 24.66, 10.16, 14.50, Y_SKIRT, Y_EAVE_W);

  // =========================================================================
  // 3. 1968 WALKER & McGOUGH NORTH ADDITION (3-story flat-roofed brick wing)
  // =========================================================================
  {
    const E_W68 = 5.55, E_REC68 = 7.25, T_N68 = -14.92, T_S68 = -2.34;
    // Recessed dark ground-floor west wall under the cantilevered courtyard overhang
    const w68G = new Wall(g, T_N68, E_REC68, T_S68, E_REC68, Y_COURT); // L = 12.58, s=0 is north (-14.92)
    w68G.build(rectCCW(0, 12.58, Y_SKIRT, Y_SOFFIT), P('stucco'), DARK_68, [
      { s: 4.10, w: 0.82, y0: 74.15, y1: 76.12, cols: 1, rows: 1, style: 'basement' },
      { s: 7.90, w: 0.82, y0: 74.15, y1: 76.12, cols: 1, rows: 1, style: 'basement' },
    ], 0, 0.14);
    // Courtyard entry door near the south end of the overhang
    g.set(P('concrete'), FRAME);
    w68G.bar(11.1, Y_COURT + 0.04, 1.18, 2.22, 0.015, 0.06);
    g.set(P('planks'), WOOD_DOOR);
    w68G.bar(11.1, Y_COURT + 0.04, 1.02, 2.14, 0.03, 0.06);
    // Painted gold-and-purple SAE crest between the two narrow windows + gold ΣΑΕ letters
    decal(courtyardCrestTex(), 1.55, 1.82, E_REC68 - 0.03, 75.15, T_N68 + 6.00, -Math.PI / 2, { alpha: true, rough: 0.72 });
    decal(courtLettersTex(), 1.75, 0.66, E_REC68 - 0.03, 75.25, T_N68 + 2.05, -Math.PI / 2, { alpha: true, rough: 0.72 });
    // Warm soffit + recessed glowing sconces under the overhang
    g.set(P('plaster'), SOFFIT_68);
    flatRect(T_N68, T_S68, E_W68, E_REC68, Y_SOFFIT, -1);
    for (const st of [-11.8, -8.9, -6.0]) {
      k.sph(0.08, { p: [E_REC68 - 0.08, 76.28, st], c: '#ffe3a3', g: 0.3, e: 2.0 }, 8);
    }
    // End closure of the overhang on the north & south
    const w68GN = new Wall(g, T_N68, E_REC68, T_N68, E_W68);
    w68GN.build(rectCCW(0, 1.70, Y_SOFFIT - 0.02, Y_SOFFIT + 0.02), P('concrete'), FASCIA_68, []);
    // Low brick cheek wall at the south end of the overhang (seen in sae+house+2.jpg)
    g.set(P('brickold'), BRICK_68);
    lbox(-3.65, -2.34, 5.55, 6.00, Y_COURT - 0.2, Y_COURT + 1.05);
    // Upper 2 floors of the 1968 west wall (t = -14.92..-4.35 brick + t = -4.35..-2.34 projecting cream bay)
    const w68W = new Wall(g, T_N68, E_W68, -4.35, E_W68); // L = 10.57
    w68W.build(rectCCW(0, 10.57, Y_SOFFIT, Y_PAR68), P('brickold'), BRICK_68, [
      { s: 1.75, w: 1.18, y0: 78.00, y1: 80.10, cols: 1, rows: 2, style: 'modern' },
      { s: 4.35, w: 1.18, y0: 78.00, y1: 80.10, cols: 1, rows: 2, style: 'modern' },
      { s: 6.95, w: 1.18, y0: 78.00, y1: 80.10, cols: 1, rows: 2, style: 'modern' },
      { s: 9.25, w: 1.05, y0: 78.00, y1: 80.10, cols: 1, rows: 2, style: 'modern' },
      { s: 1.75, w: 1.18, y0: 81.15, y1: 83.15, cols: 1, rows: 2, style: 'modern' },
      { s: 4.35, w: 1.18, y0: 81.15, y1: 83.15, cols: 1, rows: 2, style: 'modern' },
      { s: 6.95, w: 1.18, y0: 81.15, y1: 83.15, cols: 1, rows: 2, style: 'modern' },
      { s: 9.25, w: 1.05, y0: 81.15, y1: 83.15, cols: 1, rows: 2, style: 'modern' },
    ]);
    // Cream-white stepped precast concrete fascia along the cantilever bottom
    g.set(P('concrete'), FASCIA_68);
    lbox(T_N68 - 0.05, -4.35, E_W68 - 0.14, E_W68 + 0.12, Y_SOFFIT - 0.04, Y_SOFFIT + 0.56, true);
    // Projecting light-grey/cream 2-story vertical corner bay (t = -4.35..-2.34, e = 5.02..5.55)
    const bW = new Wall(g, -4.35, 5.02, T_S68, 5.02);
    bW.build(rectCCW(0, 2.01, Y_SOFFIT, Y_PAR68), P('concrete'), FASCIA_68, [
      { s: 1.00, w: 0.96, y0: 77.95, y1: 80.15, cols: 1, rows: 2, style: 'plain' },
      { s: 1.00, w: 0.96, y0: 81.10, y1: 83.20, cols: 1, rows: 2, style: 'plain' },
    ], 0, 0.14);
    const bN = new Wall(g, -4.35, E_W68, -4.35, 5.02);
    bN.build(rectCCW(0, 0.53, Y_SOFFIT, Y_PAR68), P('concrete'), FASCIA_68, []);
    const bS = new Wall(g, T_S68, 5.02, T_S68, 6.93);
    bS.build(rectCCW(0, 1.91, Y_SOFFIT, Y_PAR68), P('concrete'), FASCIA_68, []);
    g.set(P('plaster'), SOFFIT_68);
    flatRect(-4.35, T_S68, 5.02, E_W68, Y_SOFFIT, -1);
    g.set(P('gravelroof'), ROOF_68);
    flatRect(-4.35, T_S68, 5.02, E_W68, Y_ROOF68, 1, true);
    // Link wall connecting t = -2.34 into the 1925 north roof slope at e = 6.93 (and ground-floor closure facing north)
    const wLk = new Wall(g, T_S68, 6.93, 1.28, 6.93);
    wLk.build(rectCCW(0, 3.62, Y_SKIRT, Y_PAR68), P('brickold'), BRICK_68, []);
    const wLkG = new Wall(g, T_S68, E_REC68, T_S68, 5.55);
    wLkG.build(rectCCW(0, 1.70, Y_SKIRT, Y_SOFFIT), P('brickold'), BRICK_68, []);

    // North wall of 1968 wing (t = -14.92, e = 5.55..18.83)
    const w68N = new Wall(g, T_N68, 18.83, T_N68, E_W68); // s=0 is e=18.83, s=13.28 is e=5.55
    const nWins: Win[] = [];
    for (const s of [2.0, 4.8, 7.6, 10.4]) {
      if (s < 9.5) nWins.push({ s, w: 1.25, y0: 74.35, y1: 76.20, cols: 2, rows: 1, style: 'modern' });
      nWins.push({ s, w: 1.25, y0: 78.00, y1: 80.05, cols: 2, rows: 2, style: 'modern' });
      nWins.push({ s, w: 1.25, y0: 81.15, y1: 83.10, cols: 2, rows: 2, style: 'modern' });
    }
    // Cut out the bottom-right corner under the west cantilever (s = 11.58..13.28, y < Y_SOFFIT)
    const yB68N = 73.68;
    w68N.build(rectCCW(0, 11.58, Y_SKIRT, yB68N), P('concrete'), FOUND, []);
    const out68N: Pt[] = [
      [0, yB68N], [11.58, yB68N], [11.58, Y_SOFFIT], [13.28, Y_SOFFIT],
      [13.28, Y_PAR68], [0, Y_PAR68],
    ];
    w68N.build(out68N, P('brickold'), BRICK_68, nWins);
    g.set(P('concrete'), FASCIA_68);
    w68N.bar(13.28 / 2, Y_SOFFIT, 13.28, 0.42, 0.04, 0.10);
    // 1994 north-elevation entry door & concrete access ramp (with closed side skirt)
    const yND = tat(T_N68 - 0.6, 8.6);
    g.set(P('concrete'), FASCIA_68);
    w68N.bar(10.2, yND + 0.18, 1.24, 2.24, 0.02, 0.08);
    g.set(P('concrete'), [48, 52, 56]);
    w68N.bar(10.2, yND + 0.18, 1.06, 2.14, 0.035, 0.08);
    k.rbox(0.03, 0.22, 0.05, 0.01, { p: [18.83 - 10.2 + 0.36, yND + 1.15, T_N68 - 0.09], c: '#b8bec4', m: 0.8, g: 0.3 });
    g.set(P('concrete'), CONC);
    lbox(T_N68 - 1.45, T_N68, 7.6, 9.8, yND - 0.5, yND + 0.22);
    cbox(T_N68 - 1.45, T_N68, 7.6, 9.8, yND - 0.5, yND + 0.22);
    const rA = toV(T_N68 - 1.45, 9.8, yND + 0.22), rB = toV(T_N68 - 0.02, 9.8, yND + 0.22);
    const yRE = tat(T_N68 - 0.8, 12.8);
    const rC = toV(T_N68 - 0.02, 12.8, yRE + 0.02), rD = toV(T_N68 - 1.45, 12.8, yRE + 0.02);
    g.quad(rA, rB, rC, rD, [0, 1, 0], [0, 0, 1.43, 0, 1.43, 3, 0, 3]);
    g.quad(rA, rD, toV(T_N68 - 1.45, 12.8, yRE - 0.35), toV(T_N68 - 1.45, 9.8, yND - 0.35), toN(-1, 0), [0, 0, 3, 0, 3, 0.5, 0, 0.5]);
    col.quad(rA, rB, rC, rD);
    railing(T_N68 - 1.40, 7.65, T_N68 - 1.40, 12.75, yND + 0.12, 0.88);

    // NE notch & East wall of 1968 wing (v10..v13) with continuous foundation plinth & fascia band
    const yB68 = 73.68;
    const w68EN = new Wall(g, -11.75, 18.83, T_N68, 18.83);
    w68EN.build(rectCCW(0, 3.17, Y_SKIRT, yB68), P('concrete'), FOUND, []);
    w68EN.build(rectCCW(0, 3.17, yB68, Y_PAR68), P('brickold'), BRICK_68, [
      { s: 1.58, w: 1.15, y0: 78.00, y1: 80.05, cols: 1, rows: 2, style: 'modern' },
      { s: 1.58, w: 1.15, y0: 81.15, y1: 83.10, cols: 1, rows: 2, style: 'modern' },
    ]);
    g.set(P('concrete'), FASCIA_68);
    w68EN.bar(3.17 / 2, Y_SOFFIT, 3.17, 0.42, 0.04, 0.10);
    const w68NS = new Wall(g, -11.75, 20.32, -11.75, 18.83);
    w68NS.build(rectCCW(0, 1.49, Y_SKIRT, yB68), P('concrete'), FOUND, []);
    w68NS.build(rectCCW(0, 1.49, yB68, Y_PAR68), P('brickold'), BRICK_68, []);
    g.set(P('concrete'), FASCIA_68);
    w68NS.bar(1.49 / 2, Y_SOFFIT, 1.49, 0.42, 0.04, 0.10);
    const w68E = new Wall(g, 1.28, 20.32, -11.75, 20.32); // L = 13.03
    const eWins: Win[] = [];
    for (const s of [2.0, 4.9, 7.9, 10.9]) {
      eWins.push({ s, w: 1.28, y0: 74.35, y1: 76.25, cols: 2, rows: 1, style: 'modern' });
      eWins.push({ s, w: 1.28, y0: 78.00, y1: 80.05, cols: 2, rows: 2, style: 'modern' });
      eWins.push({ s, w: 1.28, y0: 81.15, y1: 83.10, cols: 2, rows: 2, style: 'modern' });
    }
    w68E.build(rectCCW(0, 13.03, Y_SKIRT, yB68), P('concrete'), FOUND, []);
    w68E.build(rectCCW(0, 13.03, yB68, Y_PAR68), P('brickold'), BRICK_68, eWins);
    g.set(P('concrete'), FASCIA_68);
    w68E.bar(13.03 / 2, Y_SOFFIT, 13.03, 0.42, 0.04, 0.10);
    // South wall of 1968 wing (t = 1.28, e = 13.50..20.32)
    const w68S = new Wall(g, 1.28, 13.50, 1.28, 20.32); // L = 6.82
    w68S.build(rectCCW(0, 6.82, Y_SKIRT, yB68), P('concrete'), FOUND, []);
    w68S.build(rectCCW(0, 6.82, yB68, Y_PAR68), P('brickold'), BRICK_68, [
      { s: 2.1, w: 1.28, y0: 74.35, y1: 76.25, cols: 2, rows: 1, style: 'modern' },
      { s: 4.8, w: 1.28, y0: 74.35, y1: 76.25, cols: 2, rows: 1, style: 'modern' },
      { s: 2.1, w: 1.28, y0: 78.00, y1: 80.05, cols: 2, rows: 2, style: 'modern' },
      { s: 4.8, w: 1.28, y0: 78.00, y1: 80.05, cols: 2, rows: 2, style: 'modern' },
      { s: 2.1, w: 1.28, y0: 81.15, y1: 83.10, cols: 2, rows: 2, style: 'modern' },
      { s: 4.8, w: 1.28, y0: 81.15, y1: 83.10, cols: 2, rows: 2, style: 'modern' },
    ]);
    g.set(P('concrete'), FASCIA_68);
    w68S.bar(6.82 / 2, Y_SOFFIT, 6.82, 0.42, 0.04, 0.10);
    // Light-grey flat roof (matches aerial.jpg) + parapet coping + small rooftop HVAC unit
    g.set(P('gravelroof'), ROOF_68);
    flatRect(T_N68, T_S68, E_W68, 18.83, Y_ROOF68, 1, true);
    flatRect(-11.75, 1.28, 18.83, 20.32, Y_ROOF68, 1, true);
    flatRect(T_S68, 1.28, 6.93, 18.83, Y_ROOF68, 1, true);
    g.set(P('concrete'), FASCIA_68);
    const cp = (t0: number, t1: number, e0: number, e1: number) => lbox(t0, t1, e0, e1, Y_ROOF68, Y_PAR68 + 0.08, true);
    cp(T_N68 - 0.05, T_N68 + 0.28, E_W68 - 0.05, 18.88);
    cp(T_N68, -4.35, E_W68 - 0.05, E_W68 + 0.26);
    cp(-4.35, T_S68, 4.98, 5.28);
    cp(T_S68 - 0.24, T_S68 + 0.04, 4.98, 6.96);
    cp(T_S68, 1.28, 6.90, 7.18);
    cp(T_N68, -11.75, 18.56, 18.88);
    cp(-11.78, -11.48, 18.56, 20.36);
    cp(-11.75, 1.32, 20.04, 20.36);
    cp(1.00, 1.32, 13.50, 20.36);
    g.set(P('metal'), [138, 142, 146]);
    lbox(-9.2, -7.0, 11.5, 13.8, Y_ROOF68, Y_ROOF68 + 0.85);
    lbox(-5.2, -3.8, 14.2, 15.6, Y_ROOF68, Y_ROOF68 + 0.55);
    // Colliders (preserving the walkable recessed overhang along the NW courtyard)
    cbox(T_N68, T_S68, E_REC68, 18.83, Y_SKIRT, Y_ROOF68);
    cbox(T_N68, T_S68, E_W68, E_REC68, Y_SOFFIT, Y_ROOF68);
    cbox(-11.75, 1.28, 18.83, 20.32, Y_SKIRT, Y_ROOF68);
    cbox(T_S68, 0.00, 6.93, 18.83, Y_SKIRT, Y_ROOF68);
    cbox(0.00, 1.28, 13.50, 18.83, Y_SKIRT, Y_ROOF68);
  }

  // =========================================================================
  // 4. NW COURTYARD (patio, raised wood deck, dye table, bench, string lights)
  // =========================================================================
  {
    const E_CW = -0.55;
    g.set(P('concrete'), CONC);
    lbox(-14.85, -2.34, E_CW, 7.25, 72.2, Y_COURT);
    cbox(-14.85, -2.34, E_CW, 7.25, 72.2, Y_COURT);
    // Raised wooden deck in front of the 1-story north porch
    const yD = 74.06;
    g.set(P('planks'), DECK);
    lbox(-5.30, -2.34, 0.15, 5.40, Y_COURT, yD);
    cbox(-5.30, -2.34, 0.15, 5.40, Y_COURT, yD);
    for (let i = 0; i < 2; i++) {
      const sy = Y_COURT + (i + 1) * (yD - Y_COURT) / 3;
      lbox(-5.96 + i * 0.33, -5.63 + i * 0.33, 0.45, 5.10, Y_COURT, sy);
    }
    col.quad(toV(-5.96, 0.45, Y_COURT), toV(-5.96, 5.10, Y_COURT), toV(-5.30, 5.10, yD), toV(-5.30, 0.45, yD));
    // Warm wood deck railing (leaving an entry opening on the east side)
    g.set(P('planks'), [126, 84, 46]);
    g.beam(toV(-5.22, 0.25, yD + 0.90), toV(-5.22, 3.65, yD + 0.90), 0.08);
    g.beam(toV(-5.22, 0.25, yD + 0.48), toV(-5.22, 3.65, yD + 0.48), 0.05);
    for (const pe of [0.25, 1.38, 2.52, 3.65]) lbox(-5.27, -5.17, pe - 0.05, pe + 0.05, yD, yD + 0.92);
    cwall(-5.22, 0.25, -5.22, 3.65, yD, yD + 0.92);
    // West courtyard brick retaining wall + concrete/lattice upper screen + built-in bench
    g.set(P('brickold'), BRICK_25);
    lbox(-14.6, -2.34, E_CW - 0.28, E_CW, 72.4, Y_COURT + 1.15);
    g.set(P('concrete'), STONE_D);
    lbox(-14.65, -2.30, E_CW - 0.33, E_CW + 0.04, Y_COURT + 1.15, Y_COURT + 1.24);
    // Brick planter pier at south end of courtyard wall
    g.set(P('brickold'), BRICK_25);
    lbox(-3.65, -2.34, E_CW - 0.30, 0.45, 72.4, Y_COURT + 1.48);
    g.set(P('concrete'), STONE_D);
    lbox(-3.70, -2.30, E_CW - 0.34, 0.50, Y_COURT + 1.48, Y_COURT + 1.58);
    // Alternating grey concrete & brown lattice panels atop the courtyard wall
    const lattice = (t0: number, t1: number, e: number, y0: number, y1: number) => {
      const w = t1 - t0, h = y1 - y0, c = '#6e492c';
      k.box(0.06, 0.06, w, { p: [e, y1 - 0.03, (t0 + t1) / 2], c, g: 0.85 });
      k.box(0.06, 0.06, w, { p: [e, y0 + 0.03, (t0 + t1) / 2], c, g: 0.85 });
      const step = 0.18, n = Math.ceil((w + h) / step);
      for (const sg of [-1, 1]) {
        for (let i = 0; i <= n; i++) {
          const zc = (sg > 0 ? t0 - h : t0) + i * step;
          // Clip diagonal line (z = zc + sg*(y - y0)) to [t0, t1] x [y0, y1]
          let ya = y0, yb = y1;
          const za = zc, zb = zc + sg * h;
          if (sg > 0) {
            if (za < t0) ya = y0 + (t0 - za);
            if (zb > t1) yb = y0 + (t1 - za);
          } else {
            if (za > t1) ya = y0 + (za - t1);
            if (zb < t0) yb = y0 + (za - t0);
          }
          if (yb - ya < 0.12) continue;
          const ym = (ya + yb) / 2, zm = zc + sg * (ym - y0), len = (yb - ya) * Math.SQRT2;
          k.box(0.025, len, 0.032, { p: [e + sg * 0.01, ym, zm], r: [sg * Math.PI / 4, 0, 0], c, g: 0.85 });
        }
      }
    };
    for (const [a, b, isLat] of [
      [-14.5, -11.4, false], [-11.4, -10.0, true], [-10.0, -6.9, false], [-6.9, -5.5, true], [-5.5, -3.65, false],
    ] as const) {
      if (isLat) lattice(a, b, E_CW - 0.14, Y_COURT + 1.24, Y_COURT + 1.88);
      else { g.set(P('concrete'), WALL_GR); lbox(a, b, E_CW - 0.24, E_CW - 0.04, Y_COURT + 1.24, Y_COURT + 1.90); }
    }
    cbox(-14.6, -2.34, E_CW - 0.28, E_CW, 72.4, Y_COURT + 1.90);
    // Built-in wooden bench along the inside of the brick wall
    g.set(P('planks'), [122, 108, 92]);
    lbox(-12.2, -5.2, E_CW, E_CW + 0.52, Y_COURT + 0.40, Y_COURT + 0.48, true);
    for (let bt = -11.9; bt <= -5.4; bt += 1.6) lbox(bt - 0.08, bt + 0.08, E_CW, E_CW + 0.46, Y_COURT, Y_COURT + 0.40);
    // Custom-painted 8x4 ft (2.44 x 1.22 m) SAE dye table with 4 corner cups & 2 dice (no chairs)
    const tc = -8.8, ec = 2.85, dw = 1.22, dl = 2.44, dh = 0.76, ty = Y_COURT + dh;
    const frameC = { c: '#23153d', g: 0.62 }, edgeC = { c: '#c8a038', g: 0.48 }, legC = { c: '#8f683e', g: 0.80 };
    // Plywood slab, gold-painted rim, 2x4 apron, 4 sturdy legs & lower cross-braces
    k.rbox(dw, 0.04, dl, 0.008, { p: [ec, ty - 0.02, tc], ...edgeC });
    k.box(dw - 0.10, 0.09, dl - 0.10, { p: [ec, ty - 0.085, tc], ...frameC });
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      k.box(0.085, dh - 0.04, 0.085, { p: [ec + sx * (dw / 2 - 0.11), Y_COURT + (dh - 0.04) / 2, tc + sz * (dl / 2 - 0.14)], ...legC });
    }
    for (const sz of [-1, 1]) k.box(dw - 0.22, 0.06, 0.05, { p: [ec, Y_COURT + 0.22, tc + sz * (dl / 2 - 0.14)], ...legC });
    k.box(0.05, 0.06, dl - 0.28, { p: [ec, Y_COURT + 0.22, tc], ...legC });
    const dtTex = dyeTableTex();
    if (dtTex) {
      const top = new THREE.Mesh(
        new THREE.PlaneGeometry(dw - 0.02, dl - 0.02),
        new THREE.MeshStandardMaterial({ map: dtTex, roughness: 0.34, metalness: 0.04, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }),
      );
      top.name = 'sae_dye_table_top';
      top.rotation.set(-Math.PI / 2, 0, Math.PI);
      top.position.set(ec, ty + 0.003, tc);
      top.receiveShadow = true;
      top.matrixAutoUpdate = false;
      top.updateMatrix();
      localGroup.add(top);
    }
    // 4 classic red party cups with white rolled rims seated in the 4 painted corner rings
    const cupX = (dw - 0.02) * (0.5 - 78 / 512), cupZ = (dl - 0.02) * (0.5 - 82 / 1024);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      const cx = ec + sx * cupX, cz = tc + sz * cupZ;
      k.cyl(0.049, 0.032, 0.125, { p: [cx, ty + 0.063, cz], c: '#c92027', g: 0.32 }, 14);
      k.tor(0.049, 0.0055, { p: [cx, ty + 0.125, cz], r: [Math.PI / 2, 0, 0], c: '#f4f2ec', g: 0.35 });
      k.cyl(0.044, 0.044, 0.006, { p: [cx, ty + 0.121, cz], c: '#e8e4da', g: 0.45 }, 12);
      k.cyl(0.041, 0.041, 0.008, { p: [cx, ty + 0.123, cz], c: '#c78c28', g: 0.15 }, 12);
    }
    // 2 white dice with dark pips resting on the table (slightly scaled for 3D readability)
    for (const [dx, dz, ry, pips] of [
      [-0.14, -0.34, 0.42, [[-0.009, -0.009], [0, 0], [0.009, 0.009], [-0.009, 0.009], [0.009, -0.009]]],
      [0.11, -0.22, -0.78, [[-0.009, -0.009], [0.009, -0.009], [-0.009, 0.009], [0.009, 0.009]]],
    ] as [number, number, number, [number, number][]][]) {
      const ds = 0.038, px = ec + dx, pz = tc + dz, cs = Math.cos(ry), sn = Math.sin(ry);
      k.rbox(ds, ds, ds, 0.006, { p: [px, ty + ds / 2 + 0.002, pz], r: [0, ry, 0], c: '#f5f4ef', g: 0.28 });
      for (const [u, v] of pips) {
        k.cyl(0.0038, 0.0038, 0.003, { p: [px + u * cs + v * sn, ty + ds + 0.002, pz - u * sn + v * cs], c: '#151518', g: 0.5 }, 6);
      }
    }
    cbox(tc - dl / 2, tc + dl / 2, ec - dw / 2, ec + dw / 2, Y_COURT, ty);
    // Overhead courtyard string lights anchored on solid brick piers (glow warmly at night)
    for (const [a, b] of [
      [[5.52, 79.6, -11.9], [-0.6, 75.45, -10.4]],
      [[5.52, 79.6, -6.7], [-0.6, 75.45, -6.0]],
      [[5.52, 79.6, -6.7], [0.15, 78.0, -2.3]],
    ] as const) {
      const mid: [number, number, number] = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 - 0.55, (a[2] + b[2]) / 2];
      const cv = new THREE.QuadraticBezierCurve3(new THREE.Vector3(...a), new THREE.Vector3(...mid), new THREE.Vector3(...b));
      k.add(new THREE.TubeGeometry(cv, 10, 0.012, 4, false), { c: '#222', g: 0.7 });
      for (let i = 1; i <= 7; i++) {
        const p = cv.getPoint(i / 8);
        k.sph(0.045, { p: [p.x, p.y - 0.05, p.z], c: '#ffe8ad', g: 0.2, e: 2.5 }, 6);
      }
    }

    // NW front-lawn grey concrete + brown wood-lattice privacy screen wall (t = -2.34..10.95, e = -1.65)
    const E_SW = -1.65, ySW = 74.92;
    for (const [a, b, isLat] of [
      [-2.34, 1.85, false], [1.85, 3.10, true], [3.10, 7.20, false], [7.20, 8.45, true], [8.45, 10.95, false],
    ] as const) {
      const yb = Math.min(tat(a, E_SW), tat(b, E_SW));
      if (isLat) {
        g.set(P('concrete'), WALL_GR);
        lbox(a, b, E_SW - 0.12, E_SW + 0.12, yb - 0.5, yb + 0.12);
        lattice(a, b, E_SW, yb + 0.12, ySW - 0.04);
      } else {
        g.set(P('concrete'), WALL_GR);
        lbox(a, b, E_SW - 0.12, E_SW + 0.12, yb - 0.5, ySW);
      }
    }
    // Short return connecting front screen wall to the courtyard wall & north porch
    g.set(P('concrete'), WALL_GR);
    lbox(-2.34, -2.10, E_SW - 0.12, E_CW, 72.5, ySW);
    cbox(-2.34, 10.95, E_SW - 0.14, E_SW + 0.14, 72.5, ySW);
  }

  // =========================================================================
  // 5. FRONT ENTRANCE STEPS, TWIN GOLD LIONS, WALKWAY & RETAINING WALL
  // =========================================================================
  {
    const sHalf = 1.56; // 3.12 m wide concrete stair centered on T_DOOR (13.92)
    const tL = T_DOOR - sHalf, tR = T_DOOR + sHalf;
    const eLand = -0.95, eFoot = -3.05, yFoot = tat(T_DOOR, eFoot) + 0.03;
    // Entry landing spanning across the recessed portal & meeting the canted bay
    g.set(P('concrete'), CONC);
    lbox(tL - 0.15, tR + 0.15, eLand, E_REC + 0.45, 72.0, Y_F1);
    cbox(tL - 0.15, tR + 0.15, eLand, E_REC + 0.45, 72.0, Y_F1);
    // 6 wide concrete steps
    const ns = 6, run = (eLand - eFoot) / ns;
    for (let i = 0; i < ns; i++) {
      const sy = yFoot + (i + 1) * (Y_F1 - yFoot) / (ns + 1);
      const ea = eFoot + i * run, eb = ea + run + 0.02;
      g.set(P('concrete'), i % 2 ? CONC : CONC_D);
      lbox(tL, tR, ea, eb, 72.0, sy);
    }
    // Smooth walkable ramp collider over the upper steps
    col.quad(toV(tL, eFoot, yFoot), toV(tR, eFoot, yFoot), toV(tR, eLand, Y_F1), toV(tL, eLand, Y_F1));

    // Dark charcoal-indigo cheek walls & lower lion pedestals flanking the steps
    const yPed = yFoot + 0.36;
    for (const sg of [-1, 1] as const) {
      const ct = sg < 0 ? tL - 0.26 : tR + 0.26;
      const eBack = sg < 0 ? 0.28 : E_REC;
      g.set(P('concrete'), PED);
      lbox(ct - 0.26, ct + 0.26, -2.42, eBack, 72.0, Y_F1 + 0.16);
      g.set(P('concrete'), [52, 50, 64]);
      lbox(ct - 0.29, ct + 0.29, -2.45, eBack, Y_F1 + 0.16, Y_F1 + 0.23, true);
      cbox(ct - 0.26, ct + 0.26, -2.42, eBack, 72.0, Y_F1 + 0.23);
      // Lower pedestal carrying the seated gold lion
      const pt = sg < 0 ? tL - 0.46 : tR + 0.46;
      g.set(P('concrete'), PED);
      lbox(pt - 0.44, pt + 0.44, -3.76, -2.42, 72.0, yPed);
      g.set(P('concrete'), [52, 50, 64]);
      lbox(pt - 0.47, pt + 0.47, -3.79, -2.39, yPed - 0.05, yPed + 0.02, true);
      cbox(pt - 0.44, pt + 0.44, -3.76, -2.42, 72.0, yPed + 0.02);
      // Seated antique-gold lion facing directly west (-x in localGroup, so rotY = -PI/2)
      const lion = new THREE.Mesh(buildLionGeo(sg), KM);
      lion.name = sg < 0 ? 'sae_lion_north' : 'sae_lion_south';
      lion.position.set(-3.10, yPed + 0.02, pt);
      lion.rotation.y = -Math.PI / 2;
      lion.scale.setScalar(1.06);
      lion.castShadow = lion.receiveShadow = true;
      lion.matrixAutoUpdate = false;
      lion.updateMatrix();
      localGroup.add(lion);
      cbox(pt - 0.34, pt + 0.34, -3.66, -2.54, yPed + 0.02, yPed + 1.54);
    }

    // Small white house sign on a wood post just north of the left lion (post sits behind board)
    const ySg = tat(10.65, -3.02);
    k.box(0.08, 1.48, 0.08, { p: [-2.99, ySg + 0.68, 10.65], c: '#7d5b3a', g: 0.85 });
    k.rbox(0.06, 0.38, 0.72, 0.015, { p: [-3.06, ySg + 1.32, 10.65], c: '#e5e0d5', g: 0.68 });
    decal(lawnSignTex(), 0.68, 0.34, -3.096, ySg + 1.32, 10.65, -Math.PI / 2, { rough: 0.65 });

    // Brick-paved front walkway gently angling from the upper steps to the lower sidewalk steps
    const tLow = 14.90, eLowTop = -7.85, eLowBot = swE(tLow) + 1.28;
    const segs = 6, hw = 1.22;
    for (let i = 0; i < segs; i++) {
      const f0 = i / segs, f1 = (i + 1) / segs;
      const e0 = eFoot + (eLowTop - eFoot) * f0, e1 = eFoot + (eLowTop - eFoot) * f1;
      const tc0 = T_DOOR + (tLow - T_DOOR) * f0, tc1 = T_DOOR + (tLow - T_DOOR) * f1;
      const p = (t: number, e: number, dy: number) => toV(t, e, tat(t, e) + dy);
      const len = Math.hypot(e1 - e0, tc1 - tc0);
      g.set(P('brickold'), WALK_BR);
      g.quad(p(tc0 - hw, e0, 0.065), p(tc0 + hw, e0, 0.065), p(tc1 + hw, e1, 0.065), p(tc1 - hw, e1, 0.065), [0, 1, 0], [0, 0, hw * 2, 0, hw * 2, len, 0, len]);
      // Continuous angled stone edging curbs following the walkway slope
      g.set(P('concrete'), CONC_D);
      for (const sg of [-1, 1]) {
        const a = p(tc0 + sg * (hw + 0.08), e0, 0.05), b = p(tc1 + sg * (hw + 0.08), e1, 0.05);
        g.beam(a, b, 0.16);
      }
    }
    // Lower flight of concrete steps from the raised lawn down to the 17th Ave NE sidewalk
    const yLT = tat(tLow, eLowTop) + 0.065, yLB = tat(tLow, eLowBot) + 0.03;
    const nls = 5, lrun = (eLowTop - eLowBot) / nls;
    for (let i = 0; i < nls; i++) {
      const ea = eLowBot + i * lrun, eb = ea + lrun + 0.03;
      const sy = Math.max(yLB + (i + 1) * (yLT - yLB) / nls, tat(tLow, eb) + 0.05);
      g.set(P('concrete'), i % 2 ? CONC : CONC_D);
      lbox(tLow - 1.28, tLow + 1.28, ea, eb, yLB - 0.5, sy);
    }
    col.quad(toV(tLow - 1.28, eLowBot, yLB), toV(tLow + 1.28, eLowBot, yLB), toV(tLow + 1.28, eLowTop, yLT), toV(tLow - 1.28, eLowTop, yLT));
    // Low purple-slate painted cheek curbs flanking the lower steps (seen in 17th Ave NE photos)
    g.set(P('concrete'), CURB_PU);
    for (const sg of [-1, 1]) {
      const ct = tLow + sg * 1.48;
      for (let i = 0; i < 3; i++) {
        const ea = eLowBot + i * (eLowTop - eLowBot) / 3, eb = ea + (eLowTop - eLowBot) / 3 + 0.02;
        const sy = yLB + (i + 1) * (yLT - yLB) / 3 + 0.16;
        lbox(ct - 0.20, ct + 0.20, ea, eb, yLB - 0.4, sy);
      }
    }

    // Low rough-stone retaining wall along the 17th Ave NE sidewalk edge (broken for the lower steps)
    for (const [ta, tb] of [[-14.5, tLow - 1.68], [tLow + 1.68, 26.2]] as const) {
      const nb = Math.ceil((tb - ta) / 1.35), step = (tb - ta) / nb;
      for (let i = 0; i < nb; i++) {
        const tm = ta + (i + 0.5) * step, em = swE(tm) + 1.68;
        const yb = tat(tm, em - 0.25), yt = Math.max(yb + 0.42, tat(tm, em + 0.85) + 0.18);
        g.set(P('concrete'), i % 2 ? ROCK : [76, 75, 72]);
        lbox(tm - step * 0.49, tm + step * 0.49, em - 0.22, em + 0.22, yb - 0.4, yt);
      }
    }
    // Low stepped brick/stone retaining curb along the NE 45th St south yard (stops at the back lot)
    for (let i = 0; i < 11; i++) {
      const e0 = -2.0 + i * 1.50, e1 = e0 + 1.48, em = (e0 + e1) / 2, tm = 29.45;
      const yb = tat(tm, em);
      g.set(P('brickold'), BRICK_25D);
      lbox(tm - 0.18, tm + 0.18, e0, e1, yb - 0.45, yb + 0.42);
      g.set(P('concrete'), STONE_D);
      lbox(tm - 0.22, tm + 0.22, e0, e1, yb + 0.42, yb + 0.50);
    }
  }

  // =========================================================================
  // 5b. NORTH (SIDE) & EAST (BACK) PARKING LOTS (stripes, wheel stops, curbs, dumpster)
  // =========================================================================
  {
    // Terrain-hugging off-white painted stall stripes merged into one draw call
    const sp: number[] = [], sn: number[] = [], si: number[] = [];
    const stripe = (t0: number, e0: number, t1: number, e1: number, w = 0.12) => {
      const dt = t1 - t0, de = e1 - e0, L = Math.hypot(dt, de);
      if (L < 0.05) return;
      const segs = Math.max(1, Math.ceil(L / 0.85));
      // Perpendicular in local (x=e, z=t) plane
      const pe = (-dt / L) * (w / 2), pt = (de / L) * (w / 2);
      for (let i = 0; i < segs; i++) {
        const f0 = i / segs, f1 = (i + 1) / segs;
        const at = t0 + dt * f0, ae = e0 + de * f0, bt = t0 + dt * f1, be = e0 + de * f1;
        const base = sp.length / 3;
        for (const [tt, ee] of [[at - pt, ae - pe], [at + pt, ae + pe], [bt + pt, be + pe], [bt - pt, be - pe]] as const) {
          sp.push(ee, tat(tt, ee) + 0.04, tt);
          sn.push(0, 1, 0);
        }
        // In (x=e, y, z=t), (p1-p0) x (p2-p0) points +y (CCW from above)
        si.push(base, base + 1, base + 2, base, base + 2, base + 3);
      }
    };
    const wheelStop = (t: number, e: number, alongE: boolean) => {
      const y = tat(t, e);
      g.set(P('concrete'), [176, 174, 168]);
      if (alongE) lbox(t - 0.10, t + 0.10, e - 0.82, e + 0.82, y - 0.18, y + 0.13);
      else lbox(t - 0.82, t + 0.82, e - 0.10, e + 0.10, y - 0.18, y + 0.13);
    };
    const curbRun = (t0: number, e0: number, t1: number, e1: number, h = 0.18) => {
      const L = Math.hypot(t1 - t0, e1 - e0), n = Math.max(1, Math.ceil(L / 1.8));
      g.set(P('concrete'), CONC_D);
      for (let i = 0; i < n; i++) {
        const f0 = i / n, f1 = (i + 1) / n;
        const a = toV(t0 + (t1 - t0) * f0, e0 + (e1 - e0) * f0, tat(t0 + (t1 - t0) * f0, e0 + (e1 - e0) * f0) + h * 0.45);
        const b = toV(t0 + (t1 - t0) * f1, e0 + (e1 - e0) * f1, tat(t0 + (t1 - t0) * f1, e0 + (e1 - e0) * f1) + h * 0.45);
        g.beam(a, b, 0.22);
      }
    };

    // North side lot: 8 perpendicular stalls along the north edge (opposite 1968 wing)
    for (let i = 0; i <= 8; i++) stripe(-29.7, i * 2.8, -25.0, i * 2.8);
    for (let i = 0; i < 8; i++) wheelStop(-29.15, 1.4 + i * 2.8, true);
    // North side lot: 3 perpendicular stalls along 1968 north wall, east of the access ramp (e = 7.6..12.8)
    for (let i = 0; i <= 3; i++) stripe(-19.9, 13.4 + i * 2.8, -15.3, 13.4 + i * 2.8);
    for (let i = 0; i < 3; i++) wheelStop(-15.85, 14.8 + i * 2.8, true);
    // Perimeter curbs framing the north lot (leaving east alley and NW courtyard entrance open)
    curbRun(-30.55, -2.75, -30.55, 23.6, 0.20);
    curbRun(-30.55, -2.75, -14.85, -2.75, 0.20);
    curbRun(-14.85, -2.75, -14.85, -0.83, 0.20);

    // East (back) lot: 2 stalls north of rear service door, 1 south of it (t=8.0..11.2 kept clear)
    for (const st of [2.4, 5.2, 8.0, 11.2, 14.0]) stripe(st, 14.1, st, 18.9);
    for (const st of [3.8, 6.6, 12.6]) wheelStop(st, 14.65, false);
    // 5 stalls along the SE 1925 bump-out down to the NE 45th St sidewalk
    for (let i = 0; i <= 5; i++) stripe(15.4 + i * 2.7, 15.0, 15.4 + i * 2.7, 19.8);
    for (let i = 0; i < 5; i++) wheelStop(16.75 + i * 2.7, 15.55, false);
    // 2 parallel stalls along the 1968 wing east wall
    stripe(-10.8, 23.1, 0.8, 23.1);
    for (const st of [-10.8, -5.0, 0.8]) stripe(st, 20.6, st, 23.1);
    // Low concrete curb separating the SE back lot from the NE 45th St sidewalk (alley stays open)
    curbRun(29.55, 14.55, 29.55, 23.15, 0.20);

    // Dark-green alley dumpster + blue recycling bin tucked in the NE notch (t=-13.3, e=19.8)
    const yDm = tat(-13.3, 19.85);
    k.box(1.22, 1.18, 1.92, { p: [19.85, yDm + 0.59, -13.3], c: '#234a32', m: 0.35, g: 0.62 });
    for (const sz of [-0.47, 0.47]) {
      k.rbox(1.28, 0.08, 0.90, 0.02, { p: [19.85, yDm + 1.21, -13.3 + sz], r: [0, 0, -0.06], c: '#1b1d20', g: 0.65 });
    }
    for (const sz of [-0.99, 0.99]) k.box(0.55, 0.14, 0.08, { p: [19.85, yDm + 0.58, -13.3 + sz], c: '#1a3826', m: 0.4, g: 0.6 });
    cbox(-14.28, -12.32, 19.22, 20.48, yDm - 0.3, yDm + 1.26);
    const yRb = tat(-11.95, 20.95);
    k.rbox(0.62, 0.96, 0.68, 0.04, { p: [20.95, yRb + 0.48, -11.95], c: '#1f4e8c', g: 0.55 });
    k.rbox(0.65, 0.08, 0.72, 0.02, { p: [20.95, yRb + 0.98, -11.95], c: '#183d6e', g: 0.55 });

    const sg = new THREE.BufferGeometry();
    sg.setAttribute('position', new THREE.Float32BufferAttribute(sp, 3));
    sg.setAttribute('normal', new THREE.Float32BufferAttribute(sn, 3));
    sg.setIndex(si);
    sg.computeBoundingSphere();
    const sm = new THREE.Mesh(sg, new THREE.MeshStandardMaterial({
      color: '#d8d5ca', roughness: 0.9,
      polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
    }));
    sm.name = 'sae_parking_stripes';
    sm.receiveShadow = true;
    sm.matrixAutoUpdate = false;
    sm.updateMatrix();
    localGroup.add(sm);
  }

  // =========================================================================
  // 6. FOUNDATION LANDSCAPING (leaf-card shrubs, pink rhododendron & small tree)
  // =========================================================================
  {
    const mkBush = (tex: THREE.CanvasTexture | null, clusters: [number, number, number, number, number, number, number][], seed: number) => {
      if (!tex) return;
      const R = new Rng(seed), lp: number[] = [], ln: number[] = [], lu: number[] = [], li: number[] = [];
      const V = THREE.Vector3, up = new V(0, 1, 0);
      for (const [e, y, t, rx, ry, rz, count] of clusters) {
        const ctr = new V(e, y, t);
        for (let i = 0; i < count; i++) {
          const th = R.r(0, Math.PI * 2), ph = Math.acos(R.r(-0.7, 1)), rad = 0.35 + 0.65 * Math.cbrt(R.n());
          const p = new V(e + Math.sin(ph) * Math.cos(th) * rx * rad, y + Math.cos(ph) * ry * rad, t + Math.sin(ph) * Math.sin(th) * rz * rad);
          const out = p.clone().sub(ctr).normalize();
          const nrm = out.clone().lerp(new V(R.r(-1, 1), R.r(-0.2, 1), R.r(-1, 1)), 0.55).normalize();
          const ref = new V(R.r(-1, 1), R.r(-1, 1), R.r(-1, 1)).normalize();
          const u = new V().crossVectors(nrm, ref).normalize();
          const v = new V().crossVectors(nrm, u);
          const sz = R.r(0.58, 0.96) * Math.min(1.25, Math.max(0.65, (rx + rz) * 0.45));
          const q = out.clone().lerp(up, 0.42).normalize();
          const base = lp.length / 3;
          for (const [a, b] of [[-0.5, -0.5], [0.5, -0.5], [0.5, 0.5], [-0.5, 0.5]] as const) {
            lp.push(p.x + (u.x * a + v.x * b) * sz, p.y + (u.y * a + v.y * b) * sz, p.z + (u.z * a + v.z * b) * sz);
            ln.push(q.x, q.y, q.z);
            lu.push(a + 0.5, b + 0.5);
          }
          li.push(base, base + 1, base + 2, base, base + 2, base + 3);
        }
      }
      const bg = new THREE.BufferGeometry();
      bg.setAttribute('position', new THREE.Float32BufferAttribute(lp, 3));
      bg.setAttribute('normal', new THREE.Float32BufferAttribute(ln, 3));
      bg.setAttribute('uv', new THREE.Float32BufferAttribute(lu, 2));
      bg.setIndex(li);
      bg.computeBoundingSphere();
      const mat = new THREE.MeshStandardMaterial({ map: tex, alphaTest: 0.38, side: THREE.DoubleSide, roughness: 0.88 });
      const m = new THREE.Mesh(bg, mat);
      m.castShadow = m.receiveShadow = true;
      m.matrixAutoUpdate = false;
      m.updateMatrix();
      localGroup.add(m);
    };
    const bark = { c: '#4a3a2b', g: 0.92 };
    // Woody stems for the pink rhododendron & small multi-stem ornamental tree in front of the south gable
    const yRh = tat(4.8, -2.55);
    for (const [de, dt, rz, rx] of [[-0.1, -0.25, 0.15, -0.2], [0.05, 0.2, -0.1, 0.22], [0.0, 0.0, 0.08, 0.05]]) {
      k.cyl(0.04, 0.075, 1.35, { p: [-2.55 + de, yRh + 0.62, 4.8 + dt], r: [rx, 0, rz], ...bark }, 6);
    }
    const yTr = tat(20.15, -2.05);
    for (const [de, dt, rz, rx, h] of [[-0.08, -0.12, 0.18, -0.22, 2.3], [0.06, 0.14, -0.12, 0.24, 2.45], [-0.04, 0.02, 0.10, 0.04, 2.6]]) {
      k.cyl(0.045, 0.095, h, { p: [-2.05 + de, yTr + h * 0.46, 20.15 + dt], r: [rx, 0, rz], ...bark }, 7);
    }
    // Pink-flowering rhododendron in front of the north screen wall (sae+house+1.jpg)
    mkBush(foliageTex(true), [
      [-2.55, yRh + 1.45, 4.8, 0.95, 0.95, 1.55, 110],
      [-2.45, yRh + 1.05, 3.8, 0.75, 0.70, 0.85, 50],
      [-2.45, yRh + 1.15, 5.8, 0.75, 0.75, 0.85, 50],
    ], 311);
    // Evergreen broadleaf shrubs & airy small ornamental tree (keeps south-gable windows visible)
    const y = (t: number, e: number) => tat(t, e);
    mkBush(foliageTex(false), [
      [-2.35, y(0.2, -2.35) + 0.85, 0.2, 0.75, 0.80, 1.20, 68],      // north screen wall shrub
      [-2.25, y(9.5, -2.25) + 0.55, 9.5, 0.55, 0.52, 0.72, 42],      // low shrub left of lawn sign
      [-1.05, y(16.65, -1.05) + 1.10, 16.65, 0.82, 0.95, 0.95, 78],  // bush right of front door/lion
      [-2.05, yTr + 2.85, 20.15, 1.25, 1.10, 1.65, 115],             // small ornamental tree crown
      [-1.95, yTr + 2.25, 19.25, 0.85, 0.75, 0.90, 46],              // ornamental tree lower-left lobe
      [-1.95, yTr + 2.35, 21.15, 0.85, 0.78, 0.90, 46],              // ornamental tree lower-right lobe
      [-1.15, y(23.2, -1.15) + 0.82, 23.2, 0.75, 0.78, 0.95, 58],    // SW corner shrub
      [1.4, y(28.3, 1.4) + 0.75, 28.3, 1.05, 0.72, 0.72, 54],        // NE 45th St south yard
      [12.8, y(28.3, 12.8) + 0.80, 28.3, 1.10, 0.76, 0.72, 54],      // NE 45th St south yard
      [-0.08, Y_COURT + 1.88, -3.0, 0.52, 0.42, 0.62, 36],           // courtyard brick planter pier
      // Evergreen hedge along the north parking lot edge in front of 4524 17th Ave NE (#2361)
      ...Array.from({ length: 12 }, (_, i): [number, number, number, number, number, number, number] => {
        const he = -1.2 + i * 2.15;
        return [he, y(-31.55, he) + 1.15, -31.55, 1.35, 1.18, 0.78, 52];
      }),
    ], 709);
  }

  const kitMesh = new THREE.Mesh(k.geo(), KM);
  kitMesh.castShadow = kitMesh.receiveShadow = true;
  kitMesh.matrixAutoUpdate = false;
  kitMesh.updateMatrix();
  localGroup.add(kitMesh);
  extra.push(localGroup);

  return { g, col, extra };
}
