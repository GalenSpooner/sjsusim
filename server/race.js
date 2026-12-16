// The Lemon Loop: the race course and its rules. The server runs one per campus; the game runs its own when you are alone.
/** The loop in world meters, routed along paths that are clear of walls, posts and water. The first point is the start and finish line. */
export const PATH = [[-146.1,-111.2],[-156.1,-102.2],[-159.4,-98.5],[-161,-95.9],[-161.3,-94.4],[-161.2,-91.4],[-160.7,-88.6],[-158.9,-82.8],[-158.4,-77.6],[-158.5,-72.1],[-158.2,-66.2],[-158.2,-61.5],[-158.6,-58.8],[-159.6,-56.2],[-161.5,-54.1],[-164,-53],[-166.5,-52.8],[-168.8,-53.3],[-176.4,-56.7],[-180.2,-57.9],[-190.9,-61.9],[-194.5,-62.4],[-196.2,-62.2],[-197.5,-61.6],[-198.6,-60.8],[-201.7,-57.6],[-204.2,-54.7],[-205.2,-53.1],[-206.5,-49.6],[-207,-47.6],[-207.1,-45.6],[-203.9,-21.6],[-203.4,-13.6],[-202.4,-8.3],[-201.1,-4.6],[-199.9,-3],[-198.4,-1.8],[-196.6,-1.1],[-194.8,-0.9],[-189.3,-1.1],[-183.5,-0.5],[-179.6,-0.5],[-177.8,-0.3],[-176.2,0.1],[-173.2,2.1],[-170.5,4.7],[-162.9,18.6],[-160.3,21.3],[-152.6,27.6],[-151.2,29],[-140.9,42.9],[-135.4,48.6],[-133,51.8],[-128.4,60.5],[-124.7,68.8],[-123.4,72.3],[-122.7,76.2],[-122.8,78.1],[-123.2,79.8],[-124,81.4],[-125.1,82.8],[-130.1,88.4],[-144.5,101.5],[-148.5,105.8],[-155.6,112.4],[-159.6,116.9],[-165.3,122],[-169.3,126.3],[-173.5,130.3],[-177.5,134.5],[-180.1,137.1],[-182.9,139.4],[-189.4,142.8],[-193.5,146.6],[-208.2,161.8],[-258.4,220.1],[-261.2,222.9],[-262.6,224],[-265.7,225.8],[-268.6,226.9],[-271.4,227.6],[-276.2,227.7],[-327.2,219.5],[-340.9,217.9],[-347.6,216.6],[-352.4,217.2],[-381,216.1],[-389.8,216.3],[-395.8,217.3],[-400.5,219],[-407.2,222.3],[-416.4,227.9],[-420.2,231],[-422.3,233.3],[-425,238.1],[-425.8,239.7],[-426.2,241.3],[-427.2,282.1],[-427.1,287.6],[-426.4,292.2],[-424.8,296.4],[-422.3,300.3],[-417.2,304.1],[-410.9,310.7],[-404.9,315.4],[-403.6,316.1],[-400,317.2],[-393.6,320],[-390.3,321],[-384.2,323.4],[-380.8,324.3],[-365.4,327.9],[-354.5,331.8],[-304.6,340.6],[-297.4,342.7],[-295.8,343.4],[-292.4,345.9],[-291.2,346.5],[-289.8,346.8],[-288.4,346.8],[-285.4,346.4],[-280.9,345],[-245.3,327.6],[-240.8,325.7],[-237.8,325],[-236.3,325],[-233.4,325.6],[-230.6,327.3],[-229.3,328.6],[-228.1,330],[-226.1,333.4],[-213.6,356],[-206.1,370.5],[-185.8,412],[-179.3,425.6],[-177.8,430.1],[-177.4,433.1],[-177.6,435.6],[-178.7,437.6],[-184.1,443.2],[-186.1,445.6],[-187.9,448.4],[-190.1,453.1],[-191.5,458.2],[-192,463.1],[-191.7,468.8],[-190.8,472.6],[-189.7,476],[-187.5,480.3],[-185.5,483.2],[-183.3,485.7],[-181.1,487.8],[-178.4,489.8],[-175.6,491.5],[-172.6,492.9],[-169.1,494],[-165.8,494.7],[-161.2,495.1],[-158,495],[-154.6,494.4],[-151.3,493.5],[-148.3,492.4],[-145.4,490.9],[-142.7,488.9],[-139.9,486.4],[-137.7,483.7],[-135.7,480.7],[-134.1,477.5],[-132,472.7],[-129.7,465.4],[-124.8,445.1],[-123.7,441.4],[-117.6,429.7],[-114.7,425.4],[-113.7,423.4],[-113,421.3],[-112.3,414.6],[-107.6,403.1],[-105.1,396.6],[-104.2,392.8],[-103.4,383.4],[-103.8,379.2],[-105,375.5],[-109.2,369.2],[-112.3,361],[-114.5,356.8],[-115,355.5],[-115.1,354.3],[-115.1,351.3],[-114.5,348.4],[-113.9,347.1],[-113.2,345.9],[-111,343.6],[-109.8,342.6],[-107.1,341.1],[-74.1,325.4],[-68.9,322.8],[-56.6,317.3],[-51.1,315.4],[-44.1,314.1],[-39.2,313.6],[-28.7,313.3],[-25.1,313],[-23.3,312.6],[-20,311.2],[-17.6,309.4],[-15.8,306.8],[-15,305.1],[-13.6,299.4],[-2,220],[-1.1,212.2],[-1.2,202.9],[-1.7,200.1],[-2.4,199],[-24.5,174.6],[-31.6,167.4],[-39.7,158.3],[-41.8,155.5],[-43.2,152.6],[-44.1,149.3],[-44.2,147.5],[-44.1,145.7],[-43.7,144.1],[-43,142.5],[-41.2,139.6],[-30.2,127.9],[-21.5,117],[-17.5,112.5],[-6,98.7],[-2.5,93.9],[-1.6,92.3],[-0.6,88.9],[-0.5,85.9],[-1.4,82.9],[-2.9,80.3],[-5.1,77.7],[-48.9,31.6],[-54.8,26.2],[-63.1,17.6],[-67.5,13.6],[-80,-3.9],[-83.8,-8.2],[-89.4,-13.7],[-102.2,-28.1],[-107.1,-34.1],[-107.6,-35.3],[-107.9,-38.5],[-107.8,-41.7],[-107.6,-42.9],[-106.9,-44.9],[-105.3,-47.1],[-96.8,-56.2],[-71.5,-87],[-69.4,-90.2],[-67.6,-94.5],[-67.3,-96.8],[-67.8,-99.2],[-69.8,-102.1],[-73.6,-106.2],[-78.7,-112.5],[-81.1,-115.3],[-84.8,-118.8],[-85.9,-120.2],[-86.6,-121.8],[-89.7,-130],[-91.5,-133.2],[-96.1,-140.6],[-99.1,-143.7],[-101.3,-144.9],[-102.5,-145.3],[-105.2,-145.3],[-106.8,-144.9],[-110,-143.4],[-111.6,-142.3],[-130.4,-125.6],[-134.8,-121.9],[-144.7,-112.5]];
const LEN = PATH.map((a, i) => Math.hypot(PATH[(i + 1) % PATH.length][0] - a[0], PATH[(i + 1) % PATH.length][1] - a[1])), CUM = LEN.reduce((c, l) => [...c, c.at(-1) + l], [0]);
export const LENGTH = CUM.at(-1);
/** Point and direction a distance d along the course. Negative distances are behind the start line. */
export function at(d) {
  d = ((d % LENGTH) + LENGTH) % LENGTH; let i = 0; while (i < PATH.length - 1 && CUM[i + 1] <= d) i++; const a = PATH[i], b = PATH[(i + 1) % PATH.length], l = LEN[i] || 1e-6, t = (d - CUM[i]) / l;
  return { x: a[0] + (b[0] - a[0]) * t, z: a[1] + (b[1] - a[1]) * t, dx: (b[0] - a[0]) / l, dz: (b[1] - a[1]) / l };
}
/** Checkpoints, about every 40 m, ending on the finish line. All of them must be passed in order, so there are no short cuts. */
export const GATES = (() => { const n = Math.round(LENGTH / 40); return Array.from({ length: n }, (_, i) => at((i + 1) * LENGTH / n)); })();
/** Meters from a checkpoint's middle that still count. */
export const REACH = 9;
/** Where a racer lines up: two across, behind the line. */
export function grid(slot) { const p = at(-3 - Math.floor(slot / 2) * 2.4), s = slot % 2 ? .75 : -.75; return { x: p.x - p.dz * s, z: p.z + p.dx * s, yaw: Math.atan2(p.dx, p.dz) }; }

