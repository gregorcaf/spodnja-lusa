// Envy map: tints each district by its citizens' average envy (green → red).

import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { W, H, districtOf } from '../game/map.js';
import { districtStats } from '../game/stats.js';
import { tileToWorld } from './coords.js';

const GREEN = new THREE.Color('#2ecc40');
const YELLOW = new THREE.Color('#ffd23f');
const RED = new THREE.Color('#e5222e');

/** 0 envy → green, ~35 → yellow, 60+ → red. */
export function envyColor(envy, target = new THREE.Color()) {
  const t = THREE.MathUtils.clamp((envy - 10) / 50, 0, 1);
  return t < 0.5 ? target.copy(GREEN).lerp(YELLOW, t * 2) : target.copy(YELLOW).lerp(RED, (t - 0.5) * 2);
}

export class EnvyOverlay {
  constructor(scene) {
    this.group = new THREE.Group();
    this.group.visible = false;
    scene.add(this.group);
    this.planes = new Map(); // district id -> mesh covering its tiles (created on first use)
  }

  get visible() {
    return this.group.visible;
  }

  set visible(v) {
    this.group.visible = v;
  }

  plane(id) {
    if (!this.planes.has(id)) {
      const parts = [];
      const p = new THREE.Vector3();
      for (let y = 0; y < H; y++) {
        for (let x = 0; x < W; x++) {
          if (districtOf(x, y) !== id) continue;
          tileToWorld(x, y, p);
          parts.push(new THREE.PlaneGeometry(0.98, 0.98).rotateX(-Math.PI / 2).translate(p.x, p.y + 0.12, p.z));
        }
      }
      const mat = new THREE.MeshBasicMaterial({ color: GREEN, transparent: true, opacity: 0.42, depthWrite: false });
      const mesh = new THREE.Mesh(parts.length ? mergeGeometries(parts) : new THREE.BufferGeometry(), mat);
      for (const g of parts) g.dispose();
      mesh.renderOrder = 5;
      this.group.add(mesh);
      this.planes.set(id, mesh);
    }
    return this.planes.get(id);
  }

  update(state) {
    for (const s of districtStats(state)) envyColor(s.envy, this.plane(s.district.id).material.color);
  }
}
