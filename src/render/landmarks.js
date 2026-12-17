// Ljubljana's landmarks, low-poly and a little exaggerated so they read from far away.
// Each model is centred on its footprint (w × h tiles) at ground level; bridges sit on the
// river tile and span it from bank to bank.

import * as THREE from 'three';
import { material, box, gable, cylinder, cone, tree } from './models.js';

const SNOW = '#f2f5f8';

const L = {
  stone: material('#e6e0d2', '#f1f3f5'),
  stoneDark: material('#b9b2a2'),
  castleWall: material('#d8d0bd'),
  castleRoof: material('#8a5a3c', SNOW),
  flag: material('#2c6fbf'),
  flagGreen: material('#3c9a4a'),
  funicular: material('#d8262e'),
  white: material('#f4f2ec'),
  pink: material('#e59a8e'),
  pinkDark: material('#c97a70'),
  bronze: material('#7a6a3c', null, { emissive: '#1a1505' }),
  dragon: material('#4f8a5a'),
  tower: material('#efe8d8'),
  towerTop: material('#c9c1aa'),
  brick: material('#a8553c'),
  greenDome: material('#5fa38a', SNOW),
  colonnade: material('#ece5d4'),
  marketRoof: material('#a24a32', SNOW),
  parliament: material('#cfc8b6'),
  tivoli: material('#f3efe3'),
  tivoliRoof: material('#7c5a48', SNOW),
  stadium: material('#dfe3e6'),
  pitch: material('#4c9a48', '#e8eef1'),
  arena: material('#c8ccd2'),
  station: material('#c9b48c'),
  platform: material('#a7a39b'),
  glass: material('#8fb8cf', null, { emissive: '#14232c' }),
  rogWall: material('#9c6a52'),
  rogRoof: material('#5b5f66', SNOW),
  graffiti: material('#d14b8f'),
  crane: material('#e0a326'),
  mallWall: material('#d0d4d8'),
  mallSign: material('#e2402e', null, { emissive: '#3a0a05' }),
  parking: material('#6b6f74', '#c9d0d6'),
  zale: material('#ece6d8'),
  grave: material('#8f9296'),
  cypress: material('#2f5a34', '#e3eaee'),
  lawn: material('#6faa4c', '#eef2f5', {}, { autumn: '#a5ad55' }),
  water: new THREE.MeshLambertMaterial({ color: '#4f93c4', transparent: true, opacity: 0.88, flatShading: true }),
  orange: material('#e8a33a'),
  cdWall: material('#9aa0a6'),
  metWall: material('#6f6a66', '#e8edf0'),
  metPaint: [material('#e04b8a'), material('#2fa7c9'), material('#f2c230'), material('#6cc04a'), material('#9a5ad6')],
};

const at = (o, x, z, y = 0) => {
  o.position.x += x;
  o.position.z += z;
  o.position.y += y;
  return o;
};

/** Ljubljanski grad: walls on the hill, a square tower with the flag, the funicular. */
function grad() {
  const g = new THREE.Group();
  // Courtyard walls around a 1.6 × 1.6 area.
  for (const [w, d, x, z] of [[1.6, 0.12, 0, -0.8], [1.6, 0.12, 0, 0.8], [0.12, 1.6, -0.8, 0], [0.12, 1.6, 0.8, 0]]) g.add(box(w, 0.32, d, L.castleWall, x, 0, z));
  g.add(box(0.7, 0.4, 0.35, L.castleWall, -0.35, 0, -0.5));
  g.add(at(gable(0.74, 0.18, 0.39, L.castleRoof, 0.4), -0.35, -0.5));
  g.add(box(0.35, 0.4, 0.7, L.castleWall, 0.5, 0, 0.3));
  g.add(at(gable(0.39, 0.16, 0.74, L.castleRoof, 0.4), 0.5, 0.3));
  // The lookout tower with the flag.
  g.add(box(0.28, 0.95, 0.28, L.castleWall, 0.55, 0, -0.55));
  for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) g.add(box(0.07, 0.08, 0.07, L.castleWall, 0.55 + x * 0.11, 0.95, -0.55 + z * 0.11));
  g.add(cylinder(0.012, 0.012, 0.45, L.stoneDark, 5, 1.0).translateX(0.55).translateZ(-0.55));
  g.add(box(0.2, 0.1, 0.01, L.flagGreen, 0.65, 1.32, -0.55));
  // Round corner bastions.
  for (const [x, z] of [[-0.8, 0.8], [-0.8, -0.8], [0.8, 0.8]]) g.add(cylinder(0.16, 0.18, 0.42, L.castleWall, 10).translateX(x).translateZ(z));
  // The funicular: a red line down the slope towards the old town.
  const track = box(0.04, 0.03, 1.6, L.stoneDark, -0.9, -0.6, 1.2);
  track.rotation.x = -0.55;
  g.add(track);
  g.add(box(0.1, 0.08, 0.14, L.funicular, -0.9, -0.35, 0.95));
  return g;
}

