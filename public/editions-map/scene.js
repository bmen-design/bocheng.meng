import {createCamera} from './camera.js?v=e757de94';
import {expose} from './lens.js?v=37ced10836';
import {CanvasRenderer, createRenderer} from './vendor/graph-renderer.js?v=5a5cfb36';
import {flowerOffset,skillTurn,createPetalClearance} from './flower-layout.js?v=fdb1922a';
import {createStemBrush} from './stem-brush.js';
import {stemFadeEnd, stemOpacity} from './stem-opacity.js?v=2aff7094';

const NODE_STRIDE = 16;
const EDGE_STRIDE = 20;
const phoneDecorativeReach = 1.22;
const decorativeRestOpacity = .4;
const lerp = (a, b, t) => a + (b - a) * t;
const clamp = (v, min, max) => Math.min(max, Math.max(min, v));
const middleBand = [-.20,-.04], farBand = [.12,.32];
// A long straight link may cross both ramps in one draw. Sample each ramp
// in world space; a constant-opacity plateau needs only its two endpoints.
const depthStops = [middleBand,farBand].flatMap(([lo,hi]) =>
  Array.from({length:7},(_,i) => lerp(lo,hi,i/6)));

function smoothStep(lo,hi,value) {
  const t=clamp((value-lo)/(hi-lo),0,1);
  return t*t*(3-2*t);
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
  const departure = Math.min(length * .52, visibleSpan * (.44 + .10 * variation)) * bendScale;
  const arrival = departure * (.55 - .86*Math.max(0,1-variation/.36));
  // Turn the second handle around the chord. Neighbours leave the hub in
  // a bundle, but their approach to the tip has a different plane of bend.
  const hand = directions[0].z < 0 ? -1 : 1;
  const twist = departure * (.36 + .30 * variation) * hand;
  const sweep = hand * departure * (.22 - .17*opening) / length;
  const base = {
    x:start.x + dx*.19 + x*departure - dy*sweep,
    y:start.y + dy*.19 + y*departure + dx*sweep,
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
    const curl = .58*hand;
    const vx = -x*1.65 - curl*dy/flat, vy = -y*1.65 + curl*dx/flat, vz = .48-z;
    const amount = travel / Math.max(1,Math.hypot(vx,vy,vz));
    base.x += .24*vx*amount; base.y += .24*vy*amount; base.z += .24*vz*amount;
    tip.x += vx*amount; tip.y += vy*amount; tip.z += vz*amount;
  }
  return [base,tip];
}

// Each petal curls around its flower's depth axis as it leaves the joint.
function petalControls(a,b,turn,variation,frame) {
  const dx=b.x-a.x, dy=b.y-a.y, dz=b.z-a.z;
  const n=frame?.depth ?? {x:0,y:0,z:1};
  const cx=n.y*dz-n.z*dy, cy=n.z*dx-n.x*dz, cz=n.x*dy-n.y*dx;
  const lift=Math.hypot(cx,cy,cz)*(.025+.055*variation)*(frame && dx*n.x+dy*n.y+dz*n.z<0 ? -1 : 1);
  function handle(t,bend,z) {
    return {x:a.x+t*dx+cx*bend*turn+n.x*lift*z,y:a.y+t*dy+cy*bend*turn+n.y*lift*z,
      z:a.z+t*dz+cz*bend*turn+n.z*lift*z};
  }
  return [handle(.26,.19+.08*variation,1),handle(.71,.09+.07*variation,.6)];
}

function unitVector(x,y,z) {
  const length=Math.hypot(x,y,z);
  return length>1e-6 ? {x:x/length,y:y/length,z:z/length} : null;
}

function screenUnit(x,y) {
  const length=Math.hypot(x,y);
  return length>1e-4 ? {x:x/length,y:y/length} : null;
}

