// Finished city projects as recognisable buildings, fitted to their real plots (w × h tiles,
// centred on the plot, +z is the south side facing the camera), and the street furniture that
// finished street projects leave along the real streets (the tram, a car-free Slovenska).
// Everything is built from primitives and merged per material by the project layer.

import * as THREE from 'three';
import { W, H } from '../game/map.js';
import { material, box, cylinder, cone, gable, tree, at } from './models.js';
import { groundAt } from './coords.js';

const SNOW = '#f2f5f8';
const M = {
  lawn: material('#7cb257', SNOW),
  paving: material('#d8d2c4', SNOW),
  asphalt: material('#6b6f75', '#c9d0d6'),
  stripe: material('#f4f4ef'),
  glass: material('#8fb8cf', null, { emissive: '#14232c' }),
  darkGlass: material('#5e8299', null, { emissive: '#0e1a22' }),
  white: material('#eeece6'),
  concrete: material('#b9b7b0', SNOW),
  roof: material('#8e9499', SNOW),
  brick: material('#a8553c'),
  oldBrick: material('#8f4a35'),
  redRoof: material('#b5523b', SNOW),
  water: material('#4f97c4'),
  sludge: material('#6f8a5a'),
  steel: material('#7d8790'),
  dark: material('#3a3a3a'),
  clock: material('#fbf8ee', null, { emissive: '#2a2820' }),
  sign: material('#c4553a', null, { emissive: '#3a120a' }),
  sand: material('#e3cf9a'),
  play: [material('#e8833a'), material('#3f8fd1'), material('#e0c23a')],
  murals: [material('#e59a8e'), material('#4bb3a8'), material('#f0c04a'), material('#7a64c8')],
  cars: ['#c4553a', '#3f6fb0', '#e8e2d6', '#4a4a4a', '#e0a326'].map((c) => material(c)),
  walls: ['#efe2cf', '#e4ddd0', '#f3e3c3', '#d9e4dd', '#f2d0c4', '#e6d2b5'].map((c) => material(c)),
  balcony: material('#c9c3b6'),
  tramBody: material('#f1efe6'),
  tramBand: material('#2f8f5b'),
  wire: material('#2e2e2e'),
  bench: material('#8a5a33'),
  lamp: material('#fff1a8', null, { emissive: '#8a7a20' }),
};

const cast = (mesh) => {
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
};
const flat = (mesh) => {
  mesh.castShadow = false;
  return mesh;
};
const place = (obj, x, y, z) => {
  obj.position.set(x, y, z);
  return obj;
};

/** A flat pad on the ground (no shadow), w × d, centred at (x, z). */
const pad = (w, d, mat, x = 0, z = 0, y = 0.012) => flat(box(w, 0.012, d, mat, x, y - 0.006, z));

/** A building whose walls alternate between `a` and `b` floor by floor (banded facades). */
function banded(w, h, d, floor, a, b, x = 0, z = 0) {
  const g = new THREE.Group();
  const n = Math.max(1, Math.round(h / floor));
  const fh = h / n;
  for (let i = 0; i < n; i++) {
    g.add(box(w, fh * 0.7, d, a, x, i * fh, z));
    g.add(box(w * 1.015, fh * 0.3, d * 1.015, b, x, i * fh + fh * 0.7, z));
  }
  return g;
}

