/** Hand-built SJSU silhouettes that OSM footprints cannot capture on their own. */
import * as THREE from 'three';
import type { Terrain } from './types';
import { Kit, KM } from './kit';

const X = -289.4;
const Z = 222;

/** Tower Hall's clock tower: the campus landmark players should see as soon as the game opens. */
export function addSjsuLandmarks(scene: THREE.Scene, terrain: Terrain) {
  const k = new Kit();
  const brick = '#a76549', trim = '#ead6b4', dark = '#292522', tile = '#6e3328';

  // The streamed footprint supplies the wings. This replaces the generic-box silhouette at its center.
  k.box(15, 24, 15, { p: [0, 12, 0], c: brick, g: .82 });
  k.box(13.2, 8, 13.2, { p: [0, 27.5, 0], c: brick, g: .82 });
  k.box(15.8, 1.1, 15.8, { p: [0, 23.6, 0], c: trim, g: .9 });
  k.box(14.2, .7, 14.2, { p: [0, 31.7, 0], c: trim, g: .9 });

  // Four pale clock faces, each proud of the masonry so they remain legible at title-screen distance.
  for (const side of [-1, 1]) {
    k.cyl(2.65, 2.65, .24, { p: [0, 28.2, side * 6.72], r: [Math.PI / 2, 0, 0], c: trim, g: .55 }, 28);
    k.cyl(.2, .2, .3, { p: [0, 28.2, side * 6.86], r: [Math.PI / 2, 0, 0], c: dark }, 16);
    k.cyl(2.65, 2.65, .24, { p: [side * 6.72, 28.2, 0], r: [0, 0, Math.PI / 2], c: trim, g: .55 }, 28);
    k.cyl(.2, .2, .3, { p: [side * 6.86, 28.2, 0], r: [0, 0, Math.PI / 2], c: dark }, 16);
  }

  // Red-tile pyramidal roof and finial, characteristic of Tower Hall's Spanish Revival design.
  k.cyl(10.1, 0, 8.8, { p: [0, 36.4, 0], r: [0, Math.PI / 4, 0], c: tile, g: .78 }, 4);
  k.cyl(.32, .18, 3.8, { p: [0, 42.5, 0], c: '#b08a32', m: .45, g: .35 }, 12);
  k.sph(.55, { p: [0, 44.5, 0], c: '#b08a32', m: .45, g: .35 }, 12);

  const tower = new THREE.Mesh(k.geo(), KM);
  tower.position.set(X, terrain.at(X, Z) + .05, Z);
  tower.castShadow = true;
  tower.receiveShadow = true;
  tower.name = 'SJSU Tower Hall clock tower';
  scene.add(tower);
}
