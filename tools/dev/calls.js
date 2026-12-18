// Draw calls by owner, averaged over frames. Load in the page opened with ?mute&debug: const C = await import('/tools/dev/calls.js'); await C.calls(20)
const root = o => { let q = o; while (q.parent && q.parent.type !== 'Scene') q = q.parent; return q; };
/** Which system holds this object: looked up once in every system of G, three levels deep. */
function owners() {
  const m = new Map(), put = (o, n) => { if (o?.isObject3D && !m.has(o)) m.set(o, n); };
  const dig = (v, n, d) => { if (!v || typeof v !== 'object' || d > 3) return; if (v.isObject3D) { put(v, n); return; } if (ArrayBuffer.isView(v) || v.isTexture || v.isMaterial || v.isBufferGeometry) return; const L = v instanceof Map || v instanceof Set ? [...v.values()] : Object.values(v); if (L.length > 4000) return; for (const e of L) dig(e, n, d + 1); };
  for (const k of Object.keys(G)) { const s = G[k]; if (!s || typeof s !== 'object' || ['scene', 'r', 'cam', 'phys', 'input', 's', 'set'].includes(k)) continue; for (const f of Object.keys(s)) if (!s[f]?.phys) dig(s[f], k + '.' + f, 1); }
  return m;
}
export async function calls(n = 20) {
  const own = owners(), r = G.r, f0 = r.renderBufferDirect, c = {}, env = [];
  r.renderBufferDirect = function (cam, sc, g, mat, ob) { const q = root(ob), other = q.parent !== G.scene; if (other) env[env.length - 1]++; const k = (mat.isMeshDepthMaterial ? 'shadow ' : '') + (other ? 'other scene' : own.get(q) ?? own.get(ob) ?? ('? ' + (q.name || q.type) + ' ' + q.id)); c[k] = (c[k] ?? 0) + 1; return f0.apply(this, arguments); };
  for (let i = 0; i < n; i++) { env.push(0); D.frame(performance.now()); await new Promise(q => setTimeout(q, 20)); }
  r.renderBufferDirect = f0; const o = {}; let un = 0, uk = 0; for (const [k, v] of Object.entries(c).sort((a, b) => b[1] - a[1])) if (/\? /.test(k)) { un += v; uk++; if (v / n >= 6) o[k] = +(v / n).toFixed(1); } else if (v / n >= 1) o[k] = +(v / n).toFixed(1);
  return { total: Object.values(c).reduce((a, b) => a + b, 0) / n, otherScenePerFrame: env, 'without owner': [un / n, uk + ' objects'], ...o };
}
