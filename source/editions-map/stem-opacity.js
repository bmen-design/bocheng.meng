export const stemFadeEnd = .75;

// Measure from the parent node, even for a glint travelling back along the stem.
export function stemOpacity(edge, t) {
  const startOpacity = edge.homeTrunk ? .5 : .25;
  const distance = edge.t0 + (edge.t1 - edge.t0) * t;
  const progress = Math.min(1, Math.max(0, distance / stemFadeEnd));
  return startOpacity + (1 - startOpacity) * progress;
}
