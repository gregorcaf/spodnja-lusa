// Bakes the cached OpenStreetMap layers (raw/, see fetch.mjs) and the hand-made lists
// (places.mjs) into two files:
//   src/maps/ljubljana.data.json   the game grid (60 m tiles): what can be built where, districts,
//                                  residents, heights, landmarks (bundled with the game code)
//   public/maps/ljubljana.geo.json the real geometry the city is drawn from: river, streets, rail,
//                                  parks and woods, building outlines (loaded by the renderer)
// Run by hand: `node scripts/ljubljana/bake.mjs`. Same input → same output.
// Data © OpenStreetMap contributors, ODbL (see src/maps/README.md).

import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { W, H, project, TILE_M, CENTER } from './bbox.mjs';
import { HILLS, LANDMARKS, BROWNFIELDS, DISTRICT_INFO, SITES, NAMED_STREETS } from './places.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const OUT_GRID = join(HERE, '../../src/maps/ljubljana.data.json');
const OUT_GEO = join(HERE, '../../public/maps/ljubljana.geo.json');
const load = (name) => {
  const file = join(HERE, 'raw', `${name}.json`);
  return existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')).elements : [];
};

/** Terrain heights are exaggerated a little so the hills read from the isometric camera. */
const TERRAIN_EXAGGERATION = 1.3;
const M = (metres) => metres / TILE_M; // metres → tiles

// Tile type codes in the baked strings.
const CODE = { grass: '.', road: 'r', bridge: 'b', water: 'w', park: 'p', forest: 'f', urban: 'u', brownfield: 'x', rail: 'k', landmark: 'l' };
const STYLE_CODE = { old: 'o', plecnik: 'p', block: 'b', panel: 'n', villa: 'v', industrial: 'i' };

const N = W * H;
const at = (x, y) => y * W + x;
const inside = (x, y) => x >= 0 && y >= 0 && x < W && y < H;
const type = new Array(N).fill('grass');
const style = new Array(N).fill('');
const residents = new Array(N).fill(0);
const height = new Array(N).fill(0);
const district = new Array(N).fill(-1);

// --- geometry helpers ------------------------------------------------------------

const toTiles = (geom) => geom.map((p) => project(p.lat, p.lon));

/** Douglas–Peucker (tolerance in tiles). Closed rings are split at their farthest point first. */
function simplify(pts, tol) {
  if (pts.length < 3) return pts;
  const first = pts[0];
  const last = pts[pts.length - 1];
  if (Math.hypot(first.x - last.x, first.y - last.y) < 1e-9) {
    let far = 1;
    for (let i = 1; i < pts.length - 1; i++) {
      if (Math.hypot(pts[i].x - first.x, pts[i].y - first.y) > Math.hypot(pts[far].x - first.x, pts[far].y - first.y)) far = i;
    }
    return [...simplify(pts.slice(0, far + 1), tol).slice(0, -1), ...simplify(pts.slice(far), tol)];
  }
  let max = 0;
  let index = 0;
  const [a, b] = [pts[0], pts[pts.length - 1]];
  const len = Math.hypot(b.x - a.x, b.y - a.y) || 1e-9;
  for (let i = 1; i < pts.length - 1; i++) {
    const d = Math.abs((b.x - a.x) * (a.y - pts[i].y) - (a.x - pts[i].x) * (b.y - a.y)) / len;
    if (d > max) [max, index] = [d, i];
  }
  if (max <= tol) return [a, b];
  return [...simplify(pts.slice(0, index + 1), tol).slice(0, -1), ...simplify(pts.slice(index), tol)];
}

