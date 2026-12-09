const frame = document.querySelector('iframe.home-network, iframe[data-home-project]');
const onHome = frame?.classList.contains('home-network');
const rootCrumb = document.querySelector('[data-home-root]');
const directionCrumb = document.querySelector('[data-home-direction]');
const skillCrumb = document.querySelector('[data-home-skill]');
let connection;

function routeKey(node) {
  return node.title.toLowerCase().replaceAll(' ', '-');
}

function hierarchyURL(direction, skill) {
  const url = new URL(location.href);
  for (const [key, node] of Object.entries({direction, skill})) {
    if (node) url.searchParams.set(key, routeKey(node));
    else url.searchParams.delete(key);
  }
  return url;
}

function revealCrumb(crumb) {
  const path = crumb?.closest('.shell-path');
  if (!path || path.scrollWidth <= path.clientWidth || matchMedia("(max-width: 840px)").matches) return;
  const bounds = path.getBoundingClientRect();
  const {left, right} = crumb.getBoundingClientRect();
  if (right > bounds.right) path.scrollLeft += right - bounds.right;
  else if (left < bounds.left) path.scrollLeft -= bounds.left - left;
}

function connect() {
  const map = frame?.portfolioMapNavigation;
  if (!map || connection?.map === map) return;
  connection?.listeners.abort();
  const listeners = new AbortController();
  const {signal} = listeners;
  const byId = new Map(map.nodes.map(node => [node.id, node]));
  const projects = new Set(map.nodes.filter(node => node.kind === 'project').map(node => node.slug));
  let chosenDirection = null, chosenSkill = null, queued = false, commit = false;
  let displayedId;

  function updateCrumb(link, node, url, current) {
    if (!link) return;
    link.hidden = !node;
    if (node && link !== rootCrumb) {
      link.textContent = node.title;
      link.title = node.title;
    }
    link.setAttribute('href', url);
    if (current && node) link.setAttribute('aria-current', 'location');
    else link.removeAttribute('aria-current');
  }

  function display(direction, skill) {
    const root = byId.get('@root');
    updateCrumb(rootCrumb, root, hierarchyURL(null, null), !direction);
    updateCrumb(directionCrumb, direction, hierarchyURL(direction, null), !skill);
    updateCrumb(skillCrumb, skill, hierarchyURL(direction, skill), !!skill);
    const active = skill ?? direction ?? root;
    if (displayedId === active.id) return;
    displayedId = active.id;
    revealCrumb(skill ? skillCrumb : direction ? directionCrumb : rootCrumb);
  }

  function restore() {
    if (!onHome) {
      chosenDirection = byId.get(map.direction);
      chosenSkill = byId.get(map.skill);
      return;
    }
    const params = new URLSearchParams(location.search);
    const matches = (node, key) => routeKey(node) === params.get(key);
    const direction = map.nodes.find(node => node.kind === 'direction' && matches(node, 'direction'));
    const skill = direction && map.nodes.find(node => node.kind === 'tag' && node.parentId === direction.id && matches(node, 'skill'));
    chosenDirection = direction;
    chosenSkill = skill;
    commit = false;
    map.restore(direction?.id ?? null, skill?.id ?? null);
    display(direction, skill);
    const url = hierarchyURL(direction, skill);
    if (url.href !== location.href) history.replaceState(history.state, '', url);
  }

  function sync() {
    queued = false;
    if (connection?.map !== map) return;
    // A pointer can leave the fan while travelling to the toolbar. Restore
    // the explicitly selected skill when the canvas ends its hover preview.
    if (!commit && !map.skill && chosenSkill && map.direction === chosenDirection?.id) {
      map.restore(map.direction, chosenSkill.id);
    }
    // Hover changes the flower's preview, while navigation records selections.
    if (!commit) return;
    commit = false;
    const direction = byId.get(map.direction);
    const skill = byId.get(map.skill);
    if (direction === chosenDirection && skill === chosenSkill) return;
    chosenDirection = direction;
    chosenSkill = skill;
    if (onHome) {
      history.pushState(history.state, '', hierarchyURL(direction, skill));
      display(direction, skill);
    }
  }

  function changed(selected) {
    commit ||= selected;
    if (queued) return;
    queued = true;
    queueMicrotask(sync);
  }

  function select(direction, skill) {
    map.restore(direction, skill);
    changed(true);
  }

  for (const crumb of [rootCrumb, directionCrumb, skillCrumb]) {
    crumb?.addEventListener('focus', () => revealCrumb(crumb), {signal});
    crumb?.addEventListener('click', event => {
      if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      select(crumb === rootCrumb ? null : chosenDirection?.id, crumb === skillCrumb ? chosenSkill?.id : null);
    }, {signal});
  }

  // The canvas already handles a blank tap inside a skill. At the direction
  // level, wait for native picking before handling an unclaimed background tap.
  const surface = frame.contentDocument.querySelector('canvas');
  const content = frame.contentWindow;
  let tap = null;
  content.addEventListener('pointerdown', event => {
    tap = onHome && event.target === surface && event.button === 0 && event.isPrimary && chosenDirection && !chosenSkill
      ? {id:event.pointerId, x:event.clientX, y:event.clientY, direction:map.direction} : null;
  }, {capture:true, signal});
  content.addEventListener('pointermove', event => {
    if (tap?.id === event.pointerId && Math.hypot(event.clientX - tap.x, event.clientY - tap.y) > 4) tap = null;
  }, {capture:true, signal});
  content.addEventListener('pointercancel', () => { tap = null; }, {capture:true, signal});
  content.addEventListener('pointerup', event => {
    if (tap?.id !== event.pointerId || event.target !== surface) return;
    // Blank selection sets the canvas cursor to default. A tap on the
    // already-focused mark does nothing, so ignore its stale cursor value.
    tap.cursor = surface.style.cursor;
    surface.style.cursor = '';
  }, {capture:true, signal});
  content.addEventListener('pointerup', event => {
    const previous = tap;
    tap = null;
    if (previous?.id !== event.pointerId || event.target !== surface) return;
    const blank = surface.style.cursor === 'default';
    if (!surface.style.cursor) surface.style.cursor = previous.cursor;
    if (blank && previous.direction === map.direction && !map.skill) select(null, null);
  }, {signal});

  window.addEventListener('message', event => {
    if (event.origin !== location.origin || event.source !== content) return;
    const {type, slug} = event.data ?? {};
    if (type !== 'portfolio:open-project' || !projects.has(slug)) return;
    // A project can also be selected directly from a hover-opened skill.
    // Keep that entrance in history so Back restores the same flower.
    commit = true;
    sync();
    const variant = slug === 'the-red-pack' ? '/layout/' : '';
    location.assign(new URL('../work/' + slug + variant, import.meta.url));
  }, {signal});

  connection = {map, listeners, restore};
  map.onChange = changed;
  restore();
}

frame?.addEventListener('portfolio:map-ready', connect);
if (onHome) window.addEventListener('popstate', () => connection?.restore());
window.addEventListener('pageshow', event => {
  if (event.persisted) connection?.restore();
});
connect();
