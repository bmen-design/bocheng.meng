// A temporary sheet keeps filters off the fixed toolbar, sticky rail and canvas.
(() => {
  if (!Element.prototype.animate) return;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const glass = document.createElement('div');
  glass.className = 'page-glass';
  glass.setAttribute('aria-hidden', 'true');
  let effect, leaving = false, depart, recovery;

  function cancelEffect() {
    if (!effect) return;
    effect.onfinish = null;
    effect.cancel();
    effect = null;
  }

  function clear() {
    clearTimeout(depart);
    clearTimeout(recovery);
    leaving = false;
    cancelEffect();
    glass.remove();
  }

  function fade(opacity, duration, branch = false) {
    cancelEffect();
    glass.classList.toggle('branch-glass', branch);
    document.body.append(glass);
    effect = glass.animate({opacity}, {
      duration, easing: 'cubic-bezier(.32,0,.25,1)', fill: 'forwards'
    });
    return effect;
  }

  function enter() {
    clear();
    if (!reduced.matches) fade([1, 0], 170).onfinish = clear;
  }

  // Only a completed navigation goes through here. Dragging a node, scrolling
  // the trail, a chapter jump and opening the CV keep their normal behaviour.
  function openPage(url) {
    if (leaving) return;
    // Keep the offset on this entry only. WebKit sometimes restores a
    // chapter fragment instead of the position at which it was left.
    if (toolbar) {
      const returnPoint = {y: scrollY, width: innerWidth};
      history.replaceState({...history.state, returnPoint}, '');
    }
    if (reduced.matches) return location.assign(url);
    leaving = true;
    const opacity = glass.isConnected ? Number(getComputedStyle(glass).opacity) : 0;
    fade([opacity, 1], 90);
    // Don't depend on an animation event: browsers can pause the compositor.
    depart = setTimeout(() => {
      // Restore the current page if the browser cancels the navigation.
      recovery = setTimeout(enter, 1200);
      location.assign(url);
    }, 90);
  }

  // Start with the toolbar, even when the rest of the article is still in transit.
  const toolbar = document.querySelector('[data-case-topbar]');
  if (toolbar) {
    function follow(event) {
      const link = event.target.closest('a[href]');
      if (!link || event.defaultPrevented || event.button !== 0 || event.metaKey ||
          event.ctrlKey || event.shiftKey || event.altKey ||
          link.target === '_blank' || link.origin !== location.origin) return;
      event.preventDefault();
      openPage(link.href);
    }
    toolbar.addEventListener('click', follow);
    document.addEventListener('project-hero-ready', ({target: map}) => {
      map.openPage = openPage;
      map.contentDocument.addEventListener('click', follow);
    }, true);
    // A late photo has already reserved its place. Ease in just its pixels,
    // retaining each illustration's original opacity, masks and blend mode.
    document.addEventListener('load', ({target: img}) => {
      if (img.matches?.('.case-body img') && !reduced.matches && !document.hidden &&
          !document.documentElement.hasAttribute('data-fitting'))
        img.animate([{opacity: 0}, {}], {duration: 140, easing: 'ease-out'});
    }, true);
  } else {
    document.addEventListener('portfolio:map-ready', ({target: map}) => {
      map.openPage = openPage;
      map.changeBranch = () => {
        if (!reduced.matches && !leaving) fade([0, .42, 0], 160, true).onfinish = clear;
      };
    });
  }
  window.addEventListener('pagehide', clear);
  window.addEventListener('pageshow', event => {
    if (history.state?.returnPoint) {
      const {returnPoint, ...state} = history.state;
      history.replaceState(state, '');
    }
    if (event.persisted) enter();
  });
  window.addEventListener('popstate', () => { if (leaving) clear(); });
  enter();
})();
