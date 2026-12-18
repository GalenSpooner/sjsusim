/** What people ask for at the Quad barbershop, the cut each request means, how close a finished cut is, and how a description typed by a player is read. No game state in here, so it can be tested alone. */
import { CELLS, COLS, DYES, DYE_NAMES, LEN, ROWS, SIDE, UNCUT, type Cut } from '../npc/cut';

/** A spot of the scalp: a, degrees from the nose (180 at the back); left, the customer's left half; e, degrees above the ears (below 0 towards the neck); x, how far to the side, 0 in the middle; h, hangs or could hang. */
interface At { a: number; left: boolean; e: number; x: number; i: number }
const AT: At[] = Array.from({ length: CELLS }, (_, i) => { const u = (i % COLS + .5) / COLS, r = ((i / COLS) | 0) + .5, e = r > SIDE ? (r - SIDE) / (ROWS - SIDE) * 90 : (r / SIDE - 1) * 45; return { a: Math.min(u, 1 - u) * 360, left: u < .5, e, x: Math.abs(Math.sin(u * Math.PI * 2)) * Math.cos(Math.max(0, e) * Math.PI / 180), i }; });
export interface Order { id: string; n: string; /** Dollars a customer pays a barber for a perfect one, and roughly what the house barber charges. */ pay: number; /** Hair it can be asked for: s short, l long, c curly. */ on: string; say: string; /** Length step and dye for a spot. Nothing means leave it. */ f: (p: At) => [number?, number?] | void }
const ramp = (e: number, a: number, b: number, x: number, y: number) => Math.round(x + (y - x) * Math.min(1, Math.max(0, (e - a) / (b - a))));
export const ORDERS: Order[] = [
  { id: 'buzz', n: 'Buzz cut', pay: 45, on: 'sc', say: 'Buzz it. Same length all over, like a fresh tennis court.', f: () => [4] },
  { id: 'fade', n: 'Skin fade', pay: 80, on: 'sc', say: 'Skin at the neck, fade it up the sides, and leave the top alone. The top has been through enough.', f: p => p.e < 34 ? [ramp(p.e, -14, 32, 0, 6)] : undefined },
  { id: 'sides', n: 'Short back and sides', pay: 55, on: 'scl', say: 'Short on the back and the sides, leave the top. My grandma is visiting.', f: p => p.e < 30 ? [4] : undefined },
  { id: 'mohawk', n: 'Mohawk', pay: 85, on: 'scl', say: 'Mohawk. One proud stripe down the middle, bare skin on both sides. I have a chemistry final.', f: p => p.x > .3 || p.e < -8 ? [0] : undefined },
  { id: 'reverse', n: 'Reverse mohawk', pay: 90, on: 'sc', say: 'You know a mohawk? The opposite. Shave the stripe. Keep the rest. Do not ask.', f: p => p.x < .3 && p.e > 12 ? [0] : undefined },
  { id: 'under', n: 'Undercut on the left', pay: 60, on: 'scl', say: 'Shave the left side, only the left. My left. The one with this hand.', f: p => p.left && p.a > 35 && p.a < 150 && p.e < 34 ? [2] : undefined },
  { id: 'friar', n: 'The monk', pay: 75, on: 'sc', say: 'Medieval studies major. I need the round bald spot on top. For credit.', f: p => p.e > 52 ? [0] : undefined },
  { id: 'trim', n: 'Trim the ends', pay: 50, on: 'l', say: 'Just the ends. Up to the shoulders, straight across. If you go above my chin I will write a review.', f: p => p.e < 12 && p.a > 45 ? [12] : undefined },
  { id: 'bob', n: 'Chop it to the chin', pay: 70, on: 'l', say: 'Take it all off to the chin. I am starting a new life. It starts at 2:30.', f: p => p.e < 12 && p.a > 45 ? [10] : undefined },
  { id: 'mullet', n: 'Mullet', pay: 75, on: 'l', say: 'Short in the front and the sides, long in the back. Say it with me. Mullet.', f: p => p.a < 118 ? [6] : undefined },
  { id: 'halves', n: 'Half purple, half gold', pay: 95, on: 'scl', say: 'It is game day. Left half purple, right half gold. Do not cut anything. Just the spray.', f: p => [undefined, p.left ? 1 : 2] },
  { id: 'stripe', n: 'Racing stripe', pay: 70, on: 'scl', say: 'Red stripe, front to back, right down the middle. I bike to class and I want to go faster.', f: p => p.x < .22 && p.e > 6 ? [undefined, 3] : undefined },
  { id: 'tennis', n: 'Tennis ball', pay: 95, on: 'sc', say: 'Buzz it very short, then spray all of it tennis ball green. I lost a bet with a dog.', f: () => [3, 15] },
  { id: 'bald', n: 'All of it', pay: 60, on: 'scl', say: 'All of it. Off. I want to feel the weather.', f: () => [0] },
  { id: 'tips', n: 'Bleached top', pay: 65, on: 'scl', say: 'Bleach the top. I want to look like I was in a band that opened for a band.', f: p => p.e > 34 ? [undefined, 7] : undefined },
];
/** The cut an order means, starting from how the hair is now. */
export function plan(f: Order['f'], from: Cut): Cut { const o = from.slice(); for (const p of AT) { const r = f(p); if (!r) continue; const l = r[0] === undefined ? from[p.i] & 15 : Math.min(r[0], from[p.i] & 15), d = r[1] ?? from[p.i] >> 4; o[p.i] = l | d << 4; } return o; }
/** 0 to 1: how close the cut now is to the one that was asked for. shown gives the visible length step of a spot, natural its length before any cut. Spots that had to change count for more. */
export function match(now: Cut, want: Cut, from: Cut, natural: Float32Array, shown: (i: number, m: Cut) => number) {
  let good = 0, all = 0; for (let i = 0; i < CELLS; i++) { if (!natural[i]) continue; const a = AT[i], w = Math.max(.25, Math.cos(Math.max(0, a.e) * Math.PI / 180)), t = shown(i, want), n = shown(i, now), f = shown(i, from), dw = want[i] >> 4, dn = now[i] >> 4, df = from[i] >> 4, job = t !== f || dw !== df ? 1.6 : 1, e = Math.max(0, Math.abs(t - n) - 1) / 4, dye = dw !== dn ? t < 1 ? 0 : 1 : 0; good += w * job * (1 - Math.min(1, Math.max(e, dye))); all += w * job; }
  return all ? good / all : 1;
}
/** The same measure, from 0 for doing nothing to 1 for spot on. */
export const score = (now: Cut, want: Cut, from: Cut, natural: Float32Array, shown: (i: number, m: Cut) => number) => { const s = match(now, want, from, natural, shown), z = match(from, want, from, natural, shown); let kept = 0, lost = 0; for (let i = 0; i < want.length; i++) if (natural[i]) { const w = shown(i, want); if (w >= 4) { kept++; if (shown(i, now) < w - 1) lost++; } } /* hair that should have stayed counts extra: shaving everything is no shortcut */ return Math.max(0, Math.min(1, (s - z) / Math.max(.02, 1 - z))) * (1 - .7 * (kept ? lost / kept : 0)); };

