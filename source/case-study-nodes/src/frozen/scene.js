import {createCamera} from './camera.js?v=aa3b1d7c';
import {CanvasRenderer, createRenderer} from './vendor/graph-renderer.js?v=744a0b31';
import {flowerOffset} from './flower-layout.js';
import {createStemBrush} from './stem-brush.js';

const NODE_STRIDE = 16;
const EDGE_STRIDE = 20;
const phoneDecorativeReach = 1.22;
const decorativeRestOpacity = .40;
const lerp = (a, b, t) => a + (b - a) * t;
const clamp = (v, min, max) => Math.min(max, Math.max(min, v));
const middleBand = [-.20,-.04], farBand = [.12,.32];
// A long straight link may cross both ramps in one draw. Sample each ramp
// in world space; a constant-opacity plateau needs only its two endpoints.
const depthStops = [middleBand,farBand].flatMap(([lo,hi]) =>
  Array.from({length:7},(_,i) => lerp(lo,hi,i/6)));
const reversedDepthStops = [...depthStops].reverse();

function smoothStep(lo,hi,value) {
  const t=clamp((value-lo)/(hi-lo),0,1);
  return t*t*(3-2*t);
}

// A distant flower can swing in front of the camera during a case-map orbit.
// Let its ink disappear before the hard near-plane clip removes its geometry.
function nearInk(scale) {
  return 1 - smoothStep(2.7, 4.9, scale);
}

function depthOpacity({backgroundWeight=0,overviewWeight=0,decorativeOverview=0},depth,compactness) {
  if (!backgroundWeight && !overviewWeight) return 1;
  const middle=smoothStep(middleBand[0],middleBand[1],depth), far=smoothStep(farBand[0],farBand[1],depth);
  const bands=middle+far;
  const decorativeOpacity=decorativeRestOpacity*(1-lerp(.31,.40,compactness)*bands);
  const loss=lerp(.18*bands,1-decorativeOpacity,decorativeOverview);
  return 1-.5*backgroundWeight-(.5*backgroundWeight+overviewWeight)*loss;
}

