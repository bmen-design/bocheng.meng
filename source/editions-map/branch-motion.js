// Filter scroll speed, then ease towards a bounded displacement in CSS pixels.
// A wheel notch and continuous touch scrolling share the same soft onset.
export function createScrollFollow() {
  let speed = 0, offset = 0;
  function reset() { speed = offset = 0; }
  function advance(travel, dt, limit = 8) {
    if (dt <= 0 || (!travel && !speed && !offset)) return offset;
    speed += (travel/dt - speed) * (1 - Math.exp(-dt/.115));
    speed = Math.max(-2200,Math.min(2200,speed));
    const target = limit * Math.tanh(speed/780);
    offset += (target - offset) * (1 - Math.exp(-dt/.10));
    if (!travel && Math.abs(offset) < .01 && Math.abs(target) < .01) reset();
    return offset;
  }
  return {advance,reset};
}

// Work in projected CSS pixels, without feeding back into the layout.
export function createBranchMotion() {
  const joints = new Map();
  const scroll = createScrollFollow();
  let previousY, serial = 0;

  function reset() {
    joints.clear();
    scroll.reset();
    previousY = undefined;
  }

  function advance(nodes, poses, dt, frame) {
    const pageY = frame.scrollY ?? 0;
    const travel = pageY - (previousY ?? pageY) + (frame.wheelTravel ?? 0);
    previousY = pageY;
    const drift = scroll.advance(travel,dt);
    const root = nodes.find(n => n.kind === 'person');
    const parentOf = n => nodes[n.branchChild ? n.branchParentIndex : poses[n.index].parent] ?? root;
    const pulls = frame.projectPulls;
    // A pulled leaf tugs on its joint, which in turn carries the other tips.
    if (pulls?.size) for (const n of nodes) {
      const pull = pulls.get(n.id);
      if (pull && parentOf(n)) parentOf(n).tug = pull;
    }

    serial++;
    for (const n of nodes) {
      if (n.nearDistance < 0 || n.coverOf) continue;
      const parent = parentOf(n);
      const dx = parent ? n.x-parent.x : 0, dy = parent ? n.y-parent.y : 0;
      const length = Math.hypot(dx,dy);
      const trunk = !parent || parent === root || n === root;
      const pull = pulls?.get(n.id);
      const x = n.x + (pull?.screenX ?? 0);
      const y = n.y + (pull?.screenY ?? 0) + (frame.carry ?? 0);
      let s = joints.get(n.id);
      if (!s) {
        s = {x,y, u:0,v:0, vx:0,vy:0, dx:0,dy:0};
        joints.set(n.id,s);
      }
      s.serial = serial;
      // Exact underdamped spring step. Short twigs recover faster, thick
      // stems resist bending and settle sooner than their lighter tips.
      const rate = (trunk ? 32 : 24) / (1 + Math.min(length,280)/480);
      const decay = rate * (trunk ? .78 : .57);
      const freq = Math.sqrt(rate*rate - decay*decay);
      const keep = Math.exp(-decay*dt);
      const sin = keep*Math.sin(freq*dt)/freq, cos = keep*Math.cos(freq*dt);
      const tug = n.tug ?? pulls?.get(parent?.id) ?? parent?.tug;
      const force = tug ? (n.tug ? .22 : .12) / (1+Math.hypot(tug.screenX,tug.screenY)/95) : 0;
      // Move the spring's resting point gently, keeping drag response intact.
      const fx = force ? tug.screenX*force : 0, fy = drift + (force ? tug.screenY*force : 0);
      const u = s.u + s.x-x - fx, v = s.v + s.y-y - fy;
      // Bound stored energy after a fast flick or a perspective change.
      const limit = Math.min(1, 32 / Math.max(1,Math.hypot(u,v)));
      s.u = fx + (cos + decay*sin)*u*limit + sin*s.vx;
      s.v = fy + (cos + decay*sin)*v*limit + sin*s.vy;
      s.vx = (cos - decay*sin)*s.vx - rate*rate*sin*u*limit;
      s.vy = (cos - decay*sin)*s.vy - rate*rate*sin*v*limit;
      s.x = x;
      s.y = y;

      // A stem yields across its axis much more than along its length.
      const axial = .81*(s.u*dx+s.v*dy)/(length*length+1);
      const strength = trunk ? .19 : n.kind === 'decoration' ? .76 : .56;
      const gain = strength / Math.sqrt(1+(s.u*s.u+s.v*s.v)/196);
      const flex = Math.min(1,length/64);
      if (pull || n.id === frame.pivotId) {
        s.dx = s.dy = 0;
      } else if (n.id !== frame.heldId) {
        // Short forks share the main stem's movement at their joint.
        const joint = n.branchChild ? parent?.sway : null;
        s.dx = (s.u-dx*axial)*gain*flex + (joint?.dx ?? 0)*(1-flex);
        s.dy = (s.v-dy*axial)*gain*flex + (joint?.dy ?? 0)*(1-flex);
      }
      n.sway = s;
    }
    for (const [id,s] of joints) if (s.serial !== serial) joints.delete(id);
    for (const n of nodes) {
      if (n.coverOf) n.sway = joints.get(n.coverOf);
      if (!n.sway) continue;
      const {dx,dy} = n.sway;
      n.x += dx;
      n.y += dy;
      if (n.label) { n.label.x += dx; n.label.y += dy; }
    }
  }

  // Deflect the same samples used by the ink, glints and hit tests. Blend
  // along the original arc length so both ends stay welded to their marks.
  function bend(a,b,wire) {
    const {points,length} = wire;
    if (!a.sway && !b.sway) return;
    const ax = a.sway?.dx ?? 0, ay = a.sway?.dy ?? 0;
    const bx = b.sway?.dx ?? 0, by = b.sway?.dy ?? 0;
    const x = b.x-a.x, y = b.y-a.y;
    const u = (a.sway?.u ?? 0) + (b.sway?.u ?? 0);
    const v = (a.sway?.v ?? 0) + (b.sway?.v ?? 0);
    const bow = .13*(v*x-u*y)/(x*x+y*y+1600);
    for (const p of points) {
      // A folded bud still paints a zero-length segment at the joint.
      const t = length ? p.distance/length : 0;
      const f = t*t*(2-t), arch = 4*t*(1-t)*bow;
      p.x += ax + (bx-ax)*f - y*arch;
      p.y += ay + (by-ay)*f + x*arch;
    }
  }
  return {advance,bend,reset};
}