/** Tromostovje: three white bridges fanning out over the river. */
function tromostovje() {
  const g = new THREE.Group();
  for (const angle of [-0.38, 0, 0.38]) {
    const b = new THREE.Group();
    b.add(box(0.22, 0.05, 1.15, L.white, 0, 0.02, 0));
    for (const s of [-1, 1]) {
      b.add(box(0.02, 0.07, 1.15, L.white, s * 0.11, 0.07, 0));
      for (let k = -0.5; k <= 0.51; k += 0.125) b.add(box(0.025, 0.06, 0.025, L.white, s * 0.11, 0.07, k));
    }
    b.rotation.y = angle;
    g.add(b);
  }
  return g;
}

/** Prešernov trg with the pink Franciscan church and the poet's statue. */
function presernov() {
  const g = new THREE.Group();
  const square = box(0.96, 0.02, 0.96, L.stone);
  square.castShadow = false;
  g.add(square);
  g.add(box(0.46, 0.42, 0.34, L.pink, 0, 0, -0.26));
  g.add(at(gable(0.5, 0.14, 0.38, L.castleRoof, 0.42), 0, -0.26));
  g.add(box(0.5, 0.56, 0.06, L.pinkDark, 0, 0, -0.07)); // the façade
  g.add(cone(0.1, 0.12, L.pinkDark, 4, 0.56).translateZ(-0.07));
  g.add(box(0.12, 0.05, 0.12, L.stoneDark, 0.18, 0.02, 0.25));
  g.add(cylinder(0.025, 0.03, 0.16, L.bronze, 6, 0.07).translateX(0.18).translateZ(0.25));
  return g;
}

/** Zmajski most: a bridge with four green dragons on the corners. */
function zmajski() {
  const g = new THREE.Group();
  g.add(box(0.5, 0.06, 1.1, L.stone, 0, 0.02, 0));
  for (const s of [-1, 1]) g.add(box(0.03, 0.08, 1.1, L.stone, s * 0.25, 0.08, 0));
  for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
    const d = new THREE.Group();
    d.add(box(0.1, 0.1, 0.1, L.stoneDark, 0, 0.08, 0));
    d.add(box(0.07, 0.08, 0.12, L.dragon, 0, 0.18, 0));
    d.add(cone(0.04, 0.09, L.dragon, 4, 0.26).translateZ(-0.03));
    const wing = box(0.16, 0.02, 0.06, L.dragon, 0, 0.24, 0.02);
    wing.rotation.z = 0.5;
    d.add(wing);
    d.position.set(x * 0.25, 0, z * 0.5);
    g.add(d);
  }
  return g;
}

/** Nebotičnik: the tall pale tower with a stepped top. */
function neboticnik() {
  const g = new THREE.Group();
  g.add(box(0.5, 0.35, 0.5, L.tower));
  g.add(box(0.4, 1.45, 0.4, L.tower, 0, 0.35));
  for (let k = 0.5; k < 1.75; k += 0.14) g.add(box(0.41, 0.02, 0.41, L.glass, 0, k));
  g.add(box(0.32, 0.12, 0.32, L.towerTop, 0, 1.8));
  g.add(box(0.22, 0.1, 0.22, L.towerTop, 0, 1.92));
  g.add(cylinder(0.015, 0.015, 0.2, L.stoneDark, 5, 2.02));
  return g;
}

/** NUK: Plečnik's library, a block of brick with stone dots. */
function nuk() {
  const g = new THREE.Group();
  g.add(box(0.82, 0.5, 0.7, L.brick));
  for (let i = 0; i < 18; i++) g.add(box(0.05, 0.04, 0.02, L.stone, -0.36 + (i % 6) * 0.14, 0.08 + Math.floor(i / 6) * 0.14, 0.355));
  g.add(box(0.84, 0.04, 0.72, L.stoneDark, 0, 0.5));
  g.add(box(0.5, 0.2, 0.02, L.glass, 0, 0.2, -0.355));
  return g;
}

