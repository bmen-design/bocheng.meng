import {portfolio, projectEntrance, routeKey} from '../editions-map/data/portfolio.js?v=5b816da1';

const frame = document.querySelector('iframe.home-network, iframe[data-home-project]');
const onHome = frame?.classList.contains('home-network');
const rootCrumb = document.querySelector('.shell-trail .owner-name');
const directionCrumb = document.querySelector('[data-home-direction]');
const skillCrumb = document.querySelector('[data-home-skill]');
const avatar = document.querySelector('.owner-account');
const trail = document.querySelector('.shell-trail');
let connection;

// Straight links never contribute to a breadcrumb count.
function childCount(id) {
  return portfolio.edges.filter(edge => edge.source === id).length;
}

function appendCount(crumb, count) {
  if (!count) return;
  const sup = document.createElement('sup');
  sup.setAttribute('aria-hidden', 'true');
  sup.textContent = count;
  crumb.append(sup);
}

function setNodeLabel(crumb, node) {
  crumb.textContent = crumb.title = node.title;
  appendCount(crumb, childCount(node.id));
}

appendCount(rootCrumb, childCount(portfolio.rootId));
const projectCrumb = trail.querySelector('.shell-project-title');
if (projectCrumb) appendCount(projectCrumb, document.querySelectorAll('[data-case-section]').length);

function hierarchyURL(direction, skill, base = location.href) {
  const url = new URL(base);
  for (const [key, node] of Object.entries({direction, skill})) {
    if (node) url.searchParams.set(key, routeKey(node));
    else url.searchParams.delete(key);
  }
  return url;
}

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

function showCurrent() {
  trail.scrollLeft = trail.scrollWidth;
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

function showEntrance() {
  const project = portfolio.nodes.find(node => node.slug === frame.dataset.homeProject);
  const {direction, skill, fromMap} = projectEntrance(project, window);
  document.documentElement.dataset.branch = direction.branch;
  const url = new URL(location.href);
  if (url.searchParams.has('via')) {
    url.searchParams.delete('via');
    history.replaceState({...history.state, via:fromMap ? routeKey(skill) : null}, '', url);
  }
  document.documentElement.toggleAttribute('data-from-map', fromMap);
  const home = new URL('../', import.meta.url);
  for (const [crumb,node] of [[directionCrumb,direction],[skillCrumb,skill]]) {
    setNodeLabel(crumb, node);
    crumb.href = hierarchyURL(direction, node === skill ? skill : null, home);
  }
  showCurrent();
}

function connect() {
  const map = frame?.portfolioMapNavigation;
  if (!map || connection?.map === map) return;
  connection?.listeners.abort();
  const listeners = new AbortController();
  const {signal} = listeners;
  const byId = new Map(map.nodes.map(node => [node.id, node]));
  const projects = new Map(map.nodes.filter(node => node.kind === 'project').map(node => [node.slug, node]));
  const pages = new Map(Object.entries(JSON.parse(frame.dataset.projectPages || '{}')));
  map.hasProjectPage = slug => pages.has(slug);
  let chosenDirection = null, chosenSkill = null;
  let displayedId;

  function updateCrumb(link, node, url, current) {
    if (!link) return;
    link.hidden = !node;
    if (node && link !== rootCrumb) setNodeLabel(link, node);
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
    showCurrent();
  }

  function restore() {
    const params = new URLSearchParams(location.search);
    const direction = map.nodes.find(node => node.kind === 'direction' && routeKey(node) === params.get('direction'));
    const oldKey = params.get('skill');
    const key = ['ux-design','interface-design'].includes(oldKey) ? 'product-interfaces' : oldKey;
    const skill = direction && map.nodes.find(node => node.kind === 'tag' && node.parentId === direction.id && routeKey(node) === key);
    chosenDirection = direction;
    chosenSkill = skill;
    map.restore(direction?.id ?? null, skill?.id ?? null);
    display(direction, skill);
    const url = hierarchyURL(direction, skill);
    if (url.href !== location.href) history.replaceState(history.state, '', url);
  }

  function sync() {
    if (connection?.map !== map) return;
    const direction = byId.get(map.direction);
    const skill = byId.get(map.skill);
    if (direction === chosenDirection && skill === chosenSkill) return;
    chosenDirection = direction;
    chosenSkill = skill;
    history.pushState(history.state, '', hierarchyURL(direction, skill));
    display(direction, skill);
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
    const url = new URL('../' + path, import.meta.url);
    url.searchParams.set('via', routeKey(chosenSkill));
    location.assign(url);
  }, {signal});

  connection = {map, listeners, restore};
  map.onChange = sync;
  restore();
}

trail.addEventListener('scroll', updateEdges, {passive:true});
new ResizeObserver(showCurrent).observe(trail);
document.fonts.ready.then(showCurrent);
if (onHome) {
  frame.addEventListener('portfolio:map-ready', connect);
  window.addEventListener('popstate', () => connection?.restore());
  window.addEventListener('pageshow', event => {
    if (event.persisted) connection?.restore();
  });
  connect();
} else if (frame) {
  showEntrance();
}
