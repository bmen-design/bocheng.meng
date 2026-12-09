const frame = document.querySelector('iframe[data-project-hero]');
if (frame) {
  const stage = frame.closest('[data-hero-stage]') ?? frame.parentElement;
  let inView = false;
  function synchronize() {
    frame.projectHero?.setActive(inView && !document.hidden);
  }
  // A zero-area edge touch and the first painted pixel need distinct steps.
  const minimumExposure = 0.000001;
  const observer = new IntersectionObserver(([entry]) => {
    inView = entry.isIntersecting && entry.intersectionRatio >= minimumExposure;
    synchronize();
  }, {threshold:[0, minimumExposure]});
  observer.observe(stage);
  frame.addEventListener('project-hero-ready', synchronize);
  document.addEventListener('visibilitychange', synchronize);
  window.addEventListener('pagehide', () => frame.projectHero?.setActive(false));
  window.addEventListener('pageshow', synchronize);

  // Legacy preview frames accept passive hover. The homepage canvas handles its own input.
  if (!frame.hasAttribute('data-home-project')) {
    stage.addEventListener('pointermove', event => {
      if (!inView || event.pointerType === 'touch' || event.buttons) return;
      const bounds = frame.getBoundingClientRect();
      frame.projectHero?.pointer(event.clientX - bounds.left, event.clientY - bounds.top);
    }, {passive:true});
    stage.addEventListener('pointerleave', () => frame.projectHero?.pointer(null));
  }
  synchronize();
}
