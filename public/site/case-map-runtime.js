import {bounds, fitOpening} from './reading-surface.js?v=1228960608';
import {restingBranchBlue, restingBranchGreen, activeBranchBlue, activeBranchGreen} from '../editions-map/branch-colours.js?v=72d2189d';
import {createBranchMotion, createScrollFollow} from '../editions-map/branch-motion.js?v=5aea89ea';
import {liftStemOpacity, stemOpacity} from '../editions-map/stem-opacity.js?v=895cae70';

// Only the standalone chapter map's animation loop imports this scheduler.
// Preserve its next callback while an opaque section covers the shared iframe.
const frame = window.frameElement;
const embedded = frame?.matches('iframe[data-case-map]');
let exposed = !embedded;
let onPage = true;
let running;
let frameId = null;
let nextFrame = null;
let beforeDraw;
let releasePivot;
let previousTime;
const firstOpening = 1060;
let unfoldDuration = firstOpening;
let opening = null, unfoldTime = unfoldDuration, lastUnfoldFrame;
let openingAngle = 0;
const chapterAngles = new Map();
// A chapter's pose follows its place in the article, even on a direct link.
const {chapters: readingOrder} = JSON.parse(document.getElementById('case-content').textContent);
const chapterIndex = new Map(readingOrder.map(({section}, i) => [section, i]));
const chapterRoll = [0, 54, 91, 156, 228];
let resolveFirstExposure;
const firstExposure = new Promise(resolve => { resolveFirstExposure = resolve; });

// Move the chapter canvas and its hit targets together, outside the orbit.
// Sample page travel rather than wheel input so touch and momentum work too.
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const branches = createBranchMotion();
const scrollFollow = createScrollFollow();
let lastScrollY, carry = 0;

function resetCarry() {
  if (carry) frame.style.translate = '';
  lastScrollY = undefined;
  scrollFollow.reset();
  carry = 0;
}

function followScroll(ms) {
  if (reducedMotion.matches) return resetCarry();
  if (ms <= 0) return;
  const y = Math.max(0, window.parent.scrollY);
  const distance = y - (lastScrollY ?? y);
  lastScrollY = y;
  // Ignore a discontinuity but allow the previous movement to settle.
  const travel = ms > 140 || Math.abs(distance) > bounds.height ? 0 : distance;
  // Hold a pressed target still until the tap ends or native scrolling takes over.
  if (!travel && (!carry || document.documentElement.matches(':active'))) return;
  carry = scrollFollow.advance(travel, Math.min(ms,50)/1000, Math.min(8,bounds.height*.018));
  frame.style.translate = carry ? '0 ' + carry + 'px' : '';
}

function schedule() {
  if (!running || frameId !== null || !nextFrame) return;
  frameId = window.requestAnimationFrame(time => {
    frameId = null;
    if (!running) return;
    const draw = nextFrame;
    nextFrame = null;
    if (previousTime !== undefined) {
      const ms = time - previousTime;
      if (opening) followScroll(ms);
      if (beforeDraw && unfoldTime >= unfoldDuration) beforeDraw(Math.min(.05, ms / 1000));
    }
    previousTime = time;
    draw(time);
  });
}

function synchronize() {
  const visible = exposed && onPage && !document.hidden;
  if (visible === running) return;
  running = visible;
  previousTime = undefined;
  resetCarry();
  branches.reset();
  lastUnfoldFrame = undefined;
  if (!running) releasePivot?.();
  document.documentElement.dataset.renderState = running ? 'running' : 'paused';
  if (running) {
    resolveFirstExposure?.();
    resolveFirstExposure = null;
    schedule();
  } else if (frameId !== null) {
    window.cancelAnimationFrame(frameId);
    frameId = null;
  }
}

export async function whenMapVisible() {
  await firstExposure;
  fitOpening();
  if (embedded) {
    // Match the branch used to open the project.
    const blue = frame.ownerDocument.documentElement.dataset.branch === 'blue';
    frame.caseMapRuntime.ink = blue ? restingBranchBlue : restingBranchGreen;
    const active = blue ? activeBranchBlue : activeBranchGreen;
    frame.caseMapRuntime.activeInk = active;
    document.documentElement.style.setProperty('--branch-accent', `color(display-p3 ${active.join(' ')})`);
  }
  // The frozen map reads its own fragment before painting its first label.
  const chapter = frame?.dataset.readingChapter;
  if (chapter) history.replaceState(history.state, '', '#' + encodeURIComponent(chapter));
}

