const study = document.querySelector('[data-layout-study]');
const desktop = matchMedia('(width > 840px)');
const avatar = document.querySelector('.owner-account img');
const shell = avatar.closest('.site-shell');
const title = study.querySelector('h1');
const backdrop = study.querySelector('[data-case-backdrop]');
const info = study.querySelector('.study-info');
const facts = info.querySelector('.study-facts');
const chapters = [...study.querySelectorAll('.study-chapter-copy')];
const headings = chapters.map(copy => copy.querySelector('h2'));
const runs = headings.map(heading => heading.firstElementChild);
const links = headings.map(heading => {
  const link = document.createElement('a');
  link.href = '#' + heading.id;
  return link;
});
const pins = [];
let current;
let titleBottom = 0;
let frame = 0;

function updateStack() {
  frame = 0;
  if (!desktop.matches) return;
  const infoBox = info.getBoundingClientRect();
  const clip = Math.max(0, titleBottom - infoBox.top);
  const boxes = chapters.map(copy => copy.getBoundingClientRect());
  // The map previews the next chapter. The reading index follows the actual text.
  const pinned = boxes.findLastIndex((box, i) => box.top <= pins[i] + 1);
  const selected = links[pinned];
  // Keep the wash behind the visible index, not the empty space below it.
  const inkBottom = Math.max(titleBottom, infoBox.bottom, boxes[pinned]?.bottom ?? 0);
  backdrop.style.setProperty('--rail-bottom', inkBottom + 'px');
  if (selected !== current) {
    current?.removeAttribute('aria-current');
    selected?.setAttribute('aria-current', 'location');
    current = selected;
  }
  info.style.setProperty('--info-clip', clip + 'px');
}

function schedule() {
  if (desktop.matches && !frame) frame = requestAnimationFrame(updateStack);
}

function measure() {
  if (!desktop.matches) return;
  // WebKit may still be moving the fixed header while the viewport resizes.
  // Measure inside the header so a transient shift cannot move the chapter rail.
  const toolbar = avatar.getBoundingClientRect().bottom - shell.getBoundingClientRect().top;
  const titleHeight = title.getBoundingClientRect().height;
  study.style.setProperty('--study-title-height', titleHeight + 'px');
  const style = getComputedStyle(study);
  const titleGap = parseFloat(style.getPropertyValue('--study-title-gap'));
  const rowGap = parseFloat(style.getPropertyValue('--study-row-gap'));
  const infoGap = parseFloat(style.getPropertyValue('--study-info-gap'));
  const {height: infoHeight, width: railWidth, top: infoTop} = info.getBoundingClientRect();
  study.style.setProperty('--study-rail-width', railWidth + 'px');
  const summaryTop = info.querySelector('.c-gBwTof').getBoundingClientRect().top;
  const ruleGap = summaryTop - info.querySelector('[data-info-label]').getBoundingClientRect().bottom;
  info.parentElement.style.setProperty('--copy-offset', (summaryTop - infoTop) + 'px');
  const lastRow = facts.lastElementChild.getBoundingClientRect();
  study.style.setProperty('--study-row-height', lastRow.height + 'px');
  // Keep the opening lines of the article visible below the last pinned row.
  const heights = headings.map(heading => heading.getBoundingClientRect().height);
  const readingHeight = heights.reduce((sum, h) => sum + h + rowGap, 0) + 96;
  const height = document.documentElement.clientHeight;
  const pin = Math.max(toolbar + 12, Math.min(toolbar + 80, height - titleHeight - readingHeight - 8));
  study.style.setProperty('--study-pin', pin + 'px');
  // On shorter screens let the Info summary scroll away before the facts.
  // Snap to complete rows so the title never clips a pinned value in half.
  const room = height - pin - titleHeight - readingHeight;
  const datesHeight = lastRow.bottom - facts.lastElementChild.previousElementSibling.getBoundingClientRect().top;
  const visibleInfo = [infoHeight, facts.getBoundingClientRect().height, datesHeight]
    .find(size => size + infoGap + 8 <= room) ?? 0;
  const gap = visibleInfo ? infoGap : rowGap;
  titleBottom = pin + titleHeight + Math.max(8, Math.min(titleGap, room - visibleInfo - gap));
  let top = titleBottom + visibleInfo + gap;
  info.style.setProperty('--info-pin', titleBottom + visibleInfo - infoHeight + 'px');
  chapters.forEach((copy, index) => {
    const section = copy.parentElement;
    pins[index] = top;
    // Match the Info rule-to-text distance even for a wrapped chapter title.
    section.style.setProperty('--copy-offset', (heights[index] + ruleGap) + 'px');
    section.style.setProperty('--chapter-pin', pins[index] + 'px');
    section.previousElementSibling.style.setProperty('--chapter-pin', pins[index] + 'px');
    top += heights[index] + rowGap;
  });
  schedule();
}

function setLayout() {
  study.toggleAttribute('data-study-stack', desktop.matches);
  headings.forEach((heading, i) => {
    if (desktop.matches) {
      links[i].append(runs[i]);
      heading.replaceChildren(links[i]);
    } else {
      heading.replaceChildren(runs[i]);
    }
  });
  if (!desktop.matches) {
    current?.removeAttribute('aria-current');
    current = null;
  }
  measure();
}

study.style.setProperty('--study-chapters', chapters.length);
chapters.forEach((copy, index) => {
  const row = 5 + index * 2;
  copy.parentElement.style.setProperty('--study-row', row);
  copy.parentElement.previousElementSibling.style.setProperty('--study-row', row);
});
setLayout();
// Resolve bookmarks without waiting for the map modules, images or page load.
study.reading = connectCaseReading(study, active => {
  backdrop.dataset.readingChapter = active;
  backdrop.contentWindow?.postMessage({type: 'case-map:context', active}, location.origin);
}, opening => backdrop.caseMapRuntime?.setOpening(opening));
// On a cold visit the web font can add a line to the title or to Info.
// Use the final metrics for both columns before exposing either one.
function present() {
  measure();
  document.documentElement.removeAttribute('data-fitting');
  study.reading.placeReader();
  updateStack();
}
Promise.allSettled([document.fonts.load('400 1em areal'), study.reading.positioned]).then(present);
desktop.addEventListener('change', setLayout);
const sizes = new ResizeObserver(measure);
for (const element of [avatar, title, info, ...headings]) sizes.observe(element);
window.addEventListener('resize', measure);
window.addEventListener('scroll', schedule, {passive: true});
window.addEventListener('pageshow', measure);
