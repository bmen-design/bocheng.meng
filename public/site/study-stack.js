import {connectCaseReading} from './case-reading.js?v=37ced10836';

export function mountStack(study, signal) {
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
  const intros = chapters.map(copy => copy.querySelector('.c-gBwTof'));
  const runs = headings.map(heading => heading.firstElementChild);
  const chapterLabels = variants(runs);
  const links = headings.map(heading => {
    const link = document.createElement('a');
    link.href = '#' + heading.id;
    return link;
  });
  const introduction = info.parentElement;
  const sections = chapters.map(copy => copy.parentElement);
  const bodies = sections.map(section => section.querySelector(':scope > .case-body'));
  const openings = sections.map(section => section.previousElementSibling);
  const details = document.createElement('div');
  details.className = 'study-details';
  const index = document.createElement('nav');
  index.className = 'study-index';
  index.setAttribute('aria-label', 'Case study chapters');
  const centers = [];
  let current;
  const heading = info.querySelector('[data-info-label]');
  const description = info.querySelector('.c-gBwTof');
  const rows = [...facts.children];
  let titleBottom = 0, naturalGap = 0, rowEdge = 0;
  let hideInfo = false, leavingRows = 0, rowOffsets = [];

  // A whole paragraph yields before the next heading can touch it. Drive
  // both directions from the same gap. No late exit or invisible hit area.
  function fade(el, distance, span) {
    const t = Math.min(1, Math.max(0, distance / span));
    const value = t === 1 ? '' : (t*t*(3-2*t)).toFixed(4);
    if (el.style.getPropertyValue('--rail-opacity') !== value)
      el.style.setProperty('--rail-opacity', value);
    el.toggleAttribute('data-rail-fading', t > 0 && t < 1);
    el.toggleAttribute('data-rail-hidden', t === 0);
  }

  function updateStack() {
    if (!desktop.matches) return;
    const infoBox = details.getBoundingClientRect();
    const view = document.documentElement.clientHeight;
    const gaps = openings.map(el => {
      const r = el.getBoundingClientRect();
      // Meet the new node as it comes into focus. Keep the selection while
      // reading, until the next opening arrives at the very same line.
      return (view * .5 - (r.top + r.height * .5)) / r.height + .21;
    });
    const edge = titleBottom + 8;
    // On short displays let the info label and paragraph leave together.
    // Keep each remaining credit intact at the point where it pins.
    const room = hideInfo ? infoBox.top - edge : Infinity;
    const span = Math.min(36, naturalGap - 8);
    fade(heading, room, span);
    fade(description, room, span);
    rows.forEach((row, i) => {
      fade(row, i < leavingRows ? infoBox.top + rowOffsets[i] - rowEdge : Infinity, 20);
    });
    // All links stay in one grid. The old note disappears before the new
    // one can enter its cell, regardless of wheel speed or scroll direction.
    const active = gaps.findLastIndex(gap => gap >= 0);
    const selected = links[active];
    for (let i = 0; i < intros.length; i++) {
      const arrive = gaps[i];
      const leave = i+1 < gaps.length ? -gaps[i+1] : Infinity;
      fade(intros[i], Math.min(arrive, leave), .16);
    }
    if (selected !== current) {
      current?.removeAttribute('aria-current');
      selected?.setAttribute('aria-current', 'location');
      current = selected;
    }
    if (active >= 0) index.style.setProperty('--mark-y', centers[active] + 'px');
    index.toggleAttribute('data-selected', active >= 0);
    backdrop.style.setProperty('--rail-bottom', infoBox.bottom + 'px');
    info.style.setProperty('--info-clip', Math.max(0, edge - infoBox.top) + 'px');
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
    naturalGap = titleGap;
    const infoGap = parseFloat(style.getPropertyValue('--study-info-gap'));
    const rowGap = parseFloat(style.getPropertyValue('--study-row-gap'));
    const {height: infoHeight, width: railWidth} = info.getBoundingClientRect();
    study.style.setProperty('--study-rail-width', railWidth + 'px');
    // Measure layout, never the temporary displacement applied to the ink.
    const infoOffset = description.offsetTop;
    introduction.style.setProperty('--copy-offset', infoOffset + 'px');
    const lastRow = facts.lastElementChild.getBoundingClientRect();
    study.style.setProperty('--study-row-height', lastRow.height + 'px');
    // Reserve the tallest note once. A change in the number of lines must
    // never move the links, the article, or a fragment landing point.
    const indexBox = index.getBoundingClientRect();
    const readingHeight = indexBox.height + 20;
    const inset = parseFloat(style.getPropertyValue('--space-2'));
    const labelSizes = headings.map(heading => heading.getBoundingClientRect());
    labelSizes.forEach((label, i) => {
      centers[i] = label.top - indexBox.top + label.height/2;
      sections[i].style.setProperty('--copy-offset', label.height + inset + 'px');
    });
    const height = document.documentElement.clientHeight;
    // On short screens only round the available gaps. The text and dividers
    // keep their measured heights so the two columns stay aligned.
    const step = parseFloat(style.getPropertyValue('--space-1'));
    const fitGap = (space, min, max) => Math.max(min, Math.min(max, Math.floor(space / step) * step));
    const pin = toolbar + fitGap(height - toolbar - titleHeight - readingHeight - 8, 12, 80);
    study.style.setProperty('--study-pin', pin + 'px');
    // On shorter screens let the introduction scroll away before the facts.
    // Snap to complete rows so the title never clips a pinned value in half.
    const room = height - pin - titleHeight - readingHeight;
    const datesHeight = lastRow.bottom - facts.lastElementChild.previousElementSibling.getBoundingClientRect().top;
    const visibleInfo = [infoHeight, facts.getBoundingClientRect().height, datesHeight]
      .find(size => size + infoGap + 8 <= room) ?? 0;
    const gap = visibleInfo ? infoGap : rowGap;
    titleBottom = pin + titleHeight;
    const infoStart = titleBottom + fitGap(room - visibleInfo - gap, 8, titleGap);
    rowEdge = Math.max(titleBottom + 8, infoStart - 16);
    hideInfo = visibleInfo < infoHeight;
    leavingRows = visibleInfo === 0 ? rows.length : visibleInfo === datesHeight ? rows.length - 2 : 0;
    rowOffsets = rows.map(row => infoHeight - (lastRow.bottom - row.getBoundingClientRect().top));
    details.style.setProperty('--index-gap', gap + 'px');
    details.style.setProperty('--info-pin', infoStart + visibleInfo - infoHeight + 'px');
    const noteTop = infoStart + visibleInfo + gap + labelSizes.at(-1).bottom - indexBox.top + inset;
    study.style.setProperty('--summary-pin', noteTop + 'px');
    updateStack();
  }

  function setLayout() {
    study.toggleAttribute('data-study-stack', desktop.matches);
    // Reuse the original nodes and links. Restore their exact reading order
    // in the narrow layout instead of maintaining a second copy of the text.
    if (desktop.matches && !details.parentElement) {
      info.before(details);
      details.append(info, index);
      index.append(...chapters);
    } else if (!desktop.matches && details.parentElement) {
      details.replaceWith(info);
      chapters.forEach((copy, i) => sections[i].prepend(copy));
    }
    headings.forEach((heading, i) => {
      // A fragment must land on a scrolling element. Browsers can retry
      // navigation to a pinned heading all the way to the end of the page.
      const id = sections[i].dataset.chapterId;
      if (desktop.matches) {
        heading.id = 'title-' + id;
        bodies[i].id = id;
        links[i].append(runs[i]);
        heading.replaceChildren(links[i]);
      } else {
        bodies[i].removeAttribute('id');
        heading.id = id;
        heading.replaceChildren(runs[i]);
      }
      sections[i].setAttribute('aria-labelledby', heading.id);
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
    sections[index].style.setProperty('--study-row', row);
    openings[index].style.setProperty('--study-row', row);
  });
  setLayout();
  // Resolve bookmarks without waiting for the map modules, images or page load.
  study.reading = connectCaseReading(study, active => {
    backdrop.dataset.readingChapter = active;
    backdrop.contentWindow?.postMessage({type: 'case-map:context', active}, location.origin);
  }, signal);
  // On a cold visit the web font can add a line to the title or to Info.
  // Use the final metrics for both columns before exposing either one.
  function present() {
    if (signal.aborted) return;
    measure();
    document.documentElement.removeAttribute('data-fitting');
    study.reading.placeReader();
    updateStack();
  }
  const ready = Promise.allSettled([
    document.fonts.load('300 1em sohne-mono'),
    document.fonts.load('400 1em areal')
  ]).then(present);
  desktop.addEventListener('change', setLayout, {signal});
  const sizes = new ResizeObserver(measure);
  for (const element of [avatar, title, info, index, ...headings, ...intros]) sizes.observe(element);
  window.addEventListener('resize', measure, {signal});
  window.addEventListener('scroll', updateStack, {passive: true, signal});
  window.addEventListener('pageshow', measure, {signal});

  signal.addEventListener('abort', () => {
    sizes.disconnect();
  }, {once:true});
  return ready;
}
