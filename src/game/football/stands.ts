/** A full Husky Stadium. Every seat holds a fan: pictures of real campus characters in a few poses, turned to the camera on the graphics card, so twenty thousand people are one draw call.
 * Also the live scoreboard, the inflatable tunnel, and paper in the air. */
import * as THREE from 'three';
import { G } from '../../core/ctx';
import { Person, HAIR_TINTS, type Look } from '../../npc/chars';
import { DISP, mt } from '../shift/stage';
import { suitUp, UW, awayKit, faceFor } from './kit';

const V = THREE.Vector3;
/** Eye-level heights in scenes are counted from here: the crown of the field. */
export const TOP = 9.88;
/** The field: centre, long axis (towards the lake), cross axis, ground height. Yards are the game's, metres the world's. */
export const C = [307.75, 848.78], AX = [.95442, .29848], AY = [-.29848, .95442], YD = .9144, F = 9.5;
export const toWorld = (x: number, y: number, o = new V()) => { const a = x * YD, b = y * YD, X = C[0] + AX[0] * a + AY[0] * b, Z = C[1] + AX[1] * a + AY[1] * b; return o.set(X, G.world.T.at(X, Z) + .05, Z); };
export const yawOf = (t: number) => Math.atan2(Math.cos(t) * AX[0] + Math.sin(t) * AY[0], Math.cos(t) * AX[1] + Math.sin(t) * AY[1]);