/** Tiles a segment passes through, 4-connected. */
function lineTiles(a, b) {
  const out = [];
  let x = Math.floor(a.x);
  let y = Math.floor(a.y);
  const x1 = Math.floor(b.x);
  const y1 = Math.floor(b.y);
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const sx = Math.sign(dx);
  const sy = Math.sign(dy);
  const tdx = sx ? Math.abs(1 / dx) : Infinity;
  const tdy = sy ? Math.abs(1 / dy) : Infinity;
  let tx = sx > 0 ? (x + 1 - a.x) * tdx : sx < 0 ? (a.x - x) * tdx : Infinity;
  let ty = sy > 0 ? (y + 1 - a.y) * tdy : sy < 0 ? (a.y - y) * tdy : Infinity;
  out.push([x, y]);
  for (let guard = 0; (x !== x1 || y !== y1) && guard < 2000; guard++) {
    if (tx < ty) {
      x += sx;
      tx += tdx;
    } else {
      y += sy;
      ty += tdy;
    }
    out.push([x, y]);
  }
  return out;
}

/** Rings of a closed way or a multipolygon relation: { outer, inner } (relation pieces joined). */
function areaOf(el) {
  if (el.type === 'way') return el.geometry ? { outer: [toTiles(el.geometry)], inner: [] } : { outer: [], inner: [] };
  const members = (el.members || []).filter((m) => m.geometry);
  return {
    outer: joinRings(members.filter((m) => m.role !== 'inner').map((m) => toTiles(m.geometry))),
    inner: joinRings(members.filter((m) => m.role === 'inner').map((m) => toTiles(m.geometry))),
  };
}

/** Joins open way pieces of a relation into closed rings (pieces that can't be closed stay open). */
function joinRings(pieces) {
  const rings = [];
  const left = pieces.map((p) => p.slice());
  const same = (a, b) => Math.abs(a.x - b.x) < 1e-6 && Math.abs(a.y - b.y) < 1e-6;
  while (left.length) {
    let ring = left.shift();
    for (let guard = 0; guard < 500 && !same(ring[0], ring[ring.length - 1]); guard++) {
      const end = ring[ring.length - 1];
      const k = left.findIndex((p) => same(p[0], end) || same(p[p.length - 1], end));
      if (k < 0) break;
      const next = left.splice(k, 1)[0];
      ring = ring.concat((same(next[0], end) ? next : next.reverse()).slice(1));
    }
    rings.push(ring);
  }
  return rings;
}

function bboxOf(rings) {
  const b = { x0: Infinity, y0: Infinity, x1: -Infinity, y1: -Infinity };
  for (const r of rings) for (const p of r) {
    b.x0 = Math.min(b.x0, p.x);
    b.y0 = Math.min(b.y0, p.y);
    b.x1 = Math.max(b.x1, p.x);
    b.y1 = Math.max(b.y1, p.y);
  }
  return b;
}

/** Even-odd test over all ring segments (no closing chord: rings are closed or joined). */
function pointIn(rings, px, py) {
  let ins = false;
  for (const r of rings) {
    for (let i = 1; i < r.length; i++) {
      const a = r[i];
      const b = r[i - 1];
      if (a.y > py !== b.y > py && px < ((b.x - a.x) * (py - a.y)) / (b.y - a.y) + a.x) ins = !ins;
    }
  }
  return ins;
}

const inArea = (area, px, py) => pointIn(area.outer, px, py) && !(area.inner.length && pointIn(area.inner, px, py));

/** Calls fn(index, share) for every tile the area covers; share = covered part of 3×3 samples. */
function coverArea(area, fn) {
  if (!area.outer.length) return;
  const b = bboxOf(area.outer);
  for (let y = Math.max(0, Math.floor(b.y0)); y <= Math.min(H - 1, Math.floor(b.y1)); y++) {
    for (let x = Math.max(0, Math.floor(b.x0)); x <= Math.min(W - 1, Math.floor(b.x1)); x++) {
      let n = 0;
      for (const sy of [0.2, 0.5, 0.8]) for (const sx of [0.2, 0.5, 0.8]) if (inArea(area, x + sx, y + sy)) n += 1;
      if (n) fn(at(x, y), n / 9);
    }
  }
}

function ringArea(r) {
  let s = 0;
  for (let i = 1; i < r.length; i++) s += r[i - 1].x * r[i].y - r[i].x * r[i - 1].y;
  return Math.abs(s / 2);
}

