// Lifts and throws things over and over, and reports the first physics call that fails. Needs look.js, gear.js and bg.js. Run: bg(() => carryTest())
window.physTrap = () => { // remembers the first exception out of any physics world call
  if (window.trap) return; window.trap = { first: null }; const Q = Object.getPrototypeOf(G.phys);
  for (const k of Object.getOwnPropertyNames(Q)) { const f = Object.getOwnPropertyDescriptor(Q, k).value; if (typeof f !== 'function' || k === 'constructor') continue; G.phys[k] = function (...a) { try { return f.apply(G.phys, a); } catch (e) { trap.first ??= k + ' ' + String(e.stack).slice(0, 900); throw e; } }; }
  for (const [n, P] of [['rb', G.R.RigidBody], ['col', G.R.Collider], ['kcc', G.R.KinematicCharacterController]]) for (const k of Object.getOwnPropertyNames(P.prototype)) { const f = Object.getOwnPropertyDescriptor(P.prototype, k).value; if (typeof f !== 'function' || k === 'constructor') continue; P.prototype[k] = function (...a) { try { return f.apply(this, a); } catch (e) { trap.first ??= n + '.' + k + ' ' + JSON.stringify(a.filter(x => typeof x !== 'object' || 'x' in (x ?? {}))).slice(0, 150) + String(e.stack).slice(0, 1400); throw e; } }; }
};
window.carryTest = async (rounds = 5) => {
  await start(); physTrap(); const o = [], C = G.carry, P = G.player; P.teleport(-320, G.world.T.at(-320, 236) + .2, 236, 0);
  for (let i = 0; i < 80 && !G.crowd.list.some(n => n.on && !n.actor); i++) await new Promise(r => setTimeout(r, 250));
  for (let i = 0; i < rounds; i++) {
    const n = G.crowd.list.find(n => n.on && !n.actor && n.act !== 'sit' && !G.rag.has(n)); if (!n) { o.push('nobody'); st(60, 30); continue; }
    try { P.teleport(n.x + .8, n.y + .1, n.z, 0); C.lift(n, false); st(10, 30); C.charge = 1; C.drop(true); st(200, 30); o.push('ok ' + Math.round(Math.hypot(n.x - P.p.x, n.z - P.p.z))); } catch (e) { o.push(String(e.stack).slice(0, 300)); break; }
  }
  return [o, trap.first];
};
// The same with officers, benches, trash cans and scooters in turn.
window.carryMix = async (rounds = 8) => {
  await start(); physTrap(); const o = [], C = G.carry, P = G.player; P.teleport(-320, G.world.T.at(-320, 236) + .2, 236, 0); await new Promise(r => setTimeout(r, 2000)); st(60, 30);
  for (let i = 0; i < rounds; i++) {
    let x, z; if (i % 2) { const c = G.sec.cops.find(c => c.p.root.visible && !c.away); if (!c) { o.push('no cop'); st(60, 30); continue; } x = c.x + .8; z = c.z; }
    else { let b = null, bd = 1e9; for (const k of ['bench', 'bin', 'recycle']) for (const a of G.world.pools[k].items.values()) for (let j = 0; j < a.length; j += 8) { const d = Math.hypot(a[j] + 320, a[j + 2] - 236); if (d < bd && a[j + 4] > 0) { bd = d; b = [a[j], a[j + 2]]; } } x = b[0] + .9; z = b[1] + .9; }
    try { P.teleport(x, G.world.T.at(x, z) + .1, z, i); st(3, 30); const t = C.target(); if (!t) { o.push('nothing'); continue; } t.go(); st(8, 30); C.charge = 1; C.drop(true); st(220, 30); o.push(t.label); G.sec.stars = 0; } catch (e) { o.push(String(e.stack).slice(0, 300)); break; }
  }
  return [o, trap.first];
};
