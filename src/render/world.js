// The world: the terrain (hills, ground colours), the real city drawn from geometry (geoLayer.js,
// loaded in the background), hand-made landmarks, the hills around the map, and on top of it
// everything the mayor builds, drawn on the game's tiles.
//
// The game grid itself stays invisible: the city that is already there is the real geometry.
// Tiles that can change (meadows, redevelopment sites, new roads and buildings) are drawn in small
// chunks merged per material and rebuilt when one of their tiles changes.

import * as THREE from 'three';
import { W, H, idx, inBounds, isWalkable, districtOf, heightAt, LANDMARKS } from '../game/map.js';
import { createModel, vertexMaterial, createScaffolding, createRibbon, createPavement } from './models.js';
import { meadowDecor, mountainRange, tileHash } from './scenery.js';
import { brownfieldTile } from './city.js';
import { createLandmark, LANDMARK_SCALE } from './landmarks.js';
import { loadGeo, buildGeoLayer } from './geoLayer.js';
import { buildProjectLayer } from './projects.js';
import { mergeByMaterial } from './merge.js';
import { tileToWorld, groundAt } from './coords.js';

const DYNAMIC_CHUNK = 16;
const GEO_URL = `${import.meta.env?.BASE_URL ?? './'}maps/ljubljana.geo.json`;

/** Ground colour per tile type (blended between neighbours, so no tile edges show). */
const GROUND = {
  grass: '#9cc66b',
  outside: '#8fbb60',
  urban: '#d8d1c3',
  road: '#cfc8ba',
  bridge: '#cfc8ba',
  rail: '#c9c1b2',
  landmark: '#d8d1c3',
  park: '#8cc363',
  forest: '#6d9c4e',
  brownfield: '#b9a888',
  water: '#c9c1b2',
};
const TERRAIN = vertexMaterial('#eef2f5', { autumn: '#efe0b0', summer: '#f4f8ea' });
const OUTSIDE = vertexMaterial('#e3eaee', { autumn: '#efe0b0' });

/** Things the tile layer draws: only what can change. The rest is the real geometry. */
const DRAWN = new Set(['grass', 'brownfield', 'road', 'roundabout']);

export class World {
  constructor(scene, state) {
    this.scene = scene;
    this.state = state;
    this.root = new THREE.Group();
    this.version = 0; // goes up whenever the still city changes (the scene then redraws the shadows)
    scene.add(this.root);

    this.terrain = this.buildTerrain();
    this.root.add(this.terrain);
    this.root.add(mergeByMaterial(mountainRange()));
    this.root.add(this.buildLandmarks());

    this.dynamic = new Map(); // chunk key -> merged group
    this.dirty = new Set();
    for (let cy = 0; cy < H; cy += DYNAMIC_CHUNK) {
      for (let cx = 0; cx < W; cx += DYNAMIC_CHUNK) this.dirty.add(`${cx},${cy}`);
    }
    this.flush();
    this.syncProjects();

    // The real city arrives a moment later (a few MB of geometry).
    this.ready = loadGeo(GEO_URL)
      .then((geo) => {
        this.geoData = geo;
        this.geo = buildGeoLayer(geo);
        this.root.add(this.geo);
        this.version += 1;
        this.syncProjects(); // street projects need the streets
      })
      .catch((e) => console.error('Map geometry failed to load', e));
  }