/** A perimeter block round a green courtyard: outer size w × d, wings `t` deep, `h` high. */
function courtyardBlock(w, d, h, t, wall, roofMat, x = 0, z = 0, trees = 2) {
  const g = new THREE.Group();
  g.add(box(w, h, t, wall, x, 0, z - d / 2 + t / 2), box(w, h, t, wall, x, 0, z + d / 2 - t / 2));
  g.add(box(t, h, d - 2 * t, wall, x - w / 2 + t / 2, 0, z), box(t, h, d - 2 * t, wall, x + w / 2 - t / 2, 0, z));
  for (const [ww, dd, xx, zz] of [
    [w, t, x, z - d / 2 + t / 2],
    [w, t, x, z + d / 2 - t / 2],
    [t, d - 2 * t, x - w / 2 + t / 2, z],
    [t, d - 2 * t, x + w / 2 - t / 2, z],
  ]) g.add(box(ww * 1.02, 0.025, dd * 1.04, roofMat, xx, h, zz));
  g.add(pad(w - 2 * t, d - 2 * t, M.lawn, x, z, 0.016));
  for (let i = 0; i < trees; i++) {
    const tx = x + (trees === 1 ? 0 : (i / (trees - 1) - 0.5) * (w - 2 * t) * 0.5);
    g.add(place(tree(0.4, i), tx, 0, z));
  }
  return g;
}

/** A row of parked cars, `n` of them along x starting at (x, z). */
function parkedCars(n, x, z, seed = 0) {
  const g = new THREE.Group();
  for (let i = 0; i < n; i++) {
    if ((i * 7 + seed) % 5 === 3) continue; // a free space here and there
    const mat = M.cars[(i + seed) % M.cars.length];
    g.add(box(0.09, 0.05, 0.16, mat, x + i * 0.13, 0, z), box(0.07, 0.03, 0.08, M.darkGlass, x + i * 0.13, 0.05, z));
  }
  return g;
}

// ---------------------------------------------------------------------------
// The finished projects

/** Stožice: a shopping centre with a glass front, skylights on the roof and a big parking lot. */
function mall(w, h) {
  const g = new THREE.Group();
  const bw = w * 0.62;
  const bd = h * 0.46;
  const bx = -w * 0.16;
  const bz = -h * 0.2;
  g.add(box(bw, 0.34, bd, M.white, bx, 0, bz));
  g.add(box(bw * 1.01, 0.03, bd * 1.01, M.roof, bx, 0.34, bz));
  // Glass front facing the parking lot, with an entrance canopy and the sign above it.
  g.add(box(bw * 0.7, 0.24, 0.02, M.glass, bx, 0.02, bz + bd / 2 + 0.01));
  g.add(box(bw * 0.3, 0.02, 0.22, M.white, bx, 0.2, bz + bd / 2 + 0.11));
  g.add(box(bw * 0.24, 0.07, 0.02, M.sign, bx, 0.26, bz + bd / 2 + 0.02));
  for (const s of [-1, 1]) g.add(box(0.03, 0.2, 0.03, M.white, bx + s * bw * 0.14, 0, bz + bd / 2 + 0.2));
  // Skylights: glass ridges in rows across the roof.
  for (let i = 0; i < 5; i++) {
    const x = bx - bw * 0.4 + (i * bw * 0.8) / 4;
    g.add(place(cast(new THREE.Mesh(prismGeometry(0.22, 0.08, bd * 0.7), M.glass)), x, 0.37, bz));
  }
  // A smaller wing with a cinema at the east end.
  g.add(box(w * 0.18, 0.46, h * 0.3, M.walls[1], bx + bw / 2 + w * 0.09, 0, bz - h * 0.05));
  g.add(box(w * 0.18, 0.06, 0.02, M.sign, bx + bw / 2 + w * 0.09, 0.36, bz - h * 0.05 + h * 0.15 + 0.01));
  // The parking lot along the south and east, with painted rows, cars, lamps and trees around it.
  const pz = h * 0.3;
  const pd = h * 0.34;
  g.add(pad(w * 0.92, pd, M.asphalt, 0, pz, 0.014));
  for (let r = 0; r < 2; r++) {
    const z = pz - pd * 0.22 + r * pd * 0.44;
    g.add(pad(w * 0.84, 0.012, M.stripe, 0, z, 0.02));
    g.add(parkedCars(Math.floor((w * 0.8) / 0.13), -w * 0.4, z - 0.1, r * 3));
    g.add(parkedCars(Math.floor((w * 0.8) / 0.13), -w * 0.4, z + 0.1, r * 3 + 1));
  }
  for (let i = 0; i < 6; i++) {
    const x = -w * 0.42 + (i * w * 0.84) / 5;
    g.add(box(0.02, 0.22, 0.02, M.dark, x, 0, pz), box(0.06, 0.02, 0.03, M.lamp, x, 0.22, pz));
    g.add(place(tree(0.35, i), x, 0, h / 2 - 0.08));
  }
  for (let i = 0; i < 4; i++) g.add(place(tree(0.4, i + 1), w / 2 - 0.15, 0, -h / 2 + 0.25 + i * 0.4));
  return g;
}

