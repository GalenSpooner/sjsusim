import * as L from '../src/pals/lines';
export function huskOnlyBarks() { for (const t of [...L.WOOF, L.HOWL]) if (!/^((woof|arf|bork|ruff|awo+)!\s?)+$/i.test(t)) throw new Error('not a bark: ' + t); return L.WOOF.length + 1; }
/** He may dodge, but a line that fills in the club's name or the source of his money breaks the joke. */
export function bobKeepsHisSecrets() {
  const all = Object.values(L).flat(2) as string[], bad = all.filter(t => /\b(club|it) is (called|named)\b|\bI (work|am paid) (for|by)\b/i.test(t)); if (bad.length) throw new Error(bad.join(' | ')); if (L.NAME.length < 5 || L.INCOME.length < 4) throw new Error('too few dodges'); return all.length;
}
