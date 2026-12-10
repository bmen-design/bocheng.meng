// The flowers occupy one fixed world. Focusing moves the camera's look-at
// point and distance, so returning retraces the same stem to the same map.
const mix = (a,b,t) => a+(b-a)*t;
const clamp = (v,lo,hi) => Math.max(lo,Math.min(hi,v));
const nearFraction = .19;

function rotation(yaw,pitch,roll=0) {
  return {cy:Math.cos(yaw),sy:Math.sin(yaw),cp:Math.cos(pitch),sp:Math.sin(pitch),
    cr:Math.cos(roll),sr:Math.sin(roll)};
}
function rotate(x,y,z,basis) {
  const horizontal=x*basis.cy+z*basis.sy;
  const away=z*basis.cy-x*basis.sy;
  const vertical=y*basis.cp-away*basis.sp;
  return {x:horizontal*basis.cr-vertical*basis.sr,y:horizontal*basis.sr+vertical*basis.cr,z:y*basis.sp+away*basis.cp};
}
function unrotate(x,y,z,basis) {
  const horizontal=x*basis.cr+y*basis.sr, vertical=y*basis.cr-x*basis.sr;
  const away=z*basis.cp-vertical*basis.sp;
  return {x:horizontal*basis.cy-away*basis.sy,y:vertical*basis.cp+z*basis.sp,z:horizontal*basis.sy+away*basis.cy};
}
export function createCamera() {
  let cx=1,cy=1,focal=1,distance=1,shortSide=1,manualZoom=0;
  let dollyOffset=0;
  let yaw=0,pitch=0,targetYaw=0,targetPitch=0,lookYaw=0,lookPitch=0,pointerYaw=0,pointerPitch=0;
  let roll=0;
  let quiet=0,idlePhase=0,hovered=false,grabbed=false,reduced=false;
  let directOrbitPending=false;
  let focus=0,initialized=false,view=rotation(0,0),rest=view;
  let displayedFan=null,orbitFan=null;
  const eyeTarget={x:0,y:0,z:0};
  let destination;
  const velocity={x:0,y:0,z:0,distance:0,dollyOffset:0};
  function resize(w,h) {
    const old=focal;
    cx=w/2;cy=h/2;shortSide=Math.max(1,Math.min(w,h));
    focal=Math.max(1.32*shortSide,.89*Math.max(w,h));
    distance=initialized ? distance*focal/old : focal;
    if(initialized) {
      velocity.distance*=focal/old;
      dollyOffset*=focal/old;
      velocity.dollyOffset*=focal/old;
    }
    initialized=true;
  }
  function world(x,y,z) { const scale=1-z/focal;return {x:(x-cx)*scale,y:(y-cy)*scale,z}; }
  function fitOverview(points,basis) {
    // Only mapped marks constrain the phone overview.
    // Keep the origin centred unless a core mark needs the camera to move.
    const roomX=Math.max(1,cx-12)/focal, roomY=Math.max(1,cy-12)/focal;
    let left=Infinity,right=-Infinity,top=Infinity,bottom=-Infinity,nearest=-Infinity;
    for (const point of points) {
      const p=rotate(point.x,point.y,point.z,basis);
      const radius=point.radius??5;
      left=Math.min(left,p.x-p.z*roomX-radius); right=Math.max(right,p.x+p.z*roomX+radius);
      top=Math.min(top,p.y-p.z*roomY-radius); bottom=Math.max(bottom,p.y+p.z*roomY+radius);
      nearest=Math.max(nearest,p.z);
    }
    // Account for the perspective depth of each mark while finding the
    // shortest distance that can contain the core on both axes.
    const fit=Math.max(focal,nearest+nearFraction*focal+1,(right-left)/(2*roomX),(bottom-top)/(2*roomY));
    const x=clamp(0,right-fit*roomX,left+fit*roomX);
    const y=clamp(0,bottom-fit*roomY,top+fit*roomY);
    return {target:unrotate(x,y,0,basis),distance:fit*Math.exp(-manualZoom)};
  }
  function fitView(focusPoint,framePoints,basis) {
    if (!focusPoint && framePoints.length) return fitOverview(framePoints,basis);
    // Include the parent and the selected flower's real tags in the fit.
    // This keeps the retreat line within reach even on a narrow screen.
    const zoom=focusPoint?1.82:1;
    let target={x:0,y:0,z:0};
    let fit=focal/zoom;
    if (focusPoint && framePoints.length) {
      const all=[focusPoint,...framePoints];
      const inView=all.map(p=>rotate(p.x,p.y,p.z,basis));
      const hub=inView[0];
      let xMin=Infinity,xMax=-Infinity,yMin=Infinity,yMax=-Infinity;
      for (const p of inView) {
        xMin=Math.min(xMin,p.x);xMax=Math.max(xMax,p.x);
        yMin=Math.min(yMin,p.y);yMax=Math.max(yMax,p.y);
      }
      const middleX=mix((xMin+xMax)/2,hub.x,.16);
      const middleY=mix((yMin+yMax)/2,hub.y,.16);
      // Invert the camera basis to locate the framing point in the world.
      target=unrotate(middleX,middleY,hub.z,basis);
      const roomX=Math.max(1,cx-Math.min(68,cx*.23)),roomY=Math.max(1,cy-Math.min(66,cy*.18));
      for (const p of inView) {
        const clearance=p.z-hub.z;
        fit=Math.max(fit,clearance+Math.max(Math.abs(p.x-middleX)*focal/roomX,Math.abs(p.y-middleY)*focal/roomY));
      }
    } else if (focusPoint) Object.assign(target,focusPoint);
    return {target,distance:fit*Math.exp(-manualZoom)};
  }
  function markDistance(marks,basis,target,distance) {
    const roomX=Math.max(1,cx-8),roomY=Math.max(1,cy-8);
    const zoom=Math.exp(-manualZoom);
    for (const mark of marks) {
      const p=rotate(mark.x-target.x,mark.y-target.y,mark.z-target.z,basis);
      // The renderer draws a screen-facing thumbnail. Its radius and centre
      // share the same perspective scale at this depth, even during an orbit.
      const clearance=Math.max(nearFraction*focal+1,
        (Math.abs(p.x)+mark.radius)*focal/roomX,(Math.abs(p.y)+mark.radius)*focal/roomY);
      distance=Math.max(distance,(p.z+clearance)*zoom);
    }
    return distance;
  }
  function advance(dt,focusPoint=null,framePoints=[],entryFrame=null,visibleWorks=[],fanId=null) {
    if (displayedFan!==fanId) orbitFan=null;
    displayedFan=fanId;
    if (grabbed) return;
    const t=reduced?1:1-Math.exp(-dt*6);
    // A held pointer already supplies the motion curve. Consume its latest
    // angle and matching frame together, including the last move before up.
    const direct=directOrbitPending, orbitT=direct?1:t;
    directOrbitPending=false;
    quiet=Math.max(0,quiet-dt);
    focus=mix(focus,focusPoint?1:0,t);
    if (!reduced && !focusPoint && !hovered && !quiet) idlePhase+=dt*.12;
    const drift=reduced?0:Math.sin(idlePhase)*.135*(1-focus);
    yaw=mix(yaw,targetYaw+drift+.15*focus,orbitT);
    pitch=mix(pitch,targetPitch-.10*focus,orbitT);
    lookYaw=reduced?0:mix(lookYaw,pointerYaw,t);
    lookPitch=reduced?0:mix(lookPitch,pointerPitch,t);
    rest=rotation(yaw,pitch,roll); view=rotation(yaw+lookYaw,pitch+lookPitch,roll);

    const framing = fitView(focusPoint,framePoints,focusPoint ? rest : view);
    if (visibleWorks.length) framing.distance=markDistance(visibleWorks,view,framing.target,framing.distance);
    if (focusPoint) {
      // Fit the same flower at the incoming flight's fully settled orientation.
      // This gives new labels their final local attachment before the eye arrives.
      const finalYaw=targetYaw+.15, finalPitch=targetPitch-.10;
      const finalRest=rotation(finalYaw,finalPitch,roll);
      destination = reduced ? framing : fitView(entryFrame?.focus??focusPoint,entryFrame?.points??framePoints,finalRest);
      destination.basis = reduced ? finalRest : rotation(finalYaw+pointerYaw,finalPitch+pointerPitch,roll);
      if (!reduced && visibleWorks.length) destination.distance=markDistance(visibleWorks,destination.basis,destination.target,destination.distance);
    } else destination = null;
    // Critical damping starts the flight at its actual velocity and lets a
    // return during entry reverse smoothly without snapping the camera.
    // Rotation is already eased above. A second spring on the phone's
    // safety frame would let a direction slide offscreen during a swipe.
    const followOverview=!focusPoint && framePoints.length && focus<.002 && manualZoom===0;
    const rate=8, decay=Math.exp(-rate*dt);
    function travel(key,from,to) {
      if (reduced || direct || followOverview) { velocity[key]=0;return to; }
      const delta=from-to, term=velocity[key]+rate*delta;
      velocity[key]=(velocity[key]-rate*term*dt)*decay;
      return to+(delta+term*dt)*decay;
    }
    for(const key of ['x','y','z']) eyeTarget[key]=travel(key,eyeTarget[key],framing.target[key]);
    distance=travel('distance',distance,framing.distance);
    // Measure depth against the automatic framing plane. A wider phone fit
    // then reads like the desktop view, while a manual dolly still changes depth.
    dollyOffset=travel('dollyOffset',dollyOffset,framing.distance*(1-Math.exp(manualZoom)));
    // During a swipe, guard the works against the current, still-moving eye.
    // A newly selected fan keeps its normal flight from the previous view.
    if (focusPoint?.radius!=null && manualZoom===0) {
      if (!reduced && (entryFrame || focus<.9999)) {
        // A quick tap can open works while their parent is still unfurling.
        // Protect the actual marks as they move, not the fan's future tips.
        const drawn=[focusPoint,...framePoints,...visibleWorks.map(w=>w.current)];
        distance=markDistance(drawn,view,eyeTarget,distance);
      } else if (orbitFan && visibleWorks.length && quiet>0) {
        distance=markDistance(visibleWorks,view,eyeTarget,distance);
      }
    }
  }
  function project(point,basis=view,target=eyeTarget,range=distance) {
    const p=rotate(point.x-target.x,point.y-target.y,point.z-target.z,basis);
    const near=nearFraction*focal, eyeDepth=range-p.z, scale=focal/Math.max(near,eyeDepth);
    return {x:cx+p.x*scale,y:cy+p.y*scale,z:p.z,scale,nearDistance:eyeDepth-near,
      viewDepth:(dollyOffset-p.z)/shortSide};
  }
  function dragPoint(node,x,y) {
    const rx=((x-cx)*view.cr+(y-cy)*view.sr)/focal,ry=((y-cy)*view.cr-(x-cx)*view.sr)/focal;
    const {cy:c,sy:s,cp:p,sp:q}=view;
    const ex=eyeTarget.x-s*p*distance,ey=eyeTarget.y+q*distance,ez=eyeTarget.z+c*p*distance;
    const dx=c*rx+s*q*ry+s*p,dy=p*ry-q,dz=s*rx-c*q*ry-c*p;
    const t0=distance-node.z, damp=Math.max(0,.15-Math.abs(dz));
    const t=t0+(node.worldZ-ez-dz*t0)*dz/(dz*dz+damp*damp);
    const spread=1-node.worldZ/focal;
    return {x:cx+(ex+dx*t)/spread,y:cy+(ey+dy*t)/spread};
  }
  function projectDestination(point) {
    if (destination) return project(point,destination.basis,destination.target,destination.distance);
  }
  return {resize,advance,world,project,dragPoint,projectDestination,
    projectRestAnchor(x,y,z){return project(world(x,y,z),rest);},
    setPointer(x,y){pointerYaw=x==null?0:-clamp(1-x/cx,-1,1)*.105;pointerPitch=y==null?0:clamp(1-y/cy,-1,1)*.07;},
    setReducedMotion(value){reduced=value;},
    setRoll(angle){roll=angle;directOrbitPending=true;},
    lockHover(value){hovered=value;},
    orbit(dx,dy,direct=false){
      quiet=2;orbitFan=displayedFan;directOrbitPending=direct;
      const sensitivity=Math.PI/Math.max(340,shortSide*.85);
      targetYaw+=dx*sensitivity;targetPitch=clamp(targetPitch-dy*sensitivity,-1.2,1.2);
    },
    dolly(v){if(Number.isFinite(v))manualZoom=clamp(manualZoom+v,-.78,.42);},
    resetDolly(){manualZoom=0;},beginInteraction(){grabbed=true;},endInteraction(){grabbed=false;quiet=1;}
  };
}