/** Kanal C0: a treatment plant with round clarifier tanks, aeration basins and two digesters. */
function works(w, h) {
  const g = new THREE.Group();
  g.add(pad(w * 0.96, h * 0.92, M.paving, 0, 0, 0.014));
  // Round clarifiers in a row, each with a rotating bridge across it.
  const tanks = 3;
  const r = Math.min(0.34, (w * 0.55) / tanks / 2.2);
  for (let i = 0; i < tanks; i++) {
    const x = -w * 0.42 + r + i * r * 2.3;
    const z = -h * 0.18;
    g.add(place(cast(new THREE.Mesh(new THREE.CylinderGeometry(r, r, 0.08, 20, 1, true), M.concrete)), x, 0.04, z));
    g.add(flat(cylinder(r * 0.96, r * 0.96, 0.01, M.water, 20, 0.055)).translateX(x).translateZ(z));
    g.add(cylinder(0.03, 0.03, 0.1, M.concrete, 8).translateX(x).translateZ(z));
    const bridge = box(r * 2, 0.015, 0.03, M.steel, 0, 0.09, 0);
    bridge.rotation.y = i * 0.9;
    bridge.position.x = x;
    bridge.position.z = z;
    g.add(bridge);
  }
  // Rectangular aeration basins in front, split into lanes.
  for (let i = 0; i < 2; i++) {
    const x = -w * 0.25 + i * w * 0.32;
    const z = h * 0.25;
    g.add(box(w * 0.28, 0.06, h * 0.28, M.concrete, x, 0, z));
    g.add(flat(box(w * 0.26, 0.01, h * 0.26, M.sludge, x, 0.055, z)));
    for (let l = 1; l < 3; l++) g.add(box(0.015, 0.075, h * 0.27, M.concrete, x - w * 0.14 + (l * w * 0.28) / 3, 0, z));
  }
  // Egg-shaped digesters, a control building and a pipe bridge between them.
  for (const s of [0, 1]) {
    const egg = cast(new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 10), M.white));
    egg.scale.y = 1.6;
    g.add(place(egg, w * 0.3 + s * 0.3, 0.26, -h * 0.2));
    g.add(cylinder(0.08, 0.1, 0.06, M.concrete, 10).translateX(w * 0.3 + s * 0.3).translateZ(-h * 0.2));
  }
  g.add(box(w * 0.18, 0.2, h * 0.22, M.walls[3], w * 0.36, 0, h * 0.25), box(w * 0.19, 0.02, h * 0.23, M.roof, w * 0.36, 0.2, h * 0.25));
  g.add(box(0.02, 0.02, h * 0.36, M.steel, w * 0.3, 0.2, h * 0.02));
  return g;
}