  /** Terrain: a smooth height field over the tile corners, coloured by what lies on the tiles. */
  buildTerrain() {
    const color = new THREE.Color();
    const tileColor = (x, y) => {
      if (!inBounds(x, y)) return null;
      const t = this.state.grid[idx(x, y)].type;
      return GROUND[t === 'grass' && districtOf(x, y) < 0 ? 'outside' : t] || GROUND.urban;
    };
    // Corner (cx, cy) is shared by tiles (cx−1..cx, cy−1..cy).
    const cornerH = (cx, cy) => groundAt(cx - 0.5, cy - 0.5);
    const cornerColor = (cx, cy) => {
      let r = 0;
      let g = 0;
      let b = 0;
      let n = 0;
      for (const [x, y] of [[cx - 1, cy - 1], [cx, cy - 1], [cx - 1, cy], [cx, cy]]) {
        const hex = tileColor(x, y);
        if (!hex) continue;
        color.set(hex);
        r += color.r;
        g += color.g;
        b += color.b;
        n += 1;
      }
      return [r / n, g / n, b / n];
    };
    const pos = [];
    const col = [];
    const x0 = -W / 2;
    const z0 = -H / 2;
    for (let y = 0; y < H; y++) {
      for (let x = 0; x < W; x++) {
        const c = [[x, y], [x + 1, y], [x, y + 1], [x + 1, y + 1]];
        const v = c.map(([cx, cy]) => [x0 + cx, cornerH(cx, cy), z0 + cy]);
        const k = c.map(([cx, cy]) => cornerColor(cx, cy));
        for (const i of [0, 2, 1, 1, 2, 3]) {
          pos.push(...v[i]);
          col.push(...k[i]);
        }
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    geo.computeVertexNormals();
    const g = new THREE.Group();
    const mesh = new THREE.Mesh(geo, TERRAIN);
    mesh.receiveShadow = true;
    g.add(mesh);

    // The land around the map: a frame with a hole where the map is.
    const frame = new THREE.Shape();
    const R = 120;
    frame.moveTo(-W / 2 - R, -H / 2 - R);
    frame.lineTo(W / 2 + R, -H / 2 - R);
    frame.lineTo(W / 2 + R, H / 2 + R);
    frame.lineTo(-W / 2 - R, H / 2 + R);
    const hole = new THREE.Path();
    hole.moveTo(-W / 2, -H / 2);
    hole.lineTo(-W / 2, H / 2);
    hole.lineTo(W / 2, H / 2);
    hole.lineTo(W / 2, -H / 2);
    frame.holes.push(hole);
    const fg = new THREE.ShapeGeometry(frame);
    color.set(GROUND.outside);
    fg.setAttribute('color', new THREE.Float32BufferAttribute(Array.from({ length: fg.attributes.position.count }, () => color.toArray()).flat(), 3));
    const outer = new THREE.Mesh(fg, OUTSIDE);
    outer.rotation.x = -Math.PI / 2; // facing up (the frame is symmetric, so −z is fine)
    outer.position.y = -0.02;
    outer.receiveShadow = true;
    g.add(outer);
    return g;
  }

  /** Redraws the building sites, finished projects and street overlays. */
  syncProjects() {
    if (this.projectLayer) {
      this.root.remove(this.projectLayer);
      this.projectLayer.traverse((o) => o.isMesh && o.geometry.dispose());
    }
    this.projectLayer = buildProjectLayer(this.state, this.geoData, { plans: this.showPlans });
    this.version += 1;
    this.root.add(this.projectLayer);
  }

  /** Shows or hides the planned street routes (while the projects panel is open). */
  setPlans(on) {
    if (this.showPlans === !!on) return;
    this.showPlans = !!on;
    this.syncProjects();
  }

  /** Meshes for the terrain (picking raycasts against them). */
  get pickables() {
    return this.terrain.children;
  }

  /** The hand-made landmarks at their real places (the others are drawn from their real outlines). */
  buildLandmarks() {
    const g = new THREE.Group();
    for (const l of LANDMARKS) {
      if (!l.model) continue;
      const obj = createLandmark(l.id);
      if (!obj) continue;
      // cx/cy: the real centre in continuous tile coordinates (tile centres sit at +0.5).
      obj.position.copy(tileToWorld(l.cx - 0.5, l.cy - 0.5));
      obj.scale.multiplyScalar(LANDMARK_SCALE[l.id] || 1);
      if (l.bridge) {
        obj.position.y = 0.03;
        obj.rotation.y = this.bridgeAngle(l);
      }
      g.add(obj);
    }
    return mergeByMaterial(g);
  }

  /** Bridges span the river: across the direction the water tiles around them run. */
  bridgeAngle(l) {
    const water = (x, y) => inBounds(x, y) && ['water', 'bridge'].includes(this.state.grid[idx(x, y)].type);
    const ns = water(l.x, l.y - 1) || water(l.x, l.y + 1);
    const ew = water(l.x - 1, l.y) || water(l.x + 1, l.y);
    // Models run along z: a river flowing east–west needs the bridge along z (angle 0).
    return ns && !ew ? Math.PI / 2 : 0;
  }

  /** One chunk of changeable tiles, merged into one mesh per material. */
  buildChunk(cx, cy, size) {
    const g = new THREE.Group();
    for (let y = cy; y < Math.min(H, cy + size); y++) {
      for (let x = cx; x < Math.min(W, cx + size); x++) {
        const t = this.state.grid[idx(x, y)];
        if (t.street && t.type !== 'roundabout') continue; // the real street is drawn already
        if (!DRAWN.has(t.type) && !t.build && !isBuilding(t.type)) continue;
        const obj = this.tileObject(x, y, t);
        if (!obj) continue;
        obj.position.add(tileToWorld(x, y));
        g.add(obj);
      }
    }
    return mergeByMaterial(g);
  }

  /** The model for one tile, centred at its origin (null = nothing to draw). */
  tileObject(x, y, tile) {
    switch (tile.type) {
      case 'brownfield':
        return brownfieldTile(x, y);
      case 'grass':
        // Some meadows inside the city get a little life (orchards, flowers …); not all, or the
        // whole map gets busy when zoomed out.
        return districtOf(x, y) >= 0 && heightAt(x, y) < 0.3 && tileHash(x, y, 11) < 0.35 ? meadowDecor(x, y, this.nearRoad(x, y)) : null;
      default: {
        let obj = createModel(tile.type, tile.variant, tile.upgrades || []);
        if (!obj) return null;
        if (isWalkable(tile.type) && !tile.street) obj.add(this.pavementFor(x, y));
        if (tile.build) {
          // Under construction: scaffolding around it. Finished but not opened: a ribbon in front.
          const wrap = new THREE.Group();
          wrap.add(obj);
          wrap.add(tile.build.phase === 'construction' ? createScaffolding(tile.type === 'house' ? 0.7 : tile.type === 'tower' ? 1.6 : 0.85) : createRibbon());
          obj = wrap;
        }
        return obj;
      }
    }
  }

  isRoad(x, y) {
    return inBounds(x, y) && isWalkable(this.state.grid[idx(x, y)].type);
  }

  /** A tile changed: its chunk (and a neighbour's, for pavements on the border) gets rebuilt. */
  updateAround(x, y) {
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        const nx = x + dx;
        const ny = y + dy;
        if (!inBounds(nx, ny)) continue;
        this.dirty.add(`${nx - (nx % DYNAMIC_CHUNK)},${ny - (ny % DYNAMIC_CHUNK)}`);
      }
    }
  }

