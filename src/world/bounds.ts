/** The playable area: central and north campus. Everything past it is still drawn, but nobody can walk there. */
export const PLAY: [number, number][] = [[-473, -351], [-243, -351], [-57, -351], [15, -348], [124, -353], [232, -354], [262, -330], [272, -285], [277, -214], [279, -142], [278, -90], [274, -16], [265, 56], [255, 109], [237, 196], [163, 574], [155, 650], [136, 698], [104, 742], [60, 768], [0, 790], [-70, 802], [-150, 792], [-252, 737], [-374, 645], [-448, 594], [-492, 559], [-480, 526], [-474, 452]];
/** Distance to the nearest edge in meters: positive inside, negative outside. */
export function inside(x: number, z: number) {
  let c = false, m = 1e9; for (let i = 0, j = PLAY.length - 1; i < PLAY.length; j = i++) { const [ax, az] = PLAY[i], [bx, bz] = PLAY[j], dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz))); m = Math.min(m, Math.hypot(x - ax - dx * t, z - az - dz * t)); if ((az > z) !== (bz > z) && x < (bx - ax) * (z - az) / (bz - az) + ax) c = !c; }
  return c ? m : -m;
}
export const CENTER = PLAY.reduce((a, p) => [a[0] + p[0] / PLAY.length, a[1] + p[1] / PLAY.length], [0, 0]);