/** The new station: a glass barrel vault over the platforms, a hall in front and a clock tower. */
function station(w, h) {
  const g = new THREE.Group();
  const len = w * 0.82;
  const r = Math.min(0.42, h * 0.3);
  const vz = -h * 0.1;
  // Platforms under the vault.
  for (let i = 0; i < 3; i++) g.add(pad(len, 0.06, M.concrete, -w * 0.04, vz - r * 0.6 + i * r * 0.6, 0.03));
  const vault = new THREE.CylinderGeometry(r, r, len, 18, 1, true, 0, Math.PI);
  vault.rotateZ(Math.PI / 2);
  g.add(place(cast(new THREE.Mesh(vault, M.glass)), -w * 0.04, 0.06, vz));
  // White ribs across the vault.
  const ribs = Math.max(4, Math.round(len / 0.45));
  for (let i = 0; i <= ribs; i++) {
    const rib = new THREE.TorusGeometry(r + 0.01, 0.012, 4, 18, Math.PI);
    rib.rotateY(Math.PI / 2);
    g.add(place(cast(new THREE.Mesh(rib, M.white)), -w * 0.04 - len / 2 + (i * len) / ribs, 0.06, vz));
  }
  g.add(box(len, 0.06, 0.03, M.white, -w * 0.04, 0, vz - r), box(len, 0.06, 0.03, M.white, -w * 0.04, 0, vz + r));
  // The station hall on the city side, with a glass front.
  const hz = h * 0.32;
  g.add(box(w * 0.42, 0.3, h * 0.26, M.white, 0, 0, hz));
  g.add(box(w * 0.38, 0.2, 0.02, M.glass, 0, 0.04, hz + h * 0.13 + 0.01));
  g.add(box(w * 0.44, 0.03, h * 0.28, M.roof, 0, 0.3, hz));
  // Clock tower at the west corner of the hall.
  const tx = -w * 0.26;
  g.add(box(0.18, 0.9, 0.18, M.white, tx, 0, hz));
  g.add(box(0.2, 0.04, 0.2, M.roof, tx, 0.9, hz), at(cone(0.15, 0.16, M.roof, 4, 0.94), tx, hz));
  for (const [dx, dz, ry] of [[0, 0.092, 0], [0.092, 0, Math.PI / 2]]) {
    const face = new THREE.CylinderGeometry(0.065, 0.065, 0.01, 16);
    face.rotateX(Math.PI / 2);
    const m = place(cast(new THREE.Mesh(face, M.clock)), tx + dx, 0.75, hz + dz);
    m.rotation.y = ry;
    g.add(m, place(box(0.008, 0.045, 0.006, M.dark), tx + dx * 1.07, 0.75, hz + dz * 1.07));
  }
  // A forecourt with a bus shelter and a bike rack.
  g.add(pad(w * 0.5, h * 0.1, M.paving, w * 0.1, h * 0.43, 0.016));
  g.add(box(0.4, 0.015, 0.1, M.glass, w * 0.3, 0.14, h * 0.43), box(0.02, 0.14, 0.02, M.dark, w * 0.3 - 0.18, 0, h * 0.43), box(0.02, 0.14, 0.02, M.dark, w * 0.3 + 0.18, 0, h * 0.43));
  return g;
}

const prismCache = new Map();
/** A triangular prism lying along z: base `w` (x), height `h`, length `len`. */
function prismGeometry(w, h, len) {
  const key = `${w}|${h}|${len}`;
  if (!prismCache.has(key)) {
    const shape = new THREE.Shape();
    shape.moveTo(-w / 2, 0);
    shape.lineTo(w / 2, 0);
    shape.lineTo(0, h);
    shape.closePath();
    const geo = new THREE.ExtrudeGeometry(shape, { depth: len, bevelEnabled: false });
    geo.translate(0, 0, -len / 2);
    prismCache.set(key, geo);
  }
  return prismCache.get(key);
}

const sawCache = new Map();
/** One tooth of a sawtooth roof along z: a slope rising over `w` (x) to height `h`, steep side at +x. */
function toothGeometry(w, h, len) {
  const key = `${w}|${h}|${len}`;
  if (!sawCache.has(key)) {
    const shape = new THREE.Shape();
    shape.moveTo(-w / 2, 0);
    shape.lineTo(w / 2, 0);
    shape.lineTo(w / 2, h);
    shape.closePath();
    const geo = new THREE.ExtrudeGeometry(shape, { depth: len, bevelEnabled: false });
    geo.translate(0, 0, -len / 2);
    sawCache.set(key, geo);
  }
  return sawCache.get(key);
}

