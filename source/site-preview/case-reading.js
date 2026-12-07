// Keep the original map's current chapter aligned with the section below the toolbar.
export function connectCaseReading(study, sendActive) {
  const sections = [...study.querySelectorAll(':scope > [data-case-section]')];
  const headings = new Map(sections.map(section => {
    const id = section.dataset.chapterId;
    return [id, document.getElementById(id)];
  }));
  const bar = document.querySelector('[data-case-topbar]');
  const last = sections.at(-1).dataset.chapterId;
  let active = 'overview';
  let line, height, observer, raf = 0;

  function read() {
    raf = 0;
    let chapter = 'overview';
    for (const [id, heading] of headings) {
      if (heading.getBoundingClientRect().top > line + 1) break;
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
    const nextLine = Math.max(0, Math.min(nextHeight - 2, Math.ceil(margin)));
    if (nextLine !== line || nextHeight !== height) {
      height = nextHeight;
      line = nextLine;
      observer?.disconnect();
      observer = new IntersectionObserver(schedule, {
        rootMargin: '-' + line + 'px 0px -' + (height - line - 2) + 'px 0px'
      });
      for (const heading of headings.values()) observer.observe(heading);
      for (const section of sections) observer.observe(section);
    }
    schedule();
  }

  function jump(id) {
    const heading = headings.get(id);
    if (!heading) return;
    const hash = '#' + encodeURIComponent(id);
    if (location.hash !== hash) history.pushState(history.state, '', hash);
    const behavior = matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth';
    heading.focus({preventScroll:true});
    if (id === 'overview') window.scrollTo({top:0, behavior});
    else heading.scrollIntoView({block:'start', behavior});
    schedule();
  }

  // Also sample scrollbar jumps that land between two observer targets.
  window.addEventListener('scroll', schedule, {passive:true});
  window.addEventListener('pageshow', fit);
  window.addEventListener('resize', fit);
  const sizes = new ResizeObserver(fit);
  sizes.observe(bar);
  for (const section of sections) sizes.observe(section);
  fit();
  return {jump, publish: () => sendActive(active)};
}
