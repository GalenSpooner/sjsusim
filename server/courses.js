// Every race course: where it goes, where the checkpoints, item boxes and ramps are. The server and the game both read this.
/** The Lemon Loop in world meters, routed along paths that are clear of walls, posts and water. The first point is the start and finish line. */
export const LOOP = [[-146.1,-111.2],[-156.1,-102.2],[-159.4,-98.5],[-161,-95.9],[-161.3,-94.4],[-161.2,-91.4],[-160.7,-88.6],[-158.9,-82.8],[-158.4,-77.6],[-158.5,-72.1],[-158.2,-66.2],[-158.2,-61.5],[-158.6,-58.8],[-159.6,-56.2],[-161.5,-54.1],[-164,-53],[-166.5,-52.8],[-168.8,-53.3],[-176.4,-56.7],[-180.2,-57.9],[-190.9,-61.9],[-194.5,-62.4],[-196.2,-62.2],[-197.5,-61.6],[-198.6,-60.8],[-201.7,-57.6],[-204.2,-54.7],[-205.2,-53.1],[-206.5,-49.6],[-207,-47.6],[-207.1,-45.6],[-203.9,-21.6],[-203.4,-13.6],[-202.4,-8.3],[-201.1,-4.6],[-199.9,-3],[-198.4,-1.8],[-196.6,-1.1],[-194.8,-0.9],[-189.3,-1.1],[-183.5,-0.5],[-179.6,-0.5],[-177.8,-0.3],[-176.2,0.1],[-173.2,2.1],[-170.5,4.7],[-162.9,18.6],[-160.3,21.3],[-152.6,27.6],[-151.2,29],[-140.9,42.9],[-135.4,48.6],[-133,51.8],[-128.4,60.5],[-124.7,68.8],[-123.4,72.3],[-122.7,76.2],[-122.8,78.1],[-123.2,79.8],[-124,81.4],[-125.1,82.8],[-130.1,88.4],[-144.5,101.5],[-148.5,105.8],[-155.6,112.4],[-159.6,116.9],[-165.3,122],[-169.3,126.3],[-173.5,130.3],[-177.5,134.5],[-180.1,137.1],[-182.9,139.4],[-189.4,142.8],[-193.5,146.6],[-208.2,161.8],[-258.4,220.1],[-261.2,222.9],[-262.6,224],[-265.7,225.8],[-268.6,226.9],[-271.4,227.6],[-276.2,227.7],[-327.2,219.5],[-340.9,217.9],[-347.6,216.6],[-352.4,217.2],[-381,216.1],[-389.8,216.3],[-395.8,217.3],[-400.5,219],[-407.2,222.3],[-416.4,227.9],[-420.2,231],[-422.3,233.3],[-425,238.1],[-425.8,239.7],[-426.2,241.3],[-427.2,282.1],[-427.1,287.6],[-426.4,292.2],[-424.8,296.4],[-422.3,300.3],[-417.2,304.1],[-410.9,310.7],[-404.9,315.4],[-403.6,316.1],[-400,317.2],[-393.6,320],[-390.3,321],[-384.2,323.4],[-380.8,324.3],[-365.4,327.9],[-354.5,331.8],[-304.6,340.6],[-297.4,342.7],[-295.8,343.4],[-292.4,345.9],[-291.2,346.5],[-289.8,346.8],[-288.4,346.8],[-285.4,346.4],[-280.9,345],[-245.3,327.6],[-240.8,325.7],[-237.8,325],[-236.3,325],[-233.4,325.6],[-230.6,327.3],[-229.3,328.6],[-228.1,330],[-226.1,333.4],[-213.6,356],[-206.1,370.5],[-185.8,412],[-179.3,425.6],[-177.8,430.1],[-177.4,433.1],[-177.6,435.6],[-178.7,437.6],[-184.1,443.2],[-186.1,445.6],[-187.9,448.4],[-190.1,453.1],[-191.5,458.2],[-192,463.1],[-191.7,468.8],[-190.8,472.6],[-189.7,476],[-187.5,480.3],[-185.5,483.2],[-183.3,485.7],[-181.1,487.8],[-178.4,489.8],[-175.6,491.5],[-172.6,492.9],[-169.1,494],[-165.8,494.7],[-161.2,495.1],[-158,495],[-154.6,494.4],[-151.3,493.5],[-148.3,492.4],[-145.4,490.9],[-142.7,488.9],[-139.9,486.4],[-137.7,483.7],[-135.7,480.7],[-134.1,477.5],[-132,472.7],[-129.7,465.4],[-124.8,445.1],[-123.7,441.4],[-117.6,429.7],[-114.7,425.4],[-113.7,423.4],[-113,421.3],[-112.3,414.6],[-107.6,403.1],[-105.1,396.6],[-104.2,392.8],[-103.4,383.4],[-103.8,379.2],[-105,375.5],[-109.2,369.2],[-112.3,361],[-114.5,356.8],[-115,355.5],[-115.1,354.3],[-115.1,351.3],[-114.5,348.4],[-113.9,347.1],[-113.2,345.9],[-111,343.6],[-109.8,342.6],[-107.1,341.1],[-74.1,325.4],[-68.9,322.8],[-56.6,317.3],[-51.1,315.4],[-44.1,314.1],[-39.2,313.6],[-28.7,313.3],[-25.1,313],[-23.3,312.6],[-20,311.2],[-17.6,309.4],[-15.8,306.8],[-15,305.1],[-13.6,299.4],[-2,220],[-1.1,212.2],[-1.2,202.9],[-1.7,200.1],[-2.4,199],[-24.5,174.6],[-31.6,167.4],[-39.7,158.3],[-41.8,155.5],[-43.2,152.6],[-44.1,149.3],[-44.2,147.5],[-44.1,145.7],[-43.7,144.1],[-43,142.5],[-41.2,139.6],[-30.2,127.9],[-21.5,117],[-17.5,112.5],[-6,98.7],[-2.5,93.9],[-1.6,92.3],[-0.6,88.9],[-0.5,85.9],[-1.4,82.9],[-2.9,80.3],[-5.1,77.7],[-48.9,31.6],[-54.8,26.2],[-63.1,17.6],[-67.5,13.6],[-80,-3.9],[-83.8,-8.2],[-89.4,-13.7],[-102.2,-28.1],[-107.1,-34.1],[-107.6,-35.3],[-107.9,-38.5],[-107.8,-41.7],[-107.6,-42.9],[-106.9,-44.9],[-105.3,-47.1],[-96.8,-56.2],[-71.5,-87],[-69.4,-90.2],[-67.6,-94.5],[-67.3,-96.8],[-67.8,-99.2],[-69.8,-102.1],[-73.6,-106.2],[-78.7,-112.5],[-81.1,-115.3],[-84.8,-118.8],[-85.9,-120.2],[-86.6,-121.8],[-89.7,-130],[-91.5,-133.2],[-96.1,-140.6],[-99.1,-143.7],[-101.3,-144.9],[-102.5,-145.3],[-105.2,-145.3],[-106.8,-144.9],[-110,-143.4],[-111.6,-142.3],[-130.4,-125.6],[-134.8,-121.9],[-144.7,-112.5]];
const DATA = [
  { id: 'lemon', n: 'Lemon Loop', veh: 'scooter', loop: true, pts: LOOP },
  { id: 'ave', n: 'The Ave Sprint', veh: 'car', pts: [[-566.7, -756.4], [-566.9, -730], [-567.4, -665.1], [-567.7, -573.1], [-568.3, -475.5], [-569.4, -375.3], [-569.4, -311.5], [-570.1, -232.4], [-570.6, -179.8], [-571.2, -107.9]] },
  { id: 'stevens', n: 'Stevens Way to Rainier Vista', veh: 'scooter', pts: [[-130.5, -185.3], [-98.7, -157.3], [-49.7, -108.7], [6.7, -52], [29.3, -18.6], [50, -6], [72.8, 5.3], [83.1, 23.6], [78.3, 54], [69, 85.1], [61.5, 114.3], [62.2, 134], [74.1, 181.2], [80, 210.9], [82.8, 237.9], [83.7, 267.5], [82.9, 289.2], [80.4, 310.7], [76.4, 329.5], [60.7, 354.6], [50.4, 373.2], [42.4, 396.6], [41.5, 428], [40.9, 458.7], [38.9, 487], [31.1, 523.3], [18.9, 553.2], [2.9, 580.2], [-13.4, 600.3], [-31.9, 617.9]] },
  { id: 'uvillage', n: 'U Village Dash', veh: 'car', pts: [[78.1, -361.1], [123.9, -363.9], [235.3, -365.4], [279.5, -365.7], [340, -368], [350.5, -382.2], [350.3, -429.8], [349.3, -500.4], [348.7, -545.9], [348.1, -594.4], [347.5, -639.6], [346.9, -683.7], [346.4, -719.2]] },
  { id: 'stadium', n: 'Husky Stadium Run', veh: 'car', pts: [[220.6, 425.5], [201.8, 520.6], [193.9, 560.4], [190, 600], [177.6, 646.9], [165.1, 684.3], [155.6, 711.1], [136.1, 766.5], [118.4, 813.5], [102.3, 868], [93.1, 912], [86.4, 973.9], [84.6, 1047.9]] },
];
/** Street races start this far along the street, so there is room for the starting grid. */
const START = 40;
export class Course {
  constructor(d) {
    Object.assign(this, d); this.loop = !!d.loop; const P = this.pts, m = this.loop ? P.length : P.length - 1; this.len = []; this.cum = [0];
    for (let i = 0; i < m; i++) { const b = P[(i + 1) % P.length]; this.len.push(Math.hypot(b[0] - P[i][0], b[1] - P[i][1])); this.cum.push(this.cum[i] + this.len[i]); }
    this.L = this.cum[m]; this.start = this.loop ? 0 : START; this.car = this.veh === 'car';
    /** Checkpoints in order, ending on the finish line. */
    const n = Math.round((this.L - this.start) / (this.loop ? 40 : 30)); this.gates = Array.from({ length: n }, (_, i) => this.at(this.start + (i + 1) * (this.L - this.start) / n));
    /** Meters from a checkpoint's middle that still count. */ this.reach = this.loop ? 9 : 12;
    /** How many checkpoints may be jumped over: cutting a corner on the street courses is allowed, about 100 m at a time. */ this.skip = this.loop ? 0 : 3;
    // rows of item boxes, and ramps on one side of the road where it runs straight long enough to land
    this.boxes = []; this.ramps = []; const row = this.car ? [-3, 0, 3] : this.loop ? [-.7, .7] : [-1.8, 0, 1.8], every = this.loop ? 260 : 125;
    for (let d = this.start + 70; d < this.L - 40; d += every) { const p = this.at(d); for (const o of row) this.boxes.push({ x: p.x - p.dz * o, z: p.z + p.dx * o }); }
    if (!this.loop) for (let d = this.start + 120, k = 0; d < this.L - 70; d += 125) { const a = this.at(d - 8), b = this.at(d + (this.car ? 45 : 18)); if (a.dx * b.dx + a.dz * b.dz < (this.car ? .992 : .97)) { d -= 115; continue; } const p = this.at(d), o = (k++ % 2 ? -1 : 1) * (this.car ? 2.5 : 1.7); this.ramps.push({ x: p.x - p.dz * o, z: p.z + p.dx * o, yaw: Math.atan2(p.dx, p.dz), l: this.car ? 6 : 3.4, w: this.car ? 3.2 : 1.9, h: this.car ? 1.5 : .95 }); }
  }
  /** Point and direction a distance d along the course. On the loop a negative distance is behind the line; a street course ends at its ends. */
  at(d) {
    d = this.loop ? ((d % this.L) + this.L) % this.L : Math.min(this.L, Math.max(0, d)); let i = 0; while (i < this.len.length - 1 && this.cum[i + 1] <= d) i++; const a = this.pts[i], b = this.pts[(i + 1) % this.pts.length], l = this.len[i] || 1e-6, t = (d - this.cum[i]) / l;
    return { x: a[0] + (b[0] - a[0]) * t, z: a[1] + (b[1] - a[1]) * t, dx: (b[0] - a[0]) / l, dz: (b[1] - a[1]) / l };
  }
  /** Distance along the course of the nearest point to x, z, and how far off it is. */
  near(x, z) { let s = 0, d = 1e9; for (let i = 0; i < this.len.length; i++) { const p = this.pts[i], q = this.pts[(i + 1) % this.pts.length], a = q[0] - p[0], b = q[1] - p[1], l2 = a * a + b * b, k = Math.min(1, Math.max(0, ((x - p[0]) * a + (z - p[1]) * b) / (l2 || 1))), e = Math.hypot(p[0] + a * k - x, p[1] + b * k - z); if (e < d) { d = e; s = this.cum[i] + Math.sqrt(l2) * k; } } return { s, d }; }
  /** Where a racer lines up: two across, behind the line. */
  grid(slot) { const c = this.car, p = this.at(this.start - 3 - Math.floor(slot / 2) * (c ? 6.4 : 2.4)), s = (slot % 2 ? 1 : -1) * (c ? 2.1 : .75); return { x: p.x - p.dz * s, z: p.z + p.dx * s, yaw: Math.atan2(p.dx, p.dz) }; }
}
export const COURSES = DATA.map(d => new Course(d));
export const course = id => COURSES.find(c => c.id === id) ?? COURSES[0];
/** Most racers at once: the starting grid of a street course holds this many cars. */
export const MAX = 12;

