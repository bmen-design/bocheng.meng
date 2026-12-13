const turn = 2*Math.PI;

// Nudge neighbouring skills apart on their own arc. The sine changes sign
// continuously if a dragged tip passes a sibling. Preserve each stem's length.
export function skillTurn(center, tip, siblings) {
  const x=tip.x-center.x, y=tip.y-center.y;
  const radius=Math.hypot(x,y);
  if (radius<1) return 0;
  let angle=0;
  for (const other of siblings) {
    if (tip===other || other.parentId!==tip.parentId) continue;
    const u=other.x-center.x, v=other.y-center.y;
    const area=radius*Math.max(1,Math.hypot(u,v));
    const cosine=(x*u+y*v)/area;
    if (cosine>.4) angle+=(u*y-v*x)/area * (cosine-.4)**2 * (other.introExtent ?? 1);
  }
  return .29*Math.tanh(9*angle)*(tip.introExtent ?? 1);
}

// A hub shares its seed with all its tips. Variation belongs to the individual
// tip. All distances are local to the hub and use the input coordinate units.
export function flowerOffset(sourceX, sourceY, sourceZ, targetX, targetY, targetZ, seed, variation, strength = 1) {
  const dx = targetX-sourceX, dy = targetY-sourceY, dz = targetZ-sourceZ;
  const length = Math.hypot(dx,dy,dz);
  if (!length || !strength) return {x:0,y:0,z:0};

  // Neighbouring stems gather in a plane tipped slightly differently at each hub.
  const heading = turn*seed, c = Math.cos(heading), s = Math.sin(heading);
  const tilt = .23*Math.sin(2*heading+.6), ct = Math.cos(tilt), st = Math.sin(tilt);
  const u = c*dx+s*dy, side = c*dy-s*dx;
  const v = ct*side+st*dz, depth = ct*dz-st*side;
  const reach = Math.hypot(u,v), angle = Math.atan2(v,u);
  const latitude = reach/length;

  // Vary the gaps around the hub. Pull neighbours gently towards each crest
  // without snapping them to one direction or imposing a common spoke length.
  const lobes = seed < .58 ? 3 : 4;
  const phase = lobes*angle + .72*Math.sin(angle+.8) + .28*Math.sin(2*angle-heading);
  const crest = Math.cos(phase);
  const tip = 2*variation-1;
  // Offset the long tips slightly in the direction of the curl. Varying
  // reach more than angle keeps a little sky between adjacent filaments.
  const bend = (.055*crest - .10*Math.sin(phase))*latitude;
  const radial = 1 + latitude*(.128*crest+.045*Math.cos(angle-.6)) + .035*tip;
  const du = radial*(u*Math.cos(bend)-v*Math.sin(bend)) - u;
  const dv = radial*(v*Math.cos(bend)+u*Math.sin(bend)) - v;
  const lift = reach*(.037*Math.sin(2*angle+.4*crest)+.017*tip)
    + depth*(.027*latitude*crest+.014*tip);

  const across = ct*dv-st*lift;
  return {x:strength*(c*du-s*across), y:strength*(s*du+c*across), z:strength*(st*dv+ct*lift)};
}

