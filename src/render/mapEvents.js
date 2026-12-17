// Live map events in 3D: animates the actor of the current event (state.mapEvent)
// along its path and provides a clickable hitbox.

import * as THREE from 'three';
import { createBear, createTractor, createWeddingGroup, createJournalist, createFigure, material, box, cone } from './models.js';
import { tileToWorld } from './coords.js';
import { idx, isWalkable } from '../game/map.js';

const HIT_MAT = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false });

/** Point at fraction t (0..1) along a polyline of tile coordinates, in world space. */
function along(path, t, target = new THREE.Vector3()) {
  if (path.length === 1) return tileToWorld(path[0].x, path[0].y, target);
  const pts = path.map((p) => tileToWorld(p.x, p.y));
  const lengths = pts.slice(1).map((p, i) => p.distanceTo(pts[i]));
  const total = lengths.reduce((a, b) => a + b, 0);
  let d = Math.max(0, Math.min(1, t)) * total;
  for (let i = 0; i < lengths.length; i++) {
    if (d <= lengths[i] || i === lengths.length - 1) {
      return target.copy(pts[i]).lerp(pts[i + 1], lengths[i] ? Math.min(1, d / lengths[i]) : 0);
    }
    d -= lengths[i];
  }
  return target.copy(pts[pts.length - 1]);
}

export class MapEventLayer {
  constructor(scene) {
    this.scene = scene;
    this.group = new THREE.Group();
    scene.add(this.group);
    this.uid = null;
    this.actors = []; // meshes/groups that move
    this.hit = null;
    this.anchor = new THREE.Vector3(); // where the marker hangs
    this.time = 0;
    // Graffiti the city hasn't cleaned yet stay on the walls (state.graffiti).
    this.tags = new THREE.Group();
    this.tagsKey = '';
    scene.add(this.tags);
  }

  /** Rebuilds the tags on the walls when the list changed. */
  syncTags(state) {
    const list = state.graffiti || [];
    const key = list.map((g) => `${g.x},${g.y}`).join(';');
    if (key === this.tagsKey) return;
    this.tagsKey = key;
    this.tags.clear();
    list.forEach((g, i) => this.tags.add(tagMark(state, g, i)));
  }

  get hitboxes() {
    return this.hit ? [this.hit] : [];
  }

  /** Current position of the bear (citizens run away from it), or null. */
  get threat() {
    return this.type === 'bear' && this.actors.length ? this.actors[0].position : null;
  }

  clear() {
    for (const a of this.actors) this.group.remove(a);
    if (this.hit) this.group.remove(this.hit);
    this.actors = [];
    this.hit = null;
    this.uid = null;
    this.type = null;
  }

  build(ev) {
    this.clear();
    this.uid = ev.uid;
    this.type = ev.type;
    let hitSize = [0.9, 0.7, 0.9];
    switch (ev.type) {
      case 'bear':
        this.actors = [createBear()];
        this.actors[0].scale.setScalar(1.4); // big enough to be scary (and easy to click)
        break;
      case 'tractor':
        this.actors = [createTractor()];
        this.actors[0].scale.setScalar(1.25);
        break;
      case 'wedding':
        this.actors = createWeddingGroup();
        hitSize = [1.2, 0.7, 1.2];
        break;
      case 'journalist':
        this.actors = [createJournalist()];
        this.actors[0].scale.setScalar(1.2);
        break;
      case 'fire':
        // The fire itself is drawn by Effects; here only the clickable house.
        hitSize = [1, 1.2, 1];
        break;
      case 'cyclists':
        this.actors = Array.from({ length: 8 }, (_, i) => cyclist(i));
        hitSize = [1.2, 0.7, 1.2];
        break;
      default:
        this.actors = [cityProp(ev.type)];
        hitSize = [1.1, 0.9, 1.1];
        break;
    }
    for (const a of this.actors) this.group.add(a);
    this.hit = new THREE.Mesh(new THREE.BoxGeometry(...hitSize), HIT_MAT);
    this.hit.userData.mapEvent = true;
    this.group.add(this.hit);
  }

