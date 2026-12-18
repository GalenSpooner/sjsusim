/** Car against car on the ground plane: both are boxes turned by their yaw (forward is sin yaw, cos yaw). Shared by the player's car, traffic and the tests. */
export interface Box { x: number; y: number; z: number; yaw: number; /** Half length and half width. */ l: number; w: number }
/** The shortest way to move a out of b, or null when they do not touch. Cars more than 2.2 m apart in height (a bridge) never touch. */
export function push(a: Box, b: Box): { x: number; z: number; d: number } | null {
  if (Math.abs(a.y - b.y) > 2.2) return null; const dx = a.x - b.x, dz = a.z - b.z; if (Math.hypot(dx, dz) > Math.hypot(a.l, a.w) + Math.hypot(b.l, b.w)) return null;
  const A = [Math.sin(a.yaw), Math.cos(a.yaw)], B = [Math.sin(b.yaw), Math.cos(b.yaw)]; let best = 1e9, bx = 0, bz = 0;
  for (const [x, z] of [A, [A[1], -A[0]], B, [B[1], -B[0]]]) {
    const r = (q: number[], o: Box) => o.l * Math.abs(q[0] * x + q[1] * z) + o.w * Math.abs(q[1] * x - q[0] * z), c = dx * x + dz * z, d = r(A, a) + r(B, b) - Math.abs(c);
    if (d <= 0) return null; if (d < best) { best = d; const s = c < 0 ? -1 : 1; bx = x * s; bz = z * s; }
  }
  return { x: bx * best, z: bz * best, d: best };
}
/** How much of the move (0 to 1) car a can make before it touches any of the others. Cars it already touches do not hold it, so it can always back out. */
export function sweep(a: Box, mx: number, mz: number, others: Box[]): number {
  const n = Math.max(1, Math.ceil(Math.hypot(mx, mz) / .25)), free = others.filter(o => !push(a, o));
  for (let i = 1; i <= n; i++) { const at = { ...a, x: a.x + mx * i / n, z: a.z + mz * i / n }; if (free.some(o => push(at, o))) return (i - 1) / n; } return 1;
}
