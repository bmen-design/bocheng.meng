const turn = 2*Math.PI;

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
  const bend = -.15*Math.sin(phase)*latitude;
  const radial = 1 + latitude*(.082*crest+.033*Math.cos(angle-.6)) + .023*tip;
  const du = radial*(u*Math.cos(bend)-v*Math.sin(bend)) - u;
  const dv = radial*(v*Math.cos(bend)+u*Math.sin(bend)) - v;
  const lift = reach*(.037*Math.sin(2*angle+.4*crest)+.017*tip)
    + depth*(.027*latitude*crest+.014*tip);

  const across = ct*dv-st*lift;
  return {x:strength*(c*du-s*across), y:strength*(s*du+c*across), z:strength*(st*dv+ct*lift)};
}
