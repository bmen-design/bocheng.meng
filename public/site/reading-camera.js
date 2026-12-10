// The chapter map keeps its native perspective and orbits its current caption.
import {createCamera as createNativeCamera} from 'archive/camera.js';

let dx = 0, dy = 0, pivot;
let awaitingLayout = false;

export function releaseReadingPivot() {
  pivot = undefined;
}

export function pinReadingLabel(box) {
  // Labels still describe the old viewport until its replacement frame paints.
  if (awaitingLayout) { awaitingLayout = false; return; }
  if (!box) return releaseReadingPivot();
  const x = box.x + box.w / 2, y = box.y + box.h / 2;
  if (!pivot || box.id !== pivot.id || box.side !== pivot.side) {
    pivot = {id:box.id, side:box.side, x, y};
    return;
  }
  dx += pivot.x - x;
  dy += pivot.y - y;
}

export function createCamera() {
  const camera = createNativeCamera();
  let middleX = 0, scale = 1, orbitFactor = 1;
  function project(point) {
    if (point) {
      point.x = middleX + (point.x - middleX) * scale + dx;
      point.y = point.y * scale + dy;
    }
    return point;
  }
  function layoutPoint(x,y) {
    return {x: middleX + (x - middleX - dx) / scale, y: (y - dy) / scale};
  }
  return {
    ...camera,
    resize(w,h,layoutHeight=h) {
      dx = dy = 0;
      releaseReadingPivot();
      awaitingLayout = true;
      middleX = w / 2;
      scale = Math.max(1,h) / layoutHeight;
      orbitFactor = Math.max(340, Math.min(w,layoutHeight) * .85) / Math.max(340, Math.min(w,h) * .85);
      camera.resize(w,layoutHeight);
    },
    project: (...args) => project(camera.project(...args)),
    projectDestination: (...args) => project(camera.projectDestination(...args)),
    projectRestAnchor: (...args) => project(camera.projectRestAnchor(...args)),
    layoutPoint,
    setPointer: (x,y) => camera.setPointer(x, y == null ? null : y / scale),
    orbit: (x,y,direct) => camera.orbit(x * orbitFactor, y * orbitFactor, direct),
    dragPoint(node,x,y) {
      const p = layoutPoint(x,y);
      return camera.dragPoint(node,p.x,p.y);
    }
  };
}
