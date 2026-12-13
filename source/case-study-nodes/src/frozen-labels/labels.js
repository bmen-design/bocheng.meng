// Labels use the same projected mark as the canvas. The attached edge is
// chosen on first appearance and travels with that mark while it stays clear.
const clamp = (value,lo,hi) => Math.max(lo,Math.min(hi,value));

export function attachedLabelBox(x,y,rx,ry,w,h,side,alignment=.5,title=false) {
  const horizontal = side === 'left' || side === 'right';
  const left = horizontal ? x + (side === 'left' ? -rx-3-w : rx+3) : x-w*alignment;
  const top = horizontal ? y-h/2-(title ? 16 : 0) : y + (side === 'above' ? -ry-3-h : ry+3);
  return {x:left,y:top,w,h};
}

function attachedBox({node,entry,rx,ry},side,alignment=entry.alignment??.5,gap=entry.gap??0) {
  const title=node.kind==='direction' || node.kind==='person';
  const box=attachedLabelBox(node.x,node.y,rx,ry,entry.w,entry.h,side,alignment,title);
  if (side==='above') box.y-=gap;
  if (side==='below') box.y+=gap;
  return {...box,id:node.id,kind:node.kind,side,alignment,gap};
}

function intersection(a,b) {
  const w = Math.min(a.x+a.w,b.x+b.w)-Math.max(a.x,b.x);
  const h = Math.min(a.y+a.h,b.y+b.h)-Math.max(a.y,b.y);
  return Math.max(0,w)*Math.max(0,h);
}

function labelClearance(a,b) {
  // Leave room for the remaining movement of two nearby stems during entry.
  const padding = 10;
  const padded = {x:a.x-padding,y:a.y-padding,w:a.w+2*padding,h:a.h+2*padding};
  return intersection(a,b)*8+intersection(padded,b);
}

function fitAtEdge(start,size,anchor,extent) {
  const beyond = anchor-clamp(anchor,0,extent);
  return clamp(start-beyond,8,extent-8-size)+beyond;
}

function withFootprint(row,node) {
  const aspect = node.aspect || 1;
  return {...row,node,rx:Math.max(3,node.r*Math.min(1,aspect)),ry:Math.max(3,node.r*Math.min(1,1/aspect))};
}

// Match the original label fitter. Let the browser wrap the real type, then
// bring the background in to the longest line, including its count.
function fitCaption({wrap,button}) {
  wrap.style.width='';
  const range=document.createRange();
  range.selectNodeContents(button);
  const lines=new Map();
  for (const rect of range.getClientRects()) {
    if (!rect.width) continue;
    const top=Math.round(rect.top), line=lines.get(top);
    if (line) {
      line.left=Math.min(line.left,rect.left);
      line.right=Math.max(line.right,rect.right);
    } else lines.set(top,{left:rect.left,right:rect.right});
  }
  if (lines.size<2) return;
  const styled=getComputedStyle(button);
  const padding=parseFloat(styled.paddingLeft)+parseFloat(styled.paddingRight);
  const longest=Math.max(...Array.from(lines.values(),line=>line.right-line.left));
  const fit=Math.ceil(longest+padding);
  if (fit<wrap.getBoundingClientRect().width-1) wrap.style.width=fit+'px';
}

function fittedBox(row,side,width,height,alignment=row.entry.alignment??.5) {
  const box=attachedBox(row,side,alignment);
  box.x=fitAtEdge(box.x,box.w,row.node.x,width);
  box.y=fitAtEdge(box.y,box.h,row.node.y,height);
  return box;
}