const CW = 96, CH = 192, COLS = 8, LOOKS = 16, POSES = 4, WM = 1.25, HM = 2.5;
/** The glare on the four light towers (landmarks.ts puts them there). */
function lamps() {
  const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d')!, q = x.createRadialGradient(64, 64, 0, 64, 64, 64); q.addColorStop(0, 'rgba(255,252,240,1)'); q.addColorStop(.18, 'rgba(255,248,226,.75)'); q.addColorStop(.45, 'rgba(214,224,255,.16)'); q.addColorStop(1, 'rgba(200,214,255,0)'); x.fillStyle = q; x.fillRect(0, 0, 128, 128);
  const g = new THREE.Group(), m = new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, fog: false }); for (const [a, b] of [[80, -48], [80, 44], [100, -40], [100, 36]]) for (let r = 0; r < 4; r++) { const s = new THREE.Sprite(m), X = C[0] + AX[0] * a + AY[0] * b, Z = C[1] + AX[1] * a + AY[1] * b; s.position.set(X - AX[0] * .5, G.world.T.at(X, Z) + 31.8 + r * 1.1, Z - AX[1] * .5); s.scale.set(15, 7, 1); g.add(s); } G.scene.add(g); return g;
}
export class Stands {
  m: THREE.Mesh; private u = { uT: { value: 0 }, uFill: { value: 0 }, uA: { value: .2 }, uB: { value: .2 }, uL: { value: 1 }, uTex: { value: null as THREE.Texture | null }, uWave: { value: -9 }, uSub: { value: 1 } }; private rt?: THREE.WebGLRenderTarget; n = 0;
  constructor() {
    const g = new THREE.InstancedBufferGeometry(), P: number[] = [], R: number[] = []; g.setAttribute('position', new THREE.Float32BufferAttribute([-.5, 0, 0, .5, 0, 0, .5, 1, 0, -.5, 1, 0], 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 1], 2)); g.setIndex([0, 1, 2, 0, 2, 3]);
    // the same path the stands are built along, see stadium() in world/landmarks.ts
    const path: number[][] = [], ha = 70, hb = 33, r0 = 20; for (let i = 0; i <= 14; i++) path.push([ha - i * (ha + 50) / 14, hb, 0, 1]); for (let i = 1; i < 8; i++) { const t = i / 8 * Math.PI / 2; path.push([-50 - Math.sin(t) * r0, hb - r0 + Math.cos(t) * r0, -Math.sin(t), Math.cos(t)]); } for (let i = 0; i <= 3; i++) path.push([-50 - r0, (hb - r0) * (1 - i / 1.5), -1, 0]); for (let i = 1; i < 8; i++) { const t = i / 8 * Math.PI / 2; path.push([-50 - Math.cos(t) * r0, -(hb - r0) - Math.sin(t) * r0, -Math.cos(t), -Math.sin(t)]); } for (let i = 0; i <= 14; i++) path.push([-50 + i * (ha + 50) / 14, -hb, 0, -1]);
    const side = (i: number) => i < 15 || i > path.length - 16, keep = G.set.quality === 'low' ? .5 : 1; let s = 7; const rnd = () => (s = Math.imul(s, 1664525) + 1013904223 >>> 0) / 4294967296;
    const tier = (o0: number, y0: number, rows: number, run: number, rise: number, only: boolean) => { for (let i = 0; i + 1 < path.length; i++) { if (only && !(side(i) && side(i + 1))) continue; const p = path[i], q = path[i + 1]; for (let r = 0; r < rows; r++) { const o = o0 + r * run + run * .6, ax = p[0] + p[2] * o, ay = p[1] + p[3] * o, bx = q[0] + q[2] * o, by = q[1] + q[3] * o, L = Math.hypot(bx - ax, by - ay), n = Math.floor(L * .91 / .62), e0 = i % 2 ? 0 : .09; for (let k = 0; k < n; k++) { if (rnd() > .97 * keep) continue; const e = e0 + (k + .5 + (rnd() - .5) * .25) / n * .91, a = ax + (bx - ax) * e, b = ay + (by - ay) * e, away = a > 34 && b < 0, home = rnd(); P.push(C[0] + AX[0] * a + AY[0] * b, F + y0 + r * rise, C[1] + AX[1] * a + AY[1] * b); R.push(away && home < .93 ? 11 + Math.floor(rnd() * 3) : Math.floor(rnd() * 11), rnd(), (only ? .8 - r * .011 : 1 - Math.max(0, r - 14) * .02), Math.atan2(b, a)); } } } };
    tier(0, 1.6, 26, .92, .46, false); tier(27, 18, 30, .88, .72, true);
    for (const t of [0, 1]) for (let i = 0; i < 26; i++) { const a = (i % 13 - 6) * 1.5 + (rnd() - .5), b = (t ? -1 : 1) * (27.6 + Math.floor(i / 13) * 1.2 + rnd() * .5); P.push(C[0] + AX[0] * a + AY[0] * b, G.world.T.at(C[0] + AX[0] * a + AY[0] * b, C[1] + AX[1] * a + AY[1] * b) + .05, C[1] + AX[1] * a + AY[1] * b); R.push(14 + t, rnd(), 1, 9); } // substitutes along both sidelines
    this.n = P.length / 3; g.setAttribute('iP', new THREE.InstancedBufferAttribute(new Float32Array(P), 3)); g.setAttribute('iR', new THREE.InstancedBufferAttribute(new Float32Array(R), 4)); g.instanceCount = this.n;
    const m = new THREE.MeshBasicMaterial({ fog: true, side: THREE.DoubleSide }); m.onBeforeCompile = q => {
      Object.assign(q.uniforms, this.u); q.vertexShader = q.vertexShader.replace('#include <common>', `#include <common>
attribute vec3 iP;attribute vec4 iR;uniform float uT,uFill,uA,uB,uWave,uSub;varying vec2 vC;varying float vK;`).replace('#include <begin_vertex>', `float away=step(10.5,iR.x)*step(iR.x,13.5),sub=step(13.5,iR.x),h=mix(uA,uB,max(away,step(14.5,iR.x))),s=iR.y;
float ad=abs(iR.w-uWave),wv=(1.-sub)*(1.-smoothstep(.12,.3,ad));float up=step(fract(s*7.13),h*1.15+wv),jump=step(fract(s*13.7),h-.25+wv);
float ph=fract(uT*(1.5+s*.7)+s*9.);float fr=up<.5?(sub>.5?2.:0.):(jump<.5?(fract(s*31.)<.4?2.:1.):(ph<.5?3.:1.));
if(fr==0.&&sub<.5&&fract(s*31.)>.82)fr=1.;
float cell=iR.x*4.+fr;vC=(vec2(mod(cell,${COLS}.),floor(cell/${COLS}.))+vec2(uv.x*.98+.01,uv.y*.99+.005))/vec2(${COLS}.,${LOOKS * POSES / COLS}.);
vec3 w=iP;w.y+=jump*abs(sin((uT*(1.5+s*.7)+s*9.)*3.14159))*.22*(1.-sub*.5);vec2 d=cameraPosition.xz-w.xz;d/=max(.01,length(d));vec2 rt=vec2(d.y,-d.x);float sz=.94+fract(s*57.)*.12;if(fract(s*91.)>.5)rt=-rt;
vec3 transformed=w+vec3(rt.x,0.,rt.y)*position.x*${WM}*sz+vec3(0.,position.y*${HM}*sz,0.);if(sub<.5&&fract(s*3.77)>uFill||sub>.5&&uSub<.5)transformed=vec3(0.,-900.,0.);vK=iR.z*(.86+.28*fract(s*23.));`);
      q.fragmentShader = q.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D uTex;uniform float uL;varying vec2 vC;varying float vK;').replace('#include <map_fragment>', 'vec4 t=texture2D(uTex,vC);if(t.a<.45)discard;diffuseColor=vec4(t.rgb/t.a*vK*uL,1.);');
    }; m.customProgramCacheKey = () => 'stands';
    this.m = new THREE.Mesh(g, m); this.m.frustumCulled = false; this.m.visible = false; this.m.name = 'stands'; G.scene.add(this.m);
  }
  /** Photographs the fans, in this week's colours. One character at a time, so the game keeps running. */
  async shoot(opp: { a: string; b: string }) {
    const rt = this.rt ??= new THREE.WebGLRenderTarget(CW * COLS, CH * LOOKS * POSES / COLS, { type: THREE.HalfFloatType, samples: 4, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter }), sc = new THREE.Scene(), cam = new THREE.OrthographicCamera(-WM / 2, WM / 2, HM - .06, -.06, .1, 20), key = new THREE.DirectionalLight('#fff3e0', 2.6); cam.position.set(0, 0, 6); key.position.set(2, 5, 4); sc.add(new THREE.HemisphereLight('#dfe6ff', '#8a7f78', 1.9), key);
    const TOP = ['#0055a2', '#5b3a9c', '#e3b93a', '#0055a2', '#f3f1ea', '#3c2470', '#6a49ad', '#0055a2', '#d8ad35', '#0055a2', '#efe9dc'], gl = G.r;
    for (let i = 0; i < LOOKS; i++) {
      const f = i % 3 === 1, sub = i >= 14, away = i >= 11 && !sub, look: Look = sub ? faceFor(i) : { shape: (f ? 'f' : 'm') + i % 2, outfit: f ? [1, 5, 2][i % 3] : [5, 1, 4, 5][i % 4], hair: f ? 2 + i % 3 : [0, 1, 3, 4][i % 4], skin: i * 5 % 6, hairTint: HAIR_TINTS[i * 3 % 6], tint: away ? (i === 12 ? opp.b : opp.a) : TOP[i % 11], pant: ['#37496a', '#2b2d33', '#b09a74', '#46628c'][i % 4], h: 1, wear: i === 3 || i === 8 ? 4 : i === 6 ? 2 : i === 2 ? 8 : 0 };
      const p = await Person.make(look); if (sub) { const k = suitUp(p, i === 14 ? UW : awayKit(opp.a, opp.b), 40 + i, ''); p.setLod(0); k.tidy(); } p.stands(false); sc.add(p.root); p.root.rotation.y = (i % 5 - 2) * .12; const was = gl.getRenderTarget(), vp = new THREE.Vector4(), cc = new THREE.Color(), ca = gl.getClearAlpha(), tm = gl.toneMapping, sh = gl.shadowMap.enabled; gl.getClearColor(cc); gl.getViewport(vp);
      for (let k = 0; k < POSES; k++) {
        p.cur = ''; p.play(k === 0 ? (sub ? 'Idle_FoldArms_Loop' : 'Sitting_Idle_Loop') : k === 1 ? 'Fb_Arms' : k === 2 ? 'Idle_FoldArms_Loop' : 'Dance_Loop', 0); p.mixer.setTime(k === 1 ? .2 : k === 3 ? .7 : .1); p.root.updateMatrixWorld(true); const c = i * POSES + k, X = c % COLS * CW, Y = Math.floor(c / COLS) * CH;
        gl.toneMapping = THREE.NoToneMapping; gl.shadowMap.enabled = false; gl.setRenderTarget(rt); rt.viewport.set(X, Y, CW, CH); rt.scissor.set(X, Y, CW, CH); rt.scissorTest = true; gl.setRenderTarget(rt); gl.setClearColor('#000000', 0); gl.clear(); gl.render(sc, cam); gl.setRenderTarget(was); gl.toneMapping = tm; gl.shadowMap.enabled = sh; gl.setClearColor(cc, ca); gl.setViewport(vp);
      }
      p.dispose(); await new Promise(ok => setTimeout(ok, 0));
    }
    rt.scissorTest = false; this.u.uTex.value = rt.texture;
  }
  private lamps?: THREE.Group;
  /** fill: how many seats are taken. home, away: how loud each side is, 0 to 1. wave: angle of a wave going round, or -9. */
  update(fill: number, home: number, away: number, wave: number) { const u = this.u, n = G.world.sky.night; u.uT.value = G.t % 1000; u.uFill.value = fill; u.uA.value += (home - u.uA.value) * .05; u.uB.value += (away - u.uB.value) * .05; u.uWave.value = wave; u.uL.value = .92 - n * .12; this.lamps ??= lamps(); this.lamps.visible = fill > 0 && n > .05; for (const l of this.lamps.children) (l as THREE.Sprite).material.opacity = n; this.m.visible = fill > 0 && !!u.uTex.value; }
  hide() { this.m.visible = false; if (this.lamps) this.lamps.visible = false; }
}

