// Redevelopment sites (brownfields): fenced wasteland the mayor can build on. Same low-poly
// style as models.js; deterministic per tile. (The rest of the existing city is drawn from real
// geometry in geoLayer.js.)

import * as THREE from 'three';
import { material, box } from './models.js';
import { tileHash } from './scenery.js';

const C = {
  fence: material('#8f9296'),
  rubble: material('#9a8a74', '#e3e7ea'),
  weeds: material('#8aa456', '#e6ecef', {}, { autumn: '#b39c4e' }),
  crane: material('#e0a326'),
};

/** Brownfield: a fenced wasteland with rubble, weeds and sometimes a forgotten crane. */
export function brownfieldTile(x, y) {
  const g = new THREE.Group();
  const r = (i) => tileHash(x, y, i);
  const ground = box(0.96, 0.02, 0.96, C.rubble);
  ground.castShadow = false;
  g.add(ground);
  for (let k = 0; k < 4; k++) g.add(box(0.12, 0.05, 0.1, C.weeds, -0.3 + r(k) * 0.6, 0.02, -0.3 + r(k + 4) * 0.6));
  for (const s of [-1, 1]) {
    g.add(box(0.96, 0.12, 0.015, C.fence, 0, 0, s * 0.47));
    g.add(box(0.015, 0.12, 0.96, C.fence, s * 0.47, 0, 0));
  }
  if (r(9) < 0.2) {
    g.add(box(0.05, 0.9, 0.05, C.crane, 0.25, 0, 0.25));
    g.add(box(0.6, 0.04, 0.05, C.crane, 0.05, 0.9, 0.25));
  }
  return g;
}

