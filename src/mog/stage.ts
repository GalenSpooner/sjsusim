/** Everything drawn over a mog battle: film bars, titles, the aura bar, the round gauges and the measuring lines on faces. */
import { G, clamp } from '../core/ctx';
import { h } from '../ui/ui';
import type { Face } from './face';
export const YOU = '#ffc94a', THEM = '#ff5d4a';
const F = "'Bricolage Grotesque Variable','Trebuchet MS',sans-serif", B = "'Figtree Variable','Segoe UI',sans-serif";
export class Stage {
  el = h('div', 'mog'); g: CanvasRenderingContext2D; w = 0; h = 0; k = 1; private cv = h('canvas'); private t = h('div', 'mT'); private cap = h('p', 'mC'); private how = h('p', 'mH'); private top = h('div', 'mB t'); private bot = h('div', 'mB b'); private fl = h('div', 'mF'); private pl = h('div', 'mP'); private sc = h('div', 'mS'); private bar = h('i'); private a = h('b'); private b = h('b'); private strip = h('canvas', 'mE'); private tug = h('div', 'mA'); private skip = h('p', 'mK');
  constructor() {
    const track = h('span'); track.append(this.bar); this.tug.append(this.a, track, this.b); this.top.append(this.tug); this.bot.append(this.cap, this.how, this.skip); this.el.append(this.cv, this.strip, this.top, this.bot, this.pl, this.sc, this.t, this.fl); this.g = this.cv.getContext('2d')!; this.el.setAttribute('aria-live', 'polite'); G.ui.root.insertBefore(this.el, G.ui.root.querySelector(':scope>.fade'));
  }
  open(on: boolean) { this.el.classList.toggle('on', on); if (!on) { this.title(''); this.caption(''); this.hint(''); this.plate(''); this.card(null); this.eyes(null); this.aura(null); this.skippable(false); this.begin(); } }
  /** Clears the drawing for a new frame. */
  begin() { const w = innerWidth, q = innerHeight; if (this.cv.width !== w || this.cv.height !== q) { this.cv.width = w; this.cv.height = q; } this.w = w; this.h = q; this.k = Math.min(w / 1600, q / 900); this.g.clearRect(0, 0, w, q); }
  private anim(e: HTMLElement) { e.style.animation = 'none'; void e.offsetWidth; e.style.animation = ''; }
  title(a: string, b = '', cls = '') { this.t.className = 'mT ' + cls + (a ? ' on' : ''); this.t.replaceChildren(h('strong', '', a), h('span', '', b)); if (a) this.anim(this.t); }
  caption(t: string, who = '') { this.cap.replaceChildren(...(who ? [h('b', '', who)] : []), t); }
  hint(t: string) { this.how.textContent = t; } skippable(on: boolean) { this.skip.textContent = on ? `${G.input.label('jump')} to skip` : ''; }
  plate(n: string, tag = '', side = 'l') { this.pl.className = `mP ${side}${n ? ' on' : ''}`; this.pl.replaceChildren(h('strong', '', n), h('span', '', tag)); if (n) this.anim(this.pl); }
  aura(v: number | null, a = '', b = '') { this.tug.classList.toggle('on', v !== null); if (v === null) return; if (a) { this.a.textContent = a; this.b.textContent = b; } this.bar.style.width = clamp(v, 0, 1) * 100 + '%'; }
  flash(c = '#fff', o = .9, ms = 420) { if (!G.set.shake) o *= .35; this.fl.animate([{ background: c, opacity: o }, { background: c, opacity: 0 }], { duration: ms, easing: 'cubic-bezier(.2,.7,.3,1)' }); }
  /** Opponent's eyes, cut from the last frame, held over the top half of the screen. */
  eyes(src: HTMLCanvasElement | null) { this.strip.classList.toggle('on', !!src); if (!src) return; const c = this.strip; c.width = src.width; c.height = src.height >> 1; c.getContext('2d')!.drawImage(src, 0, src.height / 4, src.width, src.height / 2, 0, 0, c.width, c.height); this.anim(c); }
  card(o: { n: string; y: number; t: number; a: string; b: string; say: string; k: number } | null) { this.sc.classList.toggle('on', !!o); if (!o) return; const col = (v: number, n: string, c: string, w: boolean) => { const d = h('div', c + (w ? ' w' : '')); d.append(h('em', '', String(Math.round(v * o.k))), h('span', '', n)); return d; }; this.sc.replaceChildren(h('h3', '', o.n), col(o.y, o.a, 'y', o.y >= o.t && o.k >= 1), col(o.t, o.b, 't', o.t > o.y && o.k >= 1), h('p', '', o.k >= 1 ? o.say : '')); }
  text(s: string, x: number, y: number, px: number, c = '#fff', al: CanvasTextAlign = 'center', body = false, wt = 750) { const g = this.g; g.font = `${wt} ${Math.max(body ? 13 : 12, px * this.k)}px ${body ? B : F}`; g.textAlign = al; g.textBaseline = 'middle'; g.shadowColor = '#000b'; g.shadowBlur = 6; g.fillStyle = c; g.fillText(s, x, y); g.shadowBlur = 0; }
  /** Two live scores at the sides of the bottom bar. */
  scores(y: number, t: number) { const Y = this.h * .845, d = 250 * this.k; for (const [v, c, s] of [[y, YOU, -1], [t, THEM, 1]] as const) this.text(String(Math.round(v)), this.w / 2 + s * d, Y, 54, c); this.text('vs', this.w / 2, Y, 24, '#fff'); }
  timer(k: number) { const g = this.g, w = 300 * this.k, x = this.w / 2 - w / 2, y = this.h * .795; g.fillStyle = '#0007'; g.fillRect(x, y, w, 4 * this.k); g.fillStyle = '#fff'; g.fillRect(x, y, w * clamp(1 - k, 0, 1), 4 * this.k); }
  /** Round 1: upright tongue gauge. */
  gauge(m: number, z: number, hw: number, hot: number, lab: [string, string] = ['roof', 'floor']) {
    const g = this.g, k = this.k, H = 430 * k, W = 46 * k, x = this.w * .735, y = this.h / 2 - H / 2, Y = (v: number) => y + H * (1 - v); g.fillStyle = '#120a26c8'; g.beginPath(); g.roundRect(x - 7 * k, y - 7 * k, W + 14 * k, H + 14 * k, 12 * k); g.fill(); g.fillStyle = YOU; g.globalAlpha = .55 + .45 * hot; g.fillRect(x, Y(z + hw), W, H * hw * 2); g.globalAlpha = 1;
    const my = Y(m), r = 17 * k; g.fillStyle = hot > .5 ? '#fff' : THEM; g.shadowColor = '#000'; g.shadowBlur = 10; g.beginPath(); g.roundRect(x - 16 * k, my - r * .55, W + 32 * k, r * 1.1, r * .5); g.fill(); g.shadowBlur = 0; this.text(lab[0], x + W + 24 * k, y + 8 * k, 19, '#fff', 'left', true, 650); this.text(lab[1], x + W + 24 * k, y + H - 8 * k, 19, '#fff', 'left', true, 650);
  }
  /** Round 2: a ring that closes on the target. */
  ring(k: number, x: number, y: number, ok = 0) { const g = this.g, r = 46 * this.k; g.lineWidth = 7 * this.k; g.strokeStyle = ok > 0 ? YOU : ok < 0 ? THEM : '#fff'; g.globalAlpha = 1; g.beginPath(); g.arc(x, y, r, 0, 7); g.stroke(); if (k > 0) { g.lineWidth = 5 * this.k; g.strokeStyle = YOU; g.globalAlpha = clamp((1 - k) * 2.4, 0, 1); g.beginPath(); g.arc(x, y, r * (1 + k * 3), 0, 7); g.stroke(); g.globalAlpha = 1; } }
  /** Round 3: an arc with the light on it and a needle for the head. */
  arc(a: number, t: number, s: number, hot: number) { const g = this.g, k = this.k, x = this.w / 2, y = this.h * .715 + 330 * k, R = 360 * k, A = (v: number) => -Math.PI / 2 + v * .72; g.lineCap = 'round'; g.lineWidth = 20 * k; g.strokeStyle = '#120a26c8'; g.beginPath(); g.arc(x, y, R, A(-1), A(1)); g.stroke(); g.strokeStyle = YOU; g.globalAlpha = .5 + .5 * hot; g.lineWidth = 14 * k; g.beginPath(); g.arc(x, y, R, A(t - s), A(t + s)); g.stroke(); g.globalAlpha = 1; const q = A(a); g.strokeStyle = '#fff'; g.lineWidth = 7 * k; g.shadowColor = '#000'; g.shadowBlur = 8; g.beginPath(); g.moveTo(x + Math.cos(q) * (R - 24 * k), y + Math.sin(q) * (R - 24 * k)); g.lineTo(x + Math.cos(q) * (R + 26 * k), y + Math.sin(q) * (R + 26 * k)); g.stroke(); g.shadowBlur = 0; g.lineCap = 'butt'; }
  /** Measuring lines over a face. r picks the round, k draws them on from 0 to 1. */
  scan(f: Face, r: number, k: number, c: string, v: number) {
    const g = this.g, P = (n: string) => { const p = f.at(n).project(G.cam); return [(p.x * .5 + .5) * this.w, (.5 - p.y * .5) * this.h] as [number, number]; }, e = clamp(k, 0, 1); if (e <= 0) return; g.strokeStyle = c; g.fillStyle = c; g.lineWidth = 2.4 * this.k; g.shadowColor = '#000a'; g.shadowBlur = 5;
    const path = (L: [number, number][], q = e) => { let T = 0; const D = L.slice(1).map((p, i) => Math.hypot(p[0] - L[i][0], p[1] - L[i][1])); D.forEach(d => T += d); let left = T * q; g.beginPath(); g.moveTo(...L[0]); for (let i = 0; i < D.length && left > 0; i++) { const u = Math.min(1, left / (D[i] || 1)); g.lineTo(L[i][0] + (L[i + 1][0] - L[i][0]) * u, L[i][1] + (L[i + 1][1] - L[i][1]) * u); left -= D[i]; } g.stroke(); }, dot = (n: string) => { const [x, y] = P(n); g.beginPath(); g.arc(x, y, 4.5 * this.k, 0, 7); g.fill(); };
    const ext = (a: [number, number], b: [number, number], m: number): [number, number] => [b[0] + (b[0] - a[0]) * m, b[1] + (b[1] - a[1]) * m], lab = (s: string, p: [number, number], side: number) => { if (e < .8) return; this.text(s, p[0] + side * 14 * this.k, p[1], 25, '#fff', side > 0 ? 'left' : 'right'); };
    if (r === 0) { const far = (n: string) => f.at(n).distanceTo(G.cam.position), n = far('jawL') < far('jawR') ? 'L' : 'R', m = n === 'L' ? 'R' : 'L', L = ['ear' + n, 'jaw' + n, 'chin' + n, 'chin' + m].map(P), s = L[1][0] > L[2][0] ? 1 : -1, q = ext(L[2], L[1], .45); path(L); dot('jaw' + n); dot('chin' + n); path([L[1], q]); lab(`jaw ${Math.round(138 - v * .22)}°`, q, s); }
    else if (r === 1) { for (const s of ['L', 'R']) { const a = P('in' + s), b = P('out' + s), q = ext(a, b, 1.5); path([a, q]); dot('in' + s); dot('out' + s); if (s === 'L') lab(`tilt ${(v * .09 - 1).toFixed(1)}°`, q, q[0] > a[0] ? 1 : -1); } }
    else { const a = P('top'), b = P('chin'), m = P('mid'); path([ext(b, a, .25), ext(a, b, .18)]); const L = P('chkL'), R = P('chkR'); path([ext(L, R, .2), ext(R, L, .35)]); dot('chkL'); dot('chkR'); dot('nose'); void m; lab(`symmetry ${Math.round(60 + v * .4)}%`, ext(R, L, .35), L[0] > R[0] ? 1 : -1); } g.shadowBlur = 0;
  }
}
