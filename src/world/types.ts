import { STYLES } from './spec';

export interface WorldMeta { origin: [number, number]; x0: number; z0: number; w: number; h: number; cell: number; hmin: number; hs: number; lake: number; chunk: number; chunks: [number, number][]; play: number[]; campus: number[][]; places: { n: string; x: number; z: number }[] }
export type Roof = { t: 'g'; r: number[][] } | { t: 'f'; u: { p: number[]; h?: number[][]; y0: number; y1: number }[] } | { t: 'k'; b: [number, number, number[], number[][], [number[], number[][]][]][]; f: [number, number[], number[][]][] };
export interface BData { i: number; p: number[]; h?: number[][]; g: number; gm: number; e: number; tp: number; r: Roof; s: string; c: string; rc: string; f: number; en?: [number, number, number, number, number][]; bg?: number; uw?: number; n?: string }
export interface RData { k: string; c: string; w: number; p: number[]; x?: number; o?: number; la?: number; sv?: string }
export interface AData { k: string; p: number[]; h?: number[][]; sp?: string; fr?: number[] }
export type Prop = [string, number, number, number, string?];
export interface ChunkData { b?: BData[]; r?: RData[]; a?: AData[]; t?: number[]; p?: Prop[]; v?: [number, number, number][]; w?: { k: string; h: number; p: number[] }[]; s?: { p: number[]; w: number }[]; d?: { p: number[]; w: number; c: string; k: string }[] }
export interface Poi { n: string; k: string; b: number; x: number; z: number; nx: number; nz: number; uw: number }
export interface RegEntry { i: number; name: string; named: boolean; ref?: string; aliases: string[]; x: number; z: number; area: number; height: number; floors: number; kind?: string; use?: string; built?: string; entrances: { x: number; z: number; main: number; source: string }[] }

/** Bilinear terrain sampler used by both threads. */
export class Terrain {
  constructor(public m: WorldMeta, public d: Uint16Array) { }
  at(x: number, z: number): number {
    const { x0, z0, w, h, cell, hmin, hs } = this.m, d = this.d;
    const c = Math.min(Math.max((x - x0) / cell - .5, 0), w - 1.001), r = Math.min(Math.max((z - z0) / cell - .5, 0), h - 1.001);
    const i = c | 0, j = r | 0, a = c - i, b = r - j, k = j * w + i;
    return hmin + hs * ((d[k] * (1 - a) + d[k + 1] * a) * (1 - b) + (d[k + w] * (1 - a) + d[k + w + 1] * a) * b);
  }
  normal(x: number, z: number, o: number[] = []): number[] {
    const e = 1.5, nx = this.at(x - e, z) - this.at(x + e, z), nz = this.at(x, z - e) - this.at(x, z + e), l = Math.hypot(nx, 2 * e, nz);
    o[0] = nx / l; o[1] = 2 * e / l; o[2] = nz / l; return o;
  }
}

/** Floor levels shared by exterior shader, doors and interiors. */
export function levels(b: BData, T: Terrain): { y0: number; fh: number; nf: number; nb: number } {
  const main = b.en?.find(e => e[4]) ?? b.en?.[0];
  const top = b.g + b.e;
  let y0 = main ? T.at(main[0] + main[2], main[1] + main[3]) + .06 : b.g + .1;
  y0 = Math.min(Math.max(y0, b.g), Math.max(b.g, Math.min(b.gm + .3, top - 2.6)));
  const av = top - y0 - .25, st = STYLES[b.s];
  let nf = Math.max(1, b.f);
  const mn = b.s === 'house' || b.s === 'panel' || b.s === 'brick' ? 2.55 : 3;
  while (nf > 1 && av / nf < mn) nf--;
  const pref = b.s === 'industrial' || b.s === 'shed' ? 9 : 5.4;
  while (av / nf > pref) nf++;
  const fh = Math.max(st.bay > 20 ? 2.3 : 2.5, av / nf);
  return { y0, fh, nf, nb: Math.max(0, Math.round((y0 - b.g) / fh - .15)) };
}
export const pts = (p: number[]) => { const o: [number, number][] = []; for (let i = 0; i < p.length; i += 2) o.push([p[i], p[i + 1]]); return o; };
export function inPoly(x: number, z: number, p: number[]): boolean {
  let c = false;
  for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) if ((p[i + 1] > z) !== (p[j + 1] > z) && x < (p[j] - p[i]) * (z - p[i + 1]) / (p[j + 1] - p[i + 1]) + p[i]) c = !c;
  return c;
}
export const areaOf = (p: number[]) => { let a = 0; for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) a += p[j] * p[i + 1] - p[i] * p[j + 1]; return a / 2; };
export const hash = (a: number, b = 0) => { let h = (a * 374761393 + b * 668265263) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
export class Rng { constructor(public s: number) { } n() { this.s = (this.s + 0x6D2B79F5) | 0; let t = Math.imul(this.s ^ (this.s >>> 15), 1 | this.s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; } r(a: number, b: number) { return a + (b - a) * this.n(); } i(n: number) { return (this.n() * n) | 0; } pick<T>(a: readonly T[]): T { return a[(this.n() * a.length) | 0]; } }
