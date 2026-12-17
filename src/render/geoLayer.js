// The city as it really is, drawn from the baked OpenStreetMap geometry
// (public/maps/ljubljana.geo.json, see scripts/ljubljana/bake.mjs): the river, streets, railway,
// parks and woods, and every building outline raised to its height with a roof.
// The game grid stays invisible underneath; only what the mayor builds is drawn on tiles (world.js).
//
// Geometry coordinates are continuous tile coordinates (x east, y south); world = (x − W/2, z = y − H/2).

import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { W, H, TILE_METRES } from '../game/map.js';
import { material, vertexMaterial, tree } from './models.js';
import { groundAt } from './coords.js';

const SNOW = '#f2f5f8';
/** Buildings are drawn a little taller than they are, so the city reads from the isometric camera. */
const HEIGHT_EXAGGERATION = 1.3;

const MAT = {
  water: new THREE.MeshLambertMaterial({ color: '#4f93c4', flatShading: true }),
  park: material('#8cc363', SNOW, {}, { autumn: '#b4b55c', summer: '#93c65a' }),
  wood: material('#5e9447', SNOW, {}, { autumn: '#8c8f45', summer: '#669d45' }),
  roads: [
    material('#5f6266', '#c4ccd3'), // motorway
    material('#66696d', '#c9d0d6'), // primary
    material('#6e7175', '#ced4da'), // secondary
    material('#777a7e', '#d3d9de'), // tertiary
    material('#86898c', '#dadfe3'), // residential
    material('#d9cfb6', '#eef1f4'), // pedestrian
  ],
  ballast: material('#9a9187', '#dfe4e8'),
  rail: material('#55504a'),
  walls: vertexMaterial(null, null),
  roofs: vertexMaterial(SNOW, null),
};

// Width in metres per road class (see ROAD_CLASS in the bake).
const ROAD_WIDTH = [22, 16, 13, 10, 7, 6];
const ROAD_Y = [0.03, 0.034, 0.032, 0.03, 0.026, 0.028];

const WALL_COLORS = {
  house: ['#f3e3c3', '#efe2cf', '#f2efe6', '#e8d3b5', '#f6eee0'],
  apartments: ['#e4ddd0', '#d9d4c8', '#ece6da', '#d3d6d2', '#e8dccb'],
  industrial: ['#c9cccd', '#bfc3c5', '#d3d0c8', '#b9b6ae'],
  other: ['#ebe0cc', '#e2d6c2', '#f0e8d8'],
  old: ['#f2d6a2', '#e9b9a0', '#f4ecd8', '#e8d0e6', '#cfe3e6', '#f3c9a4', '#f7e6b5'],
  civic: ['#ede6d6', '#e4dccb', '#f2eee4'],
};
const RED_ROOFS = ['#c4553a', '#b84a32', '#cc6142', '#a9452f', '#c95a3c'];
const GREY_ROOFS = ['#8d9196', '#7f8388', '#999da1', '#878275'];
const KINDS = ['house', 'apartments', 'industrial', 'other', 'old', 'civic'];

/** Loads and decodes the geometry file. */
export async function loadGeo(url) {
  const raw = await (await fetch(url)).json();
  const q = raw.q;
  const decode = (arr, from = 0) => {
    const pts = [];
    let x = 0;
    let y = 0;
    for (let i = from; i < arr.length; i += 2) {
      x += arr[i];
      y += arr[i + 1];
      pts.push({ x: x / q, y: y / q });
    }
    return pts;
  };
  return {
    water: raw.water.map((a) => decode(a)),
    rivers: raw.rivers.map((a) => ({ width: a[0], pts: decode(a, 1) })),
    roads: raw.roads.map((a) => ({ cls: a[0], pts: decode(a, 1) })),
    rail: raw.rail.map((a) => decode(a)),
    parks: raw.parks.map((a) => decode(a)),
    woods: raw.woods.map((a) => decode(a)),
    buildings: raw.buildings.map((a) => ({ metres: a[0], kind: KINDS[a[1]], pts: decode(a, 2) })),
    streets: Object.fromEntries(Object.entries(raw.streets || {}).map(([k, list]) => [k, list.map((a) => decode(a, 1))])),
  };
}

