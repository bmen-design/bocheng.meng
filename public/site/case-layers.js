import {connectMapInput} from './case-map-input.js';
import {connectCaseReading} from './case-reading.js';

const frame = document.querySelector('iframe[data-case-backdrop]');
const study = frame.parentElement;
const hero = study.querySelector('[data-hero-stage]');
const windows = study.querySelectorAll('[data-reveal-window]');
const exposed = new Set();
const minimumExposure = 0.000001;
const centerInWindow = study.hasAttribute('data-layout-study');
const toolbar = document.querySelector('[data-case-topbar]');
let pastHero = false;

const reading = connectCaseReading(study, active => {
  frame.contentWindow?.postMessage({type: 'case-map:context', active}, location.origin);
});

// Frame the largest visible opening, including the last one when the document
// reaches its scroll limit. Moving the iframe keeps native pointer coordinates.
function placeInOpening() {
  const viewport = window.visualViewport;
  const top = Math.max(toolbar.getBoundingClientRect().bottom, viewport?.offsetTop ?? 0);
  const bottom = viewport ? viewport.offsetTop + viewport.height : innerHeight;
  let largest = 0, center;
  for (const opening of exposed) {
    const rect = opening.getBoundingClientRect();
    const start = Math.max(top, rect.top), end = Math.min(bottom, rect.bottom);
    if (end - start > largest) {
      largest = end - start;
      center = (start + end) / 2;
    }
  }
  if (largest) {
    frame.style.setProperty('--opening-center', center + 'px');
    frame.style.setProperty('--opening-height', largest + 'px');
  }
  return largest > 0;
}

function sync() {
  const visible = pastHero && exposed.size > 0 && (!centerInWindow || placeInOpening());
  frame.toggleAttribute('data-hero-past', pastHero);
  frame.inert = !visible;
  if (visible) frame.removeAttribute('aria-hidden');
  else frame.setAttribute('aria-hidden', 'true');
  frame.caseMapRuntime?.setActive(visible);
}

window.addEventListener('message', ({source, origin, data}) => {
  if (source !== frame.contentWindow || origin !== location.origin) return;
  if (data?.type === 'case-map:ready') reading.publish();
  if (data?.type === 'case-map:jump') reading.jump(data.id);
});

// The openings determine whether the chapter map is visible through the paper.
const observer = new IntersectionObserver(entries => {
  for (const entry of entries) {
    if (entry.target === hero) pastHero = entry.boundingClientRect.bottom <= 0;
    else if (entry.isIntersecting && entry.intersectionRatio >= minimumExposure) exposed.add(entry.target);
    else exposed.delete(entry.target);
  }
  sync();
}, {threshold: [0, minimumExposure]});
observer.observe(hero);
for (const opening of windows) observer.observe(opening);
frame.addEventListener('case-map-runtime-ready', sync);
if (centerInWindow) {
  let pending = false;
  const schedule = () => {
    if (pending || !exposed.size) return;
    pending = true;
    requestAnimationFrame(() => { pending = false; sync(); });
  };
  window.addEventListener('scroll', schedule, {passive:true});
  window.addEventListener('resize', schedule);
  window.visualViewport?.addEventListener('resize', schedule);
  window.visualViewport?.addEventListener('scroll', schedule);
}

function revealKeyboardFocus(event) {
  if (!event.target.matches(':focus-visible') || !exposed.size) return;
  const rect = event.target.getBoundingClientRect();
  const bounds = frame.getBoundingClientRect();
  const x = bounds.left + rect.left + rect.width / 2;
  const y = bounds.top + rect.top + rect.height / 2 + parseFloat(getComputedStyle(frame).paddingTop);
  if (document.elementFromPoint(x, y) === frame) return;

  // When only a slice is exposed, Tab can focus a node behind the paper.
  // Reveal the focused node through the nearest opening.
  const midpoint = opening => {
    const bounds = opening.getBoundingClientRect();
    return bounds.top + bounds.height / 2;
  };
  const nearest = [...exposed].reduce((a, b) =>
    Math.abs(midpoint(a) - y) < Math.abs(midpoint(b) - y) ? a : b);
  if (centerInWindow) nearest.scrollIntoView({block:'center', behavior:'instant'});
  else window.scrollBy({top: midpoint(nearest) - y, behavior: 'instant'});
}

connectMapInput(frame, revealKeyboardFocus);
sync();