// The first handle follows the parent in world space. Each project keeps a
// small part of its own departure, then separates at the second handle.
function continuePetal(start,first,tangent) {
  if (!tangent) return first;
  const x=first.x-start.x,y=first.y-start.y,z=first.z-start.z;
  const length=Math.hypot(x,y,z);
  return {x:start.x+lerp(tangent.x*length,x,.12),y:start.y+lerp(tangent.y*length,y,.12),
    z:start.z+lerp(tangent.z*length,z,.12)};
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
  const scale = Math.max(start.positionScale,project(b).positionScale,project(c).positionScale,project(d).positionScale,1);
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
      expose(backend===gpu ? gpuCanvas : canvas);
    }
  };
}

export function createScene(canvas, data, onBackend, labelBounds=()=>[], {fixedMarkSize=false,homeNavigation=false}={}) {
  const separatePetals=createPetalClearance();
  let viewportWidth=1,viewportHeight=1;
  const surface = createSurface(canvas, onBackend);
  const stemDirections = new Map(), incomingStems = new Map();
  const growthFrames = new Map();
  const camera = createCamera(homeNavigation);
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
  function branchGeometry(id,x,y,z,source,end,tangent) {
    const radial=unitVector(end.x-source.x,end.y-source.y,end.z-source.z);
    tangent ??= radial;
    if (!tangent) return;
    const r=radial ?? tangent;
    const forward=unitVector(r.x+tangent.x,r.y+tangent.y,r.z+tangent.z) ?? r;
    const prior=growthFrames.get(id);
    let side;
    if (prior) {
      // Carry the old side along the shortest rotation of the parent stem.
      // This also keeps petals upright when a stem passes the world's Z axis.
      const dot=forward.x*prior.forward.x+forward.y*prior.forward.y+forward.z*prior.forward.z;
      const tilt=forward.x*prior.side.x+forward.y*prior.side.y+forward.z*prior.side.z;
      if (dot>-.99999) {
        const k=tilt/(1+dot);
        side=unitVector(prior.side.x-k*(prior.forward.x+forward.x),prior.side.y-k*(prior.forward.y+forward.y),
          prior.side.z-k*(prior.forward.z+forward.z));
      }
    }
    if (!side) {
      // Start in the same slightly tilted plane used by the native flower.
      const heading=2*Math.PI*seed(parents.get(id) ?? id), tilt=.23*Math.sin(2*heading+.6);
      let nx=Math.sin(heading)*Math.sin(tilt),ny=-Math.cos(heading)*Math.sin(tilt),nz=Math.cos(tilt);
      if (Math.abs(nx*forward.x+ny*forward.y+nz*forward.z)>.92) {
        nx=Math.cos(heading); ny=Math.sin(heading); nz=0;
      }
      side=unitVector(ny*forward.z-nz*forward.y,nz*forward.x-nx*forward.z,nx*forward.y-ny*forward.x);
    }
    const depth=unitVector(forward.y*side.z-forward.z*side.y,forward.z*side.x-forward.x*side.z,
      forward.x*side.y-forward.y*side.x);
    const growthFrame={forward,side,depth};
    growthFrames.set(id,growthFrame);
    const firstLayer=seed(id)<.5 ? -1 : 1;
    function fanOffset(angle,radius,workId,rank) {
      let pitch=0;
      if (workId!=null) {
        const variation=seed(workId);
        const back=rank==null ? variation<.5 : rank%2===1;
        pitch=firstLayer*(back ? -1 : 1)*(.29+.20*variation+.045*Math.cos(2*angle+variation));
      }
      const flat=radius*Math.cos(pitch), along=flat*Math.cos(angle), across=flat*Math.sin(angle), lift=radius*Math.sin(pitch);
      return camera.branchOffset(x,y,z,along*forward.x+across*side.x+lift*depth.x,
        along*forward.y+across*side.y+lift*depth.y,along*forward.z+across*side.z+lift*depth.z);
    }
    return {radial,tangent,stemAxis:forward,growthFrame,fanOffset};
  }
  let size = 1, targets = [], reduced = false;
  let compactness = 0;
  let nodeBuffer = new Float32Array(), edgeBuffer = new Float32Array(32768);

  // Keep the project hero's trunk faint at the root and fade it out before
  // it leaves the frame, whichever way the branch rotates.
  function heroTrunkOpacity(x, y, progress) {
    const inset = Math.min(x, y, viewportWidth - x, viewportHeight - y);
    return lerp(.08, .28, progress) * smoothStep(0, size * .42, inset);
  }

  // The case-study hero uses the native CSS footprint for every mark and
  // its label attachment, including partially revealed photographs.
  function markScale(projection) {
    return fixedMarkSize ? 1 : projection.scale;
  }

  function markRadius(node, projection, radius = node.r) {
    if (projection.nearDistance < 0) return 0;
    if (fixedMarkSize || node.fixedSize) return radius;
    return radius * projection.scale;
  }

  function paint(frame, dt, hoveredId = null, positionView) {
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
    const root = frame.nodes.find(n => n.kind === 'person');
    const skills = frame.nodes.filter(n => n.kind === 'tag');
    function place(index) {
      const pose = poses[index], n = frame.nodes[index];
      if (pose.placed) return pose;
      pose.placed = true;
      const parentIndex = n.branchChild ? n.branchParentIndex : pose.parent;
      if (parentIndex < 0) {
        if (n.introExtent!=null) pose.z=pose.homeZ*n.introExtent;
        // Open the two trunks vertically on portrait phones. Move each
        // flower as a unit so its tips and labels keep their proportions.
        if (root && n.overview && !frame.projectHero) {
          const portrait=frame.phoneFraming && viewportHeight>viewportWidth;
          pose.dx = (root.x-n.x)*n.overview*(frame.phoneFraming ? .16 : .12);
          pose.dy = (root.y-n.y)*n.overview*(portrait ? -.09 : frame.phoneFraming ? .05 : .12);
        }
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
        // Extend from the joint in the same wave that opens the rings.
        // Keep the projected mark, its wire and its hit target together.
        const rest = frame.phoneFraming && n.kind === 'decoration' ? phoneDecorativeReach : 1;
        let extension = rest - 1 + (n.bloom ?? 0)*(frame.phoneFraming ? .09 : .15);
        let turn = n.kind === 'tag' ? skillTurn(parent,n,skills) : 0;
        // Each tip carries a little of its opening turn past the stem.
        // Use its own birth time, so neighbouring tips settle in sequence.
        const t = n.introTravel;
        if (t>0 && t<1 && parent.overview) {
          const variation = seed(n.id), crest = .59 + .14*variation;
          const flex = parent.overview*smoothStep(.2,crest,t)*(1-smoothStep(crest,1,t));
          extension += .035*flex;
          turn += (.032 + .032*variation)*flex;
        }
        if (extension || turn) {
          const x=n.x-parent.x+delta.x, y=n.y-parent.y+delta.y;
          const c=(1+extension)*Math.cos(turn)-1, s=(1+extension)*Math.sin(turn);
          pose.dx += c*x - s*y;
          pose.dy += s*x + c*y;
        }
      }
      return pose;
    }
    let focusPoint=null;
    const framePoints=[];
    const visibleWorks = [];
    const branch=homeNavigation && frame.previewId ? {anchor:null,context:[],works:visibleWorks} : null;
    let entryFrame=null;
    if (frame.focusedId || frame.phoneFraming) for (let i=0;i<frame.nodes.length;i++) {
      const n=frame.nodes[i];
      if (n.branchLayout && n.interactive) {
        const parent = frame.nodes[n.branchParentIndex], pose = place(n.branchParentIndex), tip = n.branchLayout;
        const end = camera.world(parent.x+pose.dx+tip.dx,parent.y+pose.dy+tip.dy,pose.z+pose.dz+tip.depth);
        end.radius = n.restRadius;
        if (frame.phoneFraming || homeNavigation) {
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
      if (branch && n.id!==frame.focusedId) {
        if (n.id===frame.previewId) branch.anchor=point;
        else branch.context.push(point);
      }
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
    camera.advance(dt,focusPoint,framePoints,entryFrame,visibleWorks,frame.previewId,
      branch?.anchor && visibleWorks.length ? branch : null);
    const projected = frame.nodes.map((n,index) => {
      const {dx,dy,z,dz} = place(index);
      const worldZ = z+dz, world = camera.world(n.x+dx,n.y+dy,worldZ);
      const p = camera.project(world);
      // The live thumbnail narrows to the original 11px radius used in
      // the hero. Keep perspective on the rest of the branch.
      if (n.kind==='project' && frame.readingBlend) p.scale=lerp(p.scale,1,frame.readingBlend);
      const node = {...n, ...p, index, worldZ, homeX:n.x, homeY:n.y, dx, dy, r:markRadius(n,p)};
      node.depthOpacity=depthOpacity(n,p.viewDepth,compactness);
      if (frame.focusedId && (n.id===frame.focusedId || n.kind==='person' || n.parentId===frame.focusedId)) {
        const final = camera.projectDestination(entryFrame?.worlds.get(n.id)??world);
        if (final) node.focusDestination = {...final,r:markRadius(n,final,n.restRadius)};
      } else if (n.branchLayout && n.interactive) {
        const final=camera.projectDestination(poses[index].branchEnd);
        if (final) node.focusDestination={...final,r:markRadius(n,final,n.restRadius)};
      }
      if (n.shape === 'image') {
        const aspect = surface.imageAspect(packed.nodes[index*NODE_STRIDE+12]) || 1;
        const t = n.photoReveal ?? 1;
        node.aspect = lerp(1,Math.min(1,aspect),t) / lerp(1,Math.min(1,1/aspect),t);
      }
      if (n.label && p.nearDistance >= 0) {
        const homeX = (n.label.x ?? n.x)+dx, homeY = (n.label.y ?? n.y)+dy;
        const anchor = project(homeX,homeY,worldZ);
        node.label = {...n.label, homeX, homeY, x:anchor.x, y:anchor.y, radius:markRadius(n,anchor,n.label.radius)};
      } else if (n.label) delete node.label;
      return node;
    });
    separatePetals(projected,frame.focusedId ? labelBounds() : [],viewportWidth,viewportHeight,dt,reduced);
    frame.branchMotion?.advance(projected,poses,dt,frame);
    // Translate only the final drawing for a cropped embed. All geometry, picking
    // and label placement continue to use the unscaled homepage coordinates.
    const viewOffset = positionView?.(projected);
    const dx = viewOffset?.x ?? 0, dy = viewOffset?.y ?? 0;
    if (viewOffset?.pulls?.size) for (const node of projected) {
      const pull = viewOffset.pulls.get(node.coverOf ?? node.id);
      if (!pull) continue;
      node.pull = pull;
      node.x += pull.x;
      node.y += pull.y;
    }
    // Draw distant marks first, preserving the order of marks at equal depth.
    targets = projected.slice().sort((a,b) => a.z - b.z);
    let nodeCount = 0;
    const photos=targets.filter(n=>n.shape==='image' && (n.kind==='tag' || n.kind==='project') && n.r>0)
      .map(n=>({x:n.x,y:n.y,hw:n.r*Math.min(1,n.aspect),hh:n.r*Math.min(1,1/n.aspect),
        weight:smoothStep(.18,.62,n.opacity*n.depthOpacity*(n.photoReveal??1))}));
    for (const n of targets) {
      const j = nodeCount++ * NODE_STRIDE, source = n.index*NODE_STRIDE;
      nodeBuffer.set(packed.nodes.subarray(source,source+NODE_STRIDE),j);
      nodeBuffer[j] = n.x + dx;
      nodeBuffer[j+1] = n.y + dy;
      nodeBuffer[j+2] = n.r;
      const restingTip=n.kind==='project-hint' && !n.interactive;
      if (restingTip || (n.shape==='square' && n.kind==='decoration' && !n.coverOf)) {
        // Give photographs a narrow clear margin as the eye turns. A faint
        // or still-unfolding photo yields the space gradually.
        let visibility=1;
        for (const p of photos) {
          const gap=Math.max(Math.abs(n.x-p.x)-p.hw,Math.abs(n.y-p.y)-p.hh)-n.r;
          visibility=Math.min(visibility,1-p.weight*(1-smoothStep(0,3,gap)));
        }
        n.depthOpacity*=visibility;
        if (visibility<1 && n.opacity*n.depthOpacity<.12) n.yieldsToPhoto=true;
      }
      nodeBuffer[j+7] *= n.depthOpacity;
      nodeBuffer[j+13] *= n.depthOpacity;
      if (n.ringWeight > 0 && n.photoReveal < .32) {
        // Keep the hollow tip visible until its photo starts moving, even
        // for the last few works in the staggered click animation.
        const photo = j+NODE_STRIDE, reveal = smoothStep(0,.32,n.photoReveal);
        nodeBuffer = reserve(nodeBuffer, ++nodeSlots * NODE_STRIDE);
        nodeBuffer.copyWithin(photo,j,photo);
        nodeBuffer[j+3] = 2;
        nodeBuffer[j+7] *= 1-reveal;
        nodeBuffer[j+13] = 0;
        nodeBuffer[photo+7] *= reveal;
        nodeBuffer[photo+13] *= reveal;
        nodeCount++;
      }
    }

    const wires = new Map(), nextOpenings = new Map();
    layoutPaths = [];
    incomingStems.clear();
    const focusedPetals = hoveredId ?? frame.ambientId;
    const touchedId = hoveredId ?? brushed?.target ?? frame.ambientId;
    const touched = !reduced && touchedId != null ? projected.findLast(n => n.id === touchedId && (n.interactive || n.id === brushed?.target) && n.opacity >= .12) : null;
    function openingFor(a,b) {
      let target = 0;
      if (touched) {
        if (a === touched && a.id === focusedPetals) target = .25 + .75*(b.bloom ?? b.ringWeight ?? 1);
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
      const rate = target > before ? 11+2*seed(b.workId ?? b.id) : 8;
      const value = lerp(before,target,1-Math.exp(-dt*rate));
      if (value < .001) return 0;
      nextOpenings.set(key,value);
      return value;
    }
    function displayedWorld(node,x,y,z) {
      const point=camera.world(x,y,z);
      if (node.clearanceX!=null) camera.shiftOnViewPlane(point,node.clearanceX,node.clearanceY,node.scale);
      return point;
    }
    function pullEndpoint(node, point, handle) {
      const {x,y} = node.pull;
      camera.shiftOnViewPlane(point,x,y,node.scale);
      if (handle !== point) camera.shiftOnViewPlane(handle,x*.8,y*.8,node.scale);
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
      const start = displayedWorld(a,x1,y1,startZ), end = displayedWorld(b,x2,y2,b.worldZ);
      const chord = Math.hypot(x2-x1,y2-y1);
      const nearZ = Math.max(start.z,end.z);
      const unit = camera.world(1,0,nearZ).x - camera.world(0,0,nearZ).x;
      const bendScale = (e.restWidth ?? e.width) < .9 ? .43 : a.id === '@root' || a.coverOf ? .72 : 1;
      const projectStem = b.branchChild && b.branchParent===a.id;
      const petal = !reduced && a.opacity >= .3 && b.opacity >= .12 && (!projectStem || b.interactive);
      // Preview stems flex with the skill, but never become pointer targets.
      const hint = !reduced && !frame.projectHero && b.kind==='project-hint';
      const opening = petal || hint ? openingFor(a,b) : 0;
      const variation=seed(b.workId ?? b.id);
      let handles;
      if (projectStem) {
        const turn=seed(a.id)<.5 ? -1 : 1;
        const joint=incomingStems.get(a.id);
        handles=petalControls(start,end,turn,variation,joint?.growthFrame);
        const weight=lerp(frame.projectHero ? 0 : opening,.65,b.photoReveal ?? 0);
        if (weight>0) {
          const mature=stemControls(start,end,directions,variation,chord*unit,bendScale,opening,unit);
          for (let i=0;i<2;i++) for (const axis of ['x','y','z']) {
            handles[i][axis]=lerp(handles[i][axis],mature[i][axis],weight);
          }
        }
        handles[0]=continuePetal(start,handles[0],joint?.tangent);
      } else {
        handles=stemControls(start,end,directions,variation,chord*unit,bendScale,opening,unit);
        if (e.kind==='contains' && a.id===b.parentId && b.kind==='tag') {
          const tip=handles[1];
          const tangent=unitVector(end.x-tip.x,end.y-tip.y,end.z-tip.z)
            ?? unitVector(end.x-start.x,end.y-start.y,end.z-start.z);
          incomingStems.set(b.id,branchGeometry(b.id,x2,y2,b.worldZ,start,end,tangent));
        }
      }
      // Stretch the visible curve only after recording the resting stem.
      // Otherwise its tangent would move the whole branch on the next frame.
      if (a.pull) pullEndpoint(a,start,handles[0]);
      if (b.pull) pullEndpoint(b,end,handles[1]);
      const wire = sampleWire(start,...handles,end,camera.project);
      frame.branchMotion?.bend(a,b,wire);
      if (frame.focusedId && a.opacity*b.opacity>.04) {
        layoutPaths.push({source:a.id,target:b.id,kind:projectStem ? 'hint' : e.kind,points:wire.points});
      }
      if (petal) brush.add(a.id,b.id,wire.points);
      if (e.returnTether || (e.kind==='primary' && b.interactive)) {
        navigationWires.add(b.branchParent ?? a.id,b.id,wire.points,e.returnTether ? 'return' : 'preview-stem');
      }
      wires.set(key, wire);
      return wire;
    }

    const source = packed.edges;
    let offset = 0;
    function segment(j, ax, ay, bx, by, u, v, continues, startDepth, endDepth) {
      edgeBuffer = reserve(edgeBuffer, offset + EDGE_STRIDE);
      edgeBuffer[offset] = ax + dx;
      edgeBuffer[offset+1] = ay + dy;
      edgeBuffer[offset+2] = bx + dx;
      edgeBuffer[offset+3] = by + dy;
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
      edgeBuffer[offset+11] *= stemOpacity(edge,u);
      edgeBuffer[offset+15] *= stemOpacity(edge,v);
      if (frame.projectHero && edge.returnTether) {
        edgeBuffer[offset+11] *= heroTrunkOpacity(ax + dx, ay + dy, lerp(edge.t0, edge.t1, u));
        edgeBuffer[offset+15] *= heroTrunkOpacity(bx + dx, by + dy, lerp(edge.t0, edge.t1, v));
      }
      for (let k = 16; k < 20; k++) edgeBuffer[offset+k] = source[j+k];
      offset += EDGE_STRIDE;
    }

    for (let i = 0; i < frame.edges.length; i++) {
      const e = frame.edges[i], j = i * EDGE_STRIDE;
      const straight = e.crossLink;
      if (straight || e.sourceIndex == null || e.targetIndex == null) {
        const from = straight ? projected[e.sourceIndex] : null, to = straight ? projected[e.targetIndex] : null;
        let a = from ?? project(e.x1,e.y1,0), b = to ?? project(e.x2,e.y2,0), u = 0, v = 1;
        if (a.nearDistance < 0 && b.nearDistance < 0) continue;
        if ((a.nearDistance < 0) !== (b.nearDistance < 0)) {
          const start = from ? displayedWorld(from,from.homeX+from.dx,from.homeY+from.dy,from.worldZ) : camera.world(e.x1,e.y1,0);
          const end = to ? displayedWorld(to,to.homeX+to.dx,to.homeY+to.dy,to.worldZ) : camera.world(e.x2,e.y2,0);
          const cut = nearCrossing(start,end,a,b,camera.project);
          if (a.nearDistance < 0) { a = cut.screen; u = cut.t; }
          else { b = cut.screen; v = cut.t; }
        }
        // Register the very same clipped segment, including links to skills
        // outside the current direction. A collapsing fan no longer takes input.
        if (from && to?.kind==='project' && to.interactive && to.opacity>=.12 &&
            Math.max(source[j+11],source[j+15])>.005) {
          skillWires.add(from.workId ?? from.id,to.id,[a,b],'skill-wire');
        }
        // Keep the last quarter at full strength on straight links too.
        const cuts = [];
        if (u < stemFadeEnd && stemFadeEnd < v)
          cuts.push((stemFadeEnd-u)/(v-u));
        if ((e.backgroundWeight || e.overviewWeight) && a.viewDepth !== b.viewDepth) {
          for (const depth of depthStops) {
            const t=(depth-a.viewDepth)/(b.viewDepth-a.viewDepth);
            if (t>0 && t<1) cuts.push(t);
          }
        }
        let previous=a, previousU=u, continues=u === 0 && e.continues;
        for (const t of cuts.sort((x,y) => x-y)) {
          const nextU=lerp(u,v,t);
          if (nextU<=previousU) continue;
          const f=screenFraction(t,a,b), x=lerp(a.x,b.x,f), y=lerp(a.y,b.y,f);
          const depth=lerp(a.viewDepth,b.viewDepth,t);
          segment(j,previous.x,previous.y,x,y,previousU,nextU,continues,previous.viewDepth,depth);
          previous={x,y,viewDepth:depth}; previousU=nextU; continues=true;
        }
        segment(j,previous.x,previous.y,b.x,b.y,previousU,v,continues,previous.viewDepth,b.viewDepth);
        continue;
      }
      const {points, length} = wireFor(e);
      const start = length*e.t0, end = length*e.t1;
      const low = Math.min(start,end), high = Math.max(start,end), forward = start <= end;
      let continuation = e.continues;
      if (length === 0) {
        if (points[0].hidden) continue;
        const p=points[0];
        segment(j,p.x,p.y,p.x,p.y,0,1,continuation,p.viewDepth,p.viewDepth);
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
          lerp(a.viewDepth,b.viewDepth,startT),lerp(a.viewDepth,b.viewDepth,endT));
        continuation = true;
      }
    }
    openings = nextOpenings;
    const opening = viewOffset?.opening;
    if (opening) {
      const unfoldEndpoint = (buffer, index) => {
        const x = buffer[index] - dx, y = buffer[index + 1] - dy;
        const point = opening.project(x, y);
        buffer[index] = point.x + dx;
        buffer[index + 1] = point.y + dy;
        return opening.opacity(x, y);
      };
      for (let j = 0; j < nodeCount * NODE_STRIDE; j += NODE_STRIDE) {
        const opacity = unfoldEndpoint(nodeBuffer, j);
        nodeBuffer[j + 7] *= opacity;
        nodeBuffer[j + 13] *= opacity;
      }
      for (let j = 0; j < offset; j += EDGE_STRIDE) {
        edgeBuffer[j + 11] *= unfoldEndpoint(edgeBuffer, j);
        edgeBuffer[j + 15] *= unfoldEndpoint(edgeBuffer, j + 2);
      }
    }
    surface.draw({...packed, nodes:nodeBuffer, nodeCount, edges:edgeBuffer, edgeCount:offset / EDGE_STRIDE}, frame.images);
    return projected;
  }

  return {
    resize(w,h) {
      viewportWidth=w; viewportHeight=h;
      size = Math.min(w,h);
      compactness = 1-smoothStep(430,700,size);
      camera.resize(w,h);
      surface.resize(w,h);
    }, paint,
    setReducedMotion(value) { reduced = value; camera.setReducedMotion(value); },
    setFocusedIdleSpeed:camera.setFocusedIdleSpeed,
    setStructureScale:camera.setStructureScale,
    brushAt(x,y) {
      if (x == null || reduced) { brush.clear(); brushed = null; }
      else brushed = brush.at(x,y);
    },
    setPointer:camera.setPointer, lockHover:camera.lockHover, orbit:camera.orbit, resetOrbit:camera.resetOrbit,
    dolly:camera.dolly, resetDolly:camera.resetDolly,
    captureView:camera.captureView, restoreView:camera.restoreView,
    beginInteraction:camera.beginInteraction, endInteraction:camera.endInteraction,
    projectRestAnchor:camera.projectRestAnchor,
    branchGeometry:id=>incomingStems.get(id),
    markFor:id=>targets.findLast(n => n.id===id && n.interactive),
    branchView(id) {
      const marks = targets.filter(n => n.interactive && n.opacity >= .12 && n.r > 0);
      const anchor = marks.findLast(n => n.id === id);
      if (!anchor) return;
      const ax=anchor.homeX+anchor.dx, ay=anchor.homeY+anchor.dy;
      const start=camera.world(ax,ay,anchor.worldZ);
      const turn=seed(id)<.5 ? -1 : 1;
      let incoming=incomingStems.get(id);
      if (!incoming) {
        const parent=marks.findLast(n=>n.id===anchor.parentId);
        if (parent) {
          const source=camera.world(parent.homeX+parent.dx,parent.homeY+parent.dy,parent.worldZ);
          incoming=branchGeometry(id,ax,ay,anchor.worldZ,source,start);
        }
      }
      function projectedUnit(vector) {
        if (!vector) return null;
        const p=camera.projectDirection(start,vector);
        return screenUnit(p.x,p.y);
      }
      const growthRadial=projectedUnit(incoming?.radial), growthTangent=projectedUnit(incoming?.tangent) ?? growthRadial;
      const growth=growthRadial && growthTangent
        ? screenUnit(growthRadial.x+growthTangent.x,growthRadial.y+growthTangent.y) ?? growthRadial
        : growthRadial ?? growthTangent;
      return {
        ...incoming,growth,growthTangent,growthRadial,fanOffset:growth ? incoming.fanOffset : undefined,
        marks, paths:layoutPaths, obstacles:targets.filter(n=>n.r>0 && n.opacity*n.depthOpacity>.09 && n.nearDistance>=0),
        hintPath(workId,offset) {
          const end=camera.world(ax+offset.dx,ay+offset.dy,anchor.worldZ+offset.depth);
          const [first,c]=petalControls(start,end,turn,seed(workId),incoming?.growthFrame);
          const b=continuePetal(start,first,incoming?.tangent);
          return Array.from({length:7},(_,i)=>camera.project(cubicPoint(start,b,c,end,i/6)));
        },
        imageAspect:slot => surface.imageAspect(slot),
        project(x,y,depthOffset) {
          const point=camera.project(camera.world(x+anchor.dx,y+anchor.dy,anchor.worldZ+depthOffset));
          // The fan planner uses this scale to reserve room for the photograph.
          point.scale=markScale(point);
          return point;
        }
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
        // A local project tip leads to its tag. Remote wires and decorative
        // dots retain their own picking rules and never expand a local tag.
        const hint = homeNavigation && previousFocus && n.kind === 'project-hint' && !n.connection && !n.yieldsToPhoto;
        if ((!n.interactive && !tagProxy && !decoration && !hint) || n.r <= 0 || n.opacity < 0.12) continue;
        const dx = Math.abs(x-n.x), dy = Math.abs(y-n.y);
        const squareDistance = Math.max(dx,dy);
        let gap = squareDistance - n.r;
        if (n.shape === 'ring') gap = Math.abs(gap) - .5;
        if (n.shape === 'image') {
          const aspect = n.aspect || 1;
          const hw=n.r*Math.min(1,aspect), hh=n.r*Math.min(1,1/aspect);
          const phase=n.photoReveal ?? 1;
          gap=Math.max(dx-hw,dy-hh);
          if (n.imageStrokeOpacity*phase>0) gap=Math.min(gap,Math.abs(gap-1.5*phase)-.25);
        }
        // A frontmost decorative dot is still painted. A neighbouring
        // thumbnail's enlarged hit area should stop at that dot.
        if (decoration) {
          if (gap <= 0 && !n.yieldsToPhoto) return null;
          continue;
        }
        const target = tagProxy ? {...n, id:n.parentId, kind:'direction', proxyId:n.id}
          : hint ? {...n, id:n.branchParent} : n;
        if (gap <= 0) return target;
        if (markOnly) continue;
        const touchHit = touch && squareDistance <= 20 && (homeNavigation || n.interactive);
        if (gap < best && (touchHit || gap <= Math.max(3,(touch ? 15 : 10)-n.r) || n.shape === 'ring' && squareDistance <= n.r)) {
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