// --- geometry output (quantised, delta-coded) ---------------------------------------

const Q = 64; // 1/64 tile ≈ 0.9 m
function encode(pts) {
  const out = [];
  let px = 0;
  let py = 0;
  for (const p of pts) {
    const x = Math.round(p.x * Q);
    const y = Math.round(p.y * Q);
    out.push(x - px, y - py);
    [px, py] = [x, y];
  }
  return out;
}

const geo = { q: Q, water: [], rivers: [], roads: [], rail: [], parks: [], woods: [], buildings: [], streets: {} };

// --- districts -----------------------------------------------------------------------

const clean = (name = '') => name.replace(/^Četrtna skupnost\s+/i, '').trim();
const districtRels = load('districts').filter((e) => e.type === 'relation' && DISTRICT_INFO[clean(e.tags.name)]);
const districtNames = [...new Set(districtRels.map((r) => clean(r.tags.name)))].sort((a, b) => a.localeCompare(b, 'sl'));
for (const rel of districtRels) {
  const id = districtNames.indexOf(clean(rel.tags.name));
  coverArea(areaOf(rel), (i, share) => {
    if (share >= 0.5 || district[i] < 0) district[i] = id;
  });
}

// --- parks, woods, land use ---------------------------------------------------------------

for (const el of load('green')) {
  const t = el.tags || {};
  const park = t.leisure === 'park';
  const area = areaOf(el);
  coverArea(area, (i, share) => {
    if (share < 0.5) return;
    if (park || type[i] === 'grass') type[i] = park ? 'park' : 'forest';
  });
  for (const r of area.outer) {
    const s = simplify(r, M(4));
    if (s.length >= 4) (park ? geo.parks : geo.woods).push(encode(s));
  }
}

const landuse = new Array(N).fill('');
for (const el of load('landuse')) coverArea(areaOf(el), (i, share) => share >= 0.5 && (landuse[i] = el.tags.landuse));

// --- buildings ----------------------------------------------------------------------------

const KIND = { house: 0, apartments: 1, industrial: 2, other: 3, old: 4, civic: 5 };
const OLD_TOWN = project(46.0495, 14.5065); // Mestni trg
const buildings = [];
for (const el of load('outlines')) {
  if (el.type !== 'way' || !el.geometry || el.geometry.length < 4) continue;
  const t = el.tags || {};
  const b = t.building;
  if (['garage', 'garages', 'shed', 'roof', 'carport', 'hut', 'kiosk', 'construction', 'ruins'].includes(b)) continue;
  const ring = simplify(toTiles(el.geometry), M(1.2));
  if (ring.length < 4) continue;
  const areaM2 = ringArea(ring) * TILE_M * TILE_M;
  if (areaM2 < 25) continue;
  let cx = 0;
  let cy = 0;
  for (const p of ring.slice(1)) {
    cx += p.x;
    cy += p.y;
  }
  cx /= ring.length - 1;
  cy /= ring.length - 1;
  if (!inside(Math.floor(cx), Math.floor(cy))) continue;
  const levels = parseFloat(t['building:levels']);
  const kind =
    ['industrial', 'warehouse', 'retail', 'commercial', 'manufacture', 'supermarket', 'office'].includes(b) ? 'industrial'
      : ['church', 'cathedral', 'chapel', 'public', 'civic', 'government', 'school', 'university', 'college', 'hospital', 'train_station', 'stadium', 'sports_hall'].includes(b) ? 'civic'
        : b === 'apartments' || b === 'residential' || (levels >= 4 && b === 'yes') ? 'apartments'
          : ['house', 'detached', 'semidetached_house', 'terrace', 'farm'].includes(b) ? 'house'
            : (Math.hypot(cx - OLD_TOWN.x, cy - OLD_TOWN.y) * TILE_M < 600 ? 'old' : 'other');
  const metres =
    parseFloat(t.height) ||
    (levels ? levels * 3.2 + 1.5 : { house: 7, apartments: 14, industrial: 9, other: 9, old: 13, civic: 14 }[kind]);
  buildings.push({ ring, cx, cy, areaM2, metres: Math.min(metres, 120), kind, levels: levels || Math.max(1, Math.round(metres / 3.2)) });
}

