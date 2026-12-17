// Bob the Mongoose and Husk the dog. Each campus has exactly one of each. They stroll around on their own until somebody
// hangs out with them; that person's browser then moves them and everyone else sees the same thing. Playing alone uses this class too.
export const SLOT = 300000, NEAR = 26, SIZE = 17, ACTS = ['pet', 'shake', 'rollover', 'play_dead', 'speak', 'dance'];
const fine = v => typeof v === 'number' && Number.isFinite(v) && Math.abs(v) < 20000;
export class Pals {
  constructor(seed, now) { this.seed = seed >>> 0; this.at = now; this.from = null; this.lead = null; this.pose = null; this.took = 0; }
  /** Someone at x, z starts to move them. Whoever takes over from another player has to be standing with them. */
  take(id, x, z, now) {
    if (!fine(x) || !fine(z)) return false; if (this.lead === id) return true;
    if (this.lead !== null) { if (now - this.took < 2500 || !this.pose) return false; if (Math.hypot(this.pose[0] - x, this.pose[2] - z) > NEAR && Math.hypot(this.pose[5] - x, this.pose[7] - z) > NEAR) return false; }
    this.lead = id; this.took = now; return true;
  }
  /** Where they are now, from whoever moves them. */
  put(id, pose) { if (this.lead !== id || !Array.isArray(pose) || pose.length !== SIZE || !pose.every(fine)) return false; this.pose = pose; return true; }
  /** They go back to strolling, from where they stand. */
  drop(id, now) { if (this.lead !== id) return false; this.lead = null; if (this.pose) this.from = [this.pose[0], this.pose[2]]; this.at = now; return true; }
  state() { return { seed: this.seed, at: this.at, from: this.from, lead: this.lead, pose: this.pose }; }
}