  update(dt, state) {
    this.time += dt;
    this.syncTags(state);
    const ev = state.mapEvent;
    if (!ev) {
      if (this.uid) this.clear();
      return;
    }
    if (ev.uid !== this.uid) this.build(ev);

    const pos = new THREE.Vector3();
    switch (ev.type) {
      case 'bear': {
        along(ev.path, ev.progress, pos);
        const ahead = along(ev.path, Math.min(1, ev.progress + 0.02));
        this.face(this.actors[0], pos, ahead);
        // Lumbering walk.
        this.actors[0].position.set(pos.x, Math.abs(Math.sin(this.time * 6)) * 0.03, pos.z);
        break;
      }
      case 'tractor': {
        along(ev.path, 0, pos);
        const t = this.actors[0];
        t.position.set(pos.x, Math.sin(this.time * 30) * 0.004, pos.z); // engine idling
        t.rotation.y = ev.tile.x === 7 || ev.tile.x === 8 ? Math.PI / 2 : 0;
        t.getObjectByName('beacon').visible = Math.sin(this.time * 8) > 0;
        break;
      }
      case 'wedding': {
        // A column walking along the road, each member a little behind the one in front.
        this.actors.forEach((m, i) => {
          const t = ev.progress - i * 0.035;
          const p = along(ev.path, t);
          const ahead = along(ev.path, Math.min(1, t + 0.02));
          const side = i === 1 ? -0.1 : i === 2 ? 0.1 : (i % 2 ? 0.12 : -0.12);
          p.x += side * 0.5;
          this.face(m, p, ahead);
          m.position.set(p.x, Math.abs(Math.sin(this.time * 8 + i)) * 0.04, p.z);
          m.visible = t >= 0;
          if (i === 0) pos.copy(p);
        });
        break;
      }
      case 'journalist': {
        // Walks the path and back, stopping now and then to take pictures.
        const t = ev.progress * 2 <= 1 ? ev.progress * 2 : 2 - ev.progress * 2;
        along(ev.path, t, pos);
        const ahead = along(ev.path, Math.min(1, t + (ev.progress * 2 <= 1 ? 0.02 : -0.02)));
        this.face(this.actors[0], pos, ahead);
        this.actors[0].position.set(pos.x, Math.abs(Math.sin(this.time * 9)) * 0.025, pos.z);
        break;
      }
      case 'fire':
        tileToWorld(ev.tile.x, ev.tile.y, pos);
        break;
      case 'cyclists': {
        // A critical mass: a long column, two abreast, ringing its way along the street.
        this.actors.forEach((m, i) => {
          const t = ev.progress - Math.floor(i / 2) * 0.03;
          const p = along(ev.path, t);
          const ahead = along(ev.path, Math.min(1, t + 0.02));
          this.face(m, p, ahead);
          const side = i % 2 ? 0.08 : -0.08;
          const a = m.rotation.y;
          m.position.set(p.x + Math.sin(a) * side, Math.abs(Math.sin(this.time * 10 + i)) * 0.01, p.z + Math.cos(a) * side);
          m.visible = t >= 0;
          if (i === 0) pos.copy(p);
        });
        break;
      }
      default:
        // City events stand on their tile; crowds sway a little.
        tileToWorld(ev.tile.x, ev.tile.y, pos);
        this.actors[0].position.copy(pos);
        this.actors[0].children.forEach((c, i) => c.userData.person && (c.position.y = Math.abs(Math.sin(this.time * 5 + i)) * 0.03));
        break;
    }
    this.hit.position.set(pos.x, this.hit.geometry.parameters.height / 2, pos.z);
    this.anchor.set(pos.x, ev.type === 'fire' ? 1.3 : 0.75, pos.z);
  }

