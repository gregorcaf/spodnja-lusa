// The city's projects on the map: a fenced building site with cranes while they're built,
// and the finished building fitted to its real plot; street projects as overlays on the real
// streets (a pedestrian zone, tram tracks, green bike lanes). Plots nobody has started yet are taped
// off in yellow, and planned streets are a dashed yellow line (bolder while the projects panel is open).

import * as THREE from 'three';
import { siteById } from '../game/map.js';
import { projectById, projectProgress } from '../game/projects.js';
import { PROJECTS } from '../game/content/projects.js';
import { material, box, cylinder, cone, tree } from './models.js';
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
  pit: material('#6e5a40'),
  concrete: material('#b9b7b0', SNOW),
  water: material('#5aa7d6'),
  plan: new THREE.MeshLambertMaterial({ color: '#f5c518', transparent: true, opacity: 0.35, depthWrite: false }),
  planDash: new THREE.MeshLambertMaterial({ color: '#f5c518', transparent: true, opacity: 0.6, depthWrite: false }),
  planLine: new THREE.MeshLambertMaterial({ color: '#f5c518', transparent: true, opacity: 0.85, depthWrite: false }),
  tape: material('#f5c518'),
  lamp: material('#fff1a8', null, { emissive: '#8a7a20' }),
  post: material('#3a3a3a'),
};

/** Cuts a polyline (tile units) into dashes `dash` long with `gap` between them. */
function dashes(pts, dash, gap) {
  const out = [];
  let cur = [pts[0]];
  let left = dash; // length still to go in the current dash (or gap)
  let drawing = true;
  for (let i = 1; i < pts.length; i++) {
    let a = pts[i - 1];
    const b = pts[i];
    let seg = Math.hypot(b.x - a.x, b.y - a.y);
    while (seg > left) {
      const t = left / seg;
      const cut = { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t };
      if (drawing) out.push([...cur, cut]);
      cur = [cut];
      drawing = !drawing;
      seg -= left;
      a = cut;
      left = drawing ? dash : gap;
    }
    left -= seg;
    if (drawing) cur.push(b);
  }
  if (drawing && cur.length > 1) out.push(cur);
  return out;
}

/** A plot waiting for its project: a yellow pad, tape around it and a post at every corner. */
function plannedPlot(w, h) {
  const g = new THREE.Group();
  const pad = box(w, 0.02, h, P.plan, 0, 0.01, 0);
  pad.castShadow = false;
  g.add(pad);
  for (const s of [-1, 1]) {
    g.add(box(w, 0.03, 0.03, P.tape, 0, 0.12, (s * h) / 2));
    g.add(box(0.03, 0.03, h, P.tape, (s * w) / 2, 0.12, 0));
    for (const t of [-1, 1]) g.add(box(0.05, 0.18, 0.05, P.post, (s * w) / 2, 0, (t * h) / 2));
  }
  return g;
}

/**
 * A fenced plot with cranes that grows with the work: a pit with heaps of earth (stage 0), a concrete
 * frame rising floor by floor (1), then walls and a roof slab with the topping-out fir (2).
 */
