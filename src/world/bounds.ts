/** Campus, the Ave and the U District west of it, and Husky Stadium to the lake: where campus royale is played and where random errands are placed. It does not stop anyone from walking on. */
export const CAMPUS: [number, number][] = [[-520, 110], [320, 110], [320, 610], [-520, 610]];
/** Everywhere a player can go: the U District, campus, the IMA, Husky Stadium, the blocks around Greek Row and University Village. The city and the mountains past it are scenery. */
export const ZONE: [number, number][] = [[-1470, -870], [1270, -870], [1270, 1270], [-1470, 1270]];
/** Distance to the nearest edge in meters: positive inside, negative outside. */
export function inside(x: number, z: number, PLAY = CAMPUS) {
  let c = false, m = 1e9; for (let i = 0, j = PLAY.length - 1; i < PLAY.length; j = i++) { const [ax, az] = PLAY[i], [bx, bz] = PLAY[j], dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz))); m = Math.min(m, Math.hypot(x - ax - dx * t, z - az - dz * t)); if ((az > z) !== (bz > z) && x < (bx - ax) * (z - az) / (bz - az) + ax) c = !c; }
  return c ? m : -m;
}
/** The middle of the old campus, which royale games aim for. */
export const CENTER = [-300, 250];