// Floor area per tile (on the tile of the centre) and building cover per tile.
const floor = new Array(N).fill(0);
const homes = new Array(N).fill(0);
const cover = new Array(N).fill(0);
for (const b of buildings) {
  const i = at(Math.floor(b.cx), Math.floor(b.cy));
  floor[i] += b.areaM2 * b.levels;
  if (b.kind === 'house' || b.kind === 'apartments' || b.kind === 'old' || b.kind === 'other') homes[i] += b.areaM2 * b.levels;
  cover[i] += b.areaM2 / (TILE_M * TILE_M);
}

// --- water ---------------------------------------------------------------------------------

const water = new Array(N).fill(false);
for (const el of load('riverAreas')) {
  const area = areaOf(el);
  coverArea(area, (i, share) => share >= 0.34 && (water[i] = true));
  for (const r of area.outer) if (r.length >= 4) geo.water.push(encode(simplify(r, M(2))));
}
// River centre lines: they keep the grid's river continuous where the river is narrower than a tile,
// and they are drawn under the river areas (so canals without an area still show).
const RIVERS = { 'Ljubljanica': 28, 'Gruberjev prekop': 22, 'Sava': 60, 'Gradaščica': 10, 'Mali graben': 8 };
for (const el of load('water')) {
  const widthM = RIVERS[el.tags.name];
  if (!widthM || el.type !== 'way' || !['river', 'canal', 'stream'].includes(el.tags.waterway)) continue;
  const pts = simplify(toTiles(el.geometry), M(2));
  geo.rivers.push([widthM, ...encode(pts)]);
  if (widthM < 20) continue; // small streams don't block building
  for (let k = 1; k < pts.length; k++) for (const [x, y] of lineTiles(pts[k - 1], pts[k])) if (inside(x, y)) water[at(x, y)] = true;
}

// --- roads ---------------------------------------------------------------------------------

const ROAD_CLASS = { motorway: 0, trunk: 0, primary: 1, secondary: 2, tertiary: 3, residential: 4, unclassified: 4, living_street: 4, pedestrian: 5 };
const road = new Array(N).fill(false);
const anchorBest = new Map(); // tile index -> { d, x, y } nearest point on a street
function noteAnchor(x, y, a, b) {
  // Nearest point of segment ab to the tile centre.
  const cx = x + 0.5;
  const cy = y + 0.5;
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const t = Math.max(0, Math.min(1, ((cx - a.x) * dx + (cy - a.y) * dy) / (dx * dx + dy * dy || 1)));
  const px = a.x + t * dx;
  const py = a.y + t * dy;
  const d = Math.hypot(px - cx, py - cy);
  const i = at(x, y);
  const old = anchorBest.get(i);
  if (!old || d < old.d) anchorBest.set(i, { d, x: px - cx, y: py - cy });
}
for (const el of [...load('roads'), ...load('streets')]) {
  const cls = ROAD_CLASS[el.tags.highway];
  if (cls == null || !el.geometry) continue;
  if (el.tags.area === 'yes') continue;
  const pts = toTiles(el.geometry);
  geo.roads.push([cls, ...encode(simplify(pts, M(1.5)))]);
  for (const [key, names] of Object.entries(NAMED_STREETS)) {
    if (names.includes(el.tags.name)) (geo.streets[key] ??= []).push([cls, ...encode(simplify(pts, M(1.5)))]);
  }
  if (cls === 5) continue; // pedestrian streets are drawn, but the grid doesn't need them
  const grid = simplify(pts, 0.25);
  for (let k = 1; k < grid.length; k++) {
    for (const [x, y] of lineTiles(grid[k - 1], grid[k])) {
      if (!inside(x, y)) continue;
      road[at(x, y)] = true;
      noteAnchor(x, y, grid[k - 1], grid[k]);
    }
  }
}
thinRoads(road);

