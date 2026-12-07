const reach = 6, release = 9;

// Register the projected polylines already used by the painter. Their bounds
// are only calculated when the mouse actually needs to test this frame.
export function createStemBrush({sticky = true} = {}) {
  const wires = [];
  let count = 0, active = null;

  function beginFrame() {
    wires.length = count;
    count = 0;
  }
  function add(source, target, points, kind) {
    if (points.length < 2) return;
    const wire = wires[count] ?? (wires[count] = {});
    wire.source = source;
    wire.target = target;
    wire.kind = kind;
    wire.points = points;
    wire.bounded = false;
    count++;
  }
  function distance(wire, x, y, radius) {
    const {points} = wire;
    if (wire.bounded && (x < wire.left-radius || x > wire.right+radius ||
      y < wire.top-radius || y > wire.bottom+radius)) return Infinity;
    let left = Infinity, right = -Infinity, top = Infinity, bottom = -Infinity;
    let closest = Infinity;
    for (let i = 1; i < points.length; i++) {
      const a = points[i-1], b = points[i];
      // sampleWire marks the entire subsegment ending at b as hidden.
      if (b.hidden) continue;
      const lowX = Math.min(a.x,b.x), highX = Math.max(a.x,b.x);
      const lowY = Math.min(a.y,b.y), highY = Math.max(a.y,b.y);
      if (!wire.bounded) {
        left = Math.min(left,lowX); right = Math.max(right,highX);
        top = Math.min(top,lowY); bottom = Math.max(bottom,highY);
      }
      if (x < lowX-radius || x > highX+radius || y < lowY-radius || y > highY+radius) continue;
      const dx = b.x-a.x, dy = b.y-a.y, lengthSquared = dx*dx+dy*dy;
      const t = lengthSquared ? Math.max(0,Math.min(1,((x-a.x)*dx+(y-a.y)*dy)/lengthSquared)) : 0;
      const ex = x-a.x-t*dx, ey = y-a.y-t*dy;
      closest = Math.min(closest, ex*ex+ey*ey);
    }
    if (!wire.bounded) Object.assign(wire,{left,right,top,bottom,bounded:true});
    return closest;
  }
  function at(x, y, radius = reach) {
    const releaseRadius = Math.max(release,radius+3);
    let best = null, bestDistance = radius*radius, heldDistance = Infinity;
    for (let i = 0; i < count; i++) {
      const wire = wires[i], held = sticky && active && wire.source === active.source && wire.target === active.target;
      const d = distance(wire, x, y, held ? releaseRadius : radius);
      if (held) heldDistance = Math.min(heldDistance,d);
      if (d <= bestDistance && (sticky || !best || d < bestDistance)) { bestDistance = d; best = wire; }
    }
    // Keep tiny hand movements at curve crossings from switching flowers.
    if (heldDistance <= releaseRadius*releaseRadius && (!best || heldDistance <= bestDistance+4)) {
      active.distance = Math.sqrt(heldDistance);
      return active;
    }
    active = best ? {source:best.source, target:best.target, kind:best.kind, distance:Math.sqrt(bestDistance)} : null;
    return active;
  }
  return {beginFrame, add, at, clear() { active = null; }};
}
