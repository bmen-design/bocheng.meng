import {connectMapInput} from './case-map-input.js';
import {connectCaseReading} from './case-reading.js';

const frame = document.querySelector('iframe[data-case-backdrop]');
const study = frame.parentElement;
const hero = study.querySelector('[data-hero-stage]');
const windows = study.querySelectorAll('[data-reveal-window]');
const exposed = new Set();
const minimumExposure = 0.000001;
let pastHero = false;

const reading = connectCaseReading(study, active => {
  if (study.hasAttribute('data-layout-study')) frame.dataset.readingChapter = active;
  frame.contentWindow?.postMessage({type: 'case-map:context', active}, location.origin);
});

function sync() {
  const visible = pastHero && exposed.size > 0;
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

// Observe the openings, since the fixed iframe itself always intersects.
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

function revealKeyboardFocus(event) {
  if (!event.target.matches(':focus-visible') || !exposed.size) return;
  const rect = event.target.getBoundingClientRect();
  const x = rect.left + rect.width / 2;
  const y = rect.top + rect.height / 2 + parseFloat(getComputedStyle(frame).paddingTop);
  if (document.elementFromPoint(x, y) === frame) return;

  // When only a slice is exposed, Tab can focus a node behind the paper.
  // Bring the nearest opening to that node without moving the fixed map.
  const midpoint = opening => {
    const bounds = opening.getBoundingClientRect();
    return bounds.top + bounds.height / 2;
  };
  const nearest = [...exposed].reduce((a, b) =>
    Math.abs(midpoint(a) - y) < Math.abs(midpoint(b) - y) ? a : b);
  window.scrollBy({top: midpoint(nearest) - y, behavior: 'instant'});
}

connectMapInput(frame, revealKeyboardFocus);
sync();
