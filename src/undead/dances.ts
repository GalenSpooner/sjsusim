/** Undead's dances: original eight-beat loops, described as poses over time and baked into clips at 120 beats a minute. */
import * as THREE from 'three';
import { addClip, clip } from '../npc/chars';
import { solve, type Bones, type Spec, type V3 } from '../hero/poses';

export const BEAT = .5, LOOP = 8 * BEAT, DANCES = ['Dance_Roll', 'Dance_Wave', 'Dance_Shuffle', 'Dance_Robot', 'Dance_Kick', 'Dance_Lasso', 'Dance_Sway'];
const { sin, cos, PI } = Math, ease = (x: number) => { const t = Math.min(1, Math.max(0, x)); return t * t * (3 - 2 * t); };
/** 1 between a and b, with soft ends, on a loop of eight beats. */
const win = (b: number, a: number, e: number, s = .5) => ease((b - a) / s) * (1 - ease((b - e + s) / s));
const flip = (h: Spec['lh']): Spec['lh'] => { const m = (v: V3): V3 => [-v[0], v[1], v[2]]; return { p: m(h.p), e: m(h.e), d: m(h.d), n: m(h.n), c: h.c }; };
/** An ankle: side, forward, height off the floor. The heel comes up first. */
const foot = (s: 1 | -1, x: number, z: number, up = 0): Spec['lf'] => { const t = Math.min(1, up * 4.5) * .75; return { p: [x, .075 + up, z], k: [s * .28, 0, 1], f: [s * .22, -sin(t), cos(t)], u: [0, cos(t), sin(t)] }; };
const mix = <T>(a: T, b: T, k: number): T => { if (typeof a === 'number') return (a + ((b as number) - a) * k) as T; if (Array.isArray(a)) return a.map((e, i) => mix(e, (b as unknown[])[i], k)) as T; const o: Record<string, unknown> = {}; for (const n in a) o[n] = mix(a[n], b[n], k); return o as T; };
/** Two small knee bends on every beat pair: down on the beat, up between. */
const dip = (b: number) => .5 + .5 * cos(b * 2 * PI);

/** Side step with the forearms rolling over each other, opening wide on the fourth beat. */
function roll(b: number): Spec {
  const q = b % 4, L = .15 + .3 * (ease(q / .6) - ease((q - 3) / .6)), R = -.15 + .3 * (ease((q - 1) / .6) - ease((q - 2) / .6)), lift = (a: number) => q > a && q < a + .6 ? sin((q - a) / .6 * PI) * .07 : 0, x = (L + R) / 2 + sin(q * PI / 2 + .3) * .03;
  const a = b * 2 * PI, open = win(q, 2.9, 4.05, .4), side = sin(q * PI / 2), y = .9 - dip(b) * .05;
  const hand = (s: 1 | -1, f: number): Spec['lh'] => ({ p: [x + s * .05, 1.16 + sin(f) * .1, .33 + cos(f) * .085], e: [s, -.35, .1], d: [-s * .95, .05, .2], n: [0, -.3, -1], c: .85 });
  const wide: Spec['lh'] = { p: [x + .5, .98, .2], e: [.5, -.2, -1], d: [.75, -.45, .5], n: [0, 1, .35], c: .05 };
  return { pel: [x, y, -.01], pr: [.05, side * .2, side * .05], s1: [.03, 0, -side * .05], s2: [.03, side * .06, -side * .03], s3: [.02 - open * .14, side * .08, 0], nk: [-.02, -side * .16, 0], hd: [dip(b) * .12 - .04, -side * .16, side * .06], cl: 0, cr: 0, lf: foot(1, L, 0, lift(0) + lift(3)), rf: foot(-1, R, 0, lift(1) + lift(2)), lh: mix(hand(1, a), wide, open), rh: mix(hand(-1, a + PI), flip({ ...wide, p: [.5 - x, .98, .2] }), open) };
}

