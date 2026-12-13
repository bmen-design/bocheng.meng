import { createGraph } from 'locked/graph-engine.js';
import { createScene } from 'locked/scene.js';
import { restingBranchGreen } from 'locked/vendor/graph-runtime.js';
import { createCaseLabels } from 'locked/case-labels.js';

const { title, hubId, chapters, plainHub = false, screenSpaceMarks = false, structureScale } = JSON.parse(document.getElementById('case-content').textContent);
const { data, config } = JSON.parse(document.getElementById('native-data').textContent);
const map = document.querySelector('nav[data-case-runtime]');
const canvas = map.querySelector('canvas');
const byId = new Map(chapters.map(chapter => [chapter.id, chapter]));
const bySection = new Map(chapters.map(chapter => [chapter.section, chapter]));
const decorationOpacity = 0.20;
const orbitScale = 0.8;
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const embedded = window.parent !== window && location.origin !== 'null';
const branchInk = window.frameElement?.caseMapRuntime?.ink;
const activeInk = window.frameElement?.caseMapRuntime?.activeInk ?? branchInk;
let width = map.clientWidth, height = map.clientHeight;
// Keep the authored arrangement in its own coordinate space. The sample
// projects that arrangement into a taller canvas while keeping ink in CSS px.
function framingHeight() {
  if (!structureScale) return height;
  const scale = width <= structureScale.breakpoint ? structureScale.narrow : structureScale.wide;
  return Math.max(1, Math.round(height / scale));
}
let activeId = chapters[0].id, hoverId = null, keyboardId = null;
let input = 'mouse', hostUrl, lastTime, gesture, lastOpeningAngle;
let resumeHoverOnMove = false, lastPointerX, lastPointerY;
const graph = createGraph(data, config, width, framingHeight());
const scene = createScene(canvas, data, graph.setRendererBackend, {screenSpaceMarks});
const labels = createCaseLabels(map, {
  hubId, hubTitle: title, chapters, plainHub, onHover: hover, onSelect: select,
  inputMethod: () => input,
  hrefFor(id, section) {
    if (!hostUrl) return '#' + encodeURIComponent(section);
    const url = new URL(hostUrl);
    url.hash = section;
    return url.href;
  }
});

function syncHash() {
  activeId = (bySection.get(location.hash.slice(1)) || chapters[0]).id;
}

function select(id) {
  const chapter = byId.get(id);
  if (!chapter) return;
  activeId = id;
  if (embedded) window.parent.postMessage({ type: 'case-map:jump', id: chapter.section }, location.origin);
  else location.hash = chapter.section;
}

function hover(id, device) {
  if (id && device !== 'keyboard' && (gesture?.orbiting || resumeHoverOnMove)) return;
  if (device === 'keyboard') keyboardId = byId.has(id) ? id : null;
  const next = byId.has(id) ? id : keyboardId;
  if (next === hoverId) return;
  hoverId = next;
  graph.hover(next);
  scene.lockHover(Boolean(next));
}

function onContext(event) {
  if (!embedded || event.source !== window.parent || event.origin !== location.origin ||
      event.data?.type !== 'case-map:context') return;
  activeId = bySection.get(event.data.active)?.id ?? activeId;
  hostUrl = window.parent.location.href;
  labels.refreshHrefs();
}

