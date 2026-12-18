// The static path and the interactive map share one rendering pass. Install
// the route before the iframe can paint an overview on a deep link.
const rootCrumb = document.querySelector('.shell-trail .owner-name');
const directionCrumb = document.querySelector('[data-home-direction]');
const skillCrumb = document.querySelector('[data-home-skill]');
const avatar = document.querySelector('.owner-account');
const trail = document.querySelector('.shell-trail');
let connection;

const paths = new Map(Object.entries(JSON.parse(trail.dataset.paths)));
let displayedPath;

function pathFromUrl() {
  const params = new URLSearchParams(location.search);
  const direction = paths.get(params.get('direction'));
  const oldKey = params.get('skill');
  const key = ['ux-design','interface-design'].includes(oldKey) ? 'product-interfaces' : oldKey;
  const skill = direction && Object.hasOwn(direction.skills, key) ? direction.skills[key] : null;
  return {direction, skill};
}

function hierarchyURL(direction, skill) {
  const url = new URL(location.href);
  for (const [key, node] of Object.entries({direction, skill})) {
    if (node) url.searchParams.set(key, node.key);
    else url.searchParams.delete(key);
  }
  return url;
}

function updateCrumb(link, node, url, current) {
  link.hidden = !node;
  if (node && link !== rootCrumb && link.title !== node.title) {
    const count = document.createElement('sup');
    count.setAttribute('aria-hidden', 'true');
    count.textContent = node.count;
    link.title = node.title;
    link.replaceChildren(node.title, count);
  }
  link.href = url;
  if (current && node) link.setAttribute('aria-current', 'location');
  else link.removeAttribute('aria-current');
}

function display({direction, skill}) {
  const url = hierarchyURL(direction, skill);
  if (displayedPath !== url.href) {
    updateCrumb(rootCrumb, true, hierarchyURL(null, null), !direction);
    updateCrumb(directionCrumb, direction, hierarchyURL(direction, null), !skill);
    updateCrumb(skillCrumb, skill, url, !!skill);
    if (displayedPath) connection?.frame.changeBranch?.();
    displayedPath = url.href;
    trail.showCurrent();
  }
  return url;
}

function connect({target: frame}) {
  const map = frame.portfolioMapNavigation;
  if (!map || connection?.map === map) return;
  connection?.listeners.abort();
  const listeners = new AbortController();
  const {signal} = listeners;
  const byId = new Map(map.nodes.map(node => [node.id, node]));
  const projects = new Map(map.nodes.filter(node => node.kind === 'project').map(node => [node.slug, node]));
  const pages = new Map(Object.entries(JSON.parse(frame.dataset.projectPages || '{}')));
  map.hasProjectPage = slug => pages.has(slug);
  let chosenDirection = null, chosenSkill = null;

  function restore() {
    const path = pathFromUrl();
    chosenDirection = map.nodes.find(n => n.kind === 'direction' && n.title === path.direction?.title);
    chosenSkill = map.nodes.find(n => n.kind === 'tag' && n.parentId === chosenDirection?.id && n.title === path.skill?.title);
    map.restore(chosenDirection?.id ?? null, chosenSkill?.id ?? null);
    const url = display(path);
    if (url.href !== location.href) history.replaceState(history.state, '', url);
  }

  function sync() {
    if (connection?.map !== map) return;
    const next = byId.get(map.direction);
    const tag = byId.get(map.skill);
    if (next === chosenDirection && tag === chosenSkill) return;
    chosenDirection = next;
    chosenSkill = tag;
    const direction = [...paths.values()].find(n => n.title === next?.title);
    const skill = direction && Object.values(direction.skills).find(n => n.title === tag?.title);
    history.pushState(history.state, '', display({direction, skill}));
  }

  for (const crumb of [avatar, rootCrumb, directionCrumb, skillCrumb]) {
    crumb?.addEventListener('click', event => {
      if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      const home = crumb === avatar || crumb === rootCrumb;
      const direction = home ? null : chosenDirection?.id ?? null;
      const skill = crumb === skillCrumb ? chosenSkill?.id ?? null : null;
      const reset = crumb === avatar || (direction === map.direction && skill === map.skill);
      map.restore(direction, skill);
      if (reset) map.resetView();
      sync();
    }, {signal});
  }

  // Only the map knows whether a gesture hit a node, a wire or empty space.
  const content = frame.contentWindow;
  window.addEventListener('message', event => {
    if (event.origin !== location.origin || event.source !== content) return;
    const {type, slug} = event.data ?? {};
    const project = projects.get(slug);
    if (type !== 'portfolio:open-project' || !project || project.parentId !== chosenSkill?.id) return;
    const path = pages.get(slug);
    if (!path) return;
    const url = new URL(path, rootCrumb.href);
    url.searchParams.set('via', pathFromUrl().skill.key);
    if (frame.openPage) frame.openPage(url);
    else location.assign(url);
  }, {signal});

  connection = {frame, map, listeners, restore};
  map.onChange = sync;
  restore();
}

display(pathFromUrl());
document.addEventListener('portfolio:map-ready', connect);
window.addEventListener('popstate', () => connection?.restore());
window.addEventListener('pageshow', event => {
  if (event.persisted) connection?.restore();
});
