struct NodeVertexInput {
  @location(0) geometry: vec4f,
  @location(1) color: vec4f,
  @location(2) clip: vec4f,
  @location(3) textureData: vec4f,
}

struct NodeVertexOutput {
  @builtin(position) position: vec4f,
  @location(0) local: vec2f,
  @location(1) @interpolate(flat) color: vec4f,
  @location(2) @interpolate(flat) shape: f32,
  @location(3) @interpolate(flat) radius: f32,
  @location(4) @interpolate(flat) clipMin: vec2f,
  @location(5) @interpolate(flat) clipMax: vec2f,
  @location(6) @interpolate(flat) imageSlot: f32,
  @location(7) @interpolate(flat) outline: f32,
  @location(8) @interpolate(flat) outlineTint: f32,
  // Half the mark's width and height: a square's, or a thumbnail's own shape.
  @location(9) @interpolate(flat) halfSize: vec2f,
  @location(10) @interpolate(flat) imageHalfSize: vec2f,
}

// Mirrors NODE_OUTLINE_GAP in frame.ts.
const OUTLINE_GAP = 1.5;

// Shared with edges.wgsl, which reads only `viewport`.
struct Globals {
  // CSS width and height, then the device scale on each axis.
  viewport: vec4f,
  // The thumbnail outline's Display P3 colour in rgb.
  outline: vec4f,
}

@group(0) @binding(0) var<uniform> globals: Globals;
@group(0) @binding(1) var nodeSampler: sampler;
@group(0) @binding(2) var nodeTextures: texture_2d_array<f32>;

// A loaded thumbnail fits its image's own shape, width over height in
// `aspect`, inside its square, as Canvas2D fits it; any other mark fills it.
fn markHalfSize(shape: f32, radius: f32, aspect: f32) -> vec2f {
  if (shape != 3.0 || aspect <= 0.0) {
    return vec2f(radius);
  }
  return select(
    vec2f(radius * aspect, radius),
    vec2f(radius, radius / aspect),
    aspect >= 1.0,
  );
}

fn quadCorner(vertexIndex: u32) -> vec2f {
  switch vertexIndex {
    case 0u { return vec2f(-1.0, -1.0); }
    case 1u { return vec2f(1.0, -1.0); }
    case 2u { return vec2f(-1.0, 1.0); }
    case 3u { return vec2f(-1.0, 1.0); }
    case 4u { return vec2f(1.0, -1.0); }
    default { return vec2f(1.0, 1.0); }
  }
}

@vertex
fn vertexMain(input: NodeVertexInput, @builtin(vertex_index) vertexIndex: u32) -> NodeVertexOutput {
  let cssSize = globals.viewport.xy;
  let scale = globals.viewport.zw;
  let pixel = 1.0 / max(0.0001, min(scale.x, scale.y));
  // Thumbnail outlines are centred OUTLINE_GAP px outside the image.
  let shape = input.geometry.w;
  let morph = shape >= 5.0;
  let phase = clamp(shape - 5.0, 0.0, 1.0);
  let outline = select(select(0.0, input.textureData.y, shape == 3.0),
    input.textureData.y * phase, morph);
  let padding = pixel * 1.5 + select(0.0, 0.5, input.geometry.w == 2.0)
    + select(0.0, OUTLINE_GAP + 1.0, outline > 0.0);
  let radius = max(input.geometry.z, 0.0);
  let local = quadCorner(vertexIndex) * (radius + padding);
  let css = input.geometry.xy + local;
  let physicalSize = cssSize * scale;
  let physical = css * scale;
  var output: NodeVertexOutput;
  output.position = vec4f(
    physical.x / physicalSize.x * 2.0 - 1.0,
    1.0 - physical.y / physicalSize.y * 2.0,
    0.0,
    1.0,
  );
  output.local = local;
  output.color = input.color;
  output.shape = input.geometry.w;
  output.radius = radius;
  output.clipMin = input.clip.xy * scale;
  output.clipMax = input.clip.zw * scale;
  output.imageSlot = input.textureData.x;
  output.outline = outline;
  output.outlineTint = input.textureData.z;
  output.halfSize = markHalfSize(input.geometry.w, radius, input.textureData.w);
  output.imageHalfSize = output.halfSize;
  if (morph) {
    let photo = markHalfSize(3.0, radius, input.textureData.w);
    output.halfSize = mix(vec2f(radius), photo, phase);
    // Centre-crop without stretching while the silhouette changes aspect.
    let cover = output.halfSize / max(photo, vec2f(0.0001));
    output.imageHalfSize = photo * max(cover.x, cover.y);
  }
  return output;
}

