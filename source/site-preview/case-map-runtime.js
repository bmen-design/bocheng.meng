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
let resolveFirstExposure;
const firstExposure = new Promise(resolve => { resolveFirstExposure = resolve; });

function schedule() {
  if (!running || frameId !== null || !nextFrame) return;
  frameId = window.requestAnimationFrame(time => {
    frameId = null;
    if (!running) return;
    const draw = nextFrame;
    nextFrame = null;
    if (beforeDraw && previousTime !== undefined) beforeDraw(Math.min(.05, (time - previousTime) / 1000));
    previousTime = time;
    draw(time);
  });
}

function synchronize() {
  const visible = exposed && onPage && !document.hidden;
  if (visible === running) return;
  running = visible;
  previousTime = undefined;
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

document.addEventListener('visibilitychange', synchronize);
window.addEventListener('pagehide', () => { onPage = false; synchronize(); });
window.addEventListener('pageshow', () => { onPage = true; synchronize(); });
synchronize();

if (embedded) {
  frame.caseMapRuntime = {
    setActive(value) {
      exposed = Boolean(value);
      synchronize();
    }
  };
  frame.dispatchEvent(new CustomEvent('case-map-runtime-ready', {bubbles:true}));
}
