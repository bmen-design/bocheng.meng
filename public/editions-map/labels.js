// Labels use the same projected mark as the canvas. The attached edge is
// chosen on first appearance and travels with that mark while it stays clear.
const clamp = (value,lo,hi) => Math.max(lo,Math.min(hi,value));
// Keep the opening branch as the parent for navigation and layout.
const parentOf = node => node.branchParent ?? node.parentId;
function labelOpacity(node, focus) {
  if (node.id === focus.id) return 1;
  if (node.label?.related || node.id === parentOf(focus) || parentOf(node) === focus.id) return .4;
  return .12;
}

export function attachedLabelBox(x,y,rx,ry,w,h,side,alignment=.5,title=false) {
  const horizontal = side === 'left' || side === 'right';
  const gap = 4;
  const left = horizontal ? x + (side === 'left' ? -rx-gap-w : rx+gap) : x-w*alignment;
  const top = horizontal ? y-h*alignment-(title ? 16 : 0) : y + (side === 'above' ? -ry-gap-h : ry+gap);
  return {x:left,y:top,w,h};
}

function attachedBox({node,entry,rx,ry,reserve=entry},side,alignment=entry.alignment??.5,gap=entry.gap??0) {
  const title=node.kind==='direction' || node.kind==='person';
  const box=attachedLabelBox(node.x,node.y,rx,ry,reserve.w,reserve.h,side,alignment,title);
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

// Fit wrapped names to their longest line, including the count. Use relative
// units so a line can grow with its label during the hover animation.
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
  if (fit<wrap.getBoundingClientRect().width-1)
    wrap.style.width='calc('+((fit-padding)/parseFloat(styled.fontSize))+'em + '+padding+'px)';
}

function fittedBox(row,side,width,height,alignment=row.entry.alignment??.5) {
  const box=attachedBox(row,side,alignment);
  box.x=fitAtEdge(box.x,box.w,row.node.x,width);
  box.y=fitAtEdge(box.y,box.h,row.node.y,height);
  return box;
}

// Ease the attachment offset in the mark's frame. The camera can keep moving
// the mark at full speed while the caption crosses to its new edge.
function easeAttachment(entry,node,box,dt) {
  const old=entry.position, mark=entry.markBounds;
  if (old.side!==box.side || old.alignment!==box.alignment || old.gap!==box.gap || entry.shape!==node.shape) {
    const dx=old.x-(entry.photoShift?.x ?? 0)-(mark.x+mark.w/2) - (box.x-node.x);
    const dy=old.y-(entry.clearanceY ?? 0)-(entry.photoShift?.y ?? 0)-(mark.y+mark.h/2) - (box.y-node.y);
    entry.slide={dx,dy,elapsed:0,duration:clamp(.28+Math.hypot(dx,dy)*.0021,.32,.68)};
  }
  const slide=entry.slide;
  if (!slide) return;
  const t=Math.min(1,slide.elapsed/slide.duration);
  const remaining=(1-t)*(1-t)*(1+2*t);
  box.x+=slide.dx*remaining;
  box.y+=slide.dy*remaining;
  slide.elapsed+=dt;
  if (t===1) entry.slide=null;
}

