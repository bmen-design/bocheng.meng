// The chapter map keeps its original projection. This screen-space pan makes
// the current caption the stationary point of its native camera orbit.
import {createCamera as createNativeCamera} from 'archive/camera.js';

let dx = 0, dy = 0, pivot;

export function releaseReadingPivot() {
  pivot = undefined;
}

export function pinReadingLabel(box) {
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
  function pan(point) {
    if (point) { point.x += dx; point.y += dy; }
    return point;
  }
  return {
    ...camera,
    resize(w,h) {
      dx = dy = 0;
      releaseReadingPivot();
      camera.resize(w,h);
    },
    project: (...args) => pan(camera.project(...args)),
    projectDestination: (...args) => pan(camera.projectDestination(...args)),
    projectRestAnchor: (...args) => pan(camera.projectRestAnchor(...args)),
    dragPoint: (node,x,y) => camera.dragPoint(node, x-dx, y-dy)
  };
}
