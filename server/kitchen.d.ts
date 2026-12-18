export type Place = 'burger' | 'pizza';
export interface Item { k: string; /** 0 raw, 1 ready, 2 burnt. */ s: number; in?: string[]; box?: boolean }
export interface Cell { it: Item | null; at: number; p: number; by: string[]; fire: number }
export interface Order { id: number; m: number; at: number; end: number }
export type KitchenEvent = { k: 'take' | 'put' | 'add' | 'bin' | 'box'; by: string; i: number } | { k: 'no'; by: string; i: number; why: string } | { k: 'serve'; by: string; i: number; pts: number; tip: number; m: number } | { k: 'cut' | 'done' | 'burnt' | 'fire' | 'out'; i: number } | { k: 'gone'; m: number };
export interface KitchenView { n: number; place: Place; crew: string[]; ph: 'open' | 'count' | 'play' | 'over'; startAt: number; endAt: number; score: number; served: number; lost: number; cells: Cell[]; hands: Record<string, Item | null>; orders: Order[]; best: number; ev: KitchenEvent[] }
export interface KitchenRow { n: number; place: Place; crew: string[]; ph: KitchenView['ph'] }
export interface Room extends KitchenView { dirty: boolean; pos: Record<string, [number, number]> }
export const PLACES: Record<Place, { map: string[]; crates: Record<string, string>; menu: [string, string[]][] }>;
export const MAX_CREW: number, ROUND_MS: number, COUNT_MS: number, REACH: number, SPEED: number, CUT: Record<string, number>, HEAT: Record<string, [number, number, number]>;
export function tiles(p: Place): string[]; export function width(p: Place): number; export function ready(i: Item | null): boolean; export function along(c: Cell, now: number): number; export function goal(p: Place, n: number): number;
export class Kitchens {
  constructor(rnd?: () => number); rooms: Room[]; listed: boolean; of(id: string): Room | undefined; join(id: string, p: string): boolean; leave(id: string): boolean; go(id: string, now: number): boolean; move(id: string, x: number, z: number): Room | false;
  use(id: string, i: number, now: number): boolean; work(id: string, i: number, now: number): boolean; tick(now: number): boolean; view(r: Room): KitchenView; list(): KitchenRow[]; spot(r: Room, i: number): [number, number];
}