const WORDS: [RegExp, string][] = [[/reverse mohawk|opposite of a mohawk/, 'reverse'], [/mohawk|mo ?hawk|fauxhawk/, 'mohawk'], [/mullet|party in the back/, 'mullet'], [/monk|friar|tonsure/, 'friar'], [/undercut/, 'under'], [/skin fade|\bfade\b|taper/, 'fade'], [/buzz|crew cut|military/, 'buzz'], [/bob|chin/, 'bob'], [/trim|ends|inch|little off the bottom/, 'trim'], [/back and sides/, 'sides'], [/tennis/, 'tennis'], [/half.*half/, 'halves'], [/stripe/, 'stripe'], [/bald|all of it|all off|shave (it|my head|everything)/, 'bald'], [/husky|school colou?rs/, 'halves']];
const PLACE: [RegExp, (p: At) => boolean][] = [[/left/, p => p.left && p.e < 40 && p.a > 30 && p.a < 150], [/right/, p => !p.left && p.e < 40 && p.a > 30 && p.a < 150], [/sides?/, p => p.e < 32 && p.a > 30 && p.a < 140], [/back|neck/, p => p.a > 125 && p.e < 50], [/top|crown/, p => p.e > 34], [/front|bangs|fringe/, p => p.a < 55 && p.e > 0]];
const size = (t: string) => { if (/skin|shave|bald|razor|\b0\b|zero/.test(t)) return 0; if (/leave|keep|untouched|alone/.test(t)) return UNCUT; const m = t.match(/(?:#|number |guard )?\b([1-8])\b/); if (m) return Math.min(9, +m[1] + 1); if (/very short|tiny/.test(t)) return 3; if (/short/.test(t)) return 5; if (/medium/.test(t)) return 8; if (/long/.test(t)) return 11; return undefined; };
const colour = (t: string) => { const i = [/zzz/, /purple/, /gold/, /\bred\b/, /blue/, /tennis|neon|lime/, /pink/, /bleach|white|platinum/, /black/, /orange/, /teal|cyan|turquoise/, /lavender|lilac/, /brown/, /blond/, /silver|gr[ae]y/].findIndex(r => r.test(t)); return i < 0 ? /green/.test(t) ? 5 : undefined : i === 5 ? 15 : i; };
/** Reads a description such as "number 2 on the sides, leave the top, dye the front pink". Null when nothing in it makes sense. */
export function understand(text: string): { f: Order['f']; n: string; pay: number } | null {
  const t = text.toLowerCase(), parts: Order['f'][] = [], names: string[] = []; let pay = 0; for (const [r, id] of WORDS) if (r.test(t)) { const o = ORDERS.find(q => q.id === id)!; parts.push(o.f); names.push(o.n); pay += o.pay; break; }
  for (const s of t.split(/,|;|\.|\band\b|\bthen\b|\bbut\b/)) { const where = PLACE.filter(q => q[0].test(s)).map(q => q[1]), l = size(s), d = colour(s); if (l === undefined && d === undefined) continue; if (!where.length && parts.length && d === undefined) continue; parts.push(p => !where.length || where.some(w => w(p)) ? [l, d] : undefined); names.push(`${l === undefined ? '' : l === 0 ? 'shaved' : l === UNCUT ? 'left alone' : `${Math.round(LEN[l] * 1000)} mm`}${d ? ` ${DYE_NAMES[d]}` : ''}`.trim()); pay += (l === undefined || l === UNCUT ? 0 : 20) + (d ? 25 : 0); }
  if (!parts.length) return null; return { n: names.join(', '), pay: Math.max(20, pay), f: p => { let a: number | undefined, b: number | undefined; for (const q of parts) { const r = q(p); if (!r) continue; if (r[0] !== undefined) a = r[0]; if (r[1] !== undefined) b = r[1]; } return a === undefined && b === undefined ? undefined : [a === UNCUT ? undefined : a, b]; } };
}
export { DYES };