/** An arm wave that runs from one hand through the shoulders to the other and back. */
function wave(b: number): Spec {
  const d = b < 4 ? 1 : -1, t = (b % 4) / 4, at = (u: number) => { const k = t * 1.9 - .45 - (d > 0 ? u : 1 - u); return Math.abs(k) < .42 ? cos(k / .42 * PI / 2) ** 2 : 0; }; // u: 0 left fingertips, 1 right fingertips
  const sway = sin(b / 8 * 2 * PI), y = .905 - dip(b) * .035, x = sway * .06, w1 = at(.12), w2 = at(.3), c = at(.5), v2 = at(.7), v1 = at(.88);
  const arm = (s: 1 | -1, hand: number, elbow: number): Spec['lh'] => ({ p: [x + s * (.6 - .07 * elbow), 1.27 + hand * .15 - elbow * .03, .06], e: [s * .1, -.45 + elbow * 1.9, -.55], d: [s, hand * 1.1 - .35 + elbow * -.3, .1], n: [0, -1, .15], c: .06 });
  return { pel: [x, y, -.01 - c * .03], pr: [.03, 0, sway * .05], s1: [.02 + c * .1, 0, -sway * .04], s2: [c * .06, 0, (w2 - v2) * -.06], s3: [-c * .2, 0, (w2 - v2) * -.09], nk: [.02, (d > 0 ? cos(t * PI) : -cos(t * PI)) * .28, 0], hd: [.04 - c * .12, (d > 0 ? cos(t * PI) : -cos(t * PI)) * .26, 0], cl: w2 * .3, cr: v2 * .3, lf: foot(1, .2, .02, Math.max(0, -sway) * .05), rf: foot(-1, -.2, .02, Math.max(0, sway) * .05), lh: arm(1, w1, w2), rh: arm(-1, v1, v2) };
}

/** Running on the spot with the planted foot sliding back, then a crossed-arm lean to finish. */
function shuffle(b: number): Spec {
  const leg = (s: 1 | -1, o: number) => { const q = (b + o) % 2; return q < 1 ? foot(s, s * .11, .17 - .36 * ease(q * 1.15)) : foot(s, s * .11, -.19 + .36 * ease((q - 1) * 1.1), sin((q - 1) * PI) * .3); }, sw = cos(b * PI), y = .895 - dip(b) * .045;
  const pump = (s: 1 | -1): Spec['lh'] => { const k = s * sw; return { p: [s * .27, 1.1 + k * .14, .22 + k * .12], e: [s * .55, -.5, -1], d: [-s * .2, .6 + k * .3, .8], n: [-s, 0, .1], c: 1 }; };
  const run: Spec = { pel: [0, y, -.02], pr: [.1, sw * -.14, 0], s1: [.05, 0, 0], s2: [.05, sw * .1, 0], s3: [.02, sw * .14, 0], nk: [-.08, 0, 0], hd: [-.06 + dip(b) * .08, 0, 0], cl: 0, cr: 0, lf: leg(1, 0), rf: leg(-1, 1), lh: pump(1), rh: pump(-1) };
  const cool: Spec = { pel: [-.03, .9 - dip(b) * .02, -.02], pr: [-.02, .22, .05], s1: [-.06, 0, 0], s2: [-.06, 0, 0], s3: [-.07, 0, 0], nk: [.08, -.1, 0], hd: [.04 + dip(b) * .12, -.12, .06], cl: 0, cr: 0, lf: foot(1, .24, .1), rf: foot(-1, -.16, -.06), lh: { p: [-.1, 1.15, .3], e: [1, -.55, .25], d: [-.9, .25, -.15], n: [.1, .1, -1], c: .35 }, rh: { p: [.08, 1.215, .345], e: [-1, -.55, .25], d: [.9, .1, -.25], n: [-.1, -.2, -1], c: .35 } };
  return mix(run, cool, win(b, 5.6, 8, .5));
}

/** Stiff poses with a snap into each beat and a hold after it. */
function robot(b: number): Spec {
  const key = (n: number): Spec => {
    const s = n % 2 ? 1 : -1, g = n >> 1 & 1, up: Spec['lh'] = { p: [.44, 1.42, .2], e: [1, -.15, -.2], d: [0, 1, .1], n: [-1, 0, 0], c: 0 }, down: Spec['lh'] = { p: [.45, 1.0, .18], e: [1, .1, -.2], d: [0, -1, .1], n: [-1, 0, 0], c: 0 }, front: Spec['lh'] = { p: [.22, 1.13, .36], e: [.4, -1, -.3], d: [0, 0, 1], n: [-1, 0, 0], c: 0 };
    const [l, r] = g ? [front, s > 0 ? up : down] : s > 0 ? [up, down] : [down, up]; return { pel: [s * .03, .9, 0], pr: [.02, s * .16, 0], s1: [.03, 0, 0], s2: [0, s * .1, 0], s3: [-.04, s * .14, 0], nk: [0, -s * .25, 0], hd: [.02, -s * .3, g ? s * .16 : 0], cl: 0, cr: 0, lf: foot(1, .2, .03), rf: foot(-1, -.2, .03), lh: l, rh: flip(r) };
  };
  const n = Math.floor(b), q = b - n; return mix(key((n + 7) % 8), key(n), q < .3 ? ease(q / .3) + sin(q / .3 * PI) * .06 : 1);
}

