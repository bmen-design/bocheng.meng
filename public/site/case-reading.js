// Retain older bookmarks. A pair points to the chapter and then its
// subheading in reading order. The current map always uses the new headings.
const bookmarks = {
  'the-red-pack': {'modular-case': 2, 'plant-care': 3, 'mars-community': 1, 'context': 2, 'process': 2, 'design': 3, 'reflection': 1},
  'ldtx': {'wordmark': 1, 'tickets': 3},
  'john-cage': {'spreads': 2},
  'the-moon-zine': {'crew': 1, 'liftoff': 2, 'earth': 3, 'landing': 4},
  'optech-museum': {'mark': 1, 'scale': 3, 'exhibitions': 4, 'wayfinding': 4},
  'urban-interactions': {'drawing': 1, 'street': 2, 'passes': 2, 'sound-map': 3},
  'novoprotein-identity': {'wordmark': 2, 'lockups': [2, 1], 'colour': 3, 'illustration': 4, 'slides': 5},
  'uxtester': {'study': [3, 1], 'live': [3, 2], 'playback': [3, 5], 'reports': [3, 6], 'components': 4, 'handoff': 5},
  'bull-user-echo': {'counting': [3, 1], 'compare': [3, 2], 'charts': [3, 5], 'alerts': [3, 6], 'details': [4, 2]},
  'novoprotein-web': {'visitors': 3, 'browse': [4, 1], 'services': [4, 2], 'details': 5, 'enquiry': [4, 3]},
};

export function connectCaseReading(study, sendActive, signal) {
  const sections = [...study.querySelectorAll(':scope > [data-chapter-id]')];
  const headings = new Map(sections.map(section => {
    const id = section.dataset.chapterId;
    const label = section.hasAttribute('data-case-section') && section.getAttribute('aria-labelledby');
    return [id, document.getElementById(label || id)];
  }));
  const bar = document.querySelector('[data-case-topbar]');
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const last = sections.at(-1).dataset.chapterId;
  const useOpenings = study.hasAttribute('data-layout-study');
  const fadeBeforeOpening = useOpenings ? parseFloat(getComputedStyle(study).getPropertyValue('--case-section-end')) : 0;
  // Each opening introduces the section immediately after it.
  const starts = sections.slice(1).map(section => {
    const id = section.dataset.chapterId;
    const opening = section.previousElementSibling;
    const marker = useOpenings && opening?.matches('[data-reveal-window]') ? opening : headings.get(id);
    const firstBlock = section.querySelector(':scope > .case-body > :first-child');
    return {id, marker, landing: firstBlock || marker};
  });
  let active = 'overview';
  let line, height, observer, raf = 0;

  function chapterTarget(id) {
    if (study.hasAttribute('data-study-stack')) return starts.find(start => start.id === id)?.landing;
    return headings.get(id);
  }

  function read() {
    raf = 0;
    let chapter = 'overview';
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
    }
    // A short closing section can reach the end of the page before the toolbar.
    if (scrollY > 0 && Math.ceil(scrollY + height) >= document.scrollingElement.scrollHeight) {
      chapter = last;
    }
    if (chapter !== active) {
      active = chapter;
      sendActive(active);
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

  function scrollToChapter(id, behavior, focusLink = false) {
    const heading = headings.get(id);
    if (!heading) return;
    // Restore a URL at its heading. Reserve link focus for interactive jumps.
    const link = focusLink && heading.querySelector(':scope > a[href]');
    (link || heading).focus({preventScroll:true});
    if (id === 'overview') window.scrollTo({top:0, behavior});
    else (chapterTarget(id) ?? heading).scrollIntoView({block:'start', behavior});
    schedule();
  }

  let saveAfterScroll;
  function rememberChapter() {
    clearTimeout(saveAfterScroll);
    const hash = location.hash;
    if (!study.isConnected || signal.aborted || document.documentElement.hasAttribute('data-fitting')) return;
    const resume = {y: scrollY, width: innerWidth};
    const state = history.state;
    if (state?.chapter === hash && state.resume?.y === resume.y && state.resume.width === resume.width) return;
    history.replaceState({...state, chapter: hash, resume}, '');
  }

  function jump(id) {
    if (!headings.has(id)) return;
    const hash = '#' + encodeURIComponent(id);
    if (location.hash !== hash) {
      // A traversal between two chapters should restore the reading offset
      // saved by the browser. A newly pasted fragment still goes to its label.
      rememberChapter();
      history.pushState({...history.state, chapter: hash, resume: null}, '', hash);
    }
    scrollToChapter(id, reducedMotion.matches ? 'instant' : 'smooth', true);
  }

  // Align new links with the first block. Leave a restored reading position
  // alone on Back, Forward and reload even when the URL still has a hash.
  function restoreChapterLink() {
    if (!location.hash) return;
    const id = location.hash.slice(1);
    if (headings.has(id)) return scrollToChapter(id, 'instant');
    const old = bookmarks[study.dataset.project]?.[id];
    if (!old) return;
    const [chapter, sub] = Array.isArray(old) ? old : [old];
    const section = sections[chapter];
    if (!section) return;
    const target = sub && section.querySelectorAll('h3, h4')[sub - 1];
    if (target) {
      target.tabIndex = -1;
      target.focus({preventScroll:true});
      // In a single column the chapter label sits above its opening
      // subheading. Keep both clear of the toolbar on old deep links.
      const landing = target === starts[chapter - 1]?.landing
        ? chapterTarget(section.dataset.chapterId) : target;
      landing.scrollIntoView({block:'start', behavior:'instant'});
      schedule();
    } else {
      const anchor = section.dataset.chapterId;
      history.replaceState(history.state, '', '#' + anchor);
      scrollToChapter(anchor, 'instant');
    }
  }
  // A stream of tiny trackpad or programmatic scrolls can generate one
  // scrollend per frame in WebKit. Store only the settled position.
  window.addEventListener('scroll', () => {
    clearTimeout(saveAfterScroll);
    saveAfterScroll=setTimeout(rememberChapter,160);
  }, {passive:true,signal});
  window.addEventListener('pagehide', rememberChapter, {signal});
  study.addEventListener('click', event => {
    const link = event.target.closest('[data-chapter-heading] > a[href]');
    if (!link || event.defaultPrevented || event.button !== 0 || event.metaKey ||
        event.ctrlKey || event.altKey || event.shiftKey) return;
    event.preventDefault();
    jump(link.hash.slice(1));
  }, {signal});

  function placeReader() {
    if (signal.aborted) return;
    clearTimeout(saveAfterScroll);
    const resume = history.state?.resume;
    if (resume && resume.width === innerWidth && history.state.chapter === location.hash)
      window.scrollTo({top:resume.y, behavior:'instant'});
    else if (location.hash) restoreChapterLink();
    else window.scrollTo({top:0, behavior:'instant'});
    schedule();
  }
  window.addEventListener('scroll', schedule, {passive:true, signal});
  reducedMotion.addEventListener('change', schedule, {signal});
  window.addEventListener('pageshow', fit, {signal});
  window.addEventListener('resize', fit, {signal});
  const sizes = new ResizeObserver(fit);
  sizes.observe(bar);
  for (const section of sections) sizes.observe(section);
  signal.addEventListener('abort', () => {
    clearTimeout(saveAfterScroll);
    sizes.disconnect();
    observer?.disconnect();
    cancelAnimationFrame(raf);
  }, {once:true});
  fit();
  return {jump, rememberChapter, placeReader, publish: () => sendActive(active)};
}
