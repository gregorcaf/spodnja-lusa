// Decoration only (no gameplay): what grows on empty meadows and the hills and mountains
// around the map. Everything is deterministic, so the city looks the same after a reload.

import * as THREE from 'three';
import { material, tree, box, at, gable, cylinder, cone } from './models.js';
import { W, H } from '../game/map.js';

const SNOW = '#f2f5f8';

const S = {
  bush: material('#4a8a3c', '#e9eff2', {}, { autumn: '#9a8a3a', spring: '#5aa246' }),
  flowerA: material('#e8d34a', '#eef2f5', {}, { autumn: '#c99a3a' }),
  flowerB: material('#e46a8a', '#eef2f5', {}, { autumn: '#b5653a' }),
  flowerC: material('#f4f1ea', '#eef2f5'),
  tuft: material('#6fae4a', '#e8eef1', {}, { autumn: '#a7a24a', summer: '#7db84e' }),
  hay: material('#d9b45a', '#eef1f4', {}, { summer: '#e2bf62' }),
  pole: material('#7a5532'),
  crop: material('#7bb84a', '#eef2f5', {}, { summer: '#e0c35a', autumn: '#8a6b45', spring: '#8fca5a' }),
  soil: material('#8a6b4a', '#eef1f4'),
  apple: material('#d23b2f'),
  grape: material('#6b2f6b'),
  lily: material('#4f9a46', '#dde5ea'),
  duck: material('#f4f1ea'),
  beak: material('#e8a33a'),
  wood: material('#8b6a45'),
  woodDark: material('#5e4630'),
  roof: material('#7a3b22', SNOW),
  hill: material('#78a854', '#e6edf1', {}, { autumn: '#9fa652', summer: '#80b04f', spring: '#7fb45a' }),
  hillDark: material('#5f9246', '#dfe7ec', {}, { autumn: '#8c8f45', summer: '#6a9e45' }),
  rock: material('#8f9296', '#c9d0d6'),
  cap: material('#f4f6f8'),
  water: new THREE.MeshLambertMaterial({ color: '#5aa6d6', transparent: true, opacity: 0.85 }),
  reed: material('#6c8f3a', '#dfe6ea', {}, { autumn: '#a8904a' }),
  churchWall: material('#f6f2ea'),
  churchRoof: material('#c26a2e', SNOW),
  hive: ['#d9473a', '#3a7fd9', '#e8c23a', '#4fae5a', '#f4f1ea'].map((c) => material(c)),
};

/** Small deterministic hash of a tile, 0..1. */
export function tileHash(x, y, salt = 0) {
  let h = (x * 374761393 + y * 668265263 + salt * 2147483647) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

// --- Meadow decoration (empty grass tiles) --------------------------------------------

function flowers(r) {
  const g = new THREE.Group();
  const mats = [S.flowerA, S.flowerB, S.flowerC];
  for (let i = 0; i < 6; i++) {
    const a = r(i) * Math.PI * 2;
    const d = 0.1 + r(i + 10) * 0.3;
    g.add(box(0.04, 0.05, 0.04, mats[i % 3], Math.cos(a) * d, 0, Math.sin(a) * d));
  }
  for (let i = 0; i < 3; i++) g.add(cone(0.05, 0.08, S.tuft, 5, 0).translateX(r(i + 20) - 0.5).translateZ(r(i + 30) - 0.5));
  return g;
}

function bushes(r) {
  const g = new THREE.Group();
  for (let i = 0; i < 3; i++) {
    const b = new THREE.Mesh(new THREE.IcosahedronGeometry(0.1 + r(i) * 0.06, 0), S.bush);
    b.position.set((r(i + 5) - 0.5) * 0.6, 0.08, (r(i + 9) - 0.5) * 0.6);
    b.castShadow = true;
    g.add(b);
  }
  return g;
}

function orchard(r) {
  const g = new THREE.Group();
  for (const [x, z] of [[-0.22, -0.2], [0.24, 0.18]]) {
    const t = tree(0.75 + r(x + 3) * 0.2, 1);
    t.position.set(x, 0, z);
    g.add(t);
    g.add(box(0.035, 0.035, 0.035, S.apple, x + 0.08, 0.2, z + 0.08));
  }
  return g;
}

/** Kopica: a haystack around a pole. */
function haystack() {
  const g = new THREE.Group();
  g.add(cone(0.16, 0.34, S.hay, 9, 0));
  g.add(box(0.02, 0.44, 0.02, S.pole));
  return g;
}

/** Njiva: a field with crop rows that change colour with the seasons. */
function field(r) {
  const g = new THREE.Group();
  const soil = box(0.86, 0.015, 0.86, S.soil);
  soil.castShadow = false;
  g.add(soil);
  for (let i = 0; i < 5; i++) {
    const row = box(0.8, 0.05, 0.08, S.crop, 0, 0.01, -0.34 + i * 0.17);
    row.castShadow = false;
    g.add(row);
  }
  g.rotation.y = r(1) < 0.5 ? 0 : Math.PI / 2;
  return g;
}

/** Kozolec: the Slovenian hayrack – posts, slats and a little gable roof. */
export function kozolec(length = 0.8) {
  const g = new THREE.Group();
  const posts = 4;
  for (let i = 0; i < posts; i++) g.add(box(0.035, 0.5, 0.035, S.woodDark, -length / 2 + (i * length) / (posts - 1), 0, 0));
  for (let k = 0; k < 4; k++) g.add(box(length, 0.02, 0.025, S.wood, 0, 0.1 + k * 0.1, 0));
  g.add(box(length * 0.92, 0.07, 0.03, S.hay, 0, 0.14, 0.02)); // hay drying between the slats
  g.add(gable(0.2, 0.1, length + 0.12, S.roof, 0.5).rotateY(Math.PI / 2));
  return g;
}

/**
 * Decoration for an empty meadow tile, or null. Tiles next to a road only get low things
 * (flowers, grass), so building spots still look free.
 */
export function meadowDecor(x, y, nearRoad) {
  const pick = tileHash(x, y);
  const r = (i) => tileHash(x, y, i + 1);
  let obj = null;
  if (nearRoad) {
    if (pick < 0.3) obj = flowers(r);
  } else if (pick < 0.16) obj = orchard(r);
  else if (pick < 0.3) obj = bushes(r);
  else if (pick < 0.4) obj = field(r);
  else if (pick < 0.47) obj = haystack();
  else if (pick < 0.51) obj = kozolec();
  else if (pick < 0.68) obj = flowers(r);
  if (obj) obj.rotation.y += Math.floor(r(7) * 4) * (Math.PI / 2);
  return obj;
}

// --- Hills ---------------------------------------------------------------------------------

/** Height of a hill's surface at distance d from its centre. */
const hillY = (radius, height, d) => height * Math.sqrt(Math.max(0, 1 - (d / radius) ** 2));

function hillMesh(radius, height, mat = S.hill) {
  const m = new THREE.Mesh(new THREE.SphereGeometry(radius, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), mat);
  m.scale.y = height / radius;
  m.receiveShadow = true;
  m.castShadow = true;
  return m;
}

/** A green hill with a small white church on top. */
export function hillChapel() {
  const g = new THREE.Group();
  const h = 1.1;
  g.add(hillMesh(2.6, h));
  const church = new THREE.Group();
  church.add(box(0.36, 0.3, 0.5, S.churchWall, 0, 0, 0.08));
  church.add(at(gable(0.44, 0.24, 0.56, S.churchRoof, 0.3), 0, 0.08));
  church.add(box(0.2, 0.62, 0.2, S.churchWall, 0, 0, -0.24));
  church.add(at(cone(0.17, 0.36, S.churchRoof, 4, 0.62), 0, -0.24));
  church.position.y = h - 0.03;
  church.scale.setScalar(1.25);
  church.rotation.y = Math.PI / 4;
  g.add(church);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + 0.4;
    const d = 1.5 + (i % 2) * 0.5;
    const t = tree(0.85, i);
    t.position.set(Math.cos(a) * d, hillY(2.6, h, d) - 0.04, Math.sin(a) * d);
    g.add(t);
  }
  return g;
}