/** Rog: the old brick factory hall with a sawtooth roof round an atrium, its chimney and murals. */
function culture(w, h) {
  const g = new THREE.Group();
  const hw = w * 0.84;
  const hd = h * 0.78;
  const wall = 0.3;
  const t = Math.min(0.32, hd * 0.3);
  // A U of brick wings with an open atrium facing south.
  g.add(box(hw, wall, t, M.brick, 0, 0, -hd / 2 + t / 2));
  for (const s of [-1, 1]) g.add(box(t, wall, hd - t, M.brick, s * (hw / 2 - t / 2), 0, t / 2));
  // Sawtooth roof over the back wing, the glass in every steep side facing north-east light.
  const teeth = Math.max(3, Math.round(hw / 0.22));
  const tw = hw / teeth;
  for (let i = 0; i < teeth; i++) {
    const x = -hw / 2 + tw * (i + 0.5);
    g.add(place(cast(new THREE.Mesh(toothGeometry(tw, 0.1, t), M.roof)), x, wall, -hd / 2 + t / 2));
    g.add(box(0.008, 0.09, t * 0.9, M.glass, x + tw / 2 + 0.005, wall, -hd / 2 + t / 2));
  }
  for (const s of [-1, 1]) g.add(box(t * 1.02, 0.025, (hd - t) * 1.01, M.roof, s * (hw / 2 - t / 2), wall, t / 2));
  // The atrium: paving, a glass roof and a few tables.
  g.add(pad(hw - 2 * t, hd - t, M.paving, 0, t / 2, 0.016));
  g.add(box(hw - 2 * t, 0.012, (hd - t) * 0.6, M.glass, 0, wall * 0.9, -hd * 0.05));
  for (let i = 0; i < 3; i++) g.add(cylinder(0.03, 0.03, 0.05, M.white, 8).translateX(-0.15 + i * 0.15).translateZ(hd * 0.25));
  // Murals on the street side of both wings.
  for (const s of [-1, 1]) {
    for (let i = 0; i < 2; i++) {
      g.add(box(t * 0.4, wall * 0.55, 0.012, M.murals[(i + (s > 0 ? 2 : 0)) % M.murals.length], s * (hw / 2 - t / 2) + (i - 0.5) * t * 0.45, 0.06, hd / 2 + 0.006));
    }
    g.add(box(0.012, wall * 0.6, (hd - t) * 0.5, M.murals[s > 0 ? 1 : 3], s * (hw / 2 + 0.006), 0.05, t / 2));
  }
  // The old chimney, banded at the top.
  const cx = hw / 2 + Math.min(0.06, (w - hw) / 2 - 0.02);
  const cz = -hd / 2 + 0.05;
  g.add(cylinder(0.04, 0.06, 0.85, M.oldBrick, 10).translateX(cx).translateZ(cz));
  g.add(cylinder(0.045, 0.045, 0.04, M.white, 10, 0.68).translateX(cx).translateZ(cz));
  return g;
}

/** Kolizej: two glass towers with white floor bands on a shared podium. */
function towers(w, h) {
  const g = new THREE.Group();
  g.add(box(w * 0.86, 0.16, h * 0.62, M.white, 0, 0, 0));
  g.add(box(w * 0.82, 0.1, 0.02, M.glass, 0, 0.02, h * 0.31 + 0.01));
  g.add(pad(w * 0.92, h * 0.2, M.paving, 0, h * 0.4, 0.016));
  const tw = w * 0.27;
  const td = h * 0.4;
  for (const [s, tall] of [[-1, 1.75], [1, 1.95]]) {
    const x = s * w * 0.22;
    const tower = banded(tw, tall, td, 0.11, M.glass, M.white, x, 0);
    tower.position.y = 0.16;
    g.add(tower);
    g.add(box(tw * 0.6, 0.06, td * 0.5, M.roof, x, 0.16 + tall, 0), box(0.015, 0.14, 0.015, M.dark, x + tw * 0.2, 0.22 + tall, 0));
  }
  for (const s of [-1, 1]) g.add(place(tree(0.35, s > 0 ? 1 : 2), s * w * 0.42, 0, h * 0.42));
  return g;
}

