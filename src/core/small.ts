/** People and animals are not drawn while they are only a few pixels tall. Each one costs several draw calls, and some stand on the far side of campus all day. Whoever is on the list keeps its own `visible`: it is put back right after the frame is drawn. */
import * as THREE from 'three';
const list = new Map<THREE.Object3D, number>(), off: THREE.Object3D[] = []; /** Share of the screen's height below which nobody would see it: about 12 pixels of 1080. */ const MIN = .011;
/** Put a thing on the list with its radius in metres. */
export const small = (o: THREE.Object3D, r = 1.1) => { list.set(o, r); };
export const gone = (o: THREE.Object3D) => { list.delete(o); };
export function hideSmall(cam: THREE.PerspectiveCamera) {
  const c = cam.matrixWorld.elements, k = Math.tan(THREE.MathUtils.degToRad(cam.fov) / 2) / cam.zoom * MIN;
  for (const [o, r] of list) { if (!o.visible || !o.parent) continue; const e = o.matrixWorld.elements, s2 = e[0] * e[0] + e[1] * e[1] + e[2] * e[2], dx = e[12] - c[12], dy = e[13] - c[13], dz = e[14] - c[14]; if (r * r * s2 < (dx * dx + dy * dy + dz * dz) * k * k) { o.visible = false; off.push(o); } }
}
export function showSmall() { for (const o of off) o.visible = true; off.length = 0; }
