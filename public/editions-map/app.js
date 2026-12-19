import {portfolio, projectEntrance, routeKey} from './data/portfolio.js?v=5b816da1';
import {createGraph} from './graph-engine.js?v=6b312015';
import {createLabels} from './labels.js?v=ad88fffada';
import {createScene} from './scene.js?v=ad88fffada';
import {createBranchMotion} from './branch-motion.js?v=5aea89ea';
import {readingFlight} from './reading-flight.js?v=ad88fffada';
import {prepareLens} from './lens.js?v=ad88fffada';
import {restingBranchBlue,restingBranchGreen} from './branch-colours.js?v=72d2189d';

const host = document.querySelector('main');
const canvas = host.querySelector('canvas');
const opensProjectPages = window.parent !== window;
host.toggleAttribute('data-project-navigation', opensProjectPages);
async function read(name) {
  const r = await fetch('./data/' + name + '.json');
  if (!r.ok) throw new Error('Unable to load ' + name);
  return r.json();
}

const openingSeconds = 1.05;
const returnSeconds = .48;
const unit = value => Math.min(1, Math.max(0, value));

function projectOpening(age, origin, reach) {
  const t = unit(age / openingSeconds);
  const {x:cx, y:cy} = origin;
  // Lift the work first. The outer stems catch up as it settles back
  // onto the title's orbit, without changing mark or type sizes.
  const smooth = u => u*u*(3-2*u);
  const lift = Math.min(12, reach*.026);
  const ox = cx + lift*.27*Math.sin(Math.PI*t)**2;
  const oy = cy + lift*(1 - 1.4*smooth(unit(t/.56)) + .4*smooth(unit((t-.56)/.44)));
  const near = 1 - (1+5*t)*(1-t)**5;
  const late = t - .18*t*(1-t);
  const far = late*late*(6 - 8*late + 3*late*late);
  const radius = Math.max(1, reach*.48);
  const follow = r => 1/(1+(r/radius)**2);
  const spread = r => far + (near-far)*follow(r);
  const flex = .05*Math.sin(Math.PI*unit((t-.28)/.72))**2;
  const turn = r => -.36*(1-t)**3 + flex*follow(r);
  return {
    project(x,y) {
      const u=x-cx, v=y-cy;
      const r=Math.hypot(u,v), angle=turn(r), scale=spread(r);
      const a=scale*Math.cos(angle), b=scale*Math.sin(angle);
      return {x:ox+a*u-b*v, y:oy+b*u+a*v};
    },
    unproject(x,y) {
      if (far < .01) return {x:cx, y:cy};
      // Only pointer input needs the inverse. Rotation preserves distance,
      // so solve for the original radius between the two growth curves.
      const u=x-ox, v=y-oy, distance=Math.hypot(u,v);
      let lo=distance/near, hi=distance/far;
      for (let i=0; i<20; i++) {
        const mid=(lo+hi)/2;
        if (mid*spread(mid)<distance) lo=mid;
        else hi=mid;
      }
      const angle=turn(lo), scale=spread(lo);
      const a=Math.cos(angle)/scale, b=Math.sin(angle)/scale;
      return {x:cx+a*u+b*v, y:cy-b*u+a*v};
    },
    opacity(x,y,caption=false) {
      const delay = .38 * unit(Math.hypot(x-cx,y-cy)/reach);
      const reveal = unit((age-delay-(caption ? .19 : 0)) / (caption ? .26 : .18));
      return reveal*reveal*(3-2*reveal);
    }
  };
}