export function requestMapFrame(draw) {
  nextFrame = draw;
  schedule();
}

export function enableReadingOrbit(turn, release) {
  releasePivot = release;
  let phase = 0;
  beforeDraw = dt => {
    const next = phase + dt * .06;
    // Apply only the idle increment, preserving the reader's own viewing angle.
    if (turn(.135 * (Math.sin(next) - Math.sin(phase)))) phase = next;
  };
}

// Relative to the reading chapter. The short pauses between groups are
// deliberate. Each tip also has its own travel time.
const timingKeys = [[0,.61], [.12,.58], [.17,.63], [.34,.56], [.42,.58]];
// Sample the same stagger across the available spokes without extending the opening.
const chapterTiming = readingOrder.map((_, order) => {
  const position = order * (timingKeys.length - 1) / Math.max(1, readingOrder.length - 1);
  const index = Math.floor(position);
  const start = timingKeys[index];
  if (position === index) return start;
  const end = timingKeys[index + 1];
  return start.map((value, i) => value + (end[i] - value) * (position - index));
});
function smooth(value) {
  const x = Math.min(1,Math.max(0,value));
  return x*x*(3-2*x);
}

// Turn the trunk into the gap between the chapter labels in each opening.
// Values are the bend in radians and the fraction of its native reach.
const rootPoses = [[0,.75], [-.12,.74], [.28,.77], [-.03,.57], [-.68,.81]];
let rootPose = rootPoses[0];

// Reserve pose zero for the title. Longer stories reuse the four orbit
// offsets, with a distinct roll for every opening.
function poseIndex(section) {
  const index = chapterIndex.get(section) ?? 0;
  return index ? 1 + (index - 1) % (rootPoses.length - 1) : 0;
}

// Three short sprays use existing decorative tips as their joints. They
// share the map's perspective and stroke widths but have no links or labels.
const sprays = new Map([
  [0, [[-.52,.52], [.08,.72], [.76,.38]]],
  [6, [[-.64,.64], [.24,.50]]],
  [12, [[-.72,.51], [-.21,.68], [.56,.46]]]
]);
const extraTips = [...sprays.values()].reduce((n,forks) => n+forks.length,0);

function addSpray(scene, stem, template, forks, angle) {
  const {nodes,edges,packed} = scene;
  const joint = nodes[stem.targetIndex];
  for (const [i,[turn,length]] of forks.entries()) {
    const at = nodes.length, line = edges.length;
    const delay = .31 + joint.unfoldDelay * .46 + .048*i;
    const growth = smooth((scene.revealProgress - delay) / .31);
    const reach = joint.homeReach * length * growth;
    const theta = angle + turn - .42*(1-growth);
    const tip = {...joint, id:joint.id+'/tip/'+i, r:1.5,
      x:joint.x+reach*Math.cos(theta), y:joint.y+reach*Math.sin(theta),
      branchChild:true, branchParent:joint.id, branchParentIndex:stem.targetIndex,
      branchDepthOffset:reach*turn*.42, branchPose:{}};
    nodes.push(tip);
    edges.push({...stem,source:joint.id,sourceIndex:stem.targetIndex,sourceX:joint.x,sourceY:joint.y,
      target:tip.id,targetIndex:at,targetX:tip.x,targetY:tip.y});
    packed.nodes.copyWithin(at*16,stem.targetIndex*16,stem.targetIndex*16+16);
    packed.nodes[at*16+7] = .32*growth;
    packed.edges.copyWithin(line*20,template*20,template*20+20);
    packed.edges[line*20+11] = .16*growth;
    packed.edges[line*20+15] = .12*growth;
  }
}

