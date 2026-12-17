// The city's projects on the map: a fenced building site with cranes while they're built,
// and the finished building fitted to its real plot; street projects as overlays on the real
// streets (a pedestrian zone, tram tracks, green bike lanes).

import * as THREE from 'three';
import { siteById } from '../game/map.js';
import { projectById } from '../game/projects.js';
import { material, box, cylinder, tree } from './models.js';
import { ribbon, meshFrom } from './geoLayer.js';
import { tileToWorld } from './coords.js';
import { mergeByMaterial } from './merge.js';

const SNOW = '#f2f5f8';
const P = {
  dirt: material('#a58f6c', '#e6ebee'),
  fence: material('#d9d9d4'),
  crane: material('#e0a326'),
  glass: material('#8fb8cf', null, { emissive: '#14232c' }),
  white: material('#eeece6'),
  grey: material('#9fa3a6', SNOW),
  brick: material('#a8553c'),
  pink: material('#e59a8e'),
  green: material('#7cb257', SNOW),
  red: material('#c4553a', SNOW),
  walls: ['#efe2cf', '#e4ddd0', '#f3e3c3', '#d9e4dd', '#f2d0c4'].map((c) => material(c)),
  works: material('#e8833a'),
  pedestrian: material('#e3d6b8', SNOW),
  tram: material('#8d3b34'),
  bikes: material('#4aa860', SNOW),
};

/** A fenced plot with heaps of earth and a couple of cranes. */
function buildingSite(w, h) {
  const g = new THREE.Group();
  const pad = box(w, 0.02, h, P.dirt);
  pad.castShadow = false;
  g.add(pad);
  for (const s of [-1, 1]) {
    g.add(box(w, 0.08, 0.02, P.fence, 0, 0, (s * h) / 2));
    g.add(box(0.02, 0.08, h, P.fence, (s * w) / 2, 0, 0));
  }
  const cranes = Math.max(1, Math.min(3, Math.round((w * h) / 6)));
  for (let i = 0; i < cranes; i++) {
    const x = -w / 2 + ((i + 0.5) * w) / cranes;
    const z = (i % 2 ? 0.2 : -0.2) * h;
    g.add(box(0.05, 1.4, 0.05, P.crane, x, 0, z));
    g.add(box(0.9, 0.04, 0.05, P.crane, x + 0.3, 1.4, z));
    g.add(box(0.08, 0.06, 0.08, P.grey, x, 0.05, z + 0.2));
  }
  return g;
}

/** The finished project, filling its plot (w × h tiles). */
function finished(visual, w, h) {
  const g = new THREE.Group();
  const lawn = box(w, 0.015, h, P.green);
  lawn.castShadow = false;
  g.add(lawn);
  switch (visual) {
    case 'mall':
      g.add(box(w * 0.55, 0.3, h * 0.35, P.white, -w * 0.18, 0, h * 0.25));
      g.add(box(w * 0.55, 0.02, h * 0.06, P.red, -w * 0.18, 0.2, h * 0.43));
      break;
    case 'station':
      g.add(box(w * 0.9, 0.35, h * 0.55, P.glass));
      g.add(box(w * 0.92, 0.05, h * 0.6, P.white, 0, 0.35, 0));
      break;
    case 'culture':
      g.add(box(w * 0.7, 0.35, h * 0.6, P.brick));
      g.add(box(w * 0.3, 0.1, 0.02, P.pink, 0, 0.12, h * 0.3 + 0.01));
      g.add(cylinder(0.05, 0.06, 0.7, P.brick, 8).translateX(w * 0.3).translateZ(-h * 0.2));
      break;
    case 'towers':
      for (const s of [-1, 1]) g.add(box(w * 0.28, 1.9, h * 0.35, P.glass, s * w * 0.22, 0, 0));
      break;
    case 'works':
      g.add(box(w * 0.25, 0.2, h * 0.3, P.white));
      for (let i = 0; i < 4; i++) g.add(cylinder(0.06, 0.06, 0.02, P.grey, 10).translateX(-w * 0.35 + i * w * 0.23).translateZ(h * 0.3));
      break;
    default: {
      // Blocks of flats ('flats', 'social') in rows, with trees between them.
      const cols = Math.max(2, Math.round(w / 1.3));
      const rows = Math.max(1, Math.round(h / 1.4));
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const x = -w / 2 + ((c + 0.5) * w) / cols;
          const z = -h / 2 + ((r + 0.5) * h) / rows;
          const tall = visual === 'social' ? 0.45 : 0.6 + ((r + c) % 3) * 0.15;
          g.add(box(Math.min(0.9, (w / cols) * 0.7), tall, Math.min(0.5, (h / rows) * 0.45), P.walls[(r * cols + c) % P.walls.length], x, 0, z));
          g.add(box(Math.min(0.92, (w / cols) * 0.72), 0.03, Math.min(0.52, (h / rows) * 0.47), visual === 'social' ? P.red : P.grey, x, tall, z));
          if ((r + c) % 2) g.add(tree(0.55, c).translateX(x + 0.45).translateZ(z + 0.35));
        }
      }
    }
  }
  return g;
}

const STREET_LOOK = {
  pedestrian: [[14, 0.045, 'pedestrian']],
  tram: [[4, 0.046, 'tram']],
  bikes: [[3, 0.046, 'bikes']],
};

/** Everything the city's projects put on the map right now. */
export function buildProjectLayer(state, geo) {
  const g = new THREE.Group();
  const overlays = {};
  for (const r of state.projects || []) {
    const p = projectById(r.id);
    if (!p) continue;
    if (p.kind === 'site') {
      const s = siteById(p.site);
      if (!s) continue;
      const obj = r.phase === 'done' ? finished(p.visual, s.w, s.h) : buildingSite(s.w, s.h);
      obj.position.copy(tileToWorld(s.cx - 0.5, s.cy - 0.5));
      g.add(obj);
    } else if (geo?.streets?.[p.street]) {
      const looks = r.phase === 'done' ? STREET_LOOK[p.overlay] : [[11, 0.047, 'works']];
      for (const [metres, y, key] of looks) {
        overlays[key] ??= [];
        for (const pts of geo.streets[p.street]) ribbon(pts, metres / 60, y, overlays[key]);
      }
    }
  }
  const merged = mergeByMaterial(g);
  for (const [key, pos] of Object.entries(overlays)) if (pos.length) merged.add(meshFrom(pos, P[key]));
  return merged;
}
