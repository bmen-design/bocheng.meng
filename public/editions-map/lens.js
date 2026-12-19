// The live canvases contain only ink. Captions, artwork and the document
// never enter this pass. Work in CSS-pixel space so retina and non-retina
// displays bend the same piece of a branch through the same angle.
const vertex = '#version 300 es\n'+`
out vec2 uv;
void main() {
  vec2 pos = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2);
  uv = vec2(pos.x, 1. - pos.y);
  gl_Position = vec4(pos*2.-1.,0.,1.);
}`;
// Integrate six neighbouring texels per axis. Each bilinear tap covers a
// pair, giving the normalized binomial weights [1,5,10,10,5,1]/32. Always
// halve at the same pixel centres, including on an odd width or height.
const downsample = '#version 300 es\n'+`
precision highp float;
uniform highp sampler2D source;
out vec4 outColor;
void main() {
  vec2 px=1./vec2(textureSize(source,0));
  vec2 p=gl_FragCoord.xy*2.*px;
  vec2 d=(5./3.)*px;
  vec2 x=vec2(d.x,0.),y=vec2(0.,d.y);
  vec4 c=texture(source,p)*.390625;
  c+=.1171875*(texture(source,p+x)+texture(source,p-x)+texture(source,p+y)+texture(source,p-y));
  c+=.03515625*(texture(source,p+d)+texture(source,p-d)+texture(source,p+x-y)+texture(source,p-x+y));
  outColor=c;
}`;