function attachNewLabels(rows,width,height,refit,repair,unlabeledMarks=[],caseMap=false) {
  // Plan at the end of the camera flight, before the labels first appear.
  // The next frame only projects the chosen attachment on the moving mark.
  const layout = repair ? rows : rows.map(row => {
    const end = caseMap ? row.node.captionDestination : row.node.focusDestination;
    return end ? withFootprint(row,{...row.node,...end}) : row;
  });
  const view = {x:8,y:8,w:width-16,h:height-16};
  const marks = layout.filter(({node})=>node.kind!=='project' || node.interactive)
    .map(({node,rx,ry}) => ({x:node.x-rx,y:node.y-ry,w:2*rx,h:2*ry})).concat(unlabeledMarks);
  const reserved = [], fresh = [];
  for (const row of layout) {
    if (row.node.kind==='project' && !row.node.interactive) continue;
    if (repair ? !repair.has(row) : row.entry.side) {
      reserved.push(fittedBox(row,row.entry.side,width,height));
    } else fresh.push(row);
  }
  // Fit the real text boxes together, including the superscripts. Keep their
  // chosen sides throughout motion and only lay out a new fan when it opens.
  // The selected direction and its tags stay in place as project fans close.
  const core=fresh.filter(row=>!row.node.branchChild), works=fresh.filter(row=>row.node.branchChild);
  // A resized fan has a new silhouette. Its skill and project captions can
  // now choose their sides together, once, against the settled positions.
  for (const group of refit ? [[...core,...works]] : [core,works]) {
    let plans = [{cost:0,boxes:[]}];
    for (const row of group) {
      const inward = row.node.x>width/2 ? 'left' : 'right';
      const phoneSkill = width < 600 && row.node.kind==='tag';
      const owner=layout.find(other=>other.node.id===(phoneSkill ? row.node.parentId : row.node.branchParent));
      const first=owner ? (row.node.x>owner.node.x ? 'right' : 'left') : inward;
      const opposite=first==='left'?'right':'left';
      const sides=row.entry.focused ? ['above',first,opposite,'below'] : [first,opposite,'above','below'];
      const attachments = sides.map((side,i)=>({side,alignment:.5,penalty:i}));
      // On crowded branches a long name can stay on the same edge while its
      // first or last word sits over the thumbnail. Prefer centred placement.
      for (const side of ['above','below']) for (const alignment of [.12,.88]) {
        attachments.push({side,alignment,penalty:180});
      }
      // The larger overview title can span a whole cluster on a narrow
      // screen. Let it clear the outermost photo with the smallest extra gap.
      const homeTitle=repair && row.node.kind==='direction' && !row.entry.focused && !row.node.focusDestination;
      if (homeTitle) for (const gap of [8,16,24,36,48]) for (const side of ['above','below']) {
        for (const alignment of [.5,.12,.88]) attachments.push({side,alignment,gap,penalty:gap*2+(alignment===.5?5:12)});
      }
      const choices = attachments.map(({side,alignment,penalty,gap=0}) => {
        const box = attachedBox(row,side,alignment,gap);
        const outside = Math.max(0,box.w*box.h-intersection(box,view));
        box.x = fitAtEdge(box.x,box.w,row.node.x,width);
        box.y = fitAtEdge(box.y,box.h,row.node.y,height);
        const coveredMarks = marks.reduce((sum,m) => sum+intersection(box,m),0);
        const coveredLabels = reserved.reduce((sum,r) => sum+labelClearance(box,r),0);
        // Prefer the outside of a phone skill's stem so its caption has room
        // to follow the thumbnail as it drifts past the direction title.
        let inwardReach=0;
        if (phoneSkill && owner) {
          const dx=row.node.x-owner.node.x, dy=row.node.y-owner.node.y;
          const cx=box.x+box.w/2-row.node.x, cy=box.y+box.h/2-row.node.y;
          inwardReach=Math.max(0,-(dx*cx+dy*cy)/Math.max(1,Math.hypot(dx,dy)));
        }
        const change=repair && (side!==row.entry.side || alignment!==row.entry.alignment || gap!==(row.entry.gap??0)) ? 80 : 0;
        const photoClearance = coveredMarks*(homeTitle ? 12 : 3);
        return {box,cost:penalty+outside*(homeTitle ? .05 : 1)+photoClearance+coveredLabels+inwardReach*16+change};
      });
      plans = plans.flatMap(plan => choices.map(({box,cost}) => ({
        boxes:[...plan.boxes,box],
        cost:plan.cost+cost+plan.boxes.reduce((sum,r) => sum+labelClearance(box,r),0)
      }))).sort((a,b) => a.cost-b.cost).slice(0,32);
    }
    group.forEach((row,i) => {
      const {side,alignment,gap}=plans[0].boxes[i];
      row.entry.side=side;
      row.entry.alignment=alignment;
      row.entry.gap=gap;
    });
    reserved.push(...plans[0].boxes);
  }
}

