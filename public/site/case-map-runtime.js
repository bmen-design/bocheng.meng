// Only the standalone chapter map's animation loop imports this scheduler.
// Preserve its next callback while an opaque section covers the shared iframe.
const frame = window.frameElement;
const embedded = frame?.matches('iframe[data-case-map]');
let exposed = !embedded;
let onPage = true;
let running;
let frameId = null;
let nextFrame = null;
let resolveFirstExposure;
const firstExposure = new Promise(resolve => { resolveFirstExposure = resolve; });

function schedule() {
  if (!running || frameId !== null || !nextFrame) return;
  frameId = window.requestAnimationFrame(time => {
    frameId = null;
    if (!running) return;
    const draw = nextFrame;
    nextFrame = null;
    draw(time);
  });
}

function synchronize() {
  const visible = exposed && onPage && !document.hidden;
  if (visible === running) return;
  running = visible;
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
