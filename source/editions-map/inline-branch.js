// Add inline branches to the native frame before its shared 3D paint and pick pass.
import {SectionBloom, restingBranchGreen, activeBranchGreen, activeBranchBlue as portfolioInk} from './vendor/graph-runtime.js?v=08f317d6';
import {attachedLabelBox} from './labels.js?v=e9529ff9';
import {blueTip as update} from './branch-colours.js?v=72d2189d';
export {portfolioInk};
const NODE = 16, EDGE = 20;
const hintStroke=.55, hintOpacity=.46, hintRadius=1.6, hintAlpha=.82;
const activeInk = green => green ? activeBranchGreen : portfolioInk;
const clamp = (x, lo, hi) => Math.max(lo, Math.min(x, hi));
const mix = (a, b, t) => a + (b - a) * t;
const budReach = ring => 1 + .14*ring;
function tipInk(green, ring) {
  const rest=green ? restingBranchGreen : update;
  if (!ring) return rest;
  const active=activeInk(green);
  return rest.map((channel,i)=>mix(channel,active[i],ring));
}

// Start at rest, reach peak speed one quarter of the way through the
// interval, then settle at the tip with zero velocity.
const grow = t => 1-(1+4*t)*(1-t)**4;
const originOffset = {dx:0,dy:0,depth:0};
function travelWeight(anchor,start,end,view) {
  let distance;
  if (view?.project) {
    const a=view.project(anchor.x+start.dx,anchor.y+start.dy,start.depth);
    const b=view.project(anchor.x+end.dx,anchor.y+end.dy,end.depth);
    distance=Math.hypot(a.x-b.x,a.y-b.y);
  } else {
    distance=Math.hypot(start.dx-end.dx,start.dy-end.dy,start.depth-end.depth);
  }
  return Math.sqrt(clamp(distance/160,0,1));
}
function motionAt(value,wait=0) {
  return {target:value,value,speed:0,duration:0,elapsed:0,wait};
}
function advanceMotion(m,target,seconds,dt,reduced) {
  if (reduced) {
    m.value=m.target=target;
    m.duration=m.speed=m.wait=0;
    return;
  }
  if (target!==m.target) {
    m.from=m.value; m.startSpeed=m.speed;
    m.target=target; m.elapsed=0;
    m.duration=seconds*Math.sqrt(Math.abs(target-m.from));
    if (!target || m.from || m.speed) m.wait=0;
  }
  const delay=Math.min(dt,m.wait);
  m.wait-=delay;
  m.elapsed+=dt-delay;
  if (m.elapsed>=m.duration) {
    m.value=target; m.speed=0;
    return;
  }
  const t=m.elapsed/m.duration, u=1-t, delta=target-m.from;
  // Carry the current velocity into a reversal. The extra term and its
  // derivative both vanish at arrival, even after several quick reversals.
  const value=m.from+delta*grow(t)+m.startSpeed*m.duration*t*u**4;
  m.value=clamp(value,0,1);
  m.speed=m.value===value ? delta/m.duration*20*t*u**3+m.startSpeed*u**3*(1-5*t) : 0;
}
function followStem(offsets,geometry) {
  if (!offsets) return;
  for (const [id,tip] of offsets) {
    if (tip.angle!=null) Object.assign(tip,geometry.fanOffset(tip.angle,tip.radius,id,tip.rank));
  }
}
function fitHints(layout,fitted,anchor,view,reduced) {
  layout.from=layout.offsets;
  layout.fitted=fitted;
  layout.offsets=new Map(layout.from);
  layout.durations=new Map();
  layout.elapsed=layout.endTime=0;
  for (const [id,end] of fitted) {
    const start=layout.from.get(id) ?? originOffset;
    const weight=travelWeight(anchor,start,end,view);
    const seconds=reduced || !weight ? 0 : .135+.16*weight;
    layout.durations.set(id,seconds);
    layout.endTime=Math.max(layout.endTime,seconds);
  }
  if (!layout.endTime) { layout.offsets=fitted; layout.from=null; }
}

function color(buffer, offset, alpha = 1) {
  const channel = i => Math.round(10000*buffer[offset+i])/10000;
  return `color(display-p3 ${channel(0)} ${channel(1)} ${channel(2)} / ${alpha})`;
}
function reserve(buffer, count) {
  if (count <= buffer.length) return buffer;
  return new buffer.constructor(2 ** Math.ceil(Math.log2(count)));
}

// A photo should carry its visible bud farther out along the same stem.
function extendsHint(center,bud,photo) {
  const bx=bud.x-center.x, by=bud.y-center.y, length=Math.hypot(bx,by);
  if (length<1) return true;
  const px=photo.x-center.x, py=photo.y-center.y;
  const along=(px*bx+py*by)/length;
  return along>=1.12*length && along>=.92*Math.hypot(px,py);
}

// Each petal retains a sector in its parent's frame even when the current
// view sees that frame edge-on. Projection is scored when choosing a pose.
const fanHalfAngle=1.28;

function forwardSector(anchor,center,item,view) {
  // A tilted depth layer can have a forward interval entirely on one side
  // of zero. Sample the whole cone before deciding it has enough room.
  function forward(angle) {
    const end=view.fanOffset(angle,40,item.id,item.fanRank);
    return forwardAmount(center,view.project(anchor.x+end.dx,anchor.y+end.dy,end.depth),view)>=.25;
  }
  if (forward(0)) {
    function limit(side) {
      if (forward(side*fanHalfAngle)) return side*fanHalfAngle;
      let lo=0,hi=fanHalfAngle;
      for (let i=0;i<6;i++) {
        const mid=(lo+hi)/2;
        if (forward(side*mid)) lo=mid; else hi=mid;
      }
      return side*lo;
    }
    return {minAngle:limit(-1),maxAngle:limit(1)};
  }
  let start=null,best=null;
  for (let i=0;i<=32;i++) {
    const angle=fanHalfAngle*(i/16-1);
    if (forward(angle)) {
      start??=angle;
      if (!best || angle-start>best.maxAngle-best.minAngle) best={minAngle:start,maxAngle:angle};
    } else start=null;
  }
  return best;
}

function forwardAmount(center,tip,view) {
  const x=tip.x-center.x, y=tip.y-center.y, len=Math.hypot(x,y);
  if (len<.01) return 1;
  const radial=view.growthRadial ?? view.growth, tangent=view.growthTangent ?? view.growth;
  return Math.min(x*radial.x+y*radial.y,x*tangent.x+y*tangent.y)/len;
}

function coveredInOpenFan(view,id) {
  const works=new Set(view.marks.filter(n=>n.branchParent===id && n.kind==='project').map(n=>n.id));
  return view.marks.some(mark=>{
    const rx=mark.r*Math.min(1,mark.aspect || 1), ry=mark.r*Math.min(1,1/(mark.aspect || 1));
    return view.boxes.some(box=>{
      if (!works.has(mark.id) && !works.has(box.id)) return false;
      const w=Math.max(0,Math.min(mark.x+rx,box.x+box.w)-Math.max(mark.x-rx,box.x));
      const h=Math.max(0,Math.min(mark.y+ry,box.y+box.h)-Math.max(mark.y-ry,box.y));
      return w*h>Math.max(8,.06*4*rx*ry);
    });
  });
}

