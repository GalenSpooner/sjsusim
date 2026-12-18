import type { Look } from '../src/npc/chars';
export type Kind = 'npc' | 'cop' | 'scooter' | 'bike' | 'bench' | 'bin' | 'recycle' | 'aframe' | 'aframe2' | 'block' | 'picnic' | 'bookcase' | 'pizza';
export interface TossMsg { from: string; op: 'lift' | 'throw' | 'drop' | 'rest' | 'gone' | 'taken'; k: Kind; id?: number; h?: [number, number] | null; look?: Look; p?: [number, number, number]; v?: [number, number, number]; yaw?: number }
export const MASS: Record<Kind, number>; export const FAST: number; export const REACH: number; export const FLY: number;
export function heft(m: number): number; export function slow(m: number): number;
export function toss(m: unknown, d: unknown, now: number, all?: Iterable<unknown>): Omit<TossMsg, 'from'> | null;