// --- rail: main lines only ------------------------------------------------------------------

const rail = new Array(N).fill(false);
for (const el of load('rail')) {
  const t = el.tags || {};
  if (t.service || ['industrial', 'military', 'tourism', 'test'].includes(t.usage)) continue;
  const pts = simplify(toTiles(el.geometry), M(1.5));
  geo.rail.push(encode(pts));
  for (let k = 1; k < pts.length; k++) for (const [x, y] of lineTiles(pts[k - 1], pts[k])) if (inside(x, y)) rail[at(x, y)] = true;
}

// --- tile types ------------------------------------------------------------------------------

const centre = project(CENTER.lat, CENTER.lon);
for (let y = 0; y < H; y++) {
  for (let x = 0; x < W; x++) {
    const i = at(x, y);
    if (['brownfield', 'construction'].includes(landuse[i]) && cover[i] < 0.15 && type[i] === 'grass') type[i] = 'brownfield';
    if (cover[i] >= 0.12 && type[i] !== 'park') {
      type[i] = 'urban';
      const kmOld = (Math.hypot(x + 0.5 - OLD_TOWN.x, y + 0.5 - OLD_TOWN.y) * TILE_M) / 1000;
      const kmCentre = (Math.hypot(x + 0.5 - centre.x, y + 0.5 - centre.y) * TILE_M) / 1000;
      const work = floor[i] - homes[i];
      style[i] = kmOld < 0.45 ? 'old'
        : work > homes[i] || ['industrial', 'retail', 'commercial'].includes(landuse[i]) ? 'industrial'
          : kmCentre < 1.4 ? 'plecnik'
            : homes[i] > 4 * cover[i] * TILE_M * TILE_M ? 'panel'
              : cover[i] < 0.3 ? 'villa'
                : 'block';
    }
    if (rail[i]) type[i] = 'rail';
    if (road[i]) type[i] = 'road';
    if (water[i]) type[i] = type[i] === 'road' ? 'bridge' : type[i] === 'rail' ? 'rail' : 'water';
  }
}
const railBridges = [];
for (let i = 0; i < N; i++) if (water[i] && type[i] === 'rail') railBridges.push(i);

// --- hills -----------------------------------------------------------------------------------