const fragment = '#version 300 es\n'+`
precision highp float;
uniform highp sampler2D ink,b1,b2,b3,b4,b5,b6;
uniform vec2 size;
uniform vec2 openings[6];
uniform int count;
uniform vec3 rail;
uniform vec4 motion;
uniform vec3 motes;
uniform float dpr;
in vec2 uv;
out vec4 outColor;

// A smooth sloped edge with a broad, much flatter interior. Bow the
// advancing meniscus by its momentum, then let surface tension relax it.
vec3 glass(vec2 p) {
  float span = clamp(size.y*.32, 180., 360.);
  float x = 2.*p.x/size.x-1.;
  float bow = (1.-x*x)*motion.x*18.;
  // Signed distance to the union of the visible openings. Blend both
  // normals near a seam instead of swapping the entire sheet mid-scroll.
  float edge = 512.;
  float s = 0.;
  for (int i=0;i<6;i++) {
    if (i>=count) break;
    vec2 band = openings[i];
    float dy = p.y - bow - (band.x+band.y)*.5;
    float d = abs(dy) - (band.y-band.x)*.5;
    float k = clamp(.5 + (edge-d)/96.,0.,1.);
    edge = mix(edge,d,k) - 48.*k*(1.-k);
    s = mix(s,clamp(dy/12.,-1.,1.),k);
  }
  vec2 slope = vec2(4.*x*motion.x*18./size.x,1.)*s;
  // Horizontal and vertical transitions overlap gently at the index.
  float inRail = (1.-smoothstep(rail.x-22.,rail.x+76.,p.x))
       * smoothstep(rail.y-64.,rail.y+22.,p.y)
       * (1.-smoothstep(rail.z-12.,rail.z+72.,p.y));
  float t = clamp((edge+56.)/160.,0.,1.);
  float deep = smoothstep(0.,span,edge);
  float cover = smoothstep(-56.,104.,edge);
  float height = 38.*cover+12.*deep;
  float grad = 38.*6.*t*(1.-t)/160.;
  float g = clamp(edge/span,0.,1.);
  grad += 12.*6.*g*(1.-g)/span;
  // Snell's law through the local normal. The graph sits a little below
  // the sheet. Do not use a sinusoidal texture or displace the typography.
  vec3 n = normalize(vec3(-grad*slope,1.));
  vec3 ray = refract(vec3(0.,0.,-1.),n,1./1.46);
  vec2 shift = ray.xy/(-ray.z)*(height+36.);
  float depth = max(inRail*.91,cover*.21+deep*.79);
  // A softly focused subject seen through the glass edge stays soft.
  depth += (1.-depth)*motion.z;
  return vec3(shift*motion.y*(1.-inRail),depth);
}

// Mix the three neighbouring blur levels with a quadratic spline. The
// derivative agrees across each level, so defocus does not change in steps.
vec4 tap(highp sampler2D band, vec2 pixel, float scale) {
  return textureLod(band,pixel/(scale*vec2(textureSize(band,0))),0.);
}
vec4 diffuse(vec2 at,float sigma) {
  float r=sigma*dpr;
  float level=.5*log2(1.+1.7*r*r);
  vec2 p=at*vec2(textureSize(ink,0));
  if (level<=.5)
    return mix(textureLod(ink,at,0.),tap(b1,p,2.),level);
  float i=min(5.,floor(level+.5));
  float f=clamp(level-i,-.5,1.);
  vec3 w=vec3(.5*(.5-f)*(.5-f),.75-f*f,.5*(.5+f)*(.5+f));
  if (i==1.) return w.x*textureLod(ink,at,0.)+w.y*tap(b1,p,2.) +w.z*tap(b2,p,4.);
  if (i==2.) return w.x*tap(b1,p,2.) +w.y*tap(b2,p,4.) +w.z*tap(b3,p,8.);
  if (i==3.) return w.x*tap(b2,p,4.) +w.y*tap(b3,p,8.) +w.z*tap(b4,p,16.);
  if (i==4.) return w.x*tap(b3,p,8.) +w.y*tap(b4,p,16.)+w.z*tap(b5,p,32.);
  if (f>.5) return mix(tap(b5,p,32.),tap(b6,p,64.),f);
  return w.x*tap(b4,p,16.)+w.y*tap(b5,p,32.)+w.z*tap(b6,p,64.);
}

// Quiet, persistent echoes of the square branch tips. The seed belongs to
// the glass, never a frame counter. Ink underneath supplies their density.
float dust(vec2 p, float z, float coverage) {
  if (z<=.24 || coverage<=.002 || p.x<rail.x+24.) return 0.;
  float stepPx = size.x<700. ? 34. : 42.;
  vec2 cell = floor(p/stepPx);
  vec3 a = fract(vec3(cell.xyx)*vec3(.1031,.1030,.0973));
  a += dot(a,a.yzx+33.33);
  vec3 seed = fract((a.xxy+a.yzz)*a.zyx);
  vec2 drift = mat2(motes.x,motes.y,-motes.y,motes.x)*(seed.yz-.5)*5.;
  vec2 d = abs(p-(cell+.18+.64*seed.xy)*stepPx-drift-vec2(0.,2.5*motion.x));
  float radius = .64 + .58*seed.z;
  float aa = .56/dpr;
  float point = 1.-smoothstep(radius-aa,radius+aa,max(d.x,d.y));
  float tint = smoothstep(.24,.75,z)*smoothstep(.002,.020,coverage);
  return point*tint*smoothstep(rail.x+24.,rail.x+112.,p.x)*(.15+.14*seed.y);
}
void main() {
  vec3 lens = glass(uv*size);
  float z = lens.z*motion.w;
  // Roll off the spread before it overwhelms a four-pixel tip. Retain
  // the thin branches without turning the denser joints into bright halos.
  float sigma = 3.*tanh(z*(2.+8.*z)/3.);
  float transmission = .43+.57*exp(-7.*z);
  vec4 c = diffuse(uv+lens.xy*motion.w/size,sigma);
  transmission += (.78-.23*smoothstep(.25,.76,z))*(1.-transmission)*exp(-8.*c.a);
  vec4 fog = vec4(min(c.rgb,vec3(c.a)),c.a)*transmission;
  // Keep the existing dust distribution as the branches recede.
  float alpha = dust(uv*size, z, c.a)*sqrt(.14+.86*exp(-5.8*z));
  vec3 pigment = mix(vec3(.05,.85,.54),vec3(.23,.56,1.),motes.z);
  outColor = fog*(1.-alpha) + vec4(pigment,1.)*alpha;
}`;

