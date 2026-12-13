const study = document.querySelector('[data-layout-study]');
const desktop = matchMedia('(width > 840px)');
const avatar = document.querySelector('.owner-account img');
const title = study.querySelector('h1');
const info = study.querySelector('.study-info');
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
  const clip = Math.max(0, titleBottom - info.getBoundingClientRect().top);
  const tops = chapters.map(copy => copy.getBoundingClientRect().top);
  // The map previews the next chapter. The reading index follows the actual text.
  const selected = links[tops.findLastIndex((top, i) => top <= pins[i] + 1)];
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
  const pin = avatar.getBoundingClientRect().bottom + 48;
  const titleHeight = title.getBoundingClientRect().height;
  study.style.setProperty('--study-pin', pin + 'px');
  study.style.setProperty('--study-title-height', titleHeight + 'px');
  const style = getComputedStyle(study);
  const titleGap = parseFloat(style.getPropertyValue('--study-title-gap'));
  const rowGap = parseFloat(style.getPropertyValue('--study-row-gap'));
  const {height: infoHeight, width: railWidth} = info.getBoundingClientRect();
  study.style.setProperty('--study-rail-width', railWidth + 'px');
  const steps = headings.map(heading => heading.getBoundingClientRect().height + rowGap);
  const height = document.documentElement.clientHeight;
  // If the complete intro cannot stay pinned, let it scroll under the title
  // as a single block and leave the incoming chapter a readable landing area.
  const room = height - pin - titleHeight - steps.reduce((a, b) => a + b, 0) - 96;
  const visibleInfo = infoHeight + titleGap + rowGap <= room ? infoHeight : 0;
  titleBottom = pin + titleHeight + Math.max(8, Math.min(titleGap, room - visibleInfo));
  let top = titleBottom + visibleInfo + rowGap;
  info.style.setProperty('--info-pin', titleBottom + visibleInfo - infoHeight + 'px');
  chapters.forEach((copy, index) => {
    const section = copy.parentElement;
    pins[index] = Math.min(top, Math.max(titleBottom, height - 96 - Math.max(...steps)));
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
for (const element of [avatar, title, info, ...headings]) sizes.observe(element);
window.addEventListener('resize', measure);
window.addEventListener('scroll', schedule, {passive: true});
window.addEventListener('pageshow', measure);