for (const h of HILLS) {
  const c = project(h.lat, h.lon);
  const radius = M(h.radius);
  const peak = M(h.peak) * TERRAIN_EXAGGERATION;
  for (let y = Math.max(0, Math.floor(c.y - radius)); y <= Math.min(H - 1, Math.ceil(c.y + radius)); y++) {
    for (let x = Math.max(0, Math.floor(c.x - radius)); x <= Math.min(W - 1, Math.ceil(c.x + radius)); x++) {
      const d = Math.hypot(x + 0.5 - c.x, y + 0.5 - c.y) / radius;
      if (d < 1) height[at(x, y)] = Math.max(height[at(x, y)], peak * (0.5 + 0.5 * Math.cos(Math.PI * d)));
    }
  }
}
// The river runs in the valley: river tiles and their banks stay at the plain.
for (let y = 0; y < H; y++) {
  for (let x = 0; x < W; x++) {
    const i = at(x, y);
    if (water[i]) height[i] = 0;
    else if ([[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => inside(x + dx, y + dy) && water[at(x + dx, y + dy)])) height[i] = Math.min(height[i], 0.1);
  }
}
for (let i = 0; i < N; i++) if (height[i] >= 0.4 && type[i] === 'grass') type[i] = 'forest';

// --- brownfields and landmarks -------------------------------------------------------------------

/** Tiles of a footprint in metres around a centre. */
function footprintTiles(lat, lon, [wM, hM]) {
  const c = project(lat, lon);
  const w = Math.max(1, Math.round(M(wM)));
  const h = Math.max(1, Math.round(M(hM)));
  return { x0: Math.round(c.x - w / 2), y0: Math.round(c.y - h / 2), w, h, c };
}

for (const b of BROWNFIELDS) {
  const f = footprintTiles(b.lat, b.lon, b.footprint);
  for (let y = f.y0; y < f.y0 + f.h; y++) for (let x = f.x0; x < f.x0 + f.w; x++) {
    if (inside(x, y) && ['urban', 'grass', 'forest', 'park'].includes(type[at(x, y)])) type[at(x, y)] = 'brownfield';
  }
}

const landmarks = [];
const hidden = []; // areas where the OSM buildings make way for a hand-made model
for (const l of LANDMARKS) {
  const f = footprintTiles(l.lat, l.lon, l.footprint);
  if (l.on === 'water') {
    let best = null;
    for (let y = f.y0 - 3; y <= f.y0 + 3; y++) for (let x = f.x0 - 3; x <= f.x0 + 3; x++) {
      if (!inside(x, y) || !['water', 'bridge'].includes(type[at(x, y)]) || landmarks.some((o) => o.x === x && o.y === y)) continue;
      const d = Math.hypot(x + 0.5 - f.c.x, y + 0.5 - f.c.y);
      if (!best || d < best.d) best = { x, y, d };
    }
    if (!best) throw new Error(`No river next to ${l.id}`);
    type[at(best.x, best.y)] = 'bridge';
    landmarks.push({ id: l.id, name: l.name, x: best.x, y: best.y, w: 1, h: 1, bridge: true, model: true, cx: f.c.x, cy: f.c.y });
    continue;
  }
  for (let y = f.y0; y < f.y0 + f.h; y++) for (let x = f.x0; x < f.x0 + f.w; x++) {
    if (!inside(x, y)) continue;
    const i = at(x, y);
    if (['water', 'bridge', 'road', 'rail'].includes(type[i])) continue;
    type[i] = 'landmark';
  }
  landmarks.push({ id: l.id, name: l.name, x: f.x0, y: f.y0, w: f.w, h: f.h, model: !!l.model, cx: f.c.x, cy: f.c.y });
  if (l.model) hidden.push({ c: f.c, rx: M(l.footprint[0]) / 2, ry: M(l.footprint[1]) / 2 });
}
const landmarkPart = new Map();
for (const l of landmarks) {
  for (let y = l.y; y < l.y + l.h; y++) for (let x = l.x; x < l.x + l.w; x++) if (inside(x, y)) landmarkPart.set(at(x, y), l.id);
}

// --- residents ---------------------------------------------------------------------------------

const TARGET_RESIDENTS = 285000;
for (let i = 0; i < N; i++) residents[i] = type[i] === 'urban' && district[i] >= 0 ? homes[i] : 0;
const raw = residents.reduce((a, b) => a + b, 0);
for (let i = 0; i < N; i++) residents[i] = Math.round((residents[i] * TARGET_RESIDENTS) / raw / 10) * 10;

// --- districts: merge tiny ones, centres, rivals --------------------------------------------------

const MIN_TILES = 60;
const counts = districtNames.map((_, id) => district.filter((d) => d === id).length);
const mergedInto = districtNames.map((_, id) => (counts[id] >= MIN_TILES ? id : -1));
const merges = [];
for (let id = 0; id < districtNames.length; id++) {
  if (counts[id] >= MIN_TILES) continue;
  const border = {};
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    if (district[at(x, y)] !== id) continue;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const n = inside(x + dx, y + dy) ? district[at(x + dx, y + dy)] : -1;
      if (n >= 0 && n !== id && counts[n] >= MIN_TILES) border[n] = (border[n] || 0) + 1;
    }
  }
  const target = Object.entries(border).sort((a, b) => b[1] - a[1])[0];
  mergedInto[id] = target ? Number(target[0]) : -1;
  merges.push(`${districtNames[id]} (${counts[id]} tiles) → ${target ? districtNames[target[0]] : 'outside'}`);
}
const kept = districtNames.map((_, id) => id).filter((id) => mergedInto[id] === id);
const newId = new Map(kept.map((id, k) => [id, k]));
for (let i = 0; i < N; i++) if (district[i] >= 0) district[i] = mergedInto[district[i]] < 0 ? -1 : newId.get(mergedInto[district[i]]);

