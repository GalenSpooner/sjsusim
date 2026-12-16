// UW Royale: the Husky Bus, the trail of rune stones to the UW Token, and who wins.
// The server runs one match per royale campus; the game runs its own for practice. Everything about a match follows from its seed,
// so every player sees the same bus line, the same stones and the same vault.

/** Rune stone places. x, z is the stone itself, on open ground under open sky with a walkable route from Red Square (checked in the game). */
export const SITES = [
  { id: 'obelisk', n: 'Broken Obelisk', word: 'OBELISK', x: -254, z: 211, riddle: 'A needle snapped in two balances point-down on a pyramid, in the brick square where everyone pretends they are not skipping class.' },
  { id: 'fountain', n: 'Drumheller Fountain', word: 'FOUNTAIN', x: -172.3, z: 468, riddle: 'Geese rule a ring of water here. Face south and a volcano stares back at you.' },
  { id: 'denny', n: 'Denny Hall', word: 'DENNY', x: -230.6, z: -31.4, riddle: 'The oldest hall on campus. Its bell was ringing long before your grandparents were born.' },
  { id: 'quad', n: 'The Quad', word: 'QUAD', x: -124.4, z: 86.5, riddle: 'Every spring half the internet shows up to take photos under these pink trees.' },
  { id: 'sylvan', n: 'Sylvan Theater', word: 'COLUMNS', x: -25.3, z: 581.5, riddle: 'Four white columns stand in a grove, holding up nothing at all except memories of the very first campus.' },
  { id: 'husky', n: 'Husky Statue', word: 'HUSKY', x: -2.5, z: 261.1, riddle: 'A bronze dog guards the student union. Rubbing his nose is supposed to help on finals.' },
  { id: 'washington', n: 'George Washington statue', word: 'WASHINGTON', x: -408.5, z: 218.3, riddle: 'The first president stands in bronze at the west end of the brick square, wondering why the state was named after him.' },
  { id: 'grieg', n: 'Bust of Edvard Grieg', word: 'GRIEG', x: -64.9, z: 176.2, riddle: 'A Norwegian composer has lost everything below the shoulders. He waits in a small garden north of the student union.' },
  { id: 'stairway', n: 'Stairway to Nowhere', word: 'STAIRWAY', x: -412.6, z: 354.1, riddle: 'Climb these steps as many times as you like. They will never take you anywhere.' },
  { id: 'archery', n: 'Archery Range', word: 'ARCHERY', x: -174.7, z: -285.4, riddle: 'Up on north campus lies a long strip of grass where arrows used to fly.' },
  { id: 'observatory', n: 'Jacobson Observatory', word: 'TELESCOPE', x: -274.2, z: -248.2, riddle: 'A little stone building wears a dome for a hat, and once a month it opens its eye to the stars.' },
  { id: 'herbs', n: 'Medicinal Herb Garden', word: 'HERBS', x: -238.5, z: 611, riddle: 'Rows and rows of plants that could cure you, if only you knew which ones to chew.' },
  { id: 'sundial', n: 'UW Sundial', word: 'SUNDIAL', x: -421.3, z: 594, riddle: 'It can only tell you the time on the rare days Seattle lets the sun out.' },
  { id: 'kane', n: 'Kane Hall', word: 'CARILLON', x: -281.2, z: 188.2, riddle: 'Bells hang in a steel frame over a concrete colonnade, and three hundred students sleep through lectures inside.' },
  { id: 'field', n: 'Denny Field', word: 'FIELD', x: -5.5, z: -202.4, riddle: 'North campus keeps a big flat field where intramural dreams go to die.' },
  { id: 'parrington', n: 'Parrington Lawn', word: 'PARRINGTON', x: -390.2, z: -27.8, riddle: 'A sloping lawn west of the oldest hall. The moment the rain stops, everyone lies down on it.' },
];
/** Well known places that a compass clue can start from. */
export const ANCHORS = [
  { n: 'the middle of Red Square', x: -285, z: 218 }, { n: 'Drumheller Fountain', x: -161, z: 464 }, { n: 'the middle of the Quad', x: -120, z: 77 }, { n: 'the front steps of Denny Hall', x: -234, z: -31 },
  { n: 'the Husky statue by the HUB', x: 2, z: 257 }, { n: 'Sylvan Theater', x: -26, z: 589 }, { n: 'the big W at the north gate', x: -307, z: -328 }, { n: 'the Broken Obelisk', x: -257, z: 211 },
];
/** Where the vault with the UW Token can sit: quiet corners next to campus art. */
export const VAULTS = [
  { n: 'Sylvan Grove', x: -30, z: 575 }, { n: 'Island Grove', x: -151.2, z: 595 }, { n: 'Lewis Grove', x: 54.1, z: -134.3 }, { n: "Gardeners' Vista", x: 85.1, z: 12.1 },
  { n: 'Blocked Out', x: -166.9, z: 291.8 }, { n: 'Everything That Rises', x: -383.5, z: 516 }, { n: 'Metamorphosis', x: -191.5, z: 622 }, { n: 'Breaking Away', x: -321.8, z: 324.4 },
  { n: 'The Seated IV', x: -431.2, z: 333.8 }, { n: 'PLUMA', x: -322.9, z: -288 }, { n: 'the Spanish Civil War memorial', x: -25.5, z: 317 }, { n: 'the Henry M. Jackson bust', x: -39.3, z: 165 }, { n: 'the James J. Hill bust', x: 20.1, z: 568 },
];
export const COLORS = [{ n: 'white', c: '#f4f2ee' }, { n: 'gold', c: '#e8c547' }, { n: 'purple', c: '#8b6fc4' }];
export const PUZZLES = ['simon', 'lights', 'slide'];
export const SABS = ['peel', 'glitter', 'email', 'goose'];
/** Mischief boxes on the footpaths, and how long a taken one stays gone. */
export const BOXES = 26, BOX_MS = 50000;
export const LOBBY_MS = 20000, MAX_MS = 15 * 60000, SHOW_MS = 18000, BUS_SPEED = 30, BUS_Y = 235, BUS_HALF = 560, MOST = 31;
/** Meters from the vault that still count when opening it. */
export const VAULT_REACH = 9;

