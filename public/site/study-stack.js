const study = document.querySelector('[data-layout-study]');
const desktop = matchMedia('(width > 840px)');
const avatar = document.querySelector('.owner-account img');
const title = study.querySelector('h1');
const info = study.querySelector('[data-chapter-id="overview"] .c-cUoLFD');
const chapters = [...study.querySelectorAll('.study-chapter-copy')];

function measure() {
  if (!desktop.matches) return;
  const pin = avatar.getBoundingClientRect().bottom + 48;
  const titleHeight = title.getBoundingClientRect().height;
  study.style.setProperty('--study-pin', pin + 'px');
  study.style.setProperty('--study-title-height', titleHeight + 'px');

  const titleGap = parseFloat(getComputedStyle(study).getPropertyValue('--study-title-gap'));
  let top = pin + titleHeight + titleGap + info.firstElementChild.getBoundingClientRect().height + 4;
  info.style.setProperty('--chapter-body-top', top + 'px');
  for (const copy of chapters) {
    const section = copy.parentElement;
    section.style.setProperty('--chapter-pin', top + 'px');
    section.previousElementSibling.style.setProperty('--chapter-pin', top + 'px');
    top += copy.querySelector('h2').getBoundingClientRect().height + 4;
    copy.style.setProperty('--chapter-body-top', top + 'px');
  }
}

function setLayout() {
  study.toggleAttribute('data-study-stack', desktop.matches);
  measure();
}

study.style.setProperty('--study-chapters', chapters.length);
chapters.forEach((copy, index) => {
  // The hero, title, facts and cover occupy the first five grid rows.
  const row = 6 + index * 2;
  copy.parentElement.style.setProperty('--study-row', row);
  copy.parentElement.previousElementSibling.style.setProperty('--study-row', row);
});
setLayout();
desktop.addEventListener('change', setLayout);
const sizes = new ResizeObserver(measure);
for (const element of [avatar, title, info.firstElementChild, ...study.querySelectorAll('h2')]) sizes.observe(element);
window.addEventListener('resize', measure);
