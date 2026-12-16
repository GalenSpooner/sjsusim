/** Gestures players can do. Some are library clips, the rest are built here from poses. They loop until time runs out or the player moves. */
import * as THREE from 'three';
import { Person, addClip, clip } from './chars';
import { SPECS, solve, type Spec, type V3 } from '../hero/poses';
/** t: how long it lasts, 0 until the player moves. i: path of its icon on a 24 by 24 grid. */
export const EMOTES: { n: string; clip: string; t: number; i: string }[] = [
  { n: 'Wave', clip: 'Emote_Wave', t: 2.4, i: 'M8 13V6.5a1.5 1.5 0 0 1 3 0V11m0-5.5a1.5 1.5 0 0 1 3 0V11m0-4a1.5 1.5 0 0 1 3 0v7a6 6 0 0 1-6 6c-3 0-4.5-1.5-5.700-4l-1.800-3.500a1.500 1.500 0 0 1 2.500-1.500L8 13' },
  { n: 'Dance', clip: 'Dance_Loop', t: 0, i: 'M12 5.500a1.800 1.800 0 1 0 0-.1M6 9l4 1.500h4l4-3M10 10.500 9.500 15l-3 5M14 10.500l.5 4.500 3.500 2.500-1 3M9.500 15h5' },
  { n: 'Hype', clip: 'Emote_Hype', t: 3.2, i: 'M12 6a1.800 1.800 0 1 0 0-.1M5 3l3.500 6h7L19 3M8.500 9v6L7 21M15.500 9v6l1.500 6M8.500 15h7' },
  { n: 'Nod', clip: 'Yes', t: 2.4, i: 'M5 12.500 10 17.500 19.500 7' },
  { n: 'Nope', clip: 'Idle_No_Loop', t: 2.4, i: 'M6 6 18 18M18 6 6 18' },
  { n: 'Unbothered', clip: 'Emote_Arms', t: 0, i: 'M12 6a2 2 0 1 0 0-.1M7 10h10v3l-8 2M17 13 8 11.500M8.500 15v6M15.500 14v7' },
  { n: 'T-pose', clip: 'Emote_T', t: 0, i: 'M12 5.500a2 2 0 1 0 0-.1M3 10h18M12 10v6M12 16l-2.500 5.500M12 16l2.500 5.500' },
  { n: 'Roll', clip: 'Dance_Roll', t: 0, i: 'M12 5.5a1.8 1.8 0 1 0 0-.1M12 8.500v6l-3 6M12 14.500l3 6M8 12a4 2 0 1 0 8 0a4 2 0 1 0-8 0' },
  { n: 'Arm wave', clip: 'Dance_Wave', t: 0, i: 'M12 5.5a1.8 1.8 0 1 0 0-.1M3 12q2.200-5 4.500-1.500T12 10t4.500.500T21 8M12 10v5l-2.500 5.500M12 15l2.500 5.500' },
  { n: 'Shuffle', clip: 'Dance_Shuffle', t: 0, i: 'M13 5a1.8 1.8 0 1 0 0-.1M13 8l-1.500 6 4 2v4.500M11.500 14 8 16.500 5 15.500M13 9l-4 2-.500 3M13 9l3.500 3 2.500-1.500' },
  { n: 'Robot', clip: 'Dance_Robot', t: 0, i: 'M9.500 3h5v4h-5zM8 9h8v6H8zM8 10H4V5M16 10h4v5M10 15v6M14 15v6' },
  { n: 'Kick', clip: 'Dance_Kick', t: 0, i: 'M9 5a1.8 1.8 0 1 0 0-.1M9 8l.500 6L8 21M9.500 14l5-.500L20 11M9 9.500 5 12M9 9.500l4 1.500' },
  { n: 'Lasso', clip: 'Dance_Lasso', t: 0, i: 'M11 8a1.8 1.8 0 1 0 0-.1M11 11v5l-2.500 5M11 16l2.500 5M11 12l5-1V7M11 12l-4 1 1.500 2.500M12 4.500a4 1.800 0 1 0 8 0a4 1.800 0 1 0-8 0' },
  { n: 'Sway', clip: 'Dance_Sway', t: 0, i: 'M9 5a1.8 1.8 0 1 0 0-.1M9.500 8 12 14.500 8 21M12 14.500l5 6M10 9.500l5-.500 3 3M10 9.500l3 3 4 1.500' },
];
const b = SPECS.salute, up = (s: 1 | -1, p: V3, d: V3): Spec['lh'] => ({ p, e: [s, -.5, -.2], d, n: [0, 0, 1], c: .05 }), base = { pel: b.pel, s1: [-.02, 0, 0] as V3, s2: [-.02, 0, 0] as V3, nk: [.04, 0, 0] as V3, hd: [.04, 0, 0] as V3, lf: b.lf, rf: b.rf };
const rest: Spec['lh'] = { p: [.3, .88, .04], e: [.6, 0, -1], d: [.05, -1, .15], n: [-1, 0, .1], c: .3 }, wave = (a: number): Spec => ({ ...base, s3: [0, 0, a * .03], lh: rest, rh: up(-1, [-.37 + a * .06, 1.64, .12], [a * .55, 1, 0]) }), T: Spec = { ...base, s3: [0, 0, 0], lh: { p: [.71, 1.43, -.02], e: [0, -.2, -1], d: [1, 0, 0], n: [0, -1, 0], c: 0 }, rh: { p: [-.71, 1.43, -.02], e: [0, -.2, -1], d: [-1, 0, 0], n: [0, -1, 0], c: 0 } };
const hype = (h: number): Spec => ({ ...base, pel: [0, .905 + h * .03, 0], s3: [-.06 * h, 0, 0], hd: [-.12 * h, 0, 0], cl: .25 * h, cr: .25 * h, lh: { p: [.36, 1.6 + h * .26, .1], e: [1, -.3, 0], d: [0, 1, 0], n: [0, 0, 1], c: 1 }, rh: { p: [-.36, 1.6 + h * .26, .1], e: [-1, -.3, 0], d: [0, 1, 0], n: [0, 0, 1], c: 1 } });
const breathe = (s: Spec): Spec => ({ ...s, pel: [s.pel[0], s.pel[1] - .006, s.pel[2]], s3: [(s.s3?.[0] ?? 0) - .025, s.s3?.[1] ?? 0, s.s3?.[2] ?? 0] });
// in the air: both arms always do the same thing
const side = (s: 1 | -1, p: V3, e: V3, n: V3, c: number): Spec['lh'] => ({ p: [s * p[0], p[1], p[2]], e: [s * e[0], e[1], e[2]], d: [0, 1, 0], n: [s * n[0], n[1], n[2]], c });
const limbs = (w: number, y: number, z: number, toe: V3, top: V3): { lf: Spec['lf']; rf: Spec['rf'] } => ({ lf: { p: [w, y, z], k: [.2, 0, 1], f: toe, u: top }, rf: { p: [-w, y, z], k: [-.2, 0, 1], f: toe, u: top } });
const air = (pel: V3, hand: [V3, V3, V3, number], feet: { lf: Spec['lf']; rf: Spec['rf'] }, look: number): Spec => ({ pel, s1: [-.05, 0, 0], s2: [-.05, 0, 0], s3: [-.08, 0, 0], nk: [look, 0, 0], hd: [look, 0, 0], lh: side(1, ...hand), rh: side(-1, ...hand), ...feet });
/** Belly to the ground, elbows out, knees bent. */
const dive = air([0, .95, 0], [[.56, 1.66, .14], [1, -.5, -.3], [0, 0, 1], .1], limbs(.26, .34, -.34, [0, -.8, -.6], [0, -.6, .8]), -.3);
/** Both hands up on the risers, legs hanging. */
const hang = air([0, .95, 0], [[.34, 1.84, .06], [1, -.6, -.1], [-1, 0, 0], 1], limbs(.12, .13, .08, [0, -.45, .9], [0, .9, .45]), -.05);
const MADE: Record<string, [number, Spec[]]> = { Emote_Skydive: [1.4, [dive, breathe(dive)]], Emote_Glide: [3, [hang, breathe(hang)]], Emote_Wave: [.56, [wave(-1), wave(1)]], Emote_Hype: [.5, [hype(0), hype(1)]], Emote_Arms: [3, [SPECS.arms, breathe(SPECS.arms)]], Emote_T: [3, [T, breathe(T)]], Fly_Loop: [2, [SPECS.fly, breathe(SPECS.fly)]] };
/** Builds the clips once. Each swings smoothly between its poses and back. */
export async function makeEmotes() {
  if (clip('Emote_Wave')) return; const p = await Person.make({ shape: 'm0', outfit: 0, hair: 0, skin: 0, h: 1 }), N = 12;
  for (const name in MADE) {
    const [D, S] = MADE[name], [a, c] = S.map(s => solve(p.bones, s)), t = Array.from({ length: N + 1 }, (_, i) => i / N * D), k = t.map((_, i) => .5 - .5 * Math.cos(i / N * Math.PI * 2)), q = new THREE.Quaternion(), v = new THREE.Vector3();
    addClip(new THREE.AnimationClip(name, D, [...Object.keys(a.q).map(n => new THREE.QuaternionKeyframeTrack(n + '.quaternion', t, k.flatMap(w => q.slerpQuaternions(a.q[n], c.q[n], w).toArray()))), new THREE.VectorKeyframeTrack('pelvis.position', t, k.flatMap(w => v.lerpVectors(a.pel, c.pel, w).toArray()))]));
  }
  p.dispose();
}