function attachNewLabels(rows,width,height,refit,repair,unlabeledMarks=[]) {
  // Plan at the end of the camera flight, before the labels first appear.
  // The next frame only projects the chosen attachment on the moving mark.
  const layout = repair ? rows : rows.map(row => row.node.focusDestination
    ? withFootprint(row,{...row.node,...row.node.focusDestination}) : row);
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
  const phoneRepair=width<600 && repair && (unlabeledMarks.some(mark=>mark.photo) ||
    layout.some(row=>row.node.kind==='project' && row.node.interactive));
  // A resized fan has a new silhouette. Its skill and project captions can
  // now choose their sides together, once, against the settled positions.
  for (const group of refit ? [[...core,...works]] : [core,works]) {
    let plans = [{cost:0,boxes:[]}];
    for (const row of group) {
      const inward = row.node.x>width/2 ? 'left' : 'right';
      const phoneSkill = width < 600 && row.node.kind==='tag';
      const owner=layout.find(other=>other.node.id===(phoneSkill ? row.node.parentId : row.node.branchParent));
      const stem=owner ?? layout.find(other=>other.node.id===row.node.parentId);
      const first=owner ? (row.node.x>owner.node.x ? 'right' : 'left') : inward;
      const opposite=first==='left'?'right':'left';
      const sides=row.entry.focused ? ['above',first,opposite,'below'] : [first,opposite,'above','below'];
      const attachments = sides.map((side,i)=>({side,alignment:.5,penalty:i}));
      // On crowded branches a long name can stay on the same edge while its
      // first or last word sits over the thumbnail. Prefer centred placement.
      for (const side of ['above','below']) for (const alignment of [.12,.88]) {
        attachments.push({side,alignment,penalty:180});
      }
      // Resolve small overlaps by nudging the caption along its current
      // edge before sending the whole name across the branch.
      if (repair && ['above','below'].includes(row.entry.side)) {
        for (const alignment of [.3,.7]) attachments.push({side:row.entry.side,alignment,penalty:12});
      }
      // On a narrow screen even a focused heading can cover the skill
      // thumbnail as the branch turns. Let it clear the photo by a few px.
      const homeTitle=repair && row.node.kind==='direction' && !row.entry.focused && !row.node.focusDestination;
      const focusedTitle=phoneRepair && row.node.kind==='direction' && row.entry.focused;
      const offsets=homeTitle ? [8,16,24,36,48] : focusedTitle ? [8,16,24] : [];
      for (const gap of offsets) for (const side of ['above','below']) {
        for (const alignment of [.5,.12,.88]) attachments.push({side,alignment,gap,penalty:gap*2+(alignment===.5?5:12)});
      }
      // While a phone fan is open, a caption can slide along its thumbnail
      // edge to clear the next image without moving either branch.
      if (phoneRepair) for (const side of ['left','right']) for (const alignment of [.17,.33,.67,.83]) {
        attachments.push({side,alignment,penalty:30});
      }
      const choices = attachments.map(({side,alignment,penalty,gap=0}) => {
        const box = attachedBox(row,side,alignment,gap);
        const outside = Math.max(0,box.w*box.h-intersection(box,view));
        // The project camera pans the entire branch to fit the pivot.
        // Its caption is never clamped independently during that final fit.
        if (!row.pivot || !repair) {
          box.x = fitAtEdge(box.x,box.w,row.node.x,width);
          box.y = fitAtEdge(box.y,box.h,row.node.y,height);
        }
        // Leave room for the last part of the incoming stem as it turns.
        const stemSide=stem && (stem.node.y>=row.node.y ? 'below':'above');
        const stemClearance=row.pivot && repair && side===stemSide ? 8 : 0;
        const coveredMarks = marks.reduce((sum,m) => sum+intersection(box,m),stemClearance);
        const coveredLabels = reserved.reduce((sum,r) => sum+labelClearance(box,r),0);
        // If the outer side is out of view, try above or below before
        // laying a transparent caption directly across its own stem.
        if (stem && row.node.kind!=='direction') {
          for (const t of [.3,.55,.8]) {
            const x=stem.node.x*(1-t)+row.node.x*t, y=stem.node.y*(1-t)+row.node.y*t;
            if (x>box.x && x<box.x+box.w && y>box.y+2 && y<box.y+box.h-2) penalty+=36;
          }
        }
        // Prefer the outside of a phone skill's stem so its caption has room
        // to follow the thumbnail as it drifts past the direction title.
        let inwardReach=0;
        if (phoneSkill && owner) {
          const dx=row.node.x-owner.node.x, dy=row.node.y-owner.node.y;
          const cx=box.x+box.w/2-row.node.x, cy=box.y+box.h/2-row.node.y;
          inwardReach=Math.max(0,-(dx*cx+dy*cy)/Math.max(1,Math.hypot(dx,dy)));
        }
        const change=repair ? (side!==row.entry.side ? 80 :
          alignment!==row.entry.alignment || gap!==(row.entry.gap??0) ? 20 : 0) : 0;
        // Once a home title is visible, prefer sliding along its edge to
        // crossing the flower just to clear a passing thumbnail.
        const crossFlower=homeTitle && row.entry.alpha>.15 && side!==row.entry.side ? 180 : 0;
        const preferences=penalty+outside*(homeTitle ? .05 : 1)+inwardReach*16+change+crossFlower;
        return {box,cost:(phoneRepair ? preferences/64 : preferences)+coveredMarks*(homeTitle || phoneRepair ? 12 : 3)+coveredLabels};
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
function clearObstructions(rows,width,height,unlabeledMarks) {
  // An unopened title takes no space. Its photograph still needs clearance.
  const shown=rows.filter(({node,label,photoTitle,pointed,rx,ry})=>{
    if (node.x<0 || node.x>width || node.y<0 || node.y>height ||
        (label.opacity??1)*(node.depthOpacity??1)<=.16 || (node.kind==='project' && !node.interactive)) return false;
    if (!photoTitle || pointed) return true;
    unlabeledMarks.push({photo:true,x:node.x-rx,y:node.y-ry,w:2*rx,h:2*ry});
    return false;
  });
  const affected=new Set();
  function measure(collect) {
    const boxes=shown.map(row=>fittedBox(row,row.entry.side,width,height));
    let cost=0;
    for (let i=0;i<shown.length;i++) {
      const row=shown[i], box=boxes[i];
      for (const mark of unlabeledMarks) {
        const obscured=intersection(box,mark);
        cost+=obscured;
        if (collect && obscured>4) affected.add(row);
      }
      for (let j=0;j<shown.length;j++) {
        // Near a viewport edge the label can be clamped over its own mark.
        if (j!==i || row.node.kind==='project' || row.node.kind==='tag') {
          const {node,rx,ry}=shown[j];
          const obscured=intersection(box,{x:node.x-rx,y:node.y-ry,w:2*rx,h:2*ry});
          cost+=obscured;
          if (collect && obscured>4) {
            affected.add(row);
            if (width<600 && (row.node.kind==='project' || node.kind==='project')) affected.add(shown[j]);
          }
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
  if (!affected.size) return;
  function tryFit() {
    // A touch selection can keep its hover flag after the finger is gone.
    for (const row of affected) if (row.entry.pointerBox || row.pointed || row.pivot) affected.delete(row);
    if (!affected.size) return;
    if (affected.size>1 && matchMedia('(hover: hover)').matches) {
      for (const row of affected) if (row.entry.wrap.matches(':hover')) affected.delete(row);
    }
    const saved=Array.from(affected,({entry})=>[entry,entry.side,entry.alignment,entry.gap]);
    attachNewLabels(shown,width,height,true,affected,unlabeledMarks);
    if (measure(false)<priorCost-3) return true;
    for (const [entry,side,alignment,gap] of saved) {
      entry.side=side; entry.alignment=alignment; entry.gap=gap;
    }
    return false;
  }
  if (tryFit() || width>=600) return;
  // If a clear sibling already occupies the only free side, let the open
  // flower exchange attachments. Preserve the simpler local fix when it works.
  const owners=new Set([...affected].map(row=>row.node.branchParent).filter(Boolean));
  const count=affected.size;
  for (const row of shown) if (owners.has(row.node.branchParent)) affected.add(row);
  if (affected.size>count) tryFit();
}

// The final attachment can be clear while two names cross in flight.
// Leave the hub, reading pivot and pointer targets alone. Only a passing label
// can give way, then it eases back onto the same branch as the text clears.
function separateCaptions(rows,height,dt,pivot=null,immediate=false) {
  const fixed = row => (pivot ? row===pivot : row.node.kind !== 'project' || row.label.current) ||
    row.pointed || row.entry.pointerBox || row.entry.button === document.activeElement;
  const padding=8; // Four pixels on each button, outside its visible text.
  const placed=rows.filter(fixed).map(row=>row.rect);
  for (const row of rows) {
    const {entry,rect,label}=row;
    if (fixed(row) || label.opacity===0) {
      entry.clearanceY=0;
      continue;
    }
    const old=entry.clearanceY || 0;
    let shift=0;
    for (const other of placed) {
      if (rect.x+rect.w <= other.x+padding || other.x+other.w <= rect.x+padding) continue;
      const above=other.y+padding-rect.h-rect.y;
      const below=other.y+other.h-padding-rect.y;
      if (above>=shift || below<=shift) continue;
      const fitsAbove=rect.y+above>=8;
      const fitsBelow=rect.y+below+rect.h<=height-8;
      const up=pivot && fitsAbove!==fitsBelow ? fitsAbove : Math.abs(above-old) < Math.abs(below-old);
      shift=up ? above : below;
    }
    const limit=pivot ? rect.h+12 : 18;
    const target=clamp(shift,-limit,limit);
    const dy=immediate || entry.alpha<.12 ? target : old+clamp(target-old,-dt*190,dt*190);
    const y=dy ? fitAtEdge(rect.y+dy,rect.h,row.node.y,height) : rect.y;
    entry.clearanceY=y-rect.y;
    rect.y=y;
    placed.push(rect);
  }
}

// During a camera move a tag can cross a sibling or the return label.
// Fade only the passing text. Do not retarget its node or the current path.
function stageTags(rows,active,remaining) {
  const fixed=row=>row.node.kind!=='tag' || row.node.id===active || row.pointed ||
    row.entry.pointerBox || row.entry.button===document.activeElement;
  const visible=rows.filter(row=>(row.label.opacity??1)>.01 && (!row.photoTitle || row.pointed));
  const placed=visible.filter(fixed).map(row=>row.rect);
  for (const row of visible) {
    if (fixed(row)) continue;
    const a=row.rect;
    let clearance=18;
    for (const b of placed) {
      // Exclude the four pixels of hit padding on each label.
      const gap=Math.max(a.x-b.x-b.w,b.x-a.x-a.w,a.y-b.y-b.h,b.y-a.y-a.h)+8;
      clearance=Math.min(clearance,gap);
    }
    const t=clamp(clearance/18,0,1);
    row.reveal=1-(1-t*t*(3-2*t))*clamp(remaining/160,0,1);
    placed.push(a);
  }
}

// A growing name near the viewport edge can fold back across its own mark.
// Slide along its attached edge without changing the original click target.
function clearCaptions(rows,width,height,dt,previewId,reduced) {
  const shown=rows.filter(({node,label,photoTitle,pointed,entry})=>(!photoTitle || pointed || entry.alpha>0) &&
    node.x>=0 && node.x<=width && node.y>=0 && node.y<=height &&
    (label.opacity??1)*(node.depthOpacity??1)>.16 && (node.kind!=='project'||node.interactive));
  const marks=rows.filter(({node})=>node.opacity*(node.depthOpacity??1)>.09 &&
    (node.kind!=='project' || node.interactive)).map(({node,rx,ry})=>({
    image:node.shape==='image',x:node.x-rx-2,y:node.y-ry-2,w:2*rx+4,h:2*ry+4
  }));
  const photos=marks.filter(mark=>mark.image);
  for (const row of shown) {
    const growing=row.pointed && row.node.kind!=='direction';
    if (row.pivot || (!growing && !(previewId && row.node.kind==='project') && !row.entry.photoShift)) continue;
    const {entry,rect}=row, x=rect.x,y=rect.y;
    const obstacles=growing ? marks : photos;
    const captions=shown.filter(other=>other!==row).map(other=>other.rect);
    const old=entry.photoShift ?? {x:0,y:0};
    const horizontal=rect.side==='left' || rect.side==='right';
    function covered(box) {
      return obstacles.reduce((sum,p)=>sum+intersection(box,p),0)*4000 +
        captions.reduce((sum,c)=>sum+intersection(box,c),0)*24;
    }
    const baseCost=covered(rect);
    if (!baseCost && !old.x && !old.y) continue;
    let dx=0,dy=0;
    if (baseCost) {
      const xs=new Set([x]),ys=new Set([y]);
      for (const other of [...obstacles,...captions]) {
        xs.add(clamp(other.x-rect.w-1,8,width-8-rect.w));xs.add(clamp(other.x+other.w+1,8,width-8-rect.w));
        ys.add(clamp(other.y-rect.h-1,8,height-8-rect.h));ys.add(clamp(other.y+other.h+1,8,height-8-rect.h));
      }
      let best=Infinity;
      for (const xx of xs) for (const yy of ys) {
        const tx=xx-x,ty=yy-y;
        // A caption may slide along either end of the same edge, or move
        // a short distance outward if neighbouring thumbnails block it.
        const outward=rect.side==='left' ? -tx : rect.side==='right' ? tx : rect.side==='above' ? -ty : ty;
        if (outward<-.1 || outward>Math.min(80,width*.25) || Math.abs(horizontal ? ty : tx)>Math.max(112,rect.w)) continue;
        const travel=.06*(tx*tx+ty*ty+2*outward*outward)+.025*((tx-old.x)**2+(ty-old.y)**2);
        if (travel>=best) continue;
        const score=travel+covered({...rect,x:xx,y:yy});
        if (score<best) {best=score;dx=tx;dy=ty;}
      }
    }
    // Move only the clearance offset, never delay the underlying branch.
    const distance=Math.hypot(dx-old.x,dy-old.y);
    const follow=reduced || distance<.1 ? 1 : Math.min(1-Math.exp(-dt*13),dt*250/distance);
    rect.x=fitAtEdge(x+old.x+(dx-old.x)*follow,rect.w,row.node.x,width);
    rect.y=fitAtEdge(y+old.y+(dy-old.y)*follow,rect.h,row.node.y,height);
    entry.photoShift=rect.x===x && rect.y===y ? null : {x:rect.x-x,y:rect.y-y};
  }
}

export function createLabels(container, {onHover,onSelect,inputMethod,pointerInput=true,hierarchyEmphasis=false,
  linkFor,caseMap=false,immediate=false}) {
  const layer = document.createElement('div');
  layer.className = 'map-label-layer';
  container.append(layer);
  const entries = new Map();
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const fine = matchMedia('(hover: hover) and (pointer: fine)');
  let fontRevision=0, captionWidth;
  document.fonts.addEventListener('loadingdone',()=>{fontRevision++; captionWidth=undefined;});
  let lastTime, restoreFocus, pointedLink, previousWidth, previousHeight, resizeSettlesAt=Infinity;
  let lastGroup, lastPreview, nextObstructionCheck=0, manualView=false, movingUntil=0;
  let zoomCheck=false;
  function setCaptionLimit(width) {
    if (width===captionWidth) return;
    captionWidth=width;
    // Use the actual mono advance so the 38% wrap limit survives a font
    // change. Only measure on load or resize, never during hover animation.
    const probe=document.createElement('span');
    probe.style.cssText='position:absolute;visibility:hidden;width:10ch';
    layer.append(probe);
    const advance=probe.getBoundingClientRect().width/10;
    probe.remove();
    if (!advance) return;
    const columns=Math.floor(width*.38/advance);
    layer.style.setProperty('--caption-limit',(columns+.35)+'ch');
  }
  function clearPointerBox(entry) {
    entry.pointerBox=null;
    for (const property of ['--hit-offset','--hit-width','--hit-height']) {
      entry.button.style.removeProperty(property);
    }
  }
  function create(node) {
    const wrap = document.createElement('div');
    wrap.className = 'map-label';
    wrap.dataset.kind = node.kind;
    wrap.hidden = true;
    const link=linkFor?.(node);
    const button = document.createElement(link ? 'a' : 'button');
    button.className = 'map-label-button';
    if (link) {
      button.href=link.href;
      button.target=link.target;
      if (link.section) {
        button.classList.add('section-link');
        button.dataset.id=link.section;
      } else button.draggable=false;
    } else button.type = 'button';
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
    const entry = {wrap,button,count,link,alpha:0};
    entries.set(node.id,entry);
    // The opening map follows real links in the parent window. It never
    // expands a different branch inside the project frame.
    if (!pointerInput) return entry;
    // A moving label must not take hover from a stationary pointer.
    wrap.addEventListener('pointermove',event => {
      if (event.pointerType === 'touch' || caseMap && event.buttons) return;
      if (!entry.pointerBox && entry.position) {
        entry.pointerBox=entry.position;
        button.style.setProperty('--hit-width',entry.position.w+'px');
        button.style.setProperty('--hit-height',entry.position.h+'px');
      }
      onHover(node.id,event.pointerType);
    });
    button.addEventListener('focus',() => {
      if (inputMethod() === 'keyboard' && !restoring) onHover(node.id,'keyboard');
    });
    button.addEventListener('blur',() => {
      if (inputMethod() === 'keyboard') onHover(null,'keyboard');
    });
    if (link && !caseMap) button.addEventListener('keydown',event => {
      if (event.key !== ' ' || event.repeat) return;
      event.preventDefault();
      button.click();
    });
    button.addEventListener('click',event => {
      if (link && (event.metaKey || event.ctrlKey || event.altKey || event.shiftKey)) return;
      event.preventDefault();
      event.stopPropagation();
      onSelect(node.id, inputMethod());
    });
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
    entry.rest={w:size.width,h:size.height};
    entry.wrap.hidden=hidden;
  }
  // Pick the attachment with room for the title before the user points at
  // it. Measuring the final type avoids a mid-hover flip at viewport edges.
  function reserveTitle(row,width) {
    const {entry}=row;
    if (caseMap ? row.node.kind!=='project' : row.node.kind!=='direction' || entry.focused) return row;
    if (entry.title?.width!==width || entry.title.font!==fontRevision) {
      const title=entry.wrap.cloneNode(true);
      title.dataset.fullsize='title';
      title.style.transition='none';
      layer.append(title);
      const size=title.getBoundingClientRect();
      title.remove();
      entry.title={width,font:fontRevision,w:size.width,h:size.height};
    }
    return {...row,reserve:entry.title};
  }
  function captionSizes(items,width) {
    setCaptionLimit(width);
    const sizes=new Map();
    for (const item of items) {
      const entry=entries.get(item.id)??create(item);
      fitIfNeeded(entry,width);
      sizes.set(item.id,entry.rest);
    }
    return sizes;
  }
  let restoring = false;
  function focusNode(id) {
    // The requested direction can still be fading in on the return flight.
    restoreFocus = id;
  }
  function render(nodes,width,height,current,previewId,viewOffset,pivotId,toolbar=0,fitPivot=false) {
    setCaptionLimit(width);
    const dx=toolbar ? viewOffset.x : 0, dy=toolbar ? viewOffset.y-toolbar : 0;
    const viewLeft=toolbar ? 0 : -(viewOffset?.x ?? 0), viewTop=toolbar ? 0 : -(viewOffset?.y ?? 0);
    if (toolbar) {
      height-=toolbar;
      nodes=nodes.filter(n=>n.title).map(n=>({...n,x:n.x+dx,y:n.y+dy,focusDestination:null}));
    }
    const now = performance.now();
    const dt = clamp((now-(lastTime??now-16.67))/1000,0,.05);
    lastTime = now;
    if (current!==lastGroup || (reduce.matches && previewId!==lastPreview)) manualView=false;
    if (previousWidth!=null && (width!==previousWidth || height!==previousHeight)) {
      // The native flower changes shape during orientation changes. Choose its
      // new attachments once the viewport and the incoming layout have settled.
      resizeSettlesAt=now+480;
      manualView=false;
    }
    previousWidth=width; previousHeight=height;
    // With reduced motion, keep the chosen edge throughout an orbit, even
    // when a mark goes behind the camera and returns on the other side.
    const keepAttachment=manualView && reduce.matches;
    // A new chapter angle supplies the unfolded positions on the first
    // frame. Plan its links there while the visible tips are still folded.
    const opening=nodes.some(n=>n.captionDestination);
    const refit=opening ||
      (now>=resizeSettlesAt && !nodes.some(n=>n.branchLayoutSettling));
    if (refit) resizeSettlesAt=Infinity;
    const rows = [], visible = new Set();
    for (const node of nodes) {
      const destination=node.captionDestination;
      if (!node.title || (!destination && node.opacity < .006)) continue;
      if ((destination ?? node).nearDistance < 0) continue;
      // The end of the return stem carries the same name as the overview root.
      const root = node.kind === 'person';
      const label = root && current ? {opacity:node.opacity,...node.label,interactive:true} : node.label;
      if (!label || (!destination && (label.opacity??1) < .006)) continue;
      const entry = entries.get(node.id) ?? create(node);
      if (opening) {
        entry.slide=null;
        entry.photoShift=null;
      }
      const sameFan=node.branchParent===entry.branchParent;
      if (node.kind==='project' && !sameFan) {
        entry.side=null;
        entry.alpha=0;
        entry.photoShift=null;
      }
      // The case camera fits its title and thumbnail together. Keep their
      // attachment fixed while the surrounding labels find new positions.
      const pivot=node.id===pivotId;
      if (!pivot && !keepAttachment && (refit || (!caseMap && sameFan && node.branchLayout!==entry.branchLayout && resizeSettlesAt===Infinity))) entry.side=null;
      entry.branchLayout=node.branchLayout;
      entry.branchParent=node.branchParent;
      entry.wrap.hidden = false;
      const direction = node.kind === 'direction';
      const isCurrent = node.id === current;
      if (direction && isCurrent!==entry.focused) {
        if (isCurrent) {
          entry.homeSide=entry.side;
          entry.homeGap=entry.gap;
          entry.homeAlignment=entry.alignment;
          entry.side=null;
          entry.gap=0;
        } else if (entry.focused) {
          entry.side=entry.homeSide;
          entry.gap=entry.homeGap;
          entry.alignment=entry.homeAlignment;
        }
        entry.focused=isCurrent;
      }
      const emphasized = isCurrent || node.id === previewId || node.id === pivotId || !!label.current;
      // Only the homepage has interactive project photos. The reading map
      // also calls its chapters projects, and the hero title is its pivot.
      const photoTitle = !pivot && pointerInput && !caseMap && node.kind==='project' && node.shape==='image';
      const pointed = pointerInput && label.interactive && label.hovered && (photoTitle || inputMethod()!=='touch');
      const mode = pointed || label.ambient ? 'title' : emphasized ? 'focused' : 'section';
      if ((entry.wrap.dataset.fullsize==='title') !== (mode==='title'))
        nextObstructionCheck=Math.max(nextObstructionCheck,now+290);
      if (entry.pointerBox && (resizeSettlesAt!==Infinity || !pointed)) clearPointerBox(entry);
      entry.wrap.dataset.fullsize = mode;
      entry.wrap.toggleAttribute('data-emphasized',emphasized);
      entry.wrap.toggleAttribute('data-pointed',!!pointed);
      entry.wrap.toggleAttribute('data-green',!!node.green);
      entry.wrap.dataset.kind = node.kind;
      const tally = label.count ?? node.count;
      const countChanged=entry.tally!==tally;
      if (countChanged) {
        entry.tally = tally;
        entry.count.textContent = tally ?? '';
      }
      const canAct = pointerInput && !!label.interactive;
      if (!entry.link || pointerInput && !caseMap) entry.button.disabled = !canAct;
      if (canAct && node.kind === 'tag') entry.button.setAttribute('aria-expanded',String(node.id === previewId));
      if (direction && canAct) entry.button.setAttribute('aria-expanded',String(isCurrent));
      if (label.current!==undefined && entry.current!==label.current) {
        entry.current=label.current;
        if (label.current) entry.button.setAttribute('aria-current','location');
        else entry.button.removeAttribute('aria-current');
      }
      if (root && current) entry.button.setAttribute('aria-label','Return to Bocheng Meng');
      else entry.button.removeAttribute('aria-label');
      if (!direction && !root) fitIfNeeded(entry,width,countChanged);
      const priority = (pointed || entry.button === document.activeElement) ? 5 :
        emphasized ? 4 : node.kind === 'project' ? 1 : 2;
      rows.push(withFootprint({label,entry,priority,pointed,photoTitle,pivot},destination ? {...node,focusDestination:destination} : node));
      visible.add(node.id);
    }
    // Hover temporarily takes precedence over the open path or reading position.
    const openId = pivotId ?? previewId ?? current;
    const focus = (hierarchyEmphasis || caseMap) && (
      rows.find(row=>row.pointed || row.label.ambient)?.node ??
      rows.find(row=>row.label.current || row.node.id===openId)?.node ??
      rows.find(row=>row.node.kind==='person')?.node
    );
    // Read after updating all styles. The fitter and hit targets follow the
    // actual animated text, not a cached resting rectangle.
    for (const {entry} of rows) {
      const size=entry.wrap.getBoundingClientRect();
      entry.w=size.width; entry.h=size.height;
    }
    rows.sort((a,b) => a.node.id.localeCompare(b.node.id));
    if (current!==lastGroup || previewId!==lastPreview) {
      // Give the camera time to reach the positions used for the first fit.
      nextObstructionCheck=now+(current!==lastGroup ? 850 : 420);
      movingUntil=nextObstructionCheck;
      lastGroup=current; lastPreview=previewId;
    }
    const attach=rows.some(({entry})=>!entry.side);
    const inspect=(!keepAttachment || zoomCheck) && now>=nextObstructionCheck && resizeSettlesAt===Infinity &&
      !rows.some(row=>row.entry.slide) &&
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
      const layout=pointerInput && (caseMap || (!current && fine.matches)) ? rows.map(row=>reserveTitle(row,width)) : rows;
      if (attach) attachNewLabels(layout,width,height,refit,undefined,unlabeledMarks);
      if (inspect) {
        clearObstructions(layout,width,height,unlabeledMarks);
        zoomCheck=false;
        nextObstructionCheck=now+160;
      }
    }
    // The opening camera has now scaled the branch. Fit the title once in
    // that projection, before the camera locks its orbit to the title.
    const title=toolbar && pivotId && rows.find(row=>row.pivot);
    const parent=title && rows.find(row=>row.node.id===parentOf(title.node));
    let fittedParent;
    if (fitPivot && parent) {
      const box=attachedBox(title,title.entry.side);
      // Leave room for the parent's lateral orbit. In a still view the
      // background marks stay put too, so protect their footprints as well.
      const nearby=reduce.matches ? rows.filter(row=>row!==title && (row===parent ||
        row.node.opacity*(row.node.depthOpacity??1)>.16)) : [parent];
      const marks=nearby.map(row=>{
        const {node,rx,ry}=row;
        const w=rx+(row===parent ? 15 : 4), h=ry+(row===parent ? 10 : 4);
        return {x:node.x-w,y:node.y-h,w:2*w,h:2*h};
      });
      const blocked=marks.some(m=>intersection(box,m));
      const neighbour=fittedBox(parent,parent.entry.side,width,height);
      const pinnedToEdge=viewOffset.reading && intersection(neighbour,{
        x:parent.node.x-parent.rx,y:parent.node.y-parent.ry,w:2*parent.rx,h:2*parent.ry
      });
      if (blocked || pinnedToEdge || intersection(box,neighbour)) {
        // Keep an already-visible title on the same side throughout the
        // flight. Only its neighbour needs to clear the occupied space.
        const moving=!!viewOffset.reading;
        attachNewLabels(rows,width,height,true,new Set(moving ? [parent] : [title,parent]),marks);
        if (!moving) fittedParent=parent;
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
      const {node,entry} = row;
      if (entry.side && entry.wrap.dataset.side!==entry.side) entry.wrap.dataset.side=entry.side;
      const rect = attachedBox(row,entry.side);
      // Use the original viewport inset at the edge; never flip the chosen
      // side to fit. Keep the attachment even while its mark is offscreen.
      if (!row.pivot) {
        rect.x = fitAtEdge(rect.x,rect.w,node.x,width);
        rect.y = fitAtEdge(rect.y,rect.h,node.y,height);
      }
      // Every visible label can change sides, including a stationary skill
      // when its neighbours open. New chapters start at their own attachment.
      if (!row.pivot && row!==fittedParent && !opening && !reduce.matches && entry.position && entry.alpha>.05) {
        easeAttachment(entry,node,rect,dt);
        rect.x=fitAtEdge(rect.x,rect.w,node.x,width);
        rect.y=fitAtEdge(rect.y,rect.h,node.y,height);
      } else entry.slide=null;
      entry.shape=node.shape;
      row.rect=rect;
    }
    if (previewId || rows.some(row=>row.pointed || row.entry.photoShift))
      clearCaptions(rows,width,height,dt,previewId,reduce.matches);
    if (caseMap && !reduce.matches) separateCaptions(rows,height,dt);
    else if (parent) separateCaptions([title,parent],height,dt,title,reduce.matches);
    else if (pointerInput && !caseMap && !reduce.matches && now<movingUntil)
      stageTags(rows,previewId,movingUntil-now);
    for (const row of rows) {
      const {node,label,entry,priority,rect}=row;
      // A cropped case-study embed draws in translated screen coordinates.
      // Its pivot label also supplies the translation for this frame.
      const inView=node.id===pivotId || node.x>=viewLeft && node.x<=viewLeft+width &&
        node.y>=viewTop && node.y<=viewTop+height;
      const {x,y} = rect;
      // Anchor only the hit area. Pinning the text to a stationary cursor
      // makes it snap back to its moving mark on pointer exit.
      if (entry.pointerBox) {
        const start=entry.pointerBox;
        if (!intersection(start,rect)) clearPointerBox(entry);
        else entry.button.style.setProperty('--hit-offset',(start.x-x)+'px '+(start.y-y)+'px');
      }
      // The camera consumes unshifted bounds, and the parent applies the
      // final translation to both the canvas and the entire label layer.
      if (caseMap && (entry.slide || entry.photoShift || entry.position?.w!==rect.w || entry.position?.h!==rect.h))
        rect.sliding=true;
      entry.position = toolbar ? {...rect,x:x-dx,y:y-dy} : rect;
      entry.markBounds = {x:node.x-dx-row.rx, y:node.y-dy-row.ry, w:2*row.rx, h:2*row.ry};
      entry.button.tabIndex = inView && !entry.button.disabled && (!node.captionDestination || (label.opacity??1) >= .006) ? 0 : -1;
      // Keep the measured button in the tab order, but never leave an
      // invisible click target beside a thumbnail.
      const showName = !row.photoTitle || row.pointed;
      let target = inView && showName ? label.opacity ?? 1 : 0;
      // Let the layout resolve the early edge changes while the last
      // thumbnail is still passing through the middle of the flower.
      if (!current && node.kind==='direction' && node.introExtent!=null && !row.pointed && !reduce.matches) {
        let lastTip=1;
        for (const tip of nodes) if (tip.kind==='tag' && tip.parentId===node.id)
          lastTip=Math.min(lastTip,tip.introTravel ?? 1);
        const t=clamp((lastTip-.36)/.29,0,1);
        target*=t*t*(3-2*t);
      }
      // If the homepage is still unfolding, let the tips clear the title
      // before their captions fade in. Their attachments are already set.
      if (width < 600 && node.kind==='tag' && node.entryRest && !reduce.matches) {
        target=clamp((target-.78)/.22,0,1);
      }
      if (node.kind==='tag' && node.parentId!==current && !label.related) target=Math.min(target,entry.alpha);
      entry.alpha = immediate || reduce.matches ? target : entry.alpha+clamp(target-entry.alpha,-dt*8,dt*8);
      if (row.photoTitle && !entry.alpha) entry.photoShift=null;
      entry.wrap.style.transform = 'translate('+(x-dx)+'px,'+(y-dy)+'px)';
      const keyboardFocus = entry.button === document.activeElement && inputMethod() === 'keyboard';
      const opacity = focus ? labelOpacity(node,focus) : keyboardFocus ? 1 : node.depthOpacity ?? 1;
      const highlight = !pointerInput && entry.link && (keyboardFocus || node.id === pointedLink);
      // Fade a whole label at a time. Applying a mask to a panned layer
      // clips the first letters on the side that crossed the old viewport.
      const cy=y-dy+(viewOffset?.y??0)+rect.h/2;
      const safe=viewOffset?.lower==null || row.pivot ? 1 :
        clamp(Math.min(cy-viewOffset.upper,viewOffset.lower-cy)/28,0,1);
      const alpha=entry.alpha*(row.reveal??1)*safe;
      if (safe<.15) entry.button.tabIndex=-1;
      entry.wrap.style.opacity = String(alpha * (highlight ? 1 : opacity));
      entry.wrap.style.zIndex = String(priority);
      entry.wrap.style.pointerEvents = (pointerInput || entry.link) && showName && label.interactive && alpha > .15 ? 'auto':'none';
      if (restoreFocus === node.id && !entry.button.disabled && entry.alpha>.3) {
        restoring = true;
        entry.button.focus({preventScroll:true});
        restoring = false;
        restoreFocus = null;
      }
    }
    for (const [id,e] of entries) {
      if (visible.has(id)) continue;
      if (!caseMap && !keepAttachment) e.side=null;
      if (e.wrap.hidden) continue;
      e.wrap.hidden = true; e.alpha = 0;
      if (e.pointerBox) clearPointerBox(e);
      e.position = null;e.photoShift=null;
    }
  }
  function visibleBounds() {
    return [...entries.values()].filter(e => !e.wrap.hidden && e.position && e.alpha>.3).map(e => e.position);
  }
  function containsPoint(id,x,y) {
    const entry = entries.get(id);
    if (!entry || entry.wrap.hidden || entry.alpha <= .15) return false;
    return [entry.position,entry.markBounds].some(b =>
      b && x >= b.x && x <= b.x+b.w && y >= b.y && y <= b.y+b.h);
  }
  function refreshHrefs() {
    for (const [id,{button}] of entries) {
      if (button.tagName!=='A') continue;
      const link=linkFor({id});
      if (link) { button.href=link.href; button.target=link.target; }
    }
  }
  return {render,visibleBounds,containsPoint,captionSizes,focusNode,refreshHrefs,
    pointLink(id){pointedLink=id;},
    beginViewChange(){manualView=true; zoomCheck=false;},
    // With reduced motion, keep the orbit stable but resolve collisions once
    // after a zoom brings two fixed-size captions together.
    checkAfterZoom(){zoomCheck=true; nextObstructionCheck=performance.now()+180;}};
}