function shapeBranches(scene, hub, chapters) {
  const {nodes,edges,packed} = scene;
  const ink = frame.caseMapRuntime.ink;
  const rootIndex = nodes.findIndex(n => n.id === 'environment:@root');
  const root = nodes[rootIndex];
  const narrow = bounds.width < 700;
  if (root) {
    // Reconnect the actual background junction, keeping its original depth.
    const [turn,distance] = rootPose;
    const room = narrow ? Math.min(bounds.width/390,bounds.height/410) : bounds.height/450;
    const reach = distance * Math.max(.6,Math.min(1,room));
    const x = root.x-hub.x, y = root.y-hub.y;
    root.x = hub.x + (x*Math.cos(turn)-y*Math.sin(turn))*reach;
    root.y = hub.y + (y*Math.cos(turn)+x*Math.sin(turn))*reach;
    root.r = 3.5;
    root.shape = 'square';
    root.shapeValue = packed.nodes[rootIndex*16+3] = 1;
    root.opacity = .56;
    root.behindCaption = true;
    root.fadeNearCamera = true;
    packed.nodes.set(ink,rootIndex*16+4);
    packed.nodes[rootIndex*16+7] = root.opacity;
  }
  // The native buffers usually have spare slots; grow only when needed.
  for (const [key,size] of [['nodes',(nodes.length+extraTips)*16],['edges',(edges.length+extraTips)*20]]) {
    if (packed[key].length >= size) continue;
    const buffer = new Float32Array(size);
    buffer.set(packed[key]);
    packed[key] = buffer;
  }
  let rank = 0;
  edges.forEach((edge,i) => {
    const k = i*20;
    const base = edge.t0 === 0 && edge.t1 === 1;
    if (root && edge.sourceIndex === rootIndex) {
      edge.behindCaption = true;
      edge.sourceX = root.x;
      edge.sourceY = root.y;
      if (edge.target === 'merch') return;
      const trunk = edge.target === hub.id;
      if (!trunk && !base) return;
      const colour = trunk ? ink : nodes[edge.targetIndex].green ? restingBranchGreen : restingBranchBlue;
      packed.edges.set(colour,k+8);
      packed.edges.set(colour,k+12);
      const light = .65 + .35*smooth(scene.revealProgress/.32);
      packed.edges[k+11] = trunk ? (base ? .38*light : 0) : .105;
      packed.edges[k+15] = trunk ? (base ? .64*light : .20) : .05;
      return;
    }
    if (edge.source !== hub.id) return;
    const tip = nodes[edge.targetIndex];
    if (tip.kind === 'decoration') {
      edge.behindCaption = true;
      packed.edges.set(ink,k+8);
      packed.edges.set(ink,k+12);
      packed.edges[k+11] = base ? .20 : 0;
      packed.edges[k+15] = base ? .135 : .09;
      if (base) {
        const iTip = rank++;
        const angle = Math.atan2(tip.y-hub.y,tip.x-hub.x);
        // The outer fork needs room for its three tips, including in depth.
        const trim = iTip === 0 ? (narrow ? .56 : .82) : 1;
        const reach = (narrow ? .71 : .90) * (.91 + .12*Math.cos(iTip*2.3)) * trim;
        tip.homeReach *= trim;
        tip.behindCaption = true;
        tip.x = hub.x + (tip.x-hub.x)*reach;
        tip.y = hub.y + (tip.y-hub.y)*reach;
        // The small shoots open just behind the nearest chapter.
        const nearest = chapters.reduce((a,b) =>
          Math.cos(angle-b.angle)>Math.cos(angle-a.angle) ? b : a);
        tip.unfoldDelay = nearest.unfoldDelay + .095 + .065*Math.sin(iTip*1.72);
        tip.unfoldDuration = Math.min(1-tip.unfoldDelay,.40 + .07*Math.cos(iTip*2.21));
        packed.nodes.set(ink,edge.targetIndex*16+4);
        packed.nodes[edge.targetIndex*16+7] = .36;
        const forks = sprays.get(iTip);
        if (forks) addSpray(scene,edge,i,forks,angle);
      }
    }
    edge.targetX = tip.x;
    edge.targetY = tip.y;
  });
  packed.nodeCount = nodes.length;
  packed.edgeCount = edges.length;
}

