export interface PalState { seed: number; at: number; from: [number, number] | null; lead: string | null; pose: number[] | null }
export const SLOT: number; export const NEAR: number; export const SIZE: number; export const ACTS: string[];
export class Pals { constructor(seed: number, now: number); seed: number; at: number; from: [number, number] | null; lead: string | null; pose: number[] | null; take(id: string, x: number, z: number, now: number): boolean; put(id: string, pose: number[]): boolean; drop(id: string, now: number): boolean; state(): PalState }
