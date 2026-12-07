// The homepage camera normally frames the selected direction, its return root
// and its fan together. A case header keeps the selected work as its look-at.
import {createCamera as createPortfolioCamera} from '../editions-map/camera.js';

let skill;
export function frameSkill(mark) {
  skill = mark;
}

export function createCamera() {
  const camera = createPortfolioCamera();
  return {
    ...camera,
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
