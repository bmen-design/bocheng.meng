const study = document.querySelector('[data-layout-study]');
const desktop = matchMedia('(width > 840px)');
const avatar = document.querySelector('.owner-account img');
const title = study.querySelector('h1');
const info = study.querySelector('[data-chapter-id="overview"] .c-cUoLFD');
const facts = info.querySelector('.project-facts');
const lengthRow = facts.lastElementChild;
const startedRow = lengthRow.previousElementSibling;
const chapters = [...study.querySelectorAll('.study-chapter-copy')];
const headings = chapters.map(copy => copy.querySelector('h2'));
const bodies = chapters.map(copy => copy.querySelector('.case-body'));
let titleBottom = 0;
let fadeDepth = 0;
let frame = 0;

function updateFades() {
  frame = 0;
  if (!desktop.matches) return;
  const clip = Math.max(0, titleBottom - info.getBoundingClientRect().top);
  const edges = chapters.slice(1).map((next, index) => {
    const body = bodies[index].getBoundingClientRect();
    const edge = next.getBoundingClientRect().top - body.top;
    return edge >= body.height + fadeDepth ? null : Math.max(0, edge);
  });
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
  titleBottom = pin + titleHeight + 4;
  const infoHeight = info.getBoundingClientRect().height;
  const rowGap = parseFloat(getComputedStyle(facts).rowGap);
  study.style.setProperty('--study-row-height', lengthRow.getBoundingClientRect().height + 'px');
  const labelSteps = headings.map(heading => heading.getBoundingClientRect().height + rowGap);
  const line = parseFloat(getComputedStyle(bodies[0].querySelector('p')).lineHeight);
  const labelStack = labelSteps.reduce((total, step) => total + step, 0);
  // Let earlier facts scroll under the title on shorter screens so that
  // the dates and the active chapter can both be read.
  const dateRowsHeight = lengthRow.getBoundingClientRect().bottom - startedRow.getBoundingClientRect().top;
  const readingRoom = Math.max(4 * line, bodies.at(-1).firstElementChild.getBoundingClientRect().height);
  const room = document.documentElement.clientHeight - 12 - labelStack - readingRoom;
  const infoPin = Math.min(pin + titleHeight + titleGap, Math.max(
    titleBottom + dateRowsHeight - infoHeight,
    room - rowGap - infoHeight
  ));
  info.style.setProperty('--info-pin', infoPin + 'px');
  let top = infoPin + infoHeight + rowGap;
  chapters.forEach((copy, index) => {
    const section = copy.parentElement;
    section.style.setProperty('--chapter-pin', top + 'px');
    section.previousElementSibling.style.setProperty('--chapter-pin', top + 'px');
    top += labelSteps[index];
    copy.style.setProperty('--chapter-body-top', top + 'px');
  });
  scheduleFades();
}

function setLayout() {
  study.toggleAttribute('data-study-stack', desktop.matches);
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
for (const element of [avatar, title, info, facts, ...headings]) sizes.observe(element);
window.addEventListener('resize', measure);
window.addEventListener('scroll', scheduleFades, {passive: true});
window.addEventListener('pageshow', measure);
