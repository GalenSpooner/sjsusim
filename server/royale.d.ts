export interface Site { id: string; n: string; word: string; x: number; z: number; riddle: string }
export interface Place { n: string; x: number; z: number }
export interface Color { n: string; c: string }
export interface Stone extends Site { puzzle: 'simon' | 'lights' | 'slide'; color: Color; digit: number }
export interface Clue { kind: 'riddle' | 'cipher' | 'compass' | 'map'; text: string; code?: string; shift?: number }
export interface Plan { seed: number; stones: Stone[]; vault: Place; code: number[]; clues: Clue[]; lights: number[]; slide: number[]; simon: number[]; turn: number; bus: { x0: number; z0: number; x1: number; z1: number; y: number; ms: number }; boxSeed: number }
export type Sab = 'peel' | 'glitter' | 'email' | 'goose';
export interface Player { id: string; in: boolean; step: number; inv: Sab[] }
export interface RoyaleState { phase: 'wait' | 'lobby' | 'run' | 'over'; seed: number; at: number; until: number; winner: { id: string; ms: number } | null; taken: number[]; players: Player[] }
export const SITES: Site[], ANCHORS: Place[], VAULTS: Place[], COLORS: Color[], PUZZLES: string[], SABS: Sab[];
export const BOXES: number, BOX_MS: number, LOBBY_MS: number, MAX_MS: number, SHOW_MS: number, BUS_SPEED: number, BUS_Y: number, BUS_HALF: number, MOST: number, VAULT_REACH: number;
export function rng(seed: number): () => number;
export function bearing(ax: number, az: number, bx: number, bz: number): string;
export function caesar(w: string, k: number): string;
export function feet(m: number): number;
export function lightsPress(b: number[], i: number): number[];
export function slideMoves(b: number[]): number[];
export function plan(seed: number): Plan;
export function busAt(p: Plan, t: number): { k: number; x: number; z: number; y: number; yaw: number };
export class Royale {
  constructor(o?: { lobbyMs?: number; min?: number });
  phase: RoyaleState['phase']; seed: number; at: number; until: number; winner: RoyaleState['winner']; players: Map<string, Player>; taken: Map<number, number>; lobbyMs: number; min: number;
  readonly plan: Plan;
  reset(seed?: number): void;
  tick(now: number, ids: string[]): boolean;
  step(id: string, n: number): boolean;
  claim(id: string, code: number[], x: number, z: number, now: number): boolean;
  box(id: string, i: number, now: number, pick?: number): Sab | null;
  use(id: string, k: Sab): boolean;
  state(): RoyaleState;
}