  face(obj, from, to) {
    const dx = to.x - from.x;
    const dz = to.z - from.z;
    if (Math.abs(dx) + Math.abs(dz) > 1e-4) obj.rotation.y = Math.atan2(-dz, dx);
  }
}

const PROP = {
  cone: material('#f07a26'),
  white: material('#f2f2ee'),
  dark: material('#2b2b2b'),
  green: material('#3fae5a'),
  dirt: material('#7a6249'),
  light: material('#fff3b0', null, { emissive: '#665500' }),
  ribbon: material('#d4241a'),
  bike: material('#2b2b2b'),
  paint: ['#3fae5a', '#e04b8a', '#2fa7c9', '#f2c230'].map((c) => material(c, null, { emissive: '#111' })),
};
const CROWD_COLORS = ['#d8483a', '#3a7fd9', '#e8c23a', '#4fae5a', '#9a6ad0', '#f08a24'];

/** The things that make a city event visible: a crowd, cones and a pit, scooters, a film set. */
function cityProp(type) {
  const g = new THREE.Group();
  const person = (x, z, i) => {
    const f = createFigure();
    f.bodyMat.color.set(CROWD_COLORS[i % CROWD_COLORS.length]);
    f.hit.visible = false;
    f.group.position.set(x, 0, z);
    f.group.userData.person = true;
    g.add(f.group);
  };
  if (type === 'tourists' || type === 'protest' || type === 'siteProtest') {
    for (let i = 0; i < 9; i++) person(Math.cos(i * 2.4) * (0.15 + (i % 3) * 0.12), Math.sin(i * 2.4) * (0.15 + (i % 3) * 0.12), i);
    if (type === 'protest') g.add(box(0.36, 0.14, 0.02, PROP.white, 0, 0.32, 0.25));
    else if (type === 'siteProtest') g.add(box(0.36, 0.14, 0.02, PROP.white, 0, 0.32, 0.25), box(0.08, 0.3, 0.08, PROP.cone, 0.4, 0, -0.1), box(0.08, 0.3, 0.08, PROP.cone, -0.4, 0, -0.1));
    else g.add(box(0.02, 0.4, 0.02, PROP.dark, 0.3, 0, 0), box(0.12, 0.08, 0.02, PROP.cone, 0.3, 0.4, 0)); // the guide's flag
  } else if (type === 'metelkova') {
    // A crowd in front of a little stage with coloured lights.
    for (let i = 0; i < 10; i++) person(Math.cos(i * 2.1) * (0.1 + (i % 3) * 0.1), 0.15 + Math.sin(i * 2.1) * 0.12, i);
    g.add(box(0.6, 0.06, 0.25, PROP.dark, 0, 0, -0.25));
    PROP.paint.slice(0, 3).forEach((m, i) => g.add(box(0.06, 0.06, 0.06, m, -0.2 + i * 0.2, 0.4, -0.3), box(0.015, 0.34, 0.015, PROP.dark, -0.2 + i * 0.2, 0.06, -0.3)));
  } else if (type === 'graffiti' || type === 'mural') {
    // Two sprayers in hoods (or the finished dragon) on a board by the wall.
    g.add(box(0.6, 0.35, 0.03, PROP.white, 0, 0, -0.3));
    if (type === 'mural') g.add(box(0.5, 0.16, 0.01, PROP.green, 0, 0.1, -0.28), box(0.12, 0.1, 0.01, PROP.green, 0.22, 0.2, -0.28));
    else {
      g.add(box(0.22, 0.1, 0.01, PROP.green, -0.1, 0.12, -0.28));
      person(-0.15, -0.05, 3);
      person(0.15, -0.05, 3);
    }
  } else if (type === 'streetPaper') {
    // The seller with a stack of papers and a customer or two.
    person(0, 0, 4);
    g.add(box(0.12, 0.08, 0.1, PROP.white, 0.12, 0.12, 0.05));
    person(0.3, 0.2, 1);
  } else if (type === 'topping') {
    // Workers in orange around a crate, a little fir tree on a pole.
    for (let i = 0; i < 6; i++) person(Math.cos(i) * 0.25, Math.sin(i) * 0.2, 5);
    g.add(box(0.12, 0.08, 0.1, PROP.dirt, 0, 0, 0), box(0.02, 0.5, 0.02, PROP.dark, 0.3, 0, -0.2), cone(0.08, 0.2, PROP.green, 6, 0.5).translateX(0.3).translateZ(-0.2));
  } else if (type === 'opening') {
    // Two posts with a red ribbon, a small crowd and the camera.
    for (const x of [-0.35, 0.35]) g.add(box(0.03, 0.28, 0.03, PROP.dark, x, 0, 0));
    g.add(box(0.7, 0.04, 0.01, PROP.ribbon, 0, 0.22, 0));
    for (let i = 0; i < 6; i++) person(-0.3 + i * 0.12, 0.28 + (i % 2) * 0.1, i);
    g.add(box(0.1, 0.08, 0.14, PROP.dark, 0.45, 0.25, -0.3), box(0.02, 0.25, 0.02, PROP.dark, 0.45, 0, -0.3));
  } else if (type === 'scooters') {
    for (let i = 0; i < 7; i++) {
      const s = box(0.22, 0.03, 0.06, i % 2 ? PROP.green : PROP.dark, -0.3 + (i % 4) * 0.18, 0.02, -0.15 + Math.floor(i / 4) * 0.25);
      s.rotation.y = i * 0.7;
      g.add(s);
    }
  } else if (type === 'film') {
    g.add(box(0.12, 0.1, 0.18, PROP.dark, 0, 0.25, 0), box(0.02, 0.25, 0.02, PROP.dark, 0, 0, 0));
    for (const x of [-0.35, 0.35]) g.add(box(0.02, 0.45, 0.02, PROP.dark, x, 0, 0.2), box(0.12, 0.1, 0.06, PROP.light, x, 0.45, 0.2));
    person(0.15, -0.2, 2);
  } else {
    // A pit with cones around it (the pothole, the dug-up street).
    g.add(box(0.4, 0.015, 0.3, PROP.dirt, 0, 0.005, 0));
    for (let i = 0; i < 6; i++) g.add(cone(0.035, 0.12, PROP.cone, 8, 0).translateX(Math.cos(i) * 0.3).translateZ(Math.sin(i) * 0.25));
    if (type === 'roadworks') g.add(box(0.5, 0.06, 0.02, PROP.white, 0, 0.12, 0.3), box(0.08, 0.3, 0.08, PROP.cone, -0.35, 0, -0.2));
  }
  return g;
}

/** One cyclist: a figure on a dark bike frame. */
function cyclist(i) {
  const g = new THREE.Group();
  const f = createFigure();
  f.bodyMat.color.set(CROWD_COLORS[i % CROWD_COLORS.length]);
  f.hit.visible = false;
  f.group.position.y = 0.06;
  f.group.scale.setScalar(0.85);
  g.add(f.group, box(0.2, 0.06, 0.02, PROP.bike, 0, 0, 0));
  return g;
}

/** A tag on a city wall: a coloured patch on the side that faces the street. */
function tagMark(state, g, i) {
  const road = [[1, 0], [-1, 0], [0, 1], [0, -1]].find(([dx, dy]) => isWalkable(state.grid[idx(g.x + dx, g.y + dy)]?.type));
  const [dx, dy] = road || [0, 1];
  const pos = tileToWorld(g.x + dx * 0.42, g.y + dy * 0.42);
  const m = box(0.34, 0.16, 0.02, PROP.paint[i % PROP.paint.length], 0, 0.05, 0);
  m.position.x += pos.x;
  m.position.z += pos.z;
  m.position.y += pos.y;
  m.rotation.y = dx ? Math.PI / 2 : 0;
  return m;
}

