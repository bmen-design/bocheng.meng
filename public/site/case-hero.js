const frame = document.querySelector('iframe[data-project-hero]');
if (frame) {
  const stage = frame.closest('[data-hero-stage]') ?? frame.parentElement;
  let inView = false;
  function synchronize() {
    frame.projectHero?.setActive(inView && !document.hidden, !inView);
  }
  // A zero-area edge touch and the first painted pixel need distinct steps.
  const minimumExposure = 0.000001;
  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      inView = entry.isIntersecting && entry.intersectionRatio >= minimumExposure;
      synchronize();
    }
  }, {threshold:[0, minimumExposure]});
  observer.observe(stage);
  frame.addEventListener('project-hero-ready', synchronize);
  if (frame.hasAttribute('data-home-project')) {
    // WebKit reports the exit on the iframe even when its document misses it.
    frame.addEventListener('pointerleave', () => frame.projectHero?.clearPointer?.());
  }
  document.addEventListener('visibilitychange', synchronize);
  window.addEventListener('pagehide', () => frame.projectHero?.setActive(false));
  window.addEventListener('pageshow', synchronize);

  synchronize();
}
