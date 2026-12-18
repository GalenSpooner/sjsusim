export interface Spot { x: number; z: number; dx: number; dz: number }
export interface Ramp { x: number; z: number; yaw: number; l: number; w: number; h: number }
export type Item = 'boost' | 'brick' | 'goose';
export type ItemEvent = { k: 'get'; id: string; item: Item } | { k: 'spin'; id: string; n: number } | { k: 'use'; id: string; item: Item; to?: string };
export interface ItemState { off: number[]; bricks: { n: number; x: number; z: number }[] }
export class Course { id: string; n: string; veh: 'scooter' | 'car'; car: boolean; loop: boolean; pts: number[][]; L: number; start: number; gates: Spot[]; reach: number; skip: number; boxes: { x: number; z: number }[]; ramps: Ramp[]; at(d: number): Spot; near(x: number, z: number): { s: number; d: number }; grid(slot: number): { x: number; z: number; yaw: number } }
export const LOOP: number[][]; export const COURSES: Course[]; export function course(id: string): Course; export const MAX: number;
export const BOX_MS: number; export const BRICK_MS: number; export const BOX_R: number; export const BRICK_R: number; export const SPIN_MS: number; export const GOOSE_MS: number;
export class Items { constructor(c: Course); has: Map<string, Item>; ev: ItemEvent[]; clear(): void; move(id: string, x: number, z: number, now: number, back: number, rnd?: () => number): boolean; use(id: string, x: number, z: number, yaw: number, now: number, ahead?: string): boolean; tick(now: number): boolean; state(): ItemState }
