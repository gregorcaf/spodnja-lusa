// The area baked into the game map and its projection onto the tile grid.

export const BBOX = { south: 46.015, west: 14.445, north: 46.095, east: 14.575 };

/** Prešernov trg: the projection centre. */
export const CENTER = { lat: 46.0514, lon: 14.506 };

/** Edge of one tile in metres. */
export const TILE_M = 60;

const M_PER_DEG_LAT = 111_320;
const M_PER_DEG_LON = M_PER_DEG_LAT * Math.cos((CENTER.lat * Math.PI) / 180);

export const W = Math.round(((BBOX.east - BBOX.west) * M_PER_DEG_LON) / TILE_M);
export const H = Math.round(((BBOX.north - BBOX.south) * M_PER_DEG_LAT) / TILE_M);

/** Continuous tile coordinates of a point (x grows east, y grows south). */
export function project(lat, lon) {
  return {
    x: ((lon - BBOX.west) * M_PER_DEG_LON) / TILE_M,
    y: ((BBOX.north - lat) * M_PER_DEG_LAT) / TILE_M,
  };
}
