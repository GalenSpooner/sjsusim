/** Recorded sounds from Wikimedia Commons (credits in docs/sounds.json), with Web Audio synthesis for anything that has no recording. */
import { G, clamp } from '../core/ctx';
type N = AudioNode; const BUS = ['music', 'sfx', 'amb', 'ui'] as const; interface Bed { g: GainNode; f: BiquadFilterNode }
const MIN = [0, 2, 3, 5, 7, 8, 10], MAJ = [0, 2, 4, 5, 7, 9, 11];
interface Track { n: string; a: string; f?: string; bpm: number; root: number; prog: number[]; mode: number[]; style: string }
const rec = (n: string, a: string, f: string): Track => ({ n, a, f, bpm: 0, root: 0, prog: [], mode: [], style: '' });
export const TRACKS: Track[] = [
  rec('Frolic', 'Purrple Cat', 'music0.mp3'), rec('Coffee Jelly', 'Purrple Cat', 'music2.mp3'),
  { n: 'Rain on Red Square', a: 'Gray Sky Trio', bpm: 74, root: 57, prog: [0, 5, 3, 4], mode: MIN, style: 'lofi' }, { n: 'Last Scooter Home', a: 'Lemon Dept.', bpm: 112, root: 60, prog: [0, 4, 5, 3], mode: MAJ, style: 'synth' }, { n: 'Midterm Season', a: 'The Undeclared', bpm: 96, root: 52, prog: [0, 3, 0, 4], mode: MIN, style: 'beat' }, { n: 'Drumheller Dream', a: 'Cascade Choir', bpm: 62, root: 55, prog: [0, 2, 5, 3], mode: [0, 2, 4, 6, 7, 9, 11], style: 'amb' }, { n: 'Ave After Dark', a: 'Happy Noodle Sound', bpm: 124, root: 50, prog: [0, 0, 5, 6], mode: [0, 2, 3, 5, 7, 9, 10], style: 'synth' }, { n: 'Cherry Blossom Static', a: 'Quad Squad', bpm: 84, root: 62, prog: [0, 4, 3, 4], mode: MAJ, style: 'lofi' },
];
export class Sound {
  ctx?: AudioContext; /** Other players' voices come in here. */ voiceOut?: GainNode; private bus: Record<string, GainNode> = {}; private noise!: AudioBuffer; private beds: Record<string, Bed> = {}; private bird = 4; private beat = 0; private nextT = 0; playing = false; track = 0; private verb!: ConvolverNode; private lastFoot = 0; private rollT = 0;
  /** Browsers only allow audio after a user gesture. */
  start() {
    if (this.ctx) { void this.ctx.resume(); return; } const c = this.ctx = new AudioContext(), comp = c.createDynamicsCompressor(); comp.threshold.value = -16; comp.ratio.value = 5; const mute = c.createGain(); mute.gain.value = new URLSearchParams(location.search).has('mute') ? 0 : 1; comp.connect(mute); mute.connect(c.destination); const m = this.bus.master = c.createGain(); m.connect(comp); for (const b of BUS) { const g = this.bus[b] = c.createGain(); g.connect(m); } this.voiceOut = c.createGain(); this.voiceOut.connect(m);
    const L = c.sampleRate * 2; this.noise = c.createBuffer(1, L, c.sampleRate); const d = this.noise.getChannelData(0); for (let i = 0; i < L; i++) d[i] = Math.random() * 2 - 1; const ir = c.createBuffer(2, Math.floor(c.sampleRate * 1.6), c.sampleRate); for (let k = 0; k < 2; k++) { const q = ir.getChannelData(k); for (let i = 0; i < q.length; i++) q[i] = (Math.random() * 2 - 1) * (1 - i / q.length) ** 3; } this.verb = c.createConvolver(); this.verb.buffer = ir; const vg = c.createGain(); vg.gain.value = .35; this.verb.connect(vg); vg.connect(this.bus.sfx);
    this.bed('rain', 'highpass', 900, this.bus.amb); this.bed('wind', 'lowpass', 260, this.bus.amb); this.bed('crowd', 'bandpass', 480, this.bus.amb); this.bed('city', 'lowpass', 140, this.bus.amb); this.bed('roll', 'bandpass', 600, this.bus.sfx); this.bed('fountain', 'highpass', 1100, this.bus.amb); this.bed('skid', 'bandpass', 2300, this.bus.sfx); this.beds.skid.f.Q.value = 7; this.volumes(); this.nextT = c.currentTime + .1; void this.samples();
  }
  private buf: Record<string, AudioBuffer[]> = {}; private gainOf: Record<string, number> = {}; private last: Record<string, number> = {}; private loops: Record<string, { s: AudioBufferSourceNode; g: GainNode }> = {};
  /** Loads the recorded sounds. Anything missing keeps its synthesised stand-in. */
  private async samples() {
    const c = this.ctx!; let m: Record<string, { f: string[]; v?: number; loop?: string; len?: number }>; try { m = (await (await fetch('assets/snd/sounds.json')).json()).s; } catch { return; }
    await Promise.all(Object.entries(m).map(async ([n, q]) => { const L = (await Promise.all(q.f.map(async f => { try { return await c.decodeAudioData(await (await fetch('assets/snd/' + f)).arrayBuffer()); } catch { return null; } }))).filter((b): b is AudioBuffer => !!b); if (!L.length) return; this.buf[n] = L; this.gainOf[n] = q.v ?? 1; if (q.loop) { const s = c.createBufferSource(), g = c.createGain(); const end = Math.min(q.len ?? L[0].duration, L[0].duration); s.buffer = L[0]; s.loop = true; s.loopEnd = end; g.gain.value = 0; s.connect(g); g.connect(this.bus[q.loop] ?? this.bus.amb); s.start(0, Math.random() * end * .95); this.loops[n] = { s, g }; } }));
  }
  /** Plays a recording with slight pitch change and no immediate repeats. False when there is none. */
  private smp(n: string, v = 1, out?: N, rate = 1, vary = .06, at = 0, dur = 0): boolean {
    const c = this.ctx, L = this.buf[n]; if (!c || !L) return false; let i = Math.floor(Math.random() * L.length); if (L.length > 1 && i === this.last[n]) i = (i + 1) % L.length; this.last[n] = i;
    const s = c.createBufferSource(), g = c.createGain(), t = c.currentTime + at; s.buffer = L[i]; s.playbackRate.value = rate * (1 + (Math.random() * 2 - 1) * vary); g.gain.value = v * this.gainOf[n]; s.connect(g); g.connect(out ?? this.bus.sfx); s.start(t); if (dur) { g.gain.setValueAtTime(v * this.gainOf[n], t + dur); g.gain.linearRampToValueAtTime(0, t + dur + .25); s.stop(t + dur + .3); } return true;
  }
  private level(n: string, v: number, rate = 0): boolean { const l = this.loops[n], t = this.ctx!.currentTime; if (!l) return false; l.g.gain.setTargetAtTime(v * this.gainOf[n], t, .3); if (rate) l.s.playbackRate.setTargetAtTime(rate, t, .15); return true; }
  private bed(n: string, t: BiquadFilterType, f: number, out: N) { const c = this.ctx!, s = c.createBufferSource(), b = c.createBiquadFilter(), g = c.createGain(); s.buffer = this.noise; s.loop = true; b.type = t; b.frequency.value = f; g.gain.value = 0; s.connect(b); b.connect(g); g.connect(out); s.start(0, Math.random()); this.beds[n] = { g, f: b }; }
  volumes() { if (!this.ctx) return; const s = G.set, q = (x: number) => x <= 0 ? 0 : x * x; this.bus.master.gain.value = q(s.master); this.bus.music.gain.value = q(s.music) * .9; this.bus.sfx.gain.value = q(s.sfx); this.bus.amb.gain.value = q(s.amb); this.bus.ui.gain.value = q(s.sfx) * .8; }
  private burst(f: number, dur: number, vol: number, type: BiquadFilterType = 'bandpass', q = 1, out?: N, f2?: number, at = 0) { const c = this.ctx; if (!c) return; const t = c.currentTime + at, s = c.createBufferSource(), b = c.createBiquadFilter(), g = c.createGain(); s.buffer = this.noise; b.type = type; b.frequency.setValueAtTime(f, t); if (f2) b.frequency.exponentialRampToValueAtTime(f2, t + dur); b.Q.value = q; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .004); g.gain.exponentialRampToValueAtTime(.0005, t + dur); s.connect(b); b.connect(g); g.connect(out ?? this.bus.sfx); s.start(t, Math.random()); s.stop(t + dur + .05); }
  private tone(f: number, dur: number, vol: number, type: OscillatorType = 'sine', at = 0, out?: N, f2?: number, atk = .006) { const c = this.ctx; if (!c) return; const t = c.currentTime + at, o = c.createOscillator(), g = c.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + dur); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + atk); g.gain.exponentialRampToValueAtTime(.0005, t + Math.max(dur, atk + .02)); o.connect(g); g.connect(out ?? this.bus.ui); o.start(t); o.stop(t + dur + atk + .05); }
  /** Cartoon sounds for the fall in Red Square. */
  slip(n: 'squeak' | 'up' | 'down' | 'boom' | 'thud' | 'boing' | 'violin') {
    if (!this.ctx) return; const S = this.bus.sfx;
    if (n === 'squeak') this.tone(650 + Math.random() * 500, .12, .09, 'square', 0, S, 1800);
    else if (n === 'up') this.tone(260, 1.3, .17, 'sine', 0, S, 1750, .05);
    else if (n === 'down') this.tone(1750, 1.05, .17, 'sine', 0, S, 150, .02);
    else if (n === 'boing') this.tone(150, .4, .22, 'triangle', 0, S, 560);
    else if (n === 'thud') { this.tone(120, .28, .4, 'sine', 0, S, 42); this.burst(3200, .22, .14, 'highpass', .7, S); this.smp('land', 1.1); }
    else if (n === 'boom') { this.smp('rage_boom', .9, undefined, 1, .02); this.smp('crash', .8); this.tone(75, 1.1, .7, 'sine', 0, S, 26); this.burst(900, .6, .6, 'lowpass', .7, S, 80); this.burst(4800, .55, .22, 'highpass', .6, S); }
    else [440, 415, 392, 349].forEach((f, i) => { this.tone(f, i === 3 ? 1.9 : .75, .055, 'sawtooth', .35 + i * .7, S, i === 3 ? f * .97 : undefined, .12); this.tone(f * 1.006, i === 3 ? 1.9 : .75, .045, 'sawtooth', .35 + i * .7, S, undefined, .12); });
  }
  foot(s: string, v: number) {
    if (!this.ctx || this.ctx.currentTime - this.lastFoot < .08) return; this.lastFoot = this.ctx.currentTime; const r = .85 + Math.random() * .3, wet = G.world.sky.cur.wet > .4;
    if (s === 'land' ? this.smp('land', Math.min(1.2, v)) : s === 'jump' ? this.smp('cloth', .6 * v) : this.smp('step_' + s, v * (.8 + Math.random() * .3), s === 'floor' ? undefined : undefined)) { if (wet) this.smp('step_wet', .6 * v); return; }
    if (s === 'jump') { this.burst(300, .12, .1 * v, 'lowpass'); return; } if (s === 'land') { this.burst(160, .16, .5 * Math.min(1, v), 'lowpass'); this.burst(900, .07, .14 * v); return; }
    if (s === 'grass') this.burst(2600 * r, .11, .07 * v, 'bandpass', .6); else if (s === 'dirt') this.burst(1100 * r, .1, .1 * v, 'bandpass', .7); else if (s === 'floor') { this.burst(420 * r, .06, .22 * v, 'lowpass'); this.burst(1700 * r, .03, .06 * v, 'bandpass', 2, this.verb); } else { this.burst(260 * r, .07, .24 * v, 'lowpass'); this.burst(2100 * r, .035, .05 * v); } if (wet) this.burst(3800 * r, .13, .05 * v, 'bandpass', 1.4, undefined, 1500);
  }
  ui(n: string) {
    if (!this.ctx) return; if (this.smp('ui_' + n, 1, this.bus.ui, 1, .01)) return; const t = (f: number, d: number, v = .12, w: OscillatorType = 'sine', a = 0, f2?: number) => this.tone(f, d, v, w, a, this.bus.ui, f2), arp = (fs: number[], d: number, v: number, w: OscillatorType, g: number) => fs.forEach((f, i) => t(f, d, v, w, i * g));
    const M: Record<string, () => void> = { click: () => t(620, .05, .08, 'triangle'), open: () => t(440, .09, .08, 'triangle', 0, 660), close: () => t(560, .09, .07, 'triangle', 0, 380), cash: () => arp([1320, 1760], .18, .09, 'square', .07), spend: () => arp([660, 495], .12, .08, 'triangle', .07), msg: () => arp([880, 1175], .15, .12, 'sine', .1), mission: () => arp([523, 659, 784, 1047], .45, .12, 'triangle', .11), fail: () => arp([392, 330, 262], .3, .1, 'sawtooth', .14), good: () => arp([784, 1047], .16, .12, 'triangle', .09), bad: () => t(220, .22, .1, 'square'), found: () => arp([880, 1109, 1319, 1760], .5, .09, 'sine', .07), shutter: () => { this.burst(3000, .05, .3); this.burst(1800, .06, .22, 'bandpass', 1, undefined, undefined, .07); }, elevator: () => arp([988, 784], .8, .12, 'sine', .35), scooter: () => arp([660, 880, 1320], .1, .08, 'square', .08), bell: () => [523, 415, 466, 311].forEach((f, i) => { this.tone(f, 2.4, .16, 'sine', i * .62, this.verb); this.tone(f * 2.76, 1.1, .05, 'sine', i * .62, this.verb); }), eat: () => { for (let i = 0; i < 3; i++) this.burst(1400, .07, .22, 'bandpass', 1.5, undefined, undefined, i * .17); }, type: () => this.burst(2600 + Math.random() * 900, .025, .12), hoop: () => this.burst(2400, .18, .2, 'bandpass', 1, this.verb), ball: () => this.tone(130, .14, .3, 'sine', 0, this.bus.sfx, 70), splash: () => this.burst(1200, .7, .3, 'lowpass', .7, undefined, 300) }; M[n]?.();
  }
  crash(v: number) { if (this.smp('crash', v)) return; this.burst(700, .5, .7 * v, 'lowpass', .6, undefined, 120); this.burst(3400, .35, .3 * v, 'bandpass', .8, this.verb); for (let i = 0; i < 5; i++) this.tone(700 + Math.random() * 2400, .25, .04 * v, 'square', Math.random() * .12, this.bus.sfx); }
  /** S.S.: falling from the sky, landing, taking off, rushing past, eye beams, a car leaving the ground. */
  hero(n: 'fall' | 'boom' | 'launch' | 'whoosh' | 'laser' | 'creak') {
    const S = this.bus?.sfx; if (n === 'fall') { this.tone(1500, 1.4, .07, 'sine', 0, S, 190, .5); this.burst(600, 1.45, .3, 'bandpass', .7, undefined, 3200); } else if (n === 'boom') { this.burst(190, 1.5, 1, 'lowpass', .7, undefined, 38); this.burst(2400, .4, .4, 'bandpass', .6, this.verb, 300); this.tone(74, 1.1, .5, 'sine', 0, S, 26); this.smp('land', 1.2); for (let i = 0; i < 9; i++) this.burst(1100 + Math.random() * 2600, .05, .09, 'bandpass', 3, undefined, undefined, .25 + Math.random() * .9); }
    else if (n === 'launch') { this.burst(260, .9, .75, 'lowpass', .7, undefined, 70); this.burst(700, 1.6, .35, 'bandpass', .6, undefined, 3600); this.tone(60, .7, .35, 'sine', 0, S, 130); } else if (n === 'whoosh') this.burst(420, .9, .4, 'bandpass', .7, undefined, 2600); else if (n === 'laser') { this.tone(880, 2.35, .045, 'sawtooth', 0, S, 810, .05); this.tone(1327, 2.35, .03, 'square', 0, S, 1290, .05); this.burst(5200, 2.35, .12, 'highpass', 1); } else { this.tone(96, .9, .06, 'sawtooth', 0, S, 150, .2); this.burst(900, .5, .12, 'bandpass', 4, this.verb, 1500); }
  }
  /** Husk. Every sound he makes is a dog sound. */
  dog(n: 'bark' | 'howl' | 'whine' | 'pant' | 'sniff', v = 1) { if (this.smp('dog_' + n, v, undefined, 1, n === 'bark' ? .05 : .02) || n !== 'bark') return; this.tone(420, .11, .16 * v, 'sawtooth', 0, this.bus.sfx, 210); this.burst(900, .09, .2 * v, 'bandpass', 1.2); }
  /** UW Royale: puzzle notes, the goose, fireworks, the glider, the winner's fanfare. All made here. */
  roy(n: 'note' | 'honk' | 'firework' | 'fanfare' | 'chute' | 'wind' | 'buzz' | 'ping' | 'pop', f = 440) {
    if (!this.ctx) return; const S = this.bus.sfx, U = this.bus.ui;
    if (n === 'note') { this.tone(f, .35, .14, 'triangle', 0, U); this.tone(f * 2, .25, .04, 'sine', 0, U); }
    else if (n === 'honk') { this.tone(330, .22, .13, 'sawtooth', 0, S, 250, .01); this.burst(1100, .18, .15, 'bandpass', 4); }
    else if (n === 'firework') { this.burst(2400, .25, .16, 'highpass', .7, S, 600); this.burst(200, 1.1, .3, 'lowpass', .8, S, 60, .05); for (let i = 0; i < 6; i++) this.tone(1800 + Math.random() * 2200, .08, .02, 'square', .1 + Math.random() * .5, S); }
    else if (n === 'fanfare') { const N = [523, 659, 784, 1047, 784, 1047, 1319]; N.forEach((q, i) => { this.tone(q, i === N.length - 1 ? 1.2 : .3, .1, 'square', i * .16, U); this.tone(q / 2, .3, .07, 'triangle', i * .16, U); }); }
    else if (n === 'chute') { this.burst(500, .5, .35, 'lowpass', .8, S, 120); this.tone(90, .3, .2, 'sine', 0, S, 50); }
    else if (n === 'wind') this.burst(500, 1.6, .25, 'bandpass', .5, S, 900);
    else if (n === 'buzz') this.tone(110, .45, .12, 'sawtooth', 0, U, 90);
    else if (n === 'ping') { this.tone(1320, .6, .08, 'sine', 0, U, 990); this.tone(1980, .4, .04, 'sine', .08, U); }
    else this.tone(880, .08, .1, 'triangle', 0, U, 1320);
  }
  horn() { if (this.smp('horn', .8, undefined, 1, .02)) return; for (const f of [392, 494]) this.tone(f, .45, .12, 'sawtooth', 0, this.bus.sfx, undefined, .02); }
  hornAt(x: number, _y: number, z: number) { const d = Math.hypot(x - G.player.p.x, z - G.player.p.z), v = .14 / (1 + d * .12); if (this.smp('horn', v * 7, undefined, 1, .12)) return; for (const f of [349, 440]) this.tone(f, .35, v, 'sawtooth', 0, this.bus.sfx, undefined, .02); }
  bell() { if (this.smp('bikebell', 1, undefined, 1, .02)) return; this.tone(2100, .5, .12, 'sine', 0, this.bus.sfx); this.tone(2100, .5, .12, 'sine', .13, this.bus.sfx); }
  /** Wordless chatter so subtitled lines have a voice. */
  voice(p: number, len: number) { const n = clamp(Math.round(len / 7), 2, 9); for (let i = 0; i < n; i++) { const f = 165 * p * (1 + Math.sin(i * 2.1 + len) * .18); this.tone(f, .085, .05, 'sawtooth', i * .095, this.bus.sfx, f * (.9 + Math.random() * .25), .015); } }
  roll(kind: string, sp: number, ground: boolean) { const c = this.ctx, b = this.beds.roll; if (!c || !b) return; const t = c.currentTime; this.rollT = t; if (this.level('roll_' + kind, ground ? Math.min(1, sp * .14) : 0, .75 + Math.min(.7, sp * .06))) return; b.f.frequency.setTargetAtTime(kind === 'board' ? 420 + sp * 60 : kind === 'scooter' ? 900 + sp * 120 : 1800 + sp * 90, t, .05); b.g.gain.setTargetAtTime(ground ? Math.min(.16, sp * (kind === 'board' ? .022 : .009)) : 0, t, .05); }
  /** Tires sliding, 0 to 1. */
  skid(v: number) { const c = this.ctx, b = this.beds.skid; if (!c || !b) return; b.g.gain.setTargetAtTime(v * .2, c.currentTime, .04); b.f.frequency.setTargetAtTime(1900 + v * 700 + Math.random() * 120, c.currentTime, .06); }
  play(i: number) { this.track = (i + TRACKS.length) % TRACKS.length; this.playing = true; this.beat = 0; if (this.ctx) this.nextT = this.ctx.currentTime + .1; G.s.howl = { track: this.track, on: true }; }
  stop() { this.playing = false; G.s.howl.on = false; }
  /** Plays the theme on the title screen without touching the save. */
  theme() { this.track = 0; this.playing = true; this.beat = 0; }
  private el?: HTMLAudioElement;
  private seq() {
    const c = this.ctx!, T = TRACKS[this.track]; if (!this.playing || !T.f) this.el?.pause(); if (!this.playing) return;
    if (T.f) { if (!this.el) { this.el = new Audio(); this.el.onended = () => { this.track = (this.track + 1) % TRACKS.length; this.beat = 0; }; c.createMediaElementSource(this.el).connect(this.bus.music); } const u = 'assets/snd/' + T.f; if (!this.el.src.endsWith(u)) this.el.src = u; if (this.el.paused) void this.el.play().catch(() => { }); return; }
    const sp = 60 / T.bpm / 4, M = this.bus.music; if (this.nextT < c.currentTime - 1) this.nextT = c.currentTime + .05;
    while (this.nextT < c.currentTime + .35) {
      const b = this.beat, ch = T.prog[(b / 16 | 0) % 4], st = b % 16, at = Math.max(0, this.nextT - c.currentTime), nt = (d: number, o = 0) => 440 * 2 ** ((T.root + T.mode[((d % 7) + 7) % 7] + 12 * (o + Math.floor(d / 7)) - 69) / 12), h = (n: number) => { const q = Math.sin((n + 1) * 127.1 + (this.track + 1) * 311.7) * 43758.5; return q - Math.floor(q); };
      const pad = (v: number, w: OscillatorType) => { if (st === 0) for (const i of [0, 2, 4, 6]) this.tone(nt(ch + i, i === 0 ? -1 : 0), sp * 17, v, w, at, M, undefined, T.style === 'amb' ? .9 : .12); }, kick = () => this.tone(120, .22, .34, 'sine', at, M, 42), hat = (v: number) => this.burst(7500, .05, v, 'highpass', 1, M, undefined, at), sn = () => this.burst(1900, .17, .2, 'bandpass', 1, M, undefined, at);
      if (T.style === 'lofi') { pad(.035, 'triangle'); if (st === 0 || st === 10) kick(); if (st === 4 || st === 12) sn(); if (st % 2 === 0) hat(.035 + (st % 4 ? .02 : 0)); if (h(b % 64) > .66) this.tone(nt(ch + [0, 2, 4, 6, 7][(h(b % 64 + 9) * 5) | 0], 1), .5, .05, 'sine', at, M); if (st % 8 === 0) this.tone(nt(ch, -2), sp * 7, .16, 'sine', at, M); }
      else if (T.style === 'synth') { pad(.022, 'sawtooth'); if (st % 4 === 0) kick(); if (st % 4 === 2) hat(.07); if (st === 4 || st === 12) sn(); if (st % 2 === 0) this.tone(nt(ch, -2), sp * 1.7, .11, 'sawtooth', at, M); this.tone(nt(ch + [0, 2, 4, 7, 4, 2, 7, 9][st % 8], 1), sp * 1.6, .03, 'square', at, M); }
      else if (T.style === 'beat') { pad(.028, 'triangle'); if ([0, 3, 8, 11].includes(st)) kick(); if (st === 4 || st === 12) sn(); hat(st % 4 === 2 ? .06 : .025); if ([0, 3, 6, 8, 11].includes(st)) this.tone(nt(ch, -2), sp * 2.4, .17, 'triangle', at, M); if (h(b % 32) > .72) this.tone(nt(ch + (h(b % 32 + 3) * 7 | 0), 1), .3, .05, 'square', at, M); }
      else { pad(.05, 'sine'); if (h(b % 128) > .8) this.tone(nt(ch + (h(b % 128 + 5) * 9 | 0), 1), 2.4, .05, 'sine', at, M, undefined, .05); }
      this.nextT += sp * (T.style === 'lofi' ? (st % 2 ? .88 : 1.12) : 1); this.beat++;
    }
  }
  /** One sixteenth of Undead's dance track, 120 beats a minute. i counts sixteenths. */
  groove(i: number, v: number) {
    if (!this.ctx || v < .02) return; const M = this.bus.music, s = i % 16, bar = (i >> 4) % 4, R = [45, 45, 41, 43][bar], nt = (n: number) => 440 * 2 ** ((n - 69) / 12);
    if (s % 4 === 0) this.tone(140, .2, .42 * v, 'sine', 0, M, 42, .002); if (s % 8 === 4) { this.burst(1800, .13, .2 * v, 'bandpass', .8, M); this.burst(2900, .09, .1 * v, 'bandpass', 1, M); } this.burst(8600, .035, (s % 4 === 2 ? .08 : .03) * v, 'highpass', 1, M);
    if ([0, 3, 6, 8, 11, 14].includes(s)) this.tone(nt(R - 12 + (s === 14 ? 12 : 0)), .17, .24 * v, 'triangle', 0, M); if ([2, 5, 10, 13].includes(s)) for (const q of [12, 15, 19]) this.tone(nt(R + q), .13, .035 * v, 'square', 0, M);
  }
  private mg = -1; private mb = 0; private mt = 0; private grit?: WaveShaperNode;
  /** Music of a mog battle: -1 off, 0 a low drone with ticks, 1 the beat, 2 everything after the drop. Original, made from oscillators. */
  mog(stage: number) { if (this.mg < 0 && stage >= 0 || stage === 2 && this.mg !== 2) { this.mb = 0; this.mt = (this.ctx?.currentTime ?? 0) + (stage === 2 ? 0 : .08); } this.mg = stage; }
  /** Seconds until the next bar line of the battle music. */
  toBeat() { const c = this.ctx; if (!c || c.state !== 'running' || this.mg < 0) return 0; const bar = 60 / 130 * 4, t = this.mt - c.currentTime + ((16 - this.mb % 16) % 16) * bar / 16; return Math.max(0, t % bar); }
  private mogSeq() {
    const c = this.ctx!, sp = 60 / 130 / 4, M = this.bus.music; if (!this.grit) { const w = this.grit = c.createWaveShaper(), k = new Float32Array(512); for (let i = 0; i < 512; i++) k[i] = Math.tanh((i / 255.5 - 1) * 3.2) * .62; w.curve = k; w.oversample = '2x'; w.connect(M); } if (this.mt < c.currentTime - .5) this.mt = c.currentTime + .03;
    const nt = (n: number) => 440 * 2 ** ((n - 69) / 12), bell = (f: number, v: number, at: number) => { this.tone(f, .2, v, 'square', at, M, undefined, .002); this.tone(f * 1.483, .13, v * .7, 'square', at, M, undefined, .002); }, RF = [0, -1, -1, 3, -1, -1, 2, -1, 0, -1, 7, -1, 5, -1, 3, 2], BS = [0, 0, -4, -2];
    while (this.mt < c.currentTime + .3) {
      const b = this.mb, st = b % 16, bar = (b >> 4) % 4, at = Math.max(0, this.mt - c.currentTime), lo = 32 + BS[bar]; if (st === 0) this.tone(nt(lo + 12), sp * 17, this.mg ? .05 : .13, 'triangle', at, M, undefined, .25);
      if (this.mg === 0) { if (st % 8 === 0) this.tone(52, .32, .3, 'sine', at, M, 38); if (st % 4 === 2) this.burst(6800, .03, .03, 'highpass', 1, M, undefined, at); }
      else {
        if (st % 4 === 0) this.tone(150, .2, .5, 'sine', at, M, 40, .002); if (st === 4 || st === 12) { this.burst(1700, .16, .26, 'bandpass', .8, M, undefined, at); this.burst(2600, .1, .12, 'bandpass', 1, M, undefined, at + .012); } if (st % 2 === 0) this.burst(8200, .04, st % 4 ? .07 : .03, 'highpass', 1, M, undefined, at);
        if ([0, 3, 6, 10, 13].includes(st)) this.tone(nt(lo), sp * 3, .5, 'sine', at, this.grit, nt(lo) * .96, .004); const q = RF[st]; if (q >= 0 && (this.mg === 2 || bar % 2)) bell(nt(lo + 36 + q), this.mg === 2 ? .05 : .026, at); if (this.mg === 2 && st % 4 === 2) bell(nt(lo + 48), .018, at);
      }
      this.mt += sp; this.mb++;
    }
  }
  /** Battle hits and crowd noises. */
  /** Chess: recorded wood on wood, plus a few soft notes. t is the piece: heavier ones sound lower. */
  chess(n: 'place' | 'knock' | 'lift' | 'fall' | 'setup' | 'check' | 'won' | 'lost' | 'drawn', v = 1, at = 0, t = 1) {
    if (!this.ctx) return; const S = this.bus.sfx, notes = (L: number[], gap: number, g: number) => L.forEach((f, i) => { this.tone(f, 1.6, g, 'sine', at + i * gap, this.verb, undefined, .03); this.tone(f, 1.1, g * .7, 'triangle', at + i * gap, S, undefined, .02); });
    if (n === 'place') { if (!this.smp('chess_place', v * (.85 + t * .035), undefined, 1.08 - t * .028, .05, at)) this.burst(950, .06, .25 * v, 'lowpass', 1, undefined, 300, at); } else if (n === 'lift') this.smp('chess_place', .16 * v, undefined, 1.45, .08, at); else if (n === 'knock' || n === 'fall' || n === 'setup') this.smp('chess_' + n, v, undefined, 1, .04, at);
    else if (n === 'check') notes([587, 698], .13, .034); else if (n === 'won') notes([392, 494, 587, 784], .17, .045); else if (n === 'lost') notes([440, 392, 330], .24, .04); else notes([392, 440, 392], .22, .04);
  }
  /** Takes the sounds of the campus away, for space. */
  hush(on: boolean) { const c = this.ctx; if (c) this.bus.amb.gain.setTargetAtTime(on ? 0 : G.set.amb ** 2, c.currentTime, on ? .12 : .5); }
  /** The resignation scene: recorded growl, roar and explosions, with sub bass and noise underneath. */
  rage(n: 'heart' | 'growl' | 'eyes' | 'rattle' | 'rip' | 'burst' | 'roar' | 'swing' | 'smash' | 'hang' | 'catch' | 'throw' | 'climb' | 'space' | 'drift' | 'near' | 'dive' | 'hit' | 'crack' | 'boom' | 'far' | 'gg', v = 1) {
    if (!this.ctx) return; const S = this.bus.sfx, T = (f: number, d: number, g: number, f2?: number, at = 0, a = .006, w: OscillatorType = 'sine', o: N = S) => this.tone(f, d, g * v, w, at, o, f2, a), B = (f: number, d: number, g: number, f2?: number, at = 0, w: BiquadFilterType = 'lowpass', q = .7, o?: N) => this.burst(f, d, g * v, w, q, o, f2, at);
    if (n === 'heart') for (let i = 0; i < 5; i++) this.mogFx('heart', i * .56 - i * i * .012); else if (n === 'growl') { this.smp('rage_growl', .75 * v, undefined, .78, .05); T(46, 2, .2, 60, 0, .5, 'triangle'); } else if (n === 'eyes') { T(220, 1.1, .05, 880, 0, .3, 'sawtooth', this.verb); B(500, 1, .25, 3600, 0, 'bandpass'); }
    else if (n === 'rattle') for (let i = 0; i < 16; i++) this.smp('chess_knock', .25 + i * .03, undefined, 1.05, .2, i * .08); else if (n === 'rip') { for (let i = 0; i < 7; i++) B(2400 + Math.random() * 2200, .035, .3, undefined, i * .021, 'bandpass', 1.4); B(1300, .25, .2, 4200, 0, 'bandpass'); }
    else if (n === 'burst') { this.smp('rage_hit', .9); this.rage('rip', 1.3); T(90, 1.5, .7, 26); B(260, 1.2, .8, 40); } else if (n === 'roar') { this.smp('rage_roar', 1.1, undefined, .72, .03); this.smp('rage_roar', .5, this.verb, .5, .02); T(52, 2.4, .35, 38, 0, .1, 'triangle'); B(700, 2.4, .3, 220, 0, 'bandpass', .5); }
    else if (n === 'swing') B(300, .5, .7, 2400, 0, 'bandpass'); else if (n === 'smash') { this.smp('rage_hit', 1.1, undefined, .85); T(70, 1.2, .8, 24); this.smp('chess_fall', .9); for (let i = 0; i < 8; i++) B(900 + Math.random() * 2000, .06, .12, undefined, .2 + Math.random() * .7, 'bandpass', 3); }
    else if (n === 'hang') { B(240, 1.6, .3, 1300, 0, 'bandpass', 2); T(330, 2, .03, 262, 0, .6, 'sine', this.verb); } else if (n === 'catch') { this.smp('chess_fall', 1); this.smp('chess_setup', .5); T(88, .25, .4, 50); }
    else if (n === 'throw') { this.smp('rage_hit', 1.2, undefined, 1.1); T(60, 1, .8, 150); B(300, 1.8, .9, 4200, 0, 'bandpass', .5); B(160, 1.4, .9, 34); } else if (n === 'climb') { B(500, 2.9, .75, 3000, 0, 'bandpass', .5); B(170, 2.9, .7, 420); T(58, 2.8, .25, 190, 0, .3, 'sawtooth', this.verb); }
    else if (n === 'space') { T(41, 8, .22, undefined, 0, 1.2); T(61.7, 7, .1, undefined, 0, 1.6); B(2200, 1.4, .3, 90); } else if (n === 'drift') { [392, 493.9, 587.3, 740, 587.3].forEach((f, i) => { T(f, 3, .05, undefined, .2 + i * .68, .05, 'sine', this.verb); T(f, 2, .03, undefined, .2 + i * .68, .03, 'triangle'); }); this.smp('chess_knock', .12, this.verb, .8, .1, 1.3); }
    else if (n === 'near') { T(36, 2.8, .55, 74, 0, 1.8, 'triangle'); T(73.4, 2.8, .12, 155, 0, 2, 'sawtooth', this.verb); B(130, 2.8, .5, 900, 0, 'bandpass'); } else if (n === 'dive') B(900, .5, .9, 240, 0, 'bandpass', .6); else if (n === 'hit') { this.smp('rage_hit', 1.2, undefined, .7); T(64, 1.9, .9, 22); for (let i = 0; i < 10; i++) B(160 + Math.random() * 500, .25, .35, 60, .3 + i * .16); }
    else if (n === 'crack') { T(30, .8, .7, 95, 0, .5, 'triangle'); for (let i = 0; i < 9; i++) B(400 + Math.random() * 1600, .09, .3, undefined, i * .08, 'bandpass', 2); } else if (n === 'boom') { this.smp('rage_boom', 1.15, undefined, .82, .01); this.smp('rage_hit', .9, undefined, .6, .02, .05); T(58, 4, 1, 18); B(200, 4.5, .9, 30); } else if (n === 'far') { this.smp('rage_boom', .22, this.verb, .6, .01, .9); T(44, 2.6, .25, 24, .9, .2); }
    else { [0, .34].forEach((a, i) => { T(i ? 58 : 66, .3, .22, 48, a, .03, 'sawtooth'); B(300, .3, .3, 180, a, 'bandpass', 2); }); }
  }
  mogFx(n: 'cut' | 'slam' | 'heart' | 'hit' | 'ok' | 'miss' | 'drop' | 'ooh' | 'roar', at = 0) {
    if (!this.ctx) return; const S = this.bus.sfx;
    if (n === 'cut') this.burst(900, .22, .16, 'bandpass', .7, undefined, 3800, at); else if (n === 'slam') { this.tone(95, .55, .55, 'sine', at, S, 34); this.burst(420, .3, .4, 'lowpass', .8, undefined, 90, at); } else if (n === 'heart') { this.tone(62, .16, .6, 'sine', at, S, 42); this.tone(56, .18, .4, 'sine', at + .2, S, 38); }
    else if (n === 'hit') { this.tone(1760, .16, .07, 'square', at, S); this.tone(90, .16, .35, 'sine', at, S, 45); } else if (n === 'ok') this.tone(1175, .12, .06, 'triangle', at, S); else if (n === 'miss') this.tone(196, .3, .12, 'sawtooth', at, S, 110);
    else if (n === 'drop') { this.tone(82, 1.6, .75, 'sine', at, S, 27); this.burst(240, 1.1, .8, 'lowpass', .7, undefined, 45, at); this.burst(5200, .7, .16, 'highpass', .7, this.verb, undefined, at); }
    else { const big = n === 'roar', k = big ? 1 : .55; for (let i = 0; i < (big ? 14 : 7); i++) { const f = 190 + Math.random() * 260, d = .5 + Math.random() * .8 * k; this.tone(f, d, .022 * k, 'sawtooth', at + Math.random() * .25, this.verb, f * (big ? 1.25 : .78), .12); } this.burst(950, 1.3 * k + .4, .16 * k, 'bandpass', .6, this.verb, big ? 1700 : 600, at); }
  }
  menu() { if (this.ctx?.state === 'running') this.seq(); }
  update(dt: number) {
    const c = this.ctx; if (!c || c.state !== 'running') return; const t = c.currentTime, k = G.world.sky, y = G.player.p, n = G.crowd.list.reduce((a, q) => a + (q.on && q.dist < 22 ? 1 : 0), 0), set = (b: string, v: number, f?: number) => { this.beds[b].g.gain.setTargetAtTime(v, t, .4); if (f) this.beds[b].f.frequency.setTargetAtTime(f, t, .3); };
    set('rain', k.cur.rain * .22, 900); set('wind', .1 + k.cur.cloud * .05, 230 + Math.sin(t * .3) * 80 + G.player.speed * 14); set('crowd', Math.min(.09, n * .006) * 1, 430 + Math.sin(t * 2.3) * 120 + Math.sin(t * 5.1) * 70); set('city', y.x < -380 ? .3 : .17); if (t - this.rollT > .12) { set('roll', 0); for (const q of ['roll_bike', 'roll_scooter', 'roll_board']) this.level(q, 0); }
    if (this.level('rain', k.cur.rain * .8)) set('rain', 0); if (this.level('wind', .25 + k.cur.cloud * .3)) set('wind', 0); if (this.level('crowd', Math.min(.8, n * .05) * 1)) set('crowd', 0);
    const ave = Math.abs(y.x + 572) < 60 || Math.abs(y.x + 430) < 40 || y.z < -330; if (this.level('city', ave ? .75 : .22)) set('city', 0); this.level('birds', k.night > .5 || k.cur.rain > .4 ? 0 : ave ? .12 : .5); this.level('night', k.night > .5 && k.cur.rain < .3 ? .4 : 0); { const d = Math.hypot(y.x + 161, y.z - 464); const v = Math.max(0, 1 - d / 85) ** 1.6; if (!this.level('fountain', v)) set('fountain', v * .16); } this.level('lake', Math.max(0, 1 - Math.max(0, y.y - 5) / 8) * .6);
    this.bird -= dt; if (this.bird < 0) { this.bird = 2 + Math.random() * 7; const day = k.night < .5; if (this.buf.crow) { this.bird = 9 + Math.random() * 22; if (day) this.smp(Math.random() < (y.z > 600 ? .6 : .15) && this.buf.gull ? 'gull' : 'crow', .25 + Math.random() * .4, this.bus.amb, 1, .08); } else if (day && k.cur.rain < .4) { const f = 2600 + Math.random() * 1800; for (let i = 0; i < 2 + Math.random() * 4; i++) this.tone(f * (1 + Math.random() * .2), .07, .014, 'sine', i * .11, this.bus.amb, f * (.8 + Math.random() * .6)); } else if (!day) for (let i = 0; i < 5; i++) this.tone(4300, .03, .006, 'sine', i * .06, this.bus.amb); } if (this.mg >= 0) { this.el?.pause(); this.mogSeq(); } else this.seq();
  }
}