function program(gl,source,names) {
  const p=gl.createProgram();
  for (const [type,text] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,source]]) {
    const shader=gl.createShader(type);
    gl.shaderSource(shader,text);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader,gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(shader));
    gl.attachShader(p,shader);
    gl.deleteShader(shader);
  }
  gl.linkProgram(p);
  if (!gl.getProgramParameter(p,gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(p));
  gl.useProgram(p);
  return {handle:p,uniforms:Object.fromEntries(names.map(k=>[k,gl.getUniformLocation(p,k)]))};
}
function defocus(gl,canvas) {
  // Whole, premultiplied colour travels down this pyramid. Half-float
  // prevents the faintest stems from being rounded away on each pass.
  const levels = ['ink','b1','b2','b3','b4','b5','b6'];
  const half = gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float');
  const reduce = program(gl,downsample,['source']);
  const pass = program(gl,fragment,[...levels,'size','dpr','openings[0]','count','rail','motion','motes']);
  const u = pass.uniforms;
  const buffers = levels.map((name,i)=>{
    gl.uniform1i(u[name],i);
    gl.activeTexture(gl.TEXTURE0+i);
    const image = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D,image);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
    return {image, target:i ? gl.createFramebuffer() : null};
  });
  gl.activeTexture(gl.TEXTURE0);
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true);
  function resize(w,h) {
    canvas.width=w;
    canvas.height=h;
    for(let i=1;i<buffers.length;i++) {
      const b=buffers[i];
      b.w=w=Math.ceil(w/2);
      b.h=h=Math.ceil(h/2);
      gl.activeTexture(gl.TEXTURE0+i);
      gl.bindFramebuffer(gl.FRAMEBUFFER,b.target);
      gl.texImage2D(gl.TEXTURE_2D,0,half?gl.RGBA16F:gl.RGBA8,w,h,0,gl.RGBA,
          half?gl.HALF_FLOAT:gl.UNSIGNED_BYTE,null);
      gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,b.image,0);
      if (gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)
        throw Error('Optical buffer unavailable');
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER,null);
    gl.activeTexture(gl.TEXTURE0);
  }
  const bands=new Float32Array(12);
  let w=0,h=0,checked=false;
  return (source,s)=>{
    const change=source.width!==w || source.height!==h;
    if (change) {
      w=source.width;
      h=source.height;
      resize(w,h);
      gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,source);
    } else gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,gl.RGBA,gl.UNSIGNED_BYTE,source);
    gl.useProgram(reduce.handle);
    for(let i=1;i<buffers.length;i++) {
      const b=buffers[i];
      gl.bindFramebuffer(gl.FRAMEBUFFER,b.target);
      gl.viewport(0,0,b.w,b.h);
      gl.uniform1i(reduce.uniforms.source,i-1);
      gl.drawArrays(gl.TRIANGLES,0,3);
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER,null);
    gl.viewport(0,0,w,h);
    gl.useProgram(pass.handle);
    gl.uniform2f(u.size,innerWidth,innerHeight);
    gl.uniform1f(u.dpr,w/innerWidth);
    const windows=s.openings ?? [[s.top,s.bottom]];
    const count=Math.min(windows.length,bands.length/2);
    for(let i=0;i<count;i++) bands.set(windows[i],i*2);
    gl.uniform1i(u.count,count);
    gl.uniform2fv(u['openings[0]'],bands);
    const t=s.force ? window.parent.performance.now()*.00032 : 0;
    gl.uniform3f(u.motes,Math.cos(t),Math.sin(t),s.blue?1:0);
    gl.uniform3f(u.rail,s.railRight,s.railTop,s.railBottom);
    gl.uniform4f(u.motion,s.sway,s.force,Math.max(s.under*.78,s.veil??0),s.weight);
    gl.drawArrays(gl.TRIANGLES,0,3);
    if (!checked || change) {
      checked=true;
      const error=gl.getError();
      if (error) throw Error('Ink surface unavailable '+error);
    }
  };
}