// A settled camera can drift away from the destination used to plan a fan.
// Preserve every clear attachment and choose a new edge only for collisions
// in the actual projection. A stationary pointer keeps its label in place.
function clearObstructions(rows,width,height,unlabeledMarks,caseMap) {
  const shown=rows.filter(({node,label})=>node.x>=0 && node.x<=width && node.y>=0 && node.y<=height &&
    (label.opacity??1)*(node.depthOpacity??1)>.16 && (node.kind!=='project'||node.interactive));
  const affected=new Set();
  function measure(collect) {
    const boxes=shown.map(row=>{
      const box=fittedBox(row,row.entry.side,width,height);
      // Measure the invisible hit area as well as the chip during an orbit.
      if (!caseMap || !row.node.interactive) return box;
      return {x:box.x-4,y:box.y-4,w:box.w+8,h:box.h+8};
    });
    let cost=0;
    for (let i=0;i<shown.length;i++) {
      const row=shown[i], box=boxes[i];
      for (const mark of unlabeledMarks) {
        const obscured=intersection(box,mark);
        cost+=obscured;
        if (collect && obscured>4) affected.add(row);
      }
      for (let j=0;j<shown.length;j++) {
        if (j!==i) {
          const {node,rx,ry}=shown[j];
          const obscured=intersection(box,{x:node.x-rx,y:node.y-ry,w:2*rx,h:2*ry});
          cost+=obscured;
          if (collect && obscured>4) affected.add(row);
        }
        if (j>=i) continue;
        const overlap=intersection(box,boxes[j]);
        cost+=8*overlap;
        if (collect && overlap>4) { affected.add(row); affected.add(shown[j]); }
      }
    }
    return cost;
  }
  const priorCost=measure(true);
  if (affected.size>1 && matchMedia('(hover: hover)').matches) {
    for (const row of affected) if (row.entry.wrap.matches(':hover')) affected.delete(row);
  }
  if (!affected.size) return;
  const saved=Array.from(affected,({entry})=>[entry,entry.side,entry.alignment,entry.gap]);
  attachNewLabels(shown,width,height,true,affected,unlabeledMarks);
  if (measure(false)>=priorCost-3) for (const [entry,side,alignment,gap] of saved) {
    entry.side=side; entry.alignment=alignment; entry.gap=gap;
  }
}