function noise(id) {
  let h = 2166136261;
  for (let i = 0; i < id.length; i++) h = Math.imul(h ^ id.charCodeAt(i), 16777619);
  h = Math.imul(h ^ (h >>> 16), 0x45d9f3b);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

function reserve(buffer, length) {
  if (length <= buffer.length) return buffer;
  const grown = new Float32Array(Math.max(length, buffer.length * 2));
  grown.set(buffer);
  return grown;
}

// A hub has three shared directions that its stems leave along. Neighbouring
// spokes favour the same direction and fan apart on the way to their tips.
// Blend continuously so a drifting or dragged node can cross between groups.
function createStemDirections(id) {
  const phase = noise(id + '/angle') * Math.PI * 2;
  return Array.from({length: 3}, (_, i) => {
    const angle = phase + i * Math.PI * 2 / 3;
    const z = (noise(id + '/incline/' + i) - 0.5) * 1.4;
    const radius = Math.sqrt(1 - z*z);
    return {x:Math.cos(angle)*radius, y:Math.sin(angle)*radius, z};
  });
}

function stemControls(start, end, directions, variation, visibleSpan, bendScale, opening, unit) {
  const dx = end.x - start.x, dy = end.y - start.y, dz = end.z - start.z;
  const length = Math.hypot(dx,dy,dz);
  if (length < 1e-6) return [start, end];
  let x = 0, y = 0, z = 0, sum = 0;
  for (const axis of directions) {
    const alignment = (dx*axis.x + dy*axis.y + dz*axis.z) / length;
    const weight = Math.exp(5 * alignment);
    x += weight * axis.x; y += weight * axis.y; z += weight * axis.z;
    sum += weight;
  }
  // Only the transverse component bends the stem. Projecting it off the
  // chord keeps elongated stems from doubling back towards their own hub.
  x /= sum; y /= sum; z /= sum;
  const parallel = (x*dx + y*dy + z*dz) / (length*length);
  x -= dx*parallel; y -= dy*parallel; z -= dz*parallel;
  // A long stem seen nearly end-on has a short silhouette. Limit its bend
  // by the front-view chord too, otherwise it curls back across its hub.
  const departure = Math.min(length * .48, visibleSpan * (.40 + .10 * variation)) * bendScale;
  const arrival = departure * (variation < .27 ? -.46 : .56);
  // Turn the second handle around the chord. Neighbours leave the hub in
  // a bundle, but their approach to the tip has a different plane of bend.
  const twist = departure * (.40 + .35 * variation) * (directions[0].z < 0 ? -1 : 1);
  const base = {
    x:start.x + dx*.19 + x*departure,
    y:start.y + dy*.19 + y*departure,
    z:start.z + dz*.19 + z*departure
  }, tip = {
    x:start.x + dx*.73 + x*arrival + (dy*z - dz*y)/length*twist,
    y:start.y + dy*.73 + y*arrival + (dz*x - dx*z)/length*twist,
    z:start.z + dz*.73 + z*arrival + (dx*y - dy*x)/length*twist
  };
  if (opening > 0) {
    // Open away from the common departure direction. The outer half of the
    // stem turns more than its base; the tip and its label stay attached.
    const travel = Math.min(26*unit, length*.24, visibleSpan*.25) * opening;
    const flat = Math.max(1,Math.hypot(dx,dy));
    const curl = .58*(directions[0].z < 0 ? -1 : 1);
    const vx = -x*1.65 - curl*dy/flat, vy = -y*1.65 + curl*dx/flat, vz = .48-z;
    const amount = travel / Math.max(1,Math.hypot(vx,vy,vz));
    base.x += .24*vx*amount; base.y += .24*vy*amount; base.z += .24*vz*amount;
    tip.x += vx*amount; tip.y += vy*amount; tip.z += vz*amount;
  }
  return [base,tip];
}

// The small petals curl in the skill's own plane. Siblings share a turn
// at their base, with a different reach and depth for each work.
function petalControls(a,b,turn,variation) {
  const dx=b.x-a.x, dy=b.y-a.y, dz=b.z-a.z;
  const lift=Math.hypot(dx,dy)*(.025+.055*variation);
  function handle(t,bend,z) {
    return {x:a.x+t*dx-dy*bend*turn,y:a.y+t*dy+dx*bend*turn,z:a.z+t*dz+lift*z};
  }
  return [handle(.26,.19+.08*variation,1),handle(.71,.09+.07*variation,.6)];
}

function cubicPoint(a,b,c,d,t) {
  const u=1-t, aa=u*u*u, bb=3*u*u*t, cc=3*u*t*t, dd=t*t*t;
  return {x:aa*a.x+bb*b.x+cc*c.x+dd*d.x,y:aa*a.y+bb*b.y+cc*c.y+dd*d.y,z:aa*a.z+bb*b.z+cc*c.z+dd*d.z};
}

// A perspective-divided point cannot be used to recover this intersection.
function nearCrossing(a, b, screenA, screenB, project) {
  const t = screenA.nearDistance / (screenA.nearDistance - screenB.nearDistance);
  return {t, screen:project({x:lerp(a.x,b.x,t), y:lerp(a.y,b.y,t), z:lerp(a.z,b.z,t)})};
}

// Sample the cubic in three dimensions. Flow packets traverse distance on
// that fixed world-space stem, so rotating the camera does not slide a glint
// to a different part of the wire. Projection happens after interpolation.
function sampleWire(a, b, c, d, project) {
  const curvature = Math.max(
    Math.hypot(a.x - 2*b.x + c.x, a.y - 2*b.y + c.y, a.z - 2*b.z + c.z),
    Math.hypot(b.x - 2*c.x + d.x, b.y - 2*c.y + d.y, b.z - 2*c.z + d.z)
  );
  const start = project(a);
  const scale = Math.max(start.scale,project(b).scale,project(c).scale,project(d).scale,1);
  const segments = clamp(Math.ceil(Math.sqrt(curvature * scale * 3)), 1, 90);
  const points = [{x:start.x,y:start.y,scale:start.scale,viewDepth:start.viewDepth,distance:0,hidden:start.nearDistance < 0}];
  let length = 0, previous = a, previousScreen = start;
  for (let i = 1; i <= segments; i++) {
    const point = cubicPoint(a,b,c,d,i/segments);
    const span = Math.hypot(point.x-previous.x,point.y-previous.y,point.z-previous.z);
    const screen = project(point), hidden = screen.nearDistance < 0;
    const wasHidden = previousScreen.nearDistance < 0;
    if (hidden !== wasHidden) {
      const cut = nearCrossing(previous,point,previousScreen,screen,project);
      const p=cut.screen;
      points.push({x:p.x,y:p.y,scale:p.scale,viewDepth:p.viewDepth,distance:length+span*cut.t,hidden:wasHidden});
    }
    // `hidden` describes the subsegment ending at this point. Still keep its
    // full length so a packet crossing the near plane retains its phase.
    length += span;
    points.push({x:screen.x,y:screen.y,scale:screen.scale,viewDepth:screen.viewDepth,distance:length,hidden});
    previous = point;
    previousScreen = screen;
  }
  return {points, length};
}

// A world-space midpoint appears closer to the farther end in perspective.
function screenFraction(t, a, b) {
  return t === 0 || t === 1 ? t : t * a.scale / lerp(b.scale, a.scale, t);
}

// Keep the active input canvas intact on WebGPU failures and device loss.
// Both backends consume the same packed frame; the white host shows through
// its transparent clear color, including behind the GPU's ambient glyph pass.
function createSurface(canvas, onBackend) {
  const fallback = new CanvasRenderer(canvas);
  const lifetime = new AbortController();
  let backend = fallback, gpu, gpuCanvas;
  let images = [], width = 1, height = 1, ratio = 1;
  function publish(name) {
    canvas.dataset.renderer = name;
    onBackend?.(name);
  }
  function useFallback() {
    lifetime.abort();
    gpu?.dispose();
    gpu = undefined;
    gpuCanvas?.remove();
    backend = fallback;
    publish('canvas2d');
  }
  async function enableGpu() {
    gpuCanvas = document.createElement('canvas');
    gpuCanvas.setAttribute('aria-hidden', 'true');
    gpuCanvas.style.pointerEvents = 'none';
    try {
      const renderer = await createRenderer(gpuCanvas, 'webgpu', lifetime.signal, useFallback);
      if (lifetime.signal.aborted) { renderer.dispose(); return; }
      gpu = renderer;
      await gpu.loadImages(images, lifetime.signal);
      if (lifetime.signal.aborted) return;
      gpu.resize(width, height, ratio);
      backend = gpu;
      canvas.after(gpuCanvas);
      canvas.width = canvas.width; // Clear the last fallback frame under the transparent GPU surface.
      publish('webgpu');
    } catch {
      useFallback();
    }
  }

  publish('canvas2d');
  if (navigator.gpu) enableGpu();
  return {
    imageAspect(slot) { return backend.imageAspect(slot); },
    resize(w, h) {
      width = w; height = h; ratio = window.devicePixelRatio || 1;
      fallback.resize(w, h, ratio);
      gpu?.resize(w, h, ratio);
    },
    draw(packed, sources) {
      if (images !== sources && (images.length !== sources.length || images.some((url,i) => url !== sources[i]))) {
        images = sources.slice();
        fallback.loadImages(images, new AbortController().signal);
        if (gpu) gpu.loadImages(images, lifetime.signal).catch(() => {});
      }
      backend.draw(packed);
    }
  };
}

export function createScene(canvas, data, onBackend, {screenSpaceMarks = false} = {}) {
  const surface = createSurface(canvas, onBackend);
  const swatch = document.createElement('canvas');
  swatch.width = swatch.height = 1;
  const colorContext = swatch.getContext('2d',{colorSpace:'display-p3'});
  colorContext.fillStyle = getComputedStyle(canvas.parentElement).backgroundColor;
  colorContext.fillRect(0,0,1,1);
  const backgroundInk = Float32Array.from(colorContext.getImageData(0,0,1,1).data.subarray(0,3), c => c/255);
  const stemDirections = new Map();
  const camera = createCamera();
  const sectionDepth = new Map(), latitude = new Map();
  const parents = new Map(data.edges.filter(e => e.type === 'contains').map(e => [e.target, e.source]));
  const sections = data.nodes.filter(n => n.type === 'section');
  // The original section order winds its way around the front view. Stagger
  // these hubs along depth so neighbouring clusters separate when tilted.
  sections.forEach((n, i) => {
    const rank = i <= sections.length / 2 ? i : i - sections.length;
    sectionDepth.set(n.id, .78 * rank / sections.length);
  });
  const siblings = new Map();
  for (const node of data.nodes) {
    if (sectionDepth.has(node.id)) continue;
    const group = parents.get(node.id);
    const index = siblings.get(group) || 0;
    siblings.set(group, index + 1);
    latitude.set(node.id, 2 * ((index * .618033989 + noise(group || node.id)) % 1) - 1);
  }

  const brush = createStemBrush(), navigationWires = createStemBrush(), seeds = new Map();
  const skillWires = createStemBrush({sticky:false});
  let openings = new Map(), layoutPaths = [];
  let brushed = null, previousFocus = null;
  function seed(id) {
    if (!seeds.has(id)) seeds.set(id,noise(id));
    return seeds.get(id);
  }
  let size = 1, targets = [], reduced = false;
  let compactness = 0;
  let clipScaleY = 1;
  let nodeBuffer = new Float32Array(), edgeBuffer = new Float32Array(32768);

  function projectedRadius(radius, point) {
    if (point.nearDistance < 0) return 0;
    return screenSpaceMarks ? radius : radius * point.scale;
  }

  function paint(frame, dt, hoveredId = null) {
    if (previousFocus !== frame.focusedId || reduced) {
      openings.clear();
      brushed = null;
      brush.clear();
    }
    previousFocus = frame.focusedId;
    brush.beginFrame();
    navigationWires.beginFrame();
    skillWires.beginFrame();
    function project(x,y,z) { return camera.project(camera.world(x,y,z)); }
    const packed = frame.packed;
    let nodeSlots = packed.nodeCount;
    nodeBuffer = reserve(nodeBuffer, nodeSlots * NODE_STRIDE);
    const poses = frame.nodes.map(n => {
      const depthId = n.coverOf || n.id;
      const parent = parents.get(depthId);
      const lat = latitude.get(depthId) || 0;
      // A leaf belongs to its own branch. Rotating the whole map must not
      // stretch a short stem through the depth of the entire scene.
      const trunk = sectionDepth.get(parent ?? depthId) || 0;
      const homeZ = trunk * size + lat * n.homeReach * .78;
      return {homeZ,z:homeZ,dx:0,dy:0,dz:0,placed:false,parent:n.introParentIndex??-1};
    });
    for (const e of frame.edges) {
      if (e.kind === 'contains' && e.t0 === 0 && e.t1 === 1 && e.source !== '@root')
        poses[e.targetIndex].parent = e.sourceIndex;
    }
    function place(index) {
      const pose = poses[index], n = frame.nodes[index];
      if (pose.placed) return pose;
      pose.placed = true;
      const parentIndex = n.branchChild ? n.branchParentIndex : pose.parent;
      if (parentIndex < 0) {
        if (n.introExtent!=null) pose.z=pose.homeZ*n.introExtent;
        return pose;
      }
      const parent = frame.nodes[parentIndex], center = place(parentIndex);
      if (n.branchChild) {
        // Inline fans have already chosen their spacing against the labels.
        pose.z = center.z+n.branchDepthOffset;
        if (n.branchFromZ != null) pose.z = lerp(n.branchFromZ,pose.z,n.branchHandoff);
        n.branchPose.worldZ = pose.z;
        // Carry the last drawn position through a same-skill viewport reflow.
        const from = n.branchFromOffset, t = n.branchHandoff;
        pose.dx = from ? lerp(from.dx,center.dx,t) : center.dx;
        pose.dy = from ? lerp(from.dy,center.dy,t) : center.dy;
        pose.dz = from ? lerp(from.dz,center.dz,t) : center.dz;
        n.branchPose.layoutOffset = {dx:pose.dx,dy:pose.dy,dz:pose.dz};
      } else {
        // Depth extends from the moving parent at the same rate as the XY chord.
        if (n.introExtent!=null) pose.z=center.z+(pose.homeZ-center.homeZ)*n.introExtent;
        const delta = flowerOffset(parent.x,parent.y,center.z,n.x,n.y,pose.z,seed(parent.id),seed(n.id));
        pose.dx = center.dx+delta.x; pose.dy = center.dy+delta.y; pose.dz = center.dz+delta.z;
        if (frame.phoneFraming && n.kind === 'decoration') {
          // Extend the shaped spoke from its own hub at the original depth.
          pose.dx += (phoneDecorativeReach-1)*(n.x-parent.x+delta.x);
          pose.dy += (phoneDecorativeReach-1)*(n.y-parent.y+delta.y);
        }
      }
      return pose;
    }
    let focusPoint=null;
    const framePoints=[];
    const visibleWorks = [];
    let entryFrame=null;
    if (frame.focusedId || frame.phoneFraming) for (let i=0;i<frame.nodes.length;i++) {
      const n=frame.nodes[i];
      if (n.branchLayout && n.interactive) {
        const parent = frame.nodes[n.branchParentIndex], pose = place(n.branchParentIndex), tip = n.branchLayout;
        const end = camera.world(parent.x+pose.dx+tip.dx,parent.y+pose.dy+tip.dy,pose.z+pose.dz+tip.depth);
        end.radius = n.restRadius;
        if (frame.phoneFraming) {
          const {dx,dy,z,dz}=place(i);
          end.current={...camera.world(n.x+dx,n.y+dy,z+dz),radius:n.r};
          visibleWorks.push(end);
        }
        poses[i].branchEnd=end;
      }
      const core = frame.focusedId
        ? n.id===frame.focusedId || n.id==='@root' || n.parentId===frame.focusedId
        : n.kind==='person' || n.kind==='direction' || n.kind==='tag';
      if (!core) continue;
      if (n.entryRest && !entryFrame) entryFrame={worlds:new Map(),points:[]};
      const {dx,dy,z,dz}=place(i), point=camera.world(n.x+dx,n.y+dy,z+dz);
      if (frame.phoneFraming) point.radius=n.r;
      if (n.id===frame.focusedId) focusPoint=point;
      else framePoints.push(point);
    }
    // An early tap can start the flight while the native flower is still
    // unfurling. Plan its labels against the same flower fully extended.
    if (entryFrame) {
      for (let i=0;i<frame.nodes.length;i++) {
        const n=frame.nodes[i];
        if (!n.entryRest && n.kind!=='person') continue;
        const xy=n.entryRest??n, pose=poses[i], parent=frame.nodes[pose.parent];
        const parentXY=parent?.entryRest;
        const delta=parentXY
          ? flowerOffset(parentXY.x,parentXY.y,poses[pose.parent].homeZ,xy.x,xy.y,pose.homeZ,seed(parent.id),seed(n.id))
          : {x:pose.dx,y:pose.dy,z:pose.dz};
        const world=camera.world(xy.x+delta.x,xy.y+delta.y,pose.homeZ+delta.z);
        entryFrame.worlds.set(n.id,world);
        if (n.id===frame.focusedId) entryFrame.focus=world;
        else entryFrame.points.push(world);
      }
    }
    camera.advance(dt,focusPoint,framePoints,entryFrame,visibleWorks,frame.previewId);
    // Fit the resting flower first so the camera never chases the opening.
    if (frame.revealProgress < 1 && focusPoint) {
      const hubIndex = frame.nodes.findIndex(n => n.id === frame.focusedId);
      const hub = frame.nodes[hubIndex], center = place(hubIndex);
      const hx = hub.x + center.dx, hy = hub.y + center.dy, hz = center.z + center.dz;
      const drift = frame.openingDrift;
      if (frame.fitOpeningCaptions) center.captionDestination = project(hx,hy,hz);
      for (let i = 0; i < frame.nodes.length; i++) {
        const n = frame.nodes[i];
        if (parents.get(n.id) !== hub.id) continue;
        const pose = place(i);
        if (frame.fitOpeningCaptions)
          pose.captionDestination = project(n.x+pose.dx,n.y+pose.dy,pose.z+pose.dz);
        // The reader can give each stem its own start and duration, without
        // moving the endpoints used by the camera and caption fitter above.
        const delay = n.unfoldDelay ?? .14 * seed(n.id);
        const duration = n.unfoldDuration ?? (1-delay);
        const t = clamp((frame.revealProgress-delay)/duration,0,1);
        // The homepage leaf accelerates, opens out along its stem, then
        // settles into its authored angle. Stagger the tips of this flower.
        // Each stem flexes a little past its resting angle. Both the bend
        // and its velocity reach zero before the reading orbit takes over.
        const variation = seed(n.id), crest = .59 + .14*variation;
        const flex = (drift?.strength ?? 0) * smoothStep(.2,crest,t) * (1-smoothStep(crest,1,t));
        const extent = 1 - (1+4*t)*(1-t)**4 + .035*flex;
        const turn = -67*Math.PI/180 * (1-t)**5 + (.032 + .032*variation)*flex;
        const cos = Math.cos(turn), sin = Math.sin(turn);
        const x = n.x+pose.dx-hx, y = n.y+pose.dy-hy;
        pose.dx = hx + (x*cos-y*sin)*extent - n.x + (drift?.x ?? 0);
        pose.dy = hy + (x*sin+y*cos)*extent - n.y + (drift?.y ?? 0);
        pose.dz = lerp(hz,pose.z+pose.dz,extent) - pose.z;
        pose.reveal = Math.min(1,t*6);
        pose.captionReveal = smoothStep(.45,.8,t);
      }
      // Move the hub last. Children inherit its resting pose in place().
      if (drift) {
        center.dx += drift.x;
        center.dy += drift.y;
      }
    }
    // Decorative ink yields to the moving text without adding a label backing
    // or shifting a clickable chapter. Keep a trace of line under each name.
    function captionClearance(x,y) {
      let distance = 10;
      for (const box of frame.captionBounds) {
        const d = Math.max(box.x-x, x-box.x-box.w, box.y-y, y-box.y-box.h);
        distance = Math.min(distance,d);
      }
      return smoothStep(-2,6,distance);
    }
    const projected = frame.nodes.map((n,index) => {
      const {dx,dy,z,dz,reveal,captionReveal} = place(index);
      const worldZ = z+dz, world = camera.world(n.x+dx,n.y+dy,worldZ);
      const p = camera.project(world);
      const node = {...n, ...p, index, worldZ, homeX:n.x, homeY:n.y, dx, dy, r:projectedRadius(n.r,p)};
      if (frame.fitOpeningCaptions && (n.id===frame.focusedId || parents.get(n.id)===frame.focusedId))
        node.captionDestination = poses[index].captionDestination ?? p;
      node.depthOpacity=depthOpacity(n,p.viewDepth,compactness);
      if (reveal != null) {
        node.opacity *= reveal;
        node.depthOpacity *= reveal;
        node.captionReveal = captionReveal;
      }
      if (n.fadeNearCamera) node.depthOpacity *= nearInk(p.scale);
      if (frame.captionBounds && n.behindCaption) {
        node.depthOpacity *= captionClearance(p.x,p.y);
      }
      if (frame.focusedId && (n.id===frame.focusedId || n.kind==='person' || n.parentId===frame.focusedId)) {
        const final = camera.projectDestination(entryFrame?.worlds.get(n.id)??world);
        if (final) node.focusDestination = {...final,r:projectedRadius(n.restRadius??n.r,final)};
      } else if (n.branchLayout && n.interactive) {
        const final=camera.projectDestination(poses[index].branchEnd);
        if (final) node.focusDestination={...final,r:projectedRadius(n.restRadius,final)};
      }
      if (n.shape === 'image') {
        const aspect = surface.imageAspect(packed.nodes[index*NODE_STRIDE+12]) || 1;
        const t = n.photoReveal ?? 1;
        node.aspect = lerp(1,Math.min(1,aspect),t) / lerp(1,Math.min(1,1/aspect),t);
      }
      if (n.label && p.nearDistance >= 0) {
        const homeX = (n.label.x ?? n.x)+dx, homeY = (n.label.y ?? n.y)+dy;
        const anchor = project(homeX,homeY,worldZ);
        node.label = {...n.label, homeX, homeY, x:anchor.x, y:anchor.y, radius:projectedRadius(n.label.radius??n.r,anchor)};
      } else if (n.label) delete node.label;
      return node;
    });
    frame.branchMotion?.advance(projected,poses,dt,frame);
    // Draw distant marks first. Keep the data's original order for edges and
    // for marks sharing a depth, including each focus ring and its backing.
    targets = projected.slice().sort((a,b) => a.z - b.z);
    let nodeCount = 0;
    for (const n of targets) {
      const j = nodeCount++ * NODE_STRIDE, source = n.index*NODE_STRIDE;
      nodeBuffer.set(packed.nodes.subarray(source,source+NODE_STRIDE),j);
      nodeBuffer[j+9] *= clipScaleY;
      nodeBuffer[j+11] *= clipScaleY;
      nodeBuffer[j] = n.x;
      nodeBuffer[j+1] = n.y;
      nodeBuffer[j+2] = n.r;
      nodeBuffer[j+7] *= n.depthOpacity;
      nodeBuffer[j+13] *= n.depthOpacity;
      if (n.id === '@root' && n.shape === 'ring' && n.r > 0 && n.opacity > 0) {
        // Back the overview ring at its projected depth, just as the focused
        // hub has a backing. Both the wires and their glints pass behind it.
        nodeBuffer = reserve(nodeBuffer, ++nodeSlots * NODE_STRIDE);
        nodeBuffer.copyWithin(j+NODE_STRIDE, j, j+NODE_STRIDE);
        nodeBuffer[j+3] = 1; // filled square behind the outlined hub
        nodeBuffer.fill(1, j+4, j+8); // opaque white, even when the ring dims on hover
        nodeCount++;
      } else if (n.focusRing > 0 && n.r > 1) {
        // Fade the center to the page background while the colored outer edge
        // and the original clickable footprint stay in place.
        const inner = j+NODE_STRIDE;
        nodeBuffer = reserve(nodeBuffer, ++nodeSlots * NODE_STRIDE);
        nodeBuffer.copyWithin(inner,j,inner);
        nodeBuffer[inner+2] = n.r-1;
        nodeBuffer.set(backgroundInk,inner+4);
        nodeBuffer[inner+7] = n.opacity*n.focusRing*n.depthOpacity;
        nodeCount++;
      }
    }

    const wires = new Map(), nextOpenings = new Map();
    layoutPaths = [];
    const focusedPetals = hoveredId ?? frame.ambientId;
    const touchedId = hoveredId ?? brushed?.target ?? frame.ambientId;
    const touched = !reduced && touchedId != null ? projected.findLast(n => n.id === touchedId && (n.interactive || n.id === brushed?.target) && n.opacity >= .12) : null;
    function openingFor(a,b) {
      let target = 0;
      if (touched) {
        if (a === touched && a.id === focusedPetals) target = 1;
        else if (b === touched && (hoveredId || brushed?.source === a.id)) target = hoveredId ? 1 : .82;
        else if (a.index === poses[touched.index].parent) {
          // The closest siblings echo the touched stem; the far side stays still.
          const vx = b.x-a.x, vy = b.y-a.y, tx = touched.x-a.x, ty = touched.y-a.y;
          const dot = (vx*tx+vy*ty)/Math.max(1,Math.hypot(vx,vy)*Math.hypot(tx,ty));
          target = .33*Math.max(0,(dot-.82)/.18)**2;
        }
      }
      if (!target && !openings.size) return 0;
      const key = a.id+'\0'+(b.workId ?? b.id);
      const before = openings.get(key) ?? 0;
      const rate = target > before ? 7.5+2.5*seed(b.workId ?? b.id) : 5.8;
      const value = lerp(before,target,1-Math.exp(-dt*rate));
      if (value < .001) return 0;
      nextOpenings.set(key,value);
      return value;
    }
    function wireFor(e) {
      const a = projected[e.sourceIndex], b = projected[e.targetIndex];
      const key = e.sourceIndex * projected.length + e.targetIndex;
      if (wires.has(key)) return wires.get(key);
      let directions = stemDirections.get(a.id);
      if (!directions) {
        directions = createStemDirections(a.id);
        stemDirections.set(a.id, directions);
      }
      let startZ = a.worldZ;
      if (a.coverOf) {
        // This packed slot paints the focus ring's backing, while its tether
        // starts at the separate synthetic root (z=0). When the two converge,
        // collapse the last bit of depth under the ring along with the chord.
        const gap = Math.hypot(e.sourceX-a.homeX, e.sourceY-a.homeY);
        const separation = clamp(gap / Math.max(1, frame.nodes[e.sourceIndex].r), 0, 1);
        startZ *= 1 - separation*separation*(3 - 2*separation);
      }
      const x1 = e.sourceX+a.dx, y1 = e.sourceY+a.dy, x2 = e.targetX+b.dx, y2 = e.targetY+b.dy;
      const start = camera.world(x1,y1,startZ), end = camera.world(x2,y2,b.worldZ);
      const chord = Math.hypot(x2-x1,y2-y1);
      const nearZ = Math.max(start.z,end.z);
      const unit = camera.world(1,0,nearZ).x - camera.world(0,0,nearZ).x;
      const bendScale = (e.restWidth ?? e.width) < .9 ? .43 : a.id === '@root' || a.coverOf ? .72 : 1;
      const projectStem = b.branchChild && b.branchParent===a.id;
      const petal = !reduced && a.opacity >= .3 && b.opacity >= .12 && (!projectStem || b.interactive);
      const opening = petal ? openingFor(a,b) : 0;
      const variation=seed(b.workId ?? b.id);
      let handles;
      if (projectStem) {
        const turn=seed(a.id)<.5 ? -1 : 1;
        handles=petalControls(start,end,turn,variation);
        const weight=(b.photoReveal ?? 0)*.65;
        if (weight>0) {
          const mature=stemControls(start,end,directions,variation,chord*unit,bendScale,opening,unit);
          for (let i=0;i<2;i++) for (const axis of ['x','y','z']) {
            handles[i][axis]=lerp(handles[i][axis],mature[i][axis],weight);
          }
        }
      } else handles=stemControls(start,end,directions,variation,chord*unit,bendScale,opening,unit);
      const wire = sampleWire(start,...handles,end,camera.project);
      frame.branchMotion?.bend(a,b,wire);
      if (frame.focusedId && a.opacity*b.opacity>.04) {
        layoutPaths.push({source:a.id,target:b.id,kind:projectStem ? 'hint' : e.kind,points:wire.points});
      }
      if (petal) brush.add(a.id,b.id,wire.points);
      if (e.returnTether || (e.kind==='primary' && b.interactive)) {
        navigationWires.add(b.branchParent ?? a.id,b.id,wire.points,e.returnTether ? 'return' : 'preview-stem');
      } else if (e.kind==='secondary' && projectStem && b.interactive) {
        skillWires.add(a.id,b.id,wire.points,'skill-wire');
      }
      wires.set(key, wire);
      return wire;
    }

    const source = packed.edges;
    let offset = 0;
    function segment(j, ax, ay, bx, by, u, v, continues, startDepth, endDepth, startScale, endScale) {
      edgeBuffer = reserve(edgeBuffer, offset + EDGE_STRIDE);
      edgeBuffer[offset] = ax;
      edgeBuffer[offset+1] = ay;
      edgeBuffer[offset+2] = bx;
      edgeBuffer[offset+3] = by;
      edgeBuffer[offset+4] = lerp(source[j+4],source[j+5],u);
      edgeBuffer[offset+5] = lerp(source[j+4],source[j+5],v);
      edgeBuffer[offset+6] = Number(continues);
      for (let k = 8; k < 12; k++) {
        edgeBuffer[offset+k] = lerp(source[j+k],source[j+k+4],u);
        edgeBuffer[offset+k+4] = lerp(source[j+k],source[j+k+4],v);
      }
      const edge=frame.edges[j/EDGE_STRIDE];
      edgeBuffer[offset+11] *= depthOpacity(edge,startDepth,compactness);
      edgeBuffer[offset+15] *= depthOpacity(edge,endDepth,compactness);
      const reveal = poses[edge.targetIndex]?.reveal;
      if (reveal != null) {
        edgeBuffer[offset+11] *= reveal;
        edgeBuffer[offset+15] *= reveal;
      }
      if (edge.fadeNearCamera) {
        edgeBuffer[offset+11] *= nearInk(startScale);
        edgeBuffer[offset+15] *= nearInk(endScale);
      }
      if (frame.captionBounds && edge.behindCaption) {
        edgeBuffer[offset+11] *= .18 + .82*captionClearance(ax,ay);
        edgeBuffer[offset+15] *= .18 + .82*captionClearance(bx,by);
      }
      if (frame.stemOpacity) {
        edgeBuffer[offset+11] *= frame.stemOpacity(edge,u);
        edgeBuffer[offset+15] *= frame.stemOpacity(edge,v);
      }
      edgeBuffer[offset+16] = source[j+16];
      edgeBuffer[offset+17] = source[j+17] * clipScaleY;
      edgeBuffer[offset+18] = source[j+18];
      edgeBuffer[offset+19] = source[j+19] * clipScaleY;
      offset += EDGE_STRIDE;
    }

    for (let i = 0; i < frame.edges.length; i++) {
      const e = frame.edges[i], j = i * EDGE_STRIDE;
      const straight = e.crossLink || (e.kind === 'secondary' && !projected[e.targetIndex]?.branchChild);
      if (straight || e.sourceIndex == null || e.targetIndex == null) {
        const from = straight ? projected[e.sourceIndex] : null, to = straight ? projected[e.targetIndex] : null;
        let a = from ?? project(e.x1,e.y1,0), b = to ?? project(e.x2,e.y2,0), u = 0, v = 1;
        if (a.nearDistance < 0 && b.nearDistance < 0) continue;
        if ((a.nearDistance < 0) !== (b.nearDistance < 0)) {
          const start = from ? camera.world(from.homeX+from.dx,from.homeY+from.dy,from.worldZ) : camera.world(e.x1,e.y1,0);
          const end = to ? camera.world(to.homeX+to.dx,to.homeY+to.dy,to.worldZ) : camera.world(e.x2,e.y2,0);
          const cut = nearCrossing(start,end,a,b,camera.project);
          if (a.nearDistance < 0) { a = cut.screen; u = cut.t; }
          else { b = cut.screen; v = cut.t; }
        }
        // Register the very same clipped segment, including links to skills
        // outside the current direction. A collapsing fan no longer takes input.
        if (from?.kind==='tag' && to?.kind==='project' && to.interactive && to.opacity>=.12 &&
            Math.max(source[j+11],source[j+15])>.005) {
          skillWires.add(from.id,to.id,[a,b],'skill-wire');
        }
        let previous=a, previousU=u, continues=u === 0 && e.continues;
        if ((e.backgroundWeight || e.overviewWeight) && a.viewDepth !== b.viewDepth) {
          const span=b.viewDepth-a.viewDepth, stops=span>0 ? depthStops : reversedDepthStops;
          for (const depth of stops) {
            const t=(depth-a.viewDepth)/span;
            if (t<=0 || t>=1) continue;
            const f=screenFraction(t,a,b), x=lerp(a.x,b.x,f), y=lerp(a.y,b.y,f), nextU=lerp(u,v,t);
            const scale=lerp(a.scale,b.scale,f);
            segment(j,previous.x,previous.y,x,y,previousU,nextU,continues,previous.viewDepth,depth,previous.scale,scale);
            previous={x,y,viewDepth:depth,scale}; previousU=nextU; continues=true;
          }
        }
        segment(j,previous.x,previous.y,b.x,b.y,previousU,v,continues,previous.viewDepth,b.viewDepth,previous.scale,b.scale);
        continue;
      }
      const {points, length} = wireFor(e);
      const start = length*e.t0, end = length*e.t1;
      const low = Math.min(start,end), high = Math.max(start,end), forward = start <= end;
      let continuation = e.continues;
      if (length === 0) {
        if (points[0].hidden) continue;
        const p=points[0];
        segment(j,p.x,p.y,p.x,p.y,0,1,continuation,p.viewDepth,p.viewDepth,p.scale,p.scale);
        continue;
      }
      // Glints can travel either way. Keep the packed color and alpha ramp
      // in emission order, from its transparent tail to its bright head.
      for (let k = forward ? 1 : points.length-1; forward ? k < points.length : k > 0; k += forward ? 1 : -1) {
        const a = points[k-1], b = points[k];
        const lo = Math.max(low,a.distance), hi = Math.min(high,b.distance);
        if (hi <= lo) continue;
        if (b.hidden) { continuation = false; continue; }
        const from = forward ? lo : hi, to = forward ? hi : lo;
        const startT=(from-a.distance)/(b.distance-a.distance), endT=(to-a.distance)/(b.distance-a.distance);
        const u = screenFraction(startT, a, b), v = screenFraction(endT, a, b);
        segment(j,lerp(a.x,b.x,u),lerp(a.y,b.y,u),lerp(a.x,b.x,v),lerp(a.y,b.y,v),
          (from-start)/(end-start),(to-start)/(end-start),continuation,
          lerp(a.viewDepth,b.viewDepth,startT),lerp(a.viewDepth,b.viewDepth,endT),lerp(a.scale,b.scale,u),lerp(a.scale,b.scale,v));
        continuation = true;
      }
    }
    openings = nextOpenings;
    surface.draw({...packed, nodes:nodeBuffer, nodeCount, edges:edgeBuffer, edgeCount:offset / EDGE_STRIDE}, frame.images);
    return projected;
  }

  return {
    resize(w,h,layoutHeight=h) {
      // Packed clip rectangles use layout pixels. Both renderers clip in canvas pixels.
      clipScaleY = layoutHeight > 0 ? h / layoutHeight : 1;
      size = Math.min(w,layoutHeight);
      compactness = 1-smoothStep(430,700,size);
      camera.resize(w,h,layoutHeight);
      surface.resize(w,h);
    }, paint,
    layoutPoint: camera.layoutPoint ?? ((x,y) => ({x,y})),
    setReducedMotion(value) { reduced = value; camera.setReducedMotion(value); },
    brushAt(x,y) {
      if (x == null || reduced) { brush.clear(); brushed = null; }
      else brushed = brush.at(x,y);
    },
    setPointer:camera.setPointer, lockHover:camera.lockHover, orbit:camera.orbit,
    dolly:camera.dolly, resetDolly:camera.resetDolly,
    beginInteraction:camera.beginInteraction, endInteraction:camera.endInteraction,
    projectRestAnchor:camera.projectRestAnchor,
    branchView(id) {
      const marks = targets.filter(n => n.interactive && n.opacity >= .12 && n.r > 0);
      const anchor = marks.findLast(n => n.id === id);
      if (!anchor) return;
      const ax=anchor.homeX+anchor.dx, ay=anchor.homeY+anchor.dy;
      const start=camera.world(ax,ay,anchor.worldZ);
      const turn=seed(id)<.5 ? -1 : 1;
      return {
        marks, paths:layoutPaths, obstacles:targets.filter(n=>n.r>0 && n.opacity*n.depthOpacity>.09 && n.nearDistance>=0),
        hintPath(workId,offset) {
          const end=camera.world(ax+offset.dx,ay+offset.dy,anchor.worldZ+offset.depth);
          const [b,c]=petalControls(start,end,turn,seed(workId));
          return Array.from({length:7},(_,i)=>camera.project(cubicPoint(start,b,c,end,i/6)));
        },
        imageAspect:slot => surface.imageAspect(slot),
        project:(x,y,depthOffset) => camera.project(camera.world(x+anchor.dx,y+anchor.dy,anchor.worldZ+depthOffset))
      };
    },
    dragPoint(id,x,y) {
      const node = targets.findLast(n => n.id === id && (n.interactive || !previousFocus && n.kind === 'tag'));
      if (!node) return null;
      const hit = camera.dragPoint(node,x,y);
      return {x:hit.x-node.dx, y:hit.y-node.dy};
    },
    pick(x,y,touch = false, markOnly = false) {
      let closest = null, best = Infinity;
      // Prefer the visible front mark. A nearby point's enlarged hit area
      // only wins when the pointer missed every actual mark.
      for (let i = targets.length-1; i >= 0; i--) {
        const n = targets[i];
        const tagProxy = !previousFocus && n.kind === 'tag';
        const decoration = !previousFocus && n.kind === 'decoration';
        if ((!n.interactive && !tagProxy && !decoration) || n.r <= 0 || n.opacity < 0.12) continue;
        const dx = Math.abs(x-n.x), dy = Math.abs(y-n.y);
        const squareDistance = Math.max(dx,dy);
        let gap = squareDistance - n.r;
        // The parent is backed by an opaque square. Its interior occludes
        // marks at greater depth just like the outline does.
        if (n.shape === 'ring' && n.id !== '@root') gap = Math.abs(gap) - .5;
        if (n.shape === 'image') {
          const aspect = n.aspect || 1;
          const hw=n.r*Math.min(1,aspect), hh=n.r*Math.min(1,1/aspect);
          const phase=n.photoReveal ?? 1;
          gap=Math.max(dx-hw,dy-hh);
          if (n.imageStrokeOpacity*phase>0) gap=Math.min(gap,Math.abs(gap-1.5*phase)-.5);
        }
        // A frontmost decorative dot is still painted. A neighbouring
        // thumbnail's enlarged hit area should stop at that dot.
        if (decoration) {
          if (gap <= 0) return null;
          continue;
        }
        const target = tagProxy ? {...n, id:n.parentId, kind:'direction', proxyId:n.id} : n;
        if (gap <= 0) return target;
        if (markOnly) continue;
        if (gap < best && (gap <= Math.max(3,(touch ? 15 : 10)-n.r) || n.shape === 'ring' && squareDistance <= n.r)) {
          best = gap;
          closest = target;
        }
      }
      if (!previousFocus || markOnly) return closest;
      const curve=navigationWires.at(x,y,touch?11:6), straight=skillWires.at(x,y,touch?12:7);
      const wire=straight && (!curve || straight.distance<curve.distance) ? straight : curve;
      if (!wire || (closest && (wire.kind!=='skill-wire' || best<=wire.distance))) return closest;
      if (wire.kind==='return') return {id:'@back',kind:'return',interactive:true};
      if (wire.kind==='skill-wire') return {id:wire.source,kind:'skill-wire',projectId:wire.target,interactive:true};
      return {id:wire.source,kind:'preview-stem',branchParent:wire.source,interactive:true};
    }
  };
}