/** Kicks across the body, one leg and then the other, with the arms swinging against them. */
function kick(b: number): Spec {
  const q = b % 4, s = q < 2 ? 1 : -1, t = (q % 2) / 2, k = sin(Math.min(1, t * 1.25) * PI) ** 1.3, y = .9 + .03 * k - dip(b) * .03, sw = s * k, hit = { p: [s * (.13 - .22 * k), .085 + .3 * k, .46 * k], k: [s * .1, 0, 1], f: [s * -.1, .55 * k, 1], u: [0, 1, -.55 * k] } as Spec['lf'], stay = foot(s > 0 ? -1 : 1, s * -.13, 0, .03 * k);
  const swing = (h: 1 | -1): Spec['lh'] => { const f = -h * sw; return { p: [h * (.36 - .06 * Math.abs(f)), 1.04 + .12 * Math.max(0, f), .1 + f * .26], e: [h * .6, -.3, -1], d: [-h * .15, -.35 + f * .5, .8], n: [-h, 0, 0], c: .9 }; };
  return { pel: [-s * .05 * (.4 + k * .6) * sin(Math.min(1, t * 1.25) * PI), y, -.03], pr: [-.04 * k, -sw * .2, 0], s1: [.04, 0, 0], s2: [.04, sw * .12, 0], s3: [.02, sw * .18, 0], nk: [-.02, 0, 0], hd: [dip(b) * .09, 0, -sw * .06], cl: 0, cr: 0, lf: s > 0 ? hit : stay, rf: s > 0 ? stay : hit, lh: swing(1), rh: swing(-1) };
}

/** Hips around in a circle while one hand spins a rope that is not there. The hands trade after four beats. */
function lasso(b: number): Spec {
  const a = b * 2 * PI, h = b * PI, left = win(b, 0, 4, .6), bend = dip(b) * .045, spin: Spec['lh'] = { p: [.3 + cos(a) * .11, 1.72, .1 + sin(a) * .11], e: [1, -.25, .1], d: [cos(a) * .4, 1, sin(a) * .4], n: [-1, 0, .3], c: 1 }, hip: Spec['lh'] = { p: [.245, 1.0, .035], e: [1, .05, -.45], d: [-.75, -.35, .45], n: [-.3, -.45, -.8], c: 1 };
  return { pel: [sin(h) * .06, .9 - bend, cos(h) * .035 - .02], pr: [cos(h) * .07, 0, -sin(h) * .1], s1: [-cos(h) * .05, 0, sin(h) * .06], s2: [0, 0, sin(h) * .05], s3: [-.04, (left - .5) * .2, 0], nk: [0, (.5 - left) * .2, 0], hd: [dip(b) * .08, 0, sin(h) * .06], cl: left * .25, cr: (1 - left) * .25, lf: foot(1, .21, .02, Math.max(0, -sin(h)) * .05), rf: foot(-1, -.21, .02, Math.max(0, sin(h)) * .05), lh: mix(hip, spin, left), rh: flip(mix(spin, hip, left)) };
}

/** Low side to side rock, both arms swinging together the other way. */
function sway(b: number): Spec {
  const w = sin(b * PI), v = cos(b * PI), y = .89 - Math.abs(w) * .035, arm = (s: 1 | -1): Spec['lh'] => ({ p: [s * .2 - w * .26, 1.02 + Math.abs(w) * .09, .27], e: [s, -.4, -.5], d: [-w * .9, -.35, .7], n: [-s * .5, -.6, -.3], c: .75 });
  return { pel: [w * .13, y, -.02], pr: [.07, -w * .12, -w * .06], s1: [.05, 0, w * .05], s2: [.05, -w * .1, w * .06], s3: [.02, -w * .16, w * .05], nk: [-.05, w * .15, 0], hd: [.02 + Math.abs(v) * .07, w * .16, 0], cl: 0, cr: 0, lf: foot(1, .27, 0, Math.max(0, -w) * .09), rf: foot(-1, -.27, 0, Math.max(0, w) * .09), lh: arm(1), rh: arm(-1) };
}

/** Bakes the loops once, for every character in the game. */
export function makeDances(bones: Bones) {
  if (clip(DANCES[0])) return; const N = 64, t = Array.from({ length: N + 1 }, (_, i) => i / N * LOOP);
  [roll, wave, shuffle, robot, kick, lasso, sway].forEach((f, k) => {
    const S = t.map((_, i) => solve(bones, f(i % N / N * 8))), tr: THREE.KeyframeTrack[] = Object.keys(S[0].q).map(n => { const o: number[] = []; let p: THREE.Quaternion | null = null; for (const s of S) { const q = s.q[n].clone(); if (p && p.dot(q) < 0) q.set(-q.x, -q.y, -q.z, -q.w); p = q; o.push(q.x, q.y, q.z, q.w); } return new THREE.QuaternionKeyframeTrack(n + '.quaternion', t, o); });
    tr.push(new THREE.VectorKeyframeTrack('pelvis.position', t, S.flatMap(s => s.pel.toArray()))); addClip(new THREE.AnimationClip(DANCES[k], LOOP, tr));
  });
}