// Only one output per frame, even when WebGPU replaces a fallback canvas.
// Read immediately after the draw, before presentation clears the buffer.
let surface, render, previous, fallback, sheet;
function resetInk(source) {
  source.style.opacity='';
  if (fallback) source.style.filter='';
  source.style.maskImage='';
  source.style.webkitMaskImage='';
}
function useSoftGlass() {
  if (fallback) return;
  surface?.remove();
  if (previous) resetInk(previous);
  fallback=document.createElement('canvas');
  fallback.setAttribute('aria-hidden','true');
  fallback.style.cssText='position:fixed;inset:0;pointer-events:none;filter:blur(3px);width:100%;height:100%';
  sheet=fallback.getContext('2d');
  document.documentElement.dataset.optics='soft';
}
export function prepareLens() {
  if (surface || fallback) return;
  surface=document.createElement('canvas');
  surface.className='optical-pass';
  surface.setAttribute('aria-hidden','true');
  surface.style.pointerEvents='none';
  try {
    const gl=surface.getContext('webgl2',{alpha:true,antialias:false,depth:false,stencil:false,
      premultipliedAlpha:true,powerPreference:'low-power'});
    if (!gl) return useSoftGlass();
    surface.addEventListener('webglcontextlost',useSoftGlass,{once:true});
    render=defocus(gl,surface);
  } catch {
    useSoftGlass();
  }
}

export function expose(source) {
  const s=window.frameElement?.lens;
  if (!s || !source.width || !source.height || !source.isConnected) {
    if (previous) {
      resetInk(previous);
      surface?.remove();
      fallback?.remove();
      previous=null;
    }
    return;
  }
  if (source!==previous) {
    if (previous) resetInk(previous);
    previous=source;
  }
  prepareLens();
  if (!fallback) {
    try {
      render(source,s);
      if (source.nextElementSibling!==surface) source.after(surface);
      if (source.style.opacity!=='0') source.style.opacity='0';
      if (document.documentElement.dataset.optics!=='lens') document.documentElement.dataset.optics='lens';
      return;
    } catch {
      useSoftGlass();
    }
  }
  // WebKit can skip backdrop-filter inside a transparent frame. Use a
  // low-resolution copy of the ink and complementary masks instead.
  if (!sheet) return;
  const w=innerWidth, h=innerHeight;
  if (fallback.width!==w || fallback.height!==h) {
    fallback.width=w;
    fallback.height=h;
    sheet.imageSmoothingQuality='high';
  }
  sheet.globalCompositeOperation='copy';
  sheet.drawImage(source,0,0,w,h);
  if (source.nextElementSibling!==fallback) source.after(fallback);
  const windows=s.openings ?? [[s.top,s.bottom]];
  const mask=(outer,inner)=>{
    const stop=(alpha,y)=>'rgba(0,0,0,'+alpha+') '+y+'px';
    if (!windows.length) return 'linear-gradient('+stop(outer,0)+','+stop(outer,1)+')';
    return 'linear-gradient('+windows.flatMap(([top,bottom])=>[
      stop(outer,top-150),stop(inner,top+36),stop(inner,bottom-36),stop(outer,bottom+150)
    ]).join(',')+')';
  };
  const strength=s.weight, blur=Math.max(s.under*.78,s.veil??0)*strength;
  // Apply the same exposure to both layers, including the feathered rim.
  // Their weights must sum to the desired transmission at each depth.
  // This path has no per-pixel coverage, so use a single middle exposure.
  const transmission=z=>.56+.44*Math.exp(-8*z);
  const inner=transmission(blur), outer=transmission(strength);
  source.style.filter=blur>0?'blur('+(3*Math.tanh(blur*(2+8*blur)/3)).toFixed(3)+'px)':'';
  source.style.webkitMaskImage=source.style.maskImage=mask((1-strength)*outer,(1-blur)*inner);
  fallback.style.webkitMaskImage=fallback.style.maskImage=mask(strength*outer,blur*inner);
}
