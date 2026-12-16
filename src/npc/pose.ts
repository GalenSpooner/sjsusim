/** Procedural posing on top of clips: two-bone IK, joint offsets, gripping hands. */
import * as THREE from 'three';
import type { Person } from './chars';
const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), d = new THREE.Vector3(), n = new THREE.Vector3(), e = new THREE.Vector3(), q = new THREE.Quaternion(), pq = new THREE.Quaternion(), wq = new THREE.Quaternion(), E = new THREE.Euler();
/** Rotates a bone by a world-space quaternion. */
export function turnWorld(bone: THREE.Object3D, r: THREE.Quaternion) { bone.parent!.getWorldQuaternion(pq); bone.getWorldQuaternion(wq); wq.premultiply(r); bone.quaternion.copy(pq.invert().multiply(wq)); bone.updateWorldMatrix(false, true); }
/** Adds a rotation about the person's own axes (x right-to-left pitch, y yaw, z roll) to one bone. */
export function lean(p: Person, bone: string, x: number, y = 0, z = 0) { const o = p.bones[bone]; if (!o) return; const r = p.root.getWorldQuaternion(new THREE.Quaternion()).multiply(p.inner.quaternion), k = new THREE.Quaternion().setFromEuler(E.set(x, y, z)); turnWorld(o, r.clone().multiply(k).multiply(r.clone().invert())); }
const hx = new THREE.Vector3(), hw = new THREE.Vector3(), hd = new THREE.Vector3(), up = new THREE.Vector3();
/** Bends a limb so its end lands on target (world). pole is the world direction the joint should point towards. For legs, side is the person's left in the world before bending: the thigh then turns in the hip so the knee folds like a hinge. */
export function limb(top: THREE.Object3D, mid: THREE.Object3D, end: THREE.Object3D, target: THREE.Vector3, pole: THREE.Vector3, side?: THREE.Vector3) {
  top.getWorldPosition(a); mid.getWorldPosition(b); end.getWorldPosition(c); const l1 = a.distanceTo(b), l2 = b.distanceTo(c); d.copy(target).sub(a); const L = Math.min(d.length(), (l1 + l2) * .995); d.normalize();
  const x = (l1 * l1 - l2 * l2 + L * L) / (2 * L), h = Math.sqrt(Math.max(0, l1 * l1 - x * x)); n.copy(pole).addScaledVector(d, -pole.dot(d)).normalize(); e.copy(a).addScaledVector(d, x).addScaledVector(n, h);
  if (side) { hx.copy(side).applyQuaternion(top.getWorldQuaternion(wq).invert()); hd.crossVectors(n, d).normalize(); }
  turnWorld(top, q.setFromUnitVectors(b.sub(a).normalize(), up.copy(e).sub(a).normalize()));
  if (side) { hw.copy(hx).applyQuaternion(top.getWorldQuaternion(wq)); hw.addScaledVector(up, -hw.dot(up)).normalize(); hd.addScaledVector(up, -hd.dot(up)).normalize(); const t = Math.atan2(b.crossVectors(hw, hd).dot(up), hw.dot(hd)); turnWorld(top, q.setFromAxisAngle(up, Math.max(-1.2, Math.min(1.2, t)))); }
  mid.getWorldPosition(b); end.getWorldPosition(c); turnWorld(mid, q.setFromUnitVectors(c.sub(b).normalize(), n.copy(a).addScaledVector(d, L).sub(b).normalize()));
}
/** Points a bone's child direction along a world direction, keeping twist. */
export function aim(bone: THREE.Object3D, child: THREE.Object3D, dir: THREE.Vector3) { bone.getWorldPosition(a); child.getWorldPosition(b); turnWorld(bone, q.setFromUnitVectors(b.sub(a).normalize(), n.copy(dir).normalize())); }
/** Closes the fingers around a bar. */
export function grip(p: Person, s: 'l' | 'r', k = 1) { const r = p.bones['hand_' + s].getWorldQuaternion(new THREE.Quaternion()); void r; for (const f of ['index', 'middle']) for (const i of ['01', '02', '03']) { const o = p.bones[`${f}_${i}_${s}`]; if (!o) continue; const h = p.bones['hand_' + s], m = p.bones['middle_01_' + s], t = p.bones['index_01_' + s], A = h.getWorldPosition(new THREE.Vector3()), M = m.getWorldPosition(new THREE.Vector3()).sub(A), I = t.getWorldPosition(new THREE.Vector3()).sub(A), ax = I.sub(M).normalize(); if (s === 'l') ax.negate(); turnWorld(o, new THREE.Quaternion().setFromAxisAngle(ax, -(i === '01' ? .35 : .6) * k)); } }
