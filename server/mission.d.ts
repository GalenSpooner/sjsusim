import type { WsuState } from './wsu.js';
export type Kind = 'gubby' | 'rainier' | 'wsu';
export interface Mate { id: string; name: string; /** Cups on the tray, or rocks shot down. */ c: number; skip?: boolean }
export interface GubbyState { k: 'gubby'; by: string; seed: number; team: Mate[]; at: number; no: number; phase: 'run' | 'win'; cups: number; /** For each fountain: cups left, and when it runs again. */ wells: [number, number][] }
export interface RainierState { k: 'rainier'; by: string; seed: number; team: Mate[]; at: number; no: number; phase: 'intro' | 'run' | 'win' | 'lose'; runAt: number; hp: number[]; /** Rocks that are over: 1 shot down, 2 landed. */ gone: Record<string, 1 | 2>; /** Share of each damaged rock that is left. */ left: Record<string, number>; hit?: number }
export interface MissionState { gubby: GubbyState | null; rainier: RainierState | null; wsu: WsuState | null; /** Which wall carries the paint. */ wall: number }
export function votes(n: number): number; /** The phases of each mission that are scenes, and can be skipped. */ export const SCENE: Record<Kind, string[]>;
export interface Rock { id: number; at: number; fly: number; k: number; r: number; boss: boolean; from: [number, number, number]; to: [number, number, number] }
export interface MissionOp { k: Kind; op: 'start' | 'join' | 'leave' | 'fill' | 'spill' | 'give' | 'skip' | 'zap' | 'hurt' | 'take' | 'up'; i?: number; n?: number; r?: number; ms?: number; again?: boolean }
export const KINDS: Kind[]; export const MAX_TEAM: number; export const GUBBY: { x: number; z: number }; export const CUPS: number; export const TRAY: number; export const DRY_MS: number; export const REACH: number; export const WELLS: { x: number; z: number }[];
export const SCOPE: { x: number; z: number }; export const INTRO_MS: number; export const OUTRO_MS: number; export const RANGE: number; export const LIVES: number; export const NEED: number; export const NEED_BOSS: number; export const TARGETS: { n: string; x: number; y: number; z: number }[];
export function rocks(seed: number): Rock[]; export function rockAt(r: Rock, u: number, out?: number[]): [number, number, number]; export function tough(n: number): number;
export class Missions { has(id: string): Kind | null; op(id: string, name: string, d: MissionOp, pos: number[] | null, now: number): boolean; tick(now: number): boolean; drop(id: string, now: number): boolean; state(): MissionState }
export function cleanMission(d: unknown): MissionOp; export function cleanBeam(d: unknown): [number, number, number] | null | undefined;
