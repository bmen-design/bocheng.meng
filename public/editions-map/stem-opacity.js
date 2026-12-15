export const stemFadeEnd = .75;
export const stemVisibilityThreshold = .005;

// Apply once to the freshly assembled frame, after rest/hover colours resolve
// and before camera depth and the parent-to-tip gradient. Partial strokes are
// travelling glints on top of the line. Keep their transparent tails intact.
export function liftStemOpacity({edges, packed}) {
  const strokes = packed.edges;
  for (let i = 0; i < edges.length; i++) {
    const edge = edges[i];
    if (edge.t0 !== 0 || edge.t1 !== 1) continue;
    const start = i * 20 + 11, end = start + 4;
    // Never bring a retiring cross-link back into the pointer hit test.
    if (Math.max(strokes[start], strokes[end]) <= stemVisibilityThreshold) continue;
    if (strokes[start] > 0) strokes[start] = Math.min(1, strokes[start] + .20);
    if (strokes[end] > 0) strokes[end] = Math.min(1, strokes[end] + .20);
  }
}

// Measure from the parent node, even for a glint travelling back along the stem.
export function stemOpacity(edge, t) {
  const startOpacity = edge.homeTrunk ? .5 : .25;
  const distance = edge.t0 + (edge.t1 - edge.t0) * t;
  const progress = Math.min(1, Math.max(0, distance / stemFadeEnd));
  return startOpacity + (1 - startOpacity) * progress;
}