// A project's compact and open poses share one parent-local 3D stem.
function compactFan(anchor,items,open,width,height,view,previous,orbitRoom=0) {
  const offsets=new Map(), tips=[];
  const boxes=view?.boxes?.filter(box=>box.kind!=='retiring-project') ?? [];
  const owner=view?.marks?.findLast(n=>n.id===anchor.id);
  const marks=(view?.obstacles ?? view?.marks ?? []).filter(n=>n.id!==anchor.id && n.kind!=='retiring-project' && n.branchParent!==anchor.id);
  const origin=view?.project?.(anchor.x,anchor.y,0);
  const segments=[];
  const range=origin && open ? Math.max(20,...Array.from(open.values(),v=>{
    const end=view.project(anchor.x+v.dx,anchor.y+v.dy,v.depth);
    return Math.hypot(end.x-origin.x,end.y-origin.y);
  }))+10 : 0;
  function reservePath(points) {
    for (let i=1;i<points.length;i++) {
      const a=points[i-1],b=points[i],dx=b.x-a.x,dy=b.y-a.y,len=Math.hypot(dx,dy);
      if (len<.1 || Math.min(a.x,b.x)>origin.x+range || Math.max(a.x,b.x)<origin.x-range ||
          Math.min(a.y,b.y)>origin.y+range || Math.max(a.y,b.y)<origin.y-range) continue;
      segments.push({x:a.x,y:a.y,ux:dx/len,uy:dy/len,len});
    }
  }
  if (origin) for (const path of view.paths ?? []) {
    if (path.source!==anchor.id || path.kind!=='hint') reservePath(path.points);
  }
  function sharedTrack(points) {
    // Crossings and the common origin are intentional. Only count a length
    // that travels beside another curve in almost the same direction.
    let run=0,longest=0;
    for (let i=1;i<points.length;i++) {
      const a=points[i-1], b=points[i],dx=b.x-a.x,dy=b.y-a.y,len=Math.hypot(dx,dy);
      if (len<.01) continue;
      const steps=Math.ceil(len/5);
      for (let j=0;j<steps;j++) {
        const t=(j+.5)/steps,x=a.x+dx*t,y=a.y+dy*t;
        const near=Math.hypot(x-origin.x,y-origin.y)>9 && segments.some(s=>{
          if (Math.abs(dx*s.ux+dy*s.uy)<.92*len) return false;
          const vx=x-s.x,vy=y-s.y,along=vx*s.ux+vy*s.uy;
          return along>=-1 && along<=s.len+1 && Math.abs(vx*s.uy-vy*s.ux)<3.4;
        });
        run=near ? run+len/steps : 0;
        longest=Math.max(longest,run);
      }
    }
    return Math.max(0,longest-6)**2*.75;
  }
  const pathFor=(work,offset,p)=>view.hintPath?.(work,offset) ?? [origin,p];
  function clearance(dx,dy) {
    return Math.max(0,6-Math.hypot(Math.max(0,dx),Math.max(0,dy))-Math.min(0,Math.max(dx,dy)))**2;
  }
  function onOwner(p) {
    if (!owner) return false;
    const aspect=owner.aspect || 1;
    return Math.abs(p.x-owner.x)<owner.r*Math.min(1,aspect)+2 &&
      Math.abs(p.y-owner.y)<owner.r*Math.min(1,1/aspect)+2;
  }
  function obstruction(p) {
    const inset=Math.min(p.x,width-p.x,p.y,height-p.y);
    let score=6*Math.max(0,5-inset)**2;
    if (owner) {
      const aspect=owner.aspect || 1;
      score+=clearance(Math.abs(p.x-owner.x)-owner.r*Math.min(1,aspect)-3,
        Math.abs(p.y-owner.y)-owner.r*Math.min(1,1/aspect)-3);
    }
    for (const b of boxes) {
      const pad=b.kind==='project' ? orbitRoom : 0;
      score+=clearance(Math.abs(p.x-b.x-b.w/2)-b.w/2-pad,Math.abs(p.y-b.y-b.h/2)-b.h/2-pad);
    }
    for (const m of marks) {
      const pad=m.kind==='project' ? orbitRoom : 0;
      score+=Math.max(0,m.r+5+pad-Math.hypot(p.x-m.x,p.y-m.y))**2;
    }
    return score;
  }
  function spacing(p,angle) {
    let score=0;
    const px=p.x-origin.x,py=p.y-origin.y,reach=Math.hypot(px,py);
    for (const other of tips) {
      const ox=other.x-origin.x,oy=other.y-origin.y,otherReach=Math.hypot(ox,oy);
      score+=6*Math.max(0,10-Math.hypot(p.x-other.x,p.y-other.y))**2;
      if (px*ox+py*oy>0 && reach && otherReach) {
        const across=Math.abs(px*oy-py*ox)/Math.max(reach,otherReach);
        score+=4*Math.max(0,6-across)**2;
      }
      score+=1800*Math.max(0,.22-Math.abs(angle-other.angle))**2;
    }
    return score;
  }
  // After photos retract, reserve every still-clear tip before moving any
  // covered one. The other skills keep the exact arrangement already seen.
  if (previous && view?.project) for (const [id,offset] of previous) {
    const p=view.project(anchor.x+offset.dx,anchor.y+offset.dy,offset.depth);
    const end=open?.get(id);
    if (!end || forwardAmount(origin,p,view)<.10 ||
        !extendsHint(origin,p,view.project(anchor.x+end.dx,anchor.y+end.dy,end.depth))) continue;
    const path=pathFor(id,offset,p);
    if (obstruction(p)>4 || spacing(p,offset.angle)>4 || sharedTrack(path)>5) continue;
    offsets.set(id,offset); tips.push({...p,angle:offset.angle}); reservePath(path);
  }
  for (const item of items) {
    if (offsets.has(item.id)) continue;
    const id='hint:'+anchor.id+'|'+item.id;
    const end=open?.get(item.id);
    if (!end) { offsets.set(item.id,{id,dx:0,dy:0,depth:0}); continue; }
    // Keep the bud in its own sector between neighbouring mature stems.
    // A broad fan must still read as a fan when its flowers are folded.
    let lo=end.minAngle,hi=end.maxAngle;
    for (const other of open.values()) {
      const gap=other.angle-end.angle, middle=end.angle+gap/2, pad=Math.min(.09,Math.abs(gap)*.25);
      if (gap<0) lo=Math.max(lo,middle+pad);
      if (gap>0) hi=Math.min(hi,middle-pad);
    }
    function tip(turn,scale) {
      const angle=clamp(end.angle+turn,lo,hi);
      const radius=end.radius*.45*scale;
      const rank=item.fanRank;
      return {id,angle,radius,rank,...view.fanOffset(angle,radius,item.id,rank)};
    }
    let best=tip(0,1),bestScore=Infinity,bestPoint;
    const photo=view.project(anchor.x+end.dx,anchor.y+end.dy,end.depth);
    function search(turns,scales,requireExtension=true) {
      for (const turn of turns) for (const scale of scales) {
        const change=turn*turn*100+(scale-1)**2*28;
        if (change>=bestScore) continue;
        const candidate=tip(turn,scale);
        const p=view.project(anchor.x+candidate.dx,anchor.y+candidate.dy,candidate.depth);
        const forward=forwardAmount(origin,p,view);
        const extendsBud=extendsHint(origin,p,photo);
        if (requireExtension && (forward<.10 || !extendsBud)) continue;
        let score=change+obstruction(p)+spacing(p,candidate.angle)+(onOwner(p) ? 1e6 : 0);
        if (!requireExtension) score+=4000*Math.max(0,.10-forward)**2+(extendsBud ? 0 : 150);
        if (score<bestScore) score+=sharedTrack(pathFor(item.id,candidate,p));
        if (score<bestScore) {best=candidate; bestPoint=p; bestScore=score;}
      }
    }
    if (view?.project) {
      search([0,-.12,.12,-.27,.27],[1,.83,1.18,.64,1.38]);
      // Use the room along the future stem first. Even at a screen edge the
      // dot should stay on the same side of its skill as the photograph.
      if (!bestPoint || obstruction(bestPoint)+spacing(bestPoint,best.angle)>4)
        search([0,-.36,.36,-.55,.55],[.4,.58,.78,1.2,1.5,1.73]);
      if (!bestPoint || onOwner(bestPoint))
        search([0,-.24,.24,-.5,.5,-.78,.78],[1,.72,1.3,.48,1.65,1.94],false);
    }
    offsets.set(item.id,best);
    if (bestPoint) {tips.push({...bestPoint,angle:best.angle}); reservePath(pathFor(item.id,best,bestPoint));}
  }
  return offsets;
}

