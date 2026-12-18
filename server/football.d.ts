export type Phase = 'lobby' | 'intro' | 'huddle' | 'set' | 'live' | 'dead' | 'end';
export type Job = 'QB' | 'RB' | 'WR' | 'TE' | 'LINE';
export interface Opp { n: string; s: string; nick: string; a: string; b: string; k: number }
export interface Play { n: string; d: string; r?: Record<string, number[][]>; run?: number[][]; kick?: number }
export interface Stat { td: number; yds: number; tk: number; int: number }
export interface FootState { ph: Phase; end: number; cap: string; crew: string[]; bench: string[]; wish: Record<string, Job>; votes: Record<string, Partial<Record<Job, string>>>; who: string[]; opp: number; score: number[]; half: number; poss: number; los: number; first: number; down: number; play: string; caller: string; log: string; stats: Record<string, Stat>; won: boolean; clock: number; stop: boolean; t: number }
export interface FootEvent { k: 'snap' | 'throw' | 'kick' | 'hand' | 'catch' | 'int' | 'hit' | 'broken' | 'score' | 'turn' | 'first' | 'tackle' | 'sack' | 'miss' | 'punt' | 'half' | 'end'; text?: string; m?: number; c?: number; t?: number; n?: number; won?: boolean; tie?: boolean; crew?: string[] }
export interface FootMsg { g: FootState | null; ev?: FootEvent[] }
export interface Mover { x: number; y: number; vx: number; vy: number; yaw: number }
export interface Man extends Mover { t: number; i: number; who: string; st: number; gas: number; in: number[]; inAt: number }
export const STEP: number, HALF: number, WIDE: number, MAX: number, LOBBY_MS: number, ALONE_MS: number, INTRO: number, OUTRO: number, SNAP_BYTES: number, PH: Phase[], OFF: string[], DEF: string[], NUM: number[], JOBS: Record<Job, number[]>, OPPS: Opp[], FO: number[][], PLAYS: Record<string, Play>;
export function drive(m: Mover, wx: number, wy: number, dt: number): void;
export function paceOf(i: number, off: boolean, sprint: boolean, tired: boolean): number;
export class Football {
  constructor(rnd?: () => number); g: (FootState & { men: Man[]; ball: { x: number; y: number; z: number; h: number; air: number } }) | null; was: number; dirty: boolean; readonly on: boolean; has(id: string): boolean; man(id: string): number;
  open(id: string, now: number, alone: boolean): boolean; join(id: string): boolean; quit(id: string): boolean; wish(id: string, p: string): boolean; vote(id: string, p: string, who: string): boolean; go(id: string): boolean;
  input(id: string, x: number, y: number, sprint: boolean, now: number): void; pick(id: string, p: string): boolean; act(id: string, q?: number): boolean; throwTo(id: string, to: number): boolean; tick(now: number): boolean; state(): FootState | null; take(): FootMsg; snap22(now: number): Uint8Array;
}
