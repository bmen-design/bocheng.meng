import {GraphController, getExponentialGraphPayload, activeBranchGreen} from './vendor/graph-runtime.js?v=8226f2fd';
import {createInlineBranch, portfolioInk} from './inline-branch.js?v=73016c30';
import {portfolio} from './data/portfolio.js';

const NODE = 16, EDGE = 20;
const tagImageScale = 4;
const skillDotRadius = 2, skillHoverRadius = 6;
const sectionRingAlpha = .75;
const directionDecorationAlpha = .6;
const projectContextOpacity = .6;
const twoToneBackgroundClusters = new Set([
  'section:345422790841', // Agentic
  'section:507857207481'  // Sidekick
]);
// The native controller uses slot 0 for a small mark with its own hover
// behaviour. Both filled mark sizes have a square silhouette on this map.
const shapes = ['square','square','ring','image'];
const ink = (values, offset) => `color(display-p3 ${values[offset]} ${values[offset+1]} ${values[offset+2]})`;
const mix = (a,b,t) => a+(b-a)*t;

// Share a hover weight across the segments of each authored relation. The
// renderer uses each segment's camera depth to turn this weight into opacity.
function createHoverContext(entities, children, owners, showsProjectLink) {
  const items = [null,...entities.values(),...portfolio.edges];
  const fades = new Map(items.map(item => [item,{from:0,to:0,weight:0}]));
  // An unnamed tip on a portfolio direction still belongs to the interactive flower.
  const decorativeMarks = new Set();
  for (const [id,owner] of owners) {
    if (!entities.has(id) && !entities.has(owner)) decorativeMarks.add(id);
  }
  let lastTarget = null, lastDirection = null, progress = 1;

  return function apply(frame,target,direction,dt,duration,overview,highlights) {
    if (target !== lastTarget || (target && direction !== lastDirection)) {
      const lit = new Set([target,entities.get(portfolio.rootId),entities.get(direction),
        children.get(portfolio.rootId)?.get(direction)]);
      if (target?.id) {
        for (const edge of portfolio.edges) {
          if (edge.source !== target.id && edge.target !== target.id) continue;
          if (target.kind === 'project' && !showsProjectLink(edge.source,direction)) continue;
          lit.add(edge);
          lit.add(entities.get(edge.source));
          lit.add(entities.get(edge.target));
        }
      } else if (target) {
        // Pointing at a straight link singles out that link and its two ends.
        lit.add(entities.get(target.source));
        lit.add(entities.get(target.target));
      }
      for (const [item,fade] of fades) {
        fade.from = fade.weight;
        fade.to = target && !lit.has(item) ? 1 : 0;
      }
      lastTarget=target; lastDirection=direction; progress=0;
    }
    if (!target && progress === 1 && overview === 0) return;
    if (progress < 1) {
      progress = duration > 0 ? Math.min(1,progress+dt/duration) : 1;
      const t = progress*progress*(3-2*progress);
      for (const fade of fades.values()) fade.weight=mix(fade.from,fade.to,t);
    }
    // Hand the overview fade over to the skill/project hover mask, so an
    // unrelated branch never receives the distance fade twice.
    const resting=overview*(1-fades.get(null).weight);
    const rootHighlight=resting ? Math.min(1,[...children.get(portfolio.rootId).keys()]
      .reduce((sum,id)=>sum+(highlights.get(id)??0),0)) : 0;
    function setWeights(item,id,relation) {
      const highlight=id===portfolio.rootId ? rootHighlight : highlights.get(owners.get(id))??0;
      item.backgroundWeight=fades.get(relation ?? null).weight;
      item.overviewWeight=resting*(1-highlight);
      item.decorativeOverview=decorativeMarks.has(id) ? overview : 0;
    }
    for (const node of frame.nodes) {
      if (node.workId && node.branchParent) {
        setWeights(node,node.branchParent,children.get(node.branchParent)?.get(node.workId));
      } else setWeights(node,node.id,entities.get(node.id));
    }
    for (const edge of frame.edges) {
      const target=frame.nodes[edge.targetIndex]?.workId ?? edge.target;
      const relation=children.get(edge.source)?.get(target);
      setWeights(edge,edge.source===portfolio.rootId ? edge.target : edge.source,relation);
    }
  };
}

