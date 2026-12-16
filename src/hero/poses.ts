/** Poses described by where hands, feet and hips are, and a solver that turns them into bone rotations. */
import * as THREE from 'three';
import { limb } from '../npc/pose';

const V = THREE.Vector3, Q = THREE.Quaternion;
export type V3 = [number, number, number];
export type Bones = Record<string, THREE.Object3D>;
export const NAMES = ['pelvis', 'spine_01', 'spine_02', 'spine_03', 'neck_01', 'Head', ...['l', 'r'].flatMap(s => ['clavicle', 'upperarm', 'lowerarm', 'hand', 'thumb_01', 'thumb_02', 'thumb_03', 'index_01', 'index_02', 'index_03', 'middle_01', 'middle_02', 'middle_03', 'ring_01', 'ring_02', 'ring_03', 'pinky_01', 'pinky_02', 'pinky_03', 'thigh', 'calf', 'foot', 'ball'].map(n => n + '_' + s))];

/** Positions are meters in the person's own space: x to their left, y up, z ahead. p = ankle, k = where the knee points, f = toes, u = top of the foot, b = toe bend. */
interface Foot { p: V3; k: V3; f?: V3; u?: V3; b?: number }
/** p = wrist, e = where the elbow points, d = fingers, n = palm, c = 0 open to 1 fist. */
interface Hand { p: V3; e: V3; d: V3; n: V3; c?: number }
export interface Spec { pel: V3; pr?: V3; s1?: V3; s2?: V3; s3?: V3; nk?: V3; hd?: V3; cl?: number; cr?: number; lf: Foot; rf: Foot; lh: Hand; rh: Hand }
export interface Pose { q: Record<string, THREE.Quaternion>; pel: THREE.Vector3 }

const basis = (d: THREE.Vector3, n: THREE.Vector3) => {
  const z = d.clone().normalize(), y = n.clone().addScaledVector(z, -n.dot(z)).normalize();
  return new Q().setFromRotationMatrix(new THREE.Matrix4().makeBasis(new V().crossVectors(y, z), y, z));
};

