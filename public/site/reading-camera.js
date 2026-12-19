// The chapter map keeps its native perspective and orbits its current caption.
import {createCamera as createNativeCamera} from 'archive/camera.js';

let dx = 0, dy = 0, pivot;
let awaitingLayout = false;

// Yaw and pitch in degrees, relative to the reader's own orbit.
const chapterViews = [
  {yaw: 0, pitch: 0},
  {yaw: -12, pitch: 5},
  {yaw: 14, pitch: -3},
  {yaw: -6, pitch: -9},
  {yaw: 9, pitch: 8}
];
// The native camera limits vertical orbit to 1.2 radians in either direction.
const pitchLimit = 1.2 * 180 / Math.PI;
const clampPitch = angle => Math.max(-pitchLimit, Math.min(pitchLimit, angle));

export function releaseReadingPivot() {
  pivot = undefined;
}

export function pinReadingLabel(box) {
  // Labels still describe the old viewport until its replacement frame paints.
  if (awaitingLayout) { awaitingLayout = false; return; }
  // Re-anchor after a label changes sides or size. Following that movement
  // would pull the entire chapter in the opposite direction.
  const track=window.frameElement?.phase;
  if (!box || box.sliding || track && (track.visibility<.65 || track.f>0 && track.f<1))
    return releaseReadingPivot();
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
  // The map document can also open directly at a chapter fragment.
  const poseIndex = window.frameElement?.caseMapRuntime?.poseIndex ?? standalonePoseIndex();
  function standalonePoseIndex() {
    const {chapters} = JSON.parse(document.getElementById('case-content').textContent);
    const slots = new Map(chapters.map(({section}, i) => [section, i ? 1 + (i - 1) % (chapterViews.length - 1) : 0]));
    return section => slots.get(section) ?? 0;
  }
  let middleX = 0, middleY = 0, baseScale = 1, scale = 1, insetY = 0, orbitFactor = 1;
  let pixelsPerDegree = 1, view = chapterViews[0];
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
      point.y = point.y * scale + insetY + dy;
    }
    return point;
  }
  function layoutPoint(x,y) {
    return {x: middleX + (x - middleX - dx) / scale, y: (y - insetY - dy) / scale};
  }
  return {
    ...camera,
    resize(w,h,layoutHeight=h) {
      dx = dy = 0;
      releaseReadingPivot();
      awaitingLayout = true;
      middleX = w / 2;
      middleY = h / 2;
      insetY = 0;
      baseScale = scale = Math.max(1,h) / layoutHeight;
      const orbitSpan = Math.max(340, Math.min(w,layoutHeight) * .85);
      pixelsPerDegree = orbitSpan / 180;
      orbitFactor = orbitSpan / Math.max(340, Math.min(w,h) * .85);
      camera.resize(w,layoutHeight);
    },
    advance(dt, focus, points, ...args) {
      const frame = window.frameElement;
      const section = frame?.dataset.readingChapter || location.hash.slice(1);
      const track=frame?.phase;
      let next = chapterViews[poseIndex(section)];
      if (track) {
        const a=chapterViews[poseIndex(track.start)], b=chapterViews[poseIndex(track.end)];
        next={yaw:a.yaw+(b.yaw-a.yaw)*track.f,pitch:a.pitch+(b.pitch-a.pitch)*track.f};
        if (track.visibility<.6) {
          const decay=Math.exp(-dt*7);
          dx*=decay;
          dy*=decay;
          releaseReadingPivot();
        }
      }
      const angle = frame?.caseMapRuntime?.openingAngle ?? 0;
      if (next.yaw!==view.yaw || next.pitch!==view.pitch || angle !== openingAngle) {
        const yawDelta = next.yaw - view.yaw;
        view = next;
        applyOrbit(yawDelta * pixelsPerDegree, true);
        // Fit the rotated branches before their first frame. The caption
        // fitter still works in screen space, so type stays horizontal.
        openingAngle = angle;
        camera.setRoll(angle * Math.PI / 180);
        if (!track) dx = dy = 0;
        releaseReadingPivot();
      }
      const distance = camera.advance(dt, focus, points, ...args);
      // Tall, narrow openings can push a tip off screen after height scaling.
      // Fit the fully extended tips so the camera stays steady as they unfold.
      if (focus && points?.length && baseScale > 1) {
        const room = Math.max(1, middleX - 12);
        scale = baseScale;
        for (const point of points) {
          const offset = Math.abs(camera.project(point).x - middleX);
          if (offset * scale > room) scale = room / offset;
        }
        insetY = middleY * (1 - scale / baseScale);
      }
      return distance;
    },
    project: (...args) => project(camera.project(...args)),
    projectDestination: (...args) => project(camera.projectDestination(...args)),
    projectRestAnchor: (...args) => project(camera.projectRestAnchor(...args)),
    layoutPoint,
    setPointer: (x,y) => camera.setPointer(x, y == null ? null : (y - insetY) / scale),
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