// Keep the original flower's irregular reaches, but give each chapter its
// own sector. Spread the fan along the wide axis before camera projection.
// Moving the world endpoints together keeps strokes, picking and text aligned.
function shapeChapters(scene, hubId, chapters, activeId) {
  scene.stemOpacity = stemOpacity;
  const hub = scene.nodes.find(node => node.id === hubId);
  if (!hub || !chapters.length) return;
  if (opening && !reducedMotion.matches) {
    scene.branchMotion = branches;
    scene.pivotId = activeId;
    scene.carry = carry;
  }
  const roll = openingAngle * Math.PI / 180;
  const c = Math.cos(roll), s = Math.sin(roll);
  const t = scene.revealProgress;
  if (t < 1) {
    // Rise just past the resting position, then ease back as the last tips
    // open. Unroll the drift so the lift reads upward in every chapter.
    const strength = Math.min(1, unfoldDuration / 920);
    const lift = Math.min(6, bounds.height * .013) * strength;
    const crest = .55 + .055*c;
    const x = lift * .38*s * Math.sin(Math.PI*t)**2;
    const y = lift * (1 - 1.4*smooth(t/crest) + .4*smooth((t-crest)/(1-crest)));
    scene.openingDrift = {x:c*x + s*y, y:c*y - s*x, strength};
  }
  const spread = Math.min(.48, Math.max(0, (bounds.width / bounds.height - 1) * .32));
  const active = chapters.findIndex(chapter => chapter.id === activeId);
  const endpoints = [];
  for (let i = 0; i < chapters.length; i++) {
    const id = chapters[i].id;
    const index = scene.nodes.findIndex(node => node.id === id);
    if (index < 0) continue;
    const tip = scene.nodes[index];
    const x = tip.x - hub.x, y = tip.y - hub.y;
    const radius = Math.hypot(x,y);
    const angle = 2 * Math.PI * i / chapters.length - Math.PI * .46;
    const weight = i === active ? 1.17 : 1;
    const u = (.56*x + .44*radius*Math.cos(angle)) * weight;
    const v = (.56*y + .44*radius*Math.sin(angle)) * weight;
    const stretch = (c*u - s*v) * spread;
    tip.x = hub.x + u + c*stretch;
    tip.y = hub.y + v - s*stretch;
    const order = (i - active + chapters.length) % chapters.length;
    [tip.unfoldDelay,tip.unfoldDuration] = chapterTiming[order];
    endpoints.push({angle:Math.atan2(tip.y-hub.y,tip.x-hub.x),unfoldDelay:tip.unfoldDelay});
  }
  if (endpoints.length) shapeBranches(scene,hub,endpoints);
  liftStemOpacity(scene);
}

document.addEventListener('visibilitychange', synchronize);
window.addEventListener('resize', branches.reset);
reducedMotion.addEventListener('change', branches.reset);
window.addEventListener('pagehide', () => { onPage = false; synchronize(); });
window.addEventListener('pageshow', () => { onPage = true; synchronize(); });
synchronize();

if (embedded) {
  frame.caseMapRuntime = {
    shapeChapters,
    poseIndex,
    get openingAngle() { return openingAngle; },
    setOpening(section) {
      if (section === opening) return;
      resetCarry();
      branches.reset();
      opening = section;
      if (section) {
        // Give each chapter its own recognisable angle, even on the way back.
        const revisit = chapterAngles.has(section);
        unfoldDuration = !chapterAngles.size ? firstOpening : revisit ? 820 : 920;
        if (!revisit) {
          const index = chapterIndex.get(section) ?? 0;
          const angle = chapterRoll[index] ?? chapterRoll.at(-1) + (index - chapterRoll.length + 1) * 56;
          chapterAngles.set(section, angle + Math.random() * 8 - 4);
        }
        openingAngle = chapterAngles.get(section);
        rootPose = rootPoses[poseIndex(section)];
      }
      unfoldTime = 0;
      lastUnfoldFrame = undefined;
      releasePivot?.();
    },
    revealProgress(section, reduced) {
      if (reduced) {
        unfoldTime = unfoldDuration;
        return 1;
      }
      if (!opening || section !== opening) return 0;
      if (unfoldTime < unfoldDuration) {
        const now = performance.now();
        if (lastUnfoldFrame !== undefined)
          unfoldTime = Math.min(unfoldDuration, unfoldTime + Math.min(50, now - lastUnfoldFrame));
        lastUnfoldFrame = now;
      }
      return unfoldTime / unfoldDuration;
    },
    setActive(value) {
      exposed = Boolean(value);
      synchronize();
    }
  };
  frame.dispatchEvent(new CustomEvent('case-map-runtime-ready', {bubbles:true}));
}
