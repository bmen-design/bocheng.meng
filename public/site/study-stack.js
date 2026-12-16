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
const intros = chapters.map(copy => copy.querySelector('.c-gBwTof'));
const runs = headings.map(heading => heading.firstElementChild);
const links = headings.map(heading => {
  const link = document.createElement('a');
  link.href = '#' + heading.id;
  return link;
});
const pins = [];
const offsets = [];
let current;
let titleBottom = 0;
let fadeHeight = 0;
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
  for (let i = 0; i < boxes.length - 1; i++) {
    const next = boxes[i + 1].top;
    const style = intros[i].style;
    if (next >= boxes[i].bottom + fadeHeight) style.removeProperty('--intro-edge');
    else style.setProperty('--intro-edge', Math.max(0, next - boxes[i].top - offsets[i]) + 'px');
  }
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
  fadeHeight = parseFloat(style.getPropertyValue('--space-4'));
  const titleGap = parseFloat(style.getPropertyValue('--study-title-gap'));
  const rowGap = parseFloat(style.getPropertyValue('--study-row-gap'));
  const infoGap = parseFloat(style.getPropertyValue('--study-info-gap'));
  const {height: infoHeight, width: railWidth, top: infoTop} = info.getBoundingClientRect();
  study.style.setProperty('--study-rail-width', railWidth + 'px');
  const infoOffset = info.querySelector('.c-gBwTof').getBoundingClientRect().top - infoTop;
  info.parentElement.style.setProperty('--copy-offset', infoOffset + 'px');
  const lastRow = facts.lastElementChild.getBoundingClientRect();
  study.style.setProperty('--study-row-height', lastRow.height + 'px');
  const steps = headings.map(heading => heading.getBoundingClientRect().height + rowGap);
  // Align the right column with the first line under the rule, even when
  // the heading wraps. Pinned rows only reserve space for the current intro.
  let stack = 0;
  const readingHeight = Math.max(...chapters.map((copy, i) => {
    const box = copy.getBoundingClientRect();
    offsets[i] = intros[i].getBoundingClientRect().top - box.top;
    const bottom = stack + box.height;
    stack += steps[i];
    return Math.max(stack + 96, bottom + 16);
  }));
  const height = document.documentElement.clientHeight;
  const pin = Math.max(toolbar + 12, Math.min(toolbar + 80, height - titleHeight - readingHeight - 8));
  study.style.setProperty('--study-pin', pin + 'px');
  // On shorter screens let the introduction scroll away before the facts.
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
    section.style.setProperty('--copy-offset', offsets[index] + 'px');
    section.style.setProperty('--chapter-pin', pins[index] + 'px');
    section.previousElementSibling.style.setProperty('--chapter-pin', pins[index] + 'px');
    top += steps[index];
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
desktop.addEventListener('change', setLayout);
const sizes = new ResizeObserver(measure);
for (const element of [avatar, title, info, ...headings, ...intros]) sizes.observe(element);
window.addEventListener('resize', measure);
window.addEventListener('scroll', schedule, {passive: true});
window.addEventListener('pageshow', measure);