const DISTRICTS = kept.map((old, id) => {
  const name = districtNames[old];
  let sx = 0;
  let sy = 0;
  let n = 0;
  for (let i = 0; i < N; i++) if (district[i] === id) {
    sx += i % W;
    sy += Math.floor(i / W);
    n += 1;
  }
  let best = null;
  for (let i = 0; i < N; i++) {
    if (district[i] !== id || ['water', 'landmark', 'rail', 'bridge'].includes(type[i])) continue;
    const d = Math.hypot((i % W) - sx / n, Math.floor(i / W) - sy / n);
    if (!best || d < best.d) best = { x: i % W, y: Math.floor(i / W), d };
  }
  return { id, name, ...DISTRICT_INFO[name], center: { x: best.x, y: best.y } };
});
const byName = new Map(DISTRICTS.map((d) => [d.name, d.id]));
for (const d of DISTRICTS) {
  d.rivals = d.rivals.includes('*') ? DISTRICTS.filter((o) => o.id !== d.id).map((o) => o.id) : d.rivals.map((n) => byName.get(n)).filter((v) => v != null);
}

// --- road network: tiny separate bits go ------------------------------------------------------

const walk = (i) => type[i] === 'road' || type[i] === 'bridge';
const comp = new Array(N).fill(-1);
const sizes = [];
for (let i = 0; i < N; i++) {
  if (!walk(i) || comp[i] >= 0) continue;
  const c = sizes.length;
  let n = 0;
  const stack = [i];
  comp[i] = c;
  while (stack.length) {
    const k = stack.pop();
    n += 1;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const x = (k % W) + dx;
      const y = Math.floor(k / W) + dy;
      if (!inside(x, y)) continue;
      const j = at(x, y);
      if (walk(j) && comp[j] < 0) {
        comp[j] = c;
        stack.push(j);
      }
    }
  }
  sizes.push(n);
}
let dropped = 0;
for (let i = 0; i < N; i++) {
  if (!walk(i) || sizes[comp[i]] >= 4 || landmarkPart.has(i)) continue;
  type[i] = water[i] ? 'water' : 'grass';
  dropped += 1;
}

// --- building outlines for the renderer (without those under hand-made landmarks) ----------------

for (const b of buildings) {
  if (hidden.some((h) => Math.abs(b.cx - h.c.x) <= h.rx && Math.abs(b.cy - h.c.y) <= h.ry)) continue;
  geo.buildings.push([Math.round(b.metres), KIND[b.kind], ...encode(b.ring.slice(0, -1))]);
}

// --- output ----------------------------------------------------------------------------------------

function thinRoads(r) {
  // Dual carriageways and close parallel streets make 2×2 blocks of road: remove one tile of each
  // block when the road stays connected around it.
  const isR = (x, y) => inside(x, y) && r[at(x, y)];
  for (let pass = 0; pass < 3; pass++) {
    for (let y = 0; y < H - 1; y++) for (let x = 0; x < W - 1; x++) {
      if (!(isR(x, y) && isR(x + 1, y) && isR(x, y + 1) && isR(x + 1, y + 1))) continue;
      const cands = [[x, y], [x + 1, y], [x, y + 1], [x + 1, y + 1]]
        .map(([cx, cy]) => ({ cx, cy, n: [[1, 0], [-1, 0], [0, 1], [0, -1]].filter(([dx, dy]) => isR(cx + dx, cy + dy)).length }))
        .sort((a, b) => a.n - b.n);
      for (const { cx, cy } of cands) {
        r[at(cx, cy)] = false;
        if (locallyConnected(isR, cx, cy)) break;
        r[at(cx, cy)] = true;
      }
    }
  }
}

