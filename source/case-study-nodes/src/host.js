(() => {
  function connectCase(study) {
    const frame = study.querySelector(':scope > iframe[data-case-map]');
    const sections = [...study.querySelectorAll(':scope > [data-case-section][id]')];
    if (!frame || !sections.length) return;

    const byId = new Map(sections.map(section => [section.id, section]));
    const bar = document.querySelector('[data-case-topbar]');
    let barBottom = 0;
    let lastActive;
    let scheduled = false;

    function fitMap() {
      const bottom = Math.max(0, Math.ceil(bar?.getBoundingClientRect().bottom || 0));
      const height = document.documentElement.clientHeight;
      const flow = frame.offsetHeight + bottom > height;
      if (bottom === barBottom && study.hasAttribute('data-case-flow') === flow) return;

      // Keep a visible chapter steady as the gaps appear or disappear on resize.
      const reading = window.scrollY > 0 && sections[0].getBoundingClientRect().top <= bottom;
      const anchor = reading && sections.find(section => {
        const rect = section.getBoundingClientRect();
        return rect.bottom > bottom && rect.top < height;
      });
      const top = anchor && anchor.getBoundingClientRect().top;
      barBottom = bottom;
      study.style.setProperty('--case-topbar-height', bottom + 'px');
      study.toggleAttribute('data-case-flow', flow);
      if (anchor) window.scrollBy({ top: anchor.getBoundingClientRect().top - top, behavior: 'instant' });
    }

    function sendContext(force = false) {
      const first = sections[0];
      const margin = parseFloat(getComputedStyle(first).scrollMarginBlockStart) || barBottom;
      let active = first.id;
      for (const section of sections) {
        if (section.getBoundingClientRect().top > margin + 2) break;
        active = section.id;
      }
      const scroller = document.scrollingElement;
      if (scroller && scroller.scrollTop > 0 && Math.ceil(scroller.scrollTop + scroller.clientHeight) >= scroller.scrollHeight) {
        active = sections[sections.length - 1].id;
      }
      if (!force && active === lastActive) return;
      lastActive = active;
      frame.contentWindow?.postMessage({ type: 'case-map:context', active }, location.origin);
    }

    function schedule() {
      if (scheduled) return;
      scheduled = true;
      requestAnimationFrame(() => {
        scheduled = false;
        sendContext();
      });
    }

    function showSection(section) {
      const smooth = !matchMedia('(prefers-reduced-motion: reduce)').matches
        && getComputedStyle(document.documentElement).scrollBehavior === 'smooth';
      section.scrollIntoView({ behavior: smooth ? 'smooth' : 'instant', block: 'start' });
      if (!section.hasAttribute('tabindex')) section.tabIndex = -1;
      section.focus({ preventScroll: true });
    }

    window.addEventListener('message', event => {
      if (event.source !== frame.contentWindow || event.origin !== location.origin) return;
      if (event.data?.type === 'case-map:ready') {
        sendContext(true);
      } else if (event.data?.type === 'case-map:jump') {
        const section = byId.get(event.data.id);
        if (!section) return;
        const hash = '#' + encodeURIComponent(section.id);
        if (location.hash !== hash) history.pushState(history.state, '', hash);
        showSection(section);
        schedule();
      }
    });

    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('hashchange', schedule);
    window.addEventListener('pageshow', schedule);
    frame.addEventListener('load', () => sendContext(true));

    // A sticky iframe can have keyboard focus while a chapter is painted over it.
    document.addEventListener('keydown', event => {
      if (event.key !== 'Tab') return;
      requestAnimationFrame(() => {
        if (document.activeElement !== frame || getComputedStyle(frame).position !== 'sticky') return;
        const rect = frame.getBoundingClientRect();
        const x = rect.left + rect.width / 2;
        const visible = [rect.top + 3, rect.bottom - 3].every(y => document.elementFromPoint(x, y) === frame);
        if (!visible) window.scrollBy({ top: study.getBoundingClientRect().top, behavior: 'instant' });
      });
    });

    const sizes = new ResizeObserver(() => {
      fitMap();
      schedule();
    });
    sizes.observe(frame);
    if (bar) sizes.observe(bar);
    for (const section of sections) sizes.observe(section);
    window.addEventListener('resize', () => { fitMap(); schedule(); });

    fitMap();
    sendContext(true);
  }

  function init() {
    document.querySelectorAll('[data-case-study]').forEach(connectCase);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init, { once: true });
  else init();
})();