// Keep opacity on the paint buffer. The native scene also uses node.opacity
// to control stem curvature and picking, independently of the decorative ink.
function chapterFrame(dt) {
  const frame = graph.frame(dt);
  const packedNodes = frame.packed.nodes;
  for (let index = 0; index < frame.nodes.length; index++) {
    const node = frame.nodes[index], offset = index * 16;
    if (plainHub && node.id === hubId) {
      node.focusRing = 0;
      node.shape = 'square';
      node.shapeValue = packedNodes[offset + 3] = 1;
      if (branchInk) packedNodes.set(branchInk, offset + 4);
    } else if (byId.has(node.id)) {
      // Use the same square for paint, picking, camera framing and captions.
      node.r = node.restRadius = 2;
      node.shape = 'square';
      node.shapeValue = 1;
      if (node.label) node.label.radius = node.r;
      packedNodes[offset + 2] = node.r;
      packedNodes[offset + 3] = node.shapeValue;
      if (branchInk) {
        // Preserve the reading location while previewing a different link.
        const lit = node.id === activeId || node.id === hoverId;
        if (lit) node.backgroundWeight = 0;
        packedNodes.set(lit ? activeInk : branchInk, offset + 4);
        if (!lit) packedNodes[offset + 7] *= .64;
      } else if (node.green) packedNodes.set(restingBranchGreen, offset + 4);
    } else if (node.id === '@root' || node.id === 'merch' || node.id.startsWith('@cover:')) {
      node.id = 'environment:' + node.id;
      node.r = node.opacity = 0;
      node.interactive = false;
      delete node.label;
      packedNodes[offset + 2] = packedNodes[offset + 7] = packedNodes[offset + 13] = 0;
    } else if (node.kind === 'decoration') {
      node.fadeNearCamera = true;
      packedNodes[offset + 7] = Math.min(1, node.opacity) * decorationOpacity;
      packedNodes[offset + 13] *= decorationOpacity;
    }
  }
  for (let i = 0; i < frame.edges.length; i++) {
    const edge = frame.edges[i];
    if (edge.source === '@root' || edge.target === 'merch') {
      edge.returnTether = false;
      frame.packed.edges[i * 20 + 11] = frame.packed.edges[i * 20 + 15] = 0;
    } else if (edge.source !== hubId || !byId.has(edge.target)) {
      edge.fadeNearCamera = true;
      frame.packed.edges[i * 20 + 11] *= decorationOpacity;
      frame.packed.edges[i * 20 + 15] *= decorationOpacity;
    } else if (branchInk) {
      const offset = i * 20;
      const lit = edge.target === activeId || edge.target === hoverId;
      if (lit) edge.backgroundWeight = 0;
      const strokes = frame.packed.edges;
      const ink = lit ? activeInk : branchInk;
      strokes.set(ink, offset + 8);
      strokes.set(ink, offset + 12);
      // Only strengthen the underlying stem. Preserve travelling light ramps.
      if (edge.t0 === 0 && edge.t1 === 1) {
        strokes[offset + 11] = lit ? .65 : .22;
        strokes[offset + 15] = lit ? .85 : .40;
      }
    }
  }
  const fluid = frame.packed.fluid;
  if (fluid) frame.packed.fluid = { ...fluid, intensity: fluid.intensity * decorationOpacity,
    ambientIntensity: fluid.ambientIntensity * decorationOpacity };
  return frame;
}

function draw(dt) {
  const frame = chapterFrame(dt);
  if (structureScale && embedded) {
    const section = byId.get(activeId).section;
    const runtime = window.frameElement?.caseMapRuntime;
    frame.revealProgress = runtime?.revealProgress(section, reducedMotion.matches) ?? 1;
    frame.captionBounds = labels.visibleBounds();
    frame.fitOpeningCaptions = runtime?.openingAngle !== lastOpeningAngle;
    lastOpeningAngle = runtime?.openingAngle;
  }
  const points = scene.paint(frame, dt, hoverId);
  labels.render(points, width, height, { activeId, hoverId });
}

function loop(time) {
  const dt = lastTime === undefined ? 1 / 60 : Math.min(.05, (time - lastTime) / 1000);
  lastTime = time;
  draw(dt);
  requestAnimationFrame(loop);
}

function motion() {
  graph.setReducedMotion(reducedMotion.matches);
  scene.setReducedMotion(reducedMotion.matches);
}

function chapterAt(x, y, touch) {
  const hit = scene.pick(x, y, touch);
  return byId.has(hit?.id) ? hit.id : null;
}

let orbitX = 0, orbitY = 0;
function orbit(dx, dy, direct = false) {
  const limit = Math.max(340, Math.min(width, height) * .85) / Math.PI;
  const nextY = Math.max(-1.2, Math.min(1.2, orbitY - dy / limit));
  scene.orbit(dx, (orbitY - nextY) * limit, direct);
  orbitX += dx / limit;
  orbitY = nextY;
}