// Keep each open fan in its chosen direction; new fans search the remaining space.
function placeFan(anchor, items, obstacles, width, height, view, previousPoses, images, fitPhoneCaptions, planned, visibleHints) {
  const crowded = width < 600 && items.length >= 4;
  const step = crowded ? clamp(Math.min(width,height)*.235, 77, 115) : clamp(Math.min(width,height)*.15, 44, 108);
  const projected = view.project;
  const center=projected(anchor.x,anchor.y,0);
  const visibleSectors=items.map(item=>forwardSector(anchor,center,item,view));
  const valid=visibleSectors.filter(Boolean);
  const sectorWidth=Math.max(...valid.map(s=>s.maxAngle))-Math.min(...valid.map(s=>s.minAngle));
  const minimumWidth=sectorWidth>=1 ? .16 : 1;
  const fullSector={minAngle:-fanHalfAngle,maxAngle:fanHalfAngle};
  const sectors=visibleSectors.map(s=>s && s.maxAngle-s.minAngle>=minimumWidth ? s : fullSector);
  const neutral=forwardSector(anchor,center,{},view);
  const base=neutral && neutral.maxAngle-neutral.minAngle>=1 ? neutral : fullSector;
  const spread=Math.min(.9*(base.maxAngle-base.minAngle),.68*Math.max(1,items.length-1));
  let seed = 2166136261;
  for (let i=0; i<anchor.id.length; i++) seed = Math.imul(seed^anchor.id.charCodeAt(i),16777619);
  const phase = 2*Math.PI*(seed>>>0)/4294967296;
  // Shape each fan once, then test that same silhouette in the available space.
  const spokes = items.map((_,i) => {
    const row = Math.floor(i/6), col = i%6, count = Math.min(6,items.length-row*6);
    const side = count > 1 ? col/(count-1)-.5 : 0;
    const lobe = phase + 2.8*Math.PI*side + .87*row;
    const angle = side*spread + (row%2)*.13 - .10*Math.sin(lobe);
    const reach = (1+.52*row) * (1.025+.14*Math.cos(lobe)+.055*Math.sin(phase+2.4*i));
    return {angle,reach};
  });
  const buds=items.map(item=>{
    const tip=visibleHints?.get(item.id);
    if (tip) return projected(anchor.x+tip.dx,anchor.y+tip.dy,tip.depth);
  });
  const newIds = new Set(items.map(item=>item.id));
  const marks = (view?.marks ?? obstacles).filter(n=>n.kind!=='project' && n.kind!=='retiring-project' && n.kind!=='project-hint' && !newIds.has(n.id) && n.opacity >= .12);
  const boxes = (view?.boxes ?? []).filter(box=>box.kind!=='project' && box.kind!=='retiring-project');
  const owner=marks.findLast(mark=>mark.id===anchor.id);
  const carried = items.map(item => {
    const previous=previousPoses.get(item.id);
    if (previous && previous.parent!==anchor.id) return view?.boxes?.find(box=>box.id===item.id);
  });
  function candidate(i, angle, radius) {
    const {minAngle,maxAngle}=sectors[i];
    angle=clamp(angle,minAngle,maxAngle);
    // Phone framing includes the opened photos. Give a crowded flower room
    // to grow even when its parent is near the edge before the camera moves.
    radius=Math.max(radius,step*spokes[i].reach*(crowded ? .82 : .52));
    const rank=items[i].fanRank;
    const {dx,dy,depth}=view.fanOffset(angle,radius,items[i].id,rank);
    const p = projected(anchor.x+dx,anchor.y+dy,depth);
    const r = (items[i].shape === 'image' ? 11 : 4)*(p.scale ?? 1)+2;
    const captionWidth = Math.min(width*.38,8+items[i].title.length*6.6);
    const prior=planned?.get(items[i].id);
    const directionCost=prior ? 5200*Math.max(0,.92-Math.cos(angle-prior.angle))**2 : 0;
    const distance=Math.max(1,Math.hypot(p.x-center.x,p.y-center.y));
    const tip={dx,dy,depth,angle,radius,rank,minAngle,maxAngle,x:p.x,y:p.y,r,captionWidth,directionCost,hidden:p.nearDistance<0,
      distance,ux:(p.x-center.x)/distance,uy:(p.y-center.y)/distance};
    const label=carried[i];
    if (label) {
      const horizontal=label.side==='left' || label.side==='right';
      const gap=r+1;
      const x=horizontal ? (label.side==='left' ? p.x-gap-label.w : p.x+gap) : p.x-label.w*label.alignment;
      const y=horizontal ? p.y-label.h*(label.alignment??.5) : label.side==='above' ? p.y-gap-label.h : p.y+gap;
      tip.caption={x:clamp(x,8,width-8-label.w),y:clamp(y,8,height-8-label.h),w:label.w,h:label.h};
    }
    return tip;
  }
  function cost(p, otherTips = []) {
    const border = Math.min(p.x,width-p.x,p.y,height-p.y)-p.r;
    // The phone camera fits the opened works. Its pre-open border is a soft
    // preference, or all outward petals get pinned to the same short radius.
    let score = p.directionCost+(crowded ? .18 : 14)*Math.max(0,12-border)**2 + (p.hidden ? 1e8 : 0);
    score+=40000*Math.max(0,.25-forwardAmount(center,p,view))**2;
    if (owner) {
      const aspect=owner.aspect || 1;
      const footprint=Math.min(owner.r*Math.min(1,aspect)/Math.max(.001,Math.abs(p.ux)),
        owner.r*Math.min(1,1/aspect)/Math.max(.001,Math.abs(p.uy)));
      score+=85*Math.max(0,footprint+p.r+14-p.distance)**2;
    }
    // Shared projects keep the label edge they had on the previous branch.
    // Choose an opening where that existing label will fit with the new fan.
    if (p.caption) {
      const a=p.caption;
      for (const b of [...boxes,...otherTips.map(t=>t.caption).filter(Boolean)]) {
        const x=Math.max(0,Math.min(a.x+a.w,b.x+b.w)-Math.max(a.x,b.x));
        const y=Math.max(0,Math.min(a.y+a.h,b.y+b.h)-Math.max(a.y,b.y));
        score+=12*x*y;
      }
    }
    for (const box of boxes) {
      // Signed distance to the label rectangle, including its interior.
      const dx = Math.abs(p.x-box.x-box.w/2)-box.w/2, dy = Math.abs(p.y-box.y-box.h/2)-box.h/2;
      const gap = Math.hypot(Math.max(0,dx),Math.max(0,dy)) + Math.min(0,Math.max(dx,dy));
      score += 32*Math.max(0,p.r+6-gap)**2;
    }
    for (const other of marks) {
      const gap = Math.hypot(p.x-other.x,p.y-other.y);
      score += Math.max(0,25+p.r+other.r-gap)**2 + 65/(1+gap);
    }
    for (const q of otherTips) {
      const gap = Math.hypot(p.x-q.x,p.y-q.y);
      const clearance = crowded ? 32 : 22;
      score += 12*Math.max(0,clearance+p.r+q.r-gap)**2;
      // Different lengths can put two clear photos on nearly the same ray.
      // Leave enough angle for their stems to be readable while unfolding.
      if (p.ux*q.ux+p.uy*q.uy>0) {
        const spacing=Math.min(p.distance,q.distance)<.8*Math.max(p.distance,q.distance) ? .37 : .23;
        score+=8000*Math.max(0,spacing-Math.abs(p.ux*q.uy-p.uy*q.ux))**2;
      }
      if (crowded) {
        // Two captions on the same horizontal band need more room. On a
        // narrow screen, the taller open sectors are often the clearer fit.
        const roomX = (p.captionWidth+q.captionWidth)*.5+p.r+q.r+8;
        const roomY = p.r+q.r+30;
        const separation = Math.hypot((p.x-q.x)/roomX,(p.y-q.y)/roomY);
        score += 5500*Math.max(0,1-separation)**2;
      }
    }
    return score;
  }
  function fitsSpoke(i,p,others) {
    // Front and back layers can share an azimuth. Preserve the angular
    // span of the entire flower while fitting each photo and its caption.
    let lo=p.angle,hi=p.angle;
    for (const q of others) {
      if (p.ux*q.ux+p.uy*q.uy>=.987 || Math.hypot(p.x-q.x,p.y-q.y)<=p.r+q.r+2) return false;
      lo=Math.min(lo,q.angle);hi=Math.max(hi,q.angle);
    }
    return hi-lo>=Math.min(1,.24*others.length) && (!buds[i] || extendsHint(center,buds[i],p));
  }
  let best = Infinity, points;
  if (planned && items.every(item=>planned.has(item.id))) {
    // The same keyed layout produced the visible hints. Refine these tips
    // for the current captions (including shared ones) instead of picking
    // an unrelated orientation when the user opens the skill.
    points=items.map((item,i)=>{
      const tip=planned.get(item.id);
      return candidate(i,tip.angle,tip.radius);
    });
  } else for (const length of [1,.76,1.18,.57,1.45]) {
    for (const turn of [0,-.14,.14,-.30,.30,-.52,.52]) {
      const direction=clamp(turn+(base.maxAngle+base.minAngle)/2,
        base.minAngle-spokes[0].angle,base.maxAngle-spokes[spokes.length-1].angle), trial=[];
      let score = 18*Math.abs(1-length)+30*turn*turn;
      for (let i = 0; i < items.length; i++) {
        const spoke = spokes[i];
        const p = candidate(i,direction+spoke.angle,step*length*spoke.reach);
        score += cost(p,trial);
        trial.push(p);
      }
      if (!points || score < best) { best = score; points = trial; }
    }
  }
  // A dense label field can cover a single tip of an otherwise clear fan.
  // Move just that tip to a nearby free opening, keeping the rest in place.
  if (boxes.length || crowded) for (let i=0;i<points.length;i++) {
    const seed = points[i], others = points.filter((_,j)=>i!==j);
    let score = cost(seed,others);
    if (score < 25) continue;
    for (const turn of [0,-.14,.14,-.3,.3,-.5,.5,-.74,.74,-1,1]) {
      for (const scale of [1,.86,1.14,.7,1.3,.56,1.46]) {
        const p = candidate(i,seed.angle+turn,seed.radius*scale);
        if (!fitsSpoke(i,p,others)) continue;
        const trial = cost(p,others) + .008*((p.dx-seed.dx)**2 + (p.dy-seed.dy)**2);
        if (trial < score) { score = trial; points[i] = p; }
      }
    }
  }
  if (fitPhoneCaptions && view?.captionSizes?.size) {
    // Keep the chosen silhouette wherever the actual fitted captions have room.
    // A shared project's attachment is fixed for its entire visible lifetime.
    const aspects=items.map(item=>view.imageAspect?.(images.indexOf(item.thumb)) || 1);
    function footprint(x,y,r,aspect) {
      const rx=Math.max(3,r*Math.min(1,aspect)), ry=Math.max(3,r*Math.min(1,1/aspect));
      return {x:x-rx,y:y-ry,w:2*rx,h:2*ry};
    }
    function overlap(a,b,pad=0) {
      return Math.max(0,Math.min(a.x+a.w+pad,b.x+b.w)-Math.max(a.x-pad,b.x))*
        Math.max(0,Math.min(a.y+a.h+pad,b.y+b.h)-Math.max(a.y-pad,b.y));
    }
    const background=marks.map(m=>footprint(m.x,m.y,m.r,m.aspect||1));
    const captions=Array(items.length), pictures=points.map((p,i)=>footprint(p.x,p.y,p.r-2,aspects[i]));
    const changes=items.map((_,i)=>i).sort((a,b)=>Number(!!carried[b])-Number(!!carried[a]) || items[a].id.localeCompare(items[b].id));
    function neighbors(i) {
      return {
        labels:boxes.concat(captions.filter((box,j)=>j!==i && box)),
        marks:background.concat(pictures.filter((_,j)=>j!==i))
      };
    }
    function fit(i,p,nearby) {
      const size=view.captionSizes.get(items[i].id), old=carried[i];
      if (!size) return {cost:0};
      const image=footprint(p.x,p.y,p.r-2,aspects[i]);
      let imageCost=0;
      for (const label of nearby.labels) imageCost+=8*overlap(image,label,2);
      for (const mark of nearby.marks) imageCost+=8*overlap(image,mark,2);
      const attachments=old ? [[old.side,old.alignment]] : [
        ['right',.5],['left',.5],['above',.5],['below',.5],['above',.12],['below',.12],['above',.88],['below',.88]
      ];
      let best={cost:Infinity};
      for (const [side,alignment] of attachments) {
        const box=attachedLabelBox(p.x,p.y,image.w/2,image.h/2,size.w,size.h,side,alignment);
        box.x=clamp(box.x,8,width-8-box.w);
        box.y=clamp(box.y,8,height-8-box.h);
        let cost=imageCost+4*overlap(box,image);
        for (const label of nearby.labels) cost+=8*overlap(box,label)+overlap(box,label,5);
        for (const mark of nearby.marks) cost+=8*overlap(box,mark,2);
        if (cost<best.cost) best={cost,box};
      }
      return best;
    }
    const coversMark=(a,b)=>overlap(a,b)>.2*Math.min(a.w*a.h,b.w*b.h);
    for (const i of changes) captions[i]=fit(i,points[i],neighbors(i)).box;
    function refine(i,revisit) {
      const seed=points[i],others=points.filter((_,j)=>j!==i);
      const nearby=neighbors(i), image=pictures[i];
      let best=fit(i,seed,nearby);
      if (!best.box) return;
      const blocked=nearby.labels.some(label=>overlap(best.box,label)>1 || coversMark(image,label)) ||
        nearby.marks.some(mark=>coversMark(best.box,mark) || coversMark(image,mark));
      if (best.cost>18 && (!revisit || blocked)) {
        const baseCost=cost(seed,others);
        const turns=[0,-.18,.18,-.38,.38,-.64,.64,-.96,.96,-1.35,1.35];
        const scales=[1,.86,1.15,.68,1.33,.55,1.58];
        // Leave room for the actual thumbnail and caption, including when
        // a shared project arrives with a fixed label attachment.
        if (blocked) {
          scales.push(1.9,2.3,2.7);
        }
        for (const turn of turns) {
          for (const scale of scales) {
            const p=candidate(i,seed.angle+turn,seed.radius*scale);
            if (!fitsSpoke(i,p,others)) continue;
            const penalty=.012*((p.dx-seed.dx)**2+(p.dy-seed.dy)**2)+Math.max(0,cost(p,others)-baseCost);
            if (penalty>=best.cost) continue;
            const result=fit(i,p,nearby);
            if (result.cost+penalty<best.cost) { best={cost:result.cost+penalty,box:result.box}; points[i]=p; }
          }
        }
      }
      captions[i]=best.box;
      const tip=points[i];
      pictures[i]=footprint(tip.x,tip.y,tip.r-2,aspects[i]);
    }
    for (const i of changes) refine(i,false);
    // A later project's new position can cover an earlier project. Recheck
    // the completed fan and only search again for positions still blocked.
    for (const i of changes.reverse()) refine(i,true);
  }
  return new Map(items.map((item,i)=>[item.id,points[i]]));
}

