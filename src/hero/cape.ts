/** A cloth cape held by the shoulders, pushed by wind and kept out of the body. It is simulated around the wearer, so speed never tears it. */
import * as THREE from 'three';

export const COLS = 21, PIN = 5;
const FREE = 18, ROWS = PIN + FREE, N = COLS * ROWS, PN = PIN * COLS, LEN = 1.14;
export class Cape {
  g = new THREE.BufferGeometry(); fresh = true; /** Steps per second, and how often each one is tightened. Lower is cheaper. */ hz = 100; its = 5;
  private p = new Float32Array(N * 3); private view = new Float32Array(N * 3); private o = new Float32Array(N * 3); private c: number[] = []; private acc = 0;
  constructor(anchor: THREE.Vector3[]) {
    const idx: number[] = [], uv = new Float32Array(N * 2);
    for (let r = 0; r + 1 < ROWS; r++) for (let c = 0; c + 1 < COLS; c++) { const a = r * COLS + c; idx.push(a, a + COLS, a + 1, a + 1, a + COLS, a + COLS + 1); }
    for (let i = 0; i < N; i++) { uv[i * 2] = (i % COLS) / (COLS - 1); uv[i * 2 + 1] = Math.floor(i / COLS) / (ROWS - 1); }
    this.g.setIndex(idx); this.g.setAttribute('position', new THREE.BufferAttribute(this.view, 3)); this.g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    const L = PN - COLS, step = LEN / FREE, add = (a: number, b: number, d: number, k: number) => this.c.push(a, b, d, k);
    let w0 = 0; for (let c = 0; c + 1 < COLS; c++) w0 += anchor[L + c].distanceTo(anchor[L + c + 1]);
    const wide = (r: number) => (w0 + (1.5 - w0) * (Math.max(0, r - PIN + 1) / FREE) ** .8) / (COLS - 1);
    for (let r = PIN - 1; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
      const i = r * COLS + c, w = wide(r);
      if (c + 1 < COLS && r >= PIN) add(i, i + 1, w, 1);
      if (r + 1 < ROWS) { add(i, i + COLS, step, 1); if (c + 1 < COLS) { const d = Math.hypot(step, (w + wide(r + 1)) / 2); add(i, i + COLS + 1, d, .25); add(i + 1, i + COLS, d, .25); } }
      if (r + 2 < ROWS) add(i, i + COLS * 2, step * 2, .3);
      if (c + 2 < COLS && r >= PIN) add(i, i + 2, w * 2, .3);
    }
  }
  /** All points are relative to the wearer's position. caps: bone capsules [ax, ay, az, bx, by, bz, r]. plane: the cloth stays behind it [nx, ny, nz, d]. */
  step(dt: number, pin: THREE.Vector3[], wind: THREE.Vector3, down: THREE.Vector3, back: THREE.Vector3, caps: number[][], plane: number[], floor: number, t: number) {
    const p = this.p, o = this.o, h = 1 / this.hz;
    if (this.fresh) {
      this.fresh = false;
      for (let i = 0; i < N; i++) { const a = pin[i < PN ? i : PN - COLS + i % COLS], r = Math.max(0, Math.floor(i / COLS) - PIN + 1), q = r * LEN / FREE, b = .05 * Math.min(r, 5), A = [a.x + down.x * q + back.x * b, a.y + down.y * q + back.y * b, a.z + down.z * q + back.z * b]; for (let k = 0; k < 3; k++) p[i * 3 + k] = o[i * 3 + k] = A[k]; }
    }
    this.acc = Math.min(this.acc + dt, .05);
    for (; this.acc >= h; this.acc -= h) { this.pin(pin); this.push(h, wind, t - this.acc); this.solve(caps, plane, floor); this.limit(); }
    this.pin(pin); this.smooth(); this.g.attributes.position.needsUpdate = true; this.g.computeVertexNormals();
  }
  /** What is drawn: the simulated points with their small kinks averaged out. */
  private smooth() {
    const p = this.p, v = this.view; v.set(p);
    for (let r = 1; r < ROWS; r++) for (let c = 0; c < COLS; c++) { const i = (r * COLS + c) * 3, l = c ? i - 3 : i, e = c + 1 < COLS ? i + 3 : i, u = i - COLS * 3, d = r + 1 < ROWS ? i + COLS * 3 : i; for (let k = 0; k < 3; k++) v[i + k] = p[i + k] * .4 + (c && c + 1 < COLS ? (p[l + k] + p[e + k]) * .15 : p[i + k] * .3) + (r + 1 < ROWS ? (p[u + k] + p[d + k]) * .15 : p[i + k] * .3); }
  }
  private pin(pin: THREE.Vector3[]) { const p = this.p; for (let i = 0; i < PN; i++) { p[i * 3] = pin[i].x; p[i * 3 + 1] = pin[i].y; p[i * 3 + 2] = pin[i].z; } }
  /** Wind presses along the cloth normal, with a little drag along the flow and traveling ripples. */
  private push(h: number, w: THREE.Vector3, t: number) {
    const p = this.p, o = this.o, ws = w.length();
    for (let r = PIN; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
      const i = r * COLS + c, k = i * 3, l = (c ? i - 1 : i) * 3, e = (c + 1 < COLS ? i + 1 : i) * 3, u = (i - COLS) * 3, d = (r + 1 < ROWS ? i + COLS : i) * 3;
      const ax = p[e] - p[l], ay = p[e + 1] - p[l + 1], az = p[e + 2] - p[l + 2], bx = p[d] - p[u], by = p[d + 1] - p[u + 1], bz = p[d + 2] - p[u + 2];
      let nx = ay * bz - az * by, ny = az * bx - ax * bz, nz = ax * by - ay * bx; const q = Math.hypot(nx, ny, nz) || 1; nx /= q; ny /= q; nz /= q;
      const vx = p[k] - o[k], vy = p[k + 1] - o[k + 1], vz = p[k + 2] - o[k + 2], f = (r - PIN + 1) / FREE;
      const gust = Math.sin(t * (3 + ws * .55) - f * 5.5 + c * .35) * .55 + Math.sin(t * (5 + ws) + c * .9 - f * 9) * .3;
      const rel = (w.x - vx / h) * nx + (w.y - vy / h) * ny + (w.z - vz / h) * nz, a = rel * 3.4 + gust * (.8 + ws * 1.9) * f, dg = .35;
      o[k] = p[k]; o[k + 1] = p[k + 1]; o[k + 2] = p[k + 2];
      p[k] += vx * .988 + (nx * a + w.x * dg) * h * h; p[k + 1] += vy * .988 + (ny * a + w.y * dg - 9.8) * h * h; p[k + 2] += vz * .988 + (nz * a + w.z * dg) * h * h;
    }
  }
  /** The cloth may never grow more than a few percent longer, however violently he moves. The correction carries no speed. */
  private limit() {
    const p = this.p, o = this.o, m = LEN / FREE * 1.06;
    for (let i = PN; i < N; i++) { const k = i * 3, u = k - COLS * 3, dx = p[k] - p[u], dy = p[k + 1] - p[u + 1], dz = p[k + 2] - p[u + 2], d = Math.hypot(dx, dy, dz); if (d <= m) continue; const s = m / d - 1; p[k] += dx * s; p[k + 1] += dy * s; p[k + 2] += dz * s; o[k] += dx * s; o[k + 1] += dy * s; o[k + 2] += dz * s; }
  }
  private solve(caps: number[][], q0: number[], floor: number) {
    const p = this.p, o = this.o, C = this.c;
    for (let it = 0; it < this.its; it++) {
      for (let j = 0; j < C.length; j += 4) {
        const a = C[j], b = C[j + 1], A = a * 3, B = b * 3, dx = p[B] - p[A], dy = p[B + 1] - p[A + 1], dz = p[B + 2] - p[A + 2], d = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1e-6;
        const s = (d - C[j + 2]) / d * C[j + 3] * (d < C[j + 2] ? .4 : 1), wa = a < PN ? 0 : 1, wb = b < PN ? 0 : 1, w = wa + wb; if (!w) continue; const ka = s * wa / w, kb = s * wb / w;
        p[A] += dx * ka; p[A + 1] += dy * ka; p[A + 2] += dz * ka; p[B] -= dx * kb; p[B + 1] -= dy * kb; p[B + 2] -= dz * kb;
      }
      if (it % 2) continue;
      for (let i = PN; i < N; i++) {
        const k = i * 3, ahead = p[k] * q0[0] + p[k + 1] * q0[1] + p[k + 2] * q0[2] - q0[3]; if (ahead > 0) { const m = ahead * .35; p[k] -= q0[0] * m; p[k + 1] -= q0[1] * m; p[k + 2] -= q0[2] * m; }
        for (const q of caps) {
          const ex = q[3] - q[0], ey = q[4] - q[1], ez = q[5] - q[2], px = p[k] - q[0], py = p[k + 1] - q[1], pz = p[k + 2] - q[2], s = Math.max(0, Math.min(1, (px * ex + py * ey + pz * ez) / (ex * ex + ey * ey + ez * ez || 1)));
          const dx = px - ex * s, dy = py - ey * s, dz = pz - ez * s, d = dx * dx + dy * dy + dz * dz;
          if (d < q[6] * q[6] && d > 1e-9) { const m = q[6] / Math.sqrt(d) - 1; p[k] += dx * m; p[k + 1] += dy * m; p[k + 2] += dz * m; o[k] += (p[k] - o[k]) * .2; o[k + 1] += (p[k + 1] - o[k + 1]) * .2; o[k + 2] += (p[k + 2] - o[k + 2]) * .2; }
        }
        if (p[k + 1] < floor + .015) { p[k + 1] = floor + .015; o[k] += (p[k] - o[k]) * .3; o[k + 2] += (p[k + 2] - o[k + 2]) * .3; }
      }
    }
  }
}
