// Everything a browser sends is checked here before the server uses it.
import { RegExpMatcher, TextCensor, englishDataset, englishRecommendedTransformers, asteriskCensorStrategy, DataSet } from 'obscenity';

export const CODE = 'ABCDEFGHJKMNPQRSTUVWXYZ', NAME_MAX = 16, CHAT_MAX = 140, STATE = 28;
const opts = d => ({ ...d.build(), ...englishRecommendedTransformers });
// Names are held to a stricter standard than chat: chat only hides slurs and sexual violence.
const strict = new RegExpMatcher(opts(englishDataset)), bad = new Set(['nigger', 'faggot', 'fag', 'retard', 'kike', 'chink', 'tranny', 'spic', 'rape', 'dyke', 'paki', 'negro', 'abo', 'coon', 'wetback', 'gook', 'incest', 'pedophile', 'beaner']);
const slurs = new RegExpMatcher(opts(new DataSet().addAll(englishDataset).removePhrasesIf(p => !bad.has(p.metadata?.originalWord)))), censor = new TextCensor().setStrategy(asteriskCensorStrategy());
const plain = (v, n) => typeof v === 'string' ? v.normalize('NFKC').replace(/[\p{C}\p{Zl}\p{Zp}<>]/gu, '').replace(/\s+/g, ' ').trim().slice(0, n) : '';

export const isObj = v => v !== null && typeof v === 'object' && !Array.isArray(v);
export const cleanName = v => { const s = plain(v, NAME_MAX); return s && !strict.hasMatch(s) ? s : `Dawg ${100 + Math.floor(Math.random() * 900)}`; };
export const cleanChat = v => { const s = plain(v, CHAT_MAX); return s && censor.applyTo(s, slurs.getAllMatches(s)); };
export const cleanCode = v => { const s = typeof v === 'string' ? v.trim().toUpperCase() : ''; return s.length === 4 && [...s].every(c => CODE.includes(c)) ? s : null; };
export const cleanToken = v => typeof v === 'string' && /^[A-Za-z0-9_-]{16,64}$/.test(v) ? v : null;
const num = (v, a, b, d) => Number.isFinite(v) ? Math.min(b, Math.max(a, v)) : d, hex = v => typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v) ? v : undefined;
/** A character: shape, clothes, hair and colors. Anything odd falls back to a default. */
export function cleanLook(v) {
  const o = isObj(v) ? v : {}, r = { shape: ['f0', 'f1', 'm0', 'm1'].includes(o.shape) ? o.shape : 'f0', outfit: Math.floor(num(o.outfit, 0, 40, 0)), hair: Math.floor(num(o.hair, -1, 40, 0)), skin: Math.floor(num(o.skin, 0, 12, 0)), h: num(o.h, .88, 1.1, 1) };
  for (const k of ['tint', 'pant', 'hairTint']) { const c = hex(o[k]); if (c) r[k] = c; } return r;
}
/** One movement update: 28 bytes, with a position that has to be somewhere on the map. */
export function cleanState(b) {
  if (!Buffer.isBuffer(b) || b.length !== STATE) return null; const x = b.readFloatLE(0), y = b.readFloatLE(4), z = b.readFloatLE(8);
  return Number.isFinite(x) && Number.isFinite(y) && Number.isFinite(z) && Math.abs(x) < 2500 && Math.abs(z) < 2500 && y > -80 && y < 900 ? b : null;
}
/** Token bucket: allows short bursts, then a steady rate. */
export class Bucket {
  constructor(rate, burst) { this.rate = rate; this.burst = burst; this.left = burst; this.last = Date.now(); }
  take(n = 1) { const t = Date.now(); this.left = Math.min(this.burst, this.left + (t - this.last) / 1000 * this.rate); this.last = t; if (this.left < n) return false; this.left -= n; return true; }
}