/** Works on any of the game's rigs, because they all rest with unrotated bones. Solve once, then blend the result. */
export function solve(src: Bones, s: Spec): Pose {
  const B: Bones = {}, root = new THREE.Group();
  const copy = (o: THREE.Object3D, p: THREE.Object3D) => { const c = new THREE.Object3D(); c.position.copy(o.position); p.add(c); B[o.name] = c; for (const k of o.children) if (NAMES.includes(k.name)) copy(k, c); };
  copy(src.pelvis, root);
  const E = (n: string, r?: V3) => { if (r) B[n].quaternion.setFromEuler(new THREE.Euler(...r, 'YXZ')); };
  const at = (n: string) => B[n].getWorldPosition(new V());
  const setW = (n: string, q: THREE.Quaternion) => { B[n].quaternion.copy(B[n].parent!.getWorldQuaternion(new Q()).invert().multiply(q)); B[n].updateWorldMatrix(false, true); };
  root.updateWorldMatrix(true, true);
  const palm: Record<string, THREE.Quaternion> = {}, axis: Record<string, THREE.Vector3> = {}, thumb: Record<string, THREE.Quaternion[]> = {};
  for (const k of ['l', 'r']) {
    const h = at('hand_' + k), m = at('middle_01_' + k).sub(h), i = at('index_01_' + k).sub(h), n = new V().crossVectors(m, i);
    if (n.dot(new V(k === 'l' ? -1 : 1, -.6, 0)) < 0) n.negate();
    palm[k] = basis(m, n); axis[k] = new V().crossVectors(m, n).normalize();
    // a closed thumb folds across the palm and lies over the fingers
    const M = m.clone().normalize(), P = n.clone().addScaledVector(M, -n.dot(M)).normalize(), S = i.clone().addScaledVector(M, -i.dot(M)).addScaledVector(P, -i.dot(P)).normalize().negate(), v = (a: number, b: number, c: number) => new V().addScaledVector(M, a).addScaledVector(P, b).addScaledVector(S, c).normalize(), t = ['01', '02', '03'].map(x => at(`thumb_${x}_${k}`)), d1 = t[1].clone().sub(t[0]).normalize(), d2 = t[2].clone().sub(t[1]).normalize();
    const g = [new Q().setFromUnitVectors(d1, v(.8, .62, -.1)), new Q().setFromUnitVectors(d2, v(.45, .45, .75)), new Q().setFromUnitVectors(d2, v(.0, .1, 1))]; thumb[k] = [g[0], g[0].clone().invert().multiply(g[1]), g[1].clone().invert().multiply(g[2])];
  }
  B.pelvis.position.set(...s.pel); E('pelvis', s.pr); E('spine_01', s.s1); E('spine_02', s.s2); E('spine_03', s.s3); E('neck_01', s.nk); E('Head', s.hd);
  if (s.cl) B.clavicle_l.rotation.z = s.cl; if (s.cr) B.clavicle_r.rotation.z = -s.cr;
  root.updateWorldMatrix(true, true);
  for (const [k, f] of [['l', s.lf], ['r', s.rf]] as const) {
    limb(B['thigh_' + k], B['calf_' + k], B['foot_' + k], new V(...f.p), new V(...f.k).normalize());
    setW('foot_' + k, basis(new V(...(f.f ?? [0, 0, 1] as V3)), new V(...(f.u ?? [0, 1, 0] as V3)))); if (f.b) B['ball_' + k].rotation.x = -f.b;
  }
  for (const [k, h] of [['l', s.lh], ['r', s.rh]] as const) {
    limb(B['upperarm_' + k], B['lowerarm_' + k], B['hand_' + k], new V(...h.p), new V(...h.e).normalize());
    const w = basis(new V(...h.d), new V(...h.n)).multiply(palm[k].clone().invert());
    // half of the wrist's twist goes into the forearm, as it does in a real arm
    const fa = at('hand_' + k).sub(at('lowerarm_' + k)).normalize(), lw = B['lowerarm_' + k].getWorldQuaternion(new Q()), rel = w.clone().multiply(lw.clone().invert());
    const tw = 2 * Math.atan2(new V(rel.x, rel.y, rel.z).dot(fa), rel.w), t = Math.atan2(Math.sin(tw), Math.cos(tw));
    setW('lowerarm_' + k, new Q().setFromAxisAngle(fa, t * .5).multiply(lw)); setW('hand_' + k, w);
    const c = h.c ?? .25;
    for (const f of ['index', 'middle', 'ring', 'pinky']) if (B[`${f}_01_${k}`]) ['01', '02', '03'].forEach((i, j) => B[`${f}_${i}_${k}`].quaternion.setFromAxisAngle(axis[k], [1.3, 1.42, .6][j] * c));
    ['01', '02', '03'].forEach((i, j) => B[`thumb_${i}_${k}`].quaternion.identity().slerp(thumb[k][j], c));
  }
  const o: Pose = { q: {}, pel: B.pelvis.position.clone() }; for (const n of NAMES) if (B[n]) o.q[n] = B[n].quaternion.clone(); return o;
}

const DN: V3 = [0, -1, .12], DU: V3 = [0, .12, 1]; // pointed toes
const out = (a: number, s = 1): V3 => [Math.sin(a) * s, 0, Math.cos(a)];
const stance = (w: number, a = .28): { lf: Foot; rf: Foot } => ({ lf: { p: [w, .075, 0], k: [.25, 0, 1], f: out(a) }, rf: { p: [-w, .075, 0], k: [-.25, 0, 1], f: out(a, -1) } });
const hipL: Hand = { p: [.245, 1.02, .035], e: [1, .05, -.45], d: [-.75, -.35, .45], n: [-.3, -.45, -.8], c: 1 };
const hipR: Hand = { p: [-.245, 1.02, .035], e: [-1, .05, -.45], d: [.75, -.35, .45], n: [.3, -.45, -.8], c: 1 };
const kneel: { lf: Foot; rf: Foot } = { lf: { p: [.2, .075, .25], k: [.45, .5, 1], f: out(.3) }, rf: { p: [-.17, .125, -.47], k: [-.1, -.9, .8], f: [0, -.82, .57], u: [0, .57, .82], b: .95 } };

