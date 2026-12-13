const study = document.querySelector('[data-layout-study]');
const desktop = matchMedia('(width > 840px)');
const avatar = document.querySelector('.owner-account img');
const title = study.querySelector('h1');
const info = study.querySelector('[data-chapter-id="overview"] .c-cUoLFD');
const facts = info.querySelector('.project-facts');
const factRows = [...facts.children];
const chapters = [...study.querySelectorAll('.study-chapter-copy')];
const headings = chapters.map(copy => copy.querySelector('h2'));
const links = headings.map(heading => {
  const link = document.createElement('a');
  link.textContent = heading.textContent;
  link.href = '#' + heading.id;
  return link;
});
const bodies = chapters.map(copy => copy.querySelector('.case-body'));
const pins = [];
let current;
let titleBottom = 0;
let fadeDepth = 0;
let frame = 0;

function updateFades() {
  frame = 0;
  if (!desktop.matches) return;
  const clip = Math.max(0, titleBottom - info.getBoundingClientRect().top);
  const tops = chapters.map(copy => copy.getBoundingClientRect().top);
  // The map previews the next chapter while its artwork approaches. The
  // reading index follows the text that has actually reached its pin.
  const selected = links[tops.findLastIndex((top, i) => top <= pins[i] + 1)];
  const edges = tops.slice(1).map((nextTop, index) => {
    const body = bodies[index].getBoundingClientRect();
    const edge = nextTop - body.top;
    return edge >= body.height + fadeDepth ? null : Math.max(0, edge);
  });
  if (selected !== current) {
    current?.removeAttribute('aria-current');
    selected?.setAttribute('aria-current', 'location');
    current = selected;
  }
  info.style.setProperty('--info-clip', clip + 'px');
  edges.forEach((edge, index) => {
    if (edge === null) bodies[index].style.removeProperty('--copy-edge');
    else bodies[index].style.setProperty('--copy-edge', edge + 'px');
  });
}

function scheduleFades() {
  if (desktop.matches && !frame) frame = requestAnimationFrame(updateFades);
}

function measure() {
  if (!desktop.matches) return;
  const pin = avatar.getBoundingClientRect().bottom + 48;
  const titleHeight = title.getBoundingClientRect().height;
  study.style.setProperty('--study-pin', pin + 'px');
  study.style.setProperty('--study-title-height', titleHeight + 'px');

  const style = getComputedStyle(study);
  const titleGap = parseFloat(style.getPropertyValue('--study-title-gap'));
  fadeDepth = parseFloat(style.getPropertyValue('--study-fade-depth'));
  const {height: infoHeight, width: railWidth, bottom: infoEnd} = info.getBoundingClientRect();
  study.style.setProperty('--study-rail-width', railWidth + 'px');
  const rowGap = parseFloat(getComputedStyle(facts).rowGap);
  study.style.setProperty('--study-row-height', Math.min(...factRows.map(row => row.getBoundingClientRect().height)) + 'px');
  const labelSteps = headings.map(heading => heading.getBoundingClientRect().height + rowGap);
  // Reserve the tallest combination of stacked headings and their active
  // text, measured before any clipping. Earlier facts slide under the title.
  let labelStack = 0;
  const readingRoom = Math.max(...bodies.map((body, index) => {
    labelStack += labelSteps[index];
    return labelStack + body.firstElementChild.getBoundingClientRect().height;
  }));
  const bottomGap = parseFloat(style.getPropertyValue('--copy-bottom-gap'));
  const room = document.documentElement.clientHeight - bottomGap - readingRoom - rowGap - pin - titleHeight;
  // Stop on a clean boundary, never halfway through the intro or a fact row.
  const visibleInfo = [info, ...facts.children]
    .map(row => infoEnd - row.getBoundingClientRect().top)
    .find(height => height + 8 <= room) ?? 0;
  titleBottom = pin + titleHeight + Math.max(8, Math.min(titleGap, room - visibleInfo));
  const infoPin = titleBottom + visibleInfo - infoHeight;
  info.style.setProperty('--info-pin', infoPin + 'px');
  let top = infoPin + infoHeight + rowGap;
  chapters.forEach((copy, index) => {
    const section = copy.parentElement;
    pins[index] = top;
    section.style.setProperty('--chapter-pin', top + 'px');
    section.previousElementSibling.style.setProperty('--chapter-pin', top + 'px');
    top += labelSteps[index];
    copy.style.setProperty('--chapter-body-top', top + 'px');
  });
  scheduleFades();
}

function setLayout() {
  study.toggleAttribute('data-study-stack', desktop.matches);
  links.forEach((link, i) => {
    headings[i].replaceChildren(desktop.matches ? link : link.textContent);
  });
  if (!desktop.matches) {
    current?.removeAttribute('aria-current');
    current = null;
  }
  measure();
}

study.style.setProperty('--study-chapters', chapters.length);
chapters.forEach((copy, index) => {
  // The overview image shares the fourth row with the info column.
  const row = 5 + index * 2;
  copy.parentElement.style.setProperty('--study-row', row);
  copy.parentElement.previousElementSibling.style.setProperty('--study-row', row);
});
setLayout();
desktop.addEventListener('change', setLayout);
const sizes = new ResizeObserver(measure);
for (const element of [avatar, title, info, facts, ...headings, ...bodies.map(body => body.firstElementChild)])
  sizes.observe(element);
window.addEventListener('resize', measure);
window.addEventListener('scroll', scheduleFades, {passive: true});
window.addEventListener('pageshow', measure);
