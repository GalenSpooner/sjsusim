/** Keeps walkers and street furniture clear of the shop fronts with a job: their boards, planters and ropes take the inner half of the pavement. No three.js here, the chunk worker uses it too. */
import { JOBS } from '../econ.data';

/** How far from the wall people walk past a front. */
const PASS = 2.4;
/** Whether x, z is on the pavement in front of one of them. m: extra metres on each side. */
export const atFront = (x: number, z: number, m = 0) => JOBS.some(({ shop: [X, Z, w, s] }) => Math.abs(z - Z) < w / 2 + m && (x - X) * s > -2 && (x - X) * s < 6);
/** Where a walker headed for x, z should go instead: the same z, out past what stands on the pavement. */
export function pass(x: number, z: number) { for (const { shop: [X, Z, w, s] } of JOBS) { const a = Math.abs(z - Z) - w / 2, o = (x - X) * s; if (a < 1.6 && o > -1 && o < PASS) return X + s * (a < 0 ? PASS : PASS - (PASS - o) * a / 1.6); } return x; }
