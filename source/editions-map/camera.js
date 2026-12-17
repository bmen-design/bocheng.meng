// The flowers occupy one fixed world. Focusing moves the camera's look-at
// point and distance, so returning retraces the same stem to the same map.
const mix = (a,b,t) => a+(b-a)*t;
const clamp = (v,lo,hi) => Math.max(lo,Math.min(hi,v));
const nearFraction = .19;

function rotation(yaw,pitch) {
  return {cy:Math.cos(yaw),sy:Math.sin(yaw),cp:Math.cos(pitch),sp:Math.sin(pitch)};
}
function rotate(x,y,z,basis) {
  const horizontal=x*basis.cy+z*basis.sy;
  const away=z*basis.cy-x*basis.sy;
  return {x:horizontal,y:y*basis.cp-away*basis.sp,z:y*basis.sp+away*basis.cp};
}
function unrotate(x,y,z,basis) {
  const away=z*basis.cp-y*basis.sp;
  return {x:x*basis.cy-away*basis.sy,y:y*basis.cp+z*basis.sp,z:x*basis.sy+away*basis.cy};
}
export function createCamera(homeNavigation=false) {
  let cx=1,cy=1,focal=1,distance=1,shortSide=1,manualZoom=0;
  let dollyOffset=0,structureX=1,structureY=1;
  let yaw=0,pitch=0,targetYaw=0,targetPitch=0,lookYaw=0,lookPitch=0,pointerYaw=0,pointerPitch=0;
  let quiet=0,idlePhase=0,focusedIdleSpeed=0,hovered=false,grabbed=false,reduced=false;
  let focus=0,initialized=false,view=rotation(0,0),rest=view;
  let frameInterval=1/60;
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
    // Use the width up to the label inset on a portrait phone. Only the
    // mapped marks constrain the overview. Outer petals can cross the edge.
    const portrait=homeNavigation && cy>cx;
    const roomX=Math.max(1,cx-(portrait ? 8 : 20))/focal, roomY=Math.max(1,cy-16)/focal;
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
    const fit=Math.max(portrait ? .98*focal : focal,nearest+nearFraction*focal+1,(right-left)/(2*roomX),(bottom-top)/(2*roomY));
    const x=clamp(0,right-fit*roomX,left+fit*roomX);
    // Balance the map below the floating controls, even when perspective
    // changes the camera distance. Keep the offset in screen pixels.
    const inset=portrait ? Math.min(28,cy*.08) : 0;
    const y=clamp(-inset*fit/focal,bottom-fit*roomY,top+fit*roomY);
    return {target:unrotate(x,y,0,basis),distance:fit*Math.exp(-manualZoom)};
  }
  // Measure the second step at the selected tag's depth. A fixed world-space
  // dolly would barely move distant tags and overshoot the nearest ones.
  function fitBranch(hub, branch, basis, directionDistance) {
    const anchor=rotate(branch.anchor.x,branch.anchor.y,branch.anchor.z,basis);
    const rx=Math.max(1,cx-clamp(cx*.065,10,32))/focal;
    // On narrow portraits a two-line sibling label can sit above its mark.
    const headerRoom=cx<300 && cx<cy ? 96 : clamp(cy*.32,64,72);
    const top=Math.max(1,cy-Math.min(cy*.42,headerRoom))/focal;
    const bottom=Math.max(1,cy-clamp(cy*.055,10,32))/focal;
    const base=directionDistance+hub.z-anchor.z;
    let range=base/1.2;
    let minX=Infinity,maxX=-Infinity,minY=Infinity,maxY=-Infinity;
    let left=-Infinity,right=Infinity,low=-Infinity,high=Infinity;
    // Keep both ancestors and sibling tags reachable. Only the tag and its
    // own projects pull the centre of the composition. Ignore remote links.
    function include(point,radius,local) {
      const {x,y,z}=point, depth=z-anchor.z;
      if (local) {
        minX=Math.min(minX,x); maxX=Math.max(maxX,x);
        minY=Math.min(minY,y); maxY=Math.max(maxY,y);
      }
      range=Math.max(range,depth+nearFraction*focal+1);
      left=Math.max(left,x+radius+depth*rx); right=Math.min(right,x-radius-depth*rx);
      low=Math.max(low,y+radius+depth*bottom); high=Math.min(high,y-radius-depth*top);
    }
    include(hub,5,false);
    for (const p of branch.context) include(rotate(p.x,p.y,p.z,basis),3,false);
    include(anchor,5,true);
    for (const p of branch.works) include(rotate(p.x,p.y,p.z,basis),p.radius,true);
    // Spend spare room on centring before giving up magnification.
    range=Math.max(range,(left-right)/(2*rx),(low-high)/(top+bottom));
    const x=clamp(mix(anchor.x,(minX+maxX)/2,.32),left-range*rx,right+range*rx);
    const y=clamp(mix(anchor.y,(minY+maxY)/2,.32),low-range*bottom,high+range*top);
    return {target:unrotate(x,y,anchor.z,basis),distance:range*Math.exp(-manualZoom)};
  }
  function fitView(focusPoint,framePoints,basis,branch) {
    if (!focusPoint && framePoints.length) return fitOverview(framePoints,basis);
    // Include the parent and the selected flower's real tags in the fit.
    // This keeps the retreat line within reach even on a narrow screen.
    const zoom=homeNavigation && cx>cy ? clamp(cy/120,1,1.82) : 1.82;
    let target={x:0,y:0,z:0};
    let fit=focusPoint ? focal/zoom : focal;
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
      // On the shortest phone axes reserve some travel for the second step.
      // Otherwise fitting the new thumbnails would reverse the first flight.
      const phone=homeNavigation && focusPoint.radius!=null;
      const reserveX=phone ? clamp(192-cx,0,24) : 0;
      const reserveY=homeNavigation && cx>cy ? clamp(300-cy,0,cy*(phone ? .34 : .18)) : 0;
      const roomX=Math.max(1,cx-Math.min(68,cx*.23)-reserveX);
      const roomY=Math.max(1,cy-Math.min(66,cy*.18)-reserveY);
      for (const p of inView) {
        const clearance=p.z-hub.z;
        fit=Math.max(fit,clearance+Math.max(Math.abs(p.x-middleX)*focal/roomX,Math.abs(p.y-middleY)*focal/roomY));
      }
      if (branch) return fitBranch(hub,branch,basis,fit);
      // Spend spare horizontal room on the selected flower, leaving the
      // return node reachable without changing magnification.
      let centerX=mix(middleX,hub.x,.62);
      for (const p of inView) {
        const room=roomX*(fit+hub.z-p.z)/focal;
        centerX=clamp(centerX,p.x-room,p.x+room);
      }
      target=unrotate(centerX,middleY,hub.z,basis);
    } else if (focusPoint) Object.assign(target,focusPoint);
    return {target,distance:fit*Math.exp(-manualZoom)};
  }
  function markDistance(marks,basis,target,distance,inset=8) {
    const roomX=Math.max(1,cx-inset),roomY=Math.max(1,cy-inset);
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
  function advance(dt,focusPoint=null,framePoints=[],entryFrame=null,visibleWorks=[],fanId=null,branch=null) {
    if (displayedFan!==fanId) orbitFan=null;
    displayedFan=fanId;
    if (grabbed) return;
    // Follow the display cadence, but don't catch up a missed frame in one
    // large camera step. Keep each label and its mark on the same projection.
    frameInterval=mix(frameInterval,dt,.15);
    dt=Math.min(dt,frameInterval);
    const t=reduced?1:1-Math.exp(-dt*6.2);
    quiet=Math.max(0,quiet-dt);
    focus=mix(focus,focusPoint?1:0,t);
    // A project embed keeps its label selected while the camera drifts around it.
    const focusedIdle = focusPoint && focusedIdleSpeed > 0;
    if (!reduced && !quiet && (focusedIdle || (!focusPoint && !hovered))) {
      idlePhase += dt * .12 * (focusedIdle ? focusedIdleSpeed : 1);
    }
    const drift = Math.sin(idlePhase) * .135 * (focusedIdle ? 1 : reduced ? 0 : 1-focus);
    yaw=mix(yaw,targetYaw+drift+.15*focus,t);
    pitch=mix(pitch,targetPitch-.10*focus,t);
    lookYaw=reduced?0:mix(lookYaw,pointerYaw,t);
    lookPitch=reduced?0:mix(lookPitch,pointerPitch,t);
    rest=rotation(yaw,pitch); view=rotation(yaw+lookYaw,pitch+lookPitch);

    // Use the same fully extended fan for the flight and the label planner.
    // The case hero has its own framing and never enters this second step.
    const pointsWithWorks=!branch && visibleWorks.length ? framePoints.concat(visibleWorks) : framePoints;
    const framing = fitView(focusPoint,pointsWithWorks,focusPoint ? rest : view,branch);
    if (visibleWorks.length) framing.distance=markDistance(visibleWorks,view,framing.target,framing.distance);
    if (focusPoint) {
      // Fit the same flower at the incoming flight's fully settled orientation.
      // This gives new labels their final local attachment before the eye arrives.
      const finalYaw=targetYaw+.15+(focusedIdle ? drift : 0), finalPitch=targetPitch-.10;
      const finalRest=rotation(finalYaw,finalPitch);
      const settledPoints=entryFrame && !branch ? entryFrame.points.concat(visibleWorks) : pointsWithWorks;
      destination = reduced ? framing : fitView(entryFrame?.focus??focusPoint,settledPoints,finalRest,branch);
      destination.basis = reduced ? finalRest : rotation(finalYaw+pointerYaw,finalPitch+pointerPitch);
      if (!reduced && visibleWorks.length) destination.distance=markDistance(visibleWorks,destination.basis,destination.target,destination.distance);
    } else destination = null;
    // Critical damping starts the flight at its actual velocity and lets a
    // return during entry reverse smoothly without snapping the camera.
    // Rotation is already eased above. A second spring on the phone's
    // safety frame would let a direction slide offscreen during a swipe.
    const followOverview=!focusPoint && framePoints.length && focus<.002 && manualZoom===0;
    // The labels travel with their marks, including the long flight home.
    const settleRate=8;
    function travel(key,from,to,rate=settleRate) {
      if (reduced || followOverview) { velocity[key]=0;return to; }
      const decay=Math.exp(-rate*dt), delta=from-to, term=velocity[key]+rate*delta;
      velocity[key]=(velocity[key]-rate*term*dt)*decay;
      return to+(delta+term*dt)*decay;
    }
    for(const key of ['x','y','z']) eyeTarget[key]=travel(key,eyeTarget[key],framing.target[key]);
    let desiredDistance=framing.distance,entryFloor=0;
    if (!reduced && focusPoint?.radius!=null && manualZoom===0) {
      if (entryFrame || focus<.9999) {
        const drawn=[focusPoint,...(branch ? [branch.anchor] : framePoints),...visibleWorks.map(w=>w.current)];
        desiredDistance=markDistance(drawn,view,eyeTarget,desiredDistance,24);
        // A fast entry can expose marks that were outside the previous
        // frame. Allow an outstanding manual zoom to return smoothly first.
        if (Math.abs(dollyOffset)<.01*focal) entryFloor=markDistance(drawn,view,eyeTarget,0);
      } else if (orbitFan && visibleWorks.length && quiet>0) {
        // Start making room for the requested orientation while the rotation
        // catches up. Moving the spring target preserves the eye's velocity.
        desiredDistance=markDistance(visibleWorks,view,eyeTarget,desiredDistance,28);
        desiredDistance=markDistance(visibleWorks,destination.basis,eyeTarget,desiredDistance,28);
      }
    }
    const openingRoom=desiredDistance>distance && desiredDistance>framing.distance;
    distance=travel('distance',distance,desiredDistance,openingRoom ? 16 : settleRate);
    if (distance<entryFloor) {
      distance=entryFloor;
      velocity.distance=Math.max(0,velocity.distance);
    }
    // Measure depth against the automatic framing plane. A wider phone fit
    // then reads like the desktop view, while a manual dolly still changes depth.
    dollyOffset=travel('dollyOffset',dollyOffset,framing.distance*(1-Math.exp(manualZoom)));
  }
  function project(point,basis=view,target=eyeTarget,range=distance) {
    const p=rotate(point.x-target.x,point.y-target.y,point.z-target.z,basis);
    const near=nearFraction*focal, eyeDepth=range-p.z, scale=focal/Math.max(near,eyeDepth);
    // Spread the projected structure independently of the marks. Sample
    // curved stems at the resolution of the more extended axis.
    const positionScale=scale*Math.max(structureX,structureY);
    return {x:cx+p.x*scale*structureX,y:cy+p.y*scale*structureY,z:p.z,scale,positionScale,nearDistance:eyeDepth-near,
      viewDepth:(dollyOffset-p.z)/shortSide};
  }
  // Differentiate the perspective projection at the branch joint. The common
  // perspective scale cancels when comparing the two incoming directions.
  function projectDirection(point,vector) {
    const p=project(point), d=rotate(vector.x,vector.y,vector.z,view);
    return {x:d.x*structureX+(p.x-cx)*d.z/focal,y:d.y*structureY+(p.y-cy)*d.z/focal};
  }
  // Turn a displacement along world axes, measured in local layout pixels,
  // back into the coordinates consumed by world(). Depth changes XY scale.
  function branchOffset(x,y,z,dx,dy,dz) {
    const t=dz>.8*focal ? .8*focal/dz : 1;
    const depthRatio=t*dz/focal;
    return {dx:(t*dx+(x-cx)*depthRatio)/(1-depthRatio),
      dy:(t*dy+(y-cy)*depthRatio)/(1-depthRatio),depth:t*dz*(1-z/focal)};
  }
  function shiftOnViewPlane(point,x,y,scale) {
    const delta=unrotate(x/(scale*structureX),y/(scale*structureY),0,view);
    point.x+=delta.x; point.y+=delta.y; point.z+=delta.z;
  }
  function dragPoint(node,x,y) {
    const rx=(x-cx)/(focal*structureX),ry=(y-cy)/(focal*structureY);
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
  return {resize,advance,world,project,dragPoint,shiftOnViewPlane,projectDestination,projectDirection,branchOffset,
    projectRestAnchor(x,y,z){return project(world(x,y,z),rest);},
    setPointer(x,y){pointerYaw=x==null?0:-clamp(1-x/cx,-1,1)*.105;pointerPitch=y==null?0:clamp(1-y/cy,-1,1)*.07;},
    setReducedMotion(value){reduced=value;},
    setFocusedIdleSpeed(value){focusedIdleSpeed=value;},
    setStructureScale(x,y=x){
      if (Number.isFinite(x) && x>0 && Number.isFinite(y) && y>0) {
        structureX=x; structureY=y;
      }
    },
    lockHover(value){hovered=value;},
    orbit(dx,dy){quiet=2;orbitFan=displayedFan;const sensitivity=Math.PI/Math.max(340,shortSide*.85);targetYaw+=dx*sensitivity;targetPitch=clamp(targetPitch-dy*sensitivity,-1.2,1.2);},
    captureView(){
      return {yaw:Math.atan2(Math.sin(targetYaw),Math.cos(targetYaw)),pitch:targetPitch,zoom:manualZoom};
    },
    restoreView(view){
      if (!view || ![view.yaw,view.pitch,view.zoom].every(Number.isFinite)) return;
      targetYaw=clamp(view.yaw,-Math.PI,Math.PI);
      targetPitch=clamp(view.pitch,-1.2,1.2);
      manualZoom=clamp(view.zoom,-.78,.42);
    },
    resetOrbit(){
      // Unwind by the shortest arc, even after several full turns.
      const restYaw=.15*focus+Math.sin(idlePhase)*.135;
      yaw-=Math.round((yaw-restYaw)/(2*Math.PI))*2*Math.PI;
      targetYaw=targetPitch=0;
      orbitFan=null;
      quiet=.65;
    },
    dolly(v){if(Number.isFinite(v))manualZoom=clamp(manualZoom+v,-.78,.42);},
    resetDolly(){manualZoom=0;},beginInteraction(){grabbed=true;},endInteraction(){grabbed=false;quiet=1;}
  };
}