/** Tobačna: new courtyard blocks round the old factory hall, which keeps its chimney. */
function tobacna(w, h) {
  const g = new THREE.Group();
  const bw = w * 0.5;
  g.add(courtyardBlock(bw, h * 0.6, 0.55, 0.2, M.walls[0], M.roof, -w * 0.22, -h * 0.17, 1));
  g.add(courtyardBlock(w * 0.36, h * 0.42, 0.45, 0.17, M.walls[4], M.roof, w * 0.26, -h * 0.24, 1));
  // The old factory hall at the front, brick with a red pitched roof.
  const fx = w * 0.12;
  const fz = h * 0.32;
  g.add(box(w * 0.55, 0.24, h * 0.22, M.oldBrick, fx, 0, fz));
  const r = gable(h * 0.24, 0.12, w * 0.57, M.redRoof, 0.24);
  r.rotation.y = Math.PI / 2;
  r.position.x = fx;
  r.position.z = fz;
  g.add(r);
  for (let i = 0; i < 5; i++) g.add(box(0.05, 0.08, 0.01, M.glass, fx - w * 0.22 + i * w * 0.11, 0.09, fz + h * 0.11 + 0.006));
  // The chimney stays, the city's beloved landmark.
  const cx = -w * 0.38;
  const cz = h * 0.33;
  g.add(cylinder(0.04, 0.065, 1.05, M.oldBrick, 10).translateX(cx).translateZ(cz));
  g.add(cylinder(0.046, 0.046, 0.05, M.white, 10, 0.85).translateX(cx).translateZ(cz));
  g.add(place(tree(0.4, 1), -w * 0.42, 0, -h * 0.42));
  return g;
}

/** Šmartinsko partnerstvo: a new quarter of courtyard blocks of mixed heights with a park between them. */
function flats(w, h) {
  const g = new THREE.Group();
  const cols = Math.max(2, Math.round(w / 1.4));
  const rows = Math.max(1, Math.round(h / 1.6));
  const cw = w / cols;
  const rd = h / rows;
  let k = 0;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++, k++) {
      const x = -w / 2 + (c + 0.5) * cw;
      const z = -h / 2 + (r + 0.5) * rd;
      if (k === Math.floor((rows * cols) / 2)) {
        // One plot stays a park with paths and a pond.
        g.add(pad(cw * 0.85, rd * 0.8, M.lawn, x, z, 0.016));
        g.add(pad(cw * 0.85, 0.05, M.paving, x, z, 0.02), pad(0.05, rd * 0.8, M.paving, x, z, 0.02));
        g.add(flat(cylinder(0.14, 0.14, 0.01, M.water, 14, 0.02)).translateX(x + cw * 0.2).translateZ(z + rd * 0.2));
        for (let i = 0; i < 4; i++) g.add(place(tree(0.45, i), x + (i % 2 ? 1 : -1) * cw * 0.25, 0, z + (i < 2 ? -1 : 1) * rd * 0.25));
        continue;
      }
      const tall = 0.45 + ((r * 3 + c * 5) % 4) * 0.12;
      g.add(courtyardBlock(cw * 0.78, rd * 0.75, tall, 0.17, M.walls[k % M.walls.length], M.roof, x, z, 2));
      // A taller corner tower on some blocks.
      if ((r + c) % 2 === 0) g.add(box(0.2, tall + 0.35, 0.2, M.walls[(k + 2) % M.walls.length], x + cw * 0.29, 0, z - rd * 0.27), box(0.21, 0.025, 0.21, M.roof, x + cw * 0.29, tall + 0.35, z - rd * 0.27));
    }
  }
  return g;
}

