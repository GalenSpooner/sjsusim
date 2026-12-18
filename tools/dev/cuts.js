// Portraits of haircuts in a row, front and back. cutShow([[shape, hair, orderId], ...]) needs look.js, gear.js, bg.js.
window.cutShow = async (list, cols = 6, back = true) => {
  const [{ Person }, C, K] = await Promise.all([import('/src/npc/chars.ts'), import('/src/npc/cut.ts'), import('/src/game/cuts.ts')]); const T = window.D.THREE, o = new T.Vector3(G.player.p.x, G.player.p.y + 300, G.player.p.z), out = [], pl = new T.Mesh(new T.PlaneGeometry(30, 10), new T.MeshBasicMaterial({ color: '#9fb0c4' })); void pl;
  for (const [shape, hair, id, tint] of list) { const p = await Person.make({ shape, outfit: 1, hair, skin: 2, hairTint: tint ?? '#74502f', tint: '#4b2e83' }); p.root.position.copy(o); G.scene.add(p.root); p.play('Idle_Loop', 0); p.update(.01); const c = C.uncut(), ord = K.ORDERS.find(q => q.id === id); if (ord) p.cut(K.plan(ord.f, c)); else if (id) { const u = K.understand(id); if (u) p.cut(K.plan(u.f, c)); } p.root.updateMatrixWorld(true); await new Promise(r => setTimeout(r, 120));
    for (const y of back ? [.6, Math.PI - .5] : [.6]) { shots(o.clone(), y + Math.PI, [[[-1.15, 1.72, 0], 0, 1.62, 30]], 1); keep(); } const N = p.cutter?.natural; out.push([id, N ? [...N].filter(v => v > 0).length : 0, N ? Math.max(...N).toFixed(2) : 0]); p.root.visible = false; p.dispose(); }
  sheet2(cols); return out;
};