  updateTile(x, y) {
    this.updateAround(x, y);
  }

  /** Rebuilds the chunks that changed (called every frame; usually nothing to do). */
  flush() {
    if (this.dirty.size) this.version += 1;
    for (const key of this.dirty) {
      const [cx, cy] = key.split(',').map(Number);
      const old = this.dynamic.get(key);
      if (old) {
        this.root.remove(old);
        old.traverse((o) => o.isMesh && o.geometry.dispose());
      }
      const chunk = this.buildChunk(cx, cy, DYNAMIC_CHUNK);
      this.root.add(chunk);
      this.dynamic.set(key, chunk);
    }
    this.dirty.clear();
  }
}

/** Everything the mayor can build (and the roundabout on a street). */
function isBuilding(type) {
  return !['grass', 'brownfield', 'road', 'bridge', 'water', 'park', 'forest', 'urban', 'rail', 'landmark'].includes(type);
}

World.prototype.nearRoad = function nearRoad(x, y) {
  return [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => this.isRoad(x + dx, y + dy));
};

/** Pavements of a road the mayor built: strips on every side that doesn't continue as road. */
World.prototype.pavementFor = function pavementFor(x, y) {
  const road = (dx, dy) => !inBounds(x + dx, y + dy) || this.isRoad(x + dx, y + dy);
  const edges = { n: !road(0, -1), s: !road(0, 1), w: !road(-1, 0), e: !road(1, 0) };
  const corners = [];
  for (const [dx, dy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
    if (road(dx, 0) && road(0, dy) && !road(dx, dy)) corners.push({ x: dx, z: dy });
  }
  return createPavement(edges, corners);
};
