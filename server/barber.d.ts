export interface Seat { c: string; b: string; npc: number; at: number; cut: string }
export interface BarberEvent { k: 'done' | 'up'; i: number; c: string; npc: number; b: string; cut: string }
export interface BarberMsg { ch: Seat[]; ev?: BarberEvent[] }
export const CHAIRS: number; export const CELLS: number; export const WAIT: number;
export class Barbers { of(id: string): number; sit(id: string, i: number, cut: string | undefined, now: number): boolean; barb(id: string, i: number, now: number): boolean; house(id: string): boolean; snip(id: string, d: Uint8Array): number; done(id: string, now: number): boolean; leave(id: string, now: number): boolean; tick(now: number, rnd?: () => number): boolean; state(): Seat[]; take(): BarberMsg }
