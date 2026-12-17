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

function connectCaseReading(study, sendActive, sendOpening) {
  const sections = [...study.querySelectorAll(':scope > [data-chapter-id]')];
  const headings = new Map(sections.map(section => {
    const id = section.dataset.chapterId;
    return [id, document.getElementById(id)];
  }));
  const bar = document.querySelector('[data-case-topbar]');
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const navigation = performance.getEntriesByType('navigation')[0];
  const restoring = ['back_forward', 'reload'].includes(navigation?.type);
  const saved = navigation?.type === 'reload' ? history.state?.resume : history.state?.returnPoint;
  const returnY = saved?.width === innerWidth ? saved.y : null;
  // WebKit can paint the top of a streamed article for one frame before
  // applying the history offset. Let the browser place the viewport first.
  const positioned = new Promise(resolve => {
    if (!restoring || returnY !== null || scrollY || document.readyState === 'complete') return resolve();
    const ready = () => {
      window.removeEventListener('scroll', ready);
      window.removeEventListener('pageshow', ready);
      resolve();
    };
    window.addEventListener('scroll', ready, {passive:true});
    window.addEventListener('pageshow', ready);
  });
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

  function rememberChapter() {
    const hash = location.hash;
    if (!hash || !headings.has(hash.slice(1)) || document.documentElement.hasAttribute('data-fitting')) return;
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
  if (useOpenings) {
    // A reload can follow the hash even when the reader has scrolled on.
    // Capture at rest, with pagehide for browsers without scrollend.
    document.addEventListener('scrollend', rememberChapter);
    window.addEventListener('pagehide', rememberChapter);
    if (restoring && location.hash) {
      // WebKit can reset scrollY at DOMContentLoaded and follow the hash
      // again before load. Undo that jump in the same frame, but keep any
      // further scrolling by the reader while scripts and maps arrive.
      const hash = location.hash;
      let y = returnY ?? (scrollY || null);
      function keepOffset() {
        if (location.hash !== hash || scrollY === y) return;
        if (y !== null && atChapterLink()) window.scrollTo({top:y, behavior:'instant'});
        else if (!document.documentElement.hasAttribute('data-fitting')) y = scrollY;
      }
      window.addEventListener('scroll', keepOffset, {passive:true});
      window.addEventListener('load', () => {
        keepOffset();
        window.removeEventListener('scroll', keepOffset);
      }, {once:true});
    }
    study.addEventListener('click', event => {
      const link = event.target.closest('[data-chapter-heading] > a[href]');
      if (!link || event.defaultPrevented || event.button !== 0 || event.metaKey ||
          event.ctrlKey || event.altKey || event.shiftKey) return;
      event.preventDefault();
      jump(link.hash.slice(1));
    });
    window.addEventListener('hashchange', () => {
      if (history.state?.chapter !== location.hash) {
        requestAnimationFrame(restoreChapterLink);
        return;
      }
      // Chrome on mobile can focus the heading again during a traversal.
      const saved = history.state.resume;
      if (saved?.width === innerWidth && atChapterLink())
        window.scrollTo({top:saved.y, behavior:'instant'});
    });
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
  return {
    jump, positioned,
    placeReader() {
      // Restoring before the font fits lets scroll anchoring shift a
      // deep chapter by a line when a paragraph above it loses a row.
      if (returnY !== null) window.scrollTo({top: returnY, behavior:'instant'});
      else if (!restoring) restoreChapterLink();
    },
    publish: () => sendActive(active),
    get opening() { return revealedOpening; }
  };
}
