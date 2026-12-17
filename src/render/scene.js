// MapView: the Three.js side of the game. Reads game state, never changes it.
// Input is reported through `onHover` / `onClick` callbacks; the UI decides what to do.

import * as THREE from 'three';
import { CameraController } from './camera.js';
import { World } from './world.js';
import { CitizenLayer } from './citizens.js';
import { Preview } from './preview.js';
import { EnvyOverlay } from './overlay.js';
import { Effects } from './effects.js';
import { Labels } from './labels.js';
import { MapEventLayer } from './mapEvents.js';
import { MayorActor } from './mayor.js';
import { VehicleLayer } from './vehicles.js';
import { KrpanLayer } from './krpan.js';
import { tileToWorld } from './coords.js';
import { worldToTile } from './coords.js';
import { inBounds, landmarkById } from '../game/map.js';
import { SPOTS, CAMERA } from '../maps/ljubljana.js';
import { districtStats } from '../game/stats.js';
import { seasonOf } from '../game/seasons.js';
import { disconnectedBuildings } from '../game/roads.js';
import { projectById, projectPoint, projectPins } from '../game/projects.js';

export class MapView {
  constructor(container, game) {
    this.container = container;
    this.game = game;
    this.onHover = () => {};
    this.onClick = () => {};
    // Drag-to-build (roads): onPaint({ start, end }) while dragging, onPaintEnd({ start, end }) on release.
    this.onPaint = () => {};
    this.onPaintEnd = () => {};
    this.paintEnabled = false;
    this.paint = null; // { start, end } while dragging

    this.renderer = new THREE.WebGLRenderer({ antialias: true });
    // One pixel per screen pixel, also on Retina: a quarter of the work, and hardly visible in this style.
    this.renderer.setPixelRatio(1);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    // The city stands still: shadows are redrawn only when the view or the city changes (see update).
    this.renderer.shadowMap.autoUpdate = false;
    this.shadowKey = '';
    this.shadowSweep = 0;
    container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.controls = new CameraController(this.renderer.domElement);
    this.camera = this.controls.camera;
    this.addLights();

    const state = game.state;
    this.world = new World(this.scene, state);
    this.citizens = new CitizenLayer(this.scene, game);
    this.preview = new Preview(this.scene);
    this.overlay = new EnvyOverlay(this.scene);
    this.effects = new Effects(this.scene);
    this.mapEvents = new MapEventLayer(this.scene);
    this.mayor = new MayorActor(this.scene, this.citizens);
    this.vehicles = new VehicleLayer(this.scene, game, this.effects);
    this.krpan = new KrpanLayer(this.scene, game);
    // Season and weather (a loaded game may also already be snowing or partying).
    this.applyWeather();
    if (state.party) this.effects.startParty(state.party);
    if (state.gathering) this.effects.startGathering(state.gathering);

    const labelLayer = document.createElement('div');
    labelLayer.className = 'label-layer';
    container.appendChild(labelLayer);
    this.labels = new Labels(labelLayer, this.camera);
    this.labels.syncDistricts(state);
    this.noRoad = disconnectedBuildings(state);

    this.raycaster = new THREE.Raycaster();
    // Start over the old town.
    const start = landmarkById(SPOTS.start);
    if (start) this.controls.lookAt(tileToWorld(start.x, start.y), CAMERA.zoom);
    this.pointer = null; // { x, y, clientX, clientY } relative to the canvas
    this.hover = { tile: null, citizenId: null };
    this.selectedId = null; // citizen whose popup is open
    this.downAt = null;
    this.time = 0;

    this.bindInput();
    this.bindGame();
    this.resize();
    new ResizeObserver(() => this.resize()).observe(container);
  }

  addLights() {
    this.scene.add(new THREE.HemisphereLight('#e8f4ff', '#5d7a3e', 1.6));
    const sun = new THREE.DirectionalLight('#fff1d6', 2.4);
    sun.position.set(9, 16, 6);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    // The map is big: the shadows only cover the area around the view and follow it.
    const s = sun.shadow.camera;
    s.left = -16;
    s.right = 16;
    s.top = 16;
    s.bottom = -16;
    s.near = 1;
    s.far = 60;
    sun.shadow.bias = -0.0008;
    this.sun = sun;
    this.sunOffset = sun.position.clone();
    this.scene.add(sun, sun.target);
  }

