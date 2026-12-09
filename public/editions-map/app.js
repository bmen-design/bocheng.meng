import {portfolio} from './data/portfolio.js';
import {createGraph} from './graph-engine.js?v=f16f2c0b';
import {createLabels} from './labels.js?v=44688b9b';
import {createScene} from './scene.js?v=83e0e088';

const host = document.querySelector('main');
const canvas = host.querySelector('canvas');
const opensProjectPages = window.parent !== window;
host.toggleAttribute('data-project-navigation', opensProjectPages);
async function read(name) {
  const r = await fetch('./data/' + name + '.json');
  if (!r.ok) throw new Error('Unable to load ' + name);
  return r.json();
}

async function start() {
  const [data, config] = await Promise.all([read('graph'), read('config')]);
  let width = host.clientWidth, height = host.clientHeight;
  let layoutReady = false;
  const graph = createGraph(data, config, width, height,
    (id,items) => layoutReady ? branchView(id,items) : undefined,
    id => layoutReady ? scene.branchGeometry(id) : undefined);
  const scene = createScene(canvas, data, graph.setRendererBackend, () => labels.visibleBounds());
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  function motion() { graph.setReducedMotion(reduced.matches); scene.setReducedMotion(reduced.matches); }
  motion();
  reduced.addEventListener('change', motion);

  let gesture = null, frameId, lastTime, hovered = null, canvasHit = null;
  const entities = new Map(portfolio.nodes.map(node => [node.id, node]));
  const routeHost = window.frameElement;
  const heroProject = routeHost?.hasAttribute('data-home-project')
    ? portfolio.nodes.find(node => node.kind === 'project' && node.slug === routeHost.dataset.homeProject)
    : null;
  let framingProject = !!heroProject, fittingAfterResize = false;
  let returningToProject = false;
  let cropOffset = {x:0, y:0}, projectAnchor;
  if (heroProject) host.style.touchAction = 'pan-y';
  // Picking, branches and label collision use the native map's coordinates.
  // Mouse/touch positions arrive in the translated drawing's coordinates.
  function mapPoint(x, y) {
    return {x:x-cropOffset.x, y:y-cropOffset.y};
  }
  let inView = !heroProject;
  function routeChanged(commit = false) {
    routeHost?.portfolioMapNavigation?.onChange?.(commit);
  }
  let closeTimer = 0, switchTimer = 0, pendingTag = null;
  let pointerPosition = null, wireLaunch = null;
  function cancelSwitch() {
    clearTimeout(switchTimer);
    switchTimer = 0;
    pendingTag = null;
  }
  function cancelClose() {
    clearTimeout(closeTimer);
    closeTimer = 0;
  }
  function closePreview() {
    cancelClose();
    cancelSwitch();
    wireLaunch = null;
    const previous = graph.previewId;
    graph.closePreview();
    if (previous) routeChanged();
  }
  function branchView(id,items) {
    const view = {...scene.branchView(id), boxes:labels.visibleBounds()};
    if (items) view.captionSizes = labels.captionSizes(items,width);
    return view;
  }
  function preview(id) {
    cancelClose();
    cancelSwitch();
    const previous = graph.previewId;
    if (previous !== id) wireLaunch = null;
    graph.previewTag(id, items => branchView(id,items));
    if (previous !== graph.previewId) routeChanged();
  }
  function pointerInsidePreview() {
    if (!pointerPosition || !graph.previewId) return false;
    const {x,y} = mapPoint(pointerPosition.x, pointerPosition.y);
    if (labels.insidePreview(graph.previewId,x,y)) {
      wireLaunch = null;
      return true;
    }
    return !!wireLaunch && labels.insidePreview(graph.previewId,x,y,wireLaunch);
  }
  function hover(id, input = 'mouse', hit = null, keepPreview = false) {
    scene.brushAt(null);
    if (!hit) canvasHit = null;
    const wire = hit?.kind === 'skill-wire';
    const restingProject = heroProject && graph.previewId === heroProject.defaultTagId ? heroProject.id : null;
    hovered = wire ? hit.projectId : id ?? restingProject;
    const inFan = !keepPreview && input !== 'touch' && input !== 'keyboard' && pointerInsidePreview();
    const contextId = hit?.proxyId ?? hovered ?? (keepPreview || input === 'touch' || inFan ? graph.previewId : null);
    graph.hover(hovered,hit?.proxyId,wire ? id : undefined,contextId);
    scene.lockHover(!!id);
    canvas.style.cursor = id && !heroProject ? 'pointer' : 'default';
    if (keepPreview || input === 'touch' || !graph.focusedId) return;
    const node = entities.get(id);
    if (!wire && node?.kind === 'tag' && node.parentId === graph.focusedId) {
      if (inFan && graph.previewId !== id) {
        // Crossing another skill on the way to a work should not replace the fan.
        cancelClose();
        if (pendingTag !== id) {
          cancelSwitch();
          pendingTag = id;
          switchTimer = setTimeout(() => preview(id),240);
        }
      } else preview(id);
      return;
    }
    cancelSwitch();
    if (!graph.previewId) return;
    if (wire || node?.kind === 'project' || inFan || (!id && restingProject)) cancelClose();
    else if (!closeTimer) {
      closeTimer = setTimeout(() => {
        closeTimer = 0;
        if (input === 'keyboard' || !pointerInsidePreview()) closePreview();
      },330);
    }
  }
  function beginViewChange() {
    cancelSwitch();
    cancelClose();
    wireLaunch = null;
    hover(null, inputMethod, null, true);
    graph.beginViewChange();
    labels.beginViewChange();
  }
  function goBack() {
    const previous = graph.focusedId;
    if (!previous) return;
    closePreview();
    hover(null);
    graph.back();
    routeChanged(true);
    graph.pointer(null);
    scene.setPointer(null);
    scene.resetDolly();
    host.focus({preventScroll:true});
    if (inputMethod === 'keyboard') labels.focusNode(previous);
  }
  let inputMethod = 'mouse';
  host.addEventListener('pointerdown', e => { inputMethod = e.pointerType; }, true);
  window.addEventListener('keydown', () => { inputMethod = 'keyboard'; }, true);
  function select(id, input = inputMethod) {
    const node = entities.get(id);
    if (id === '@back' || id === portfolio.rootId && graph.focusedId) return goBack();
    if (node?.kind === 'direction') {
      if (id === graph.focusedId) return;
      closePreview();
      hover(null);
      graph.pointer(null);
      graph.select(id);
      routeChanged(true);
      host.focus({preventScroll:true});
    } else if (node?.kind === 'tag' && graph.focusedId) {
      if (input === 'touch' && graph.previewId === id) {
        closePreview();
        hover(null, 'touch');
      } else {
        preview(id);
        if (input === 'touch') hover(id, input);
      }
      routeChanged(true);
    } else if (node?.kind === 'project' && graph.previewId) {
      hover(id, input);
      if (opensProjectPages && node.slug)
        window.parent.postMessage({type:'portfolio:open-project',slug:node.slug},location.origin);
    } else if (!id) {
      const wasOpen = !!graph.previewId;
      closePreview();
      hover(null, input);
      if (wasOpen) routeChanged(true);
    }
  }
  function followWire(target, input, x, y) {
    const tag = entities.get(target.id);
    if (!tag || tag.kind !== 'tag') return;
    if (graph.focusedId !== tag.parentId) {
      graph.select(tag.parentId);
      graph.pointer(null);
      scene.setPointer(null);
      scene.resetDolly();
    }
    preview(tag.id);
    hover(tag.id,input);
    wireLaunch = mapPoint(x,y);
    routeChanged(true);
  }
  const labels = createLabels(host, {
    onHover:hover, onSelect:select, inputMethod:() => inputMethod, pointerInput:!heroProject
  });
  function resize() {
    layoutReady = false;
    fittingAfterResize = !!heroProject && (width !== host.clientWidth || height !== host.clientHeight);
    width = host.clientWidth; height = host.clientHeight;
    projectAnchor = undefined;
    scene.resize(width, height);
    graph.resize(width, height);
    graph.stirHero(null);
  }
  new ResizeObserver(resize).observe(host);
  resize();
  const labelLayer = heroProject && host.querySelector('.map-label-layer');
  if (labelLayer) labelLayer.style.overflow = 'visible';
  function positionProject(points, dt) {
    // Once the reader explores another branch, give its native camera the view.
    const projectOpen = graph.previewId === heroProject.defaultTagId;
    if (projectOpen !== framingProject) {
      framingProject = projectOpen;
      projectAnchor = undefined;
      returningToProject = projectOpen;
    }
    labels.render(points, width, height, graph.focusedId, graph.previewId, cropOffset, projectOpen ? heroProject.id : null);
    if (framingProject) {
      const boxes = labels.visibleBounds();
      const title = boxes.find(box => box.id === heroProject.id);
      if (!title) return cropOffset;
      const titleX = title.x + title.w / 2, titleY = title.y + title.h / 2;
      if (!projectAnchor || fittingAfterResize) {
        const path = new Set([graph.focusedId, graph.previewId, heroProject.id]);
        let top = title.y, bottom = title.y + title.h;
        for (const box of boxes) if (path.has(box.id)) {
          top = Math.min(top, box.y);
          bottom = Math.max(bottom, box.y + box.h);
        }
        for (const point of points) if (path.has(point.id) && point.nearDistance >= 0) {
          const halfHeight = point.r * Math.min(1, 1/(point.aspect || 1));
          top = Math.min(top, point.y - halfHeight);
          bottom = Math.max(bottom, point.y + halfHeight);
        }
        // Balance the opening composition once, then rotate about the text
        // without letting the surrounding branch drag its pivot up and down.
        // In landscape, place the title at the center of the second of four columns.
        const anchorX = width > height ? width * 3 / 8 : width / 2;
        projectAnchor = {x:anchorX, y:height/2+titleY-(top+bottom)/2};
        if (!points.some(point => point.branchLayoutSettling)) fittingAfterResize = false;
      }
      if (gesture?.anchor) {
        // Let the reader move a mark; its resulting composition is the new
        // resting view once the drag ends.
        projectAnchor = {x:titleX+cropOffset.x, y:titleY+cropOffset.y};
      } else {
        const x = projectAnchor.x-titleX, y = projectAnchor.y-titleY;
        const keep = returningToProject && !reduced.matches ? Math.exp(-dt * 10) : 0;
        cropOffset = {x:x+(cropOffset.x-x)*keep, y:y+(cropOffset.y-y)*keep};
        if (Math.hypot(cropOffset.x-x, cropOffset.y-y) < 1) returningToProject = false;
      }
    } else if (!gesture?.anchor) {
      const keep = reduced.matches ? 0 : Math.exp(-dt * 10);
      cropOffset = {x:cropOffset.x*keep, y:cropOffset.y*keep};
    }
    labelLayer.style.transform = `translate(${cropOffset.x}px, ${cropOffset.y}px)`;
    if (!routeHost.hasAttribute('data-project-framed')) {
      routeHost.setAttribute('data-project-framed', '');
      motion();
    }
    return cropOffset;
  }
  function animate(time) {
    const dt = lastTime == null ? 1 / 60 : Math.min(0.05, (time - lastTime) / 1000);
    lastTime = time;
    const frame = graph.frame(dt);
    const points = scene.paint(frame, dt, hovered, heroProject ? p => positionProject(p, dt) : undefined);
    if (!heroProject) labels.render(points, width, height, frame.focusedId, graph.previewId);
    layoutReady = true;
    frameId = requestAnimationFrame(animate);
  }
  function clearHeroPointer() {
    graph.stirHero(null);
    scene.setPointer(null);
  }
  function syncAnimation() {
    cancelAnimationFrame(frameId);
    lastTime = undefined;
    const running = inView && !document.hidden;
    if (heroProject) host.dataset.renderState = running ? 'running' : 'paused';
    if (running) frameId = requestAnimationFrame(animate);
    else if (heroProject) clearHeroPointer();
  }
  syncAnimation();
  document.addEventListener('visibilitychange', syncAnimation);

  const touches = new Map();
  host.addEventListener('pointermove', e => {
    if (heroProject || e.pointerType === 'touch') return;
    const bounds = host.getBoundingClientRect();
    pointerPosition = {x:e.clientX-bounds.left, y:e.clientY-bounds.top};
  }, {capture:true, passive:true});
  let pinchDistance = null, pinchMoved = false, suppressTouchClick = false;
  function fingerDistance() {
    if (touches.size < 2) return 0;
    const [first, second] = touches.values();
    return Math.hypot(second.x - first.x, second.y - first.y);
  }
  function consume(event) {
    if (event.cancelable) event.preventDefault();
    event.stopImmediatePropagation();
  }
  function startGesture(event, x, y, target) {
    cancelSwitch();
    cancelClose();
    gesture = {pointer:event.pointerId, input:event.pointerType, x, y, lastX:x, lastY:y, target, moved:false};
    canvas.setPointerCapture(event.pointerId);
  }
  // Capture on the host so a pinch can start on either a label or the canvas.
  host.addEventListener('pointerdown', e => {
    scene.brushAt(null);
    if (!touches.size) suppressTouchClick = false;
    if (e.pointerType !== 'touch') return;
    touches.set(e.pointerId, {x:e.clientX, y:e.clientY});
    if (touches.size === 1) {
      // Touch adjustment can aim a canvas tap at a neighbouring label. Use
      // the finger's coordinates for the entire gesture, including empty space.
      if (!gesture && e.button === 0 && document.elementFromPoint(e.clientX,e.clientY) === canvas) {
        const bounds = canvas.getBoundingClientRect();
        const x = e.clientX - bounds.left, y = e.clientY - bounds.top;
        const point = mapPoint(x,y);
        startGesture(e, x, y, scene.pick(point.x,point.y,true));
        suppressTouchClick = true;
        consume(e);
      }
      return;
    }
    if (gesture) finishGesture(true);
    suppressTouchClick = true;
    if (pinchDistance === null) pinchMoved = false;
    pinchDistance = fingerDistance();
    cancelSwitch();
    cancelClose();
    hover(null, 'touch');
    graph.pointer(null);
    scene.setPointer(null);
    for (const id of touches.keys()) host.setPointerCapture(id);
    consume(e);
  }, {capture:true, passive:false});
  host.addEventListener('pointermove', e => {
    if (!touches.has(e.pointerId)) return;
    touches.set(e.pointerId, {x:e.clientX, y:e.clientY});
    if (pinchDistance === null) return;
    const distance = fingerDistance();
    if (distance > 0 && pinchDistance > 0 && distance !== pinchDistance) {
      if (!pinchMoved) beginViewChange();
      pinchMoved = true;
      scene.dolly(Math.log(distance / pinchDistance));
    }
    pinchDistance = distance;
    consume(e);
  }, {capture:true, passive:false});
  function releaseTouch(e) {
    if (!touches.delete(e.pointerId) || pinchDistance === null) return;
    // The last finger of a pinch must not become a fresh tap or orbit gesture.
    pinchDistance = touches.size ? fingerDistance() : null;
    consume(e);
  }
  host.addEventListener('pointerup', releaseTouch, {capture:true, passive:false});
  host.addEventListener('pointercancel', releaseTouch, {capture:true, passive:false});
  host.addEventListener('click', e => {
    if (suppressTouchClick && e.detail) consume(e);
  }, true);
  host.addEventListener('wheel', e => {
    if (!e.ctrlKey) return;
    e.preventDefault();
    if (!e.deltaY) return;
    beginViewChange();
    const units = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? height : 1;
    scene.dolly(-e.deltaY * units * .01);
  }, {passive:false});

  host.addEventListener('pointermove', e => {
    const bounds = host.getBoundingClientRect();
    // The particle field fills the canvas even when the project is framed off-center.
    graph.stirHero(e.clientX - bounds.left, e.clientY - bounds.top, e.timeStamp, e.pointerType);
  }, {passive: true});
  canvas.addEventListener('pointerdown', e => {
    if (e.button !== 0 || gesture) return;
    // Keep the stationary pointer attached to the item that revealed its label,
    // even if parallax carries the tiny mark away before the click.
    const samePointer = e.pointerType === 'mouse' && canvasHit && canvasHit.node.kind !== 'skill-wire' && hovered === canvasHit.node.id
      && Math.hypot(e.offsetX - canvasHit.x, e.offsetY - canvasHit.y) < 1;
    const point = mapPoint(e.offsetX, e.offsetY);
    const target = samePointer ? canvasHit.node : scene.pick(point.x, point.y, e.pointerType !== 'mouse');
    startGesture(e, e.offsetX, e.offsetY, target);
  });
  canvas.addEventListener('pointermove', e => {
    const x = e.offsetX, y = e.offsetY;
    const point = mapPoint(x,y);
    if (gesture) {
      if (gesture.pointer !== e.pointerId) return;
      // Leave a one-finger vertical swipe entirely to the surrounding page,
      // including the few moves that arrive before native pointercancel.
      if (heroProject && gesture.input === 'touch' && !gesture.moved) {
        const dx = Math.abs(x-gesture.x), dy = Math.abs(y-gesture.y);
        if (dy > 4 && dy >= dx) gesture.scrolling = true;
        if (gesture.scrolling) return;
      }
      if (!gesture.moved && Math.hypot(x - gesture.x, y - gesture.y) > 4) {
        gesture.moved = true;
        const n = gesture.target;
        gesture.orbiting = !n || ['return','preview-stem','skill-wire'].includes(n.kind);
        if (gesture.orbiting) beginViewChange();
        else {
          scene.beginInteraction();
          const id = n.proxyId ?? n.id;
          const start = mapPoint(gesture.x, gesture.y);
          gesture.anchor = scene.dragPoint(id, start.x, start.y);
          if (gesture.anchor) graph.beginDrag(id, n.homeX, n.homeY);
          hover(null, gesture.input);
        }
      }
      if (gesture.moved) {
        const n = gesture.target;
        if (gesture.orbiting) {
          scene.orbit(x - gesture.lastX, y - gesture.lastY);
        } else if (gesture.anchor) {
          const world = scene.dragPoint(n.proxyId ?? n.id, point.x, point.y);
          if (world) graph.dragTo(n.homeX + world.x - gesture.anchor.x, n.homeY + world.y - gesture.anchor.y);
        }
        canvas.style.cursor = 'grabbing';
      }
      gesture.lastX = x; gesture.lastY = y;
      return;
    }
    if (e.pointerType === 'touch') return;
    scene.setPointer(x, y);
    if (heroProject) return;
    if (canvasHit && Math.hypot(x - canvasHit.x, y - canvasHit.y) < 1) return;
    const hit = scene.pick(point.x, point.y);
    canvasHit = hit ? {node:hit, x, y} : null;
    graph.pointer(hit?.homeX ?? point.x, hit?.homeY ?? point.y);
    hover(hit?.id ?? null,e.pointerType,hit);
    if (!hit && e.pointerType === 'mouse' && !e.buttons) scene.brushAt(point.x,point.y);
    else scene.brushAt(null);
  });
  canvas.addEventListener('pointerleave', () => scene.brushAt(null));
  function finishGesture(cancelled) {
    const {target, moved, orbiting, anchor, scrolling, input, x, y} = gesture;
    gesture = null;
    if (scrolling) return;
    if (orbiting) {
      canvas.style.cursor = 'default';
      return;
    }
    if (moved && target) {
      if (anchor) graph.endDrag(cancelled);
      scene.endInteraction();
    }
    // The embedded map accepts drags and zoom, but a tap never selects a node.
    if (heroProject) {
      canvas.style.cursor = 'default';
      return;
    }
    if (moved || cancelled) hover(null, input);
    else if (target?.kind === 'skill-wire') followWire(target,input,x,y);
    else if (target?.kind !== 'preview-stem') select(target?.id ?? null, input);
  }
  canvas.addEventListener('pointerup', e => {
    if (gesture?.pointer === e.pointerId) finishGesture(false);
  });
  canvas.addEventListener('lostpointercapture', e => {
    if (gesture?.pointer === e.pointerId) finishGesture(true);
  });
  host.addEventListener('pointerleave', e => {
    pointerPosition = null;
    graph.stirHero(null);
    if (!gesture && e.pointerType !== 'touch') {
      scene.setPointer(null);
      if (!heroProject) { hover(null); graph.pointer(null); }
    }
  });
  window.addEventListener('keydown', e => {
    if (e.key === 'Escape' && !document.querySelector('dialog[open]')) {
      if (gesture) {
        const pointer = gesture.pointer;
        finishGesture(true);
        if (canvas.hasPointerCapture(pointer)) canvas.releasePointerCapture(pointer);
      }
      if (graph.previewId) {
        const owner = graph.previewId;
        closePreview();
        routeChanged(true);
        hover(null);
        labels.focusNode(owner);
      } else goBack();
    }
  });
  if (routeHost) {
    // A same-origin host can restore the existing map and observe navigation.
    routeHost.portfolioMapNavigation = {
      nodes: portfolio.nodes,
      get direction() { return graph.focusedId; },
      get skill() { return graph.previewId; },
      restore(direction, skill) {
        if (direction !== graph.focusedId) {
          closePreview();
          hover(null, inputMethod, null, true);
          if (direction) graph.select(direction);
          else graph.back();
          graph.pointer(null);
          scene.setPointer(null);
          scene.resetDolly();
        }
        if (skill) preview(skill);
        else closePreview();
      }
    };
    if (heroProject) {
      const tag = entities.get(heroProject.defaultTagId);
      const heroOrbitSpeed = .2;
      scene.setFocusedIdleSpeed(heroOrbitSpeed);
      graph.setOrbitSpeedScale(heroOrbitSpeed);
      graph.setReducedMotion(true);
      scene.setReducedMotion(true);
      routeHost.portfolioMapNavigation.restore(tag.parentId, tag.id);
      hover(heroProject.id, 'mouse', null, true);
      routeHost.projectHero = {
        clearPointer: clearHeroPointer,
        setActive(value) {
          if (inView === value) return;
          inView = value;
          syncAnimation();
        }
      };
      routeHost.dispatchEvent(new CustomEvent('project-hero-ready'));
    }
    routeHost.dispatchEvent(new CustomEvent('portfolio:map-ready', {bubbles:true}));
  }
}
start().catch(error => {
  const message = document.createElement('p');
  message.id = 'error'; message.setAttribute('role','alert'); message.textContent = error.message;
  host.append(message);
});
