// The rare visitor (easter egg): walks through the whole city from north to south along the
// roads (in on Dunajska, out to the south), then disappears. Clickable while he's here.

import * as THREE from 'three';
import { createKrpan } from './models.js';
import { krpanProgress } from '../game/eastereggs.js';
import { W, H, idx, inBounds, isWalkable } from '../game/map.js';
import { VISITOR } from '../maps/ljubljana.js';
import { tileToWorld } from './coords.js';

const HIT_MAT = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false });

export class KrpanLayer {
  constructor(scene, game) {
    this.game = game;
    this.group = new THREE.Group();
    scene.add(this.group);
    this.actor = createKrpan();
    this.hit = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.8, 0.9), HIT_MAT);
    this.hit.position.y = 0.4;
    this.group.add(this.actor, this.hit);
    this.group.visible = false;
    this.time = 0;
    this.route = null; // world points, planned when he arrives
  }

  get hitboxes() {
    return this.group.visible ? [this.hit] : [];
  }

  /** Ground position while he's on the map, else null. */
  get position() {
    return this.group.visible ? this.actor.position : null;
  }

  /** Shortest walk over the roads from the northern to the southern entry point. */
  planRoute() {
    const grid = this.game.state.grid;
    const ok = (x, y) => inBounds(x, y) && isWalkable(grid[idx(x, y)].type);
    const nearest = (p) => {
      let best = null;
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
        if (ok(x, y) && (!best || Math.hypot(x - p.x, y - p.y) < best.d)) best = { x, y, d: Math.hypot(x - p.x, y - p.y) };
      }
      return best;
    };
    const from = nearest(VISITOR.from);
    const to = nearest(VISITOR.to);
    if (!from || !to) return [];
    const prev = new Map([[idx(from.x, from.y), null]]);
    const queue = [from];
    while (queue.length) {
      const t = queue.shift();
      if (t.x === to.x && t.y === to.y) break;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const n = { x: t.x + dx, y: t.y + dy };
        if (!ok(n.x, n.y) || prev.has(idx(n.x, n.y))) continue;
        prev.set(idx(n.x, n.y), t);
        queue.push(n);
      }
    }
    const tiles = [];
    for (let t = prev.has(idx(to.x, to.y)) ? to : from; t; t = prev.get(idx(t.x, t.y))) tiles.unshift(t);
    return tiles.map((t) => tileToWorld(t.x, t.y));
  }

  update(dt, state) {
    this.group.visible = !!state.krpan;
    if (!state.krpan) {
      this.route = null;
      return;
    }
    this.route ??= this.planRoute();
    if (!this.route.length) return;
    this.time += dt;
    const f = krpanProgress(state) * (this.route.length - 1);
    const i = Math.min(this.route.length - 2, Math.floor(f));
    const a = this.route[Math.max(0, i)];
    const b = this.route[Math.min(this.route.length - 1, i + 1)];
    const p = a.clone().lerp(b, Math.min(1, f - i));
    this.actor.position.set(p.x, p.y + Math.abs(Math.sin(this.time * 6)) * 0.02, p.z);
    this.actor.rotation.y = Math.atan2(b.x - a.x, b.z - a.z) - Math.PI / 2;
    this.hit.position.set(p.x, p.y + 0.4, p.z);
  }
}