/** After removing (x, y): are its road neighbours still connected within the 3×3 block around it? */
function locallyConnected(isR, x, y) {
  const cells = [];
  for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if ((dx || dy) && isR(x + dx, y + dy)) cells.push([x + dx, y + dy]);
  const nbrs = cells.filter(([cx, cy]) => Math.abs(cx - x) + Math.abs(cy - y) === 1);
  if (nbrs.length <= 1) return nbrs.length === 1;
  const key = (c) => `${c[0]},${c[1]}`;
  const set = new Set(cells.map(key));
  const seen = new Set([key(nbrs[0])]);
  const stack = [nbrs[0]];
  while (stack.length) {
    const [cx, cy] = stack.pop();
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const k = `${cx + dx},${cy + dy}`;
      if (set.has(k) && !seen.has(k)) {
        seen.add(k);
        stack.push([cx + dx, cy + dy]);
      }
    }
  }
  return nbrs.every((c) => seen.has(key(c)));
}

const rows = (fn) => Array.from({ length: H }, (_, y) => Array.from({ length: W }, (_, x) => fn(at(x, y))).join(''));
const DISTRICT_CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
// Street tiles: where on the tile the real street runs ([index, dx, dy] in 1/100 tile), so
// people and cars walk on the drawn street, not on the tile centre.
const anchors = [];
for (const [i, a] of [...anchorBest].sort((p, q) => p[0] - q[0])) if (walk(i)) anchors.push(i, Math.round(a.x * 100), Math.round(a.y * 100));

const data = {
  attribution: '© OpenStreetMap contributors, ODbL',
  w: W,
  h: H,
  tileMetres: TILE_M,
  tiles: rows((i) => CODE[type[i]]),
  styles: rows((i) => (type[i] === 'urban' ? STYLE_CODE[style[i]] : ' ')),
  // Heights in tenths of a tile, as base-36 digits ('0' … 'z').
  heights: rows((i) => Math.min(35, Math.round(height[i] * 10)).toString(36)),
  districts: rows((i) => (district[i] < 0 ? '-' : DISTRICT_CHARS[district[i]])),
  residents: residents.flatMap((r, i) => (r > 0 ? [i, r] : [])),
  railBridges,
  anchors,
  landmarks: landmarks.map(({ id, name, x, y, w, h, bridge, model, cx, cy }) => ({ id, name, x, y, w, h, ...(bridge ? { bridge } : {}), model, cx: +cx.toFixed(2), cy: +cy.toFixed(2) })),
  // Project sites: centre and size in tiles.
  sites: SITES.map((s) => {
    const c = project(s.lat, s.lon);
    return { id: s.id, cx: +c.x.toFixed(2), cy: +c.y.toFixed(2), w: +M(s.size[0]).toFixed(2), h: +M(s.size[1]).toFixed(2) };
  }),
  districtList: DISTRICTS.map(({ id, name, loc, from, rivals, center }) => ({ id, name, loc, from, rivals, center })),
};
writeFileSync(OUT_GRID, JSON.stringify(data));
mkdirSync(dirname(OUT_GEO), { recursive: true });
writeFileSync(OUT_GEO, JSON.stringify(geo));

const count = (t) => type.filter((v) => v === t).length;
console.log(`grid ${W}×${H}: ${(JSON.stringify(data).length / 1024).toFixed(0)} KB; geometry ${(JSON.stringify(geo).length / 1024).toFixed(0)} KB`);
console.log(Object.keys(CODE).map((t) => `${t} ${count(t)}`).join(', '));
console.log(`buildings ${geo.buildings.length}, roads ${geo.roads.length}, rail ${geo.rail.length}, water areas ${geo.water.length}, parks ${geo.parks.length}, woods ${geo.woods.length}`);
console.log(`residents ${residents.reduce((a, b) => a + b, 0)}, tiny road bits dropped: ${dropped}`);
console.log('districts:', DISTRICTS.map((d) => d.name).join(', '));
if (merges.length) console.log('merged:', merges.join('; '));