/** Non-profit housing: long slab blocks with balcony bands, and a playground between them. */
function social(w, h) {
  const g = new THREE.Group();
  const rows = Math.max(2, Math.round(h / 1.1));
  const rd = h / rows;
  for (let r = 0; r < rows; r++) {
    const z = -h / 2 + (r + 0.5) * rd;
    const mid = r === Math.floor(rows / 2);
    const len = mid ? w * 0.36 : w * 0.84;
    for (const s of mid ? [-1, 1] : [0]) {
      const x = s * w * 0.27;
      const tall = 0.5 + (r % 2) * 0.12;
      g.add(banded(len, tall, 0.22, 0.1, M.walls[(r + (s > 0 ? 3 : 0)) % M.walls.length], M.balcony, x, z - rd * 0.15));
      g.add(box(len * 1.02, 0.03, 0.24, M.roof, x, tall, z - rd * 0.15));
      for (let i = 0; i < 3; i++) g.add(box(0.06, 0.04, 0.24, M.roof, x - len * 0.33 + i * len * 0.33, tall + 0.03, z - rd * 0.15));
    }
    if (mid) {
      // The playground between the middle slabs: sand, a slide, swings and a climbing frame.
      g.add(pad(w * 0.16, rd * 0.55, M.sand, 0, z, 0.016));
      g.add(box(0.05, 0.16, 0.05, M.play[0], -0.12, 0, z - 0.08), box(0.22, 0.02, 0.06, M.play[0], -0.02, 0.08, z - 0.08));
      for (const x of [0.06, 0.2]) g.add(box(0.02, 0.18, 0.02, M.dark, x, 0, z + 0.1));
      g.add(box(0.16, 0.02, 0.02, M.play[1], 0.13, 0.18, z + 0.1));
      g.add(box(0.12, 0.12, 0.12, M.play[2], -0.12, 0, z + 0.12));
    } else {
      for (let i = 0; i < 5; i++) g.add(place(tree(0.38, i + r), -w * 0.4 + i * w * 0.2, 0, z + rd * 0.28));
    }
  }
  return g;
}

const MODELS = { mall, works, station, culture, towers, tobacna, flats, social };

/** The finished project, filling its plot (w × h tiles). Unknown visuals get the courtyard quarter. */
export function finishedProject(visual, w, h) {
  const g = new THREE.Group();
  g.add(pad(w, h, M.lawn, 0, 0, 0.008));
  g.add((MODELS[visual] || flats)(w, h));
  return g;
}

// ---------------------------------------------------------------------------
// Along the finished streets

/**
 * Points every `step` tiles along the street's polylines, with their direction. A street is many
 * OSM pieces (both carriageways, links), so a point too close to one already taken is skipped.
 */
export function streetPoints(polylines, step, minGap = step * 0.7) {
  const out = [];
  const cell = Math.max(minGap, 0.01);
  const grid = new Map();
  const key = (x, y) => `${Math.floor(x / cell)},${Math.floor(y / cell)}`;
  const near = (x, y) => {
    const cx = Math.floor(x / cell);
    const cy = Math.floor(y / cell);
    for (let i = -1; i <= 1; i++) {
      for (let j = -1; j <= 1; j++) {
        for (const p of grid.get(`${cx + i},${cy + j}`) || []) if (Math.hypot(p.x - x, p.y - y) < minGap) return true;
      }
    }
    return false;
  };
  for (const pts of polylines) {
    let left = step / 2;
    for (let i = 1; i < pts.length; i++) {
      const a = pts[i - 1];
      const b = pts[i];
      const len = Math.hypot(b.x - a.x, b.y - a.y);
      if (!len) continue;
      const dx = (b.x - a.x) / len;
      const dy = (b.y - a.y) / len;
      let t = left;
      while (t <= len) {
        const x = a.x + dx * t;
        const y = a.y + dy * t;
        if (!near(x, y)) {
          const p = { x, y, dx, dy };
          out.push(p);
          const k = key(x, y);
          if (!grid.has(k)) grid.set(k, []);
          grid.get(k).push(p);
        }
        t += step;
      }
      left = t - len;
    }
  }
  return out;
}

/**
 * Puts `obj` on a street point (geometry units), turned so its x axis runs along the street;
 * `side` shifts it across the street. The object keeps its own offsets inside a wrapper.
 */
