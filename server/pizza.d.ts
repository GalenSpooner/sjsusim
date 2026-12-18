export interface Stop { x: number; z: number; by: string; off: number }
export interface Run { n: number; crew: string[]; stops: Stop[]; left: number; startAt: number; endAt: number; over: boolean; took?: number; early?: number }
export type PizzaEvent = { k: 'hit'; n: number; by: string; i: number; off: number } | { k: 'miss'; n: number; by: string; off: number };
export interface PizzaMsg { runs: Run[]; ev?: PizzaEvent[] }
export const SIGN: [number, number]; export const CAR: [number, number, number]; export const MATS: [number, number][]; export const STOPS: number; export const BOXES: number; export const RUN_MS: number; export const SHOW_MS: number; export const NEAR: number; export const FAR: number;
export class Pizza { runs: Run[]; of(id: string): Run | undefined; start(id: string, now: number, rnd?: () => number): boolean; join(id: string, n: number): boolean; quit(id: string): boolean; land(id: string, x: number, z: number, px: number, pz: number, now: number): boolean; tick(now: number): boolean; state(): Run[]; take(): PizzaMsg }