function buildingSite(w, h, stage = 0, progress = 0) {
  const g = new THREE.Group();
  const pad = box(w, 0.02, h, P.dirt);
  pad.castShadow = false;
  g.add(pad);
  if (stage === 0) {
    const pit = box(w * 0.6, 0.012, h * 0.55, P.pit, 0, 0.015, 0);
    pit.castShadow = false;
    g.add(pit, box(0.2, 0.08, 0.15, P.grey, w * 0.32, 0, -h * 0.3), box(0.25, 0.12, 0.2, P.dirt, -w * 0.35, 0, h * 0.3));
  } else {
    // The frame grows with the progress; in the last stage it gets walls and a roof.
    const height = 0.2 + progress * 0.7;
    const fw = w * 0.6;
    const fd = h * 0.5;
    for (let i = 0; i <= 3; i++) {
      for (const z of [-fd / 2, fd / 2]) g.add(box(0.04, height, 0.04, P.concrete, -fw / 2 + (i * fw) / 3, 0, z));
    }
    const floors = Math.max(1, Math.floor(height / 0.22));
    for (let f = 1; f <= floors; f++) g.add(box(fw, 0.025, fd, P.concrete, 0, f * (height / floors) - 0.02, 0));
    if (stage === 2) {
      g.add(box(fw * 0.98, height * 0.7, fd * 0.98, P.walls[1], 0, 0, 0));
      g.add(box(0.02, 0.2, 0.02, P.post, fw / 2 - 0.05, height, 0), cone(0.07, 0.18, P.green, 6, height + 0.12).translateX(fw / 2 - 0.05));
    }
  }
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

/** A small project on one tile: a fenced corner while it's built, then the thing itself. */
function smallProject(visual, done) {
  const g = new THREE.Group();
  if (!done) {
    const pad = box(0.8, 0.015, 0.8, P.dirt);
    pad.castShadow = false;
    g.add(pad);
    for (let i = 0; i < 4; i++) g.add(cone(0.035, 0.12, P.works, 8, 0).translateX(i % 2 ? 0.35 : -0.35).translateZ(i < 2 ? 0.35 : -0.35));
    return g;
  }
  switch (visual) {
    case 'fountain':
      g.add(cylinder(0.35, 0.38, 0.08, P.white, 16), cylinder(0.3, 0.3, 0.02, P.water, 16, 0.07), cylinder(0.05, 0.06, 0.3, P.white, 8), cylinder(0.12, 0.12, 0.03, P.water, 12, 0.3));
      break;
    case 'playground':
      g.add(box(0.8, 0.015, 0.8, P.green));
      g.add(box(0.06, 0.3, 0.06, P.red, -0.2, 0, -0.2), box(0.4, 0.03, 0.1, P.works, 0, 0.15, -0.2)); // slide
      for (const x of [0.15, 0.35]) g.add(box(0.03, 0.3, 0.03, P.grey, x, 0, 0.2));
      g.add(box(0.24, 0.03, 0.03, P.grey, 0.25, 0.3, 0.2), box(0.25, 0.015, 0.2, P.dirt, -0.2, 0, 0.2)); // swings, sandpit
      break;
    case 'lights':
      for (let i = 0; i < 4; i++) g.add(box(0.025, 0.35, 0.025, P.post, -0.35 + i * 0.23, 0, 0), box(0.06, 0.05, 0.06, P.lamp, -0.35 + i * 0.23, 0.35, 0));
      break;
    case 'bikeshare':
      g.add(box(0.7, 0.02, 0.25, P.grey));
      for (let i = 0; i < 5; i++) g.add(box(0.06, 0.1, 0.2, P.bikes, -0.28 + i * 0.14, 0.02, 0));
      g.add(box(0.12, 0.3, 0.06, P.bikes, 0.42, 0, 0));
      break;
    case 'toilet':
      g.add(box(0.3, 0.3, 0.3, P.bikes), box(0.34, 0.03, 0.34, P.grey, 0, 0.3, 0));
      break;
    default:
      // Benches under trees with a drinking fountain.
      for (const x of [-0.25, 0.25]) g.add(box(0.25, 0.06, 0.08, P.brick, x, 0.03, 0.2), tree(0.6, x > 0 ? 1 : 2).translateX(x).translateZ(-0.2));
      g.add(cylinder(0.04, 0.05, 0.18, P.grey, 8).translateZ(0.1));
  }
  return g;
}

const STREET_LOOK = {
  pedestrian: [[14, 0.045, 'pedestrian']],
  tram: [[4, 0.046, 'tram']],
  bikes: [[3, 0.046, 'bikes']],
};

/**
 * Everything the city's projects put on the map right now.
 * `plans`: also draw the routes of street projects nobody has started (while the panel is open).
 */
export function buildProjectLayer(state, geo, { plans = false } = {}) {
  const g = new THREE.Group();
  const overlays = {};
  const started = new Set((state.projects || []).map((r) => r.id));
  for (const p of PROJECTS) {
    if (started.has(p.id)) continue;
    if (p.kind === 'site') {
      const s = siteById(p.site);
      if (!s) continue;
      const obj = plannedPlot(s.w, s.h);
      obj.position.copy(tileToWorld(s.cx - 0.5, s.cy - 0.5));
      g.add(obj);
    } else if (geo?.streets?.[p.street]) {
      // Always a dashed line; a full, bolder one while the projects panel is open.
      if (plans) {
        overlays.planLine ??= [];
        for (const pts of geo.streets[p.street]) ribbon(pts, 6 / 60, 0.048, overlays.planLine);
      } else {
        overlays.planDash ??= [];
        for (const pts of geo.streets[p.street]) for (const d of dashes(pts, 0.5, 0.35)) ribbon(d, 4 / 60, 0.048, overlays.planDash);
      }
    }
  }
  for (const r of state.projects || []) {
    const p = projectById(r.id);
    if (!p) continue;
    if (p.kind === 'site') {
      const s = siteById(p.site);
      if (!s) continue;
      const obj = r.phase === 'done' ? finished(p.visual, s.w, s.h) : buildingSite(s.w, s.h, r.stage || 0, projectProgress(r));
      obj.position.copy(tileToWorld(s.cx - 0.5, s.cy - 0.5));
      g.add(obj);
    } else if (p.kind === 'small') {
      if (!r.tile) continue;
      const obj = smallProject(p.visual, r.phase === 'done');
      obj.position.copy(tileToWorld(r.tile.x, r.tile.y));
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
