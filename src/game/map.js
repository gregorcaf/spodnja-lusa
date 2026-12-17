// The map: Ljubljana on a grid of about 130 m tiles, baked from OpenStreetMap
// (scripts/ljubljana/bake.mjs → src/maps/ljubljana.data.json). x grows east, y grows south.
// Data © OpenStreetMap contributors, ODbL.
//
// Everything is read from the data once (loadMap); W, H and DISTRICTS are live bindings, so
// tests can load a smaller map. Hot helpers (idx, inBounds, districtOf) only read plain arrays.

import DATA from '../maps/ljubljana.data.json' with { type: 'json' };

const TYPES = { '.': 'grass', r: 'road', b: 'bridge', w: 'water', p: 'park', f: 'forest', u: 'urban', x: 'brownfield', k: 'rail', l: 'landmark' };
const STYLES = { o: 'old', p: 'plecnik', b: 'block', n: 'panel', v: 'villa', i: 'industrial' };

/** Grid size in tiles. */
export let W = 0;
export let H = 0;
/** Edge of one tile in metres. */
export let TILE_METRES = 60;

/**
 * The city districts (četrtne skupnosti): { id, name, loc, from, rivals, center }.
 * `rivals` are the districts especially envious when something is built here.
 */
export let DISTRICTS = [];

/** Landmarks: { id, name, x, y, w, h, bridge? } (x, y = north-west tile). */
export let LANDMARKS = [];

/** Project sites (real plots): { id, cx, cy, w, h } in tiles (centre and size). */
export let SITES = [];

let districtIds = new Int8Array(0);
let anchorX = new Float32Array(0);
let anchorY = new Float32Array(0);
let heights = new Float32Array(0);
let residentsAt = new Uint32Array(0);
let baseTiles = [];
let roadSeeds = [];

/** Loads a baked map (the real one at startup; tests may pass a small one). */
export function loadMap(data) {
  W = data.w;
  H = data.h;
  TILE_METRES = data.tileMetres || 60;
  const n = W * H;
  districtIds = new Int8Array(n);
  heights = new Float32Array(n);
  residentsAt = new Uint32Array(n);
  anchorX = new Float32Array(n);
  anchorY = new Float32Array(n);
  baseTiles = new Array(n);
  roadSeeds = [];
  const railBridges = new Set(data.railBridges || []);
  const parts = new Map();
  for (const l of data.landmarks) {
    for (let dy = 0; dy < l.h; dy++) for (let dx = 0; dx < l.w; dx++) parts.set((l.y + dy) * W + l.x + dx, { id: l.id, anchor: !dx && !dy });
  }
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const i = y * W + x;
      const c = data.districts[y][x];
      districtIds[i] = c === '-' ? -1 : c.charCodeAt(0) - 65;
      heights[i] = parseInt(data.heights[y][x], 36) / 10;
      const tile = { type: TYPES[data.tiles[y][x]], variant: (i * 7919) % 1000 };
      if (tile.type === 'urban') tile.style = STYLES[data.styles[y][x]];
      if (railBridges.has(i)) tile.overWater = true;
      // The city's own streets: drawn from the real geometry, they can't be torn down.
      if (tile.type === 'road' || tile.type === 'bridge') tile.street = true;
      const part = parts.get(i);
      if (part) {
        tile.landmark = part.id;
        if (!part.anchor) tile.landmarkPart = true;
      }
      baseTiles[i] = tile;
      if (tile.type === 'road' || tile.type === 'bridge') roadSeeds.push(i);
    }
  }
  for (let k = 0; k < data.residents.length; k += 2) residentsAt[data.residents[k]] = data.residents[k + 1];
  const a = data.anchors || [];
  for (let k = 0; k < a.length; k += 3) {
    anchorX[a[k]] = a[k + 1] / 100;
    anchorY[a[k]] = a[k + 2] / 100;
  }
  DISTRICTS = data.districtList.map((d) => ({ ...d }));
  LANDMARKS = data.landmarks.map((l) => ({ ...l }));
  SITES = (data.sites || []).map((t) => ({ ...t }));
}

loadMap(DATA);

export const ATTRIBUTION = '© OpenStreetMap contributors';

export function inBounds(x, y) {
  return x >= 0 && y >= 0 && x < W && y < H;
}

export function idx(x, y) {
  return y * W + x;
}

/** District id of a tile, −1 outside the city. */
export function districtOf(x, y) {
  return inBounds(x, y) ? districtIds[y * W + x] : -1;
}

/** Is the tile part of the municipality? */
export function isOwned(state, x, y) {
  return districtOf(x, y) >= 0;
}

/** Districts that exist (all of them; kept as a function for callers that pass the state). */
export function activeDistricts() {
  return DISTRICTS;
}

/** Centre tile of a district. */
export function districtCenter(d) {
  return DISTRICTS[d].center;
}

/** Terrain height of a tile in world units (hills; 0 in the plain). */
export function heightAt(x, y) {
  return inBounds(x, y) ? heights[y * W + x] : 0;
}

/** Where on a street tile the real street runs (offset from the tile centre, in tiles). */
export function streetOffset(x, y) {
  const i = y * W + x;
  return inBounds(x, y) && baseTiles[i]?.street ? { x: anchorX[i], y: anchorY[i] } : null;
}

/** Residents living in the existing city fabric of a tile (urban tiles only). */
export function urbanResidents(i) {
  return residentsAt[i];
}

/** Is this one of the city's original roads (its upkeep is part of the base costs)? */
export function isBaseRoad(i) {
  return baseTiles[i]?.type === 'road';
}

/** Indices of the road tiles the city starts with: the road network grows from them. */
export function roadSeedIndices() {
  return roadSeeds;
}

export function siteById(id) {
  return SITES.find((t) => t.id === id) || null;
}

export function landmarkById(id) {
  return LANDMARKS.find((l) => l.id === id) || null;
}

export const WALKABLE = new Set(['road', 'roundabout', 'bridge']);

export function isWalkable(type) {
  return WALKABLE.has(type);
}

/** Tiles of the city that is already there: nobody builds on them or tears them down. */
export const FIXED = new Set(['water', 'bridge', 'park', 'forest', 'urban', 'rail', 'landmark']);

/** Land a new building can go on. */
export const BUILDABLE = new Set(['grass', 'brownfield']);

/** The starting tiles, straight from the data (a fresh copy every time). */
export function createGrid() {
  return baseTiles.map((t) => ({ ...t }));
}

/**
 * What is left when the thing on tile i is demolished or destroyed: a roundabout leaves its road,
 * everything else gives the land back as it was at the start (meadow or redevelopment site).
 */
export function rubbleTile(i, oldType, variant) {
  const base = baseTiles[i];
  if (oldType === 'roundabout') return base.street ? { ...base } : { type: 'road', variant };
  return BUILDABLE.has(base.type) ? { ...base } : { type: 'grass', variant };
}

/** The baked tile at an index (read-only; for saves that only store changes). */
export function baseTile(i) {
  return baseTiles[i];
}