/** Same numbers for the same seed everywhere. */
export function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const shuffle = (a, r) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const POINTS = ['north', 'northeast', 'east', 'southeast', 'south', 'southwest', 'west', 'northwest'];
/** Compass words for a step from a to b. North is -z on this map. */
export function bearing(ax, az, bx, bz) { const a = Math.atan2(bx - ax, -(bz - az)); return POINTS[((Math.round(a / (Math.PI / 4)) % 8) + 8) % 8]; }
export const caesar = (w, k) => [...w].map(c => String.fromCharCode(65 + (c.charCodeAt(0) - 65 + k + 26) % 26)).join('');
export const feet = m => Math.round(m * 3.281 / 50) * 50;

/** Lights Out on a 4 by 4 board: pressing a cell flips it and its four neighbors. Built by pressing a lit-up solved board, so it can always be solved. */
export function lightsPress(b, i) { const n = 4, x = i % n, y = Math.floor(i / n); for (const [dx, dy] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) { const X = x + dx, Y = y + dy; if (X >= 0 && Y >= 0 && X < n && Y < n) b[Y * n + X] ^= 1; } return b; }
/** Sliding tiles on a 3 by 3 board, 0 is the gap. Scrambled with legal moves from the solved board, so it can always be solved. */
export function slideMoves(b) { const g = b.indexOf(0), x = g % 3, y = Math.floor(g / 3), L = []; if (x > 0) L.push(g - 1); if (x < 2) L.push(g + 1); if (y > 0) L.push(g - 3); if (y < 2) L.push(g + 3); return L; }

/** Everything about one match. */
export function plan(seed) {
  const r = rng(seed), S = shuffle([...SITES], r); let stones;
  // the third stone is found by compass from a landmark between 70 and 300 meters away
  for (let i = 0; i < S.length - 2; i++) { const third = S[i + 2], an = ANCHORS.filter(a => { const d = Math.hypot(a.x - third.x, a.z - third.z); return d > 70 && d < 300; }); if (an.length) { stones = [S[i], S[i + 1], third]; stones.anchor = an[Math.floor(r() * an.length)]; break; } }
  const V = VAULTS.filter(v => stones.every(s => Math.hypot(s.x - v.x, s.z - v.z) > 60)), vault = V[Math.floor(r() * V.length)], order = shuffle([...PUZZLES], r), code = stones.map(() => 1 + Math.floor(r() * 9)), shift = 2 + Math.floor(r() * 4);
  const lights = Array(16).fill(0); { const p = shuffle([...Array(16).keys()], r).slice(0, 6 + Math.floor(r() * 3)); for (const i of p) lightsPress(lights, i); }
  const slide = [1, 2, 3, 4, 5, 6, 7, 8, 0]; { let prev = -1; for (let i = 0; i < 70 || slide.every((v, k) => v === (k + 1) % 9); i++) { const L = slideMoves(slide).filter(m => m !== prev), m = L[Math.floor(r() * L.length)], g = slide.indexOf(0); slide[g] = slide[m]; slide[m] = 0; prev = g; } }
  const simon = Array.from({ length: 6 }, () => Math.floor(r() * 4)), a = r() * Math.PI * 2, cx = -130 + (r() - .5) * 140, cz = 230 + (r() - .5) * 260, dx = Math.sin(a), dz = Math.cos(a);
  const an = stones.anchor, third = stones[2];
  const clues = [
    { kind: 'riddle', text: stones[0].riddle },
    { kind: 'cipher', text: `The next stone waits at a place written in an old student code: ${caesar(stones[1].word, shift)}. Every letter was moved ${shift} steps forward in the alphabet.`, code: caesar(stones[1].word, shift), shift },
    { kind: 'compass', text: `Stand at ${an.n}. The next stone is about ${feet(Math.hypot(third.x - an.x, third.z - an.z))} ft to the ${bearing(an.x, an.z, third.x, third.z)}.` },
    { kind: 'map', text: `The vault is here. Dial order: ${COLORS.map(c => c.n).join(', ')}.` },
  ];
  return { seed, stones: stones.map((s, i) => ({ ...s, puzzle: order[i], color: COLORS[i], digit: code[i] })), vault, code, clues, lights, slide, simon, turn: Math.floor(r() * 4), bus: { x0: cx - dx * BUS_HALF, z0: cz - dz * BUS_HALF, x1: cx + dx * BUS_HALF, z1: cz + dz * BUS_HALF, y: BUS_Y, ms: BUS_HALF * 2 / BUS_SPEED * 1000 }, boxSeed: Math.floor(r() * 1e9) };
}
/** Where the bus is t ms after the match started, 0 to 1 along its line. */
export function busAt(p, t) { const k = Math.max(0, Math.min(1, t / p.bus.ms)), b = p.bus; return { k, x: b.x0 + (b.x1 - b.x0) * k, z: b.z0 + (b.z1 - b.z0) * k, y: b.y, yaw: Math.atan2(b.x1 - b.x0, b.z1 - b.z0) }; }

