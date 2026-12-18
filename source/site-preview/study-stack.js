const study = document.querySelector('[data-layout-study]');
const desktop = matchMedia('(width > 840px)');
const avatar = document.querySelector('.owner-account img');
const shell = avatar.closest('.site-shell');
const title = study.querySelector('h1');
const backdrop = study.querySelector('[data-case-backdrop]');
const info = study.querySelector('.study-info');
const facts = info.querySelector('.study-facts');
// Short forms are local to the rail. Keep the full credits, headings and
// chapter links in the document, and show the longest wording that fits.
const shortForms = new Map([
  ['UI lead, three-person team', ['UI lead, team of 3', 'UI lead']],
  ['Sole UI and data visualisation designer', ['Solo UI & data visualisation', 'Solo UI & data viz', 'UI & data viz']],
  ['Web UI and component designer', ['Web UI & components', 'UI & components', 'Web UI']],
  ['Scientific illustration lead, N/A Design', ['Sci. illustration lead, N/A Design', 'Illus. lead, N/A Design', 'Illustration lead']],
  ['Independent exhibition concept', ['Exhibition concept', 'Exhibit concept']],
  ['Sole product and interaction designer', ['Solo product & interaction', 'Solo product & IxD', 'Product & IxD']],
  ['Self-initiated museum concept', ['Museum concept', 'Self-initiated']],
  ['Academic project', ['Course project']],
  ['Independent study', ['Indep. study']],
  ['Sole book designer', ['Book design']],
  ['Sole identity, wayfinding and web designer', ['Solo identity, wayfinding & web', 'Identity, signage & web', 'Brand, signs & web', 'Brand & web']],
  ['Self-initiated publication', ['Self-initiated zine', 'Self-initiated']],
  ['Sole editorial designer', ['Solo editorial']],
  ['Sole identity and type designer', ['Solo identity & type', 'Identity & type']],
  ['Figma, Illustrator, InDesign', ['Figma, Ai, InDesign', 'Figma, Ai, Id']],
  ['Illustrator, Premiere Pro, Blender', ['Illustrator, Pr, Blender', 'Ai, Pr, Blender']],
  ['Illustrator, Figma, Photoshop', ['Illustrator, Figma, Ps', 'Ai, Figma, Ps']],
  ['InDesign, Illustrator, Photoshop', ['InDesign, Illustrator, Ps', 'InDesign, Ai, Ps']],
  ['Illustrator, Photoshop', ['Illustrator, Ps']],
  ['Study Stages', ['Stages']],
  ['Core Workflows', ['Workflows']],
  ['Visual System', ['Visuals']],
  ['Testing & Handoff', ['Test/Handoff', 'Testing']],
  ['Platform Structure', ['Structure']],
  ['Review Analysis', ['Analysis']],
  ['Chart System', ['Charts']],
  ['Figma Canvas', ['Figma']],
  ['Color & Type', ['Color/type']],
  ['Illustration', ['Illus.']],
  ['Sound Sketches & p5.js', ['Sound Sketches', 'Sound & p5']],
  ['Street Graphics', ['Street Gfx']],
  ['Urban Soundwalk', ['Soundwalk']],
  ['Closed Loop & Identity', ['Loop & Identity', 'Identity']],
  ['Modular Suitcase', ['Suitcase']],
  ['Transparent Smart Panel', ['Smart Panel']],
  ['Aperture & Pictograms', ['Aperture & Icons', 'Pictograms']],
  ['Optotypes & Cobalt', ['Type & Cobalt', 'Optotypes']],
  ['Print & Hardware', ['Print & HW']],
  ['Website & Wayfinding', ['Web & Wayfinding', 'Web & Signs']],
  ['Crew & Callsigns', ['Callsigns']],
  ['Liftoff & Ascent', ['Liftoff']],
  ['Receding Earth', ['Earth']],
  ['Landing & Solo Orbit', ['Landing & Orbit', 'Landing']],
  ['L → D → T → X', ['L→D→T→X']],
  ['Studio & Stage', ['Studio/Stage', 'Stage']],
  ['Posters & Tickets', ['Posters/Tickets', 'Posters']],
  ['Studio Variations', ['Variations']],
  ['Paper Grain & Room Tone', ['Grain & Room Tone', 'Room Tone']]
]);
function variants(elements) {
  return [...elements].filter(el => shortForms.has(el.textContent))
    .map(el => ({el, original: el.textContent, contents: [...el.childNodes]}));
}
const credits = variants(facts.querySelectorAll('dd'));
const ruler = document.createElement('canvas').getContext('2d');
function fitText(labels, width) {
  if (!labels.length || !ruler) return;
  const css = getComputedStyle(labels[0].el);
  ruler.font = css.fontWeight + ' ' + css.fontSize + ' ' + css.fontFamily;
  for (const {el, original, contents} of labels) {
    const options = [original, ...shortForms.get(original)];
    const value = options.find(text => ruler.measureText(text).width <= width - 1) ?? options.at(-1);
    if (el.textContent === value) continue;
    const control = el.closest('a, dd');
    if (value === original) {
      el.replaceChildren(...contents);
      el.removeAttribute('title');
      control?.removeAttribute('aria-label');
    } else {
      el.title = original;
      el.textContent = value;
      control?.setAttribute('aria-label', original);
    }
  }
}
const chapters = [...study.querySelectorAll('.study-chapter-copy')];
const headings = chapters.map(copy => copy.querySelector('h2'));
const runs = headings.map(heading => heading.firstElementChild);
const chapterLabels = variants(runs);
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
  const half = facts.getBoundingClientRect().width / 2;
  fitText(credits, half);
  const labelWidth = desktop.matches ? links[0]?.getBoundingClientRect().width : undefined;
  fitText(chapterLabels, labelWidth ?? Infinity);
  if (!desktop.matches) return;
  // WebKit may still be moving the fixed header while the viewport resizes.
  // Measure inside the header so a transient shift cannot move the chapter rail.
  const toolbar = avatar.getBoundingClientRect().bottom - shell.getBoundingClientRect().top;
  const titleHeight = title.getBoundingClientRect().height;
  study.style.setProperty('--study-title-height', titleHeight + 'px');
  const style = getComputedStyle(study);
  const titleGap = parseFloat(style.getPropertyValue('--study-title-gap'));
  const rowGap = parseFloat(style.getPropertyValue('--study-row-gap'));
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
  // On short screens only round the available gaps. The text and dividers
  // keep their measured heights so the two columns stay aligned.
  const step = parseFloat(style.getPropertyValue('--space-1'));
  const fitGap = (space, min, max) => Math.max(min, Math.min(max, Math.floor(space / step) * step));
  const pin = toolbar + fitGap(height - toolbar - titleHeight - readingHeight - 8, 12, 80);
  study.style.setProperty('--study-pin', pin + 'px');
  // On shorter screens let the Info summary scroll away before the facts.
  // Snap to complete rows so the title never clips a pinned value in half.
  const room = height - pin - titleHeight - readingHeight;
  const datesHeight = lastRow.bottom - facts.lastElementChild.previousElementSibling.getBoundingClientRect().top;
  const visibleInfo = [infoHeight, facts.getBoundingClientRect().height, datesHeight]
    .find(size => size + rowGap + 8 <= room) ?? 0;
  titleBottom = pin + titleHeight + fitGap(room - visibleInfo - rowGap, 8, titleGap);
  let top = titleBottom + visibleInfo + rowGap;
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

