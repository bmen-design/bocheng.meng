// The chapter map keeps its native perspective and orbits its current caption.
import {createCamera as createNativeCamera} from 'archive/camera.js';

let dx = 0, dy = 0, pivot;
let awaitingLayout = false;

// Yaw and pitch in degrees, relative to the reader's own orbit.
const chapterViews = new Map([
  ['overview',   {yaw: 0, pitch: 0}],
  ['context',    {yaw: -12, pitch: 5}],
  ['process',    {yaw: 14, pitch: -3}],
  ['design',     {yaw: -6, pitch: -9}],
  ['reflection', {yaw: 9, pitch: 8}]
]);
// The native camera limits vertical orbit to 1.2 radians in either direction.
const pitchLimit = 1.2 * 180 / Math.PI;
const clampPitch = angle => Math.max(-pitchLimit, Math.min(pitchLimit, angle));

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
  let pixelsPerDegree = 1, view = chapterViews.get('overview');
  let openingAngle = 0;
  let readerPitch = 0, appliedPitch = 0;
  function applyOrbit(horizontalPixels, direct) {
    const pitch = clampPitch(readerPitch + view.pitch);
    camera.orbit(horizontalPixels, (appliedPitch - pitch) * pixelsPerDegree, direct);
    appliedPitch = pitch;
  }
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
      const orbitSpan = Math.max(340, Math.min(w,layoutHeight) * .85);
      pixelsPerDegree = orbitSpan / 180;
      orbitFactor = orbitSpan / Math.max(340, Math.min(w,h) * .85);
      camera.resize(w,layoutHeight);
    },
    advance(...args) {
      const frame = window.frameElement;
      const section = frame?.dataset.readingChapter || location.hash.slice(1);
      const next = chapterViews.get(section) ?? chapterViews.get('overview');
      const angle = frame?.caseMapRuntime?.openingAngle ?? 0;
      if (next !== view || angle !== openingAngle) {
        const yawDelta = next.yaw - view.yaw;
        view = next;
        applyOrbit(yawDelta * pixelsPerDegree, true);
        // Fit the rotated branches before their first frame. The caption
        // fitter still works in screen space, so type stays horizontal.
        openingAngle = angle;
        camera.setRoll(angle * Math.PI / 180);
        dx = dy = 0;
        releaseReadingPivot();
      }
      return camera.advance(...args);
    },
    project: (...args) => project(camera.project(...args)),
    projectDestination: (...args) => project(camera.projectDestination(...args)),
    projectRestAnchor: (...args) => project(camera.projectRestAnchor(...args)),
    layoutPoint,
    setPointer: (x,y) => camera.setPointer(x, y == null ? null : y / scale),
    orbit(x,y,direct) {
      readerPitch = clampPitch(readerPitch - y * orbitFactor / pixelsPerDegree);
      applyOrbit(x * orbitFactor, direct);
    },
    dragPoint(node,x,y) {
      const p = layoutPoint(x,y);
      return camera.dragPoint(node,p.x,p.y);
    }
  };
}