/** Stolnica: the cathedral with a green dome and two towers. */
function stolnica() {
  const g = new THREE.Group();
  g.add(box(0.4, 0.4, 0.72, L.white, 0, 0, 0.05));
  g.add(at(gable(0.44, 0.14, 0.76, L.greenDome, 0.4), 0, 0.05));
  const dome = new THREE.Mesh(new THREE.SphereGeometry(0.17, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), L.greenDome);
  dome.position.set(0, 0.52, 0.18);
  dome.castShadow = true;
  g.add(dome, cylinder(0.12, 0.12, 0.12, L.white, 10, 0.4).translateZ(0.18));
  for (const s of [-1, 1]) {
    g.add(box(0.14, 0.72, 0.14, L.white, s * 0.16, 0, -0.3));
    g.add(cone(0.1, 0.22, L.greenDome, 8, 0.72).translateX(s * 0.16).translateZ(-0.3));
  }
  return g;
}

/** Plečnik's market: a long colonnade along the river. */
function trznica() {
  const g = new THREE.Group();
  g.add(box(0.94, 0.26, 0.24, L.colonnade, 0, 0, 0.3));
  for (let k = -0.42; k <= 0.43; k += 0.12) g.add(cylinder(0.025, 0.025, 0.26, L.white, 6).translateX(k).translateZ(0.12));
  g.add(box(0.96, 0.04, 0.46, L.colonnade, 0, 0.26, 0.2));
  g.add(at(gable(0.98, 0.1, 0.24, L.marketRoof, 0.3), 0, 0.3));
  for (let i = 0; i < 4; i++) g.add(box(0.14, 0.1, 0.12, i % 2 ? L.orange : L.white, -0.35 + i * 0.23, 0, -0.25));
  return g;
}

/** The parliament: a square block with the sculpted entrance. */
function parlament() {
  const g = new THREE.Group();
  g.add(box(0.82, 0.5, 0.82, L.parliament));
  g.add(box(0.84, 0.04, 0.84, L.stoneDark, 0, 0.5));
  for (let i = 0; i < 4; i++) g.add(box(0.06, 0.34, 0.05, L.bronze, -0.18 + i * 0.12, 0.02, 0.42));
  for (let r = 0; r < 3; r++) for (let c = 0; c < 5; c++) g.add(box(0.08, 0.06, 0.02, L.glass, -0.3 + c * 0.15, 0.12 + r * 0.13, -0.415));
  return g;
}

/** Tivoli: a small white mansion at the end of the promenade. */
function tivoli() {
  const g = new THREE.Group();
  const lawn = box(0.96, 0.015, 0.96, L.lawn);
  lawn.castShadow = false;
  g.add(lawn);
  g.add(box(0.5, 0.3, 0.34, L.tivoli, 0, 0, -0.15));
  g.add(at(gable(0.54, 0.14, 0.38, L.tivoliRoof, 0.3), 0, -0.15));
  for (const s of [-1, 1]) g.add(cone(0.06, 0.2, L.tivoliRoof, 6, 0.3).translateX(s * 0.24).translateZ(-0.32));
  g.add(box(0.14, 0.015, 0.5, L.stone, 0, 0.01, 0.24)); // the promenade
  for (const s of [-1, 1]) g.add(tree(0.55, s + 2).translateX(s * 0.25).translateZ(0.25));
  return g;
}

/** Stožice: the stadium bowl and the round arena next to it. */
function stozice() {
  const g = new THREE.Group();
  const stadium = new THREE.Group();
  stadium.add(box(1.5, 0.02, 1.0, L.pitch, 0, 0.01, 0));
  for (const [w, d, x, z] of [[1.9, 0.3, 0, -0.65], [1.9, 0.3, 0, 0.65], [0.3, 1.0, -0.9, 0], [0.3, 1.0, 0.9, 0]]) {
    const stand = box(w, 0.28, d, L.stadium, x, 0, z);
    stadium.add(stand);
  }
  stadium.position.set(-0.4, 0, -0.5);
  g.add(stadium);
  const arena = cylinder(0.62, 0.7, 0.36, L.arena, 18);
  arena.position.set(0.7, 0, 0.75);
  const roof = new THREE.Mesh(new THREE.SphereGeometry(0.62, 18, 6, 0, Math.PI * 2, 0, Math.PI / 3), L.stadium);
  roof.position.set(0.7, 0.2, 0.75);
  roof.castShadow = true;
  g.add(arena, roof);
  return g;
}