function onStreet(obj, p, side = 0) {
  const x = p.x - p.dy * side;
  const y = p.y + p.dx * side;
  const g = new THREE.Group();
  g.add(obj);
  g.position.set(x - W / 2, groundAt(x - 0.5, y - 0.5), y - H / 2);
  g.rotation.y = Math.atan2(-p.dy, p.dx);
  return g;
}

const TRAM = { pole: 0.55, stop: 3.2, trams: 4, wireY: 0.2, poleSide: 0.09 };

/** A two-section tram along x, cream with a green band. */
function tram() {
  const g = new THREE.Group();
  for (const s of [-1, 1]) {
    g.add(box(0.26, 0.08, 0.08, M.tramBody, s * 0.14, 0.015, 0));
    g.add(box(0.26, 0.025, 0.082, M.tramBand, s * 0.14, 0.03, 0));
    g.add(box(0.24, 0.025, 0.083, M.darkGlass, s * 0.14, 0.06, 0));
  }
  g.add(box(0.03, 0.03, 0.01, M.dark, 0, 0.095, 0), box(0.002, 0.1, 0.002, M.dark, 0.05, 0.095, 0));
  return g;
}

/** A tram stop: a platform, a glass shelter and a sign. */
function tramStop(side) {
  const g = new THREE.Group();
  g.add(flat(box(0.5, 0.02, 0.06, M.concrete, 0, 0, side)));
  g.add(box(0.2, 0.01, 0.05, M.glass, 0, 0.1, side), box(0.2, 0.09, 0.008, M.glass, 0, 0.01, side + Math.sign(side) * 0.025));
  g.add(box(0.008, 0.14, 0.008, M.dark, 0.17, 0, side), box(0.04, 0.03, 0.008, M.tramBand, 0.17, 0.13, side));
  return g;
}

/**
 * The street furniture a finished street project leaves: for the tram poles, overhead wire, stops
 * and trams; for a car-free Slovenska trees, benches and lamps on both sides. Returns a group;
 * the overhead wire is added as ribbon positions to `overlays.wire` (drawn with FURNITURE_MATERIALS).
 */
export function streetFurniture(overlay, polylines, ribbon, overlays) {
  const g = new THREE.Group();
  if (overlay === 'tram') {
    for (const p of streetPoints(polylines, TRAM.pole)) {
      g.add(onStreet(box(0.012, TRAM.wireY + 0.02, 0.012, M.wire), p, TRAM.poleSide));
      g.add(onStreet(box(0.012, 0.008, TRAM.poleSide, M.wire, 0, TRAM.wireY, TRAM.poleSide / 2), p, 0));
    }
    if (ribbon && overlays) {
      overlays.wire ??= [];
      for (const pts of polylines) ribbon(pts, 0.006, TRAM.wireY, overlays.wire);
    }
    const stops = streetPoints(polylines, TRAM.stop);
    for (const [i, p] of stops.entries()) {
      g.add(onStreet(tramStop(-0.08), p));
      if (i % Math.max(1, Math.floor(stops.length / TRAM.trams)) === 1) g.add(onStreet(tram(), p, 0.01));
    }
  } else if (overlay === 'pedestrian') {
    for (const [i, p] of streetPoints(polylines, 0.32).entries()) {
      for (const s of [-1, 1]) g.add(onStreet(tree(0.3, i + (s > 0 ? 1 : 0)), p, s * 0.09));
      if (i % 2) for (const s of [-1, 1]) g.add(onStreet(box(0.08, 0.025, 0.025, M.bench, 0.12, 0.015, 0), p, s * 0.06));
      else g.add(onStreet(box(0.01, 0.16, 0.01, M.dark, 0.14, 0, 0), p), onStreet(box(0.03, 0.02, 0.03, M.lamp, 0.14, 0.16, 0), p));
    }
  }
  return g;
}

/** Materials for overlays this module adds (keys used in `overlays`). */
export const FURNITURE_MATERIALS = { wire: M.wire };
