// Conversion between grid tiles and world coordinates. The map is centred on the origin;
// grid y maps to world z, and world y is the terrain height (hills, the river bed).

import * as THREE from 'three';
import { W, H, heightAt, streetOffset } from '../game/map.js';

const offsetX = () => W / 2 - 0.5;
const offsetZ = () => H / 2 - 0.5;

/** Ground height under a (possibly fractional) tile position, smoothly between tile centres. */
export function groundAt(x, y) {
  const x0 = Math.floor(x);
  const y0 = Math.floor(y);
  const fx = x - x0;
  const fy = y - y0;
  const h = (a, b) => heightAt(a, b);
  const top = h(x0, y0) * (1 - fx) + h(x0 + 1, y0) * fx;
  const bottom = h(x0, y0 + 1) * (1 - fx) + h(x0 + 1, y0 + 1) * fx;
  return top * (1 - fy) + bottom * fy;
}

/** World position of a tile's centre; on the city's own streets, the point where the real street runs. */
export function tileToWorld(x, y, target = new THREE.Vector3()) {
  const s = Number.isInteger(x) && Number.isInteger(y) ? streetOffset(x, y) : null;
  const tx = s ? x + s.x : x;
  const ty = s ? y + s.y : y;
  return target.set(tx - offsetX(), groundAt(tx, ty), ty - offsetZ());
}

export function worldToTile(wx, wz) {
  return { x: Math.floor(wx + W / 2), y: Math.floor(wz + H / 2) };
}

/** Ground height at a world position. */
export function groundAtWorld(wx, wz) {
  return groundAt(wx + offsetX(), wz + offsetZ());
}

/** Half the map's extent in world units (for the camera and the shadows). */
export function mapHalfSize() {
  return { x: W / 2, z: H / 2 };
}