map.addEventListener('pointerdown', event => {
  input = event.pointerType;
  keyboardId = null;
  resumeHoverOnMove = false;
  if (!event.isPrimary || event.button !== 0 || event.target.closest('.map-label')) return;
  gesture = { id: event.pointerId, x: event.clientX, y: event.clientY,
    lastX: event.clientX, lastY: event.clientY, orbiting: false };
});
map.addEventListener('pointermove', event => {
  if (!gesture && (event.clientX !== lastPointerX || event.clientY !== lastPointerY)) resumeHoverOnMove = false;
  lastPointerX = event.clientX;
  lastPointerY = event.clientY;
}, { capture: true });
map.addEventListener('pointermove', event => {
  const { clientX: x, clientY: y, pointerType } = event;
  if (gesture && gesture.id === event.pointerId) {
    if (!gesture.orbiting) {
      const dx = x - gesture.x, dy = y - gesture.y;
      if (Math.hypot(dx, dy) < 6) return;
      if (pointerType === 'touch' && Math.abs(dy) > Math.abs(dx)) {
        gesture = null;
        return;
      }
      gesture.orbiting = true;
      resumeHoverOnMove = true;
      map.setPointerCapture(event.pointerId);
      hover(null);
      scene.brushAt(null, null);
    }
    orbit((x - gesture.lastX) * orbitScale, (y - gesture.lastY) * orbitScale, true);
    gesture.lastX = x; gesture.lastY = y;
    return;
  }
  if (pointerType === 'touch' || resumeHoverOnMove || event.target.closest('.map-label')) return;
  scene.setPointer(width / 2 + (x - width / 2) * orbitScale, height / 2 + (y - height / 2) * orbitScale);
  scene.brushAt(x, y);
  const pointer = scene.layoutPoint(x, y);
  graph.stirHero(pointer.x, pointer.y, event.timeStamp, pointerType);
  const id = chapterAt(x, y, false);
  hover(id);
  canvas.style.cursor = id ? 'pointer' : 'grab';
});
map.addEventListener('pointerup', event => {
  if (gesture?.id !== event.pointerId) return;
  const tap = !gesture.orbiting;
  gesture = null;
  if (tap) select(chapterAt(event.clientX, event.clientY, event.pointerType === 'touch'));
});
map.addEventListener('pointercancel', event => {
  if (gesture?.id === event.pointerId) gesture = null;
});
map.addEventListener('lostpointercapture', event => {
  // Moving implicit touch capture from the canvas to the map also fires this
  // event on the canvas. Only end the drag when the map itself loses capture.
  if (event.target === map && gesture?.id === event.pointerId) gesture = null;
});
map.addEventListener('pointerleave', () => {
  if (!gesture?.orbiting) {
    gesture = null;
    scene.setPointer(null, null);
    scene.brushAt(null, null);
    graph.stirHero(null, null);
    hover(null);
  }
});
window.addEventListener('keydown', event => {
  input = 'keyboard';
  if (event.target !== map) return;
  const step = 22 * orbitScale, deltas = {
    ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step]
  };
  if (event.key === 'Home') {
    const scale = Math.max(340, Math.min(width, height) * .85) / Math.PI;
    orbit(-orbitX * scale, orbitY * scale);
    scene.setPointer(null, null);
  } else if (deltas[event.key]) orbit(...deltas[event.key]);
  else return;
  event.preventDefault();
});
window.addEventListener('message', onContext);
window.addEventListener('hashchange', syncHash);
document.addEventListener('visibilitychange', () => { lastTime = undefined; });
new ResizeObserver(() => {
  if (width === map.clientWidth && height === map.clientHeight) return;
  width = map.clientWidth; height = map.clientHeight;
  const layoutHeight = framingHeight();
  scene.resize(width, height, layoutHeight);
  graph.resize(width, layoutHeight);
}).observe(map);

syncHash();
graph.select(hubId);
scene.resize(width, height, framingHeight());
scene.setReducedMotion(true);
graph.setReducedMotion(true);
// The archived controller warms its simulation in batches. Complete the
// original warm-up and skip the homepage entrance before the first paint.
let initialFrame = graph.frame(1 / 60);
while (initialFrame.nodes.some(node => node.introExtent !== undefined)) {
  initialFrame = graph.frame(.05);
}
// Fit the first visible captions using the embedded font's actual metrics.
await document.fonts.load('300 11px "Sohne Mono"').catch(() => {});
draw(1 / 60);
graph.setOrbitSpeedScale(orbitScale);
motion();
reducedMotion.addEventListener('change', motion);
requestAnimationFrame(loop);
if (embedded) window.parent.postMessage({ type: 'case-map:ready' }, location.origin);
