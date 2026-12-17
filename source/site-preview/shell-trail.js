(() => {
  const trail = document.querySelector('.shell-trail');
  // Fade only the sides that still have content beyond the visible buttons.
  function updateEdges() {
    const overflow = trail.scrollWidth - trail.clientWidth;
    const left = trail.scrollLeft;
    const fade = distance => (distance <= 1 ? 0 : Math.min(distance, 20)) + 'px';
    trail.toggleAttribute('data-overflow', overflow > 1);
    if (overflow <= 1) return;
    trail.style.setProperty('--trail-scroll', left + 'px');
    trail.style.setProperty('--fade-left', fade(left));
    trail.style.setProperty('--fade-right', fade(overflow - left));
  }

  function measure(showEnd) {
    if (showEnd) trail.scrollLeft = trail.scrollWidth;
    // Align each button's mask with the visible trail. Measure only on layout changes.
    if (trail.scrollWidth > trail.clientWidth + 1) {
      const {left, width} = trail.getBoundingClientRect();
      const origin = left - trail.scrollLeft;
      const offsets = Array.from(trail.children, button => button.getBoundingClientRect().left - origin);
      trail.style.setProperty('--trail-width', width + 'px');
      offsets.forEach((x, i) => trail.children[i].style.setProperty('--button-x', x + 'px'));
    }
    updateEdges();
  }

  let browsing = false;
  function showCurrent() {
    browsing = false;
    measure(true);
  }
  trail.addEventListener('scroll', () => {
    browsing = trail.scrollWidth - trail.clientWidth - trail.scrollLeft > 1;
    updateEdges();
  }, {passive:true});
  const resize = () => measure(!browsing);
  new ResizeObserver(resize).observe(trail);
  document.fonts.ready.then(resize);
  trail.showCurrent = showCurrent;
  showCurrent();
})();