// Paint the existing text so kerning, ligatures and line breaks stay intact.
// Count spaces and keep one colour sequence through the optional name prefix.
function shadeTitle() {
  if (!CSS.highlights || !window.Highlight || !Intl.Segmenter ||
      !CSS.supports('color', 'color-mix(in srgb, black, white)')) {
    title.classList.add('title-gradient');
    return;
  }
  const letters = new Intl.Segmenter('en', {granularity: 'grapheme'});
  const count = [...letters.segment(title.textContent)].length;
  const nodes = document.createTreeWalker(title, NodeFilter.SHOW_TEXT);
  const rules = [];
  const shades = new Map();
  let step = 0;
  while (nodes.nextNode()) {
    const node = nodes.currentNode;
    for (const {segment, index} of letters.segment(node.data)) {
      step++;
      if (!segment.trim()) continue;
      const range = new Range();
      range.setStart(node, index);
      range.setEnd(node, index + segment.length);
      const key = 'case-title-' + step;
      shades.set(key, new Highlight(range));
      rules.push(`::highlight(${key}) { color: color-mix(in srgb, var(--title-ink) ${100 * step / count}%, black); }`);
    }
  }
  const style = document.createElement('style');
  style.textContent = rules.join('\n');
  document.head.append(style);
  // Even unstyled highlights can look like selected text in forced colours.
  const screen = matchMedia('screen and (forced-colors: none)');
  function syncInk() {
    for (const [key, shade] of shades) {
      if (screen.matches) CSS.highlights.set(key, shade);
      else CSS.highlights.delete(key);
    }
  }
  screen.addEventListener('change', syncInk);
  syncInk();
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

shadeTitle();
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