/** The big screen at the lake end, in front of its usual picture. */
export class Board {
  m: THREE.Mesh; private c = document.createElement('canvas'); private t: THREE.CanvasTexture; private was = '';
  constructor() { this.c.width = 1024; this.c.height = 400; this.t = new THREE.CanvasTexture(this.c); this.t.colorSpace = THREE.SRGBColorSpace; const a = 84 - 1.05, b = -3; this.m = new THREE.Mesh(new THREE.PlaneGeometry(29.6, 11.2), new THREE.MeshBasicMaterial({ map: this.t })); this.m.position.set(C[0] + AX[0] * a + AY[0] * b, F + 18.2, C[1] + AX[1] * a + AY[1] * b); this.m.rotation.y = Math.atan2(-AX[0], -AX[1]); this.m.visible = false; G.scene.add(this.m); }
  show(s: { a: number; b: number; opp: string; col: string; clock: string; half: string; down: string; big: string }) {
    const k = JSON.stringify(s); if (k === this.was) return; this.was = k; const x = this.c.getContext('2d')!, f = (n: number) => `800 ${n}px ${DISP}`; x.fillStyle = '#150c2b'; x.fillRect(0, 0, 1024, 400); x.textAlign = 'center'; x.textBaseline = 'middle';
    if (s.big) { x.fillStyle = '#e5a823'; x.fillRect(0, 0, 1024, 400); x.fillStyle = '#3a2269'; x.font = f(170); x.fillText(s.big, 512, 205, 960); } else { x.fillStyle = '#0055a2'; x.fillRect(24, 24, 330, 250); x.fillStyle = s.col; x.fillRect(670, 24, 330, 250); x.fillStyle = '#fff'; x.font = f(58); x.fillText('HUSKIES', 189, 66, 300); x.fillText(s.opp, 835, 66, 300); x.font = f(170); x.fillText(String(s.a), 189, 188); x.fillText(String(s.b), 835, 188); x.fillStyle = '#ffd95a'; x.font = f(104); x.fillText(s.clock, 512, 120, 290); x.font = f(46); x.fillStyle = '#d9cff5'; x.fillText(s.half, 512, 216, 290); x.fillStyle = '#fff'; x.font = f(72); x.fillText(s.down, 512, 336, 960); } this.t.needsUpdate = true;
  }
}