  bindInput() {
    const dom = this.renderer.domElement;
    dom.addEventListener('pointermove', (e) => {
      const r = dom.getBoundingClientRect();
      this.pointer = { x: e.clientX - r.left, y: e.clientY - r.top, clientX: e.clientX, clientY: e.clientY };
      this.pointerMoved = true;
    });
    dom.addEventListener('pointerleave', () => {
      this.pointer = null;
      this.setHover(null, null);
    });
    dom.addEventListener('pointerdown', (e) => {
      // The right button cancels a drag in progress.
      if (e.button === 2 && this.paint) {
        this.paint = null;
        this.onPaint(null);
      }
      if (e.button !== 0) return;
      this.downAt = { x: e.clientX, y: e.clientY };
      if (this.paintEnabled) {
        this.pick();
        if (this.hover.tile && this.hover.citizenId == null && !this.hover.mapEvent && !this.hover.krpan) {
          this.paint = { start: this.hover.tile, end: this.hover.tile };
          dom.setPointerCapture(e.pointerId); // a release outside the canvas still ends the drag
          this.onPaint(this.paint);
        }
      }
    });
    dom.addEventListener('pointerup', (e) => {
      if (e.button === 0 && this.paint) {
        const p = this.paint;
        this.paint = null;
        this.downAt = null;
        this.onPaintEnd(p);
        return;
      }
      if (e.button !== 0 || !this.downAt) return;
      const moved = Math.hypot(e.clientX - this.downAt.x, e.clientY - this.downAt.y);
      this.downAt = null;
      if (moved > 6) return;
      this.pick();
      this.onClick({
        tile: this.hover.tile,
        citizenId: this.hover.citizenId,
        mapEvent: this.hover.mapEvent,
        krpan: this.hover.krpan,
        point: this.hoverPoint,
        clientX: e.clientX,
        clientY: e.clientY,
      });
    });
  }

  bindGame() {
    const g = this.game;
    g.on('tile', ({ x, y }) => {
      this.world.updateAround(x, y);
      this.noRoad = disconnectedBuildings(this.game.state); // roads may have appeared or vanished
    });
    g.on('snow', () => this.applyWeather());
    g.on('month', () => this.applyWeather());
    // Citizens follow the game state on their own (party, protest); only effects need events.
    g.on('party-start', (site) => this.effects.startParty(site));
    g.on('party-end', () => this.effects.endParty());
    g.on('gathering-start', (gathering) => this.effects.startGathering(gathering));
    g.on('gathering-end', () => this.effects.endGathering());
    g.on('state', () => this.refreshOverlay());
    g.on('projects', () => this.world.syncProjects());
  }

  applyWeather() {
    const s = this.game.state;
    this.effects.setWeather(seasonOf(s.month), s.snow);
  }

  resize() {
    const w = this.container.clientWidth;
    const h = this.container.clientHeight;
    this.renderer.setSize(w, h);
    this.controls.resize(w, h);
  }

  /** World positions the mayor can walk to. */
  tileWorld(x, y) {
    return tileToWorld(x, y);
  }

  /** Where the rare visitor is right now (null when he isn't around). */
  krpanWorld() {
    const p = this.krpan.position;
    return p ? new THREE.Vector3(p.x, 0, p.z) : null;
  }

  citizenWorld(id) {
    return this.citizens.figureById(id).pos;
  }

  /** Ground position of the current live event, or null when there is none. */
  /** Where a project is on the map (for the 📍 button and the pins). */
  projectWorld(id) {
    const p = projectById(id);
    const at = p && projectPoint(p);
    return at ? tileToWorld(at.x - 0.5, at.y - 0.5) : null;
  }

  eventWorld() {
    if (!this.game.state.mapEvent || !this.mapEvents.hit) return null;
    const p = this.mapEvents.hit.position;
    return new THREE.Vector3(p.x, 0, p.z);
  }

  /** Screen (client) position of a citizen's head, for UI that follows them. */
  citizenScreenPos(id) {
    const f = this.citizens.figureById(id);
    const p = this.labels.project({ x: f.pos.x, y: 0.32, z: f.pos.z });
    const r = this.renderer.domElement.getBoundingClientRect();
    return { x: r.left + p.x, y: r.top + p.y, inside: p.x >= 0 && p.y >= 0 && p.x <= r.width && p.y <= r.height };
  }

  rotate(dir) {
    this.controls.rotate(dir);
  }

  setOverlay(on) {
    this.overlay.visible = on;
    this.refreshOverlay();
  }

  refreshOverlay() {
    if (!this.overlay.visible) {
      this.labels.setDistrictExtras(null);
      return;
    }
    this.overlay.update(this.game.state);
    const stats = districtStats(this.game.state);
    this.labels.setDistrictExtras(new Map(stats.map((s) => [s.district.id, `fovšija ${Math.round(s.envy)}`])));
  }

  /** Turns drag-to-build on or off (the left button then draws instead of panning). */
  setPaintEnabled(on) {
    this.paintEnabled = on;
    this.controls.leftPan = !on;
    if (!on && this.paint) {
      this.paint = null;
      this.onPaint(null);
    }
  }

