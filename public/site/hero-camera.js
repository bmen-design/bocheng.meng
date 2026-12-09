// The homepage camera normally frames the selected direction, its return root
// and its fan together. A case header keeps the selected work as its look-at.
import {createCamera as createPortfolioCamera} from '../editions-map/camera.js';

let skill;
export function frameSkill(mark) {
  skill = mark;
}

// The layout sample shows only a short strip of the map. Frame its whole
// labelled branch below the toolbar, leaving the native relative geometry intact.
let scale = 1, panX = 0, panY = 0;
export function fitSampleBranch(nodes, captions, width, height, top, initial = false) {
  let left = Infinity, right = -Infinity, upper = Infinity, lower = -Infinity;
  function include(x, y, w, h) {
    left = Math.min(left, x);
    right = Math.max(right, x + w);
    upper = Math.min(upper, y);
    lower = Math.max(lower, y + h);
  }
  for (const mark of nodes) {
    if (mark.label && mark.nearDistance >= 0 && mark.label.opacity > .12)
      include(mark.x - mark.r, mark.y - mark.r, 2 * mark.r, 2 * mark.r);
  }
  if (!Number.isFinite(left)) return;
  const room = Math.max(1, height - top);
  for (const box of captions) include(box.x, box.y, box.w, box.h);
  const inset = initial ? 24 : 8;
  const fit = Math.min(1 / scale, (width - 2 * inset) / Math.max(1, right - left),
    Math.max(1, room - 2 * inset) / Math.max(1, lower - upper));
  // Labels stay at their original CSS size while marks and wires fit as a group.
  // Even when fixed-size captions fill a very short landscape strip, keep
  // at least one fifth of the native projection so the branch remains visible.
  const target = Math.max(.2 / scale, fit);
  const factor = initial ? target : 1 + (target - 1) * .5;
  scale *= factor;
  panX = width / 2 + factor * (panX - (left + right) / 2);
  panY = top + room / 2 + factor * (panY - (upper + lower) / 2);
}

function sampleProjection(point) {
  if (point) {
    point.x = point.x * scale + panX;
    point.y = point.y * scale + panY;
    point.scale *= scale;
  }
  return point;
}

export function createCamera() {
  const camera = createPortfolioCamera();
  return {
    ...camera,
    ...(new URLSearchParams(location.search).get('layout') === '1' && {
      project: point => sampleProjection(camera.project(point)),
      projectDestination: point => sampleProjection(camera.projectDestination(point)),
      projectRestAnchor: (x, y, z) => sampleProjection(camera.projectRestAnchor(x, y, z))
    }),
    advance(dt, focus, framePoints, entry, works, fan) {
      if (!focus) return camera.advance(dt, focus, framePoints, entry, works, fan);
      const bounds = [];
      if (skill) {
        const point = camera.world(skill.homeX + skill.dx, skill.homeY + skill.dy, skill.worldZ);
        // Symmetric bounds let the native camera fit the parent skill while
        // keeping the project at the optical center on short mobile headers.
        bounds.push(point, {x:2*focus.x - point.x, y:2*focus.y - point.y, z:2*focus.z - point.z});
      }
      camera.advance(dt, focus, bounds, null, [], fan);
    }
  };
}
