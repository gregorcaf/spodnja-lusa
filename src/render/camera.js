// Isometric orthographic camera: wheel zoom toward the cursor, drag to pan (left or right button), animated 90° rotation.

import * as THREE from 'three';
import { mapHalfSize } from './coords.js';

const ELEVATION = Math.atan(1 / Math.SQRT2); // classic isometric angle (~35.26°)
const DISTANCE = 120; // far enough that the whole map stays in front of the camera
const VIEW_HEIGHT = 16.5; // world units visible vertically at zoom 1
// A left press only becomes a pan after this many pixels, so ordinary clicks stay clicks
// (the scene ignores a click that moved more than this, see scene.js).
const DRAG_THRESHOLD = 6;

export class CameraController {
  constructor(dom) {
    this.dom = dom;
    this.camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 1, 400);
    this.target = new THREE.Vector3(0, 0, 0);
    // Looking from the south-east: the castle hill and the Alps behind it, like the postcards.
    // (The sun stays in the south-east, so its shadows fall away from the viewer.)
    this.azimuth = 0; // from the south: north is up, like on a map
    this.goalAzimuth = this.azimuth;
    this.camera.zoom = 1;
    this.panning = false;
    this.lastPointer = null;
    this.press = null; // { x, y, button } while a button is held on the map
    this.leftPan = true; // false while a drag-to-build tool owns the left button

    dom.addEventListener('wheel', (e) => this.onWheel(e), { passive: false });
    dom.addEventListener('pointerdown', (e) => this.onPointerDown(e));
    window.addEventListener('pointermove', (e) => this.onPointerMove(e));
    window.addEventListener('pointerup', (e) => this.onPointerUp(e));
    dom.addEventListener('contextmenu', (e) => e.preventDefault());
  }

  resize(width, height) {
    const aspect = width / Math.max(1, height);
    const h = VIEW_HEIGHT / 2;
    this.camera.left = -h * aspect;
    this.camera.right = h * aspect;
    this.camera.top = h;
    this.camera.bottom = -h;
    this.camera.updateProjectionMatrix();
  }

  /** Moves the view to a point (and optionally a zoom) at once. */
  lookAt(point, zoom = null) {
    this.target.set(point.x, 0, point.z);
    if (zoom) {
      this.camera.zoom = zoom;
      this.camera.updateProjectionMatrix();
    }
  }

  rotate(dir) {
    this.goalAzimuth += (dir * Math.PI) / 2;
  }

  /** Ground distance of one screen pixel at the current zoom. */
  worldPerPixel() {
    return (this.camera.top - this.camera.bottom) / this.camera.zoom / this.dom.clientHeight;
  }

  /** Ground directions of the screen's x axis and of »up« on the screen. */
  screenAxes() {
    return {
      right: new THREE.Vector3(Math.cos(this.azimuth), 0, -Math.sin(this.azimuth)),
      forward: new THREE.Vector3(-Math.sin(this.azimuth), 0, -Math.cos(this.azimuth)),
    };
  }

  /** Zooms toward the point under the cursor: that spot of the map stays where the mouse is. */
  onWheel(e) {
    e.preventDefault();
    const before = this.worldPerPixel();
    const z = this.camera.zoom * Math.exp(-e.deltaY * 0.0015);
    this.camera.zoom = THREE.MathUtils.clamp(z, 0.25, 4);
    this.camera.updateProjectionMatrix();
    const rect = this.dom.getBoundingClientRect();
    const px = e.clientX - rect.left - rect.width / 2;
    const py = e.clientY - rect.top - rect.height / 2;
    const shrink = before - this.worldPerPixel();
    const { right, forward } = this.screenAxes();
    this.target.addScaledVector(right, px * shrink);
    this.target.addScaledVector(forward, (-py * shrink) / Math.sin(ELEVATION));
    this.clampTarget();
  }

  /** Panning (and zooming) stops a little beyond the edge of the map. */
  clampTarget() {
    const half = mapHalfSize();
    this.target.x = THREE.MathUtils.clamp(this.target.x, -half.x - 2, half.x + 2);
    this.target.z = THREE.MathUtils.clamp(this.target.z, -half.z - 2, half.z + 2);
  }

  onPointerDown(e) {
    if (e.button !== 0 && e.button !== 2) return;
    this.press = { x: e.clientX, y: e.clientY, button: e.button };
    this.lastPointer = { x: e.clientX, y: e.clientY };
    // The right button always pans; the left one only once it is dragged (see onPointerMove).
    if (e.button === 2) this.startPan();
  }

  startPan() {
    this.panning = true;
    this.dom.style.cursor = 'grabbing';
  }

  onPointerMove(e) {
    if (this.press && !this.panning && (this.press.button !== 0 || this.leftPan) && Math.hypot(e.clientX - this.press.x, e.clientY - this.press.y) > DRAG_THRESHOLD) {
      this.startPan();
    }
    if (!this.panning) return;
    const dx = e.clientX - this.lastPointer.x;
    const dy = e.clientY - this.lastPointer.y;
    this.lastPointer = { x: e.clientX, y: e.clientY };

    const worldPerPixel = this.worldPerPixel();
    // Horizontal screen axis maps directly to ground; vertical is foreshortened by the elevation.
    const { right, forward } = this.screenAxes();
    this.target.addScaledVector(right, -dx * worldPerPixel);
    this.target.addScaledVector(forward, (dy * worldPerPixel) / Math.sin(ELEVATION));
    this.clampTarget();
  }

  onPointerUp(e) {
    if (!this.press || e.button !== this.press.button) return;
    this.press = null;
    if (!this.panning) return;
    this.panning = false;
    this.dom.style.cursor = '';
  }

  update(dt) {
    // Smooth rotation toward the goal angle.
    const diff = this.goalAzimuth - this.azimuth;
    this.azimuth += Math.abs(diff) < 0.001 ? diff : diff * Math.min(1, dt * 8);

    const c = this.camera;
    const horiz = Math.cos(ELEVATION) * DISTANCE;
    c.position.set(
      this.target.x + Math.sin(this.azimuth) * horiz,
      this.target.y + Math.sin(ELEVATION) * DISTANCE,
      this.target.z + Math.cos(this.azimuth) * horiz,
    );
    c.lookAt(this.target);
    c.updateMatrixWorld();
  }
}