  /** Raycasts the pointer against citizens first, then the ground. */
  pick() {
    if (!this.pointer) return;
    const w = this.container.clientWidth;
    const h = this.container.clientHeight;
    const ndc = new THREE.Vector2((this.pointer.x / w) * 2 - 1, -(this.pointer.y / h) * 2 + 1);
    this.raycaster.setFromCamera(ndc, this.camera);

    // Live events win over citizens: they're urgent and short. So does the rare visitor.
    const krpanHit = this.raycaster.intersectObjects(this.krpan.hitboxes, false).length > 0;
    const eventHit = krpanHit || this.raycaster.intersectObjects(this.mapEvents.hitboxes, false).length > 0;
    const mayorHit = !eventHit && this.raycaster.intersectObjects(this.mayor.hitboxes, false).length > 0;
    const hits = eventHit || mayorHit ? [] : this.raycaster.intersectObjects(this.citizens.hitboxes, false);
    const citizenId = hits.length ? hits[0].object.userData.citizenId : null;

    // The ground has hills and a river bed: raycast against the terrain itself.
    let tile = null;
    this.hoverPoint = null;
    const ground = this.raycaster.intersectObjects(this.world.pickables, false)[0];
    if (ground) {
      const p = ground.point;
      this.hoverPoint = p.clone();
      const t = worldToTile(p.x, p.z);
      if (inBounds(t.x, t.y)) tile = t;
    }
    this.setHover(tile, citizenId, eventHit && !krpanHit, mayorHit, krpanHit);
  }

  setHover(tile, citizenId, mapEvent = false, mayor = false, krpan = false) {
    const prev = this.hover;
    const sameTile = (prev.tile && tile && prev.tile.x === tile.x && prev.tile.y === tile.y) || (!prev.tile && !tile);
    const changed = !sameTile || prev.citizenId !== citizenId || prev.mapEvent !== mapEvent || prev.mayor !== mayor || prev.krpan !== krpan;
    this.hover = { tile, citizenId, mapEvent, mayor, krpan };
    if (this.paint && tile && (tile.x !== this.paint.end.x || tile.y !== this.paint.end.y)) {
      this.paint = { start: this.paint.start, end: tile };
      this.onPaint(this.paint);
    }
    if (changed || this.pointerMoved) {
      this.pointerMoved = false;
      this.onHover({
        tile,
        citizenId,
        mapEvent,
        mayor,
        krpan,
        clientX: this.pointer?.clientX ?? 0,
        clientY: this.pointer?.clientY ?? 0,
      });
    }
  }

  update(dt) {
    // When the game is paused the world freezes (citizens, party, snow, smoke, bubbles);
    // only the camera keeps working.
    const worldDt = this.game.paused ? 0 : dt;
    this.time += worldDt;
    this.controls.update(dt);
    this.world.flush();
    // The sun (and its shadows) follow the view.
    const target = this.controls.target;
    this.sun.position.copy(target).add(this.sunOffset);
    this.sun.target.position.copy(target);
    // Citizens move under a still mouse, so re-pick every frame.
    if (this.pointer && !this.controls.panning) this.pick();
    const state = this.game.state;
    this.mapEvents.update(worldDt, state);
    this.citizens.update(worldDt, this.hover.citizenId, this.selectedId, this.mapEvents.threat, Math.min(3, Math.max(1, state.speed)));
    // The mayor hurries along with the game speed, so events stay reachable at 2× and 3×.
    this.mayor.update(worldDt, Math.min(3, Math.max(1, state.speed)));
    this.vehicles.update(worldDt, Math.min(3, Math.max(1, state.speed)));
    this.krpan.update(worldDt, state);
    this.effects.update(worldDt, this.time, this.game.state.party ? this.citizens.dancers() : [], this.game.state, this.citizens.gatherers());
    this.labels.update(worldDt, this.game.state, this.citizens);
    this.labels.updateEventMarker(state.mapEvent ? this.game.describeMapEvent() : null, this.mapEvents.anchor);
    this.labels.updateRibbonMarkers(this.game.pendingRibbons());
    this.labels.updateNoRoadMarkers(this.noRoad);
    this.labels.updateProjectPins(projectPins(state));
    this.labels.updateEmotes(worldDt);
    this.updateShadows(dt);
    this.renderer.render(this.scene, this.camera);
  }

  /**
   * Shadows are drawn only by the still city (terrain, buildings, landmarks, projects) and redrawn only
   * when the camera or the city changes. Everything that moves (figures, cars, events, effects) casts
   * none, or its shadow would stay behind.
   */
  updateShadows(dt) {
    // Once a second, switch off shadows of whatever moving things appeared since.
    this.shadowSweep -= dt;
    if (this.shadowSweep <= 0) {
      this.shadowSweep = 1;
      for (const child of this.scene.children) {
        if (child === this.world.root) continue;
        child.traverse((o) => {
          if (o.castShadow) o.castShadow = false;
        });
      }
    }
    const c = this.controls;
    const key = `${c.target.x.toFixed(2)},${c.target.z.toFixed(2)},${this.camera.zoom.toFixed(3)},${c.azimuth.toFixed(3)},${this.world.version}`;
    if (key !== this.shadowKey) {
      this.shadowKey = key;
      this.renderer.shadowMap.needsUpdate = true;
    }
  }
}
