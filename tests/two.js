// Helpers for trying multiplayer by hand in two tabs: await import('/tests/two.js') on a ?mute&debug page, then join('Priya').
const wait = ms => new Promise(r => setTimeout(r, ms));
/** A tone instead of a real microphone, so nothing has to be allowed and both ends can measure it. */
export function tone(hz = 330) { navigator.mediaDevices.getUserMedia = async () => { const c = G.snd.ctx, o = c.createOscillator(), d = c.createMediaStreamDestination(), g = c.createGain(); o.frequency.value = hz; g.gain.value = .3; o.connect(g).connect(d); o.start(); return d.stream; }; }
export async function join(name, look) {
  while (!document.querySelector('.title nav button')) await wait(200); if (name) G.s.name = name; if (look) G.s.look = look; G.s.onboard = 1; document.querySelector('.title nav button').click();
  while (!G.playing) await wait(200); await wait(600); G.ui.closeAll(); window.pump = D.pump(1e8); return { code: G.net.code, pid: G.net.pid, who: [...G.net.members.values()].map(m => m.name) };
}
export async function at(x, z, yaw = 0) { if (G.veh.cur) G.veh.leave(true); G.player.teleport(x, G.world.T.at(x, z) + .3, z, yaw); G.player.cy = yaw + Math.PI; await wait(400); }
Object.assign(window, { tone, join, at, wait });
/** Contact sheet: each entry is [camera x,y,z, look x,y,z, label]. Waits for the ground there to load, then draws one frame per cell. */
export async function sheet(list, cols = 4, w = 480, h = 360) {
  document.querySelector('#sheet')?.remove(); const c = document.createElement('canvas'); c.id = 'sheet'; c.width = cols * w; c.height = Math.ceil(list.length / cols) * h; c.style.cssText = 'position:fixed;left:0;top:0;z-index:99;width:100%;background:#000'; const g = c.getContext('2d'), old = G.ui.afterRender.bind(G.ui); let grab = null, cam = null; G.ss.camera = () => { if (!cam) return; G.cam.position.set(cam[0], cam[1], cam[2]); G.cam.lookAt(cam[3], cam[4], cam[5]); G.cam.updateMatrixWorld(); };
  G.ui.afterRender = () => { old(); if (grab) { grab(); grab = null; } };
  for (let i = 0; i < list.length; i++) { const q = cam = list[i]; if (G.veh.cur) G.veh.leave(true); G.player.teleport(q[3], G.world.T.at(q[3], q[5]) + 40, q[5], 0); const t = performance.now(); while (!G.world.ready(q[3], q[5]) && performance.now() - t < 6000) await wait(80); await wait(350); await new Promise(r => grab = () => { const s = G.r.domElement, H = s.height, W = Math.min(s.width, H * w / h); g.drawImage(s, (s.width - W) / 2, 0, W, H, i % cols * w, Math.floor(i / cols) * h, w, h); g.fillStyle = '#000a'; g.fillRect(i % cols * w, Math.floor(i / cols) * h, 190, 26); g.fillStyle = '#fff'; g.font = '18px sans-serif'; g.fillText(q[6] ?? i, i % cols * w + 6, Math.floor(i / cols) * h + 19); r(); }); }
  G.ui.afterRender = old; delete G.ss.camera; document.body.append(c); return list.length;
}
window.sheet = sheet;