async function start() {
  const [data, config] = await Promise.all([read('graph'), read('config')]);
  let width = host.clientWidth, height = host.clientHeight;
  let layoutReady = false;
  const routeHost = window.frameElement;
  const heroProject = routeHost?.hasAttribute('data-home-project')
    ? portfolio.nodes.find(node => node.kind === 'project' && node.slug === routeHost.dataset.homeProject)
    : null;
  const entrance = heroProject && projectEntrance(heroProject, routeHost.ownerDocument.defaultView);
  const heroSkill = entrance?.skill;
  const graph = createGraph(data, config, width, height,
    (id,items) => layoutReady ? branchView(id,items) : undefined,
    id => layoutReady ? scene.branchGeometry(id) : undefined,
    {clickToExpandSkills: true, projectHero: heroProject?.id});
  const scene = createScene(canvas, data, graph.setRendererBackend, () => labels.visibleBounds(),
    {fixedMarkSize: Boolean(heroProject), homeNavigation: !heroProject});
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const branches = createBranchMotion();
  let wheelTravel = 0;
  function motion() {
    branches.reset();
    graph.setReducedMotion(reduced.matches);
    scene.setReducedMotion(reduced.matches);
  }
  motion();
  reduced.addEventListener('change', motion);

  let gesture = null, frameId, lastTime, hovered = null, canvasHit = null;
  const entities = new Map(portfolio.nodes.map(node => [node.id, node]));
  // Fit the local flower independently of which straight links the work has.
  const heroBranch = new Set();
  const heroLinks = new Map();
  if (heroProject) {
    routeHost.ownerDocument.documentElement.dataset.branch = entrance.direction.branch;
    const direction = heroSkill.parentId;
    heroBranch.add(direction).add(heroProject.id);
    // Use the toolbar's URLs, including the deployment's base path. The
    // neighbouring skills are siblings of the current breadcrumb.
    const trail = routeHost.ownerDocument.querySelector('.shell-trail');
    const skillURL = trail.querySelector('[data-home-skill]').href;
    heroLinks.set(portfolio.rootId, trail.querySelector('.owner-name').href);
    heroLinks.set(direction, trail.querySelector('[data-home-direction]').href);
    for (const node of entities.values()) if (node.parentId === direction) {
      heroBranch.add(node.id);
      const url = new URL(skillURL);
      url.searchParams.set('skill', routeKey(node));
      heroLinks.set(node.id, url.href);
    }
  }
  let headerHeight = 0, structureFitted = false, framingProject = !!heroProject;
  let structureX = 1, structureY = 1;
  let returningToProject = false;
  let cropOffset = {x:0, y:0}, projectAnchor;
  let openingAge = 0, opening = null;
  const projectPulls = new Map();
  if (heroProject) host.style.touchAction = 'pan-y';
  // Picking, branches and label collision use the native map's coordinates.
  // Mouse/touch positions arrive in the translated drawing's coordinates.
  function mapPoint(x, y) {
    if (opening) return opening.unproject(x-cropOffset.x, y-cropOffset.y);
    return {x:x-cropOffset.x, y:y-cropOffset.y};
  }
  let inView = !heroProject;
  function routeChanged() {
    routeHost?.portfolioMapNavigation?.onChange?.(true);
  }
  // Keep the local fan and the user's camera offsets for one trip through a
  // project. Absolute pixels would detach them from the moving parent.
  const returnKey = 'portfolio:return-fan';
  function rememberFan() {
    const skill = graph.previewId;
    const works = scene.branchView(skill)?.marks.filter(n => n.branchParent === skill && n.branchLayout);
    if (!works?.length) return;
    const tips = works.map(({id,branchLayout:{angle,radius}}) => [id,{angle,radius}]);
    try {
      sessionStorage.setItem(returnKey, JSON.stringify({skill,width,height,tips,view:scene.captureView()}));
    } catch { /* Storage is optional. The live layout also handles direct links. */ }
  }
  function takeFan() {
    try {
      const raw = sessionStorage.getItem(returnKey);
      if (!raw) return;
      sessionStorage.removeItem(returnKey);
      const saved = JSON.parse(raw);
      return {...saved, tips:new Map(saved.tips)};
    } catch { return null; }
  }
  let returnFan = !heroProject && routeHost && takeFan();
  if (!heroProject) window.addEventListener('pageshow', event => {
    if (event.persisted) takeFan(); // The browser already restored the live camera.
  });
  function branchView(id,items) {
    const view = {...scene.branchView(id), boxes:labels.visibleBounds()};
    if (items) view.captionSizes = labels.captionSizes(items,width);
    return view;
  }
  // The trail changes immediately, even if the parent flower is still arriving.
  let pendingSkill = null;
  const selectedSkill = () => pendingSkill ?? graph.previewId;
  function closePreview() {
    pendingSkill = null;
    graph.closePreview();
  }
  function preview(id) {
    const plan = pendingSkill === id && returnFan?.skill === id &&
      returnFan.width === width && returnFan.height === height ? returnFan.tips : null;
    if (plan) scene.restoreView(returnFan.view);
    returnFan = null;
    pendingSkill = null;
    graph.previewTag(id, items => branchView(id,items), plan);
    if (routeHost?.portfolioMapNavigation?.enterProject) {
      if ('requestIdleCallback' in window) requestIdleCallback(prepareLens,{timeout:600});
      else setTimeout(prepareLens,350);
    }
  }
  let arrivalTimer;
  function hover(id, hit = null) {
    clearTimeout(arrivalTimer);
    scene.brushAt(null);
    if (!hit) canvasHit = null;
    const wire = hit?.kind === 'skill-wire';
    const restingProject = flight.id ?? (heroProject && graph.previewId === heroSkill.id ? heroProject.id : null);
    hovered = wire ? hit.projectId : id ?? restingProject;
    // A passive stem can light its path, but growing the tag button over
    // the pointer would turn a click on that line into a collapse.
    const passive = hit?.kind === 'preview-stem';
    graph.hover(passive ? null : hovered, hit?.proxyId, wire ? id : undefined, hit?.proxyId ?? hovered ?? graph.previewId);
    scene.lockHover(!!id && id!==flight.id);
    const overviewRoot = id === portfolio.rootId && !graph.focusedId;
    canvas.style.cursor = id && !heroProject && !overviewRoot && hit?.kind !== 'preview-stem' ? 'pointer' : 'default';
  }
  function resetView() {
    returnFan = null;
    hover(null);
    graph.pointer(null);
    scene.setPointer(null);
    scene.resetOrbit();
    scene.resetDolly();
    if (reduced.matches) labels.checkAfterZoom();
  }
  function beginViewChange() {
    returnFan = null;
    hover(null);
    graph.beginViewChange();
    labels.beginViewChange();
  }
  function zoomBy(amount) {
    scene.dolly(amount);
    if (!heroProject && reduced.matches) labels.checkAfterZoom();
  }
  function goBack() {
    const previous = graph.focusedId;
    if (!previous) return;
    closePreview();
    hover(null);
    graph.back();
    routeChanged();
    graph.pointer(null);
    scene.setPointer(null);
    scene.resetDolly();
    host.focus({preventScroll:true});
    if (inputMethod === 'keyboard') labels.focusNode(previous);
  }
  let inputMethod = 'mouse';
  host.addEventListener('pointerdown', e => { inputMethod = e.pointerType; }, true);
  window.addEventListener('keydown', () => { inputMethod = 'keyboard'; }, true);
  function select(id, input = inputMethod, shortcut = null) {
    const node = entities.get(id);
    if (flight.id) {
      if (node && node.id!==flight.id) routeHost.portfolioMapNavigation.onReturn?.(node.id);
      return;
    }
    if (id === '@back' || id === portfolio.rootId && graph.focusedId) return goBack();
    if (node?.kind === 'direction') {
      if (id === graph.focusedId) {
        if (!selectedSkill()) return resetView();
        closePreview();
        hover(null);
        routeChanged();
        return;
      }
      closePreview();
      hover(null);
      graph.pointer(null);
      graph.select(id);
      // Overview thumbnails use the existing deep-link transition in one history step.
      pendingSkill = shortcut;
      routeChanged();
      host.focus({preventScroll:true});
    } else if (node?.kind === 'tag' && node.parentId === graph.focusedId) {
      if (selectedSkill() === id) {
        closePreview();
        hover(null);
      } else {
        preview(id);
        // A mouse click starts a camera move. Release the hit at its old
        // screen position, while keeping touch and keyboard emphasis.
        if (input !== 'keyboard') hover(input === 'touch' ? id : null);
      }
      routeChanged();
    } else if (node?.kind === 'project' && graph.previewId === node.parentId) {
      // An unbound work is still a preview. Do not leave the map or save
      // a return camera for a visit that will never take place.
      const canOpen = opensProjectPages && routeHost?.portfolioMapNavigation?.hasProjectPage?.(node.slug);
      hover(canOpen && input === 'touch' ? null : id);
      if (canOpen) {
        if (!routeHost?.portfolioMapNavigation?.enterProject) rememberFan();
        window.parent.postMessage({type:'portfolio:open-project',slug:node.slug},location.origin);
      }
    } else if (!id) {
      const wasOpen = !!selectedSkill();
      if (!wasOpen && graph.focusedId) return goBack();
      closePreview();
      hover(null);
      if (wasOpen) routeChanged();
    }
  }
  function followWire(target) {
    const other = entities.get(target.id);
    if (other?.kind === 'direction') return select(other.id);
    const tag = other?.kind === 'project' ? entities.get(other.parentId) : other;
    if (!tag || tag.kind !== 'tag') return;
    if (graph.focusedId !== tag.parentId) {
      graph.select(tag.parentId);
      graph.pointer(null);
      scene.setPointer(null);
      scene.resetDolly();
    }
    preview(tag.id);
    if (other.kind === 'project') {
      // Reuse the project hover state until the visitor moves on.
      hover(other.id);
      canvas.style.cursor = 'default';
      arrivalTimer = setTimeout(() => hover(null), 1400);
    } else hover(tag.id);
    routeChanged();
  }
  // The same hierarchy is visible on Home and in the project. Ordinary
  // clicks keep the live camera, while modified clicks follow native links.
  function hierarchyLink({id}) {
    if (heroProject) return heroLinks.has(id) && {href:heroLinks.get(id),target:'_parent'};
    if (!routeHost?.hasAttribute('data-project-pages')) return;
    const node = entities.get(id);
    const skill = node?.kind === 'tag' ? node : null;
    const direction = skill ? entities.get(node.parentId) : node;
    if (id !== portfolio.rootId && direction?.kind !== 'direction') return;
    const url = new URL('../',location.href);
    if (id !== portfolio.rootId) url.searchParams.set('direction',routeKey(direction));
    if (skill) url.searchParams.set('skill',routeKey(skill));
    return {href:url.href,target:'_parent'};
  }
  const labels = createLabels(host, {
    onHover:id => hover(id), onSelect:select, inputMethod:() => inputMethod,
    linkFor:hierarchyLink,
    pointerInput:!heroProject, hierarchyEmphasis:true
  });
  const flight = readingFlight(host,graph,scene,labels,reduced);
  function resize() {
    layoutReady = false;
    width = host.clientWidth; height = host.clientHeight;
    projectAnchor = undefined;
    if (heroProject) {
      headerHeight = routeHost.ownerDocument.querySelector('[data-case-topbar]')?.getBoundingClientRect().height ?? 0;
      structureFitted = false;
    }
    scene.resize(width, height);
    graph.resize(width, height);
    branches.reset();
    graph.stirHero(null);
  }
  new ResizeObserver(resize).observe(host);
  resize();
  const labelLayer = heroProject && host.querySelector('.map-label-layer');
  if (labelLayer) labelLayer.style.overflow = 'visible';
  function unfoldProject(points, dt) {
    const origin = points.find(p => p.id === heroProject.id);
    if (!origin || reduced.matches) openingAge = openingSeconds;
    if (openingAge < openingSeconds) {
      // On the way back up, wait for some of the local branch to enter the
      // visible area, so the animation does not play beneath the fixed header.
      if (!openingAge) {
        const rect = routeHost.getBoundingClientRect();
        const viewport = routeHost.ownerDocument.documentElement.clientHeight;
        const top = Math.max(0, headerHeight - rect.top);
        const bottom = Math.min(height, viewport - rect.top);
        const visible = points.some(p => heroBranch.has(p.id) && p.nearDistance >= 0 &&
          p.x+cropOffset.x >= 0 && p.x+cropOffset.x <= width &&
          p.y+cropOffset.y >= top && p.y+cropOffset.y <= bottom);
        if (visible) openingAge = dt;
      } else openingAge += dt;
    }
    const previous = opening;
    opening = openingAge < openingSeconds ? projectOpening(openingAge, origin, Math.min(width,height)) : null;
    if (!opening && !projectPulls.size) {
      if (previous) for (const el of labelLayer.children) el.style.translate = '';
      return;
    }
    // Pull only the displayed mark, after framing. The layout and the title's
    // rotation pivot stay intact, even when a drag goes beyond the canvas.
    const nodes = new Map(points.map(p => [p.id,p]));
    for (const [id, pull] of projectPulls) {
      const node = nodes.get(id);
      if (!node) { projectPulls.delete(id); continue; }
      const rest = opening ? opening.project(node.x,node.y) : node;
      if (gesture?.pull === pull) {
        pull.screenX = gesture.lastX + gesture.grabX - cropOffset.x - rest.x;
        pull.screenY = gesture.lastY + gesture.grabY - cropOffset.y - rest.y;
      } else {
        pull.elapsed += dt;
        if (reduced.matches || pull.elapsed >= returnSeconds) {
          projectPulls.delete(id);
          continue;
        }
        const t = pull.elapsed / returnSeconds;
        const keep = (1-t)**3 * (1+3*t);
        pull.screenX = pull.fromX * keep;
        pull.screenY = pull.fromY * keep;
      }
      // Decay the visible displacement so the expanding branch cannot
      // carry a released mark further away from the pointer.
      const at = opening?.unproject(rest.x + pull.screenX, rest.y + pull.screenY);
      pull.x = at ? at.x - node.x : pull.screenX;
      pull.y = at ? at.y - node.y : pull.screenY;
    }
    for (const button of labelLayer.querySelectorAll('.map-label-button')) {
      const el = button.parentElement, node = nodes.get(button.dataset.nodeId);
      const pull = projectPulls.get(node?.id);
      if (el.hidden || !node || (!opening && !pull)) { el.style.translate = ''; continue; }
      const x = node.x + (pull?.x ?? 0), y = node.y + (pull?.y ?? 0);
      const p = opening ? opening.project(x,y) : {x,y};
      el.style.translate = (p.x-node.x)+'px '+(p.y-node.y)+'px';
      if (opening) {
        const reveal = opening.opacity(node.x,node.y,true);
        el.style.opacity = Number(el.style.opacity) * reveal;
        if (reveal < .15) el.style.pointerEvents = 'none';
      }
    }
  }
  // Refit after drawing so marks and stems always use the same projection.
  // While the layout settles on resize, measure through the previous fit
  // instead of snapping the whole branch back to its unscaled size.
  function fitProject(points) {
    const branch = points.filter(p => heroBranch.has(p.id) && p.nearDistance >= 0);
    const project = branch.find(p => p.id === heroProject.id);
    if (!project || projectPulls.size || !width || height <= headerHeight + 88) return;
    const settling = branch.some(p => p.branchLayoutSettling);
    if (settling && !routeHost.hasAttribute('data-project-framed')) return;
    const xs = branch.map(p => p.x), ys = branch.map(p => p.y);
    const spanX = Math.max(1, (Math.max(...xs) - Math.min(...xs)) / structureX);
    const spanY = Math.max(1, (Math.max(...ys) - Math.min(...ys)) / structureY);
    // Reserve the same room for the fixed-size labels on either side.
    const available = height - headerHeight;
    const reach = entrance.fromMap ? available - 88 : available * (width > height ? .80 : .76);
    const maxScaleX = width * .78 / spanX;
    const spread = 1 + .85 * unit((width - 840) / 1200);
    // A long return stem can run out of room before the local branch.
    // Limit just the extra stretch, without shrinking the original layout.
    const root = points.find(p => p.kind === 'person' && p.nearDistance >= 0);
    const trunkSpan = root ? Math.abs(root.x - project.x) / structureX : 0;
    const trunkLimit = width * .70 / Math.max(1, trunkSpan);
    structureY = Math.min(1.65, maxScaleX, reach / spanY);
    structureX = Math.min(maxScaleX, structureY * spread, Math.max(structureY, trunkLimit));
    scene.setStructureScale(structureX, structureY);
    structureFitted = !settling;
    projectAnchor = undefined;
  }
  function landscapeAnchor(points, pivotX, midpoint) {
    const addedSpan = 1 - structureY / structureX;
    const base = width * 3 / 8;
    if (!addedSpan) return base;
    // Share the added span across the branch. If the end of the trunk
    // reaches an edge, use the spare room on the opposite side first.
    const x = base + (pivotX - midpoint) * addedSpan;
    const root = points.find(p => p.kind === 'person' && p.nearDistance >= 0);
    if (!root) return x;
    const dx = root.x - pivotX;
    const room = Math.min(width / 8, width * addedSpan);
    const inset = Math.min(48, room / 2);
    const fit = Math.max(inset, Math.min(width - inset, x + dx)) - dx;
    return Math.max(x - room, Math.min(x + room, fit));
  }
  function positionProject(points, dt) {
    // Once the reader explores another branch, give its native camera the view.
    const projectOpen = graph.previewId === heroSkill.id;
    if (projectOpen !== framingProject) {
      framingProject = projectOpen;
      projectAnchor = undefined;
      returningToProject = projectOpen;
    }
    if (projectOpen && !structureFitted && !routeHost.hasAttribute('data-project-framed')) {
      // The fan planner needs the existing labels before placing the work.
      if (!points.some(p => p.id === heroProject.id)) {
        labels.render(points, width, height, graph.focusedId, graph.previewId, cropOffset, heroProject.id, headerHeight);
      }
      return cropOffset;
    }
    const compact = projectOpen && entrance.fromMap;
    if (projectOpen && !projectAnchor) {
      // Fit the marks first. Caption planning then sees the same bounds as
      // the reader, including the space occupied by the floating toolbar.
      const branch = points.filter(p => heroBranch.has(p.id) && p.nearDistance >= 0);
      const xs = branch.map(p => p.x), ys = branch.map(p => p.y);
      const center = values => (Math.min(...values) + Math.max(...values)) / 2;
      const landscape = routeHost.ownerDocument.defaultView.matchMedia('(orientation: landscape)').matches;
      const project = branch.find(p => p.id === heroProject.id);
      const left = 32 - Math.min(...xs), right = width - 32 - Math.max(...xs);
      const x = landscape && project ? landscapeAnchor(points, project.x, center(xs)) - project.x : width / 2 - center(xs);
      cropOffset = {x:Math.max(left, Math.min(right,x)), y:(height + headerHeight)/2 - center(ys)};
    }
    labels.render(points, width, height, graph.focusedId, graph.previewId, cropOffset,
      projectOpen ? heroProject.id : null, projectOpen ? headerHeight : 0,
      projectOpen && structureFitted && !projectAnchor);
    if (framingProject) {
      const boxes = labels.visibleBounds();
      const title = boxes.find(box => box.id === heroProject.id);
      if (!title) return cropOffset;
      const titleX = title.x + title.w / 2, titleY = title.y + title.h / 2;
      if (compact && !projectAnchor) {
        projectAnchor = {x:titleX + cropOffset.x, y:titleY + cropOffset.y};
      } else if (!projectAnchor) {
        let left = title.x, right = title.x + title.w;
        let top = title.y, bottom = title.y + title.h;
        for (const box of boxes) if (heroBranch.has(box.id)) {
          left = Math.min(left, box.x);
          right = Math.max(right, box.x + box.w);
          top = Math.min(top, box.y);
          bottom = Math.max(bottom, box.y + box.h);
        }
        for (const point of points) if (heroBranch.has(point.id) && point.nearDistance >= 0) {
          const halfWidth = point.r * Math.min(1, point.aspect || 1);
          left = Math.min(left, point.x - halfWidth);
          right = Math.max(right, point.x + halfWidth);
          const halfHeight = point.r * Math.min(1, 1/(point.aspect || 1));
          top = Math.min(top, point.y - halfHeight);
          bottom = Math.max(bottom, point.y + halfHeight);
        }
        // Balance the opening composition once, then rotate about the text
        // without letting the surrounding branch drag its pivot up and down.
        const landscape = routeHost.ownerDocument.defaultView.matchMedia('(orientation: landscape)').matches;
        const anchorX = landscape ? landscapeAnchor(points, titleX, (left+right)/2) : width / 2 + titleX - (left+right)/2;
        const centerY = headerHeight + (height-headerHeight) * .52;
        projectAnchor = {x:anchorX, y:centerY + titleY - (top+bottom)/2};
      }
      // A caption can change sides after a resize. Keep its pivot fixed
      // unless the new attachment would crop the work or the title.
      const project = points.find(p => p.id === heroProject.id);
      if (project && structureFitted && !gesture && !projectPulls.size) {
        const dx = project.x-titleX, dy = project.y-titleY;
        const rx = project.r*Math.min(1,project.aspect || 1) + 3;
        const ry = project.r*Math.min(1,1/(project.aspect || 1)) + 3;
        // Match the label layer's edge inset when the whole camera
        // carries a long title up to the side of a narrow view.
        const halfWidth = Math.min(width/2, title.w/2 + 8);
        const halfHeight = Math.min((height-headerHeight)/2, title.h/2 + 8);
        const left = Math.max(halfWidth,rx-dx), right = Math.max(halfWidth,rx+dx);
        const top = Math.max(halfHeight,ry-dy), bottom = Math.max(halfHeight,ry+dy);
        projectAnchor.x = Math.max(left,Math.min(width-right,projectAnchor.x));
        projectAnchor.y = Math.max(headerHeight+top,Math.min(height-bottom,projectAnchor.y));
      }
      const x = projectAnchor.x-titleX, y = projectAnchor.y-titleY;
      const keep = returningToProject && !reduced.matches ? Math.exp(-dt * 10) : 0;
      cropOffset = {x:x+(cropOffset.x-x)*keep, y:y+(cropOffset.y-y)*keep};
      if (Math.hypot(cropOffset.x-x, cropOffset.y-y) < 1) returningToProject = false;
    } else {
      const keep = reduced.matches ? 0 : Math.exp(-dt * 10);
      cropOffset = {x:cropOffset.x*keep, y:cropOffset.y*keep};
    }
    labelLayer.style.transform = `translate(${cropOffset.x}px, ${cropOffset.y}px)`;
    if (structureFitted && !routeHost.hasAttribute('data-project-framed')) {
      routeHost.setAttribute('data-project-framed', '');
      motion();
    }
    unfoldProject(points, dt);
    return opening || projectPulls.size ? {...cropOffset, opening, pulls:projectPulls} : cropOffset;
  }
  function animate(time) {
    const dt = lastTime == null ? 1 / 60 : Math.min(0.05, (time - lastTime) / 1000);
    lastTime = time;
    if (!layoutReady && !heroProject && graph.focusedId && !graph.prepareOverview()) {
      frameId = requestAnimationFrame(animate);
      return;
    }
    const frame = graph.frame(dt, inputMethod !== 'touch');
    if (!reduced.matches && (!heroProject || structureFitted)) {
      frame.branchMotion = branches;
      frame.pivotId = flight.id ?? heroProject?.id ?? graph.previewId ?? graph.focusedId;
      frame.heldId = gesture?.target?.proxyId ?? gesture?.target?.id;
      frame.projectPulls = projectPulls;
      frame.scrollY = heroProject || flight.id ? window.parent.scrollY : 0;
      frame.wheelTravel = wheelTravel;
    }
    wheelTravel = 0;
    if (flight.active) {
      const muted=new Set();
      frame.readingBlend=flight.blend;
      for (const [at,n] of frame.nodes.entries()) if (n.kind==='project' && n.label) {
        if (n.id===flight.selected) {
          n.label.hovered=false;
          const t=flight.depth?.collapse ?? 0;
          if (t>0) {
            // Run the map's own square-to-photograph material backwards,
            // including the outline and aspect ratio, right on the stem.
            n.r+=(4-n.r)*t;
            n.photoReveal=1-t;
            n.ringWeight=0;
            const j=at*16;
            frame.packed.nodes[j+3]=5+(1-t);
            frame.packed.nodes.set(n.green ? restingBranchGreen : restingBranchBlue,j+4);
          }
        }
        else {
          muted.add(at);
          const keep=1-flight.collapsed;
          n.label.opacity*=keep;
          frame.packed.nodes[at*16+7]*=keep;
          frame.packed.nodes[at*16+13]*=keep;
          n.interactive=keep>.5;
        }
      }
      for (const [i,e] of frame.edges.entries()) if (muted.has(e.targetIndex)||muted.has(e.sourceIndex)) {
        frame.packed.edges[20*i+11]*=1-flight.collapsed;
        frame.packed.edges[20*i+15]*=1-flight.collapsed;
      }
    }
    const follow = flight.active ? p => cropOffset=flight.project(p,dt,width,height)
      : heroProject ? p => positionProject(p, dt) : undefined;
    const points = scene.paint(frame, dt, hovered, follow);
    if (!heroProject && follow) flight.write(points,width,height,frame.focusedId,graph.previewId);
    else if (!heroProject) labels.render(points, width, height, frame.focusedId, graph.previewId);
    else if (framingProject && !structureFitted) fitProject(points);
    layoutReady = true;
    // Use the same fitted tips and label bounds as a click on a visible skill.
    if (pendingSkill && frame.focusArrived && graph.hasSkillLayout(pendingSkill)) {
      preview(pendingSkill);
      if (flight.id || !hovered) hover(null);
    }
    frameId = requestAnimationFrame(animate);
  }
  function clearHeroPointer() {
    graph.stirHero(null);
    scene.setPointer(null);
    labels.pointLink(null);
    canvas.style.cursor = 'default';
  }
  function syncAnimation() {
    cancelAnimationFrame(frameId);
    lastTime = undefined;
    branches.reset();
    wheelTravel = 0;
    const running = inView && !document.hidden;
    if (heroProject) host.dataset.renderState = running ? 'running' : 'paused';
    if (running) frameId = requestAnimationFrame(animate);
    else if (heroProject) {
      if (gesture) finishGesture(true);
      clearHeroPointer();
    }
  }
  syncAnimation();
  document.addEventListener('visibilitychange', syncAnimation);

  const touches = new Map();
  let pinchDistance = null, pinchMoved = false, suppressPointerClick = false;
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
    gesture = {pointer:event.pointerId, input:event.pointerType, x, y, lastX:x, lastY:y, target, moved:false,
      startedAt:event.timeStamp};
    if (heroProject && target && target.x != null) {
      const mark = opening ? opening.project(target.x, target.y) : target;
      gesture.grabX = mark.x + cropOffset.x - x;
      gesture.grabY = mark.y + cropOffset.y - y;
    }
    canvas.setPointerCapture(event.pointerId);
    if (!heroProject && event.pointerType === 'touch' && target?.kind === 'project') hover(target.id);
  }
  function heroDestination(target) {
    if (!target || target.x == null || (opening && opening.opacity(target.x,target.y)<.15)) return;
    return heroLinks.get(target.id);
  }
  // Capture on the host so a pinch can start on either a label or the canvas.
  host.addEventListener('pointerdown', e => {
    scene.brushAt(null);
    if (!touches.size) suppressPointerClick = false;
    // A drag can begin on the name as well as the square. Use the same
    // gesture for both, leaving keyboard and modified link clicks native.
    const link = heroProject && e.target.closest('a[data-node-id]');
    if (link && !touches.size && !gesture && e.button===0 &&
        !e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey) {
      const mark = scene.markFor(link.dataset.nodeId);
      if (mark) {
        if (e.pointerType==='touch') touches.set(e.pointerId,{x:e.clientX,y:e.clientY});
        startGesture(e,e.clientX,e.clientY,mark);
        suppressPointerClick = true;
        consume(e);
        return;
      }
    }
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
        suppressPointerClick = true;
        consume(e);
      }
      return;
    }
    if (gesture) finishGesture(true);
    suppressPointerClick = true;
    if (pinchDistance === null) pinchMoved = false;
    pinchDistance = fingerDistance();
    hover(null);
    graph.pointer(null);
    scene.setPointer(null);
    for (const id of touches.keys()) host.setPointerCapture(id);
    consume(e);
  }, {capture:true, passive:false});
  host.addEventListener('pointermove', e => {
    // A mouse can take over after a tap on a hybrid device.
    if (inputMethod === 'touch' && e.pointerType === 'mouse') inputMethod = 'mouse';
    if (!touches.has(e.pointerId)) return;
    touches.set(e.pointerId, {x:e.clientX, y:e.clientY});
    if (pinchDistance === null) return;
    const distance = fingerDistance();
    if (distance > 0 && pinchDistance > 0 && distance !== pinchDistance) {
      if (!pinchMoved) beginViewChange();
      pinchMoved = true;
      zoomBy(Math.log(distance / pinchDistance));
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
    if (suppressPointerClick && e.detail) consume(e);
  }, true);
  host.addEventListener('wheel', e => {
    const units = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? height : 1;
    if (!e.ctrlKey) {
      // Home has no scrolling document. Let its branches follow the wheel
      // without consuming the wheel or changing the camera's zoom.
      if (!heroProject && !flight.id && !reduced.matches && !gesture) wheelTravel += e.deltaY * units;
      return;
    }
    e.preventDefault();
    if (!e.deltaY) return;
    beginViewChange();
    zoomBy(-e.deltaY * units * .01);
  }, {passive:false});

  host.addEventListener('pointermove', e => {
    const bounds = host.getBoundingClientRect();
    // The particle field fills the canvas even when the project is framed off-center.
    graph.stirHero(e.clientX - bounds.left, e.clientY - bounds.top, e.timeStamp, e.pointerType);
    if (heroProject && !gesture && e.pointerType !== 'touch') {
      const point = mapPoint(e.clientX-bounds.left,e.clientY-bounds.top);
      const mark = scene.pick(point.x,point.y);
      const link = e.target.closest('a[data-node-id]');
      const href = heroDestination(mark);
      labels.pointLink(link?.dataset.nodeId ?? (href ? mark.id : null));
      canvas.style.cursor = href ? 'pointer' : 'default';
    }
  }, {passive: true});
  canvas.addEventListener('pointerdown', e => {
    if (e.button !== 0 || gesture) return;
    // Keep the stationary pointer attached to the item that revealed its label,
    // even if parallax carries the tiny mark away before the click.
    // A moving cross-link highlights its local project, but navigates to the far end.
    const hit = canvasHit?.node;
    const samePointer = e.pointerType === 'mouse' && hit &&
      hovered === (hit.kind === 'skill-wire' ? hit.projectId : hit.id) &&
      Math.hypot(e.offsetX - canvasHit.x, e.offsetY - canvasHit.y) < 1;
    const point = mapPoint(e.offsetX, e.offsetY);
    const target = samePointer ? hit : scene.pick(point.x, point.y, e.pointerType !== 'mouse');
    startGesture(e, e.offsetX, e.offsetY, target);
  });
  // WebKit can deliver moves and releases to the original label even
  // after the canvas takes pointer capture. Listen on their common host.
  const gestureSurface = heroProject ? host : canvas;
  gestureSurface.addEventListener('pointermove', e => {
    if (e.target !== canvas && !gesture) return;
    const x = heroProject ? e.clientX : e.offsetX, y = heroProject ? e.clientY : e.offsetY;
    const point = mapPoint(x,y);
    if (gesture) {
      if (gesture.pointer !== e.pointerId) return;
      // Leave a one-finger vertical swipe entirely to the surrounding page,
      // including the few moves that arrive before native pointercancel.
      if ((heroProject || flight.id) && gesture.input === 'touch' && !gesture.moved) {
        const dx = Math.abs(x-gesture.x), dy = Math.abs(y-gesture.y);
        if (dy > 4 && dy >= dx) gesture.scrolling = true;
        if (gesture.scrolling) return;
      }
      const dragThreshold = gesture.input === 'touch' ? 9 : 4;
      if (!gesture.moved && Math.hypot(x - gesture.x, y - gesture.y) > dragThreshold) {
        gesture.moved = true;
        const n = gesture.target;
        gesture.orbiting = !n || ['return','preview-stem','skill-wire','project-hint'].includes(n.kind);
        if (gesture.orbiting) {
          if (!heroProject) beginViewChange();
        } else if (heroProject) {
          scene.beginInteraction();
          gesture.pull = projectPulls.get(n.id) ?? {screenX:0, screenY:0};
          projectPulls.set(n.id, gesture.pull);
        } else {
          scene.beginInteraction();
          const id = n.proxyId ?? n.id;
          const start = mapPoint(gesture.x, gesture.y);
          gesture.anchor = scene.dragPoint(id, start.x, start.y);
          if (gesture.anchor) graph.beginDrag(id, n.homeX, n.homeY);
          hover(null);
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
    // The overview root can respond to hover without becoming a navigation target.
    const overRoot = !hit && !graph.focusedId && labels.containsPoint(portfolio.rootId,point.x,point.y);
    hover(overRoot ? portfolio.rootId : hit?.id ?? null, hit);
    if (!hit && !overRoot && e.pointerType === 'mouse' && !e.buttons) scene.brushAt(point.x,point.y);
    else scene.brushAt(null);
  });
  canvas.addEventListener('pointerleave', () => scene.brushAt(null));
  function finishGesture(cancelled, endedAt) {
    const {target, moved, orbiting, anchor, pull, scrolling, input, startedAt} = gesture;
    gesture = null;
    if (scrolling) return;
    // Only a completed tap leaves the article. The current work is the
    // end of the trail and has no destination, just like its toolbar title.
    if (heroProject) {
      if (moved) scene.setPointer(null);
      if (orbiting) scene.resetOrbit();
      if (pull) {
        pull.fromX = pull.screenX;
        pull.fromY = pull.screenY;
        pull.elapsed = 0;
        scene.endInteraction();
      }
      canvas.style.cursor = 'default';
      labels.pointLink(null);
      const href = !moved && !cancelled && heroDestination(target);
      if (href) {
        if (routeHost.openPage) routeHost.openPage(href);
        else window.parent.location.assign(href);
      }
      return;
    }
    if (orbiting) {
      canvas.style.cursor = 'default';
      return;
    }
    if (moved && target) {
      if (anchor) graph.endDrag(cancelled);
      scene.endInteraction();
    }
    const heldPreview = input === 'touch' && target?.kind === 'project' && endedAt - startedAt >= 420;
    if (moved || cancelled || heldPreview) hover(null);
    else if (flight.id) select(target?.id,input);
    else if (target?.kind === 'skill-wire') followWire(target);
    else if (target?.kind !== 'preview-stem') select(target?.id ?? null, input, target?.proxyId);
  }
  gestureSurface.addEventListener('pointerup', e => {
    if (gesture?.pointer === e.pointerId) finishGesture(false, e.timeStamp);
  });
  gestureSurface.addEventListener('pointercancel', e => {
    if (gesture?.pointer === e.pointerId) finishGesture(true);
  });
  canvas.addEventListener('lostpointercapture', e => {
    if (gesture?.pointer === e.pointerId) finishGesture(true);
  });
  host.addEventListener('pointerleave', e => {
    graph.stirHero(null);
    if (!gesture && e.pointerType !== 'touch') {
      scene.setPointer(null);
      if (heroProject) labels.pointLink(null);
      else { hover(null); graph.pointer(null); }
    }
  });
  window.addEventListener('keydown', e => {
    if (e.key === 'Escape' && !document.querySelector('dialog[open]')) {
      if (gesture) {
        const pointer = gesture.pointer;
        finishGesture(true);
        if (canvas.hasPointerCapture(pointer)) canvas.releasePointerCapture(pointer);
      }
      if (flight.id) return routeHost.portfolioMapNavigation.onReturn?.(graph.previewId);
      if (heroProject) return;
      if (selectedSkill()) {
        const owner = selectedSkill();
        closePreview();
        routeChanged();
        hover(null);
        labels.focusNode(owner);
      } else goBack();
    }
  });
  if (routeHost) {
    // A same-origin host can restore the existing map and observe navigation.
    routeHost.portfolioMapNavigation = {
      nodes: portfolio.nodes,
      resetView,
      enterProject(slug,depth,animated) {
        const project=portfolio.nodes.find(n=>n.slug===slug && n.kind==='project');
        if (!project) return;
        flight.enter(project,depth,animated);
        if (graph.previewId===project.parentId) hover(null);
        this.setVisible(true);
      },
      leaveProject() {
        flight.leave();
        hover(null);
        this.setVisible(true);
      },
      setVisible(value) {
        if (inView===value) return;
        inView=value;
        syncAnimation();
      },
      get direction() { return graph.focusedId; },
      get skill() { return selectedSkill(); },
      restore(direction, skill) {
        if (returnFan && returnFan.skill !== skill) returnFan = null;
        if (direction === graph.focusedId && skill === selectedSkill()) return;
        closePreview();
        if (direction !== graph.focusedId) {
          if (direction) {
            // A late route can arrive after the first overview paint.
            layoutReady = false;
            graph.select(direction);
          } else graph.back();
          graph.pointer(null);
          scene.setPointer(null);
          scene.resetDolly();
        }
        if (skill && heroProject) preview(skill);
        else pendingSkill = skill;
        hover(null);
      }
    };
    if (heroProject) {
      const heroOrbitSpeed = .2;
      scene.setFocusedIdleSpeed(heroOrbitSpeed);
      graph.setOrbitSpeedScale(heroOrbitSpeed);
      graph.setReducedMotion(true);
      scene.setReducedMotion(true);
      routeHost.portfolioMapNavigation.restore(heroSkill.parentId, heroSkill.id);
      hover(heroProject.id);
      routeHost.projectHero = {
        clearPointer: clearHeroPointer,
        setActive(value, outside = !value) {
          if (outside) {
            openingAge = 0;
            routeHost.removeAttribute('data-project-framed');
          }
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
