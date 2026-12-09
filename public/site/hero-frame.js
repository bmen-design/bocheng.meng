import {portfolio} from '../editions-map/data/portfolio.js';
import {createGraph} from '../editions-map/graph-engine.js?v=ad82bfb8';
import {createScene} from '../editions-map/scene.js?v=749e4d00';
import {createLabels} from '../editions-map/labels.js?v=3a90a186';
import {fitSampleBranch, frameSkill} from './hero-camera.js';

const stage = document.querySelector('main');
const canvas = stage.querySelector('canvas');
const owner = window.frameElement;
const query = new URLSearchParams(location.search);
const slug = query.get('project');
const layoutSample = query.get('layout') === '1';
const project = portfolio.nodes.find(node => node.kind === 'project' && node.slug === slug);
const motion = matchMedia('(prefers-reduced-motion: reduce)');

async function useLayoutCatalogue() {
  // Each hero iframe owns its module instance. Keep the IDs and edges that
  // drive the native camera and simulation, but give its renderer no images.
  const role = {person:'Portfolio', direction:'Direction', tag:'Related skill', project:'Related project'};
  portfolio.nodes = portfolio.nodes.map(node => {
    let title = role[node.kind];
    if (node.id === project.id) title = 'Project title';
    if (node.id === project.defaultTagId) title = 'Primary skill';
    return {...node, title, thumb:null};
  });
  // Measure the sample's captions only after its stylesheet has loaded.
  const style = document.createElement('link');
  style.rel = 'stylesheet';
  style.href = '../site/layout-map-type.css';
  await new Promise((resolve, reject) => {
    style.onload = resolve;
    style.onerror = () => reject(new Error('Unable to load the sample typography.'));
    document.head.append(style);
  });
}

async function read(name) {
  const response = await fetch('./data/' + name + '.json');
  if (!response.ok) throw new Error('Unable to load the project network.');
  return response.json();
}

async function mount() {
  if (!project) throw new Error('Unknown portfolio project.');
  if (layoutSample) {
    await useLayoutCatalogue();
    document.title = 'Project title — Project network';
  } else document.title = project.title + ' — Project network';
  const [data, config] = await Promise.all([read('graph'), read('config')]);
  const tag = portfolio.nodes.find(node => node.id === project.defaultTagId);
  const related = new Set([...project.primary, ...project.secondary]);
  let width = innerWidth, height = innerHeight;
  const toolbar = layoutSample && owner?.ownerDocument.querySelector('[data-case-topbar]');
  let toolbarInset = 0;
  let firstSampleFrame = true;
  let active = false, raf = 0, last = null, pointer = null, settled = false;

  function captionBounds() {
    const boxes = labels.visibleBounds();
    return toolbarInset ? boxes.map(box => ({...box, y:box.y + toolbarInset})) : boxes;
  }

  function branchView(id, items) {
    const view = {...scene.branchView(id), boxes:captionBounds()};
    if (items) view.captionSizes = labels.captionSizes(items, width);
    return view;
  }
  const graph = createGraph(data, config, width, height, branchView, id => scene.branchGeometry(id));
  const scene = createScene(canvas, data, graph.setRendererBackend, captionBounds);
  const labels = createLabels(stage, {onSelect() {}, onHover() {}, inputMethod:() => 'mouse'});

  function resize() {
    width = innerWidth;
    height = innerHeight;
    if (toolbar) {
      const frameTop = owner.getBoundingClientRect().top + owner.ownerDocument.defaultView.scrollY;
      toolbarInset = Math.max(0, Math.min(height, toolbar.getBoundingClientRect().bottom - frameTop));
      stage.querySelector('.map-label-layer').style.top = toolbarInset + 'px';
    }
    firstSampleFrame = true;
    graph.resize(width, height);
    scene.resize(width, height);
  }
  const observer = new ResizeObserver(resize);
  observer.observe(document.documentElement);
  if (toolbar) observer.observe(toolbar);
  resize();
  graph.setReducedMotion(true);
  scene.setReducedMotion(true);
  scene.dolly(-.52);
  graph.select(tag.parentId);
  graph.previewTag(tag.id, items => branchView(tag.id, items));
  graph.hover(project.id);

  function setMotion() {
    graph.setReducedMotion(motion.matches);
    scene.setReducedMotion(motion.matches);
  }
  motion.addEventListener('change', setMotion);
  function draw(time) {
    raf = 0;
    if (!active) return;
    const dt = last === null ? 1 / 60 : Math.min(.05, (time - last) / 1000);
    last = time;
    const frame = graph.frame(dt);
    // The homepage simulation grows each work from its authored skill. Present
    // that same live frame with this work as the scene's camera focus.
    const hasWork = frame.nodes.some(node => node.id === project.id);
    if (hasWork) frame.focusedId = project.id;
    const hit = pointer && scene.pick(pointer.x, pointer.y);
    const hoverId = hit && (related.has(hit.id) || hit.kind === 'project') ? hit.id : project.id;
    const points = scene.paint(frame, dt, hoverId);
    frameSkill(points.find(node => node.id === tag.id));
    const focus = points.find(node => node.id === project.id);
    if (focus) {
      // Labels and thumbnails remain attached to their original projected marks.
      // Retain the selected project's peers from this fan and its real skill links.
      const local = points.filter(node =>
        node.id === project.id || related.has(node.id) || node.id === hoverId ||
        (width >= 600 && (node.kind === 'project' || node.id === tag.parentId))
      );
      if (layoutSample && firstSampleFrame) {
        // Fit the marks before the native label solver chooses an attachment side.
        fitSampleBranch(local, [], width, height, toolbarInset, true);
        firstSampleFrame = false;
      } else {
        // The existing label solver should treat the toolbar as the top edge.
        const visible = toolbarInset ? local.map(node => ({
          ...node, y:node.y - toolbarInset, focusDestination:node.focusDestination && {
            ...node.focusDestination, y:node.focusDestination.y - toolbarInset
          }
        })) : local;
        labels.render(visible, width, height - toolbarInset, project.id, tag.id);
        if (layoutSample) fitSampleBranch(local, captionBounds(), width, height, toolbarInset);
      }
      if (!settled) {
        settled = true;
        setMotion();
      }
    }
    raf = requestAnimationFrame(draw);
  }

  const controller = {
    setActive(value) {
      if (active === value) return;
      active = value;
      stage.dataset.renderState = active ? 'running' : 'paused';
      last = null;
      if (active) raf = requestAnimationFrame(draw);
      else {
        cancelAnimationFrame(raf);
        raf = 0;
        this.pointer(null);
      }
    },
    pointer(x, y) {
      pointer = x == null ? null : {x, y};
      // A smaller input range retains the homepage's perspective response.
      scene.setPointer(pointer ? width / 2 + (x - width / 2) * .35 : null,
                       pointer ? height / 2 + (y - height / 2) * .35 : null);
      scene.brushAt(pointer ? x : null, pointer ? y : null);
    }
  };
  stage.dataset.renderState = 'paused';
  if (owner) {
    owner.projectHero = controller;
    owner.dispatchEvent(new CustomEvent('project-hero-ready'));
  } else controller.setActive(true);
}

mount().catch(error => {
  const message = document.createElement('p');
  message.setAttribute('role', 'alert');
  message.textContent = error.message;
  stage.removeAttribute('inert');
  stage.append(message);
});