export const SPECS: Record<string, Spec> = {
  /** Fists on hips, chest out. */
  stand: { pel: [0, .935, 0], s1: [-.04, 0, 0], s2: [-.05, 0, 0], s3: [-.06, 0, 0], nk: [.05, 0, 0], hd: [.04, 0, 0], ...stance(.2), lh: hipL, rh: hipR },
  /** The landing: right knee and right fist on the ground, right shoulder dipped, left foot planted, left arm thrown back. */
  land: { pel: [.02, .385, -.36], pr: [.42, -.1, .12], s1: [.28, -.06, .12], s2: [.2, -.08, .12], s3: [.14, -.1, .12], cr: -.2, nk: [.02, .1, -.14], hd: [.1, .08, -.14], ...kneel, rh: { p: [-.2, .105, .12], e: [-1, .25, -.5], d: [.02, -1, .04], n: [.25, 0, -1], c: 1 }, lh: { p: [.62, .98, -.36], e: [.3, .5, -1], d: [.75, .2, -.62], n: [-.1, -.9, .1], c: .22 } },
  /** The same, eyes up. */
  rise: { pel: [.02, .385, -.36], pr: [.4, -.1, .12], s1: [.25, -.06, .12], s2: [.18, -.08, .12], s3: [.14, -.1, .12], cr: -.2, nk: [-.4, .12, -.16], hd: [-.45, .1, -.16], ...kneel, rh: { p: [-.2, .105, .12], e: [-1, .25, -.5], d: [.02, -1, .04], n: [.25, 0, -1], c: 1 }, lh: { p: [.58, .86, -.36], e: [.5, .4, -1], d: [.65, 0, -.7], n: [-.3, -.8, .1], c: .3 } },
  /** Coming down feet first, right fist cocked. */
  drop: { pel: [0, .95, 0], pr: [.12, 0, 0], s1: [.1, -.1, 0], s2: [.08, -.1, 0], s3: [0, -.1, 0], nk: [.18, .15, 0], hd: [.22, .1, 0], lf: { p: [.15, .5, .22], k: [.3, .2, 1], f: [.1, -.75, .65], u: [0, .65, .75] }, rf: { p: [-.1, .1, -.16], k: [-.1, 0, 1], f: DN, u: DU }, rh: { p: [-.42, 1.72, -.08], e: [-1, -.2, -.5], d: [.1, .95, .25], n: [.5, -.1, .85], c: 1 }, lh: { p: [.6, 1.42, .06], e: [.3, -.8, -.6], d: [.9, .25, .2], n: [.1, -.9, .3], c: .2 } },
  /** Forward flight, described standing up: the body is tipped over in the air, arms back along the sides. */
  fly: { pel: [0, .95, 0], pr: [-.05, 0, 0], s1: [-.1, .04, 0], s2: [-.12, .05, 0], s3: [-.12, .08, 0], nk: [-.5, -.06, 0], hd: [-.55, -.06, 0], cr: .3, lf: { p: [.075, .09, -.06], k: [.1, 0, 1], f: DN, u: DU }, rf: { p: [-.085, .2, -.17], k: [-.15, 0, 1], f: [0, -1, -.1], u: [0, -.1, 1] }, rh: { p: [-.3, .98, -.04], e: [-.9, 0, -.9], d: [.12, -1, .16], n: [1, .1, 0], c: 1 }, lh: { p: [.3, .98, -.04], e: [.9, 0, -.9], d: [-.12, -1, .16], n: [-1, .1, 0], c: 1 } },
  /** Straight up, both legs long. */
  launch: { pel: [0, .95, 0], pr: [-.04, 0, 0], s1: [-.05, 0, 0], s2: [-.06, 0, 0], s3: [-.08, 0, 0], nk: [-.3, 0, 0], hd: [-.35, 0, 0], cr: .3, lf: { p: [.07, .08, -.03], k: [.1, 0, 1], f: DN, u: DU }, rf: { p: [-.07, .11, -.08], k: [-.1, 0, 1], f: DN, u: DU }, rh: { p: [-.15, 2.05, .1], e: [-1, 0, -.3], d: [0, 1, .03], n: [.15, 0, 1], c: 1 }, lh: { p: [.26, .95, -.06], e: [.9, 0, -.9], d: [0, -1, .1], n: [-1, 0, 0], c: 1 } },
  hover: { pel: [0, .95, 0], s1: [-.05, 0, 0], s2: [-.05, 0, 0], s3: [-.06, 0, 0], nk: [.1, 0, 0], hd: [.12, 0, 0], lf: { p: [.09, .085, -.03], k: [.1, 0, 1], f: [.1, -.9, .42], u: [0, .42, .9] }, rf: { p: [-.11, .27, -.2], k: [-.15, 0, 1], f: DN, u: DU }, lh: { p: [.4, .98, .04], e: [.6, 0, -1], d: [.25, -1, .2], n: [-.9, -.2, .2], c: .3 }, rh: { p: [-.4, .98, .04], e: [-.6, 0, -1], d: [-.25, -1, .2], n: [.9, -.2, .2], c: .3 } },
  /** Loaded up before a jump. */
  crouch: { pel: [0, .56, -.14], pr: [.62, 0, 0], s1: [.14, 0, 0], s2: [.06, 0, 0], nk: [-.4, 0, 0], hd: [-.45, 0, 0], lf: { p: [.17, .075, .1], k: [.35, .3, 1], f: out(.2) }, rf: { p: [-.17, .115, -.16], k: [-.3, .1, 1], f: [0, -.5, .86], u: [0, .86, .5], b: .5 }, lh: { p: [.42, .66, -.36], e: [.5, .5, -1], d: [.2, -.5, -.8], n: [-.9, 0, 0], c: 1 }, rh: { p: [-.42, .66, -.36], e: [-.5, .5, -1], d: [-.2, -.5, -.8], n: [.9, 0, 0], c: 1 } },
  /** Cradling somebody across both arms, legs trailing. */
  carry: { pel: [0, .95, 0], pr: [.02, 0, 0], s1: [-.07, 0, 0], s2: [-.07, 0, 0], s3: [-.04, 0, 0], nk: [-.12, 0, 0], hd: [-.16, 0, 0], lf: { p: [.08, .1, -.12], k: [.1, 0, 1], f: DN, u: DU }, rf: { p: [-.1, .24, -.27], k: [-.15, 0, 1], f: [0, -1, -.1], u: [0, -.1, 1] }, lh: { p: [.33, 1.13, .34], e: [1, -.8, -.5], d: [-.35, .25, 1], n: [-1, .3, -.2], c: .25 }, rh: { p: [-.2, .94, .36], e: [-.9, -1, -.3], d: [.1, .1, 1], n: [.1, 1, -.1], c: .3 } },
  /** The same arms with feet on the ground. */
  cradle: { pel: [0, .935, 0], s1: [-.06, 0, 0], s2: [-.07, 0, 0], s3: [-.04, 0, 0], nk: [.08, .15, 0], hd: [.1, .2, 0], ...stance(.17), lh: { p: [.33, 1.13, .34], e: [1, -.8, -.5], d: [-.35, .25, 1], n: [-1, .3, -.2], c: .25 }, rh: { p: [-.2, .94, .36], e: [-.9, -1, -.3], d: [.1, .1, 1], n: [.1, 1, -.1], c: .3 } },
  /** Something very heavy held overhead. */
  lift: { pel: [0, .9, 0], s1: [-.05, 0, 0], s2: [-.06, 0, 0], s3: [-.08, 0, 0], nk: [-.12, 0, 0], hd: [-.1, 0, 0], cl: .35, cr: .35, ...stance(.27, .4), lh: { p: [.34, 1.93, .03], e: [1, 0, -.2], d: [.25, .25, -1], n: [0, 1, .15], c: .05 }, rh: { p: [-.34, 1.93, .03], e: [-1, 0, -.2], d: [-.25, .25, -1], n: [0, 1, .15], c: .05 } },
  /** Fists low, head set: heat vision, or a deep breath. */
  focus: { pel: [0, .9, -.03], pr: [.12, 0, 0], s1: [.05, 0, 0], nk: [-.02, 0, 0], hd: [-.08, 0, 0], lf: { p: [.2, .075, .18], k: [.2, 0, 1], f: out(.15) }, rf: { p: [-.2, .075, -.2], k: [-.3, 0, 1], f: out(.45, -1) }, lh: { p: [.4, .98, -.1], e: [.6, .1, -1], d: [.1, -1, .25], n: [-1, 0, .1], c: 1 }, rh: { p: [-.4, .98, -.1], e: [-.6, .1, -1], d: [-.1, -1, .25], n: [1, 0, .1], c: 1 } },
  /** Fingers to the brow. */
  salute: { pel: [0, .935, 0], s1: [-.04, 0, 0], s2: [-.05, 0, 0], s3: [-.06, 0, 0], nk: [.04, -.05, 0], hd: [.04, -.08, .05], ...stance(.16), lh: hipL, rh: { p: [-.2, 1.61, .2], e: [-1, -.35, .1], d: [.62, .55, .1], n: [.1, -.5, .85], c: .05 } },
  /** Coming up out of the landing: feet under him, one hand leaving the knee. */
  half: { pel: [.02, .72, -.12], pr: [.34, -.06, .03], s1: [.14, 0, .02], s2: [.08, 0, .02], s3: [.02, 0, 0], nk: [-.24, .04, 0], hd: [-.28, .04, 0], lf: { p: [.2, .075, .2], k: [.35, .2, 1], f: out(.28) }, rf: { p: [-.18, .125, -.3], k: [-.25, 0, 1], f: [-.1, -.55, .84], u: [0, .84, .55], b: .58 }, rh: { p: [-.32, .82, .12], e: [-.7, .1, -1], d: [.1, -1, .3], n: [1, 0, .2], c: 1 }, lh: { p: [.36, .84, .06], e: [.8, .1, -1], d: [-.1, -1, .3], n: [-1, 0, .2], c: .8 } },
  /** Bent down beside something heavy, hands under its edge. */
  heave: { pel: [0, .6, -.24], pr: [.75, 0, 0], s1: [.12, 0, 0], s2: [.04, 0, 0], s3: [-.04, 0, 0], nk: [-.4, 0, 0], hd: [-.4, 0, 0], lf: { p: [.24, .075, 0], k: [.45, .2, 1], f: out(.35) }, rf: { p: [-.24, .075, 0], k: [-.45, .2, 1], f: out(.35, -1) }, lh: { p: [.27, .5, .42], e: [1, -.1, -.6], d: [-.1, -.25, 1], n: [0, 1, .25], c: .35 }, rh: { p: [-.27, .5, .42], e: [-1, -.1, -.6], d: [.1, -.25, 1], n: [0, 1, .25], c: .35 } },
  tuck: { pel: [0, .95, 0], pr: [.2, 0, 0], s1: [.3, 0, 0], s2: [.3, 0, 0], s3: [.2, 0, 0], nk: [.25, 0, 0], hd: [.25, 0, 0], lf: { p: [.1, .68, .2], k: [.15, 1, .6], f: DN, u: DU }, rf: { p: [-.1, .68, .2], k: [-.15, 1, .6], f: DN, u: DU }, lh: { p: [.17, .92, .42], e: [1, -.2, -.3], d: [-.5, -.8, .2], n: [-.4, -.1, -1], c: .5 }, rh: { p: [-.17, .92, .42], e: [-1, -.2, -.3], d: [.5, -.8, .2], n: [.4, -.1, -1], c: .5 } },
  /** Arms crossed over the chest, below the letter. */
  arms: { pel: [0, .935, 0], s1: [-.04, 0, 0], s2: [-.05, 0, 0], s3: [-.05, 0, 0], nk: [.05, 0, 0], hd: [.03, 0, 0], ...stance(.19), lh: { p: [-.1, 1.17, .27], e: [1, -.55, .25], d: [-.9, .25, -.15], n: [.1, .1, -1], c: .35 }, rh: { p: [.1, 1.235, .315], e: [-1, -.55, .25], d: [.9, .1, -.25], n: [-.1, -.2, -1], c: .35 } },
  /** Explaining with one open hand. */
  talk: { pel: [0, .935, 0], s1: [-.03, 0, 0], s2: [-.04, .05, 0], s3: [-.04, .05, 0], nk: [.05, 0, 0], hd: [.04, 0, .04], ...stance(.18), lh: hipL, rh: { p: [-.28, 1.2, .34], e: [-.6, -1, -.4], d: [-.15, .3, 1], n: [.35, .9, -.25], c: .15 } },
  /** Holding something out to somebody. */
  offer: { pel: [0, .935, 0], s1: [-.04, .05, 0], s2: [-.05, .08, 0], s3: [-.05, .1, 0], nk: [.05, -.1, 0], hd: [.05, -.1, 0], ...stance(.18), lh: hipL, rh: { p: [-.16, 1.22, .5], e: [-1, -1, -.2], d: [.05, .15, 1], n: [.3, 1, -.1], c: .35 } },

  // ---- for the passenger: sitting across his arms, right arm around his neck
  ride: { pel: [0, .95, 0], pr: [-.42, 0, 0], s1: [.06, 0, 0], s2: [.08, 0, 0], s3: [.08, -.1, 0], nk: [.16, -.2, 0], hd: [.14, -.3, 0], lf: { p: [.07, .72, .6], k: [.05, 1, .7], f: [.05, -.75, .65], u: [0, .65, .75] }, rf: { p: [-.07, .68, .57], k: [-.05, 1, .7], f: [-.05, -.75, .65], u: [0, .65, .75] }, rh: { p: [-.175, 1.3, .2], e: [.35, -1, .25], d: [-.1, .55, 1], n: [-1, 0, -.1], c: .18 }, lh: { p: [.03, 1.08, .2], e: [1, -.3, -.2], d: [-.8, -.1, .5], n: [0, -1, -.2], c: .25 } },
};