/** Paper in the air after a score or a win. */
export class Confetti {
  m: THREE.InstancedMesh; private L: { p: THREE.Vector3; v: THREE.Vector3; r: number; s: number; t: number }[] = []; private N = 700; private i = 0; private o = new THREE.Object3D();
  constructor() { this.m = new THREE.InstancedMesh(new THREE.PlaneGeometry(.11, .07), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }), this.N); const c = new THREE.Color(); for (let i = 0; i < this.N; i++) { this.m.setColorAt(i, c.set(['#0055a2', '#e5a823', '#ffffff', '#7d5cc0'][i % 4])); this.L.push({ p: new V(), v: new V(), r: 0, s: 0, t: 0 }); } this.m.frustumCulled = false; this.m.visible = false; G.scene.add(this.m); }
  pop(at: THREE.Vector3, n: number, up = 11, wide = 5) { for (let k = 0; k < n; k++) { const q = this.L[this.i++ % this.N], a = Math.random() * 6.283, r = Math.random() * wide; q.p.copy(at); q.v.set(Math.cos(a) * r, up * (.5 + Math.random() * .6), Math.sin(a) * r); q.r = Math.random() * 9; q.s = 1; q.t = 5 + Math.random() * 3; } }
  update(dt: number) { let on = false; const o = this.o; for (let i = 0; i < this.N; i++) { const q = this.L[i]; if (q.t <= 0) { if (q.s) { q.s = 0; o.position.set(0, -900, 0); o.updateMatrix(); this.m.setMatrixAt(i, o.matrix); on = true; } continue; } on = true; q.t -= dt; const d = Math.exp(-1.7 * dt); q.v.x *= d; q.v.z *= d; q.v.y = Math.max(-1.5, q.v.y * d - 5 * dt); if (q.p.y > TOP + .04) { q.p.addScaledVector(q.v, dt); q.p.x += Math.sin(G.t * 3 + q.r) * dt * .7; q.r += dt * 5; } o.position.copy(q.p); o.rotation.set(q.r, q.r * 1.3, q.r * .7); o.updateMatrix(); this.m.setMatrixAt(i, o.matrix); } this.m.visible = on; if (on) this.m.instanceMatrix.needsUpdate = true; }
}

/** The inflatable arch the team runs out of. */
export function arch() {
  const g = new THREE.Group(), pu = mt('#0055a2', .55, 0, { side: THREE.DoubleSide }, 'arch'), go = mt('#e5a823', .5); for (let i = 0; i < 7; i++) { const r = new THREE.Mesh(new THREE.TorusGeometry(3.1 + (i === 6 ? .25 : 0), i === 6 ? .5 : .42, 10, 30, Math.PI), i % 2 && i < 6 ? go : pu); r.position.z = i * .78; r.castShadow = true; g.add(r); }
  const c = document.createElement('canvas'); c.width = 512; c.height = 128; const x = c.getContext('2d')!; x.fillStyle = '#0055a2'; x.fillRect(0, 0, 512, 128); x.fillStyle = '#e5a823'; x.font = `800 108px ${DISP}`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('HUSKIES', 256, 70, 480); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const b = new THREE.Mesh(new THREE.BoxGeometry(5.2, 1.3, .16), [pu, pu, pu, pu, new THREE.MeshStandardMaterial({ map: t, roughness: .6 }), pu]); b.position.set(0, 4.35, 5.1); b.castShadow = true; g.add(b); return g;
}
