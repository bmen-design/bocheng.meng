// The reader's grid sets the camera and labels. Only the drawing surface
// extends across the viewport, underneath the article and the sticky index.
import {CanvasRenderer as NativeCanvas, createRenderer as nativeRenderer} from 'archive/graph-renderer.js';
import {expose} from '../editions-map/lens.js?v=ad88fffada';

export const bounds = {x: 0, y: 0, width: innerWidth, height: innerHeight};
const frame = window.frameElement;
const map = document.querySelector('nav[data-case-runtime]');
let opening;

function measure() {
  const rect = opening?.getBoundingClientRect();
  bounds.width = Math.round(rect?.width ?? innerWidth);
  bounds.height = Math.round(rect?.height ?? innerHeight);
  if (!rect) return;
  // Ignore the article's scroll position and the iframe's small vertical
  // follow motion. Both the marks and their links move with the iframe.
  bounds.x = rect.left - frame.getBoundingClientRect().left;
  bounds.y = (innerHeight - rect.height) / 2;
  Object.assign(map.style, {
    left: bounds.x + 'px', top: bounds.y + 'px',
    width: bounds.width + 'px', height: bounds.height + 'px'
  });
  map.toggleAttribute('data-compact', bounds.width < 600);
}

export function fitOpening() {
  opening = frame?.parentElement?.querySelector('[data-reveal-window]');
  measure();
  if (opening) new ResizeObserver(measure).observe(opening);
  window.addEventListener('resize', measure);
}

// The native scene rebuilds these projected buffers on every paint. Move
// the ink and expand its clip rectangles after fitting, picking and motion
// have finished, so WebGPU and Canvas2D can use exactly the same geometry.
function placeInk({nodes, nodeCount, edges, edgeCount}, width, height) {
  const offset=frame?.junction?.();
  const x=bounds.x+(offset?.x??0),y=bounds.y+(offset?.y??0);
  const nodeStride = 16, edgeStride = 20;
  for (let i = 0; i < nodeCount * nodeStride; i += nodeStride) {
    nodes[i] += x;
    nodes[i+1] += y;
    nodes[i+8] = nodes[i+9] = 0;
    nodes[i+10] = width;
    nodes[i+11] = height;
  }
  const stems=frame?.lens?.stems ?? 1;
  for (let i = 0; i < edgeCount * edgeStride; i += edgeStride) {
    edges[i+11] *= stems;
    edges[i+15] *= stems;
    edges[i] += x;
    edges[i+1] += y;
    edges[i+2] += x;
    edges[i+3] += y;
    edges[i+16] = edges[i+17] = 0;
    edges[i+18] = width;
    edges[i+19] = height;
  }
}

class ReadingSurface {
  constructor(renderer, canvas) { this.renderer = renderer; this.canvas=canvas; }
  loadImages(...args) { return this.renderer.loadImages(...args); }
  imageAspect(slot) { return this.renderer.imageAspect(slot); }
  dispose() { this.renderer.dispose(); }

  resize() {
    this.width = innerWidth;
    this.height = innerHeight;
    this.ratio = devicePixelRatio;
    this.renderer.resize(this.width, this.height, this.ratio);
  }

  draw(packed) {
    // The browser bars or pixel ratio can change without resizing the grid.
    if (this.width !== innerWidth || this.height !== innerHeight || this.ratio !== devicePixelRatio)
      this.resize();
    if (opening) placeInk(packed, this.width, this.height);
    this.renderer.draw(packed);
    expose(this.canvas);
  }
}

export class CanvasRenderer extends ReadingSurface {
  constructor(canvas) { super(new NativeCanvas(canvas),canvas); }
}

export async function createRenderer(...args) {
  return new ReadingSurface(await nativeRenderer(...args),args[0]);
}