export function createInlineBranch(entities) {
  const groups = new Map(), drags = new Map(), draggable = new Map(), hoverWeights = new Map();
  const compactLayouts = new Map();
  const bloom = new SectionBloom();
  let bloomingId = null;
  let activationOrder=0;
  let section, drag, poses = new Map(), nodeBuffer = new Float32Array(), edgeBuffer = new Float32Array();
  let hintWidth,hintHeight,plannedWidth,plannedHeight,displayedHints,levelReveal=0,hadProjects=false,recheckAfter=0,lastPreview;
  let hintPresence=motionAt(0), hintWeight=0;
  let manualView=false;
  let nodeGreen = new Uint8Array();
  function apply(frame, branches, width, height, dt, reduced, {hoveredId,hoveredWire,highlights,linkedMarks,wireWeight,
    time,ringSettings,ringAlpha,hintBranches,hintReveal=0,getHintView,getBranchGeometry}) {
    if (hintBranches) {
      displayedHints=hintBranches;
      hintWeight=hintReveal;
      if (section!==frame.focusedId || !hintPresence.value && !hintPresence.target) hintPresence=motionAt(1);
    }
    advanceMotion(hintPresence,hintBranches ? 1 : 0,.21,dt,reduced);
    const tipScale=hintPresence.value;
    levelReveal=hintWeight*tipScale;
    if (!hintBranches && !tipScale) displayedHints=null;
    if (frame.focusedId !== section && (frame.focusedId || !groups.size && !displayedHints)) {
      groups.clear(); drags.clear(); hoverWeights.clear(); poses.clear(); compactLayouts.clear(); drag = null;
      section = frame.focusedId;
      manualView=false;
      hadProjects=false; recheckAfter=section ? 1.15 : 0;
    }
    if (width!==hintWidth || height!==hintHeight) {
      if (hintWidth!=null && frame.focusedId) recheckAfter=1.15;
      const aspectChanged=(width<height)!==(plannedWidth<plannedHeight);
      const framingChanged=(width<600)!==(plannedWidth<600);
      if (plannedWidth==null || aspectChanged || framingChanged ||
          Math.abs(width-plannedWidth)>.12*plannedWidth || Math.abs(height-plannedHeight)>.12*plannedHeight) {
        manualView=false;
        for (const layout of compactLayouts.values()) {
          // Keep the displayed pose while fitting the new viewport. A phone
          // rotation must never send an existing cluster back to zero length.
          layout.open=null; layout.from=null; layout.needsCheck=true;
          layout.reframed=true;
        }
        plannedWidth=width; plannedHeight=height;
      }
      hintWidth=width; hintHeight=height;
    }
    if (frame.previewId!==lastPreview) {
      if (frame.previewId) recheckAfter=Math.max(recheckAfter,reduced ? dt*2 : 1);
      lastPreview=frame.previewId;
    }
    draggable.clear();
    if (!section) return frame;
    for (const [id, spec] of branches ?? []) {
      const group = groups.get(id) ?? {progress:0,motions:new Map()};
      if (!group.open) {
        group.order=++activationOrder;
        group.fitDelay=frame.phoneFraming && !frame.projectHero ? .58 : 0;
      }
      group.spec = spec;
      groups.set(id, group);
    }
    for (const [id, group] of groups) {
      group.open = !!branches?.has(id);
      group.progress=0;
      for (const m of group.motions.values()) {
        advanceMotion(m,Number(group.open),group.open ? m.openTime : m.openTime*.62,dt,reduced);
        group.progress=Math.max(group.progress,m.value);
      }
      if (!group.open && !group.progress) {
        groups.delete(id);
        for (const [child,d] of drags) if (d.parent === id) drags.delete(child);
        if (drag?.parent === id) drag = null;
      }
    }
    if (hadProjects && !groups.size && frame.focusedId) recheckAfter=reduced ? dt : .78;
    hadProjects=groups.size>0;
    if (recheckAfter>0) {
      recheckAfter=Math.max(0,recheckAfter-dt);
      if (!recheckAfter) for (const layout of compactLayouts.values()) layout.needsCheck=true;
    }
    if (!groups.size) {
      hoverWeights.clear(); poses.clear();
      if (!displayedHints?.size) return frame;
    }
    const rootSlot = frame.nodes.findLastIndex(n => n.id === section && n.kind === 'direction');
    if (rootSlot < 0) return frame;

    const nodes = frame.nodes.slice(), edges = frame.edges.slice(), native = frame.packed;
    const slots = new Map(), obstacles = [], sources = new Map();
    for (let i = 0; i < nodes.length; i++) {
      const n = nodes[i];
      if (n.interactive || n.kind === 'tag' || n.kind === 'direction') slots.set(n.id,i);
      if (groups.size && n.opacity >= .4) obstacles.push(n);
    }
    if (groups.size) for (let i = 0; i < frame.edges.length; i++) {
      const e = edges[i];
      if (e.sourceIndex !== rootSlot || e.kind !== 'contains') continue;
      if (!sources.has(e.target)) sources.set(e.target,{base:null,layers:[]});
      const stem=sources.get(e.target);
      if (stem.base==null && e.t0===0 && e.t1===1) stem.base=i;
      else stem.layers.push(i);
    }
    const sourceEdges = [...sources.values()];
    let hintCount=0,plannedThisFrame=false;
    for (const spec of displayedHints?.values() ?? []) {
      const ai=slots.get(spec.id);
      if (ai==null) continue;
      const anchor=nodes[ai];
      let layout=compactLayouts.get(spec.id);
      if (!layout) {
        layout={offsets:compactFan(anchor,spec.neighbors,null,width,height)};
        compactLayouts.set(spec.id,layout);
      }
      // Keep the chosen polar coordinates on the moving skill. Only the parent
      // stem transports them; orbiting changes their projection in scene.paint.
      const geometry=getBranchGeometry?.(spec.id);
      if (geometry) {
        followStem(layout.open,geometry);
        followStem(layout.fitted,geometry);
        followStem(layout.from,geometry);
      }
      if ((!layout.fitted || layout.reframed || layout.needsCheck && !manualView) && hintReveal>.15 && (layout.open || !plannedThisFrame) &&
          !groups.get(spec.id)?.progress) {
        const view=getHintView?.(spec.id);
        if (view?.fanOffset && view.boxes?.some(b=>b.id===spec.id)) {
          if (!layout.open) {
            const measured=getHintView(spec.id,spec.neighbors);
            layout.open=placeFan(anchor,spec.neighbors,obstacles,width,height,measured,poses,frame.images,frame.phoneFraming || width<600);
            plannedThisFrame=true;
          }
          // Make room for the desktop orbit during this check so the tip
          // can retain its attachment while the nearby project moves.
          const orbitRoom=frame.phoneFraming || reduced ? 0 : 12;
          const fitted=compactFan(anchor,spec.neighbors,layout.open,width,height,view,layout.fitted && !layout.reframed && layout.offsets,orbitRoom);
          fitHints(layout,fitted,anchor,view,reduced);
          layout.reframed=false; layout.needsCheck=false;
        }
      }
      if (layout.from) {
        // The tips appear with the native skill. As its caption arrives,
        // ease into any short correction needed to clear the text.
        layout.elapsed+=dt;
        if (reduced || layout.elapsed>=layout.endTime) { layout.offsets=layout.fitted; layout.from=null; }
        else for (const [id,end] of layout.fitted) {
          const start=layout.from.get(id) ?? originOffset, duration=layout.durations.get(id);
          const f=duration ? grow(Math.min(1,layout.elapsed/duration)) : 1;
          layout.offsets.set(id,{id:end.id,dx:mix(start.dx,end.dx,f),dy:mix(start.dy,end.dy,f),depth:mix(start.depth,end.depth,f)});
        }
      }
      hintCount+=spec.neighbors.length;
    }
    // Only closed skills have preview dots.
    const hoveredSkill = !frame.projectHero && hoveredId!==frame.previewId && hintBranches?.has(hoveredId)
      ? hoveredId : null;
    if (bloomingId!==hoveredSkill) {
      const tips=compactLayouts.get(hoveredSkill)?.offsets;
      bloom.set(tips ? [...tips.values()] : [],time,reduced ? 0 : ringSettings.sectionRingStagger);
      bloomingId=hoveredSkill;
    }
    bloom.step(time,reduced ? 0 : ringSettings.hoverFadeDuration);
    const previousPoses = poses;
    poses = new Map();
    let budget = 0, extraRows = 0;
    for (const {spec} of groups.values()) {
      budget += spec.neighbors.length;
      for (const work of spec.neighbors) {
        for (const other of work.connections?.keys() ?? []) {
          extraRows++;
          if (entities.get(other).kind === 'project') hintCount++;
        }
      }
    }
    nodeBuffer = reserve(nodeBuffer,(nodes.length+budget+hintCount)*NODE);
    nodeGreen = reserve(nodeGreen,nodes.length+budget+hintCount);
    nodeGreen.set(native.nodeGreen.subarray(0,nodes.length));
    const rowsPerStem = Math.max(1, ...sourceEdges.map(stem => 1+stem.layers.length));
    edgeBuffer = reserve(edgeBuffer,(edges.length+budget*rowsPerStem+extraRows+hintCount)*EDGE);
    nodeBuffer.set(native.nodes.subarray(0,nodes.length*NODE));
    edgeBuffer.set(native.edges.subarray(0,edges.length*EDGE));
    const nodeIds = native.nodeIds.slice(0,nodes.length), edgeLinks = native.edgeLinks?.slice(0,edges.length) ?? [];
    const outline = native.outline ?? [0,0,0];

    function addEdge(ai,bi,type,alpha,sourceRow,role,connection) {
      const a = nodes[ai], b = nodes[bi], j = edges.length*EDGE;
      const row = sourceRow != null ? frame.edges[sourceRow] : null;
      const t0 = row?.t0 ?? 0, t1 = row?.t1 ?? 1;
      const family = activeInk(a.green), crossLink=role==='cross';
      if (row) {
        // Keep the native spoke's travelling alpha gradient and timing.
        edgeBuffer.set(native.edges.subarray(sourceRow*EDGE,(sourceRow+1)*EDGE),j);
        edgeBuffer.set(family,j+8); edgeBuffer.set(family,j+12);
      } else if (type === 'hint') {
        const ink=tipInk(a.green,b.ringWeight);
        edgeBuffer.set([0,0,0,0,hintStroke,hintStroke,0,0,...ink,hintOpacity,...ink,hintOpacity,0,0,width,height],j);
      } else if (crossLink) {
        // Both ends of a project's straight link take the destination branch's color.
        const weight = Math.max(hoverWeights.get(b.id) ?? 0, highlights.get(a.id) ?? 0, wireWeight(connection));
        const restingInk = a.green ? restingBranchGreen : update;
        const ink = restingInk.map((channel,i) => mix(channel,family[i],weight));
        const stroke = mix(.54,.68,weight), opacity = mix(.38,.82,weight);
        edgeBuffer.set([0,0,0,0,stroke,stroke,0,0,...ink,opacity,...ink,opacity,0,0,width,height],j);
      } else {
        edgeBuffer.set([0,0,0,0,1,1,0,0,...family,.62,...family,.62,0,0,width,height],j);
      }
      if (role === 'stem' && type === 'primary') {
        const weight = hoverWeights.get(b.id) ?? 0;
        edgeBuffer[j+11] = mix(edgeBuffer[j+11], .72, weight);
        edgeBuffer[j+15] = mix(edgeBuffer[j+15], .84, weight);
      }
      const x1 = mix(a.x,b.x,t0), y1 = mix(a.y,b.y,t0), x2 = mix(a.x,b.x,t1), y2 = mix(a.y,b.y,t1);
      edgeBuffer.set([x1,y1,x2,y2],j);
      const restWidth=edgeBuffer[j+4], unfold=b.branchUnfold;
      if (role==='stem' && unfold!=null && unfold<1) {
        // One full-length stroke leaves the tip and becomes the project stem.
        // The moving glints remain separate paint layers on the same path.
        const ink=tipInk(a.green,b.ringWeight);
        for (const [widthSlot,stop] of [[4,8],[5,12]]) {
          edgeBuffer[j+widthSlot]=mix(hintStroke,edgeBuffer[j+widthSlot],unfold);
          for (let c=0;c<3;c++) edgeBuffer[j+stop+c]=mix(ink[c],edgeBuffer[j+stop+c],unfold);
          edgeBuffer[j+stop+3]=mix(hintOpacity*levelReveal*a.opacity,edgeBuffer[j+stop+3],unfold);
        }
      } else {
        edgeBuffer[j+11] *= alpha; edgeBuffer[j+15] *= alpha;
      }
      edges.push({source:a.id,target:b.id,kind:type,crossLink,connection,green:a.green,sourceIndex:ai,targetIndex:bi,sourceX:a.x,sourceY:a.y,
        targetX:b.x,targetY:b.y,x1,y1,x2,y2,t0,t1,restWidth,width:edgeBuffer[j+4],endWidth:edgeBuffer[j+5],
        continues:edgeBuffer[j+6] === 1,opacity:1,fromColor:color(edgeBuffer,j+8,edgeBuffer[j+11]),
        toColor:color(edgeBuffer,j+12,edgeBuffer[j+15])});
      edgeLinks.push([a.id,b.id,t0,t1,ai,bi,a.x,a.y,b.x,b.y,type,a.green]);
    }
    function accent(slot, amount) {
      const n = nodes[slot], j = slot*NODE;
      const hover = activeInk(n.green);
      for (let c=0;c<3;c++) nodeBuffer[j+4+c] = mix(nodeBuffer[j+4+c],hover[c],amount);
      if (n.shape === 'square') {
        n.r = nodeBuffer[j+2] = Math.max(n.r, mix(2,3.5,amount)*n.opacity);
      }
      n.color = color(nodeBuffer,j+4);
    }

    // Keep closing tips attached while the next branch opens.
    const morphingTips = new Set();
    const ordered = [...groups.values()].sort((a,b) => Number(b.open)-Number(a.open) || b.order-a.order);
    for (const group of ordered) {
      const ai = slots.get(group.spec.id);
      if (ai == null) continue;
      const anchor = nodes[ai] = {...nodes[ai],branchAnchor:group.open};
      const items = group.spec.neighbors;
      if (group.width !== width || group.height !== height) {
        // In a wide project header the camera spreads the same branch as
        // the window widens. Replanning the fan would move the project twice.
        const keepFan = frame.projectHero && width > 840 && group.width > 840 && group.height === height;
        group.resized = group.width != null && !keepFan;
        group.reflowTime = group.resized || !frame.focusArrived ? 1.4 : 0;
        group.nextCheck = group.resized ? .55 : .35;
        group.width = width; group.height = height;
        group.offsets ??= new Map(); group.transfers ??= new Map();
      }
      // Keep the opening attached through a resize. Once the new canvas has
      // been drawn, place it against the new viewport and fly from its last pose.
      let view, reflow = false;
      if (manualView) group.reflowTime=0;
      if (group.open && group.reflowTime > 0) {
        group.reflowTime -= dt;
        group.nextCheck -= dt;
        if (group.nextCheck <= 0) {
          group.nextCheck = .35;
          view = group.spec.layoutView?.();
          reflow = !!view?.fanOffset && (group.resized || items.some(item => {
            const offset = group.offsets.get(item.id);
            if (!offset || drags.has(item.id)) return false;
            const p = view.project(anchor.x+offset.dx,anchor.y+offset.dy,offset.depth);
            const r = 11*p.scale+3;
            return p.nearDistance < 0 || Math.min(p.x,width-p.x,p.y,height-p.y) < r;
          }));
          if (reflow) {
            group.offsets.clear();
            group.resized=false;
          }
        }
      }
      // The phone's eye now contains the open petals. If that flight placed
      // a caption over a photo, fit once against the actual view.
      if (!manualView && group.open && group.fitDelay>0 && group.progress===1 && group.reflowTime<=0 && !drag) {
        group.fitDelay=Math.max(0,group.fitDelay-dt);
        if (!group.fitDelay) {
          view ??=group.spec.layoutView?.();
          if (view?.fanOffset && coveredInOpenFan(view,anchor.id)) {
            reflow=true;
            group.offsets.clear();
          }
        }
      }
      anchor.branchLayoutSettling = group.open && group.reflowTime > 0;
      const acquired = items.filter(item=>!group.offsets.has(item.id));
      if (acquired.length) {
        const occupied = obstacles.slice();
        for (const item of items) {
          const kept = group.offsets.get(item.id);
          if (kept) occupied.push({id:item.id,x:anchor.x+kept.dx,y:anchor.y+kept.dy,r:8,opacity:1});
        }
        view ??= group.spec.layoutView?.();
        // A cross-direction tap can precede the destination's first frame.
        // Wait for its projection before choosing and saving mobile positions.
        if (!view?.fanOffset) continue;
        const layout=compactLayouts.get(anchor.id);
        // Reproject the previous fan on its new stem and keep the normal
        // collision checks. A later resize or reflow uses the live plan.
        const plan = group.spec.returnPlan;
        const returning = plan && !group.resized && acquired.every(({id}) =>
          Number.isFinite(plan.get(id)?.angle) && Number.isFinite(plan.get(id)?.radius));
        group.spec.returnPlan = null;
        // After manual camera movement, reopening a previously visible flower
        // uses the same petals, even if their screen-space order has changed.
        const placed=manualView && acquired.every(item=>layout?.open?.has(item.id))
          ? layout.open
          : placeFan(anchor,acquired,occupied,width,height,view,previousPoses,frame.images,
            frame.phoneFraming || width < 600,returning ? plan : layout?.open,layout?.offsets);
        for (const item of acquired) group.offsets.set(item.id,placed.get(item.id));
        if (layout) {
          layout.open ??= new Map();
          for (const [id,offset] of group.offsets) layout.open.set(id,offset);
          // On a rapid first tap, a project can open before its preview has
          // been laid out. Use its actual positions for the return as well.
          if (!layout.fitted || layout.reframed) {
            fitHints(layout,compactFan(anchor,items,layout.open,width,height,view),anchor,view,reduced);
            layout.reframed=false; layout.needsCheck=false;
          }
        }
      }
      for (const [rank,item] of items.entries()) {
        // Keep siblings as the small resting tips in the case opening.
        // The full fan and every project remain available on the homepage.
        if (frame.projectHero && frame.projectHero !== item.id) continue;
        const tip = compactLayouts.get(anchor.id)?.offsets.get(item.id);
        const offset = group.offsets.get(item.id);
        if (!offset) continue;
        let motion=group.motions.get(item.id);
        if (!motion) {
          const start=tip ?? originOffset;
          motion=motionAt(0,Math.min(rank,5)*.024);
          motion.openTime=.25+.21*travelWeight(anchor,start,offset,view);
          group.motions.set(item.id,motion);
          advanceMotion(motion,Number(group.open),motion.openTime,dt,reduced);
          group.progress=Math.max(group.progress,motion.value);
        } else if (reflow) {
          motion.openTime=.25+.21*travelWeight(anchor,tip ?? originOffset,offset,view);
        }
        const fraction=motion.value;
        const id = item.id;
        if (tip) morphingTips.add(tip.id);
        const previous = previousPoses.get(item.id);
        if (!reduced && reflow && previous?.parent === anchor.id) {
          group.transfers.set(item.id,{dx:previous.x-anchor.x,dy:previous.y-anchor.y,
            worldZ:previous.worldZ,layoutOffset:previous.layoutOffset,time:0});
        }
        const shift = drags.get(item.id);
        const dx = offset.dx + (shift?.parent === anchor.id ? shift.dx : 0);
        const dy = offset.dy + (shift?.parent === anchor.id ? shift.dy : 0);
        const transfer = group.transfers.get(item.id);
        const handoff = transfer && !reduced ? 1-(1-transfer.time)**3 : 1;
        const ringWeight = tip && fraction<1 ? bloom.weight(tip.id) : 0;
        const reach = tipScale*budReach(ringWeight);
        const localX = mix((tip?.dx??0)*reach,dx,fraction);
        const localY = mix((tip?.dy??0)*reach,dy,fraction);
        const x = anchor.x + (transfer ? mix(transfer.dx,localX,handoff) : localX);
        const y = anchor.y + (transfer ? mix(transfer.dy,localY,handoff) : localY);
        const pose = {x,y,parent:anchor.id};
        if (transfer) {
          if (handoff === 1) group.transfers.delete(item.id);
          else transfer.time = Math.min(1,transfer.time+dt/.32);
        }
        const imageSlot = item.thumb ? frame.images.indexOf(item.thumb) : -1;
        const shape = item.shape==='image' && imageSlot>=0 ? 'image' : item.shape==='ring' ? 'ring' : 'square';
        const sv = shape==='image' ? 3 : shape==='ring' ? 2 : 1;
        const restRadius = shape==='image' ? 11 : item.shape==='square' || shape==='ring' ? 4 : 2;
        // A click can arrive mid-bloom. Start each photograph from its own
        // current tip instead of resetting the whole fan to resting dots.
        const radius = mix(tip ? mix(hintRadius,SectionBloom.radius,ringWeight) : 0,restRadius,fraction);
        const opacity = anchor.opacity*mix(tip ? mix(hintAlpha,ringAlpha,ringWeight)*levelReveal : 0,1,fraction);
        const silhouette = tip && sv===3 && fraction<1 ? 5+fraction : sv;
        // The case header keeps the route active but the thumbnail at rest.
        const activePath = group.open && hoveredId === item.id;
        const highlighted = activePath && !frame.projectHero;
        const j = nodes.length*NODE, bi = nodes.length;
        const outlineOpacity = sv === 3 ? .4*opacity : 0;
        const green = !!anchor.green;
        nodeGreen[bi] = Number(green);
        const fill = tipInk(green,ringWeight);
        nodeBuffer.set([x,y,radius,silhouette,...fill,opacity,0,0,width,height,imageSlot,outlineOpacity,0,0],j);
        const node = {...item,id,x,y,r:radius,restRadius,shape,shapeValue:silhouette,green,homeReach:0,opacity,interactive:group.open,
          color:color(nodeBuffer,j+4),imageStrokeColor:sv===3 ? color(outline,0) : null,
          imageStrokeOpacity:outlineOpacity,branchChild:true,branchParent:anchor.id,
          branchParentIndex:ai,branchDepthOffset:mix((tip?.depth??0)*reach,offset.depth,fraction),branchPose:pose,branchLayout:offset,
          branchUnfold:tip ? fraction : undefined,photoReveal:fraction,ringWeight,
          branchFromZ:transfer?.worldZ,branchFromOffset:transfer?.layoutOffset,branchHandoff:handoff};
        nodes.push(node); nodeIds.push(id);
        const captionOpacity = clamp((fraction-.12)/.88,0,1)*anchor.opacity;
        node.label={id,text:item.title,x,y,radius,alpha:captionOpacity,opacity:captionOpacity,full:true,interactive:group.open,
          focusable:group.open,hovered:highlighted && !hoveredWire,style:highlighted?'hovered':'related'};
        slots.set(id,bi); poses.set(id,pose);
        const prev = hoverWeights.get(id) ?? 0, allLinks = Number(activePath && !hoveredWire);
        const h = reduced ? allLinks : mix(prev,allLinks,1-Math.exp(-dt*14));
        hoverWeights.set(id,h);
        const markHighlight = Math.max(h,linkedMarks.get(id) ?? 0);
        if (!frame.projectHero && markHighlight>.0001) accent(bi,markHighlight);
        obstacles.push({...node,x:anchor.x+dx,y:anchor.y+dy});
        if (group.open) draggable.set(id,{parent:anchor.id});
        const template = sourceEdges[rank % sourceEdges.length];
        addEdge(ai,bi,'primary',fraction,template?.base,'stem');
        if (template) for (const row of template.layers) addEdge(ai,bi,'primary',fraction,row);
      }
      accent(ai,group.progress);
    }
    function addHint(ai,item,tip,blend,ringWeight,connection) {
      const anchor=nodes[ai];
      const shapeValue=ringWeight>0 ? 2 : 1;
      const reach=tipScale*budReach(ringWeight);
      const x=anchor.x+tip.dx*reach, y=anchor.y+tip.dy*reach;
      const fill=tipInk(anchor.green,ringWeight);
      const r=mix(hintRadius,SectionBloom.radius,ringWeight), opacity=blend*mix(hintAlpha,ringAlpha,ringWeight);
      const bi=nodes.length, j=bi*NODE;
      nodeGreen[bi]=Number(anchor.green);
      nodeBuffer.set([x,y,r,shapeValue,...fill,opacity,0,0,width,height,-1,0,0,0],j);
      nodes.push({id:tip.id,kind:'project-hint',workId:item.id,fanRank:item.fanRank,connection,x,y,r,shape:shapeValue===2?'ring':'square',shapeValue,ringWeight,
        green:anchor.green,homeReach:0,opacity,interactive:false,color:color(nodeBuffer,j+4),
        branchChild:true,branchParent:anchor.id,branchParentIndex:ai,branchPose:{},
        branchDepthOffset:tip.depth*reach});
      nodeIds.push(tip.id);
      addEdge(ai,bi,'hint',blend,undefined,'hint',connection);
      slots.set(item.id,bi);
      return bi;
    }
    if (levelReveal>0) for (const spec of displayedHints?.values() ?? []) {
      const ai=slots.get(spec.id);
      if (ai==null) continue;
      const anchor=nodes[ai];
      const blend=levelReveal*anchor.opacity;
      const compact=compactLayouts.get(spec.id)?.offsets;
      for (const item of spec.neighbors) {
        const tip=compact?.get(item.id);
        if (!tip || morphingTips.has(tip.id)) continue;
        addHint(ai,item,tip,blend,bloom.weight(tip.id));
      }
    }
    for (const id of poses.keys()) {
      const selected = slots.get(id), project = nodes[selected];
      const reveal = project.photoReveal*project.opacity;
      for (const [otherId,connection] of project.connections ?? []) {
        let ai = slots.get(otherId);
        if (ai == null) {
          // The paired project lives on the closed flower. Keep it as a bud
          // on its real parent, using the same moving stem as local hints.
          const peer = entities.get(otherId), parent = slots.get(peer.parentId);
          const geometry = getBranchGeometry?.(peer.parentId);
          if (parent == null || !geometry) continue;
          const tip = {id:'hint:'+peer.parentId+'|'+otherId,...geometry.fanOffset(0,42,otherId)};
          ai = addHint(parent,peer,tip,reveal*nodes[parent].opacity,0,connection);
        }
        addEdge(ai,selected,connection.kind,reveal,undefined,'cross',connection);
      }
    }
    return {...frame,nodes,edges,packed:{...native,nodes:nodeBuffer,nodeGreen,edges:edgeBuffer,nodeCount:nodes.length,
      edgeCount:edges.length,nodeIds,edgeLinks}};
  }
  return {
    apply,
    hasSkillLayout(id){return !!compactLayouts.get(id)?.fitted;},
    beginViewChange(){manualView=true;},
    beginDrag(id,x,y) {
      const n = draggable.get(id);
      if (!n) return false;
      const shift = drags.get(id);
      drag = {id,parent:n.parent,x,y,dx:shift?.parent===n.parent?shift.dx:0,dy:shift?.parent===n.parent?shift.dy:0};
      return true;
    },
    dragTo(x,y) {
      if (drag) drags.set(drag.id,{parent:drag.parent,dx:drag.dx+x-drag.x,dy:drag.dy+y-drag.y});
    },
    endDrag(cancelled=false) {
      if (drag && cancelled) drags.set(drag.id,{parent:drag.parent,dx:drag.dx,dy:drag.dy});
      drag = null;
    }
  };
}
