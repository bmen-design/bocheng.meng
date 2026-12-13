export function connectCaseReading(study, sendActive, sendOpening) {
  const sections = [...study.querySelectorAll(':scope > [data-case-section]')];
  const headings = new Map(sections.map(section => {
    const id = section.dataset.chapterId;
    return [id, document.getElementById(id)];
  }));
  const bar = document.querySelector('[data-case-topbar]');
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const last = sections.at(-1).dataset.chapterId;
  const textEnding = !sections.at(-1).querySelector(':scope > .case-body > .case-gallery');
  const useOpenings = study.hasAttribute('data-layout-study');
  const fadeBeforeOpening = useOpenings ? parseFloat(getComputedStyle(study).getPropertyValue('--case-section-end')) : 0;
  // Each opening introduces the section immediately after it.
  const starts = sections.slice(1).map(section => {
    const id = section.dataset.chapterId;
    const opening = section.previousElementSibling;
    const marker = useOpenings && opening?.matches('[data-reveal-window]') ? opening : headings.get(id);
    const gallery = useOpenings && section.querySelector(':scope > .case-body > .case-gallery');
    return {id, marker, landing: gallery || marker};
  });
  let active = 'overview', revealedOpening = null;
  let line, height, observer, raf = 0;

  function chapterTarget(id) {
    if (study.hasAttribute('data-study-stack')) return starts.find(start => start.id === id)?.landing;
    return headings.get(id);
  }

  function atChapterLink() {
    const target = location.hash && chapterTarget(location.hash.slice(1));
    if (!target) return false;
    const inset = parseFloat(getComputedStyle(target).scrollMarginBlockStart);
    return Math.abs(target.getBoundingClientRect().top - inset) <= 1;
  }

  function read() {
    raf = 0;
    let chapter = 'overview';
    let openingBounds;
    let nearest = Infinity;
    for (const {id, marker} of starts) {
      const bounds = marker.getBoundingClientRect();
      const {top, bottom} = bounds;
      if (top - fadeBeforeOpening > line + 1) break;
      if (useOpenings && bottom > 0) {
        // Two openings can share a tall viewport. Follow the one over the fixed map.
        const distance = Math.abs((top + bottom - height) / 2);
        if (distance > nearest) break;
        nearest = distance;
      }
      chapter = id;
      openingBounds = bounds;
    }
    // A short closing section can reach the end of the page before the toolbar.
    if (scrollY > 0 && Math.ceil(scrollY + height) >= document.scrollingElement.scrollHeight) {
      if (sendOpening && chapter !== last) openingBounds = starts.at(-1)?.marker.getBoundingClientRect();
      chapter = last;
    }
    if (chapter !== active) {
      active = chapter;
      sendActive(active);
    }
    if (sendOpening) {
      // Start as the opening uncovers the hub. Keep the same reveal alive
      // until even the last painted part of that opening has passed the map.
      const center = height / 2;
      // A link can land with part of the map exposed without crossing its hub.
      // Static maps also need the current chapter's pose at the edges.
      const reach = openingBounds && (revealedOpening === chapter || reducedMotion.matches || atChapterLink())
        ? openingBounds.height / 2 + fadeBeforeOpening : 16;
      const next = openingBounds && openingBounds.top < center + reach && openingBounds.bottom > center - reach
        ? chapter : null;
      if (next !== revealedOpening) {
        revealedOpening = next;
        sendOpening(next);
      }
    }
  }

  function schedule() {
    if (!raf) raf = requestAnimationFrame(read);
  }

  function fit() {
    const nextHeight = document.documentElement.clientHeight;
    const inset = Math.max(0, Math.ceil(bar.getBoundingClientRect().bottom));
    study.style.setProperty('--case-topbar-height', inset + 'px');
    const anchor = headings.get(last);
    const margin = parseFloat(getComputedStyle(anchor).scrollMarginBlockStart) || inset;
    const nextLine = useOpenings ? nextHeight - 2 : Math.max(0, Math.min(nextHeight - 2, Math.ceil(margin)));
    if (nextLine !== line || nextHeight !== height) {
      height = nextHeight;
      line = nextLine;
      observer?.disconnect();
      observer = new IntersectionObserver(schedule, {
        rootMargin: '-' + line + 'px 0px -' + (height - line - 2) + 'px 0px'
      });
      for (const {marker} of starts) observer.observe(marker);
      for (const section of sections) observer.observe(section);
    }
    schedule();
  }

  function scrollToChapter(id, behavior) {
    const heading = headings.get(id);
    if (!heading) return;
    (heading.querySelector(':scope > a[href]') ?? heading).focus({preventScroll:true});
    if (id === 'overview') window.scrollTo({top:0, behavior});
    else {
      if (study.hasAttribute('data-study-stack') && id === last && textEnding) window.scrollTo({top:document.scrollingElement.scrollHeight, behavior});
      else (chapterTarget(id) ?? heading).scrollIntoView({block:'start', behavior});
    }
    schedule();
  }

  function jump(id) {
    if (!headings.has(id)) return;
    const hash = '#' + encodeURIComponent(id);
    if (location.hash !== hash) history.pushState(history.state, '', hash);
    scrollToChapter(id, reducedMotion.matches ? 'instant' : 'smooth');
  }

  // A native fragment targets the sticky heading. After the browser restores
  // its scroll position, align desktop links with the chapter's artwork or map.
  function restoreChapterLink() {
    if (location.hash) requestAnimationFrame(() => {
      if (study.hasAttribute('data-study-stack')) scrollToChapter(location.hash.slice(1), 'instant');
    });
  }
  if (useOpenings) {
    study.addEventListener('click', event => {
      const link = event.target.closest('[data-chapter-heading] > a[href]');
      if (!link || event.defaultPrevented || event.button !== 0 || event.metaKey ||
          event.ctrlKey || event.altKey || event.shiftKey) return;
      event.preventDefault();
      jump(link.hash.slice(1));
    });
    window.addEventListener('pageshow', restoreChapterLink);
    window.addEventListener('hashchange', restoreChapterLink);
  }

  // Also sample scrollbar jumps that land between two observer targets.
  window.addEventListener('scroll', schedule, {passive:true});
  reducedMotion.addEventListener('change', schedule);
  window.addEventListener('pageshow', fit);
  window.addEventListener('resize', fit);
  const sizes = new ResizeObserver(fit);
  sizes.observe(bar);
  for (const section of sections) sizes.observe(section);
  fit();
  return {jump, publish: () => sendActive(active), get opening() { return revealedOpening; }};
}