export const BOX_MS = 6000, BRICK_MS = 30000, BOX_R = 2.1, BRICK_R = 1.7, SPIN_MS = 1300, GOOSE_MS = 3200;
/** Item boxes and what comes out of them: a boost, a wet brick to drop behind you, or a homing goose for whoever is just ahead. */
export class Items {
  constructor(c) { this.c = c; this.off = new Map(); this.has = new Map(); this.bricks = []; this.safe = new Map(); this.n = 0; this.ev = []; }
  clear() { this.off.clear(); this.has.clear(); this.safe.clear(); this.bricks = []; this.ev = []; }
  /** Feeds a racer's position. back: 0 in the lead, 1 in last place; the further back, the better the luck. True when something happened. */
  move(id, x, z, now, back, rnd = Math.random) {
    let hit = false;
    if (!this.has.has(id)) for (let i = 0; i < this.c.boxes.length; i++) { const b = this.c.boxes[i]; if ((this.off.get(i) ?? 0) > now || Math.hypot(b.x - x, b.z - z) > BOX_R) continue; this.off.set(i, now + BOX_MS); const r = rnd(), item = back > 0 && r < .2 + back * .35 ? 'goose' : r < .62 ? 'boost' : 'brick'; this.has.set(id, item); this.ev.push({ k: 'get', id, item }); hit = true; break; }
    if ((this.safe.get(id) ?? 0) < now) for (const b of this.bricks) if ((b.by !== id || now - b.at > 1500) && Math.hypot(b.x - x, b.z - z) < BRICK_R) { this.bricks.splice(this.bricks.indexOf(b), 1); this.safe.set(id, now + SPIN_MS + 1500); this.ev.push({ k: 'spin', id, n: b.n }); hit = true; break; }
    return hit;
  }
  /** Uses what id holds from x, z facing yaw. ahead: the racer in front of them, if any. */
  use(id, x, z, yaw, now, ahead) {
    let item = this.has.get(id); if (!item) return false; this.has.delete(id); if (item === 'goose' && !ahead) item = 'boost'; // nobody to chase: it chases you
    if (item === 'brick') { const b = { n: ++this.n, by: id, at: now, x: x - Math.sin(yaw) * 3.6, z: z - Math.cos(yaw) * 3.6 }; this.bricks.push(b); if (this.bricks.length > 14) this.bricks.shift(); }
    this.ev.push({ k: 'use', id, item, ...(item === 'goose' ? { to: ahead } : {}) }); return true;
  }
  tick(now) { const n = this.bricks.length; this.bricks = this.bricks.filter(b => now - b.at < BRICK_MS); let ch = this.bricks.length !== n; for (const [i, t] of this.off) if (t <= now) { this.off.delete(i); ch = true; } return ch; }
  state() { return { off: [...this.off.keys()], bricks: this.bricks.map(({ n, x, z }) => ({ n, x, z })) }; }
}