export function createLabels(container, {onHover,onSelect,inputMethod,linkFor,immediate=false,caseMap=false}) {
  const layer = document.createElement('div');
  layer.className = 'map-label-layer';
  container.append(layer);
  const entries = new Map();
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  let fontRevision=0;
  document.fonts.addEventListener('loadingdone',()=>{fontRevision++;});
  let lastTime, restoreFocus, previousWidth, previousHeight, resizeSettlesAt=Infinity;
  let lastGroup, lastPreview, nextObstructionCheck=0;
  function create(node) {
    const wrap = document.createElement('div');
    wrap.className = 'map-label';
    wrap.dataset.kind = node.kind;
    wrap.hidden = true;
    const link = linkFor?.(node);
    const button = document.createElement(link ? 'a' : 'button');
    if (link) {
      button.href = link.href;
      button.target = link.target;
      button.dataset.id = link.section;
    } else {
      button.type = 'button';
    }
    button.className = link ? 'map-label-button section-link' : 'map-label-button';
    button.dataset.nodeId = node.id;
    const split = node.title.lastIndexOf(' ')+1;
    const ending = document.createElement('span');
    ending.className = 'map-label-ending';
    const count = document.createElement('sup');
    count.className = 'map-count';
    count.setAttribute('aria-hidden','true');
    ending.append(node.title.slice(split),count);
    button.append(node.title.slice(0,split),ending);
    wrap.append(button);
    layer.append(wrap);
    // Opening a fan can move its label under a stationary mouse. Let actual
    // pointer movement on the next label or the canvas decide when to close it.
    wrap.addEventListener('pointermove',event => {
      if (event.pointerType !== 'touch' && (!caseMap || !event.buttons)) onHover(node.id,event.pointerType);
    });
    button.addEventListener('focus',() => {
      if (inputMethod() === 'keyboard' && !restoring) onHover(node.id,'keyboard');
    });
    button.addEventListener('blur',() => {
      if (inputMethod() === 'keyboard') onHover(null,'keyboard');
    });
    button.addEventListener('click',event => {
      if (link && (event.metaKey || event.ctrlKey || event.altKey || event.shiftKey)) return;
      event.preventDefault();
      event.stopPropagation();
      onSelect(node.id, inputMethod());
    });
    const entry = {wrap,button,ending,count,title:node.title,alpha:0};
    entries.set(node.id,entry);
    return entry;
  }
  function fitIfNeeded(entry,width,countChanged=false) {
    if (entry.fitWidth===width && entry.fitFont===fontRevision && !countChanged) return;
    const hidden=entry.wrap.hidden;
    entry.wrap.hidden=false;
    fitCaption(entry);
    entry.fitWidth=width;
    entry.fitFont=fontRevision;
    const size=entry.wrap.getBoundingClientRect();
    entry.w=size.width; entry.h=size.height;
    entry.wrap.hidden=hidden;
  }
  function captionSizes(items,width) {
    const sizes=new Map();
    for (const item of items) {
      const entry=entries.get(item.id)??create(item);
      fitIfNeeded(entry,width);
      sizes.set(item.id,{w:entry.w,h:entry.h});
    }
    return sizes;
  }
  let restoring = false;
  function focusNode(id) {
    // The requested direction can still be fading in on the return flight.
    restoreFocus = id;
  }
  function render(nodes,width,height,current,previewId) {
    const now = performance.now();
    const dt = clamp((now-(lastTime??now-16.67))/1000,0,.05);
    lastTime = now;
    if (previousWidth!=null && (width!==previousWidth || height!==previousHeight)) {
      // The native flower changes shape during orientation changes. Choose its
      // new attachments once the viewport and the incoming layout have settled.
      resizeSettlesAt=now+480;
    }
    previousWidth=width; previousHeight=height;
    const refit=nodes.some(n=>n.captionDestination) ||
      (now>=resizeSettlesAt && !nodes.some(n=>n.branchLayoutSettling));
    if (refit) resizeSettlesAt=Infinity;
    const rows = [], visible = new Set();
    for (const node of nodes) {
      // A new chapter angle fits all upright captions together while the
      // tips are still folded. Their on-screen opacity follows the reveal.
      const destination = node.captionDestination;
      if (!node.title || (!destination && node.opacity < .006)) continue;
      if ((destination ?? node).nearDistance < 0) continue;
      // The end of the return stem carries the same name as the overview root.
      const root = node.kind === 'person';
      const label = root && current ? {opacity:node.opacity,interactive:true} : node.label;
      if (!label || (!destination && (label.opacity??1) < .006)) continue;
      const entry = entries.get(node.id) ?? create(node);
      if (entry.title !== node.title) {
        const split = node.title.lastIndexOf(' ')+1;
        entry.button.firstChild.data = node.title.slice(0,split);
        entry.ending.firstChild.data = node.title.slice(split);
        entry.title=node.title;
        entry.fitWidth=undefined;
        entry.side=null;
      }
      const sameFan=node.branchParent===entry.branchParent;
      if (node.kind==='project' && !sameFan) {
        entry.side=null;
        entry.alpha=0;
      }
      if (refit || (!caseMap && sameFan && node.branchLayout!==entry.branchLayout && resizeSettlesAt===Infinity)) entry.side=null;
      entry.branchLayout=node.branchLayout;
      entry.branchParent=node.branchParent;
      entry.wrap.hidden = false;
      const direction = node.kind === 'direction';
      const isCurrent = node.id === current;
      if (direction && isCurrent!==entry.focused) {
        if (isCurrent) {
          entry.homeSide=entry.side;
          entry.homeGap=entry.gap;
          entry.side=null;
          entry.gap=0;
        } else if (entry.focused) {
          entry.side=entry.homeSide;
          entry.gap=entry.homeGap;
        }
        entry.focused=isCurrent;
      }
      const emphasized = !!(isCurrent || node.id === previewId || node.kind === 'project' && (label.current || !caseMap && label.hovered));
      if (caseMap) entry.wrap.toggleAttribute('data-hovered', !!label.hovered);
      const mode = direction ? (isCurrent?'focused':(label.hovered?'title':'section'))
        : root ? 'section' : 'related';
      entry.wrap.dataset.fullsize = mode;
      entry.wrap.toggleAttribute('data-emphasized',emphasized);
      entry.wrap.dataset.kind = node.kind;
      const tally = label.count ?? node.count;
      const countChanged=entry.tally!==tally;
      if (countChanged) {
        entry.tally = tally;
        entry.count.textContent = tally ?? '';
      }
      const canAct = !!label.interactive;
      entry.button.disabled = !canAct;
      if (label.current!==undefined && entry.current!==label.current) {
        entry.current=label.current;
        if (label.current) entry.button.setAttribute('aria-current','location');
        else entry.button.removeAttribute('aria-current');
      }
      if (node.kind === 'tag') entry.button.setAttribute('aria-expanded',String(node.id === previewId));
      if (direction && canAct) entry.button.setAttribute('aria-expanded',String(isCurrent));
      if (root && current) entry.button.setAttribute('aria-label','Return to Bocheng Meng');
      else entry.button.removeAttribute('aria-label');
      if (mode==='related') fitIfNeeded(entry,width,countChanged);
      else {
        const size = entry.wrap.getBoundingClientRect();
        entry.w = size.width; entry.h = size.height;
      }
      const keyboardFocus = entry.button === document.activeElement && inputMethod() === 'keyboard';
      const priority = (node.id === previewId || label.hovered || keyboardFocus) ? 5 : label.current ? 4 :
        isCurrent ? 3 : node.kind === 'project' ? 1 : 2;
      rows.push(withFootprint({label,entry,priority},node));
      visible.add(node.id);
    }
    rows.sort((a,b) => a.node.id.localeCompare(b.node.id));
    if (current!==lastGroup || previewId!==lastPreview) {
      lastGroup=current; lastPreview=previewId;
      nextObstructionCheck=now+360;
    }
    const attach=rows.some(({entry})=>!entry.side);
    // Keep the planned attachments until every tip has finished unfolding.
    // Later, an orbit can bring two formerly distant chapters together.
    const inspect=now>=nextObstructionCheck && resizeSettlesAt===Infinity &&
      (!caseMap || rows.every(row=>row.node.captionReveal==null));
    if (attach || inspect) {
      // At the overview level the skill thumbnails have no captions of
      // their own. Their footprint still has to be reserved for hit testing.
      const unlabeledMarks=[];
      for (const node of nodes) {
        if (visible.has(node.id) || node.kind!=='tag' || node.shape!=='image' ||
            node.opacity*(node.depthOpacity??1)<.2 || node.nearDistance<0) continue;
        const {rx,ry}=withFootprint({},node);
        unlabeledMarks.push({x:node.x-rx,y:node.y-ry,w:2*rx,h:2*ry});
      }
      if (attach) attachNewLabels(rows,width,height,refit,undefined,unlabeledMarks,caseMap);
      if (inspect) {
        clearObstructions(rows,width,height,unlabeledMarks,caseMap);
        nextObstructionCheck=now+160;
      }
    }
    // When tabbing through an open tag, visit its works before the next tag.
    let previous = entries.get(previewId)?.wrap;
    if (previous) {
      for (const {node,entry} of rows) {
        if (node.branchParent !== previewId || !node.interactive) continue;
        if (previous.nextElementSibling !== entry.wrap) previous.after(entry.wrap);
        previous = entry.wrap;
      }
    }
    for (const row of rows) {
      const {node,label,entry,priority} = row;
      if (entry.side && entry.wrap.dataset.side!==entry.side) entry.wrap.dataset.side=entry.side;
      const rect = attachedBox(row,entry.side);
      // Use the original viewport inset at the edge; never flip the chosen
      // side to fit. Keep the attachment even while its mark is offscreen.
      const inView = node.x>=0 && node.x<=width && node.y>=0 && node.y<=height;
      rect.x = fitAtEdge(rect.x,rect.w,node.x,width);
      rect.y = fitAtEdge(rect.y,rect.h,node.y,height);
      const {x,y} = rect;
      entry.position = rect;
      entry.markBounds = {x:node.x-row.rx, y:node.y-row.ry, w:2*row.rx, h:2*row.ry};
      entry.button.tabIndex = inView && (!node.captionDestination || (label.opacity??1) >= .006) ? 0 : -1;
      let target = inView ? label.opacity ?? 1 : 0;
      // If the homepage is still unfolding, let the tips clear the title
      // before their captions fade in. Their attachments are already set.
      if (width < 600 && node.kind==='tag' && node.entryRest && !reduce.matches) {
        target=clamp((target-.78)/.22,0,1);
      }
      if (node.kind==='tag' && node.parentId!==current && !label.related) target=Math.min(target,entry.alpha);
      entry.alpha = immediate || reduce.matches ? target : entry.alpha+clamp(target-entry.alpha,-dt*8,dt*8);
      entry.wrap.style.transform = 'translate('+x+'px,'+y+'px)';
      const keyboardFocus = entry.button === document.activeElement && inputMethod() === 'keyboard';
      entry.wrap.style.opacity = String(entry.alpha*(keyboardFocus ? 1 : node.depthOpacity ?? 1));
      entry.wrap.style.zIndex = String(priority);
      entry.wrap.style.pointerEvents = label.interactive && entry.alpha > .15 ? 'auto':'none';
      if (restoreFocus === node.id && !entry.button.disabled && entry.alpha>.3) {
        restoring = true;
        entry.button.focus({preventScroll:true});
        restoring = false;
        restoreFocus = null;
      }
    }
    for (const [id,e] of entries) {
      if (visible.has(id) || e.wrap.hidden) continue;
      e.wrap.hidden = true; e.alpha = 0;
      if (!caseMap) e.side = null;
      e.position = null;
    }
  }
  function visibleBounds() {
    return [...entries.values()].filter(e => !e.wrap.hidden && e.position && e.alpha>.3).map(e => e.position);
  }
  // A straight path between any two visible parts of the open fan stays inside
  // their convex hull, including diagonal travel from a long caption to a photo.
  function insidePreview(id,x,y,launch) {
    const angles = [];
    function include(box) {
      const left=Math.max(0,box.x-12), right=Math.min(previousWidth,box.x+box.w+12);
      const top=Math.max(0,box.y-12), bottom=Math.min(previousHeight,box.y+box.h+12);
      if (right<left || bottom<top) return false;
      if (x>=left && x<=right && y>=top && y<=bottom) return true;
      for (const px of [left,right]) for (const py of [top,bottom]) angles.push(Math.atan2(py-y,px-x));
      return false;
    }
    if (launch && include({x:launch.x,y:launch.y,w:0,h:0})) return true;
    for (const [nodeId,e] of entries) {
      if (nodeId!==id && e.branchParent!==id) continue;
      if (e.wrap.hidden || e.button.disabled || !e.position) continue;
      if (include(e.markBounds) || include(e.position)) return true;
    }
    if (!angles.length) return false;
    // An exterior point sees all of the corners within a single half-turn.
    angles.sort((a,b)=>a-b);
    return angles.every((a,i)=>(angles[i+1] ?? angles[0]+2*Math.PI)-a <= Math.PI);
  }
  function refreshHrefs() {
    for (const [id,{button}] of entries) {
      if (button.tagName !== 'A') continue;
      const link=linkFor({id});
      if (link) { button.href=link.href; button.target=link.target; }
    }
  }
  return {render,visibleBounds,captionSizes,focusNode,insidePreview,refreshHrefs};
}
