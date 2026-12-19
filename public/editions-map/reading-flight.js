// One native camera and one live flower, from selection through reading
// and back. Offsets are applied after projection, including to hit testing.
const clamp = (x,a,b) => Math.max(a,Math.min(x,b));
const mix = (a,b,t) => a+(b-a)*t;
const settle = t => 1-(1+8*t)*Math.exp(-8*t);

export function readingFlight(host,graph,scene,labels,reduced) {
  const layer = host.querySelector('.map-label-layer');
  let subject, depth, age=0, from, start, offset={x:0,y:0};
  let returning=false, instant=false, lastSize='', anchor;
  let scaleX=1, scaleY=1, blend=0, lastId;
  function capture() {
    from={...offset,scaleX,scaleY,blend};
    start=anchor=null;
    age=0;
  }
  function enter(project,controller,animated) {
    capture();
    depth=controller;
    subject=project;
    lastId=project.id;
    instant=!animated;
    returning=false;
    scene.setPointer(null);
    graph.pointer(null);
    scene.setFocusedIdleSpeed(.21);
    graph.setOrbitSpeedScale(.21);
    if (instant) {
      graph.setReducedMotion(true);
      scene.setReducedMotion(true);
    }
    host.style.touchAction='pan-y pinch-zoom';
    host.dataset.reading='true';
    window.frameElement.removeAttribute('data-project-framed');
    layer.style.overflow='visible';
  }
  function leave() {
    if (!subject) return;
    capture();
    subject=depth=undefined;
    returning=true;
    instant=false;
    host.style.touchAction='';
    delete host.dataset.reading;
    window.frameElement.removeAttribute('data-project-framed');
    graph.setOrbitSpeedScale(1);
    scene.setFocusedIdleSpeed(0);
    graph.setReducedMotion(reduced.matches);
    scene.setReducedMotion(reduced.matches);
    layer.style.opacity='';
    layer.inert=false;
  }

  // Fit the full route, with safe margins for captions. A long stem is
  // free to pass behind the article. Keep the two ends of the last link
  // within the opening even in narrow, high-zoom camera orientations.
  function destination(mark,parent,direction,box,w,h,top) {
    const chain=[mark,parent,direction].filter(p=>p && p.nearDistance>=0);
    const xs=chain.map(p=>(p.x-mark.x)/scaleX),ys=chain.map(p=>(p.y-mark.y)/scaleY);
    const lo=Math.min(...ys), hi=Math.max(...ys);
    const left=Math.min(...xs), right=Math.max(...xs);
    const wide=w>=840;
    const sx=clamp((w*(wide?.72:.67))/Math.max(1,right-left),.2,wide?1.29:1);
    const sy=clamp((h-top-92)/Math.max(1,hi-lo),.2,wide?1.05:1);
    const rx=box ? box.x+box.w/2-mark.x : 0;
    const ry=box ? box.y+box.h/2-mark.y : 0;
    const half=Math.min(w/2,(box?.w??0)/2+12);
    const mid=w*.5-(left+right)*sx*.5;
    const group=w*.5-((parent?.x??mark.x)-mark.x)*sx/scaleX*.4;
    const center=wide ? mix(mid,group,.33)+rx*.52 : w*.5+rx*.15;
    const x=clamp(center,Math.max(half,rx+18),Math.min(w-half,w+rx-18));
    const cy=(top+h)*.5-(lo+hi)*sy*.5;
    const y=clamp(cy+ry,top+24,h-38);
    return {x,y,rx,ry,sx,sy};
  }
  function project(points,dt,w,h) {
    const mark = subject && points.find(p=>p.id===subject.id && p.nearDistance>=0);
    const sizeKey=w+'/'+h+'/'+depth?.heroHeight;
    if (lastSize!==sizeKey && !returning) {
      lastSize=sizeKey;
      capture();
    }
    if (mark || returning) age+=dt;
    const t=instant || reduced.matches ? 1 : clamp(age/(returning?.58:.78),0,1);
    const a=settle(t)/settle(1);
    blend=mix(from.blend,returning ? 0:1,a);
    if (mark) {
      const parent=points.find(p=>p.id===subject.parentId);
      const direction=points.find(p=>p.id===graph.focusedId);
      const box=labels.visibleBounds().find(b=>b.id===subject.id);
      const top=depth.topInset,slot=depth.heroHeight;
      if (!anchor || (!anchor.ready && box)) {
        anchor=destination(mark,parent,direction,box,w,slot,top);
        anchor.ready=!!box;
        start??={x:mark.x+offset.x,y:mark.y+offset.y};
      }
      if (box && !box.sliding && depth.collapse===0) {
        const k=instant || reduced.matches ? 1 : 1-Math.exp(-dt*12);
        anchor.rx=mix(anchor.rx,box.x+box.w/2-mark.x,k);
        anchor.ry=mix(anchor.ry,box.y+box.h/2-mark.y,k);
        anchor.x=clamp(anchor.x,Math.max(box.w/2+10,anchor.rx+20),Math.min(w-box.w/2-10,w+anchor.rx-20));
      }
      scaleX=mix(from.scaleX,anchor.sx,a);
      scaleY=mix(from.scaleY,anchor.sy,a);
      const dest={x:anchor.x-anchor.rx,y:anchor.y-anchor.ry};
      const arc=Math.sin(Math.PI*a)*Math.min(22,Math.abs(start.y-dest.y)*.1);
      const x=mix(start.x,dest.x,a),y=mix(start.y,dest.y,a)-arc;
      // The old thumbnail and new hub follow one screen-space trajectory.
      depth.origin={x,y};
      if (!depth.hasTip && anchor.ready && blend>.995) {
        depth.hasTip=true;
        window.frameElement.setAttribute('data-project-framed','');
        depth.refresh();
      }
      const {hub,travel}=depth;
      offset={x:(hub?mix(x,hub.x,travel):x)-mark.x,y:(hub?mix(y,hub.y,travel):y)-mark.y};
      if (instant && anchor.ready && graph.previewId===subject.parentId) {
        instant=false;
        age=1;
        graph.setReducedMotion(reduced.matches);
        scene.setReducedMotion(reduced.matches);
      }
    } else if (returning) {
      offset={x:from.x*(1-a), y:from.y*(1-a)};
      scaleX=mix(from.scaleX,1,a);
      scaleY=mix(from.scaleY,1,a);
      if (t>=1) returning=false;
    }
    scene.setStructureScale(scaleX,scaleY);
    layer.style.transform=subject || returning ? 'translate3d('+offset.x+'px,'+offset.y+'px,0)' : '';
    return offset;
  }
  function write(points,w,h,focus,preview) {
    const boundary=depth ? mix(h+40,depth.heroHeight,blend) : mix(h+40,h*.44,blend);
    const top=depth ? depth.topInset*blend : 0;
    const fit=anchor?.ready && !anchor.fitted && blend>.72;
    if (fit) anchor.fitted=true;
    labels.render(points,w,h,focus,preview,{...offset,upper:top,lower:boundary,reading:true},subject?.id,top,fit);
    if (!subject) return;
    const alpha=depth.heroType;
    layer.style.opacity=String(alpha);
    layer.inert=alpha<.12;
  }
  return {
    enter,leave,project,write,
    get active() { return !!subject || returning; },
    get id() { return subject?.id; },
    get depth() { return depth; },
    get blend() { return blend; },
    get selected() { return lastId; },
    get collapsed() { return Math.min(1,blend*1.15); }
  };
}