export function createGraph(data, config, width, height, getHintView, getBranchGeometry, {clickToExpandSkills = false, projectHero = false} = {}) {
  const coarsePointer = matchMedia('(pointer: coarse)');
  function layoutViewport(w,h) {
    // Give the simulation breathing room across the short axis. Its origin
    // stays at the centre of the real canvas for input, thumbnails and wires.
    const short = Math.min(w,h);
    const phone = short < 600 && (w < 600 || coarsePointer.matches);
    const extent = phone ? Math.min(600,Math.max(w,h)*.84) : short;
    const worldWidth = Math.max(w,extent), worldHeight = Math.max(h,extent);
    return {left:(w-worldWidth)/2,top:(h-worldHeight)/2,width:worldWidth,height:worldHeight};
  }
  let viewport = layoutViewport(width,height);
  const entities = new Map(portfolio.nodes.map(n => [n.id,n]));
  const children = new Map();
  for (const edge of portfolio.edges) {
    const {source,target} = edge;
    if (!children.has(source)) children.set(source,new Map());
    children.get(source).set(target,edge);
  }
  const images = [...new Set(portfolio.nodes.map(n => n.thumb).filter(Boolean))];
  const slots = new Map(images.map((url,i) => [url,i]));
  // The native map supplies the flower hierarchy. Projects supply all skill
  // relations, so omit the demo's product assignments before it infers peers.
  const hierarchy = {...data,edges:data.edges.filter(edge => edge.type === 'contains')};
  const payload = getExponentialGraphPayload(hierarchy,config.thumbnails);
  if (config.merch) {
    payload.nodes.push({id:'merch',role:'update',handle:'merch',label:'',prominence:'normal',shape:'image',thumbnailUrl:config.merch.posterUrl});
    payload.hubIds = ['merch'];
  }
  for (const node of payload.nodes) {
    const parent = node.primarySectionId;
    if (twoToneBackgroundClusters.has(parent) && !entities.has(parent) && !entities.has(node.id)) {
      node.mixDecorativeInk = true;
    }
    if (node.shape === 'image' && !entities.get(node.id)?.thumb) node.homeDotRadius = 2;
  }
  const index = new Map(payload.nodes.map((n,i) => [n.id,i]));
  const owners = new Map(payload.nodes.map(n => [n.id,n.primarySectionId ?? n.id]));
  const directionTips = new Set(payload.nodes
    .filter(n => !entities.has(n.id) && entities.get(n.primarySectionId)?.kind === 'direction')
    .map(n => n.id));
  const controller = new GraphController(payload,viewport);
  const nativeOrbitSpeed = controller.simulation.settings.orbitSpeed;
  function resize(w,h) {
    width=w; height=h;
    viewport=layoutViewport(w,h);
    controller.simulation.frameBounded = viewport.width===w && viewport.height===h;
    controller.simulation.readingMarks = undefined;
    controller.resize(w,h,viewport);
  }
  resize(width,height);
  controller.configure({
    // Use the third flower's violet-blue hue for the opaque blue stems and their travelling light.
    sectionInk1:'color(display-p3 .4199 .5707 .9855)',
    tetherStartColor:'color(display-p3 .2187 .2992 .9102 / .5)',
    imageStrokeColor:'color(display-p3 .0063 .0167 .0937 / .4)',
    sectionRingColor:`color(display-p3 1 1 1 / ${sectionRingAlpha})`,
    glowStrength:.55
  });
  // The original home simulation owns every flower, including its stable
  // petal angles, moving packets and depth. Navigation never replaces it.
  const directions = portfolio.nodes.filter(n => n.kind === 'direction');
  // Each skill uses the same ordered works for its preview dots and its photos.
  const skillBranches = new Map(directions.map(({id:direction}) => {
    const specs = new Map();
    for (const id of children.get(direction).keys()) {
      const neighbors = Array.from(children.get(id) ?? [], ([target,edge]) => ({
        ...entities.get(target),shape:'image',relation:edge.kind
      }));
      const priority = n => n.defaultTagId === id ? 0 : n.relation === 'primary' ? 1 : 2;
      neighbors.sort((a,b) => priority(a)-priority(b));
      neighbors.forEach((item,rank)=>{item.fanRank=rank;});
      specs.set(id,{id,neighbors});
    }
    return [direction,specs];
  }));
  controller.ambientSectionIndices = directions.map(n => index.get(n.id));
  const readingMarks = new Map(directions.map(({id}) =>
    [id,[index.get(id),...Array.from(children.get(id)?.keys() ?? [],tag => index.get(tag))]]
  ));
  const fine = globalThis.matchMedia?.('(hover: hover) and (pointer: fine)');
  const weights = new Map(), highlights = new Map(), wireHighlights = new Map(), branches = new Map();
  const showsProjectLink = (tagId,direction) => !projectHero || entities.get(tagId)?.parentId === direction;
  const inline = createInlineBranch(showsProjectLink);
  const applyHoverContext = createHoverContext(entities,children,owners,showsProjectLink);
  let focusedId = null, previewId = null, hoveredId = null, homeTagId = null, reduced = false, dragTarget, lastMouse;
  let hoveredWire = null, detailTarget = null;
  let nodeBuf = new Float32Array(), edgeBuf = new Float32Array();

  function previewTag(id,layoutView) {
    const spec = skillBranches.get(focusedId)?.get(id);
    if (!spec) return false;
    if (previewId === id) return true;
    branches.clear();
    branches.set(id,{...spec,layoutView:layoutView && (()=>layoutView(spec.neighbors))});
    previewId = id;
    return true;
  }
  function closePreview() {
    branches.clear(); previewId = null; hoveredWire = detailTarget = null; wireHighlights.clear();
  }
  function select(id) {
    if (entities.get(id)?.kind !== 'direction') return false;
    if (focusedId !== id) closePreview();
    focusedId = id;
    homeTagId = hoveredId = hoveredWire = detailTarget = null;
    controller.hover(-1);
    controller.simulation.setPointer(null);
    return true;
  }
  function back() {
    closePreview(); focusedId = hoveredId = homeTagId = null;
    controller.hover(-1);
    controller.simulation.setPointer(null);
  }
  function smooth(weights,id,dt,rate) {
    if (id && !weights.has(id)) weights.set(id,0);
    let sum = 0;
    for (const [key,old] of weights) {
      const goal = Number(key === id);
      const value = reduced ? goal : mix(old,goal,1-Math.exp(-dt*rate));
      if (!goal && value < .001) weights.delete(key);
      else { weights.set(key,value); sum += value; }
    }
    return Math.min(1,sum);
  }

  function frame(dt = 1/60) {
    dt = Math.min(.05,Math.max(0,dt));
    controller.heroGlyphs = fine?.matches ?? false;
    controller.ambientSections = !focusedId && !hoveredId;
    const phoneFraming=viewport.width>width || viewport.height>height;
    controller.simulation.readingMarks = phoneFraming && focusedId ? readingMarks.get(focusedId) : undefined;
    controller.step(dt);
    const native = controller.build(), nodes = [], edges = [], links = [];
    const amount = smooth(weights,focusedId,dt,6.3);
    smooth(highlights,hoveredWire ? null : homeTagId ?? hoveredId,dt,12);
    smooth(wireHighlights,hoveredWire,dt,14);
    const linkedMarks = new Map();
    const lightMark = (id,weight) => linkedMarks.set(id,Math.max(linkedMarks.get(id)??0,weight));
    for (const [id,weight] of highlights) {
      const project = entities.get(id);
      if (project?.kind !== 'project' || !previewId) continue;
      for (const tag of [...project.primary,...project.secondary]) {
        if (showsProjectLink(tag,focusedId)) lightMark(tag,weight);
      }
    }
    for (const [wire,weight] of wireHighlights) {
      lightMark(wire.source,weight);
      lightMark(wire.target,weight);
    }
    if (nodeBuf.length < native.nodes.length) nodeBuf = new Float32Array(native.nodes.length);
    if (edgeBuf.length < native.edges.length) edgeBuf = new Float32Array(native.edges.length);
    nodeBuf.set(native.nodes.subarray(0,native.nodeCount*NODE));
    const contextOpacity = id => id === portfolio.rootId ? 1 : 1-.83*amount+.83*(weights.get(owners.get(id))??0);
    const lengths = controller.simulation.warmState.context.lengths;
    const rings = controller.relations.rings, childRings = controller.relations.sectionRings;
    const ambientSlot = controller.relations.ambientSection;
    const ambientId = !focusedId && !hoveredId && rings[ambientSlot] > .05 ? payload.nodes[ambientSlot]?.id : null;
    for (let i=0;i<native.nodeCount;i++) {
      const j=i*NODE, id=native.nodeIds[i], meta=entities.get(id), kind=meta?.kind ?? 'decoration';
      const baseR=nodeBuf[j+2], alpha=nodeBuf[j+7], parentWeight=weights.get(meta?.parentId)??0;
      const home=1-amount, focusWeight=weights.get(id)??0;
      const linked = linkedMarks.get(id)??0;
      let relatedOpacity = 1;
      if (projectHero) {
        if (kind === 'person') relatedOpacity = projectContextOpacity;
        else if (kind === 'tag' && id !== previewId) relatedOpacity = mix(1,projectContextOpacity,linked);
      }
      let radius=baseR, shape=nodeBuf[j+3];
      const closedSkill = clickToExpandSkills && kind === 'tag' && meta.parentId === focusedId && id !== previewId;
      const skillHover = closedSkill ? (highlights.get(id) ?? 0) : 0;
      const isThumb=!closedSkill && meta?.thumb && slots.has(meta.thumb);
      const slot=index.get(id);
      const restRadius=isThumb ? controller.simulation.radius[slot]*tagImageScale : undefined;
      // The native ring fades the dot's fill. An image uses that state for
      // its outline, while its pixels keep the ordinary reveal/context alpha.
      const ring = isThumb && (shape===0 || shape===2) ? childRings[i] : 0;
      const imageAlpha = alpha / mix(1,sectionRingAlpha,ring);
      const opacity = imageAlpha*Math.max(contextOpacity(id),.62*linked)*relatedOpacity;
      if (isThumb) {
        // Mapped thumbnails inherit the entrance scale, but the underlying dot's
        // hover ring only changes their border.
        radius=restRadius*Math.max(0,controller.intro.scale[slot]);
        shape=3;
      } else if (closedSkill) {
        radius=mix(skillDotRadius,skillHoverRadius,skillHover)*Math.max(0,controller.intro.scale[slot]);
        shape=1;
      }
      if (shape===0) shape=1;
      const interactive = kind === 'person' ? !!focusedId : kind === 'direction' ? !focusedId || id === focusedId
        : kind === 'tag' && meta.parentId === focusedId;
      const active = Math.max(highlights.get(id)??0, focusWeight, rings[i]??0, childRings[i]??0, .7*linked);
      const activeInk = native.nodeGreen[i] ? activeBranchGreen : portfolioInk;
      for (let k=0;k<3;k++) nodeBuf[j+4+k]=mix(nodeBuf[j+4+k],activeInk[k],active);
      nodeBuf[j+2]=radius; nodeBuf[j+3]=shape;
      nodeBuf[j+7]=directionTips.has(id) ? opacity*directionDecorationAlpha : opacity;
      nodeBuf[j+12]=isThumb?slots.get(meta.thumb):-1;
      nodeBuf[j+13]=isThumb?opacity*(.4+.6*active):0;
      nodeBuf[j+14]=isThumb?active:0;
      const count = children.get(id)?.size;
      const n={...meta,id,kind,count,title:meta?.title??'',x:nodeBuf[j],y:nodeBuf[j+1],r:radius,opacity,interactive,
        homeReach:lengths[slot]??0,shape:shapes[shape]??'square',shapeValue:shape,
        green:!!native.nodeGreen[i],color:ink(nodeBuf,j+4),imageStrokeOpacity:nodeBuf[j+13]};
      if (projectHero && kind === 'person') n.backingOpacity = opacity;
      if (!controller.intro.done && slot!=null) {
        n.introExtent=controller.intro.extent[slot];
        // Parentage is available before a delayed leaf paints its first edge.
        n.introParentIndex=index.get(payload.nodes[slot].primarySectionId);
      }
      if (kind === 'direction') n.focusRing = focusWeight;
      if (closedSkill) n.focusRing = skillHover;
      if (isThumb) n.restRadius = restRadius;
      if (!controller.intro.done && focusedId && !previewId && (id===focusedId || meta?.parentId===focusedId)) {
        // The native intro rotates and shortens each spoke on the way to its
        // simulation position. Only label planning needs the full-length spoke.
        const offset = slot*3;
        const positions = controller.simulation.positions, drawn = controller.intro.positions;
        n.entryRest = {x:n.x+positions[offset]-drawn[offset],y:n.y+positions[offset+1]-drawn[offset+1]};
      }
      const labelReveal = !focusedId && kind === 'direction'
        ? (controller.labelFrame.labels.find(label => label.id === id)?.alpha ?? 0) : alpha;
      const labelAlpha = relatedOpacity*labelReveal*(kind==='person' ? 1 : kind==='direction' ? Math.min(1,home+focusWeight) : kind==='tag' ? Math.max(parentWeight,linked) : 0);
      if (labelAlpha>.006) n.label={id,text:n.title,x:n.x,y:n.y,radius,alpha:labelAlpha,opacity:labelAlpha,
        style:kind,count,full:true,focusable:interactive,interactive,related:linked>.006,hovered:id===hoveredId && !homeTagId};
      nodes.push(n);
    }
    for(let i=0;i<native.edgeCount;i++){
      const from=i*EDGE, link=native.edgeLinks[i];
      const [source,target,t0,t1,ai,bi,x1,y1,x2,y2,kind,green]=link;
      const j=edges.length*EDGE;
      edgeBuf.set(native.edges.subarray(from,from+EDGE),j);
      const focus=weights.get(target)??0;
      const tether=source===portfolio.rootId && target===focusedId;
      const sourceWeight = highlights.get(source)??0, targetWeight = highlights.get(target)??0;
      const opacity=Math.min(contextOpacity(source),contextOpacity(target));
      // Flower spokes retain their native two-stop gradient and travelling light.
      const active=Math.max(source===portfolio.rootId?focus:sourceWeight,
        entities.has(source)&&entities.has(target)?targetWeight:0);
      const activeInk = green || source===portfolio.rootId && native.nodeGreen[bi] ? activeBranchGreen : portfolioInk;
      for (let k=0;k<3;k++){
        edgeBuf[j+8+k]=mix(edgeBuf[j+8+k],activeInk[k],active);
        edgeBuf[j+12+k]=mix(edgeBuf[j+12+k],activeInk[k],active);
      }
      edgeBuf[j+11]*=opacity;edgeBuf[j+15]*=opacity;
      if(source===portfolio.rootId && focus>0 && t0===0 && t1===1){
        edgeBuf[j+4]=edgeBuf[j+5]=mix(edgeBuf[j+4],1.35,focus);
        edgeBuf[j+11]=mix(edgeBuf[j+11],.64,focus);edgeBuf[j+15]=mix(edgeBuf[j+15],.84,focus);
      }
      links.push(link);
      edges.push({source,target,sourceIndex:ai,targetIndex:bi,sourceX:x1,sourceY:y1,targetX:x2,targetY:y2,
        t0,t1,kind,green,returnTether:tether,width:edgeBuf[j+4],endWidth:edgeBuf[j+5],continues:edgeBuf[j+6]===1,
        x1:edgeBuf[j],y1:edgeBuf[j+1],x2:edgeBuf[j+2],y2:edgeBuf[j+3]});
    }
    const packed={...native,nodes:nodeBuf,edges:edgeBuf,edgeLinks:links,edgeCount:edges.length};
    const base={nodes,edges,packed,images,focusedId,ambientId,phoneFraming,focusArrived:focusedId?(weights.get(focusedId)??0)>.94:true,previewId};
    const result = inline.apply(base,branches,width,height,dt,reduced,{
      hoveredId,hoveredWire,highlights,linkedMarks,getHintView,getBranchGeometry,
      hintBranches:skillBranches.get(focusedId),hintReveal:weights.get(focusedId)??0,
      wireWeight:(tag,project) => wireHighlights.get(children.get(tag)?.get(project)) ?? 0
    });
    // Project stems borrow native stroke templates during expansion. Dim the
    // decorative originals only after those templates have been copied.
    for (let i=0; i<edges.length; i++) {
      const edge=edges[i];
      if (edge.kind !== 'contains' || !directionTips.has(edge.target) || owners.get(edge.target) !== edge.source) continue;
      const j=i*EDGE;
      result.packed.edges[j+11] *= directionDecorationAlpha;
      result.packed.edges[j+15] *= directionDecorationAlpha;
    }
    applyHoverContext(result,detailTarget,focusedId ?? detailTarget?.parentId,dt,
      reduced ? 0 : controller.relations.settings.hoverFadeDuration,amount>.999 ? 0 : 1-amount,highlights);
    return result;
  }

  return {frame,select,back,previewTag,closePreview,beginViewChange:inline.beginViewChange,
    get focusedId(){return focusedId;},get previewId(){return previewId;},get hoveredId(){return hoveredId;},
    hover(id,proxyId,wireTagId,contextId=proxyId ?? id){
      const next = entities.get(id);
      hoveredId = next?.id ?? null;
      hoveredWire = previewId && next?.kind === 'project' ? children.get(wireTagId)?.get(id) ?? null : null;
      homeTagId = !focusedId && entities.get(proxyId)?.kind === 'tag' ? proxyId : null;
      const detail = entities.get(contextId);
      detailTarget = detail?.kind === 'tag' || detail?.kind === 'project' ? hoveredWire ?? detail : null;
      controller.hover(!focusedId && !homeTagId && next?.kind==='direction' ? index.get(id) : -1);
    },
    pointer(x,y){controller.simulation.setPointer(!focusedId && x!=null ? [x-width/2,y-height/2] : null);},
    beginDrag(id,x,y){
      if (inline.beginDrag(id,x,y)) { dragTarget=inline; return; }
      const slot=index.get(id);
      if (slot==null) return;
      dragTarget=controller.simulation;
      dragTarget.beginDrag(slot,x-width/2,y-height/2);
    },
    dragTo(x,y){if(dragTarget===inline) inline.dragTo(x,y);else dragTarget?.dragTo(x-width/2,y-height/2);},
    endDrag(cancelled=false){dragTarget?.endDrag(cancelled);dragTarget=null;},
    stirHero(x,y,time=performance.now(),type='mouse'){
      if (x==null || type!=='mouse') { lastMouse=null;return; }
      const elapsed=lastMouse?(time-lastMouse.time)/1000:Infinity;
      if (elapsed>0&&elapsed<.25)controller.stirHero(lastMouse,{x,y,time},elapsed);
      lastMouse={x,y,time};
    },
    resize(w,h){lastMouse=null;resize(w,h);},
    setReducedMotion(value){reduced=!!value;controller.reducedMotion=reduced;},
    setOrbitSpeedScale(scale){controller.simulation.configure({orbitSpeed:nativeOrbitSpeed*scale});},
    setRendererBackend(backend){controller.glyphLayers=backend==='webgpu';}
  };
}
