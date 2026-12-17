// Contact sheet of riding poses, for the dev server: await import('/tests/ride.js') on a ?mute&debug page while playing alone, then rideSheet().
const S = Math.PI / 2;
const BOARD = [[{}, S, 'cruise L'], [{}, -S, 'cruise R'], [{}, 0, 'cruise front'], [{}, S + 2.3, 'cruise back'], [{ pushing: .12 }, -S, 'push .12'], [{ pushing: .3 }, -S, 'push .3'], [{ pushing: .58 }, -S, 'push .58'], [{ pushing: .8 }, -S, 'push .8'], [{ lean: .35 }, 0, 'lean +'], [{ lean: -.35 }, 0, 'lean -'], [{ air: .12, vy: 4, pop: .5 }, S, 'ollie pop', .3], [{ air: .35, vy: 0 }, S, 'ollie top', .7]];
export async function rideSheet(rows = BOARD, kind = 'board') {
  const R = await import('/src/vehicles/ride.ts'); document.getElementById('sheet')?.remove(); G.input.enabled = true; if (G.veh.cur?.kind !== kind) { G.veh.enter(kind, '#7a3b2e', G.player.p.x, G.player.p.z, 0); await D.step(.5); }
  const src = document.querySelector('canvas'), c = document.createElement('canvas'), W = 400; c.id = 'sheet'; c.width = W * 4; c.height = W * Math.ceil(rows.length / 4); c.style.cssText = 'position:fixed;left:0;top:0;z-index:99999;width:100%;max-width:none'; const x = c.getContext('2d'), g = G.veh.cur.group, P = G.player.person, cam = G.cam, keep = cam.fov, b = g.children[0], d = .09;
  P.root.visible = true; rows.forEach(([st, ang, label, up = 0], i) => {
    const y0 = g.position.y, q = st.trick || 0; g.rotation.set(0, 0, -(st.lean || 0), 'YXZ'); b.rotation.set(-(st.pop || 0), 0, q); b.position.set(Math.sin(q) * d, d - Math.cos(q) * d, 0); g.position.y = y0 + up;
    P.play('Idle_Loop', 0); P.update(1 / 30); R.ridePose(P, kind, G.veh.RB[kind], g, { roll: 0, lean: 0, speed: 5, pushing: 0, air: 0, trick: 0, t: 1, ...st }); P.root.updateMatrixWorld(true);
    const p = g.position; cam.fov = 30; cam.position.set(p.x + Math.sin(ang) * 4, p.y + 1.1, p.z + Math.cos(ang) * 4); cam.lookAt(p.x, p.y + .85, p.z); cam.updateProjectionMatrix(); cam.updateMatrixWorld(true); D.post.render(G.r, G.scene, cam, G.t, G.world.far);
    const s = Math.min(src.width, src.height), X = (i % 4) * W, Y = Math.floor(i / 4) * W; x.drawImage(src, (src.width - s) / 2, (src.height - s) / 2, s, s, X, Y, W, W); x.fillStyle = '#fff'; x.font = '22px sans-serif'; x.fillText(label, X + 8, Y + 26); g.position.y = y0;
  });
  cam.fov = keep; document.body.append(c); return rows.length;
}
window.rideSheet = rideSheet;