/**
 * What surrounds Ljubljana: wooded hills to the west (Polhograjci) and south (the edge of the
 * Barje), Šmarna gora to the north-west, and the snowy Kamnik Alps far to the north.
 */
export function mountainRange() {
  const g = new THREE.Group();
  const hw = W / 2;
  const hh = H / 2;
  let seed = 11;
  const rng = () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
  const hill = (x, z, radius, height, trees = 4) => {
    const h = new THREE.Group();
    h.add(hillMesh(radius, height, rng() < 0.5 ? S.hill : S.hillDark));
    for (let k = 0; k < trees; k++) {
      const a = rng() * Math.PI * 2;
      const d = rng() * radius * 0.75;
      const t = tree(1.1 + rng() * 0.7, k);
      t.position.set(Math.cos(a) * d, hillY(radius, height, d) - 0.05, Math.sin(a) * d);
      h.add(t);
    }
    h.position.set(x, -0.05, z);
    g.add(h);
  };
  // Polhograjci: a chain of wooded hills along the west.
  for (let i = 0; i < 9; i++) hill(-hw - 6 - rng() * 6, -hh + (i + 0.5) * (H / 9), 5 + rng() * 3, 2 + rng() * 2.5, 6);
  // Šmarna gora with the church on top, north-west.
  const smarna = hillChapel();
  smarna.scale.set(2.6, 3.2, 2.6);
  smarna.position.set(-hw * 0.45, -0.05, -hh - 9);
  g.add(smarna);
  // Low hills to the north and east, and the Barje plain to the south (a few lone hills).
  for (let i = 0; i < 8; i++) hill(-hw * 0.1 + i * (W / 8), -hh - 6 - rng() * 5, 3 + rng() * 2, 1 + rng());
  for (let i = 0; i < 7; i++) hill(hw + 5 + rng() * 6, -hh + (i + 0.5) * (H / 7), 4 + rng() * 2, 1.5 + rng() * 1.5, 5);
  for (let i = 0; i < 5; i++) hill(-hw + (i + 0.5) * (W / 5), hh + 10 + rng() * 6, 4 + rng() * 3, 1 + rng() * 1.5);
  // The Kamnik Alps: snowy peaks far to the north.
  for (let i = 0; i < 11; i++) {
    const height = 12 + rng() * 9;
    const m = new THREE.Group();
    const body = new THREE.Mesh(new THREE.ConeGeometry(height * 0.7, height, 7), S.rock);
    body.position.y = height / 2;
    const capH = height * 0.35;
    const cap = new THREE.Mesh(new THREE.ConeGeometry(height * 0.7 * 0.35 * 1.03, capH, 7), S.cap);
    cap.position.y = height - capH / 2 + 0.02;
    m.add(body, cap);
    m.position.set(-hw * 0.2 + i * (W * 0.12) + rng() * 4, -0.1, -hh - 30 - rng() * 10);
    m.rotation.y = rng() * Math.PI;
    g.add(m);
  }
  return g;
}
