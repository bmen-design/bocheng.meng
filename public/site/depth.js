import {connectMapInput} from './case-map-input.js?v=37ced10836';

const clamp = x => Math.max(0,Math.min(1,x));
const ease = x => { const t=clamp(x); return t*t*(3-2*t); };
const ramp = (a,b,x) => ease((x-a)/(b-a));
const mix = (a,b,t) => a+(b-a)*t;
const reduced = matchMedia('(prefers-reduced-motion: reduce)');

// An image may decode several screens before it is read. Cue its plate from
// the viewport instead. No spacer, scroll interception or transformed anchor.
function cueReading(study, signal, lift) {
  if (!window.IntersectionObserver || reduced.matches || document.hidden) return;
  const targets = study.querySelectorAll(
    '.study-info > .c-gBwTof, .study-facts > div, [data-chapter-heading], ' +
    '.case-body > :is(p, h3, h4, blockquote, ul, ol), .case-gallery, .soundwalk-feature, ' +
    '[data-case-section] > .study-chapter-copy > .c-gBwTof > p'
  );
  // Leave a sliver at the foot of the page. A trackpad that pauses on the
  // first pixel of a plate must not use up its entire reveal off-screen.
  const inset = 16;
  const height = document.documentElement.clientHeight;
  const pending = new Set();
  // Measure in the final position of the paper. A restored or already visible
  // piece must never dim for a frame while the observer attaches.
  for (const el of targets) {
    const top = el.getBoundingClientRect().top - (el.closest('[data-case-intro]') ? lift : 0);
    if (top >= height || (!scrollY && top > height-inset && el.matches('.case-gallery'))) pending.add(el);
  }
  function finish(el) {
    delete el.dataset.arrival;
    delete el.dataset.entering;
    el.style.removeProperty('--entry-wait');
    pending.delete(el);
    if (!pending.size) observer.disconnect();
  }
  const observer = new IntersectionObserver(entries => {
    let row = 0, block = 0, lastArt;
    for (const {target:el, isIntersecting, boundingClientRect:r, rootBounds} of entries) {
      if (!pending.has(el) || el.hasAttribute('data-entering')) continue;
      if (!isIntersecting && r.top >= 0) continue;
      observer.unobserve(el);
      // A fragment jump, restoration or fast fling lands on readable content.
      if (r.top < (rootBounds?.height ?? innerHeight) * .56 ||
          reduced.matches || document.hidden || el.matches(':focus-within')) {
        finish(el);
        continue;
      }
      const type = el.dataset.arrival;
      const aligned = type === 'art' && lastArt != null && Math.abs(r.top-lastArt)<1;
      const order = type === 'row' ? row++ : aligned ? block-1 : block++;
      if (type === 'art') lastArt = r.top;
      if (order) el.style.setProperty('--entry-wait', Math.min(4,order) * 32 + 'ms');
      el.dataset.entering = '';
    }
  }, {rootMargin: '0px 0px -' + inset + 'px 0px'});
  for (const el of pending) {
    el.dataset.arrival = el.matches('.case-gallery, .soundwalk-feature') ? 'art' :
      el.matches('h3, h4') ? 'heading' : el.closest('.study-info, .study-index') ? 'row' : 'copy';
    observer.observe(el);
  }
  const end = event => {
    if (event.animationName.startsWith('read-in-') && pending.has(event.target)) finish(event.target);
  };
  study.addEventListener('animationend', end, {signal});
  study.addEventListener('animationcancel', end, {signal});
  study.addEventListener('focusin', event => {
    const el = event.target.closest('[data-arrival]');
    if (el) { observer.unobserve(el); finish(el); }
  }, {signal});
  // In the narrow layout these are the same headings and notes, moved back
  // into the article. Never leave a rail cue attached to a moving heading.
  matchMedia('(width > 840px)').addEventListener('change', () => {
    for (const el of pending) {
      if (!el.closest('.study-chapter-copy')) continue;
      observer.unobserve(el);
      finish(el);
    }
  }, {signal});
  const clear = () => {
    observer.disconnect();
    pending.forEach(finish);
  };
  signal.addEventListener('abort', clear, {once:true});
  reduced.addEventListener('change', clear, {signal,once:true});
}