const wx = (x) => x - W / 2;
const wz = (y) => y - H / 2;
/** Ground height at a continuous tile coordinate. */
const ground = (x, y) => groundAt(x - 0.5, y - 0.5);
const metresToUnits = (m) => m / TILE_METRES;

/** Deterministic 0..1 from a few numbers (colours and tree jitter don't change between reloads). */
function hash(a, b = 0, c = 0) {
  let h = (Math.round(a * 997) * 374761393 + Math.round(b * 991) * 668265263 + c * 2147483647) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

/** A flat strip along a polyline (streets, rails, rivers) that follows the ground. */
export function ribbon(pts, width, yOffset, out) {
  if (pts.length < 2) return;
  const half = width / 2;
  const left = [];
  const right = [];
  for (let i = 0; i < pts.length; i++) {
    const a = pts[Math.max(0, i - 1)];
    const b = pts[Math.min(pts.length - 1, i + 1)];
    let dx = b.x - a.x;
    let dy = b.y - a.y;
    const len = Math.hypot(dx, dy) || 1;
    dx /= len;
    dy /= len;
    // Mitre at the joints (capped, so sharp turns don't spike).
    let scale = 1;
    if (i > 0 && i < pts.length - 1) {
      const p = pts[i - 1];
      const q = pts[i];
      const l1 = Math.hypot(q.x - p.x, q.y - p.y) || 1;
      const cos = ((q.x - p.x) / l1) * dx + ((q.y - p.y) / l1) * dy;
      scale = Math.min(2, 1 / Math.max(0.5, cos));
    }
    const nx = -dy * half * scale;
    const ny = dx * half * scale;
    const p = pts[i];
    left.push([p.x + nx, p.y + ny]);
    right.push([p.x - nx, p.y - ny]);
  }
  for (let i = 1; i < pts.length; i++) {
    const v = (q) => [wx(q[0]), ground(q[0], q[1]) + yOffset, wz(q[1])];
    const [l0, r0, l1, r1] = [v(left[i - 1]), v(right[i - 1]), v(left[i]), v(right[i])];
    out.push(...l0, ...r0, ...l1, ...l1, ...r0, ...r1);
  }
}

export function meshFrom(positions, mat, { shadows = false } = {}) {
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.computeVertexNormals();
  // Ribbons may be wound either way: make sure they face up.
  const n = geo.attributes.normal;
  const p = geo.attributes.position;
  for (let i = 0; i < n.count; i += 3) {
    if (n.getY(i) >= 0) continue;
    for (const k of [0, 1, 2]) n.setXYZ(i + k, -n.getX(i + k), -n.getY(i + k), -n.getZ(i + k));
    // Swap two vertices so the face is front-facing from above.
    const ax = p.getX(i + 1);
    const ay = p.getY(i + 1);
    const az = p.getZ(i + 1);
    p.setXYZ(i + 1, p.getX(i + 2), p.getY(i + 2), p.getZ(i + 2));
    p.setXYZ(i + 2, ax, ay, az);
  }
  const mesh = new THREE.Mesh(geo, mat);
  mesh.receiveShadow = true;
  mesh.castShadow = shadows;
  return mesh;
}

/** A flat polygon (park, wood, river area) lying on the ground. */
function flatPolygons(rings, mat, y) {
  const parts = [];
  for (const r of rings) {
    if (r.length < 3) continue;
    const shape = new THREE.Shape(r.map((p) => new THREE.Vector2(wx(p.x), wz(p.y))));
    // Shape lies in x/y; rotate it onto the ground (shape y → world z).
    const g = new THREE.ShapeGeometry(shape).rotateX(Math.PI / 2).translate(0, y, 0);
    // rotateX(+π/2) makes the faces point down: flip the index order so they face up.
    const idx = g.index.array;
    for (let i = 0; i < idx.length; i += 3) [idx[i + 1], idx[i + 2]] = [idx[i + 2], idx[i + 1]];
    g.computeVertexNormals();
    parts.push(g.toNonIndexed());
    g.dispose();
  }
  if (!parts.length) return null;
  const mesh = new THREE.Mesh(mergeGeometries(parts), mat);
  for (const g of parts) g.dispose();
  mesh.receiveShadow = true;
  return mesh;
}

function pointInRing(r, x, y) {
  let ins = false;
  for (let i = 0, j = r.length - 1; i < r.length; j = i++) {
    if (r[i].y > y !== r[j].y > y && x < ((r[j].x - r[i].x) * (y - r[i].y)) / (r[j].y - r[i].y) + r[i].x) ins = !ins;
  }
  return ins;
}

/** Trees scattered inside polygons (one instanced mesh per tree part). */
function forest(rings, spacing, salt) {
  const spots = [];
  for (const r of rings) {
    let x0 = Infinity;
    let y0 = Infinity;
    let x1 = -Infinity;
    let y1 = -Infinity;
    for (const p of r) {
      x0 = Math.min(x0, p.x);
      y0 = Math.min(y0, p.y);
      x1 = Math.max(x1, p.x);
      y1 = Math.max(y1, p.y);
    }
    for (let y = y0; y < y1; y += spacing) {
      for (let x = x0; x < x1; x += spacing) {
        const jx = x + (hash(x, y, salt) - 0.5) * spacing;
        const jy = y + (hash(y, x, salt + 1) - 0.5) * spacing;
        if (pointInRing(r, jx, jy)) spots.push({ x: jx, y: jy, s: 0.55 + hash(jx, jy, salt + 2) * 0.45, v: hash(jx, jy, 9) < 0.5 ? 0 : 1 });
      }
    }
  }
  const g = new THREE.Group();
  if (!spots.length) return g;
  // Take the trunk and the lower crown of the ordinary low-poly tree and instance them
  // (the upper crown is left out: woods have tens of thousands of trees).
  const proto = tree(1, 0);
  const proto2 = tree(1, 1);
  for (const [k, part] of proto.children.slice(0, 2).entries()) {
    for (const [variant, src] of [[0, part], [1, proto2.children[k]]]) {
      const mine = spots.filter((s) => s.v === variant);
      if (!mine.length) continue;
      const inst = new THREE.InstancedMesh(src.geometry, src.material, mine.length);
      const m = new THREE.Matrix4();
      const local = new THREE.Matrix4();
      src.updateMatrix();
      mine.forEach((s, i) => {
        const scale = s.s * 0.6;
        m.makeScale(scale, scale, scale).setPosition(wx(s.x), ground(s.x, s.y), wz(s.y));
        local.copy(src.matrix);
        inst.setMatrixAt(i, m.clone().multiply(local));
      });
      inst.castShadow = true;
      inst.receiveShadow = true;
      g.add(inst);
    }
  }
  return g;
}

/** Signed area of a ring in tile units (positive = clockwise on screen, since y grows south). */
function signedArea(r) {
  let s = 0;
  for (let i = 0; i < r.length; i++) {
    const a = r[i];
    const b = r[(i + 1) % r.length];
    s += a.x * b.y - b.x * a.y;
  }
  return s / 2;
}

const tmpColor = new THREE.Color();
function pushColor(out, hex, n, shade = 1) {
  tmpColor.set(hex).multiplyScalar(shade);
  for (let i = 0; i < n; i++) out.push(tmpColor.r, tmpColor.g, tmpColor.b);
}

/**
 * Every building: walls up to its height and a roof (pitched for houses and the old town,
 * flat for blocks, halls and public buildings). Grouped into chunks so the GPU can skip
 * what's off screen.
 */
function buildings(list) {
  const CHUNK = 24;
  const chunks = new Map();
  for (const b of list) {
    let r = b.pts;
    if (r.length < 3) continue;
    if (signedArea(r) < 0) r = r.slice().reverse(); // one winding for every outline
    let cx = 0;
    let cy = 0;
    for (const p of r) {
      cx += p.x;
      cy += p.y;
    }
    cx /= r.length;
    cy /= r.length;
    const key = `${Math.floor(cx / CHUNK)},${Math.floor(cy / CHUNK)}`;
    let c = chunks.get(key);
    if (!c) chunks.set(key, (c = { wall: [], wallColor: [], roof: [], roofColor: [] }));

    const base = Math.min(...r.map((p) => ground(p.x, p.y))) - 0.01;
    const top = base + metresToUnits(b.metres) * HEIGHT_EXAGGERATION;
    const seed = hash(cx, cy, 3);
    const palette = WALL_COLORS[b.kind];
    const wall = palette[Math.floor(seed * palette.length)];
    // Walls: one quad per edge, facing out.
    for (let i = 0; i < r.length; i++) {
      const a = r[i];
      const n = r[(i + 1) % r.length];
      const [ax, az, nx, nz] = [wx(a.x), wz(a.y), wx(n.x), wz(n.y)];
      c.wall.push(ax, base, az, ax, top, az, nx, base, nz, nx, base, nz, ax, top, az, nx, top, nz);
      // Light from the south-east: walls facing it are a little brighter.
      const shade = 0.9 + 0.1 * Math.sign(nz - az + (nx - ax));
      pushColor(c.wallColor, wall, 6, shade);
    }
    // Roof.
    const areaM2 = Math.abs(signedArea(r)) * TILE_METRES * TILE_METRES;
    const pitched = (b.kind === 'house' || b.kind === 'old' || b.kind === 'other') && areaM2 < 900;
    const roofHex = pitched ? RED_ROOFS[Math.floor(hash(cx, cy, 5) * RED_ROOFS.length)] : GREY_ROOFS[Math.floor(hash(cx, cy, 6) * GREY_ROOFS.length)];
    if (pitched) {
      // A hip roof: every edge rises to a ridge point above the middle.
      const apex = top + Math.min(0.12, Math.sqrt(areaM2) / TILE_METRES * 0.45);
      for (let i = 0; i < r.length; i++) {
        const a = r[i];
        const n = r[(i + 1) % r.length];
        c.roof.push(wx(n.x), top, wz(n.y), wx(a.x), top, wz(a.y), wx(cx), apex, wz(cy));
        pushColor(c.roofColor, roofHex, 3, 0.92 + 0.12 * hash(a.x, a.y, 7));
      }
    } else {
      const flat = r.map((p) => new THREE.Vector2(wx(p.x), wz(p.y)));
      for (const [i, j, k] of THREE.ShapeUtils.triangulateShape(flat, [])) {
        for (const v of [i, k, j]) c.roof.push(flat[v].x, top, flat[v].y);
      }
      const tris = c.roof.length / 3 - c.roofColor.length / 3;
      pushColor(c.roofColor, roofHex, tris);
    }
  }
  const g = new THREE.Group();
  for (const c of chunks.values()) {
    for (const [pos, col, mat] of [[c.wall, c.wallColor, MAT.walls], [c.roof, c.roofColor, MAT.roofs]]) {
      if (!pos.length) continue;
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
      geo.computeVertexNormals();
      const mesh = new THREE.Mesh(geo, mat);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      g.add(mesh);
    }
  }
  return g;
}

/** The whole real-geometry layer. */
export function buildGeoLayer(geo) {
  const g = new THREE.Group();
  g.name = 'geo';
  const add = (o) => o && g.add(o);

  add(flatPolygons(geo.woods, MAT.wood, 0.004));
  add(flatPolygons(geo.parks, MAT.park, 0.006));

  // Rivers: the centre line as a ribbon of the river's width, the river areas on top.
  const river = [];
  for (const r of geo.rivers) ribbon(r.pts, metresToUnits(r.width), 0.012, river);
  add(meshFrom(river, MAT.water));
  add(flatPolygons(geo.water, MAT.water, 0.014));

  // Streets, widest first so junctions overlap cleanly.
  for (let cls = 5; cls >= 0; cls--) {
    const pos = [];
    for (const r of geo.roads) if (r.cls === cls) ribbon(r.pts, metresToUnits(ROAD_WIDTH[cls]), ROAD_Y[cls], pos);
    if (pos.length) add(meshFrom(pos, MAT.roads[cls]));
  }

  // Railway: ballast and two rails.
  const bed = [];
  const rails = [];
  for (const r of geo.rail) {
    ribbon(r, metresToUnits(5), 0.036, bed);
    ribbon(r, metresToUnits(2.2), 0.04, rails);
  }
  add(meshFrom(bed, MAT.ballast));
  add(meshFrom(rails, MAT.rail));

  add(forest(geo.woods, 0.42, 1));
  add(forest(geo.parks, 0.75, 2));
  add(buildings(geo.buildings));
  return g;
}