/** The railway and bus station: long platforms with roofs and a station building. */
function postaja() {
  const g = new THREE.Group();
  g.add(box(2.6, 0.32, 0.3, L.station, 0, 0, 0.3));
  g.add(at(gable(2.64, 0.12, 0.34, L.castleRoof, 0.32), 0, 0.3));
  for (const z of [-0.05, -0.3]) {
    g.add(box(2.8, 0.05, 0.12, L.platform, 0, 0, z));
    g.add(box(2.4, 0.02, 0.16, L.marketRoof, 0, 0.22, z));
    for (let x = -1.1; x <= 1.11; x += 0.55) g.add(box(0.02, 0.22, 0.02, L.stoneDark, x, 0, z));
  }
  return g;
}

/** Fužine: a small castle by the river with panel blocks behind it. */
function fuzine() {
  const g = new THREE.Group();
  g.add(box(0.46, 0.34, 0.46, L.white, -0.15, 0, 0.15));
  g.add(at(gable(0.5, 0.18, 0.5, L.castleRoof, 0.34), -0.15, 0.15));
  for (const [x, z] of [[-0.38, -0.08], [0.08, 0.38]]) g.add(cylinder(0.07, 0.07, 0.42, L.white, 8).translateX(x).translateZ(z), cone(0.09, 0.14, L.castleRoof, 8, 0.42).translateX(x).translateZ(z));
  g.add(box(0.2, 1.1, 0.34, L.stone, 0.32, 0, -0.3));
  return g;
}

/** Rog: an old brick factory hall, graffiti on the walls (a brownfield in the game). */
function rog() {
  const g = new THREE.Group();
  g.add(box(0.8, 0.42, 0.56, L.rogWall));
  for (let i = 0; i < 4; i++) g.add(at(gable(0.2, 0.1, 0.58, L.rogRoof, 0.42), -0.3 + i * 0.2, 0));
  g.add(box(0.3, 0.12, 0.01, L.graffiti, -0.15, 0.06, 0.285));
  g.add(cylinder(0.05, 0.06, 0.8, L.rogWall, 8, 0).translateX(0.32).translateZ(-0.22));
  return g;
}

/** Kolizej: a building site that has been "almost finished" for years, with a crane. */
function kolizej() {
  const g = new THREE.Group();
  g.add(box(0.7, 0.55, 0.5, L.stone, 0, 0, 0));
  g.add(box(0.72, 0.02, 0.52, L.stoneDark, 0, 0.3));
  g.add(box(0.05, 1.3, 0.05, L.crane, 0.38, 0, 0.32));
  g.add(box(0.9, 0.05, 0.06, L.crane, 0.1, 1.3, 0.32));
  return g;
}

/** The shopping town (fictional name): big flat halls, a sign and parking. */
function smartinska() {
  const g = new THREE.Group();
  const lot = box(2.8, 0.015, 2.8, L.parking);
  lot.castShadow = false;
  g.add(lot);
  for (const [w, d, x, z] of [[1.3, 0.8, -0.6, -0.7], [0.9, 1.1, 0.8, -0.4], [1.6, 0.6, 0, 0.8]]) {
    g.add(box(w, 0.28, d, L.mallWall, x, 0, z));
    g.add(box(w * 0.4, 0.1, 0.02, L.mallSign, x, 0.18, z + d / 2 + 0.01));
  }
  for (let i = 0; i < 6; i++) g.add(box(0.12, 0.06, 0.07, L.pink, -1.1 + i * 0.4, 0, 0.2));
  return g;
}