// Exact solution of a damped oscillator over one frame. Impulses come from
// measured scroll displacement, so touch, trackpad and keyboard behave alike.
function spring(rate,damping) {
  let x=0,v=0;
  return (target,dt,snap=false) => {
    if (snap) { x=target; v=0; return x; }
    const f=rate*Math.sqrt(1-damping*damping);
    const e=Math.exp(-damping*rate*dt), c=Math.cos(f*dt), s=Math.sin(f*dt)/f;
    const distance=x-target, d=damping*rate;
    x=target+e*((c+d*s)*distance+s*v);
    v=e*((c-d*s)*v-rate*rate*s*distance);
    if (Math.abs(x-target)<.003 && Math.abs(v)<.03) {x=target;v=0;}
    return x;
  };
}
export function mountDepth(study,home,signal,animate) {
  const map=study.querySelector('[data-case-backdrop]');
  const spacer=study.querySelector('[data-hero-stage]');
  const bar=document.querySelector('.site-shell');
  const windows=[...study.querySelectorAll('[data-reveal-window]')];
  const names=windows.map(w=>w.nextElementSibling.dataset.chapterId);
  const title=study.querySelector('.c-dUFvmU');
  const info=study.querySelector('.study-info');
  const sticky=[title,info,...study.querySelectorAll('.study-chapter-copy')];
  const heroGlass={}, chapterGlass={};
  home.lens=heroGlass;
  map.lens=chapterGlass;
  const depth={travel:0,collapse:0,heroType:1,heroHeight:spacer.offsetHeight,topInset:bar.offsetHeight,
    hasTip:false,hub:null,refresh:schedule,present};
  // Let the pinned column trail by at most half a CSS pixel each way.
  // A slow, near-critical response filters wheel steps and reversals.
  const indexFollow=spring(8,.999), lip=spring(16,.78), orbit=spring(32,.99);
  // Smooth optical depth itself, so a wheel step past an entire opening
  // does not flash a sharp intermediate frame. One reversible response.
  const defocus=spring(24,.999);
  const blue=document.documentElement.dataset.branch==='blue';
  let lastW=0, lastH=0;
  let raf=0, lastTime=0, lastY=scrollY, speed=0, start=0, presented=false;
  let previousIndex=-1,chapterLabel;
  let entering=animate, deepEntry=false;
  let firstDraw=0;
  const motionOff=()=>reduced.matches || document.hidden;
  function schedule() {
    if (!raf && !signal.aborted) raf=requestAnimationFrame(update);
  }
  const measure=new ResizeObserver(schedule);
  for (const el of [spacer,bar,study,...sticky,...windows]) measure.observe(el);
  const opts={passive:true,signal};
  for (const event of ['scroll','resize','pageshow']) window.addEventListener(event,schedule,opts);
  window.visualViewport?.addEventListener('resize',schedule,opts);
  reduced.addEventListener('change',schedule,{signal});
  document.addEventListener('visibilitychange',schedule,{signal});
  window.addEventListener('message',({source,origin,data})=>{
    if (origin!==location.origin || source!==map.contentWindow) return;
    if (data?.type==='case-map:ready') study.reading.publish();
    if (data?.type==='case-map:jump') study.reading.jump(data.id);
  },{signal});
  // Keyboard navigation must not strand focus behind a picture.
  connectMapInput(map,event=>{
    if (!event.target.matches(':focus-visible')) return;
    const b=event.target.getBoundingClientRect();
    const f=map.getBoundingClientRect();
    const x=f.left+b.left+b.width/2, y=f.top+b.top+b.height/2;
    if (document.elementFromPoint(x,y)===map) return;
    const rect=windows[Math.max(0,previousIndex)].getBoundingClientRect();
    scrollBy({top:rect.top+rect.height/2-y,behavior:'instant'});
  });
  map.addEventListener('case-map-runtime-ready',()=>{
    map.caseMapRuntime.setActive(true);
    study.reading.publish();
    schedule();
  },{signal});
  map.addEventListener('load',schedule,{signal});
  // The camera reports the projected hub, including the original response to
  // orbit and drag. The old tip and the new junction share this exact point.
  map.chapterHub=(x,y)=>{
    depth.hub={x,y:y-8+(map.caseMapRuntime?.carry??0)};
    if (!firstDraw) { firstDraw=performance.now(); schedule(); }
  };
  map.junction=()=>{
    if (!depth.origin || !depth.hub || depth.travel>=1 || motionOff()) return null;
    return {
      x:(depth.origin.x-depth.hub.x)*(1-depth.travel),
      y:(depth.origin.y-depth.hub.y)*(1-depth.travel)
    };
  };
  function present() {
    if (signal.aborted) return;
    presented=true;
    start=performance.now();
    lastY=scrollY;
    deepEntry=lastY>spacer.offsetHeight;
    if (motionOff() || scrollY>2) entering=false;
    update(start);
    cueReading(study, signal, parseFloat(study.style.getPropertyValue('--arrival')) || 0);
  }

  function update(now) {
    cancelAnimationFrame(raf);
    raf=0;
    if (signal.aborted) return;
    const h=document.documentElement.clientHeight, w=document.documentElement.clientWidth;
    if (!h || !w) return;
    const y=Math.max(0,window.scrollY);
    // The first notch after a rest is still motion, not a jump to a new
    // scene. Only restoration, large seeks and layout changes snap the orbit.
    const dt=lastTime && now-lastTime<160 ? Math.min(.05,Math.max(.001,(now-lastTime)/1000)) : 1/60;
    // Mobile browser chrome can resize the page during a swipe. Preserve
    // the focus and its velocity while that edge moves past the viewport.
    const reflow=w!==lastW || Math.abs(h-lastH)>Math.min(h,lastH)*.24;
    const snap=motionOff() || !presented || !lastTime || reflow || Math.abs(y-lastY)>h*1.8;
    lastW=w;
    lastH=h;
    const pose=orbit(y,dt,snap);
    const change=y-lastY;
    speed=snap ? 0 : mix(speed,Math.max(-2700,Math.min(2700,change/dt)),1-Math.exp(-dt*17));
    if (!change && Math.abs(speed)<.25) speed=0;
    lastTime=now;
    lastY=y;
    const desktop=study.hasAttribute('data-study-stack');
    const hero=spacer.getBoundingClientRect();
    const top=bar.getBoundingClientRect().bottom;
    const rail=info.getBoundingClientRect();
    const firstText=title.getBoundingClientRect();
    const rects=windows.map(el=>el.getBoundingClientRect());
    const slots=rects.map(r=>r.top+r.height/2-h*.5);
    depth.heroHeight=hero.height;
    depth.topInset=top;
    if (motionOff()) entering=false;
    const age=presented ? Math.max(0,(now-start)/1000) : 0;
    const clock=entering ? clamp(age/.76) : 1;
    const advance=1-(1+8*clock)*Math.exp(-8*clock);
    const rise=entering ? clamp(advance/(1-9*Math.exp(-8))) : 1;
    if (clock===1) entering=false;
    const lift=(1-rise)*Math.max(0,h-hero.height+32)*(1-ramp(0,hero.height*.62,y));
    // Never translate the fixed map or the scroll container. Native page
    // scrolling remains available, including during the initial handoff.
    study.style.setProperty('--arrival',lift.toFixed(2)+'px');
    study.style.setProperty('--paper-alpha',String(ramp(.02,.55,rise)));
    const sway=lip(Math.tanh(speed/1250),dt,snap);
    const carry=indexFollow(.5*Math.tanh(speed/1400),dt,snap);
    study.style.setProperty('--stack-carry',desktop ? carry.toFixed(2)+'px' : '0px');
    let index=0;
    while (index+1<slots.length && slots[index+1]<=0) index++;
    const next=Math.min(index+1,slots.length-1);
    const span=slots[next]-slots[index];
    const ratio=span>0 ? clamp(-slots[index]/span) : 0;
    // The sheet and its labels stay registered with native scrolling. Only
    // the underlying branches have inertia. Ease out lag near a clear view.
    const lag=Math.max(-.16*h,Math.min(.16*h,y-pose));
    const orbitalRatio=span>0 ? clamp(-(slots[index]+lag)/span) : 0;
    const phase=motionOff() ? Math.round(ratio) : ramp(.08,.92,orbitalRatio);
    const nearest=ratio<.5 ? index : next;
    const rect=rects[nearest];
    previousIndex=nearest;
    const firstCenter=Math.max(1,slots[0]+y);
    const progress=clamp((y-lag)/firstCenter);
    const startTravel=Math.min(.42,Math.max(.16,(hero.height*.55)/firstCenter));
    // Have the leading tips unfold just as the first plate passes them.
    // Give a short intro as much presence as a long one in viewport space.
    const landing=Math.min(.90,Math.max(.76,1-rects[0].height*.51/firstCenter));
    const ready=firstDraw ? (motionOff()||deepEntry ? 1 : ramp(0,184,now-firstDraw)) : 0;
    const flight=(motionOff() ? Number(progress>.58) : ramp(startTravel,landing,progress))*ready;
    const cross=ramp(.10,.96,flight);
    if (ready===1 || y<=hero.height) deepEntry=false;
    depth.travel=flight;
    // The map is an aperture in the reading surface. Captions have a short
    // exposure. Geometry travels well past both edges of the aperture.
    const heroType=1-ramp(.02,.24,y/Math.max(1,hero.height));
    // Let the lens follow the orbit rather than each wheel tick. Only the
    // optical plane lags. Type, links and pictures stay on the native scroll.
    const distance=Math.max(Math.abs(slots[nearest]),Math.abs(slots[nearest]+lag*.72))/rect.height;
    const plane=lag*.86;
    const focus=Math.min(...slots.map((dy,i)=>Math.abs(dy)/rects[i].height));
    const target=ramp(.055,.90,focus);
    // Give the high-contrast end of the fade more time on a large wheel
    // step. The inverse curve preserves every resting scroll position.
    const focusStep=clamp(defocus(4*target/(1+3*target),dt,snap || now===start));
    const veil=focusStep/(4-3*focusStep);
    // Resolve the squares before the stems. Keep the original ink and
    // gradient across the entire sharp part of the opening.
    const stems=1-.22*ramp(.018,.46,veil);
    const caption=(1-ramp(.09,.275,distance))*(1-ramp(.11,.30,veil))*cross;
    depth.heroType=heroType;
    depth.collapse=ramp(.17,.51,(y-lag)/Math.max(1,hero.height));
    const railRight=desktop ? rail.right : -100;
    const railBottom=desktop ? parseFloat(map.style.getPropertyValue('--rail-bottom'))||rail.bottom : 0;
    const strength=motionOff()?0:1;
    const optics={sway:sway*strength,force:strength,railRight,railTop:firstText.top,railBottom,scroll:y,blue};
    const edge=hero.height-y+lift+plane;
    Object.assign(heroGlass,optics,{top:-h*2,bottom:edge,railBottom,railRight,weight:rise,
      under:flight,travel:flight});
    const liftInk=8-(map.caseMapRuntime?.carry??0);
    // Two openings can share the viewport. The closest one controls the text
    // but both must refract the ink, even on opposite edges of the screen.
    const openings=rects.filter(r=>r.bottom+plane>=-420 && r.top+plane<=h+420)
      .map(r=>[r.top+liftInk+plane,r.bottom+liftInk+plane]);
    Object.assign(chapterGlass,optics,{openings,veil,stems,
      railTop:firstText.top+liftInk,railBottom:railBottom+liftInk,railRight,weight:1,under:(1-flight)*.68,travel:flight});
    map.phase={a:index,b:next,f:phase,travel:flight,selected:nearest,
      start:names[index],end:names[next],fraction:ratio,visibility:caption};
    const runtime=map.caseMapRuntime;
    if (runtime) {
      const show=!firstDraw || progress>=startTravel-.09 || y>firstCenter;
      runtime.setTravel(map.phase);
      runtime.setActive(show);
    }
    const mapReady=cross>.00001;
    home.portfolioMapNavigation?.setVisible(cross<.99999 || !depth.hasTip);
    home.style.opacity=String(deepEntry ? 0 : 1-cross);
    home.inert=heroType<.1 || cross>.2;
    home.style.pointerEvents=home.inert?'none':'auto';
    map.toggleAttribute('data-map-visible',!!runtime);
    map.style.opacity=String(cross);
    map.inert=caption<.09 || !mapReady;
    map.style.pointerEvents=map.inert?'none':'auto';
    if (map.inert) map.setAttribute('aria-hidden','true');
    else map.removeAttribute('aria-hidden');
    if (!chapterLabel?.isConnected) chapterLabel=map.contentDocument?.querySelector('.case-map-labels');
    if (chapterLabel) {
      const pos=rect.top+rect.height/2;
      const delta=pos-h/2;
      const a=delta-8,b=delta+rect.height+8;
      chapterLabel.style.opacity=String(caption);
      chapterLabel.style.maskImage='linear-gradient(transparent '+a+'px,black '+(a+32)+'px,black '+(b-32)+'px,transparent '+b+'px)';
    }
    if (entering || (firstDraw && ready<1) || speed || Math.abs(veil-target)>.0001 || Math.abs(y-pose)>.008 || Math.abs(sway)>.004 || Math.abs(carry)>.004 ||
       !firstDraw && runtime && !document.hidden) schedule();
  }
  signal.addEventListener('abort',()=>{
    cancelAnimationFrame(raf);
    measure.disconnect();
    map.caseMapRuntime?.setActive(false);
    delete map.chapterHub;
    delete map.junction;
    delete home.lens;
    home.style.opacity='';
    home.style.pointerEvents='';
    home.inert=false;
    map.inert=true;
  },{once:true});
  update(performance.now());
  return depth;
}