/** wait (too few players), lobby (counting down), run (bus and hunt), over (someone won, or time ran out). All times are the shared clock in ms. */
export class Royale {
  constructor(o = {}) { this.lobbyMs = o.lobbyMs ?? LOBBY_MS; this.min = o.min ?? 2; this.reset(); }
  reset(seed) { this.phase = 'wait'; this.seed = seed ?? Math.floor(Math.random() * 2 ** 31); this.at = 0; this.until = 0; this.players = new Map(); this.winner = null; this.taken = new Map(); this._plan = null; }
  get plan() { return this._plan ??= plan(this.seed); }
  /** Moves the match on by the clock. ids: who is on the campus right now. True when anything others should hear about changed. */
  tick(now, ids) {
    const P = this.players, was = this.phase; let ch = false;
    if (this.phase === 'wait' || this.phase === 'lobby') {
      for (const id of ids) if (!P.has(id)) { P.set(id, this.fresh(id, true)); ch = true; } for (const id of [...P.keys()]) if (!ids.includes(id)) { P.delete(id); ch = true; }
      if (this.phase === 'wait' && P.size >= this.min) { this.phase = 'lobby'; this.until = now + this.lobbyMs; }
      else if (this.phase === 'lobby' && P.size < this.min) this.phase = 'wait';
      else if (this.phase === 'lobby' && now >= this.until) { this.phase = 'run'; this.at = now; this.until = now + MAX_MS; }
    } else if (this.phase === 'run') {
      for (const id of [...P.keys()]) if (!ids.includes(id)) { P.delete(id); ch = true; } for (const id of ids) if (!P.has(id)) { P.set(id, this.fresh(id, false)); ch = true; }
      if (![...P.values()].some(p => p.in)) { const keep = ids; this.reset(); return this.tick(now, keep) || true; }
      if (now >= this.until) { this.phase = 'over'; this.until = now + SHOW_MS; }
      for (const [i, t] of this.taken) if (now - t > BOX_MS) { this.taken.delete(i); ch = true; }
    } else if (this.phase === 'over' && now >= this.until) { this.reset(); this.tick(now, ids); return true; }
    return ch || was !== this.phase;
  }
  fresh(id, inIt) { return { id, in: inIt, step: 0, inv: [] }; }
  /** A solved stone. Only the next one counts. */
  step(id, n) { const p = this.players.get(id); if (this.phase !== 'run' || !p?.in || n !== p.step + 1 || n > 3) return false; p.step = n; return true; }
  /** Opening the vault: the right numbers, standing next to it, with all three stones solved. */
  claim(id, code, x, z, now) {
    const p = this.players.get(id), v = this.plan.vault; if (this.phase !== 'run' || !p?.in || p.step < 3 || !Array.isArray(code) || code.join() !== this.plan.code.join() || !(Math.hypot(x - v.x, z - v.z) <= VAULT_REACH)) return false;
    this.winner = { id, ms: now - this.at }; this.phase = 'over'; this.until = now + SHOW_MS; return true;
  }
  /** Walking into a mischief box. Returns the sabotage it held, or null. */
  box(id, i, now, pick = Math.random()) { const p = this.players.get(id); if (this.phase !== 'run' || !p?.in || !(i >= 0 && i < BOXES) || this.taken.has(i) || p.inv.length >= 2) return null; this.taken.set(i, now); const k = SABS[Math.floor(pick * SABS.length) % SABS.length]; p.inv.push(k); return k; }
  /** Using a sabotage the player holds. */
  use(id, k) { const p = this.players.get(id), i = p?.inv.indexOf(k) ?? -1; if (this.phase !== 'run' || i < 0) return false; p.inv.splice(i, 1); return true; }
  state() { return { phase: this.phase, seed: this.seed, at: this.at, until: this.until, winner: this.winner, taken: [...this.taken.keys()], players: [...this.players.values()].map(p => ({ id: p.id, in: p.in, step: p.step, inv: [...p.inv] })) }; }
}
