/** The driver of the secret car: a white full-face helmet with a dark visor, worn by whoever sits in it, and the mystery driver who has it first. */
import * as THREE from 'three';
import { Person } from '../npc/chars';

const V2 = THREE.Vector2;
let made: THREE.Group | undefined;
/** The helmet, centred on the skull and looking along +z. One set of shapes is shared by every head. */
function helmet() {
  if (made) return made.clone(); const g = made = new THREE.Group(), shell = new THREE.MeshPhysicalMaterial({ color: '#f3f3f0', roughness: .28, clearcoat: 1, clearcoatRoughness: .08 }), glass = new THREE.MeshPhysicalMaterial({ color: '#0a0b10', roughness: .06, metalness: .4, clearcoat: 1, envMapIntensity: 1.6 }), dark = new THREE.MeshStandardMaterial({ color: '#1b1c20', roughness: .7 }), purple = new THREE.MeshStandardMaterial({ color: '#4b2e83', roughness: .4 });
  const add = (q: THREE.BufferGeometry, m: THREE.Material) => { const e = new THREE.Mesh(q, m); e.castShadow = true; g.add(e); return e; };
  // the shell is turned from a profile: open at the neck, widest at the ears, drawn out towards the chin
  const pts = [[.088, -.148], [.104, -.14], [.117, -.105], [.126, -.05], [.129, .005], [.126, .05], [.113, .092], [.09, .124], [.058, .145], [.024, .155], [0, .157]].map(([x, y]) => new V2(x, y)), s = new THREE.LatheGeometry(new THREE.SplineCurve(pts).getPoints(36), 48), p = s.attributes.position;
  for (let i = 0; i < p.count; i++) { const y = p.getY(i), z = p.getZ(i), jaw = THREE.MathUtils.smoothstep(-y, -.02, .11); p.setZ(i, z > 0 ? z * (1.12 + jaw * .16) : z * 1.14); p.setX(i, p.getX(i) * (z > 0 ? 1 - jaw * .1 * (z / .13) : 1)); } s.computeVertexNormals(); add(s, shell);
  const band = (r: number, y0: number, y1: number, a: number, m: THREE.Material) => { const n = 28, q = new THREE.CylinderGeometry(r, r, y1 - y0, n, 6, true, -a, a * 2), t = q.attributes.position; for (let i = 0; i < t.count; i++) { const y = t.getY(i) + (y0 + y1) / 2, k = Math.sqrt(Math.max(0, 1 - ((y - .004) / .168) ** 2)); t.setXYZ(i, t.getX(i) * k, y, t.getZ(i) * k * 1.135); } q.computeVertexNormals(); return add(q, m); };
  band(.1315, -.036, .06, 1.22, dark); band(.1345, -.028, .052, 1.16, glass);
  band(.1325, .066, .082, 1.5, purple);
  add(new THREE.CylinderGeometry(.07, .098, .1, 24, 1, true), dark).position.set(0, -.165, -.012); // the collar under it
  for (const k of [-1, 1]) { const c = add(new THREE.CylinderGeometry(.022, .022, .012, 20), dark); c.rotation.z = Math.PI / 2; c.position.set(k * .128, .01, .012); }
  for (const k of [-1, 0, 1]) { const c = add(new THREE.BoxGeometry(.022, .009, .012), dark); c.position.set(k * .03, -.088, .1545 - Math.abs(k) * .004); c.rotation.y = k * .25; }
  return g.clone();
}
const on = new WeakMap<Person, { g: THREE.Group; b: THREE.Bone }>();
/** Puts the helmet on, or takes it off. While it is on the legs and forearms are folded away inside the car. */
export function helm(p: Person, want: boolean) {
  const h = on.get(p), head = p.bones.Head, legs = (k: number) => { for (const n of ['thigh_l', 'thigh_r', 'lowerarm_l', 'lowerarm_r']) p.bones[n]?.scale.setScalar(k); };
  if (!want) { if (h) { h.g.removeFromParent(); on.delete(p); legs(1); } return; }
  if (h?.b === head && h.g.parent) return; h?.g.removeFromParent(); if (!head) return;
  const g = new THREE.Group(); g.add(helmet()); head.add(g); on.set(p, { g, b: head }); legs(1e-3);
  // the helmet looks where the body looks in the pose it is put on in, whatever axes the bone has
  p.root.updateMatrixWorld(true); const q = new THREE.Quaternion(), r = new THREE.Quaternion(), s = new THREE.Vector3(); head.getWorldQuaternion(q); p.root.getWorldQuaternion(r); head.getWorldScale(s); g.quaternion.copy(q.invert().multiply(r)); g.scale.setScalar(1 / s.x); g.position.set(0, .088, .022).applyQuaternion(g.quaternion).divideScalar(s.x);
}
/** The mystery driver. Nobody sees the face. */
export async function racer() { const p = await Person.make({ shape: 'm0', outfit: 8, hair: -1, skin: 0, tint: '#123c46', pant: '#15161a', h: 1 }); p.stands(false); p.setLod(0); return p; }
