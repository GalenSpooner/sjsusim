export interface Racer { id: string; slot: number; gate: number; time: number }
export interface RaceState { phase: 'idle' | 'open' | 'count' | 'run' | 'over'; startAt: number; endAt: number; racers: Racer[] }
export interface Spot { x: number; z: number; dx: number; dz: number }
export const PATH: number[][]; export const LENGTH: number; export const GATES: Spot[]; export const REACH: number;
export const OPEN_MS: number; export const COUNT_MS: number; export const LINGER_MS: number; export const MOST_MS: number; export const SHOW_MS: number;
export function at(d: number): Spot;
export function grid(slot: number): { x: number; z: number; yaw: number };
export class Race { phase: RaceState['phase']; startAt: number; endAt: number; racers: Map<string, Racer>; join(id: string, now: number): boolean; leave(id: string): boolean; reset(): void; move(id: string, x: number, z: number, now: number): boolean; tick(now: number): boolean; state(): RaceState }