// An edge-on view can project several distinct 3D tips onto the same pixel.
// Keep their world poses and depth; only separate their visible footprints.
// Apply the same offset to the thumbnail, caption, picking and stem endpoint.
export function createPetalClearance() {
  let last = new Map(), previousAxes=new Map();

  // A genuine fan can turn nearly edge-on. Only while its projected width
  // collapses, give successive petals some room across its long axis.
  function projectedSpread(tips,nodes,width,height) {
    const groups=new Map(), axes=new Map(), spread=new Map();
    for (const tip of tips) {
      if (tip.x+tip.r<0 || tip.x-tip.r>width || tip.y+tip.r<0 || tip.y-tip.r>height) continue;
      const group=groups.get(tip.branchParent) ?? [];
      group.push(tip); groups.set(tip.branchParent,group);
    }
    for (const [id,group] of groups) {
      if (group.length<3) continue;
      const parent=nodes[group[0].branchParentIndex];
      let xx=0,yy=0,xy=0,meanX=0,meanY=0,reach=0;
      for (const tip of group) {
        const x=tip.x-parent.x,y=tip.y-parent.y;
        xx+=x*x; yy+=y*y; xy+=x*y; meanX+=x; meanY+=y; reach+=Math.hypot(x,y);
      }
      function silhouette(xx,yy,xy) {
        const trace=xx+yy, delta=Math.hypot(xx-yy,2*xy);
        return {thickness:Math.sqrt(Math.max(0,trace-delta)/Math.max(1,trace+delta)),
          angle:.5*Math.atan2(2*xy,xx-yy)};
      }
      const count=group.length;
      // A whole row can sit beside its parent, especially along a phone edge.
      // Check both the directions from the joint and the shape of the tips alone.
      const rays=silhouette(xx,yy,xy);
      const tipsOnly=silhouette(xx-meanX*meanX/count,yy-meanY*meanY/count,xy-meanX*meanY/count);
      const inRow=tipsOnly.thickness<rays.thickness;
      const {angle,thickness}=inRow ? tipsOnly : rays;
      let x=-Math.sin(angle),y=Math.cos(angle);
      const prior=previousAxes.get(id);
      const sign=prior ? x*prior.x+y*prior.y :
        inRow ? x*meanX+y*meanY : y*meanX-x*meanY;
      if (sign<0) {x=-x;y=-y;}
      const axis={x,y,curve:prior?.curve??1};
      axes.set(id,axis);
      if (thickness>=.31) continue;
      const t=Math.min(1,(.31-thickness)/.23);
      const room=t*t*(3-2*t)*Math.min(40,Math.max(13,reach/count*.39));
      group.sort((a,b)=>a.fanRank-b.fanRank);
      // Curve a row into an arc. Merely tilting the row would leave it flat.
      const across=group.map(n=>(n.x-parent.x)*y-(n.y-parent.y)*x);
      const lo=Math.min(...across), hi=Math.max(...across);
      const outward=(x*meanX+y*meanY>=0 ? 1 : -1);
      const offsets=group.map((tip,i)=>{
        const side=2*i/(count-1)-1;
        const u=hi-lo>1 ? 2*(across[i]-lo)/(hi-lo)-1 : side;
        return room*(inRow ? outward*(.15-1.20*u*u+.12*side) : side);
      });
      // From the opposite side the same bend can straighten a flower.
      // Compare both bends inside the available viewport and retain the
      // previous one when their visible widths are effectively tied.
      function curvedWidth(sign) {
        let sx=0,sy=0,sxx=0,syy=0,sxy=0;
        for (const [i,tip] of group.entries()) {
          const pad=tip.r+3, d=sign*offsets[i];
          const px=Math.max(pad,Math.min(width-pad,tip.x+d*x))-parent.x;
          const py=Math.max(pad,Math.min(height-pad,tip.y+d*y))-parent.y;
          sx+=px;sy+=py;sxx+=px*px;syy+=py*py;sxy+=px*py;
        }
        return silhouette(sxx-sx*sx/count,syy-sy*sy/count,sxy-sx*sy/count).thickness;
      }
      const current=axis.curve;
      if (curvedWidth(-current)>curvedWidth(current)+.035) axis.curve=-current;
      for (const [i,tip] of group.entries()) {
        const d=axis.curve*offsets[i];
        spread.set(tip,{x:d*x,y:d*y});
      }
    }
    previousAxes=axes;
    return spread;
  }
  // A new free side can be far from the old one. Preserve velocity through
  // that change, including when the user reverses an orbit mid-gesture.
  function travel(from,to,velocity,dt) {
    const rate=18, decay=Math.exp(-rate*dt), delta=from-to, term=velocity+rate*delta;
    const next=to+(delta+term*dt)*decay;
    const step=Math.max(-210*dt,Math.min(210*dt,next-from));
    const speed=Math.max(-210,Math.min(210,(velocity-rate*term*dt)*decay));
    return [from+step,speed];
  }
  function extent(n) {
    const a=n.aspect || 1;
    return {x:n.x,y:n.y,rx:n.r*Math.min(1,a),ry:n.r*Math.min(1,1/a)};
  }
  return function separate(nodes,labels,width,height,dt,reduced) {
    const tips=nodes.filter(n=>n.branchChild && n.r>0 && n.opacity>.04 && n.nearDistance>=0);
    if (!tips.length) { last.clear(); previousAxes.clear(); return; }
    const spread=projectedSpread(tips,nodes,width,height);
    const obstacles=nodes.filter(n=>!n.branchChild && (n.shape==='image' || n.kind==='person' || n.kind==='direction' && n.interactive) && n.r>0 &&
      n.opacity*n.depthOpacity>.06 && n.nearDistance>=0).map(extent);
    // Finished photographs get first choice of space. Each hint keeps its
    // identity through the transition to a photograph (and back).
    tips.sort((a,b)=>Number(b.interactive)-Number(a.interactive) ||
      a.branchParent.localeCompare(b.branchParent) ||
      (a.workId??a.id).localeCompare(b.workId??b.id));
    const captions=new Map(labels.map(b=>[b.id,b]));
    for (const b of labels) if (b.kind!=='project' && b.kind!=='retiring-project')
      obstacles.push({x:b.x+b.w/2,y:b.y+b.h/2,rx:b.w/2,ry:b.h/2});
    const current=new Map(), siblings=new Map();
    for (const n of tips) {
      const parent=nodes[n.branchParentIndex], key=n.branchParent+'|'+(n.workId??n.id);
      const old=last.get(key), priorX=old?.x??0, priorY=old?.y??0;
      const {rx,ry}=extent(n);
      const reach=Math.hypot(n.homeX-parent.homeX,n.homeY-parent.homeY,n.branchDepthOffset);
      if (reach<.01 || n.x+rx<0 || n.x-rx>width || n.y+ry<0 || n.y-ry>height) continue;
      const nearby=[], neighbours=siblings.get(n.branchParent) ?? [];
      const gap=n.kind==='project-hint' ? 5 : 5 + (width < 600 ? 5 : 11)*(n.photoReveal ?? 1);
      const margin=Math.max(42,Math.min(110,3*Math.max(rx,ry)+28));
      function avoid(o) {
        const dx=o.x-n.x, dy=o.y-n.y, w=rx+o.rx+gap, h=ry+o.ry+gap;
        if (Math.abs(dx)<w+margin && Math.abs(dy)<h+margin)
          nearby.push({left:dx-w,right:dx+w,top:dy-h,bottom:dy+h});
      }
      for (const o of obstacles) avoid(o);
      // The skill and its tips both grow on hover, including when viewed edge-on.
      if (n.ringWeight>0 || n.photoReveal>0) avoid(extent(parent));
      const bx=n.x-parent.x, by=n.y-parent.y;
      function obstruction(x,y) {
        let cost=0;
        for (const rect of nearby) {
          const overlap=Math.min(x-rect.left,rect.right-x,y-rect.top,rect.bottom-y);
          if (overlap>0) cost+=overlap*overlap;
        }
        // Tips on the same short ray can read as a single stem even when
        // their squares just clear one another. Leave a little lateral space.
        for (const q of neighbours) {
          const vx=bx+x, vy=by+y, along=vx*q.ux+vy*q.uy;
          if (along<q.length*.55 || along>q.length*1.65) continue;
          const across=Math.abs(vx*q.uy-vy*q.ux);
          cost+=.30*Math.max(0,Math.min(10,along*.20)-across)**2;
        }
        return cost;
      }
      const fan=spread.get(n);
      const within=(v,lo,hi)=>Math.max(Math.min(0,lo),Math.min(Math.max(0,hi),v));
      // A spoke turning into the camera can almost disappear. Let its
      // photograph keep a short, visible stem even in that projection.
      const distance=Math.hypot(bx,by);
      const minReach=parent.r + n.r + (width<600 ? 26 : 42);
      const push=Math.max(0,minReach-distance)*(n.photoReveal??0)/Math.max(1,distance);
      const wantedX=within((fan?.x??0)+bx*push,rx+3-n.x,width-rx-3-n.x);
      const wantedY=within((fan?.y??0)+by*push,ry+3-n.y,height-ry-3-n.y);
      let bestX=wantedX,bestY=wantedY;
      if (obstruction(wantedX,wantedY)>.01) {
        let best=Infinity;
        // Clamp only marks that would otherwise be on screen. Panning past
        // a flower must carry the entire flower out of the viewport.
        function consider(dx,dy) {
          const x=within(dx,rx+3-n.x,width-rx-3-n.x);
          const y=within(dy,ry+3-n.y,height-ry-3-n.y);
          const cost=180*obstruction(x,y)+(x-wantedX)**2+(y-wantedY)**2+
            .85*((x-(old?.goalX??priorX))**2+(y-(old?.goalY??priorY))**2);
          if (cost<best) {best=cost;bestX=x;bestY=y;}
        }
        // Rectangle sides provide exact clear positions; diagonals cover
        // corners where photographs, labels and neighbouring tips meet.
        const xs=[wantedX,priorX],ys=[wantedY,priorY];
        for (const rect of nearby) {
          for (const x of [rect.left,rect.right]) if (Math.abs(x)<=margin) xs.push(x);
          for (const y of [rect.top,rect.bottom]) if (Math.abs(y)<=margin) ys.push(y);
        }
        for (const x of xs) for (const y of ys) consider(x,y);
        for (const q of neighbours) for (const side of [-1,1]) {
          const d=side*Math.min(12,q.length*.21) - (bx*q.uy-by*q.ux);
          if (Math.abs(d)<margin) consider(d*q.uy,-d*q.ux);
        }
      }
      const emerging=Math.min(1,reach/10);
      const goalX=bestX*emerging, goalY=bestY*emerging;
      const [dx,vx]=old && !reduced ? travel(priorX,goalX,old.vx,dt) : [goalX,0];
      const [dy,vy]=old && !reduced ? travel(priorY,goalY,old.vy,dt) : [goalY,0];
      if (Math.abs(dx)+Math.abs(dy)>.01) {
        n.x+=dx; n.y+=dy;
        n.clearanceX=dx; n.clearanceY=dy;
        if (n.label) {n.label.x+=dx;n.label.y+=dy;}
      }
      current.set(key,{x:dx,y:dy,vx,vy,goalX,goalY,screenX:n.x,screenY:n.y});
      obstacles.push(extent(n));
      // The next tip also clears the caption already attached to this photo.
      // Advance last frame's label with its mark so it cannot chase a sibling.
      const caption=captions.get(n.id);
      if (old && caption && n.interactive) {
        obstacles.push({x:caption.x+caption.w/2+n.x-old.screenX,y:caption.y+caption.h/2+n.y-old.screenY,
          rx:caption.w/2,ry:caption.h/2});
      }
      const length=Math.hypot(n.x-parent.x,n.y-parent.y);
      if (length>1) neighbours.push({ux:(n.x-parent.x)/length,uy:(n.y-parent.y)/length,length});
      siblings.set(n.branchParent,neighbours);
    }
    last=current;
  };
}
