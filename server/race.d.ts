import type { Course, Item, ItemEvent, ItemState, Items, Spot } from './courses.js';
export interface Racer { id: string; slot: number; gate: number; time: number; item?: Item }
export interface RaceState { phase: 'idle' | 'open' | 'count' | 'run' | 'over'; course: string; startAt: number; endAt: number; racers: Racer[]; items: ItemState; boards: Record<string, { n: string; t: number }[]>; ev?: ItemEvent[] }
export const PATH: number[][]; export const LENGTH: number; export const GATES: Spot[]; export const REACH: number;
export const OPEN_MS: number; export const COUNT_MS: number; export const LINGER_MS: number; export const MOST_MS: number; export const SHOW_MS: number; export const BOARD: number;
export function at(d: number): Spot;
export function grid(slot: number): { x: number; z: number; yaw: number };
export class Race { phase: RaceState['phase']; course: string; c: Course; items: Items; startAt: number; endAt: number; racers: Map<string, Racer>; boards: RaceState['boards']; join(id: string, now: number, on?: string, name?: string): boolean; leave(id: string): boolean; reset(): void; move(id: string, x: number, z: number, now: number, yaw?: number): boolean; use(id: string, now: number): boolean; tick(now: number): boolean; state(): RaceState; take(): RaceState }