/** Žale: Plečnik's gate and the cemetery with cypresses. */
function zale() {
  const g = new THREE.Group();
  const lawn = box(1.9, 0.015, 1.9, L.lawn);
  lawn.castShadow = false;
  g.add(lawn);
  g.add(box(1.0, 0.36, 0.14, L.zale, 0, 0, 0.85));
  for (let i = -2; i <= 2; i++) g.add(cylinder(0.04, 0.04, 0.36, L.white, 6).translateX(i * 0.2).translateZ(0.95));
  for (let r = 0; r < 4; r++) for (let c = 0; c < 5; c++) g.add(box(0.08, 0.1, 0.03, L.grave, -0.6 + c * 0.3, 0, -0.65 + r * 0.32));
  for (let i = 0; i < 6; i++) g.add(cone(0.06, 0.5, L.cypress, 6, 0).translateX(-0.85 + i * 0.34).translateZ(0.62));
  return g;
}

/** Cankarjev dom: a dark cubic culture centre. */
function cankarjev() {
  const g = new THREE.Group();
  g.add(box(0.8, 0.4, 0.6, L.cdWall));
  g.add(box(0.4, 0.7, 0.3, L.cdWall, 0.18, 0, -0.12));
  g.add(box(0.6, 0.12, 0.02, L.glass, -0.05, 0.1, 0.305));
  return g;
}

/** Križanke: a courtyard with arcades. */
function krizanke() {
  const g = new THREE.Group();
  for (const [w, d, x, z] of [[0.86, 0.2, 0, -0.33], [0.86, 0.2, 0, 0.33], [0.2, 0.46, -0.33, 0], [0.2, 0.46, 0.33, 0]]) {
    g.add(box(w, 0.32, d, L.stone, x, 0, z));
    g.add(at(gable(w + 0.02, 0.08, d + 0.02, L.castleRoof, 0.32), x, z));
  }
  g.add(box(0.14, 0.5, 0.14, L.white, 0.33, 0, -0.33));
  return g;
}

/**
 * How much each model is scaled at the real place (models are built roughly 1–2 units wide;
 * one unit is one 60 m tile).
 */
export const LANDMARK_SCALE = { grad: 0.95, tromostovje: 0.6, presernov: 1, zmajski: 0.6, stolnica: 1.1, trznica: 1.6, tivoli: 1, metelkova: 1 };

/** A small ball (rooftop sculptures). */
function sphere(r, mat, x, y, z) {
  const m = new THREE.Mesh(new THREE.SphereGeometry(r, 8, 6), mat);
  m.position.set(x, y, z);
  m.castShadow = true;
  return m;
}

/** Metelkova: old barracks in a courtyard, every wall painted, odd sculptures on the roofs. */
function metelkova() {
  const g = new THREE.Group();
  const yard = box(1.7, 0.012, 1.3, L.parking);
  yard.castShadow = false;
  g.add(yard);
  const blocks = [[1.4, 0.34, 0.3, 0, -0.45], [0.3, 0.3, 0.8, -0.6, 0.15], [0.5, 0.26, 0.3, 0.35, 0.45]];
  blocks.forEach(([w, h, d, x, z], i) => {
    g.add(box(w, h, d, L.metWall, x, 0, z));
    // Murals: a few coloured patches on every façade.
    for (let k = 0; k < 4; k++) {
      const paint = L.metPaint[(i * 4 + k) % L.metPaint.length];
      const pw = w > d ? w / 5 : 0.012;
      const pd = w > d ? 0.012 : d / 5;
      const px = w > d ? x - w / 2 + (k + 0.6) * (w / 4.4) : x + w / 2 + 0.005;
      const pz = w > d ? z + d / 2 + 0.005 : z - d / 2 + (k + 0.6) * (d / 4.4);
      g.add(box(pw, h * (0.4 + (k % 3) * 0.15), pd, paint, px, 0.02, pz));
    }
  });
  // Rooftop sculptures and a tall totem in the yard.
  g.add(sphere(0.06, L.metPaint[2], -0.4, 0.4, -0.45), cone(0.05, 0.16, L.metPaint[0], 5, 0.34).translateX(0.3).translateZ(-0.45));
  g.add(cylinder(0.03, 0.04, 0.5, L.metPaint[4], 6, 0).translateX(0.1).translateZ(0.05), sphere(0.07, L.metPaint[1], 0.1, 0.52, 0.05));
  return g;
}

const BUILDERS = { metelkova, grad, tromostovje, presernov, zmajski, neboticnik, nuk, stolnica, trznica, parlament, tivoli, stozice, postaja, fuzine, rog, kolizej, smartinska, zale, cankarjev, krizanke };

/** The model of a landmark, or null for an unknown id. */
export function createLandmark(id) {
  const b = BUILDERS[id];
  return b ? b() : null;
}