export const OPEN_MS = 15000, COUNT_MS = 4000, LINGER_MS = 60000, MOST_MS = 8 * 60000, SHOW_MS = 14000;
/** idle, open (anyone may join), count (lined up), run, over (results). All times are the shared clock in ms. */
export class Race {
  constructor() { this.phase = 'idle'; this.startAt = 0; this.endAt = 0; this.racers = new Map(); }
  join(id, now) {
    if (this.phase === 'over') this.reset();
    if (this.phase === 'idle') { this.phase = 'open'; this.startAt = now + OPEN_MS + COUNT_MS; }
    if (this.phase !== 'open' || this.racers.has(id)) return false;
    let slot = 0; const used = new Set([...this.racers.values()].map(r => r.slot)); while (used.has(slot)) slot++;
    this.racers.set(id, { id, slot, gate: 0, time: 0 }); return true;
  }
  leave(id) { if (!this.racers.delete(id)) return false; if (!this.racers.size) this.reset(); return true; }
  reset() { this.phase = 'idle'; this.startAt = this.endAt = 0; this.racers.clear(); }
  /** Feeds a racer's position. True when they passed a checkpoint. */
  move(id, x, z, now) {
    const r = this.phase === 'run' && this.racers.get(id); if (!r || r.time) return false; const g = GATES[r.gate]; if (Math.hypot(x - g.x, z - g.z) > REACH) return false;
    if (++r.gate >= GATES.length) { r.time = now - this.startAt; this.endAt = Math.min(this.endAt, now + LINGER_MS); } return true;
  }
  /** Moves the race on by the clock. True when the phase changed. */
  tick(now) {
    const was = this.phase;
    if (this.phase === 'open' && now >= this.startAt - COUNT_MS) this.phase = 'count';
    else if (this.phase === 'count' && now >= this.startAt) { this.phase = 'run'; this.endAt = this.startAt + MOST_MS; }
    else if (this.phase === 'run' && (now >= this.endAt || [...this.racers.values()].every(r => r.time))) { this.phase = 'over'; this.endAt = now + SHOW_MS; }
    else if (this.phase === 'over' && now >= this.endAt) this.reset();
    return was !== this.phase;
  }
  state() { return { phase: this.phase, startAt: this.startAt, endAt: this.endAt, racers: [...this.racers.values()].map(r => ({ ...r })) }; }
}
