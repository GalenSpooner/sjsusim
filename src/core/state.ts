/** The player's profile lives in IndexedDB, settings in localStorage. */
import type { Look } from '../npc/chars';
import type { Action } from './input';
export interface Post { who: string; text: string; img?: string; likes: number; t: number; mine?: boolean; /** A short video: 8 by 4 square frames on one sheet. */ clip?: string }
export interface SaveState {
  v: number; slot: string; name: string; look: Look; day: number; hour: number; weather: string; x: number; y: number; z: number; yaw: number;
  posts: Post[]; followers: number; photos: { img: string; t: number; tags: string[] }[]; met: string[]; found: string[]; stats: Record<string, number>; howl: { track: number; on: boolean }; waypoint: null | { x: number; z: number; n: string }; /** A chess game left standing on the Quad. */ chess?: { id: string; white: boolean; moves: number[] }; onboard: number; playtime: number; savedAt: number;
}
export interface Settings { quality: 'low' | 'medium' | 'high'; view: number; scale: number; auto: boolean; shadows: boolean; fov: number; sens: number; invert: boolean; master: number; music: number; sfx: number; amb: number; keys: Partial<Record<Action, string>>; crowd: number; traffic: number; timeScale: number; subtitles: boolean; shake: boolean; textScale: number; units: 'mph' | 'kmh'; /** open: always sending, push: only while the key is held. */ mic: 'open' | 'push'; voice: number; tags: boolean; chat: boolean }
export const DEFAULT_SETTINGS: Settings = { quality: 'medium', view: 900, scale: 1, auto: true, shadows: true, fov: 62, sens: 1, invert: false, master: .8, music: .5, sfx: .8, amb: .7, keys: {}, crowd: 1, traffic: 1, timeScale: 1, subtitles: true, shake: true, textScale: 1, units: 'mph', mic: 'push', voice: 1, tags: true, chat: true };
export function loadSettings(): Settings { try { const s = { ...DEFAULT_SETTINGS, ...JSON.parse(localStorage.getItem('uwsim.settings') ?? '{}') }; delete s.keys.inv; return s; } catch { return { ...DEFAULT_SETTINGS }; } }
export function saveSettings(s: Settings) { try { localStorage.setItem('uwsim.settings', JSON.stringify(s)); } catch { /* storage blocked: settings last for this visit */ } }
export const VERSION = 4;
export function newState(name: string, look: Look): SaveState {
  return { v: VERSION, slot: 'me', name, look, day: 0, hour: 9.5, weather: 'clear', x: -300, y: 50, z: 222, yaw: Math.PI / 2, posts: [], followers: 12, photos: [], met: [], found: [], stats: {}, howl: { track: 0, on: false }, waypoint: null, onboard: 0, playtime: 0, savedAt: 0 };
}
/** Brings older or damaged saves up to the current shape, dropping fields that are gone. Returns null when the data is not a save at all. */
export function migrate(o: unknown): SaveState | null {
  const s = o as Partial<SaveState>; if (!s || typeof s !== 'object' || typeof s.name !== 'string' || !s.look || typeof s.look.shape !== 'string') return null;
  const b = newState(s.name.slice(0, 16), s.look) as unknown as Record<string, unknown>, q = s as Record<string, unknown>; for (const k of [...Object.keys(b), 'chess']) if (q[k] !== undefined && q[k] !== null && (b[k] === undefined || b[k] === null || typeof q[k] === typeof b[k])) b[k] = q[k];
  const r = b as unknown as SaveState; for (const k of ['day', 'hour', 'x', 'y', 'z', 'yaw', 'followers', 'playtime'] as const) if (!Number.isFinite(r[k])) r[k] = newState(r.name, r.look)[k]; r.name = s.name.slice(0, 16); r.hour = ((r.hour % 24) + 24) % 24; r.slot = 'me'; r.v = VERSION; return r;
}
const DB = 'uwsim', ST = 'saves';
function db(): Promise<IDBDatabase> { return new Promise((ok, no) => { const q = indexedDB.open(DB, 1); q.onupgradeneeded = () => q.result.createObjectStore(ST); q.onsuccess = () => ok(q.result); q.onerror = () => no(q.error); }); }
async function tx<T>(m: IDBTransactionMode, f: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> { const d = await db(); try { return await new Promise((ok, no) => { const t = d.transaction(ST, m), q = f(t.objectStore(ST)); t.oncomplete = () => ok(q.result); t.onerror = () => no(t.error); t.onabort = () => no(t.error); }); } finally { d.close(); } }
export async function writeSave(s: SaveState) { s.savedAt = Date.now(); await tx('readwrite', o => o.put(JSON.parse(JSON.stringify(s)), s.slot)); }
/** The player's profile. Someone coming from the older story version keeps their newest character. */
export async function readSave(): Promise<SaveState | null> { try { const k = await tx('readonly', o => o.getAllKeys()), L: SaveState[] = []; for (const q of k) { const s = migrate(await tx('readonly', o => o.get(q))); if (s) { if (q === 'me') return s; L.push(s); } } return L.sort((a, b) => b.savedAt - a.savedAt)[0] ?? null; } catch { return null; } }