fn intervalCoverage(value: f32, halfSize: f32, pixel: f32) -> f32 {
  return clamp((value + halfSize) / pixel + 0.5, 0.0, 1.0)
    - clamp((value - halfSize) / pixel + 0.5, 0.0, 1.0);
}

fn boxCoverage(local: vec2f, halfSize: vec2f, pixel: vec2f) -> f32 {
  return intervalCoverage(local.x, halfSize.x, pixel.x)
    * intervalCoverage(local.y, halfSize.y, pixel.y);
}

// Match Canvas strokeRect in CSS pixels, including its square corners.
fn boxStroke(local: vec2f, halfSize: vec2f, pixel: vec2f, width: f32) -> f32 {
  let inset = vec2f(width * 0.5);
  return boxCoverage(local, halfSize + inset, pixel)
    - boxCoverage(local, max(vec2f(0.0), halfSize - inset), pixel);
}

fn plainNodeColor(input: NodeVertexOutput, coverage: f32) -> vec4f {
  let alpha = input.color.a * coverage;
  return vec4f(input.color.rgb * alpha, alpha);
}

fn imageNodeColor(input: NodeVertexOutput, coverage: f32) -> vec4f {
  let uvInset = 0.5 / f32(textureDimensions(nodeTextures).x);
  let uv = clamp(
    input.local / max(input.imageHalfSize * 2.0, vec2f(0.0001)) + vec2f(0.5),
    vec2f(uvInset),
    vec2f(1.0 - uvInset),
  );
  // Explicit LOD: sampling happens under non-uniform per-instance control flow.
  let sample = textureSampleLevel(
    nodeTextures, nodeSampler, uv, i32(max(input.imageSlot, 0.0)), 0.0,
  );
  let alpha = sample.a * input.color.a * coverage;
  return vec4f(sample.rgb * alpha, alpha);
}

@fragment
fn fragmentMain(input: NodeVertexOutput) -> @location(0) vec4f {
  let pixel = 1.0 / globals.viewport.zw;
  var coverage = boxCoverage(input.local, input.halfSize, pixel);
  if (input.shape == 2.0) {
    coverage = boxStroke(input.local, input.halfSize, pixel, 1.0);
  }
  let phase = select(1.0, clamp(input.shape - 5.0, 0.0, 1.0), input.shape >= 5.0);
  let ring = boxStroke(input.local, input.halfSize + vec2f(OUTLINE_GAP * phase), pixel, 0.5) * input.outline;
  let position = input.position;
  if (
    (coverage <= 0.0 && ring <= 0.0) ||
    input.color.a <= 0.0 ||
    input.radius <= 0.0 ||
    input.clipMax.x <= input.clipMin.x ||
    input.clipMax.y <= input.clipMin.y ||
    position.x < input.clipMin.x ||
    position.y < input.clipMin.y ||
    position.x >= input.clipMax.x ||
    position.y >= input.clipMax.y
  ) {
    discard;
  }
  var fill = plainNodeColor(input, coverage);
  if (input.shape == 3.0 && input.imageSlot >= 0.0) {
    fill = imageNodeColor(input, coverage);
  } else if (input.shape >= 5.0 && input.imageSlot >= 0.0) {
    fill = mix(fill, imageNodeColor(input, coverage), phase);
  }
  // The border may overlap the photo's edge near the start of a reveal.
  let border = mix(globals.outline.rgb, input.color.rgb, input.outlineTint);
  return vec4f(border * ring, ring) + fill * (1.0 - ring);
}
