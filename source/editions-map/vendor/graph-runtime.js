/* Shopify Editions Fall 2026 graph simulation, public build 5204604. Standalone edition with frame identifiers and local rendering. */

import {restingBranchBlue, restingBranchGreen, activeBranchBlue, activeBranchGreen, blueTip} from '../branch-colours.js?v=72d2189d';

// local/frame-D9XWMqrL.js
var a = 16;
var c = 12;
var _ = 13;
var d = 14;
var i = 20;
var N = 6;
var t = {
  circle: 0,
  square: 1,
  ring: 2,
  image: 3
};

// local/highlight-DCMos8d7.js
var T = 1.5;
var h = 6;
var l = 4;
var A = 4;
function D(i3) {
  return i3 === t.circle || i3 === t.ring;
}
function H(i3, r3, n2, _2 = h) {
  if (n2 <= 0 || !D(i3[r3 + 3])) return;
  const c3 = i3[r3 + 2];
  i3[r3 + 2] = c3 + (_2 - c3) * n2, i3[r3 + 3] = t.ring;
}
function L(i3, r3, n2, _2, c3, R2 = n2) {
  const N4 = i3[r3 + 3] === t.image;
  N4 || (i3[r3 + 2] = i3[r3 + 2] + T * R2);
  for (let a4 = 0; a4 < 3; a4++) {
    const O4 = i3[r3 + 4 + a4];
    i3[r3 + 4 + a4] = O4 + (_2[a4] - O4) * n2;
  }
  i3[r3 + _] = N4 ? c3 : 0, i3[r3 + d] = N4 ? n2 : 0;
}
function U(i3, r3, n2, _2 = 1) {
  for (let c3 = 0; c3 < 3; c3++) i3[r3 + 8 + c3] = i3[r3 + 12 + c3] = n2[c3];
  i3[r3 + 11] = i3[r3 + 11] * _2, i3[r3 + 15] = i3[r3 + 15] * _2;
}

// local/pack-C0ImK1he.js
var A2 = {
  seed: 15,
  trunkReach: 0.4,
  tertiaryRadiusJitter: 1,
  ringAspectX: 1.2,
  linkLength: 100,
  magnetOn: true,
  magnet: 1,
  magnetRadius: 15,
  magnetSections: 1,
  repel: 6e4,
  repelRange: 240,
  rootRepel: 3,
  linkStiffness: 0.5,
  linkDamp: 1,
  velDamp: 2.5,
  restitution: 0.6,
  maxSpeed: 1400,
  margin: 0,
  collidePad: 3,
  wallSoft: 20,
  wallSoftForce: 1,
  sectionSpace: 180,
  sectionRepel: 1.2,
  warmup: 160,
  warmBudget: 8,
  responsive: true,
  orbitOn: true,
  orbitSpeed: 0.02,
  orbitGain: 0.5,
  orbitFollow: 1,
  orbitAlternate: true,
  constrictOn: true,
  constrict: 0.25,
  hoverConstrict: 0.25,
  hoverStagger: 0.15,
  hoverResponse: 15,
  hoverSlow: 0.2,
  grabPull: 38,
  grabResponse: 30,
  releaseRelaxation: 3,
  releaseDamping: 14,
  grabSturdiness: 0.05,
  throwOn: true,
  throwScale: 1.25,
  dragStiffenBy: 1,
  dragDampenBy: 0.75,
  centerFill: 0,
  homeStrength: 1,
  openingBoost: 0,
  settleTime: 1.5,
  repelOn: true,
  cursorRepel: 2,
  repelRadius: 265,
  repelSections: 0.6,
  repelInner: 24,
  repelCarry: 1.45,
  repelShield: 1,
  repelGate: 24,
  repelMaxSpeed: 1800,
  repelFade: 0.04,
  driftOn: false,
  drift: 173,
  driftScale: 1.2,
  driftSpeed: 0.1,
  driftGain: 1,
  driftLeaf: 0.88,
  rootRadius: 4,
  sectionRadius: 4,
  updateRadius: 2,
  featuredRadius: 4,
  imageRadius: 8
};
var R = {
  flowOn: true,
  flowSpeed: 1.5,
  flowTrail: 1
};
var w = 2;
function O(t3) {
  let n2 = 2166136261;
  for (let e3 = 0; e3 < t3.length; e3++) n2 = Math.imul(n2 ^ t3.charCodeAt(e3), 16777619);
  return n2 >>> 0;
}
function x(t3) {
  return 0.1 + t3 % 7 * 0.015;
}
function g(t3, n2, e3 = 1) {
  const o2 = ((n2 * x(t3) * e3 + (t3 >>> 8) % 1e3 / 1e3) % 1 + 1) % 1;
  return t3 % 2 ? o2 : 1 - o2;
}
var F = class {
  packets = [];
  settings = {
    ...R
  };
  count;
  #e;
  constructor(n2, e3 = w) {
    this.count = e3, this.#e = new Uint32Array(n2.length * e3);
    for (const [o2, i3] of n2.entries())
      for (let s3 = 0; s3 < e3; s3++) this.#e[o2 * e3 + s3] = O(`${i3}:dot:${s3}`);
  }
  step(n2) {
    if (this.packets.length = 0, !this.settings.flowOn) return this.packets;
    const {
      flowSpeed: e3,
      flowTrail: o2
    } = this.settings;
    for (let i3 = 0; i3 < this.#e.length; i3++) {
      const s3 = this.#e[i3], d4 = g(s3, n2, e3), c3 = g(s3, n2 - o2, e3);
      Math.abs(d4 - c3) > 0.5 || this.packets.push({
        edge: Math.floor(i3 / this.count),
        head: d4,
        tail: c3
      });
    }
    return this.packets;
  }
};
var k = 3;
var D2 = 2;
function T2(t3, n2) {
  const e3 = t3.nodes.length, o2 = new Int32Array(e3).fill(-1), i3 = new Int32Array(e3).fill(-1), s3 = Array.from({
    length: e3 + 1
  }, () => []), d4 = new Map(t3.nodes.map((r3, a4) => [r3.id, a4])), c3 = new Set(t3.hubIds ?? []), h4 = (r3) => c3.has(r3.id) || r3.role === "section" && !r3.primarySectionId, u3 = t3.nodes.map((r3, a4) => ({
    node: r3,
    index: a4
  })).filter(({
    node: r3
  }) => h4(r3)).sort((r3, a4) => r3.node.id.localeCompare(a4.node.id)).map(({
    index: r3
  }) => r3);
  s3[e3] = [...u3].sort((r3, a4) => r3 - a4);
  for (const [r3, a4] of u3.entries()) i3[a4] = r3;
  for (const [r3, a4] of t3.nodes.entries()) {
    if (h4(a4)) continue;
    const l2 = d4.get(a4.primarySectionId ?? ""), f3 = l2 === void 0 ? void 0 : t3.nodes[l2];
    if (l2 === void 0 || l2 === r3 || !f3 || f3.role !== "section" && !c3.has(f3.id)) throw new Error(`Graph update ${a4.id} is missing a primary section`);
    o2[r3] = l2, s3[l2]?.push(r3);
  }
  const p2 = new Float32Array(t3.nodes.length + 1);
  y(p2, t3, n2);
  const m2 = new Float32Array(t3.nodes.length);
  return I(m2, t3, n2.seed), {
    count: e3,
    rootIndex: e3,
    sections: u3,
    sectionOf: o2,
    sectionOrdinal: i3,
    children: s3,
    samples: m2,
    radius: p2,
    maxRadius: Math.max(...p2)
  };
}
function v(t3) {
  const n2 = t3.length;
  let e3 = Math.max(1, Math.floor(n2 / 2));
  for (; e3 > 1 && S(e3, n2) !== 1; ) e3--;
  const o2 = [...t3].sort((i3, s3) => i3 - s3);
  return t3.map((i3) => o2.indexOf(i3) * e3 % n2);
}
function S(t3, n2) {
  return n2 ? S(n2, t3 % n2) : t3;
}
function y(t3, n2, e3) {
  for (const [o2, i3] of n2.nodes.entries()) t3[o2] = Math.max(0, M(i3, e3));
  t3[n2.nodes.length] = Math.max(0, e3.rootRadius);
}
function I(t3, n2, e3) {
  for (const [o2, {
    id: i3
  }] of n2.nodes.entries()) t3[o2] = b(i3, e3);
}
function M(t3, n2) {
  return t3.shape === "ring" ? n2.rootRadius : t3.role === "section" ? n2.sectionRadius : t3.prominence === "featured" ? n2.featuredRadius : t3.shape === "image" ? n2.imageRadius : n2.updateRadius;
}
function b(t3, n2) {
  let e3 = n2 >>> 0;
  for (let o2 = 0; o2 < t3.length; o2++) e3 = Math.imul(e3 ^ t3.charCodeAt(o2), 16777619) >>> 0;
  return e3 = Math.imul(e3 ^ e3 >>> 16, 2246822507) >>> 0, e3 = Math.imul(e3 ^ e3 >>> 13, 3266489909) >>> 0, ((e3 ^ e3 >>> 16) >>> 0) / 4294967295 * 2 - 1;
}

// local/clamp-co6UzHBn.js
function c2(a4, t3, n2) {
  return Math.min(Math.max(a4, t3), n2);
}

// local/easing-BhDfN7yX.js
var a2 = (s3, c3, n2) => c2((s3 - c3) / (n2 - c3), 0, 1);
var r = (s3) => {
  const c3 = c2(s3, 0, 1);
  return c3 * c3 * (3 - 2 * c3);
};
var e = (s3, c3, n2) => s3 + (c3 - s3) * n2;
var u = (s3) => 1 - (1 - c2(s3, 0, 1)) ** 3;
var i2 = (s3) => {
  const c3 = c2(s3, 0, 1);
  return c3 < 0.5 ? 4 * c3 ** 3 : 1 - (-2 * c3 + 2) ** 3 / 2;
};

// local/colorPalette-VQpnhwit.js
var o = {
  blue: {
    customProperty: "--f26-color-brand",
    srgb: "#647AFE",
    displayP3: "color(display-p3 0.4093 0.4751 0.9644)",
    secondaryAlpha: 0.7,
    surface: {
      customProperty: "--f26-color-section-blue-surface",
      srgb: "#647AFE",
      displayP3: "color(display-p3 0.4093 0.4751 0.9644)"
    },
    button: {
      customProperty: "--f26-color-section-blue-button",
      srgb: "#647AFE",
      foreground: "white",
      displayP3: "color(display-p3 0.4093 0.4751 0.9644)"
    }
  },
  pink: {
    customProperty: "--f26-color-section-pink",
    srgb: "#B2005B",
    displayP3: "color(display-p3 0.638 0.0444 0.3511)",
    secondaryAlpha: 0.7,
    surface: {
      customProperty: "--f26-color-section-pink-surface",
      srgb: "#BE0062",
      displayP3: "color(display-p3 0.6808 0.0592 0.3804)"
    },
    button: {
      customProperty: "--f26-color-section-pink-button",
      srgb: "#4B0128",
      foreground: "white",
      displayP3: "color(display-p3 0.2655 0.0345 0.1539)"
    }
  },
  green: {
    customProperty: "--f26-color-section-green",
    srgb: "#00632E",
    displayP3: "color(display-p3 0.02 0.38 0.2)",
    secondaryAlpha: 0.7,
    surface: {
      customProperty: "--f26-color-section-green-surface",
      srgb: "#007035",
      displayP3: "color(display-p3 0.0299 0.4301 0.23)"
    },
    button: {
      customProperty: "--f26-color-section-green-button",
      srgb: "#002F17",
      foreground: "white",
      displayP3: "color(display-p3 0.02 0.18 0.1)"
    }
  },
  orange: {
    customProperty: "--f26-color-section-orange",
    srgb: "#B03400",
    displayP3: "color(display-p3 0.6358 0.2414 0.0442)",
    secondaryAlpha: 0.7,
    surface: {
      customProperty: "--f26-color-section-orange-surface",
      srgb: "#C13C00",
      displayP3: "color(display-p3 0.6992 0.2736 0.0608)"
    },
    button: {
      customProperty: "--f26-color-section-orange-button",
      srgb: "#491903",
      foreground: "white",
      displayP3: "color(display-p3 0.2655 0.1115 0.0345)"
    }
  },
  purple: {
    customProperty: "--f26-color-section-purple",
    srgb: "#7000A9",
    displayP3: "color(display-p3 0.4005 0.0444 0.638)",
    secondaryAlpha: 0.7,
    surface: {
      customProperty: "--f26-color-section-purple-surface",
      srgb: "#7900B4",
      displayP3: "color(display-p3 0.4322 0.0592 0.6808)"
    },
    button: {
      customProperty: "--f26-color-section-purple-button",
      srgb: "#310647",
      foreground: "white",
      displayP3: "color(display-p3 0.1731 0.0345 0.2655)"
    }
  },
  slate: {
    customProperty: "--f26-color-section-slate",
    srgb: "#0F0F0F",
    displayP3: "color(display-p3 0.0573 0.0573 0.0573)",
    secondaryAlpha: 0.7,
    surface: {
      customProperty: "--f26-color-section-slate-surface",
      srgb: "#171717",
      displayP3: "color(display-p3 0.0901 0.0901 0.0901)"
    },
    button: {
      customProperty: "--f26-color-section-slate-button",
      srgb: "#CECECE",
      foreground: "black",
      displayP3: "color(display-p3 0.8071 0.8071 0.8071)"
    }
  }
};
var r2 = "blue";

// local/wire-BRlyKbjJ.js
var e2 = {
  alpha: 0.2,
  fade: {
    start: 1,
    mid: 0.2,
    end: 0.85
  },
  width: 0.75,
  pulses: 2,
  pulseWidth: 1.25,
  pulseTail: 24,
  pulseSeconds: 4,
  pulseFade: {
    in: 0.1,
    out: 0.2
  }
};

// local/style-CMMBboSm.js
var f = {
  brand: `var(${o.blue.customProperty})`,
  graph: {
    background: "color(display-p3 1 1 1)"
  },
  section: {
    blue: {
      DEFAULT: `var(${o.blue.customProperty})`,
      surface: `var(${o.blue.surface.customProperty})`,
      button: `var(${o.blue.button.customProperty})`
    },
    pink: {
      DEFAULT: `var(${o.pink.customProperty})`,
      surface: `var(${o.pink.surface.customProperty})`,
      button: `var(${o.pink.button.customProperty})`
    },
    green: {
      DEFAULT: `var(${o.green.customProperty})`,
      surface: `var(${o.green.surface.customProperty})`,
      button: `var(${o.green.button.customProperty})`
    },
    orange: {
      DEFAULT: `var(${o.orange.customProperty})`,
      surface: `var(${o.orange.surface.customProperty})`,
      button: `var(${o.orange.button.customProperty})`
    },
    purple: {
      DEFAULT: `var(${o.purple.customProperty})`,
      surface: `var(${o.purple.surface.customProperty})`,
      button: `var(${o.purple.button.customProperty})`
    },
    slate: {
      DEFAULT: `var(${o.slate.customProperty})`,
      surface: `var(${o.slate.surface.customProperty})`,
      button: `var(${o.slate.button.customProperty})`
    }
  }
};
var h2 = /^color\(\s*display-p3\s+([\d.]+)\s+([\d.]+)\s+([\d.]+)(?:\s*\/\s*([\d.]+)(%?))?\s*\)$/i;
var s = m(o.blue.displayP3);
const greenBranchInk = `color(display-p3 ${restingBranchGreen.join(" ")} / 0.4)`;
const blueBranchInk = `color(display-p3 ${restingBranchBlue.join(" ")} / 0.4)`;
var b2 = {
  inkColor: `color(display-p3 ${restingBranchBlue.join(" ")})`,
  hoverColor: `color(display-p3 ${activeBranchGreen.join(" ")} / 0.4)`,
  sectionColor: `color(display-p3 ${restingBranchBlue.join(" ")})`,
  updateColor: `color(display-p3 ${blueTip.join(" ")})`,
  featuredColor: "#00ffdf",
  glowStrength: 1,
  imageStrokeColor: "color(display-p3 1 1 1 / 0.4)",
  sectionRingColor: "color(display-p3 1 1 1 / 0.75)",
  tetherStartColor: `color(display-p3 ${restingBranchBlue.join(" ")} / 0.5)`,
  tetherEndColor: blueBranchInk,
  relatedColor: "color(display-p3 0.7596 0.788 1)",
  sectionInk1: `color(display-p3 ${restingBranchBlue.join(" ")})`,
  sectionInk2: greenBranchInk,
  sectionInk3: blueBranchInk,
  sectionInk1End: blueBranchInk,
  sectionInk2End: greenBranchInk,
  sectionInk3End: blueBranchInk,
  tetherWidth: 1,
  relatedWidth: 0.75 * 0.6,
  relatedHoverWidth: 0.75,
  flowWidth: 1,
  relatedIdleAlpha: 0.15,
  relatedHoverAlpha: 0.5,
  containsAlpha: 0.7,
  contextAlpha: 0.5,
  pageMarkAlpha: 0.55
};
function A3(o2) {
  return {
    background: [...s, 0],
    backdrop: m(f.graph.background),
    ink: t2(o2.inkColor),
    hover: t2(o2.hoverColor),
    hoverAlpha: n(o2.hoverColor),
    root: s,
    section: t2(o2.sectionColor),
    update: t2(o2.updateColor),
    featured: t2(o2.featuredColor),
    glowStrength: o2.glowStrength,
    imageStroke: t2(o2.imageStrokeColor),
    imageStrokeAlpha: n(o2.imageStrokeColor),
    sectionRing: t2(o2.sectionRingColor),
    sectionRingAlpha: n(o2.sectionRingColor),
    tetherStart: t2(o2.tetherStartColor),
    tetherStartAlpha: n(o2.tetherStartColor),
    tetherEnd: t2(o2.tetherEndColor),
    tetherEndAlpha: n(o2.tetherEndColor),
    rootTetherEnd: t2("#26ff9e"),
    related: t2(o2.relatedColor),
    sectionInks: [t2(o2.sectionInk1), t2(o2.sectionInk2), t2(o2.sectionInk3)],
    sectionInkAlphas: [n(o2.sectionInk1), n(o2.sectionInk2), n(o2.sectionInk3)],
    sectionInkEnds: [t2(o2.sectionInk1End), t2(o2.sectionInk2End), t2(o2.sectionInk3End)],
    sectionInkEndAlphas: [n(o2.sectionInk1End), n(o2.sectionInk2End), n(o2.sectionInk3End)],
    tetherWidth: o2.tetherWidth,
    relatedWidth: o2.relatedWidth,
    relatedHoverWidth: o2.relatedHoverWidth,
    relatedIdleAlpha: o2.relatedIdleAlpha,
    relatedHoverAlpha: o2.relatedHoverAlpha,
    containsAlpha: o2.containsAlpha,
    contextAlpha: o2.contextAlpha,
    pageLineAlpha: e2.alpha,
    pageMarkAlpha: o2.pageMarkAlpha,
    flowWidth: o2.flowWidth
  };
}
var v2 = A3(b2);
function E(o2, e3, a4) {
  const c3 = p(o2), l2 = p(e3), u3 = p(a4);
  return [d2(0.8224621 * c3 + 0.177538 * l2), d2(0.0331941 * c3 + 0.9668058 * l2), d2(0.0170827 * c3 + 0.0723974 * l2 + 0.9105199 * u3)];
}
function t2(o2) {
  const e3 = h2.exec(o2.trim());
  if (e3) return [Number(e3[1]), Number(e3[2]), Number(e3[3])];
  const a4 = /^#([\da-f]{2})([\da-f]{2})([\da-f]{2})$/i.exec(o2.trim());
  return a4 ? E(parseInt(a4[1], 16) / 255, parseInt(a4[2], 16) / 255, parseInt(a4[3], 16) / 255) : [0, 0, 0];
}
function n(o2) {
  const e3 = h2.exec(o2.trim());
  if (!e3?.[4]) return 1;
  const a4 = Number(e3[4]) / (e3[5] ? 100 : 1);
  return Math.min(1, Math.max(0, a4));
}
function m(o2) {
  const e3 = h2.exec(o2);
  if (!e3) throw new Error(`Not a display-p3 colour: ${o2}`);
  return [Number(e3[1]), Number(e3[2]), Number(e3[3])];
}
function p(o2) {
  return o2 <= 0.04045 ? o2 / 12.92 : ((o2 + 0.055) / 1.055) ** 2.4;
}
function d2(o2) {
  return o2 <= 31308e-7 ? o2 * 12.92 : 1.055 * o2 ** (1 / 2.4) - 0.055;
}

// local/journey-B8CyvxC_.js
var O2 = 0.4;
var C = (n2) => 1.5 * r(a2(n2, 0.04, 0.3)) * (1 - r(a2(n2, 0.72, 0.98)));
var N2 = 0.12;
function b3(n2) {
  return N2 * (1 - c2(n2, 0, 1));
}
function d3(n2, t3, c3) {
  const s3 = e(Number(n2), Number(t3), c3.pan);
  return n2 || t3 ? Math.max(N2, e(s3, 1, c3.context)) : N2;
}
function f2(n2, t3, c3) {
  const s3 = c2(c3, 0, 1);
  return {
    x: s3 === 1 ? t3.x : e(n2.x, t3.x, s3),
    y: s3 === 1 ? t3.y : e(n2.y, t3.y, s3),
    scale: n2.scale
  };
}

// local/build-section-frame-D13SNIDg.js
var B = {
  push: 420,
  coverAt: 252,
  takeover: 612,
  focus: 1152,
  gather: 980,
  end: 1692,
  drop: 48
};
var ae = 900;
var Re = 0.76;
var yo = `max(1px, calc(100svh / ${ae}))`;
function As(e3) {
  return Math.max(1, e3 / ae);
}
var _e = 112;
function as(e3, t3, s3 = false, i3 = 1440, n2 = 0, a4 = As(t3)) {
  const o2 = e3 > 0, h4 = e3 / a4, r3 = e3 + n2, c3 = s3 ? +(h4 >= B.focus) : a2(r3 / a4, B.gather, B.end), f3 = r(a2(c3, 0.03, Re)), l2 = s3 ? 0 : r(a2(c3, 0, 0.72)), m2 = i3 <= 600 ? 88 : _e;
  return {
    scroll: e3,
    expandX: s3 && o2 ? 1 : r(a2(h4, 0, B.push)),
    expandY: s3 && o2 ? 1 : r(a2(h4, B.coverAt, B.takeover)),
    blend: s3 ? Number(o2) : r(a2(h4, 0, B.coverAt)),
    focus: s3 ? Number(o2) : u(a2(h4, 0, B.focus)),
    label: s3 ? Number(o2) : a2(h4, 0, B.focus),
    open: c3,
    menu: f3,
    depth: l2,
    turn: s3 ? 0 : he(Math.min(h4, B.focus)),
    contentY: re(c3, t3, m2, a4) + B.drop * (1 - r(c3)) - (s3 ? Math.max(0, e3 - a4 * B.focus) : Math.max(0, r3 - a4 * B.end))
  };
}
function he(e3) {
  return e3 * 15e-4 * Math.PI / 180;
}
function re(e3, t3, s3, i3 = 1) {
  const n2 = Math.max(1, t3 + 78 - s3), a4 = Math.min(i3 * (B.end - B.gather), n2 * 3), o2 = Math.min(32, Math.max(0, (3 * n2 - a4) / 18));
  return s3 + n2 * (1 - r(e3)) + a4 * e3 * e3 * (1 - e3) + o2 * 64 * e3 ** 3 * (1 - e3) ** 3;
}
function ce(e3, t3) {
  const s3 = t3 * 0.24, i3 = 0.8 + t3 * 0.168, n2 = r(a2(e3, s3, i3)), a4 = r(a2(e3, s3, 1));
  return {
    amount: n2,
    follow: e(a4, e3, n2),
    alpha: 1 - r(a2(n2, 0.94, 1))
  };
}
function Fe(e3, t3, s3, i3, n2) {
  const {
    amount: a4,
    follow: o2
  } = ce(i3, n2);
  return {
    x: e(e3.x, s3.x, o2) + (t3.x - e3.x) * (1 - a4),
    y: e(e3.y, s3.y, o2) + (t3.y - e3.y) * (1 - a4)
  };
}
function Ne(e3) {
  return 1 - r(a2(e3, 0, 0.2));
}
function Os(e3, t3, s3) {
  return {
    scale: e3.scale * s3,
    x: t3.x + (e3.x - t3.x) / s3,
    y: t3.y + (e3.y - t3.y) / s3
  };
}
function Oe(e3, t3, s3, i3, n2) {
  const a4 = e3.map((c3, f3) => {
    const l2 = Math.max(c3.top, t3), m2 = Math.min(c3.bottom, s3);
    return {
      index: f3,
      visible: Math.max(0, m2 - l2),
      score: Math.abs((l2 + m2) / 2 - (t3 + s3) / 2) + Math.max(0, c3.left) * 0.015,
      rect: c3
    };
  }).filter(({
    visible: c3,
    rect: f3
  }) => c3 > 0 && f3.right > 0 && f3.left < i3).sort((c3, f3) => c3.score - f3.score || c3.index - f3.index), o2 = a4[4]?.score ?? 1 / 0, h4 = e3.map(() => 0);
  for (const c3 of a4.slice(0, 4)) h4[c3.index] = r(a2(c3.visible, 0, Math.min(72, Math.max(1, c3.rect.height * 0.4)))) * (o2 === 1 / 0 ? 1 : r(a2(o2 - c3.score, 0, 36)));
  const r3 = n2 && a4.find(({
    index: c3
  }) => c3 === n2.index);
  return r3 && (h4[r3.index] = Math.max(h4[r3.index], n2.weight)), h4;
}
var Ps = {
  top: 72,
  bottom: 76
};
var Cs = 32;
function Pe(e3, t3, s3 = t3) {
  if (!(t3 > 0 && t3 < 1 && s3 > 0 && s3 < 1)) return 0;
  const i3 = (n2) => Math.sin(Math.PI / 2 * c2(n2 <= s3 ? n2 / s3 : (1 - n2) / (1 - s3), 0, 1));
  return i3(e3) / i3(t3);
}
function vo(e3, t3) {
  if (t3 <= 0) return e3;
  const s3 = 2 / Math.PI * Math.asin(1 / (1 + t3));
  return e3 < 0.5 ? Math.min(0.5, e3 / s3) : Math.max(0.5, 1 - (1 - e3) / s3);
}
var Ce = (e3) => r(a2(e3, 0.7, 1));
function Le(e3, t3, s3, i3, n2, a4 = A2) {
  const o2 = a4.orbitAlternate && s3 % 2 ? -1 : 1, h4 = a4.orbitOn ? i3 * a4.orbitSpeed * o2 : 0, r3 = Math.cos(h4), c3 = Math.sin(h4);
  return {
    x: (e3 * r3 - t3 * c3 - e3) * n2,
    y: (e3 * c3 + t3 * r3 - t3) * n2
  };
}
function os(e3, t3, s3 = v2) {
  return e3 ? {
    width: s3.tetherWidth * 1.2,
    alpha: 0.65
  } : {
    width: t3 ? s3.relatedWidth : s3.tetherWidth,
    alpha: 0.14
  };
}
function le(e3, t3, s3) {
  let i3 = 2166136261;
  for (const a4 of e3) i3 = Math.imul(i3 ^ a4.charCodeAt(0), 16777619);
  const n2 = (i3 >>> 0) / 4294967295 * Math.PI * 2;
  return {
    x: s3 * (2.2 * Math.sin(t3 * 0.55 + n2) + 0.8 * Math.sin(t3 * 0.23 + n2 * 2)),
    y: s3 * (2 * Math.cos(t3 * 0.43 + n2) + Math.sin(t3 * 0.19 + n2 * 3))
  };
}
function Ls(e3, t3) {
  return `${Math.min(e3, t3)}:${Math.max(e3, t3)}`;
}
var wo = class {
  frame;
  images;
  labelFrame = {
    labels: [],
    bounds: {
      left: 0,
      top: 0,
      width: 0,
      height: 0
    }
  };
  links;
  #t;
  #e;
  #n = [];
  #a;
  #o;
  #i;
  #r = -1;
  #h = /* @__PURE__ */ new Map();
  #f;
  #c;
  #l;
  #greenMarks;
  #d;
  #s;
  persistent;
  constructor(t3, s3, i3, n2, a4 = v2, o2) {
    this.#s = a4;
    const h4 = new Map(t3.nodes.map((f3, l2) => [f3.id, l2])), r3 = [];
    for (const [f3, l2] of i3.entries())
      for (const m2 of l2) r3.push({
        from: f3,
        to: m2,
        key: Ls(f3, m2),
        related: false,
        ...Ue(f3, n2, i3, a4)
      });
    for (const f3 of t3.edges) {
      if (f3.type !== "related_to") continue;
      const l2 = h4.get(f3.source), m2 = h4.get(f3.target);
      l2 === void 0 || m2 === void 0 || r3.push({
        from: l2,
        to: m2,
        key: Ls(l2, m2),
        related: true,
        ink: this.#s.related,
        inkAlpha: 1,
        inkEnd: this.#s.related,
        inkEndAlpha: 1
      });
    }
    this.links = r3, this.#t = new Float32Array(r3.length), this.#d = n2, this.#c = s3, this.#o = new Float32Array(n2 + 1), this.#i = new Uint8Array(n2 + 1), this.#f = new Uint8Array(n2 + 1), this.#l = new Float32Array((n2 + 1) * 3);
    for (const [f3, l2] of t3.nodes.entries()) this.#o[f3] = t[l2.shape], this.#i[f3] = l2.role === "section" ? 1 : 0, l2.role === "section" && this.#r < 0 && (this.#r = f3), this.#f[f3] = l2.role === "section" || t3.hubIds?.includes(l2.id) ? 1 : 0, this.#l.set(l2.shape === "ring" ? this.#s.ink : l2.role === "section" ? this.#s.section : l2.prominence === "featured" ? this.#s.featured : this.#s.update, f3 * 3);
    const c3 = o2 ? [...o2] : [];
    this.#a = new Float32Array(n2 + 1).fill(-1);
    for (const [f3, l2] of t3.nodes.entries()) {
      if (l2.homeDotRadius != null) {
        // Keep the simulation's original collision radius while drawing this
        // artwork slot with the same fill, hover ring and fade as an ordinary dot.
        if (this.#c === s3) this.#c = s3.slice();
        this.#c[f3] = l2.homeDotRadius;
        this.#o[f3] = t.circle;
        continue;
      }
      if (l2.shape !== "image" || !l2.thumbnailUrl) continue;
      const m2 = c3.indexOf(l2.thumbnailUrl);
      this.#a[f3] = m2 >= 0 ? m2 : o2 ? -1 : c3.push(l2.thumbnailUrl) - 1;
    }
    this.images = c3, this.#o[n2] = t.ring, this.#l.set(this.#s.ink, n2 * 3), this.#e = t3.nodes.map((f3, l2) => ({
      id: f3.id,
      x: 0,
      y: 0,
      radius: s3[l2],
      alpha: 0,
      interactive: false
    })), this.frame = {
      edgeLinks: [],
      nodeIds: [...t3.nodes.map((node) => node.id), "@root"],
      nodes: new Float32Array((n2 + 1) * a),
      nodeCount: n2 + 1,
      edges: new Float32Array((r3.length + n2 * w + He(t3)) * i),
      edgeCount: 0,
      background: this.#s.background,
      outline: this.#s.imageStroke
    };
    this.frame.nodeGreen = this.#greenMarks = new Uint8Array(n2 + 1);
    this.#classifyMarks();
    // The shared root has no branch of its own. Colour each green stem
    // and its travelling glints from the destination, retaining the ramp.
    for (const link of this.links) {
      if (link.from !== this.#d || !this.isGreen(link.to)) continue;
      link.green = true;
      link.ink = link.inkEnd = this.#s.sectionInks[1];
    }
    // Only opted-in background stems share the accent palette.
    const decorativeStems = new Map();
    for (const link of this.links) {
      const tip = t3.nodes[link.to];
      if (link.related || !tip?.mixDecorativeInk) continue;
      if (!decorativeStems.has(link.from)) decorativeStems.set(link.from, []);
      decorativeStems.get(link.from).push({link, order: Ge(tip.id)});
    }
    for (const stems of decorativeStems.values()) {
      stems.sort((a, b) => a.order - b.order);
      for (const {link} of stems.slice(0, Math.round(stems.length / 3))) {
        const accent = fe(this.#s, link.green ? 2 : 1);
        link.green = accent.green;
        link.ink = accent.ink;
        link.inkEnd = accent.inkEnd;
        this.#greenMarks[link.to] = Number(accent.green);
      }
    }
  }
  #classifyMarks() {
    this.#greenMarks.fill(0);
    const greenParents = new Set(), otherParents = new Set();
    for (const link of this.links) {
      if (link.related || link.from === this.#d) continue;
      if (link.green) {
        this.#greenMarks[link.to] = 1;
        greenParents.add(link.from);
      } else otherParents.add(link.from);
    }
    for (const parent of greenParents) if (!otherParents.has(parent)) this.#greenMarks[parent] = 1;
  }
  isGreen(index) { return !!this.#greenMarks[index]; }
  #hoverInk(link) {
    return link.green || (link.from === this.#d && this.isGreen(link.to)) ? this.#s.hover : activeBranchBlue;
  }
  scatterInks(t3, greenCenter) {
    for (const s3 of this.links) s3.related || s3.from === this.#d || Object.assign(s3, fe(this.#s, Ge(t3[s3.to] ?? "")));
    this.#classifyMarks();
    if (greenCenter !== undefined) this.#greenMarks[0] = Number(greenCenter);
  }
  build(t3, s3, i3, n2, a4, o2, h4 = {
    left: 0,
    top: 0,
    width: t3,
    height: s3
  }, r3, c3 = false) {
    const f3 = r3?.fade ?? 1, {
      nodes: l2,
      edges: m2
    } = this.frame, g4 = 1 + (this.#s.contextAlpha - 1) * n2.focus, p2 = h4.left + h4.width / 2, A4 = h4.top + h4.height / 2, P2 = (u3) => Math.max(g4, n2.nodes[u3] ?? 0), b4 = (u3) => u3 === n2.hovered ? 1 - this.#i[u3] : n2.labels[u3] ?? 0;
    for (let u3 = 0; u3 <= this.#d; u3++) {
      const S2 = u3 * k, M2 = u3 * a, F3 = u3 === this.#d;
      if (F3 && this.persistent?.fill) {
        this.#g(l2, M2, i3, p2, A4, t3, s3);
        continue;
      }
      const D4 = F3 ? f3 : i3.reveal[u3], E4 = F3 ? i3.rootScale : i3.scale[u3], V3 = i3.positions[S2] + p2, z2 = i3.positions[S2 + 1] + A4;
      l2[M2] = V3, l2[M2 + 1] = z2;
      const L2 = this.#c[u3] * Math.max(0, E4);
      l2[M2 + 2] = L2, l2[M2 + 3] = this.#o[u3];
      const Z2 = this.#o[u3] === t.circle ? (n2.glow[u3] ?? 0) * this.#s.glowStrength : 0;
      for (let W2 = 0; W2 < 3; W2++) {
        const H3 = this.#greenMarks[u3] && this.#o[u3] !== t.image
          ? this.#s.sectionInks[1][W2] : this.#l[u3 * 3 + W2];
        l2[M2 + 4 + W2] = H3 + (1 - H3) * Z2;
      }
      const $2 = this.#M(u3);
      l2[M2 + 7] = u3 === n2.hovered ? D4 : D4 * Math.max($2, P2(u3)), l2[M2 + 10] = t3, l2[M2 + 11] = s3, l2[M2 + c] = this.#a[u3];
      const q2 = u3 === n2.hovered ? 1 : Math.max($2, n2.nodes[u3] ?? 0), j2 = this.persistent?.anchor === u3;
      const activeInk = this.isGreen(u3) ? this.#s.hover : activeBranchBlue;
      L(l2, M2, q2, activeInk, Math.max(q2 * D4, this.#s.imageStrokeAlpha * l2[M2 + 7]), j2 ? 0 : b4(u3));
      const J2 = j2 ? 0 : n2.sectionRings[u3] ?? 0;
      if (j2 || (H(l2, M2, J2, l), H(l2, M2, n2.labels[u3] ?? 0, A), H(l2, M2, n2.rings[u3] ?? 0)), J2 > 0 && D(this.#o[u3])) {
        for (let W2 = 0; W2 < 3; W2++) l2[M2 + 4 + W2] += (activeInk[W2] - l2[M2 + 4 + W2]) * J2;
        l2[M2 + 7] *= 1 + (this.#s.sectionRingAlpha - 1) * J2;
      }
      const I3 = this.#e[u3];
      if (I3 && this.persistent) {
        I3.x = V3, I3.y = z2, I3.radius = Math.max(L2, l2[M2 + 2]);
        const W2 = u3 === n2.hovered, H3 = this.persistent.resting?.[u3] !== 0, Q2 = Math.max(n2.rings[u3] ?? 0, n2.sectionRings[u3] ?? 0);
        I3.alpha = o2 * D4 * (H3 ? 1 : Q2), I3.interactive = !H3 && W2 || I3.alpha >= 0.8, I3.focusable = !H3 && o2 * D4 >= 0.8, I3.side = n2.sides.get(u3), I3.hovered = u3 === this.persistent.anchor || W2 || this.persistent.held.includes(u3) || !H3 && Q2 > 0, I3.emphasized = I3.hovered, I3.full = true;
      } else if (I3) {
        I3.x = V3, I3.y = z2, I3.radius = Math.max(L2, l2[M2 + 2]);
        const W2 = u3 === n2.hovered, H3 = n2.rings[u3] ?? 0, Q2 = n2.labels[u3] ?? 0, ft2 = Math.min(1, Math.max(H3 * o2 * D4, Q2)), U3 = this.#i[u3] === 1, dt = U3 ? D4 * r(a2(i3.travel?.[u3] ?? 1, 0.5, 1)) : 0;
        I3.alpha = Math.max(ft2, dt), I3.interactive = W2 || (c3 && U3 ? o2 * D4 : ft2) >= 0.8, I3.focusable = !r3 && this.#f[u3] === 1 && o2 * D4 >= 0.8, I3.side = r3?.labelSide(u3) ?? n2.sides.get(u3), !r3 && this.#i[u3] === 1 && (u3 === this.#r ? (I3.side = "right", this.#h.set(u3, "right")) : I3.alpha > 0 ? (I3.side ??= this.#h.get(u3) ?? (V3 > p2 ? "left" : "right"), I3.side !== "center" && this.#h.set(u3, I3.side)) : this.#h.delete(u3)), I3.hovered = W2 || u3 !== n2.ambient && H3 > 0 && H3 >= Math.max(Q2, dt) - 1e-3, I3.emphasized = I3.hovered && this.#o[u3] !== t.square;
      }
    }
    let R2 = 0;
    for (const [u3, S2] of this.links.entries()) {
      const M2 = S2.from * k, F3 = S2.to * k, D4 = Math.min(Ws(i3, S2.from, this.#d), Ws(i3, S2.to, this.#d)), E4 = n2.connections.get(S2.key)?.alpha ?? 0, V3 = S2.from === this.#d ? n2.nodes[S2.to] ?? 0 : E4, z2 = f3 * (S2.related ? this.#s.relatedIdleAlpha * D4 * (1 - E4) * g4 : Math.max(D4, E4 * this.#s.containsAlpha) * Math.max(g4, V3));
      if (this.#t[u3] = z2, z2 < 5e-3) continue;
      const L2 = R2++ * i, Z2 = S2.related ? this.#s.relatedWidth : this.#s.tetherWidth;
      m2[L2] = i3.positions[M2] + p2, m2[L2 + 1] = i3.positions[M2 + 1] + A4, m2[L2 + 2] = i3.positions[F3] + p2, m2[L2 + 3] = i3.positions[F3 + 1] + A4, m2[L2 + 4] = m2[L2 + 5] = Z2;
      const $2 = !S2.related && this.#p(S2, n2.hovered);
      this.frame.edgeLinks[R2 - 1] = [this.frame.nodeIds[S2.from], this.frame.nodeIds[S2.to], 0, 1, S2.from, S2.to, m2[L2], m2[L2 + 1], m2[L2 + 2], m2[L2 + 3], S2.related ? "related_to" : "contains", !!S2.green, $2, S2];
      m2.set(S2.ink, L2 + 8), m2[L2 + 11] = $2 ? z2 : z2 * S2.inkAlpha, m2.set(S2.inkEnd, L2 + 12), m2[L2 + 15] = $2 ? z2 : z2 * S2.inkEndAlpha, m2[L2 + 18] = t3, m2[L2 + 19] = s3, $2 && U(m2, L2, this.#hoverInk(S2), this.#s.hoverAlpha);
    }
    R2 = this.#A(R2, a4, i3, n2.hovered, p2, A4, t3, s3), R2 = this.#m(R2, n2.connections, i3, p2, A4, t3, s3), this.frame.edgeCount = R2, this.#n.length = 0, n2.hovered >= 0 && this.#e[n2.hovered] && this.#n.push(this.#e[n2.hovered]);
    for (const u3 of this.#e) (u3.alpha >= 0.01 || u3.focusable) && u3 !== this.#n[0] && this.#n.push(u3);
    return this.labelFrame.labels = this.#n, Object.assign(this.labelFrame.bounds, h4), this.frame;
  }
  #g(t3, s3, i3, n2, a4, o2, h4) {
    const r3 = this.persistent.anchor, c3 = r3 * k;
    this.frame.nodeIds[s3 / a] = "@cover:" + this.frame.nodeIds[r3];
    this.#greenMarks[s3 / a] = this.#greenMarks[r3];
    t3[s3] = i3.positions[c3] + n2, t3[s3 + 1] = i3.positions[c3 + 1] + a4, t3[s3 + 2] = Math.max(0, this.#c[r3] * Math.max(0, i3.scale[r3]) - 0.5), t3[s3 + 3] = t.circle;
    for (let f3 = 0; f3 < 3; f3++) t3[s3 + 4 + f3] = this.#s.backdrop[f3];
    t3[s3 + 7] = i3.reveal[r3], t3[s3 + 8] = t3[s3 + 9] = 0, t3[s3 + 10] = o2, t3[s3 + 11] = h4, t3[s3 + c] = -1, L(t3, s3, 0, this.#s.hover, 0, 0);
  }
  nameSide(t3) {
    return this.#h.get(t3);
  }
  #M(t3) {
    const s3 = this.persistent;
    return s3?.held.includes(t3) ? s3.holding : 0;
  }
  #p(t3, s3) {
    return Ds(t3, s3) || (this.persistent?.held.some((i3) => Ds(t3, i3)) ?? false);
  }
  #A(t3, s3, i3, n2, a4, o2, h4, r3) {
    const {
      edges: c3
    } = this.frame;
    for (const f3 of s3) {
      const l2 = this.links[f3.edge];
      if (!l2 || l2.related || (t3 + 1) * i > c3.length) continue;
      const m2 = l2.from * k, g4 = l2.to * k, p2 = this.#t[f3.edge] * 0.8;
      if (p2 < 0.05) continue;
      const A4 = i3.positions[m2] + a4, P2 = i3.positions[m2 + 1] + o2, b4 = i3.positions[g4] + a4 - A4, R2 = i3.positions[g4 + 1] + o2 - P2, u3 = t3++ * i;
      const S2 = this.#p(l2, n2);
      this.frame.edgeLinks[t3 - 1] = [this.frame.nodeIds[l2.from], this.frame.nodeIds[l2.to], f3.tail, f3.head, l2.from, l2.to, A4, P2, A4 + b4, P2 + R2, "contains", !!l2.green, S2, l2];
      c3[u3] = A4 + b4 * f3.tail, c3[u3 + 1] = P2 + R2 * f3.tail, c3[u3 + 2] = A4 + b4 * f3.head, c3[u3 + 3] = P2 + R2 * f3.head, c3[u3 + 4] = c3[u3 + 5] = this.#s.flowWidth;
      c3.set(l2.ink, u3 + 8), c3[u3 + 11] = 0, c3.set(l2.ink, u3 + 12), c3[u3 + 15] = S2 ? p2 : p2 * l2.inkAlpha, c3[u3 + 18] = h4, c3[u3 + 19] = r3, S2 && U(c3, u3, this.#hoverInk(l2), this.#s.hoverAlpha);
    }
    return t3;
  }
  #m(t3, s3, i3, n2, a4, o2, h4) {
    const {
      edges: r3
    } = this.frame;
    for (const c3 of s3.values()) {
      const f3 = c3.alpha * this.#s.relatedHoverAlpha;
      if (c3.kind !== "related_to" || f3 < 5e-3) continue;
      if ((t3 + 1) * i > r3.length) break;
      const l2 = c3.from * k, m2 = c3.to * k, g4 = t3++ * i;
      const green = this.isGreen(c3.from), activeInk = green ? this.#s.hover : activeBranchBlue;
      this.frame.edgeLinks[t3 - 1] = [this.frame.nodeIds[c3.from], this.frame.nodeIds[c3.to], 0, 1, c3.from, c3.to, i3.positions[l2] + n2, i3.positions[l2 + 1] + a4, i3.positions[m2] + n2, i3.positions[m2 + 1] + a4, "related_to", green, true];
      r3[g4] = i3.positions[l2] + n2, r3[g4 + 1] = i3.positions[l2 + 1] + a4, r3[g4 + 2] = i3.positions[m2] + n2, r3[g4 + 3] = i3.positions[m2 + 1] + a4, r3[g4 + 4] = r3[g4 + 5] = this.#s.relatedHoverWidth, r3.set(activeInk, g4 + 8), r3[g4 + 11] = f3, r3.set(activeInk, g4 + 12), r3[g4 + 15] = f3, r3[g4 + 18] = o2, r3[g4 + 19] = h4;
    }
    return t3;
  }
};
function He(e3) {
  let t3 = 0;
  for (const s3 of Object.values(e3.relatedById)) t3 += s3.length;
  return t3;
}
function Ds(e3, t3) {
  return t3 >= 0 && (e3.from === t3 || e3.to === t3);
}
function Ws(e3, t3, s3) {
  return t3 === s3 ? 1 : e3.reveal[t3];
}
function Ue(e3, t3, s3, i3) {
  if (e3 === t3) return {
    ink: i3.tetherStart,
    inkAlpha: i3.tetherStartAlpha,
    inkEnd: i3.tetherEnd,
    inkEndAlpha: i3.tetherEndAlpha
  };
  const n2 = s3[t3]?.indexOf(e3) ?? 0;
  return fe(i3, Math.max(0, n2));
}
function fe(e3, t3) {
  const s3 = t3 % e3.sectionInks.length;
  return {
    green: s3 === 1,
    ink: e3.sectionInks[s3],
    inkAlpha: e3.sectionInkAlphas[s3],
    inkEnd: e3.sectionInkEnds[s3],
    inkEndAlpha: e3.sectionInkEndAlphas[s3]
  };
}
function Ge(e3) {
  let t3 = 2166136261;
  for (let s3 = 0; s3 < e3.length; s3++) t3 = Math.imul(t3 ^ e3.charCodeAt(s3), 16777619) >>> 0;
  return t3 = Math.imul(t3 ^ t3 >>> 16, 2246822507) >>> 0, (t3 ^ t3 >>> 13) >>> 0;
}
var de = as(B.focus, 1).turn;
var ze = as(B.end, 1).turn;
var Be = -22 * Math.PI / 180;
function Gt(e3, t3) {
  const s3 = Math.cos(t3), i3 = Math.sin(t3);
  return {
    x: e3.x * s3 - e3.y * i3,
    y: e3.x * i3 + e3.y * s3
  };
}
function Ye(e3, t3) {
  return Math.hypot(e3.x, e3.y) < 1e-6 || Math.hypot(t3.x, t3.y) < 1e-6 ? 0 : ue(Math.atan2(e3.y, e3.x) - Math.atan2(t3.y, t3.x));
}
var ue = (e3) => ((e3 + Math.PI) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI) - Math.PI;
var Bt = (e3) => !e3.reduced && (e3.journey !== void 0 || e3.previousSectionId !== void 0);
function Xe(e3, t3, s3) {
  if (!Bt(e3)) return;
  const i3 = t3(e3.firstSectionId ?? e3.sectionId), n2 = t3(e3.sectionId);
  if (!i3 || !n2) return;
  const a4 = (f3) => de + Ye(i3, f3), {
    journey: o2
  } = e3, h4 = o2 && t3(o2.to);
  if (!h4) {
    const f3 = a4(n2), l2 = Gt(n2, f3);
    return {
      angle: f3,
      total: 0,
      from: l2,
      to: l2
    };
  }
  const r3 = e3.previousSectionId === void 0 ? ze : a4(n2), c3 = ue(a4(h4) - r3);
  return {
    angle: r3 + c3 * Math.min(1, Math.max(0, s3)),
    total: c3,
    from: Gt(n2, r3),
    to: Gt(h4, r3 + c3)
  };
}
var fs = (e3) => r(a2(e3, 0.45, 1)) * Be;
var Ve = 1.2;
var $e = 0.08;
var Ke = 1.5;
var Hs = 0.45;
function me(e3) {
  const {
    journey: t3
  } = e3;
  return t3 && Bt(e3) ? t3.sample.reveal * (1 - t3.sample.isolate) : 0;
}
function qe(e3) {
  const {
    journey: t3,
    reduced: s3,
    sample: i3
  } = e3;
  return s3 ? 0 : (t3 ? r(a2(t3.sample.progress, 0, 0.24)) : r(a2(i3.focus, 0.88, 1))) * (1 - r(a2(i3.open, 0, 0.2)));
}
var Je = class {
  #t = 0;
  #e;
  #n;
  #a;
  step(t3, s3, i3, n2, a4) {
    t3 !== this.#a && this.reset(), this.#a = t3;
    const o2 = c2(a4 - (this.#n ?? a4), 0, 0.05), h4 = s3 !== void 0 && this.#e !== void 0 && o2 > 0 ? (s3 - this.#e) / o2 : 0;
    this.#n = a4, this.#e = s3;
    const r3 = c2(-i3 * h4 * Ke * 0.12, -Hs, Hs) * n2;
    return this.#t += (r3 - this.#t) * Math.min(1, o2 * 5), this.#t * n2;
  }
  reset() {
    this.#t = 0, this.#e = void 0, this.#n = void 0, this.#a = void 0;
  }
};
function ge(e3, t3, s3, i3, n2, a4, o2) {
  if (a4 < 5e-3 && Math.abs(o2) < 5e-4) return e3;
  const h4 = le(t3, n2 * 1.7, a4 * Ve * 5), r3 = e3.x + h4.x, c3 = e3.y + h4.y;
  if (!i3) return {
    x: r3,
    y: c3
  };
  const f3 = 1 + $e * a4 * Math.sin(n2 * 1.1 + s3 * 2.1), l2 = (r3 - i3.x) * f3, m2 = (c3 - i3.y) * f3, g4 = Math.cos(o2), p2 = Math.sin(o2);
  return {
    x: i3.x + l2 * g4 - m2 * p2,
    y: i3.y + l2 * p2 + m2 * g4
  };
}
function pe(e3, t3) {
  return e3.shape === "image" ? t3 * Math.SQRT2 : e3.role === "section" ? t3 * 0.9 * Math.SQRT2 : t3;
}
function Me(e3, t3, s3) {
  return pe(e3, t3) * Math.max(1, s3) + 2;
}
function ye(e3, t3, s3, i3, n2, a4) {
  const o2 = s3 === void 0 ? -1 : i3.get(s3) ?? -1, h4 = new Set(o2 >= 0 ? n2[o2] ?? [] : []);
  return {
    incomingHub: o2,
    incomingChildren: h4,
    labelHub: o2 >= 0 ? o2 : e3,
    amount: (r3, c3 = a4) => Number(r3 === e3 || t3.has(r3)) * (1 - c3) + Number(r3 === o2 || h4.has(r3)) * c3
  };
}
function ds(e3, t3, s3, i3) {
  if (!i3) return;
  const n2 = e3[t3], a4 = Math.cos(i3), o2 = Math.sin(i3);
  for (const h4 of s3) {
    const r3 = e3[h4].x - n2.x, c3 = e3[h4].y - n2.y;
    e3[h4] = {
      x: n2.x + r3 * a4 - c3 * o2,
      y: n2.y + r3 * o2 + c3 * a4
    };
  }
}
var Qe = 1.4;
var Ze = 0.25;
function Us(e3, t3, s3, i3) {
  if (i3 < 5e-3 || s3.length === 0) return;
  const n2 = e3[t3];
  let a4 = 0, o2 = 0, h4 = 0;
  for (const l2 of s3) {
    const m2 = e3[l2].x - n2.x, g4 = e3[l2].y - n2.y;
    a4 += m2, o2 += g4, h4 += Math.hypot(m2, g4);
  }
  h4 /= s3.length;
  const r3 = Math.hypot(a4, o2), c3 = r3 > 1e-6 ? h4 * Ze * i3 / r3 : 0, f3 = 1 + (Qe - 1) * i3;
  for (const l2 of s3) e3[l2] = {
    x: n2.x + (e3[l2].x - n2.x) * f3 + a4 * c3,
    y: n2.y + (e3[l2].y - n2.y) * f3 + o2 * c3
  };
}
var je = 0.97;
var tn = 0.4;
var sn = (e3, t3) => r(a2(e3, t3 * (1 + tn), t3));
var en = (e3) => r(a2(e3, 0, je));
var nn = (e3) => 1 - r(a2(e3, 0.78, 1));
function on(e3, t3, s3, i3) {
  return {
    width: e(t3 >= 1 ? e3 : e3 * t3, s3.width, i3),
    height: e(t3 >= 1 ? e3 / t3 : e3, s3.height, i3)
  };
}
function an(e3, t3, s3) {
  const i3 = Math.max(1, e(e3.width, t3.width, s3)), n2 = Math.max(1, e(e3.height, t3.height, s3)), a4 = e(e3.x, t3.left + t3.width / 2, s3), o2 = e(e3.y, t3.top + t3.height / 2, s3);
  return {
    left: a4 - i3 / 2,
    top: o2 - n2 / 2,
    width: i3,
    height: n2,
    radius: t3.radius * s3
  };
}
var hn = 0.5;
var rn = 8;
function cn(e3, t3, s3, i3, n2 = -1) {
  for (let a4 = 0; a4 < rn; a4++)
    for (const [o2, h4] of t3.entries())
      for (const r3 of t3.slice(o2 + 1)) {
        const c3 = e3[h4], f3 = e3[r3], l2 = f3.x - c3.x, m2 = f3.y - c3.y, g4 = Math.hypot(l2, m2), p2 = g4 ? l2 / g4 : 1, A4 = g4 ? m2 / g4 : 0, b4 = ((s3(h4) + s3(r3)) * (1 + hn) / Math.max(Math.abs(p2), Math.abs(A4)) - g4) / 2 * Math.min(i3(h4), i3(r3));
        if (b4 <= 0) continue;
        const R2 = h4 === n2 || r3 === n2 ? 2 : 1, u3 = h4 === n2 ? 0 : b4 * R2, S2 = r3 === n2 ? 0 : b4 * R2;
        e3[h4] = {
          x: c3.x - p2 * u3,
          y: c3.y - A4 * u3
        }, e3[r3] = {
          x: f3.x + p2 * S2,
          y: f3.y + A4 * S2
        };
      }
}
var ln = 2.2;
var fn = 0.35;
var Gs = 60 * Math.PI / 180;
var dn = 0.25;
function zs(e3, t3) {
  let s3 = 2166136261 ^ t3;
  for (const i3 of e3) s3 = Math.imul(s3 ^ i3.charCodeAt(0), 16777619);
  return (s3 >>> 0) / 4294967295;
}
function un({
  data: e3,
  radius: t3,
  children: s3,
  rootIndex: i3,
  hub: n2,
  sections: a4,
  activeChildren: o2,
  ranks: h4,
  sectionIndexById: r3,
  parents: c3,
  edges: f3,
  frame: l2,
  options: m2,
  projection: g4,
  labelOrigin: p2,
  style: A4,
  orbit: P2,
  lag: b4,
  floatAmount: R2,
  orbitTime: u3,
  firstArcOrder: S2
}) {
  const {
    sample: M2,
    target: F3,
    reduced: D4,
    journey: E4
  } = l2, {
    homePresentation: V3,
    homePose: z2
  } = m2, {
    sectionMix: L2
  } = g4, Z2 = (d4) => z2?.scale[d4] ?? 1, $2 = Ce(M2.menu), q2 = Math.max($2, V3 ? l2.homeMix ?? (!l2.layout && !E4 ? M2.focus : 1) : 1), {
    incomingHub: j2,
    incomingChildren: J2,
    labelHub: I3,
    amount: W2
  } = ye(n2, o2, E4?.to, r3, s3, E4?.sample.pan ?? 0), H3 = Bt(l2), Q2 = H3 ? E4 ? Math.max(e(l2.previousSectionId === void 0 ? 0 : N2, N2, E4.sample.pan), E4.sample.context) : N2 : 0, ft2 = H3 ? Q2 : b3(M2.menu), U3 = me(l2), dt = Math.max(U3, fn * R2), v3 = E4 ? J2 : o2, C2 = E4 ? j2 : n2, Y3 = a4.indexOf(C2), ht2 = (d4) => Me(e3.nodes[d4], t3[d4], g4.camera.scale), tt2 = (d4) => l2.focusAnchor && d4 === n2 || E4?.focusAnchor && d4 === j2 ? 0 : W2(d4), st = g4.contain(g4.screen(g4.hub), ht2(n2), tt2(n2)), yt2 = !!l2.fitLayouts, G3 = yt2 && l2.hero ? r3.get(l2.hero.id) ?? -1 : -1, et = l2.hero && !D4 ? sn(l2.hero.cardTop, m2.height) : 0, rt2 = l2.hero && !E4 && !D4 && M2.open > 0 ? r3.get(l2.hero.id) ?? -1 : -1, ot2 = o2.has(rt2), it2 = ot2 ? rt2 : et > 0 && (E4 ? J2 : o2).has(G3) ? G3 : -1;
  let xt;
  const Pt = Ne(M2.open), Xt = (d4) => e((V3?.radii[d4] ?? t3[d4]) * Z2(d4), t3[d4], L2) * g4.camera.scale, Vt2 = (d4) => Xt(d4) * Pt, $t2 = (d4) => on(Xt(d4) * 2, l2.hero?.aspect ?? 1, l2.hero.target, et), _t2 = /* @__PURE__ */ new Map();
  for (const d4 of yt2 ? [n2, j2] : []) {
    if (d4 < 0) continue;
    const _2 = (d4 === a4[0] ? S2 : s3[d4] ?? []).filter((N4) => e3.nodes[N4].shape === "image" && N4 !== G3);
    for (const [N4, K2] of _2.entries()) _t2.set(K2, {
      slot: N4,
      count: _2.length
    });
  }
  const {
    bounds: kt2
  } = g4, Kt = (d4) => E4 ? E4.focusAnchor && d4 === j2 ? r(a2(E4.sample.progress, 0.9, 1)) : 0 : d4 === n2 ? r(a2(l2.focusAnchor?.hold ?? 0, 0.972, 1)) : 0, bt2 = g4.rest.map((d4, _2) => {
    const N4 = c3[_2] ?? -1, {
      id: K2,
      role: ct3
    } = e3.nodes[_2], gt = g4.screen(d4), pt2 = N4 >= 0 ? g4.screen(g4.rest[N4]) : void 0, hs = ge(gt, K2, N4, pt2, m2.clock, ct3 === "section" ? U3 : dt, b4), jt = mn(hs, K2, _2, g4, v3, R2, C2, Y3, m2.clock, u3, H3 ? void 0 : P2), rs = tt2(_2);
    if (!rs) return jt;
    const cs = g4.contain(jt, ht2(_2), rs), St2 = _2 === G3 ? l2.hero?.target : void 0, Lt2 = St2 ? e(ht2(_2), St2.height * 2, et) : ht2(_2), ls = _t2.get(_2);
    let Dt2;
    if (St2) Dt2 = {
      x: St2.left + St2.width / 2,
      y: Math.min(kt2.bottom - Lt2, e(St2.top - Lt2, St2.top + St2.height / 2, et))
    };
    else if (ls && pt2) {
      const bs = g4.firstTurn + e(-Gs, Gs, (ls.slot + 0.5 + (zs(K2, 1) - 0.5) * 2 * dn) / ls.count), Rs2 = e(0.75, 1, zs(K2, 2));
      Dt2 = {
        x: pt2.x + (kt2.right - Lt2 - pt2.x) * Math.cos(bs) * Rs2,
        y: pt2.y + (kt2.bottom - kt2.top) / 2 * Math.sin(bs) * Rs2
      };
    }
    if (!Dt2) return cs;
    const Is2 = r(M2.focus) * rs, Ts2 = St2 ? e(0.5, 0, et) : 1;
    return {
      x: e(cs.x, Dt2.x + (jt.x - gt.x) * Ts2, Is2),
      y: e(cs.y, c2(Dt2.y, kt2.top + Lt2, kt2.bottom - Lt2) + (jt.y - gt.y) * Ts2, Is2)
    };
  });
  cn(bt2, e3.nodes.flatMap((d4, _2) => d4.shape === "image" && W2(_2) > 0 ? [_2] : []), (d4) => d4 === it2 ? Math.max(...Object.values($t2(d4))) / 2 : Vt2(d4), W2, G3);
  const At2 = bt2.map((d4, _2) => {
    if (_2 === it2 && l2.hero) {
      const N4 = $t2(_2);
      return xt = ot2 ? an({
        ...d4,
        ...N4
      }, l2.hero.target, en(M2.menu)) : {
        left: d4.x - N4.width / 2,
        top: d4.y - N4.height / 2,
        ...N4,
        radius: 0
      }, {
        x: xt.left + xt.width / 2,
        y: xt.top + xt.height / 2
      };
    }
    return _2 === n2 ? {
      x: e(d4.x, F3.x, M2.menu),
      y: e(d4.y, F3.y, M2.menu)
    } : o2.has(_2) ? Fe(st, d4, F3, M2.menu, h4.get(_2) ?? 0) : d4;
  }), Rt2 = (d4) => {
    const _2 = e3.nodes[d4];
    if (ot2 && d4 === rt2 || _2.shape === "image" && Pt === 0) return 0;
    if (E4 && M2.open === 0) {
      const N4 = d4 === n2 || o2.has(d4), K2 = d4 === j2 || J2.has(d4);
      return H3 ? e(e(Number(N4), Number(K2), E4.sample.pan), 1, Q2) : d3(N4, K2, E4.sample);
    }
    if (d4 !== n2 && !o2.has(d4)) {
      const N4 = H3 ? e(1, Q2, r(M2.focus)) : e(1, N2, r(M2.focus)) * (1 - M2.menu);
      return E4 && (d4 === j2 || J2.has(d4)) ? Math.max(N4, E4.sample.context) : N4;
    }
    return d4 === n2 ? 1 : ce(M2.menu, h4.get(d4) ?? 0).alpha;
  }, Ft2 = (d4) => Rt2(d4) * (e3.nodes[d4]?.shape === "image" ? Pt : 1), Et2 = (d4) => z2?.reveal[d4] ?? 1, y2 = (d4) => e((V3?.nodes[d4] ?? 1) * Et2(d4), Rt2(d4), L2), T3 = At2.map((d4, _2) => {
    const N4 = t3[_2], K2 = (V3?.radii[_2] ?? N4) * Z2(_2), ct3 = e3.nodes[_2], gt = ct3.shape === "image" ? Vt2(_2) : e(K2, E4 && M2.open === 0 ? ct3.role === "section" ? 4 : 1.3 : e(N4, _2 === n2 ? e(4, 2, M2.menu) : ct3.role === "section" ? 4 : 1.3, M2.focus), L2);
    return {
      x: d4.x,
      y: d4.y,
      radius: gt,
      scale: gt / Math.max(N4, 1e-4),
      alpha: _2 === it2 ? 0 : y2(_2),
      inkMix: ct3.shape === "image" ? 0 : q2,
      round: ct3.role === "section" ? Math.max(r(a2($2, 0.4, 0.6)), Kt(_2)) : 0
    };
  }), X3 = g4.screen(g4.rest[I3]), at2 = g4.contain(X3, ht2(I3), tt2(I3)), mt2 = tt2(I3) ? {
    x: 0,
    y: 0
  } : {
    x: bt2[I3].x - X3.x,
    y: bt2[I3].y - X3.y
  }, ut = g4.screen(g4.root), Ct2 = e(1, E4 ? ft2 * 0.65 : Math.max(ft2 * 0.65, 1 - M2.focus * 1.6), L2), qt2 = t3[i3] * e(z2?.rootScale ?? 1, g4.camera.scale, L2), Jt = A4.tetherWidth * 1.2, Qt = a4.map((d4) => ({
    sectionIndex: d4,
    from: ut,
    to: At2[d4],
    width: Jt,
    alpha: Ct2 * e(Et2(d4), 1, L2) * (d4 === n2 ? 1 - r(a2(M2.menu, 0.55, 0.95)) : 1),
    inkMix: q2
  })).filter((d4) => d4.alpha >= 1e-3), Zt = f3.map((d4, _2) => {
    const N4 = os(d4.sectionSpoke, d4.related, A4), K2 = V3?.edges[_2] ?? 0, ct3 = K2 > 0 ? (d4.related ? A4.relatedIdleAlpha : K2) * Math.min(Et2(d4.from), Et2(d4.to)) : 0, pt2 = ot2 && d4.sectionSpoke && (d4.from === rt2 || d4.to === rt2) ? N4.alpha * nn(M2.menu) : e(ct3, Math.min(Ft2(d4.from), Ft2(d4.to)) * N4.alpha * (d4.sectionSpoke ? 1 : H3 ? 1 + (ln - 1) * (1 - M2.menu) : 1 - M2.menu), L2);
    return {
      fromIndex: d4.from,
      toIndex: d4.to,
      from: At2[d4.from],
      to: At2[d4.to],
      width: L2 === 1 ? N4.width : d4.related ? A4.relatedWidth : A4.tetherWidth,
      alpha: pt2,
      inkMix: q2,
      related: d4.related
    };
  }).filter((d4) => d4.alpha >= 1e-3), Ss2 = Ps.top, vs2 = m2.height - Ps.bottom, Se = r(a2(M2.menu, 0.7, 1)), ve = l2.anchors.map((d4) => ({
    top: d4.top ?? d4.y,
    bottom: (d4.top ?? d4.y) + (d4.height ?? 0),
    left: d4.left ?? d4.x,
    right: (d4.left ?? d4.x) + (d4.width ?? 0),
    height: d4.height ?? 0
  })), ks2 = m2.pinned ? l2.anchors.findIndex(({
    id: d4
  }) => d4 === m2.pinned.id) : -1, Es2 = Oe(ve, Ss2, vs2, m2.width, ks2 < 0 ? void 0 : {
    index: ks2,
    weight: m2.pinned.weight
  }).map((d4, _2) => {
    const N4 = l2.anchors[_2], K2 = Math.min(1, d4 * Se * 1.25);
    if (K2 <= 0) return;
    const ct3 = Ss2 + Cs, gt = vs2 - Cs, pt2 = N4.y > ct3 && N4.y < gt, hs = {
      x: N4.x,
      y: c2(N4.y, ct3, gt)
    };
    return {
      id: N4.id,
      from: At2[n2],
      point: hs,
      alpha: K2,
      handle: 0,
      reach: pt2 ? 1 : 0,
      domMarker: !!N4.domMarker,
      animated: !D4 && M2.menu === 1 && pt2
    };
  }).filter((d4) => d4 !== void 0), ws2 = !D4 && $2 < 1;
  return T3[i3] = {
    x: ut.x,
    y: ut.y,
    radius: qt2,
    scale: qt2 / t3[i3],
    alpha: Ct2,
    inkMix: $2,
    round: 0
  }, {
    nodes: T3,
    guides: Qt,
    edges: Zt,
    tethers: Es2,
    camera: g4.camera,
    bounds: g4.bounds,
    label: {
      sectionId: e3.nodes[I3].id,
      mark: T3[I3],
      anchor: {
        x: at2.x + 8,
        y: at2.y - 5,
        origin: {
          x: p2.x + 8,
          y: p2.y - 5
        }
      },
      departure: {
        x: p2.x + mt2.x,
        y: p2.y + mt2.y
      },
      source: at2
    },
    hero: xt && {
      sectionId: E4 ? E4.to : l2.sectionId,
      id: e3.nodes[it2].id,
      flight: xt,
      shrink: et,
      menu: ot2 ? M2.menu : 0,
      alpha: ot2 ? 1 : y2(it2)
    },
    fade: e(1, A4.pageLineAlpha, q2),
    markFade: e(1, A4.pageMarkAlpha, q2),
    flowActive: ws2,
    moving: R2 > 0 || dt > 0 || Math.abs(b4) > 2e-3 || ws2 || Es2.some((d4) => d4.animated)
  };
}
function mn(e3, t3, s3, i3, n2, a4, o2, h4, r3, c3, f3) {
  if (!a4 || !n2.has(s3) || o2 < 0) return e3;
  const l2 = i3.screen(i3.rest[o2]), m2 = le(t3, r3, a4), g4 = f3 ? Le(e3.x - l2.x, e3.y - l2.y, h4, c3, a4, f3) : {
    x: 0,
    y: 0
  };
  return {
    x: e3.x + m2.x + g4.x,
    y: e3.y + m2.y + g4.y
  };
}
var gn = 0.22;
var ts = 0.35;
var Bs = 3;
var pn = 6;
var Mn = 0.7;
var yn = /* @__PURE__ */ new Map();
function xn(e3, t3, s3, i3) {
  const n2 = (a4) => {
    const o2 = Math.atan2(e3[a4 * t3] - e3[s3 * t3], -(e3[a4 * t3 + 1] - e3[s3 * t3 + 1]));
    return o2 < 0 ? o2 + 2 * Math.PI : o2;
  };
  return [...i3].sort((a4, o2) => n2(a4) - n2(o2) || a4 - o2);
}
function An(e3, t3, s3, i3) {
  const n2 = /* @__PURE__ */ new Map(), a4 = /* @__PURE__ */ new Map();
  for (const h4 of s3) {
    const r3 = i3[h4] ?? [];
    n2.set(h4, xn(e3, t3, h4, r3));
    let c3 = 1e-6;
    for (const f3 of r3) c3 = Math.max(c3, Math.hypot(e3[f3 * t3] - e3[h4 * t3], e3[f3 * t3 + 1] - e3[h4 * t3 + 1]));
    a4.set(h4, c3);
  }
  const o2 = [...a4.values()].sort((h4, r3) => h4 - r3);
  return {
    orders: n2,
    reaches: a4,
    reach: o2[Math.floor(o2.length / 2)] ?? 1
  };
}
function Ys(e3, t3, s3, i3) {
  if (!e3.length || s3 <= 1e-3) return;
  const n2 = t3 / gn % (e3.length + pn);
  for (const [a4, o2] of e3.entries()) {
    const h4 = n2 - a4;
    if (h4 < 0 || h4 > Bs) continue;
    const r3 = h4 < ts ? h4 / ts : 1 - (h4 - ts) / (Bs - ts);
    i3.set(o2, Math.max(i3.get(o2) ?? 0, r(r3) * s3));
  }
}
function Sn(e3, t3, s3) {
  return r(a2(e3, ...t3)) * (1 - r(a2(e3, ...s3)));
}
function vn(e3, t3, s3) {
  return !t3.size && !s3.size ? e3 : {
    ...e3,
    hover: {
      rings: t3,
      related: yn,
      family: s3
    },
    moving: true
  };
}
function kn(e3, t3, s3, i3, n2) {
  return ge(e3, t3, s3, i3, n2, Mn, 0);
}
function En(e3, t3, s3) {
  const i3 = (n2) => ({
    ...n2,
    x: n2.x + t3,
    y: n2.y + s3
  });
  return {
    ...e3,
    mark: i3(e3.mark),
    anchor: {
      ...i3(e3.anchor),
      origin: i3(e3.anchor.origin)
    },
    departure: i3(e3.departure),
    source: i3(e3.source)
  };
}
var wn = 0.25;
var In = 1.42;
var Tn = 0.2;
var Wt = [0.05, 0.45];
var bn = [0, 0.25];
var Rn = [0.55, 1];
var _n = 1.3;
var Fn = 1.12;
var Nn = 0.4;
var On = 0.7;
var Pn = 0.2;
var Cn = 0.5;
var Ln = 0.4;
var Dn = 0.5;
var Xs = 0.65;
var Wn = 1.4;
var Vs = 100;
var Hn = 60;
var $s = 0.2;
var Un = 120;
var Ks = 0.55;
var Gn = 0.1;
var zn = [0.62, 0.78];
var Bn = [0.86, 1];
var us = (e3) => e3 * Math.PI / 180;
function Yn({
  height: e3,
  ahead: t3,
  behind: s3
}) {
  const i3 = e3 * O2, n2 = s3 ? Math.max(0, i3 - s3.toTop) : 1 / 0;
  if (!t3 || n2 < e3 * Wt[1]) {
    if (!s3) return {
      along: 0,
      pan: 0,
      lift: 0,
      shown: 0,
      world: 0,
      heading: false
    };
    const r3 = e3 * Tn;
    return {
      along: 0,
      pan: 0,
      lift: -(n2 < r3 ? n2 * n2 / (2 * r3) : n2 - r3 / 2),
      shown: 1 - r(a2(n2, e3 * Wt[0], e3 * Wt[1])),
      world: 0,
      heading: false
    };
  }
  const a4 = t3.toTop - t3.fromBottom, o2 = a2(t3.fromBottom, e3 * In, i3 - a4), h4 = i2(o2);
  return {
    along: o2,
    pan: h4,
    lift: (t3.fromBottom + e3 * (wn - 0.5)) * (1 - h4),
    shown: r(a2(n2, e3 * Wt[1], e3 * 2 * Wt[1])),
    world: r(a2(o2, ...bn)) * (1 - r(a2(o2, ...Rn))),
    heading: true
  };
}
function Xn(e3, t3) {
  const {
    hub: s3,
    parents: i3,
    clock: n2,
    course: a4
  } = t3, o2 = t3.zoomIn?.amount ?? 1, h4 = o2 < 1 ? t3.zoomIn?.posed : void 0, r3 = h4 ? (y2) => {
    const T3 = t3.world(y2);
    return {
      x: e(h4[y2 * k], T3.x, o2),
      y: e(h4[y2 * k + 1], T3.y, o2)
    };
  } : t3.world, {
    pan: c3,
    shown: f3
  } = a4, l2 = a4.heading ? t3.toward : -1, m2 = {
    x: t3.width / 2,
    y: t3.height / 2 + a4.lift * o2
  }, g4 = r3(s3), p2 = l2 >= 0 ? r3(l2) : g4, A4 = Math.hypot(p2.x - g4.x, p2.y - g4.y) * t3.scale, P2 = l2 >= 0 ? Math.max(Pn, A4 / (m2.x * 2 * On) - 1) : 0, b4 = t3.scale / (1 + P2 * Math.sin(Math.PI * c3)), R2 = {
    x: e(g4.x, p2.x, c3),
    y: e(g4.y, p2.y, c3)
  }, u3 = a4.heading ? i2(a2(a4.along, 0, 1 - $s)) : 0, S2 = o2 < 1 ? t3.zoomIn?.along ?? o2 : 1, M2 = r(S2), F3 = (Hn + Vs * t3.ordinal) % 360, D4 = us(F3 > 180 ? F3 - 360 : F3), E4 = -D4 * M2 - us(Vs) * u3, V3 = o2 < 1 ? D4 * (M2 - r(a2(S2, $s, 1))) : 0, z2 = Math.cos(E4), L2 = Math.sin(E4), Z2 = t3.zoomIn?.home, $2 = Z2 && o2 < 1 ? Math.exp(e(Math.log(Z2.scale), Math.log(b4), o2)) : b4, q2 = Z2 && o2 < 1 ? {
    x: e(Z2.x, R2.x, o2),
    y: e(Z2.y, R2.y, o2)
  } : R2, j2 = (y2) => {
    const T3 = (y2.x - q2.x) * $2, X3 = (y2.y - q2.y) * $2;
    return {
      x: m2.x + T3 * z2 - X3 * L2,
      y: m2.y + T3 * L2 + X3 * z2
    };
  }, J2 = e(1, _n, o2) * (a4.heading ? e(Fn, 1, r(a2(c3, 0, Nn))) : 1), I3 = l2 >= 0 ? us(Un) * (1 - r(a2(a4.along, Gn, 1))) : 0, W2 = (y2) => {
    const T3 = i3[y2] ?? -1;
    if (T3 < 0) return r3(y2);
    const X3 = r3(T3), at2 = r3(y2), mt2 = (at2.x - X3.x) * J2, ut = (at2.y - X3.y) * J2, Ct2 = T3 === l2 ? I3 : T3 === s3 && V3 !== 0 ? V3 : 0;
    if (Ct2 === 0) return {
      x: X3.x + mt2,
      y: X3.y + ut
    };
    const qt2 = (t3.reaches.get(T3) ?? 1) * J2, Jt = Ct2 * (Ks + (1 - Ks) * Math.min(1, Math.hypot(mt2, ut) / qt2)), Qt = Math.cos(Jt), Zt = Math.sin(Jt);
    return {
      x: X3.x + mt2 * Qt - ut * Zt,
      y: X3.y + mt2 * Zt + ut * Qt
    };
  }, H3 = e3.nodes.map((y2, T3) => j2(W2(T3))), Q2 = 1 - r(a2(c3, 0.5, 1)), ft2 = l2 >= 0 ? r(a2(c3, 0, 0.5)) : 0, U3 = (y2) => y2 === s3 || i3[y2] === s3 ? Q2 : l2 >= 0 && (y2 === l2 || i3[y2] === l2) ? ft2 : 0, dt = N2 + (1 - N2) * a4.world, v3 = (y2) => {
    if (y2 === t3.root) return Xs * dt;
    const T3 = Cn * (N2 + (1 - N2) * a4.world * Ln * (t3.images.has(y2) ? Dn : 1));
    return e(T3, 1, U3(y2));
  }, {
    fade: C2,
    markFade: Y3
  } = e3, ht2 = t3.heroScale * b4 / t3.scale, tt2 = e3.nodes.map((y2, T3) => {
    const X3 = t3.images.has(T3) ? 1 : Y3;
    if (T3 === t3.keep) return {
      ...y2,
      alpha: y2.alpha * X3
    };
    const at2 = i3[T3] ?? -1, mt2 = kn(H3[T3], t3.ids[T3] ?? "", at2, at2 >= 0 ? H3[at2] : void 0, n2), ut = e(y2.radius, T3 === t3.root || t3.images.has(T3) ? t3.radius[T3] * ht2 : t3.hubs.has(T3) ? 4 : 1.3, o2);
    return {
      ...y2,
      x: e(H3[T3].x, mt2.x, o2),
      y: e(H3[T3].y, mt2.y, o2),
      alpha: e(y2.alpha, v3(T3) * f3, o2) * X3,
      radius: ut,
      scale: ut / Math.max(t3.radius[T3], 1e-6),
      round: e(y2.round, 0, o2)
    };
  }), st = (y2) => tt2[y2] ?? m2, yt2 = e3.edges[0]?.inkMix ?? e3.guides[0]?.inkMix ?? 1, G3 = t3.style ?? v2, et = os(true, false, G3), rt2 = os(false, true, G3), ot2 = os(false, false, G3), it2 = (y2, T3) => y2 * tt2.length + T3, xt = o2 < 1 ? new Map(e3.edges.map((y2) => [it2(y2.fromIndex, y2.toIndex), y2])) : void 0, Pt = t3.edges.flatMap((y2) => {
    const T3 = y2.sectionSpoke ? et : y2.related ? rt2 : ot2, X3 = xt?.get(it2(y2.from, y2.to)), at2 = e(X3?.alpha ?? 0, Math.min(v3(y2.from), v3(y2.to)) * T3.alpha * (y2.sectionSpoke ? 1 : Wn) * f3, o2) * C2;
    return at2 < 1e-3 ? [] : [{
      fromIndex: y2.from,
      toIndex: y2.to,
      from: st(y2.from),
      to: st(y2.to),
      width: e(X3?.width ?? T3.width, T3.width, o2),
      alpha: at2,
      inkMix: yt2,
      related: y2.related
    }];
  }), Xt = st(t3.root), Vt2 = o2 < 1 ? new Map(e3.guides.map((y2) => [y2.sectionIndex, y2])) : void 0, $t2 = [...t3.hubs].map((y2) => ({
    sectionIndex: y2,
    from: Xt,
    to: st(y2),
    width: et.width,
    alpha: e(Vt2?.get(y2)?.alpha ?? 0, Xs * dt * f3, o2) * C2,
    inkMix: yt2
  })), _t2 = t3.incoming >= 0 ? e3.nodes[t3.incoming] : void 0, kt2 = _t2 ? En(e3.label, st(t3.incoming).x - _t2.x, st(t3.incoming).y - _t2.y) : e3.label, Kt = t3.height * 0.75, bt2 = (y2) => y2.y > -Kt && y2.y < t3.height + Kt, At2 = f3 > 1e-3 && (bt2(st(s3)) || l2 >= 0 && bt2(st(l2))), Rt2 = /* @__PURE__ */ new Map(), Ft2 = /* @__PURE__ */ new Map(), Et2 = At2 ? f3 : 0;
  if (Ys(t3.orders.get(s3) ?? [], n2, Q2 * Et2, Rt2), l2 >= 0) {
    Ys(t3.orders.get(l2) ?? [], n2, ft2 * Et2, Rt2);
    const y2 = Sn(t3.progress, zn, Bn) * Et2;
    if (t3.incoming === l2 && y2 > 1e-3)
      for (const T3 of t3.orders.get(l2) ?? []) Ft2.set(T3, y2);
  }
  return Rt2.delete(t3.keep), Ft2.delete(t3.keep), vn({
    ...e3,
    nodes: tt2,
    edges: Pt,
    guides: $t2,
    label: kt2,
    flowActive: At2 || e3.flowActive,
    moving: At2 || e3.moving,
    camera: {
      ...e3.camera,
      scale: b4
    },
    fade: 1,
    markFade: 1,
    wireFade: {
      line: C2,
      dot: Y3
    }
  }, Rt2, Ft2);
}
var qs = (e3) => e3 ?? 1;
function Io(e3) {
  return [...e3.nodes, ...e3.concepts ?? []];
}
var xe = {
  relatedMax: 6,
  hoverRelatedMax: 6,
  exploreRelatedMax: 24,
  hoverIntentDelay: 0,
  hoverFadeDuration: 0.3,
  sectionRingStagger: 0.02
};
// Both the simulation's direction tips and the inline work tips bloom in
// clockwise order. Freeze the order on entry, even as the map rotates.
class SectionBloom {
  static radius = l;
  #rings = new Map();
  #order = [];
  set(tips, time, stagger) {
    const schedule = (order, target) => {
      // Keep a readable sweep even when the flower has dozens of tips.
      const gap = Math.min(stagger, (target ? .21 : .07) / Math.max(1, order.length-1));
      for (const [rank, id] of order.entries()) {
        const alpha = this.weight(id);
        const offset = (target ? rank : order.length-1-rank)*gap;
        this.#rings.set(id, {alpha, alphaFrom:alpha, alphaTarget:target, alphaStartedAt:time + offset});
      }
    };
    schedule(this.#order, 0);
    this.#order = tips.map(({id,dx,dy}) => {
      const turn = (Math.atan2(dy,dx) + Math.PI/2) / (Math.PI*2);
      return {id, angle:turn - Math.floor(turn)};
    }).sort((a,b) => a.angle - b.angle || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0)).map(tip => tip.id);
    schedule(this.#order, 1);
  }
  step(time, duration, output) {
    let moving = false;
    for (const [id, ring] of this.#rings) {
      moving = zt(ring, ring.alphaTarget, time, ring.alphaTarget ? duration : .7*duration) || moving;
      if (!ring.alphaTarget && !ring.alpha) this.#rings.delete(id);
      else if (output) output[id] = ring.alpha;
    }
    return moving;
  }
  weight(id) { return this.#rings.get(id)?.alpha ?? 0; }
}
var To = class {
  neighbors;
  nodes;
  labels;
  rings;
  sectionRings;
  connections = /* @__PURE__ */ new Map();
  settings = {
    ...xe
  };
  #t = {
    alpha: 0,
    alphaFrom: 0,
    alphaTarget: 0,
    alphaStartedAt: 0
  };
  #e = -1;
  #n;
  #a = 0;
  #o;
  #i;
  #r = -1;
  #h;
  #f = /* @__PURE__ */ new Map();
  #bloom = new SectionBloom();
  #d = [];
  #s = [];
  #g;
  constructor(t3) {
    const s3 = new Map(t3.nodes.map(({
      id: n2
    }, a4) => [n2, a4])), i3 = Array.from({
      length: t3.nodes.length
    }, () => []);
    this.nodes = new Float32Array(t3.nodes.length), this.labels = new Float32Array(t3.nodes.length), this.rings = new Float32Array(t3.nodes.length), this.sectionRings = new Float32Array(t3.nodes.length), this.#h = new Uint8Array(t3.nodes.length);
    for (const [n2, a4] of t3.nodes.entries()) a4.role === "section" && (this.#h[n2] = 1);
    for (const n2 of t3.edges) {
      if (n2.type !== "contains") continue;
      const a4 = s3.get(n2.source), o2 = s3.get(n2.target);
      a4 === void 0 || o2 === void 0 || !this.#h[a4] || this.#h[o2] || i3[a4].push(o2);
    }
    this.#g = t3.nodes.map((n2) => {
      const a4 = /* @__PURE__ */ new Map();
      for (const o2 of t3.productAreaMatchesById?.[n2.id] ?? []) {
        const h4 = s3.get(o2.id);
        h4 !== void 0 && a4.set(h4, o2.productAreaIds.length);
      }
      return a4;
    }), this.neighbors = t3.nodes.map((n2, a4) => {
      if (this.#h[a4]) return i3[a4];
      const o2 = t3.relatedById[n2.id] ?? [], h4 = [];
      for (const c3 of o2) {
        const f3 = s3.get(c3);
        f3 === void 0 || f3 === a4 || this.#h[f3] || h4.push(f3);
      }
      const r3 = Math.max(...h4.map((c3) => qs(t3.nodes[c3].weight)));
      return h4.filter((c3) => qs(t3.nodes[c3].weight) === r3);
    });
  }
  get focus() {
    return this.#t.alpha;
  }
  get labelled() {
    return this.#d;
  }
  get titled() {
    return this.#s;
  }
  get ambientSection() {
    return this.#r;
  }
  ambient(t3) {
    this.#i = t3 >= 0 && this.#h[t3] ? t3 : void 0;
  }
  hover(t3, s3) {
    const i3 = t3 >= 0 ? t3 : void 0;
    i3 !== this.#n && (this.#n = i3, this.#a = s3, (i3 === void 0 || i3 === this.#e) && (this.#o = i3));
  }
  step(t3, s3, i3) {
    this.#A(this.#p(i3), s3, i3, t3), this.nodes.fill(0), this.labels.fill(0), this.rings.fill(0), this.sectionRings.fill(0), this.#e >= 0 && (this.nodes[this.#e] = 1);
    let n2 = zt(this.#t, this.#e >= 0 && this.#e !== this.#r ? 1 : 0, i3, t3 ? 0 : this.settings.hoverFadeDuration);
    n2 = Vn(this.#f, this.#e, i3, t3 ? 0 : this.settings.hoverFadeDuration) || n2;
    for (const [a4, o2] of this.#f) this.rings[a4] = o2.alpha;
    n2 = this.#bloom.step(i3, t3 ? 0 : this.settings.hoverFadeDuration, this.sectionRings) || n2;
    for (const [a4, o2] of this.connections) {
      if (n2 = zt(o2, o2.active ? 1 : 0, i3, t3 ? 0 : this.settings.hoverFadeDuration) || n2, !o2.active && o2.alpha === 0) {
        this.connections.delete(a4);
        continue;
      }
      this.nodes[o2.from] = Math.max(this.nodes[o2.from], o2.alpha), this.nodes[o2.to] = Math.max(this.nodes[o2.to], o2.alpha), o2.kind === "related_to" && (this.labels[o2.from] = Math.max(this.labels[o2.from], o2.alpha), this.labels[o2.to] = Math.max(this.labels[o2.to], o2.alpha));
    }
    return n2 || this.#M;
  }
  get #M() {
    return this.#n !== void 0 && this.#n !== this.#o;
  }
  #p(t3) {
    return this.#M && t3 - this.#a >= this.settings.hoverIntentDelay && (this.#o = this.#n), this.#o ?? this.#i ?? -1;
  }
  #A(t3, s3, i3, n2) {
    const a4 = t3 >= 0 && this.#o === void 0;
    if (t3 === this.#e) {
      t3 >= 0 && a4 !== (t3 === this.#r) && (this.#r = a4 ? t3 : -1, this.#s = a4 ? [] : [t3, ...this.neighbors[t3] ?? []]);
      return;
    }
    this.#e = t3, a4 ? this.#r = t3 : t3 >= 0 && (this.#r = -1), this.#m(t3 >= 0 && this.#h[t3] ? t3 : -1, s3, i3, n2 ? 0 : this.settings.sectionRingStagger);
    for (const r3 of this.connections.values()) r3.active = false;
    if (this.#d = [], this.#s = [], t3 < 0) return;
    const o2 = !!this.#h[t3], h4 = this.related(t3, this.settings.hoverRelatedMax, s3);
    o2 && !a4 ? this.#s = [t3, ...h4] : o2 || (this.#d = [t3, ...h4]);
    for (const r3 of h4) {
      const c3 = `${Math.min(t3, r3)}:${Math.max(t3, r3)}`, f3 = this.connections.get(c3);
      this.connections.set(c3, {
        from: t3,
        to: r3,
        kind: o2 ? "contains" : "related_to",
        active: true,
        alpha: f3?.alpha ?? 0,
        alphaFrom: f3?.alphaFrom ?? f3?.alpha ?? 0,
        alphaTarget: f3?.alphaTarget ?? f3?.alpha ?? 0,
        alphaStartedAt: f3?.alphaStartedAt ?? 0
      });
    }
  }
  #m(anchor, positions, time, stagger) {
    const tips = Array.from(this.neighbors[anchor] ?? [], id => ({
      id, dx:positions[id*k] - positions[anchor*k], dy:positions[id*k+1] - positions[anchor*k+1]
    }));
    this.#bloom.set(tips, time, stagger);
  }
  related(t3, s3, i3) {
    const n2 = this.neighbors[t3] ?? [];
    if (this.#h[t3]) return n2;
    const a4 = this.#g[t3];
    return a4 ? [...n2].sort((o2, h4) => (a4.get(h4) ?? 0) - (a4.get(o2) ?? 0) || this.#x(t3, o2, i3) - this.#x(t3, h4, i3) || o2 - h4).slice(0, s3) : [];
  }
  #x(t3, s3, i3) {
    return Math.hypot(i3[s3 * k] - i3[t3 * k], i3[s3 * k + 1] - i3[t3 * k + 1]);
  }
};
function Vn(e3, t3, s3, i3) {
  t3 >= 0 && !e3.has(t3) && e3.set(t3, {
    alpha: 0,
    alphaFrom: 0,
    alphaTarget: 0,
    alphaStartedAt: s3
  });
  let n2 = false;
  for (const [a4, o2] of e3) {
    const h4 = a4 === t3 ? 1 : 0;
    n2 = zt(o2, h4, s3, i3) || n2, h4 === 0 && o2.alpha === 0 && e3.delete(a4);
  }
  return n2;
}
function zt(e3, t3, s3, i3) {
  t3 !== e3.alphaTarget && (e3.alphaFrom = e3.alpha, e3.alphaTarget = t3, e3.alphaStartedAt = s3);
  const n2 = i3 <= 0 ? 1 : Math.max(0, Math.min(1, (s3 - e3.alphaStartedAt) / i3)), a4 = n2 * n2 * (3 - 2 * n2);
  return e3.alpha = n2 === 1 ? t3 : e3.alphaFrom + (t3 - e3.alphaFrom) * a4, e3.alpha !== e3.alphaTarget;
}
var $n = 48;
var ys = 0.05;
var ms = /* @__PURE__ */ new Set();
var Kn = class {
  #t = /* @__PURE__ */ new Map();
  #e = /* @__PURE__ */ new Map();
  #n = /* @__PURE__ */ new Map();
  #a = /* @__PURE__ */ new Map();
  #o = /* @__PURE__ */ new Map();
  #i = /* @__PURE__ */ new Map();
  #r;
  #h = 0;
  #f = -1;
  #c = -1;
  reset() {
    this.#t.clear(), this.#e.clear(), this.#n.clear(), this.#a.clear(), this.#o.clear(), this.#i.clear(), this.#r = void 0, this.#c = -1;
  }
  changes(t3) {
    return this.#r ? (t3 ? Js(this.#r, t3, this.#h, this.#f) : -1) !== this.#c : false;
  }
  apply(t3, s3, i3, n2, a4, o2, h4 = ms) {
    const r3 = i3 ? Js(t3, i3, n2, a4) : -1;
    if (this.#r = t3, this.#h = n2, this.#f = a4, this.#c = r3, r3 < 0 && !this.#t.size && !this.#e.size && !this.#n.size) return t3;
    const c3 = /* @__PURE__ */ new Set();
    if (r3 >= 0)
      for (const P2 of t3.edges) {
        if (P2.alpha < ys) continue;
        const b4 = P2.fromIndex === r3 ? P2.toIndex : P2.toIndex === r3 ? P2.fromIndex : -1;
        b4 >= 0 && b4 < n2 && (t3.nodes[b4]?.alpha ?? 0) >= ys && c3.add(b4);
      }
    const f3 = o2 ? 0 : xe.hoverFadeDuration, l2 = ps(this.#t, this.#a, /* @__PURE__ */ new Set([r3]), s3, f3), m2 = h4.has(r3), g4 = ps(this.#e, this.#o, m2 ? ms : c3, s3, f3), p2 = ps(this.#n, this.#i, m2 ? c3 : ms, s3, f3);
    if (!this.#a.size && !this.#o.size && !this.#i.size) return t3;
    const {
      hover: A4
    } = t3;
    return A4 && (gs(this.#a, A4.rings), gs(this.#o, A4.related), gs(this.#i, A4.family)), {
      ...t3,
      hover: {
        rings: this.#a,
        related: this.#o,
        family: this.#i
      },
      moving: t3.moving || l2 || g4 || p2
    };
  }
};
function gs(e3, t3) {
  for (const [s3, i3] of t3) e3.set(s3, Math.max(e3.get(s3) ?? 0, i3));
}
function Js({
  nodes: e3
}, t3, s3, i3) {
  let n2 = -1, a4 = $n;
  for (let o2 = 0; o2 < Math.min(s3, e3.length); o2++) {
    const h4 = e3[o2];
    if (o2 === i3 || h4.alpha < ys || h4.radius <= 0) continue;
    const r3 = Math.hypot(h4.x - t3.x, h4.y - t3.y) - h4.radius;
    r3 < a4 && (a4 = r3, n2 = o2);
  }
  return n2;
}
function ps(e3, t3, s3, i3, n2) {
  for (const o2 of s3) o2 >= 0 && !e3.has(o2) && e3.set(o2, {
    alpha: 0,
    alphaFrom: 0,
    alphaTarget: 0,
    alphaStartedAt: i3
  });
  let a4 = false;
  t3.clear();
  for (const [o2, h4] of e3) {
    const r3 = s3.has(o2) ? 1 : 0;
    a4 = zt(h4, r3, i3, n2) || a4, r3 === 0 && h4.alpha === 0 ? e3.delete(o2) : t3.set(o2, h4.alpha);
  }
  return a4;
}
var qn = 3;
var Jn = (e3) => e(1, qn, r(c2(e3, 0, 1)));
function Qn(e3, t3, s3 = {
  left: 0,
  top: 0,
  width: e3,
  height: t3
}) {
  const i3 = Math.max(18, s3.left + 12), n2 = Math.max(78, s3.top + 12);
  return {
    left: i3,
    right: Math.max(i3 + 1, Math.min(e3 - 24, s3.left + s3.width - 12)),
    top: n2,
    bottom: Math.max(n2 + 1, Math.min(t3 * 0.72, s3.top + s3.height - 24))
  };
}
function Zn(e3, t3, s3 = 0) {
  const i3 = (n2, a4, o2) => {
    const h4 = (a4 + o2) / 2, r3 = Math.max(0, (o2 - a4) / 2 - s3);
    if (!r3) return h4;
    const c3 = r3 * 0.72, f3 = Math.abs(n2 - h4);
    if (f3 <= c3) return n2;
    const l2 = r3 - c3;
    return h4 + Math.sign(n2 - h4) * (c3 + l2 * (1 - Math.exp(-(f3 - c3) / l2)));
  };
  return {
    x: i3(e3.x, t3.left, t3.right),
    y: i3(e3.y, t3.top, t3.bottom)
  };
}
var jn = -20 * Math.PI / 180;
function Qs({
  data: e3,
  radius: t3,
  children: s3,
  sectionIndexById: i3,
  hub: n2,
  captured: a4,
  frame: o2,
  options: h4,
  resize: r3,
  forcedPan: c3 = o2.journey?.sample.pan ?? 0
}) {
  const {
    width: f3,
    height: l2,
    viewport: m2
  } = h4, {
    sample: g4,
    layout: p2,
    journey: A4
  } = o2, P2 = h4.homePresentation ? o2.homeMix ?? (!p2 && !A4 ? g4.expandY : 1) : 1, b4 = (v3) => ({
    x: a4[v3 * k] * r3,
    y: a4[v3 * k + 1] * r3
  }), R2 = h4.homePose?.positions, u3 = (v3) => {
    const C2 = b4(v3);
    return !R2 || P2 === 1 ? C2 : {
      x: e(R2[v3 * k], C2.x, P2),
      y: e(R2[v3 * k + 1], C2.y, P2)
    };
  }, S2 = Xe(o2, (v3) => {
    const C2 = i3.get(v3);
    return C2 === void 0 ? void 0 : u3(C2);
  }, c3), M2 = o2.homeMix === void 0 ? 1 : P2, F3 = Array.from({
    length: e3.nodes.length
  }, (v3, C2) => Gt(u3(C2), S2 ? S2.angle * M2 : g4.turn)), D4 = o2.reduced ? F3 : Array.from({
    length: e3.nodes.length
  }, (v3, C2) => Gt(b4(C2), de)), E4 = A4 ? i3.get(A4.to) ?? -1 : -1, V3 = S2 || o2.reduced ? 0 : jn * g4.focus * (1 - r(g4.open)), z2 = [...F3, {
    x: 0,
    y: 0
  }];
  ds(z2, n2, z2.map((v3, C2) => C2).filter((v3) => v3 !== n2), V3);
  const L2 = z2.pop();
  if (F3.splice(0, F3.length, ...z2), S2) {
    A4 && o2.previousSectionId !== void 0 && ds(F3, n2, s3[n2] ?? [], fs(1) - fs(c3));
    const v3 = A4 ? E4 : n2;
    v3 >= 0 && ds(F3, v3, s3[v3] ?? [], fs(A4 ? c3 : 1) * M2);
  }
  o2.reduced || (Us(F3, n2, s3[n2] ?? [], A4 ? 1 - A4.sample.unfold : r(g4.focus)), A4 && E4 >= 0 && Us(F3, E4, s3[E4] ?? [], A4.sample.isolate));
  const Z2 = F3[n2], $2 = (v3, C2, Y3, ht2, tt2 = F3[v3]) => {
    const st = f3 >= 780 ? Y3?.anchorX ?? f3 * 0.22 : f3 * (f3 <= 600 ? 0.26 : 0.22), yt2 = Y3 ? Y3.anchorY ?? (Y3.top + Y3.bottom) / 2 : l2 * 0.35;
    let G3 = 2.8;
    for (const et of C2) {
      const rt2 = D4[et].x - D4[v3].x, ot2 = D4[et].y - D4[v3].y, it2 = pe(e3.nodes[et], t3[et]);
      rt2 < 0 && (G3 = Math.min(G3, Math.max(12, st - (Y3?.left ?? 18)) / (-rt2 + it2))), rt2 > 0 && (G3 = Math.min(G3, ((Y3?.right ?? f3 - 24) - st) / (rt2 + it2))), ot2 < 0 && (G3 = Math.min(G3, Math.max(12, yt2 - (Y3?.top ?? 82)) / (-ot2 + it2))), ot2 > 0 && (G3 = Math.min(G3, ((Y3?.bottom ?? l2 * 0.61) - yt2) / (ot2 + it2)));
    }
    return G3 = ht2 ?? Math.max(0.08, G3 * 0.92), {
      scale: G3,
      x: tt2.x - (st - f3 / 2) / G3,
      y: tt2.y - (yt2 - l2 / 2) / G3
    };
  };
  let q2;
  for (const v3 of o2.fitLayouts ?? []) {
    const C2 = i3.get(v3.sectionId);
    C2 !== void 0 && (q2 = Math.min(q2 ?? 1 / 0, $2(C2, s3[C2] ?? [], v3.layout).scale));
  }
  const j2 = p2 ?? o2.fitLayouts?.find((v3) => v3.sectionId === o2.sectionId)?.layout, J2 = (v3, C2) => v3 && C2 ? {
    ...v3,
    anchorX: C2.x,
    anchorY: C2.y
  } : v3, I3 = J2(j2, o2.focusAnchor), W2 = A4 && S2 ? S2.from : Z2, H3 = $2(n2, s3[n2] ?? [], I3, q2, W2), Q2 = h4.homeCamera ? {
    x: h4.homeCamera.cx,
    y: h4.homeCamera.cy,
    scale: h4.homeCamera.scale
  } : {
    x: f3 / 2 - m2.left - m2.width / 2,
    y: l2 / 2 - m2.top - m2.height / 2,
    scale: 1
  }, ft2 = Jn(g4.focus) * (1 + 0.28 * g4.depth);
  let U3 = Os({
    scale: Math.exp(e(Math.log(Q2.scale), Math.log(H3.scale), g4.focus)),
    x: e(Q2.x, H3.x, g4.focus),
    y: e(Q2.y, H3.y, g4.focus)
  }, W2, ft2);
  if (o2.focusAnchor && !A4) {
    const {
      x: v3,
      y: C2,
      hold: Y3
    } = o2.focusAnchor;
    U3 = {
      ...U3,
      x: e(U3.x, W2.x - (v3 - f3 / 2) / U3.scale, Y3),
      y: e(U3.y, W2.y - (C2 - l2 / 2) / U3.scale, Y3)
    };
  }
  if (A4 && E4 >= 0) {
    const v3 = S2?.to ?? F3[E4];
    U3 = f2(U3, Os($2(E4, s3[E4] ?? [], J2(A4.layout, A4.focusAnchor), q2, v3), v3, ft2), c3), S2 && (U3 = {
      ...U3,
      scale: U3.scale / (1 + C(c3))
    });
  }
  const dt = Qn(f3, l2, m2);
  return {
    rest: F3,
    root: L2,
    hub: Z2,
    camera: U3,
    bounds: dt,
    orbitTotal: S2?.total ?? 0,
    firstTurn: V3,
    sectionMix: P2,
    screen(v3) {
      return {
        x: f3 / 2 + (v3.x - U3.x) * U3.scale,
        y: l2 / 2 + (v3.y - U3.y) * U3.scale
      };
    },
    contain(v3, C2 = 0, Y3 = 1) {
      const ht2 = Zn(v3, dt, C2), tt2 = r(g4.focus) * Y3;
      return {
        x: e(v3.x, ht2.x, tt2),
        y: e(v3.y, ht2.y, tt2)
      };
    }
  };
}
var to = 0.4;
var so = class {
  #t = /* @__PURE__ */ new Map();
  #e;
  step(t3, s3, i3) {
    const n2 = c2(s3 - (this.#e ?? s3), 0, 0.05);
    this.#e = s3;
    const a4 = n2 / to;
    let o2 = false;
    for (const h4 of t3) {
      const r3 = h4.reach, c3 = this.#t.get(h4.id), f3 = i3 || c3 === void 0 ? r3 : c2(r3, c3 - a4, c3 + a4);
      this.#t.set(h4.id, f3), h4.reach = r(f3), f3 < 1 && (h4.animated = false), f3 !== r3 && (o2 = true);
    }
    for (const h4 of this.#t.keys()) t3.some((r3) => r3.id === h4) || this.#t.delete(h4);
    return o2;
  }
  reset() {
    this.#t.clear(), this.#e = void 0;
  }
};
var eo = 0.4;
var bo = class {
  #t;
  #e;
  #n;
  #a;
  #o;
  #i;
  #r;
  #h;
  #f = new Je();
  #c = new Kn();
  #l;
  #d;
  #s;
  #g;
  #M = new so();
  #p;
  #A = [];
  #m;
  #S = 1;
  #x = 1;
  #u = -1;
  #k;
  #v = /* @__PURE__ */ new Set();
  #y = /* @__PURE__ */ new Map();
  constructor(t3, s3, i3, n2) {
    this.#t = t3, this.#e = s3, this.#n = i3, this.#a = n2, this.#o = [...i3[n2] ?? []], this.#l = new Set(this.#o), this.#d = t3.nodes.map((a4) => a4.id), this.#s = new Set(t3.nodes.flatMap((a4, o2) => a4.shape === "image" ? [o2] : [])), this.#i = new Map(t3.nodes.map((a4, o2) => [a4.id, o2])), this.#r = Ae(t3, i3, n2, this.#i), this.#h = new Int32Array(t3.nodes.length).fill(-1);
    for (const a4 of this.#o)
      for (const o2 of i3[a4] ?? []) this.#h[o2] = a4;
  }
  reset() {
    this.#m = void 0, this.#g = void 0, this.#S = 1, this.#x = 1, this.#u = -1, this.#k = void 0, this.#v.clear(), this.#y.clear(), this.#f.reset(), this.#c.reset(), this.#M.reset(), this.#p = void 0;
  }
  present(t3, s3) {
    let i3 = this.#I(t3, s3);
    if (!i3) return i3;
    const n2 = i3.hero ? this.#i.get(i3.hero.id) ?? -1 : -1;
    return this.#m && this.#g && t3.fitLayouts && !t3.reduced && (i3 = this.#w(i3, t3, s3, n2, this.#m, this.#g)), this.#c.apply(i3, s3.clock, s3.pointer, this.#a, n2, t3.reduced, this.#l);
  }
  hoverChanges(t3) {
    return this.#c.changes(t3);
  }
  #w(t3, s3, i3, n2, a4, o2) {
    const {
      journey: h4
    } = s3, r3 = !h4 && s3.landedBy !== void 0, c3 = h4 ? h4.gap !== void 0 : r3 || s3.gapAbove !== void 0 || s3.next !== void 0;
    if (this.#u < 0 || !c3 || !(Bt(s3) || r3)) return t3;
    const f3 = h4 ? this.#i.get(h4.to) ?? -1 : -1, l2 = h4 ? f3 : s3.next ? this.#i.get(s3.next.id) ?? -1 : -1, m2 = Yn({
      height: i3.height,
      ahead: h4 ? h4.gap : s3.next?.gap,
      behind: h4 ? void 0 : r3 ? {
        toTop: i3.height * O2 - s3.landedBy
      } : s3.gapAbove
    }), g4 = i3.homeCamera, p2 = (r3 || s3.homeMix !== void 0) && s3.sample.focus < 1;
    return Xn(t3, {
      world: (A4) => ({
        x: a4[A4 * k],
        y: a4[A4 * k + 1]
      }),
      scale: eo * Math.min(i3.width, i3.height) / o2.reach,
      heroScale: Math.min(i3.width / this.#S, i3.height / this.#x),
      width: i3.width,
      height: i3.height,
      course: m2,
      hub: this.#u,
      ordinal: Math.max(0, this.#o.indexOf(this.#u)),
      toward: l2,
      incoming: f3,
      progress: h4?.sample.progress ?? 0,
      clock: i3.clock,
      ids: this.#d,
      parents: this.#h,
      radius: this.#e,
      root: this.#a,
      hubs: this.#l,
      orders: o2.orders,
      reaches: o2.reaches,
      edges: this.#r,
      style: i3.style,
      zoomIn: p2 && g4 ? {
        amount: s3.sample.focus,
        along: s3.sample.label,
        home: {
          x: g4.cx,
          y: g4.cy,
          scale: g4.scale
        },
        posed: i3.homePose?.positions
      } : void 0,
      images: this.#s,
      keep: n2
    });
  }
  #I(t3, s3) {
    this.#m || (this.#m = s3.positions.slice(), this.#S = s3.width, this.#x = s3.height, this.#A = no(this.#t, this.#m, this.#n, this.#o[0]), this.#g = An(this.#m, k, this.#o, this.#n));
    const i3 = this.#m;
    if (!i3) return;
    if (this.#k !== t3.sectionId) {
      if (this.#k = t3.sectionId, this.#v.clear(), this.#y.clear(), this.#u = this.#i.get(t3.sectionId) ?? -1, this.#u < 0) return;
      for (const u3 of this.#n[this.#u] ?? []) this.#v.add(u3);
      this.#y = oo(i3, this.#u, this.#v);
    }
    if (this.#u < 0) return;
    const {
      sample: n2,
      journey: a4
    } = t3, {
      style: o2 = v2,
      orbit: h4 = A2
    } = s3, r3 = Math.min(s3.width / this.#S, s3.height / this.#x), c3 = Qs({
      data: this.#t,
      radius: this.#e,
      children: this.#n,
      sectionIndexById: this.#i,
      hub: this.#u,
      captured: i3,
      frame: t3,
      options: s3,
      resize: r3
    }), f3 = this.#f.step(a4 && `${t3.sectionId} ${a4.to}`, a4?.sample.pan, c3.orbitTotal, me(t3), s3.clock), l2 = qe(t3);
    Bt(t3) || l2 === 0 ? this.#p = void 0 : this.#p ??= s3.clock;
    const {
      labelHub: m2,
      amount: g4
    } = ye(this.#u, this.#v, a4?.to, this.#i, this.#n, a4?.sample.pan ?? 0), p2 = (u3) => Me(this.#t.nodes[u3], this.#e[u3], c3.camera.scale), A4 = !!(a4 ? a4.focusAnchor : t3.focusAnchor);
    let P2 = c3.contain(c3.screen(c3.rest[m2]), p2(m2), A4 ? 0 : g4(m2));
    if (!a4 && n2.label > 0 && n2.label < 1) {
      const u3 = Qs({
        data: this.#t,
        radius: this.#e,
        children: this.#n,
        sectionIndexById: this.#i,
        hub: this.#u,
        captured: i3,
        frame: {
          ...t3,
          sample: as(0, s3.height, false, s3.width),
          focusAnchor: t3.focusAnchor && {
            ...t3.focusAnchor,
            hold: 0
          }
        },
        options: s3,
        resize: r3
      });
      P2 = u3.contain(u3.screen(u3.rest[m2]), p2(m2), A4 ? 0 : 1);
    }
    const b4 = un({
      data: this.#t,
      radius: this.#e,
      children: this.#n,
      rootIndex: this.#a,
      hub: this.#u,
      sections: this.#o,
      activeChildren: this.#v,
      ranks: this.#y,
      sectionIndexById: this.#i,
      parents: this.#h,
      edges: this.#r,
      frame: t3,
      options: s3,
      projection: c3,
      labelOrigin: P2,
      style: o2,
      orbit: h4,
      lag: f3,
      floatAmount: l2,
      orbitTime: s3.clock - (this.#p ?? s3.clock),
      firstArcOrder: this.#A
    });
    return this.#M.step(b4.tethers, s3.clock, t3.reduced) && (b4.moving = true), b4;
  }
};
function Ae(e3, t3, s3, i3) {
  const n2 = [];
  for (let a4 = 0; a4 < s3; a4++)
    for (const o2 of t3[a4] ?? []) n2.push({
      from: a4,
      to: o2,
      related: false,
      sectionSpoke: e3.nodes[a4]?.role === "section"
    });
  for (const a4 of e3.edges) {
    if (a4.type !== "related_to") continue;
    const o2 = i3.get(a4.source), h4 = i3.get(a4.target);
    o2 === void 0 || h4 === void 0 || n2.push({
      from: o2,
      to: h4,
      related: true,
      sectionSpoke: false
    });
  }
  return n2;
}
function no(e3, t3, s3, i3) {
  if (i3 === void 0) return [];
  const n2 = (o2) => t3[o2 * k + 1];
  return (s3[i3] ?? []).filter((o2) => e3.nodes[o2].shape === "image").sort((o2, h4) => n2(o2) - n2(h4) || o2 - h4);
}
function oo(e3, t3, s3) {
  const i3 = /* @__PURE__ */ new Map(), n2 = [...s3].sort((a4, o2) => Math.hypot(e3[a4 * k] - e3[t3 * k], e3[a4 * k + 1] - e3[t3 * k + 1]) - Math.hypot(e3[o2 * k] - e3[t3 * k], e3[o2 * k + 1] - e3[t3 * k + 1]) || a4 - o2);
  for (const [a4, o2] of n2.entries()) i3.set(o2, a4 / Math.max(1, n2.length - 1));
  return i3;
}
var ss = 5;
var It = 24;
var es = 8;
var io = 3;
var Ht = [1, 1, 1];
var Ro = class {
  frame;
  homePresentation;
  #t;
  #e;
  #n;
  #a;
  #o;
  #i;
  #r = /* @__PURE__ */ new Map();
  #h;
  #f;
  #c = new Float32Array(ss);
  #l = {
    x: 0,
    y: 0
  };
  #d = {
    x: 0,
    y: 0
  };
  #s = new Float32Array(3);
  constructor(t3, s3, i3, n2, a4 = v2) {
    this.#t = a4, this.#e = n2, this.#n = s3;
    for (const [c3, f3] of (i3[n2] ?? []).entries()) this.#r.set(f3, c3);
    this.#a = new Float32Array(n2 + 1), this.#o = new Float32Array(n2 + 1).fill(-1), this.#i = new Float32Array((n2 + 1) * 3);
    const o2 = [];
    for (const [c3, f3] of t3.nodes.entries()) {
      if (this.#a[c3] = t[f3.shape], this.#i.set(ro(f3, this.#t), c3 * 3), f3.shape !== "image" || !f3.thumbnailUrl) continue;
      const l2 = o2.indexOf(f3.thumbnailUrl);
      this.#o[c3] = l2 >= 0 ? l2 : o2.push(f3.thumbnailUrl) - 1;
    }
    this.#a[n2] = t.ring, this.#i.set(this.#t.ink, n2 * 3), this.#h = new Uint32Array((n2 + 1) * w), this.#f = new Uint32Array((n2 + 1) * w);
    for (const c3 of i3[n2] ?? []) te(this.#h, c3, `root:${c3}`);
    for (let c3 = 0; c3 < n2; c3++)
      for (const f3 of i3[c3] ?? []) te(this.#f, f3, `${c3}:${f3}:contains`);
    const h4 = new Map(t3.nodes.map((c3, f3) => [c3.id, f3])), r3 = Ae(t3, i3, n2, h4).length;
    this.frame = {
      nodes: new Float32Array((n2 + 1 + ss) * a),
      nodeCount: n2 + 1,
      edges: new Float32Array(((n2 + r3) * (1 + w) + ss * (2 * It + e2.pulses * es)) * i),
      edgeCount: 0,
      background: this.#t.background,
      outline: this.#t.imageStroke
    }, this.homePresentation = {
      nodes: new Float32Array(n2).fill(1),
      edges: new Float32Array(r3).fill(1),
      radii: s3
    };
  }
  build(t3, s3, i3, n2, a4, o2, h4) {
    this.frame.fade = t3.fade, this.frame.markFade = t3.markFade, this.#g(t3, s3, i3);
    let r3 = this.#p(t3, s3, i3);
    r3 = this.#A(r3, t3, s3, i3), t3.flowActive && a4.settings.flowOn && !o2 && (r3 = this.#x(r3, t3, s3, i3, n2, a4), r3 = this.#u(r3, t3, s3, i3, n2, a4));
    const c3 = t3.tethers.slice(0, ss), f3 = t3.wireFade?.line ?? 1;
    if (r3 = this.#m(r3, c3, s3, i3, h4, f3), this.frame.nodeCount = this.#S(c3, s3, i3, t3.wireFade?.dot ?? 1), a4.settings.flowOn && !o2)
      for (const [l2, m2] of c3.entries()) !m2.animated || m2.alpha < 0.05 || (r3 = this.#v(r3, m2, h4?.(m2.id), this.#c[l2], n2, s3, i3, f3));
    return this.frame.edgeCount = r3, this.frame;
  }
  #g(t3, s3, i3) {
    const {
      nodes: n2
    } = this.frame, {
      hover: a4
    } = t3;
    for (let o2 = 0; o2 <= this.#e; o2++) {
      const h4 = t3.nodes[o2], r3 = o2 * a, c3 = Math.max(0, h4?.scale ?? 0);
      n2[r3] = h4?.x ?? 0, n2[r3 + 1] = h4?.y ?? 0, n2[r3 + 2] = this.#n[o2] * c3, n2[r3 + 3] = this.#a[o2] === t.square && h4?.round ? t.square - h4.round : this.#a[o2], ns(n2, r3 + 4, this.#i.subarray(o2 * 3, o2 * 3 + 3), h4?.inkMix ?? 0), n2[r3 + 7] = h4?.alpha ?? 0, n2[r3 + 8] = 0, n2[r3 + 9] = 0, n2[r3 + 10] = s3, n2[r3 + 11] = i3, n2[r3 + c] = this.#o[o2];
      const f3 = a4?.rings.get(o2) ?? 0, l2 = a4?.related.get(o2) ?? 0, m2 = a4?.family.get(o2) ?? 0, g4 = Math.max(f3, l2, m2);
      if (n2[r3 + 7] += (1 - n2[r3 + 7]) * g4, L(n2, r3, g4, this.#t.hover, Math.max(g4, this.#t.imageStrokeAlpha) * n2[r3 + 7], this.#r.has(o2) ? 0 : g4), H(n2, r3, l2, A), H(n2, r3, m2, l), H(n2, r3, f3), m2 > 0 && D(this.#a[o2])) {
        for (let p2 = 0; p2 < 3; p2++) n2[r3 + 4 + p2] += (this.#t.sectionRing[p2] - n2[r3 + 4 + p2]) * m2;
        n2[r3 + 7] *= 1 + (this.#t.sectionRingAlpha - 1) * m2;
      }
    }
  }
  #M(t3, s3, i3, n2) {
    const a4 = Math.max(s3?.rings.get(i3) ?? 0, s3?.rings.get(n2) ?? 0);
    if (a4 <= 0) return;
    const {
      edges: o2
    } = this.frame;
    for (const h4 of [t3 + 8, t3 + 12]) {
      for (let r3 = 0; r3 < 3; r3++) o2[h4 + r3] += (this.#t.hover[r3] - o2[h4 + r3]) * a4;
      o2[h4 + 3] += (1 - o2[h4 + 3]) * a4;
    }
  }
  #p({
    guides: t3,
    hover: s3
  }, i3, n2) {
    let a4 = 0;
    for (const o2 of t3) {
      const h4 = a4++ * i;
      this.#y(h4, o2.from.x, o2.from.y, o2.to.x, o2.to.y, o2.width, this.#t.tetherStart, this.#t.tetherEnd, o2.inkMix, o2.inkMix, o2.alpha, i3, n2);
      this.frame.edges[h4 + 11] *= this.#E(this.#t.tetherStartAlpha, o2.inkMix);
      this.frame.edges[h4 + 15] *= this.#E(this.#t.tetherEndAlpha, o2.inkMix);
      this.#M(h4, s3, o2.sectionIndex, -1);
    }
    return a4;
  }
  #A(t3, {
    edges: s3,
    hover: i3
  }, n2, a4) {
    for (const o2 of s3) {
      const h4 = t3++ * i;
      this.#y(h4, o2.from.x, o2.from.y, o2.to.x, o2.to.y, o2.width, o2.related ? this.#t.related : this.#w(o2.fromIndex), o2.related ? this.#t.related : this.#b(o2.fromIndex), o2.inkMix, o2.inkMix, o2.alpha, n2, a4), this.frame.edges[h4 + 11] *= this.#E(o2.related ? 1 : this.#I(o2.fromIndex), o2.inkMix), this.frame.edges[h4 + 15] *= this.#E(o2.related ? 1 : this.#R(o2.fromIndex), o2.inkMix), this.#M(h4, i3, o2.fromIndex, o2.toIndex);
    }
    return t3;
  }
  #m(t3, s3, i3, n2, a4, o2) {
    for (const [h4, r3] of s3.entries()) {
      if (this.#c[h4] = 0, r3.reach <= 0) continue;
      const c3 = r3.alpha * o2, f3 = a4?.(r3.id), l2 = r3.reach < 1 ? Nt(this.#d, r3.from, r3.point, r3.handle, r3.reach, f3) : r3.point;
      let m2 = 0, g4 = 0, p2 = r3.from.x, A4 = r3.from.y;
      const P2 = f3 ? 2 * It : It;
      for (let b4 = 1; b4 <= P2; b4++) {
        const R2 = ho(b4, f3) * r3.reach, u3 = Nt(this.#l, r3.from, r3.point, r3.handle, R2, f3), S2 = t3++ * i;
        this.#y(S2, p2, A4, u3.x, u3.y, e2.width, Ht, Ht, 0, 0, c3, i3, n2);
        const M2 = ao(r3.from, l2, u3);
        this.frame.edges[S2 + 11] = c3 * js(1 - g4), this.frame.edges[S2 + 15] = c3 * js(1 - M2), b4 > 1 && (this.frame.edges[S2 + N] = 1), m2 += Math.hypot(u3.x - p2, u3.y - A4), g4 = M2, p2 = u3.x, A4 = u3.y;
      }
      this.#c[h4] = m2;
    }
    return t3;
  }
  #S(t3, s3, i3, n2) {
    const {
      nodes: a4
    } = this.frame;
    let o2 = this.#e + 1;
    for (const h4 of t3) {
      if (h4.domMarker || h4.reach < 1) continue;
      const r3 = o2++ * a;
      a4[r3] = h4.point.x, a4[r3 + 1] = h4.point.y, a4[r3 + 2] = io, a4[r3 + 3] = t.circle, a4.set(Ht, r3 + 4), a4[r3 + 7] = h4.alpha * n2, a4[r3 + 8] = 0, a4[r3 + 9] = 0, a4[r3 + 10] = s3, a4[r3 + 11] = i3, a4[r3 + c] = -1;
    }
    return o2;
  }
  #x(t3, s3, i3, n2, a4, o2) {
    for (const h4 of s3.guides) Zs(h4) && (t3 = this.#k(t3, this.#h, h4.sectionIndex, h4.from, h4.to, void 0, void 0, 1, this.#T(this.#t.tetherStart, h4.inkMix), h4.alpha * 0.8 * this.#E(this.#t.tetherStartAlpha, h4.inkMix), i3, n2, a4, o2));
    return t3;
  }
  #u(t3, s3, i3, n2, a4, o2) {
    for (const h4 of s3.edges) h4.related || !Zs(h4) || (t3 = this.#k(t3, this.#f, h4.toIndex, h4.from, h4.to, void 0, void 0, 1, this.#T(this.#w(h4.fromIndex), h4.inkMix), h4.alpha * 0.8 * this.#E(this.#I(h4.fromIndex), h4.inkMix), i3, n2, a4, o2));
    return t3;
  }
  #k(t3, s3, i3, n2, a4, o2, h4, r3, c3, f3, l2, m2, g4, p2) {
    for (let A4 = 0; A4 < w; A4++) {
      if ((t3 + r3) * i > this.frame.edges.length) return t3;
      const P2 = s3[i3 * w + A4], b4 = g(P2, g4, p2.settings.flowSpeed), R2 = g(P2, g4 - p2.settings.flowTrail, p2.settings.flowSpeed);
      if (Math.abs(b4 - R2) > 0.5) continue;
      let {
        x: u3,
        y: S2
      } = Nt(this.#l, n2, a4, o2, R2, h4);
      for (let M2 = 1; M2 <= r3; M2++) {
        const F3 = M2 / r3, D4 = Nt(this.#l, n2, a4, o2, M2 === r3 ? b4 : R2 + (b4 - R2) * F3, h4), E4 = t3++ * i;
        this.#y(E4, u3, S2, D4.x, D4.y, this.#t.flowWidth, c3, c3, 0, 0, f3 * F3, l2, m2), this.frame.edges[E4 + 11] = f3 * (F3 - 1 / r3), u3 = D4.x, S2 = D4.y;
      }
    }
    return t3;
  }
  #v(t3, s3, i3, n2, a4, o2, h4, r3) {
    const c3 = e2.pulseTail / Math.max(n2, 1), {
      pulseFade: f3
    } = e2;
    for (let l2 = 0; l2 < e2.pulses; l2++) {
      if ((t3 + es) * i > this.frame.edges.length) return t3;
      const m2 = (a4 / e2.pulseSeconds + l2 / e2.pulses) % 1, g4 = Math.max(0, m2 - c3), p2 = s3.alpha * r3 * 0.8 * Math.min(1, m2 / f3.in, (1 - m2) / f3.out);
      let {
        x: A4,
        y: P2
      } = Nt(this.#l, s3.from, s3.point, s3.handle, g4, i3), b4 = 0;
      for (let R2 = 1; R2 <= es; R2++) {
        const u3 = R2 / es, S2 = Nt(this.#l, s3.from, s3.point, s3.handle, g4 + (m2 - g4) * u3, i3), M2 = p2 * u3, F3 = t3++ * i;
        this.#y(F3, A4, P2, S2.x, S2.y, e2.pulseWidth, Ht, Ht, 0, 0, M2, o2, h4), this.frame.edges[F3 + 11] = b4, R2 > 1 && (this.frame.edges[F3 + N] = 1), b4 = M2, A4 = S2.x, P2 = S2.y;
      }
    }
    return t3;
  }
  #y(t3, s3, i3, n2, a4, o2, h4, r3, c3, f3, l2, m2, g4) {
    const {
      edges: p2
    } = this.frame;
    p2[t3] = s3, p2[t3 + 1] = i3, p2[t3 + 2] = n2, p2[t3 + 3] = a4, p2[t3 + 4] = o2, p2[t3 + 5] = o2, p2[t3 + 6] = 0, p2[t3 + 7] = 0, ns(p2, t3 + 8, h4, c3), p2[t3 + 11] = l2, ns(p2, t3 + 12, r3, f3), p2[t3 + 15] = l2, p2[t3 + 16] = 0, p2[t3 + 17] = 0, p2[t3 + 18] = m2, p2[t3 + 19] = g4;
  }
  #w(t3) {
    const s3 = this.#r.get(t3) ?? 0, i3 = this.#t.sectionInks;
    return i3[s3 % i3.length];
  }
  #I(t3) {
    const s3 = this.#r.get(t3) ?? 0, i3 = this.#t.sectionInkAlphas;
    return i3[s3 % i3.length];
  }
  #b(t3) {
    const s3 = this.#r.get(t3) ?? 0, i3 = this.#t.sectionInkEnds;
    return i3[s3 % i3.length];
  }
  #R(t3) {
    const s3 = this.#r.get(t3) ?? 0, i3 = this.#t.sectionInkEndAlphas;
    return i3[s3 % i3.length];
  }
  #E(t3, s3) {
    return t3 + (1 - t3) * c2(s3, 0, 1);
  }
  #T(t3, s3) {
    return ns(this.#s, 0, t3, s3), this.#s;
  }
};
function Zs(e3) {
  return e3.alpha >= 0.05 && Math.hypot(e3.to.x - e3.from.x, e3.to.y - e3.from.y) >= 1;
}
function ao(e3, t3, s3) {
  const i3 = t3.x - e3.x, n2 = t3.y - e3.y, a4 = i3 * i3 + n2 * n2;
  return a4 <= 0 ? 0 : c2(((s3.x - e3.x) * i3 + (s3.y - e3.y) * n2) / a4, 0, 1);
}
function js(e3) {
  const {
    start: t3,
    mid: s3,
    end: i3
  } = e2.fade;
  return e3 < 0.5 ? t3 + (s3 - t3) * e3 * 2 : s3 + (i3 - s3) * (e3 - 0.5) * 2;
}
function ho(e3, t3) {
  return t3 ? e3 <= It ? t3.peak * e3 / It : t3.peak + (1 - t3.peak) * (e3 - It) / It : e3 / It;
}
function te(e3, t3, s3) {
  for (let i3 = 0; i3 < w; i3++) e3[t3 * w + i3] = O(`${s3}:dot:${i3}`);
}
function Nt(e3, t3, s3, i3, n2, a4) {
  if (i3 === void 0) return e3.x = t3.x + (s3.x - t3.x) * n2, e3.y = t3.y + (s3.y - t3.y) * n2, e3;
  const o2 = (s3.x - t3.x) * i3, h4 = 1 - n2, r3 = h4 * h4 * h4, c3 = 3 * h4 * h4 * n2, f3 = 3 * h4 * n2 * n2, l2 = n2 * n2 * n2;
  if (e3.x = r3 * t3.x + c3 * (t3.x + o2) + f3 * (s3.x - o2) + l2 * s3.x, e3.y = (r3 + c3) * t3.y + (f3 + l2) * s3.y, a4) {
    const m2 = Pe(n2, a4.at, a4.peak);
    e3.x += a4.x * m2, e3.y += a4.y * m2;
  }
  return e3;
}
function ro(e3, t3) {
  return e3.role === "section" ? t3.section : e3.prominence === "featured" ? t3.featured : t3.update;
}
function ns(e3, t3, s3, i3) {
  const n2 = c2(i3, 0, 1);
  for (let a4 = 0; a4 < 3; a4++) {
    const o2 = s3[a4] ?? 0;
    e3[t3 + a4] = o2 + (1 - o2) * n2;
  }
}

// local/renderer-ObA0-sKL.js
var pi = {
  smooth: r,
  linear: (i3) => i3,
  "cubic-in-out": i2,
  "cubic-out": u
};
var ct = {
  pageColourStyle: "radial",
  pageColourOrigin: "section",
  pageColourSpace: "hsl",
  pageColourHueTravel: 0.1,
  pageColourCurve: "cubic-out",
  pageColourSoftness: 1,
  pageColourReach: 1,
  pageColourStart: -0.82,
  pageColourEnd: 0.4
};
var mi = 0.05;
function pt(i3, t3) {
  const s3 = t3.pageColourStart, n2 = Math.max(1 + t3.pageColourEnd, s3 + mi);
  if (!(i3 <= Math.min(0, s3) || i3 >= Math.max(1, n2))) return pi[t3.pageColourCurve](a2(i3, s3, n2));
}
var U2 = 16;
var X = 4;
var yi = 400;
var Mi = 0.015;
var mt = m(o[r2].surface.displayP3);
var bi = {
  fluidGlyphSize: 6,
  fluidRadius: 6,
  fluidForce: 0.6,
  fluidDye: 0.15,
  fluidFade: 4,
  fluidTurbulence: 200,
  fluidToneLift: 0.2,
  fluidEdgeLift: 0.6,
  fluidGlitch: 3,
  fluidTumble: 1,
  fluidAmbient: 100,
  fluidAmbientOpacity: 1,
  fluidAmbientSpeed: 0.5,
  fluidAmbientFade: 0.4,
  fluidAmbientToneLift: 0.2,
  fluidAmbientGlyphSize: 4,
  fluidAmbientSizeVariety: 0.05,
  fluidAmbientMarksOnly: true,
  fluidAmbientTumble: 1,
  fluidAmbientHdrShare: 0.2,
  fluidAmbientHdrIntensity: 5,
  fluidAmbientHdrVariance: 0,
  fluidOpacity: 0.4,
  fluidGlyphFade: 0.15,
  fluidReadingOpacity: 1,
  fluidAmbientReadingOpacity: 1,
  fluidHeroOpacity: 0.4,
  fluidAmbientHeroOpacity: 0.6,
  fluidAir: 0.95,
  fluidMask: 0.1,
  fluidMaskScale: 1,
  fluidMaskSpeed: 1,
  fluidMaskGrain: 0.15,
  fluidMaskView: false,
  fluidFlat: false,
  fluidMarksOnly: true,
  fluidHdrShare: 0.2,
  fluidHdrIntensity: 5,
  fluidHdrVariance: 0
};
var yt = class {
  #i = {
    tone: [0, 0, 0],
    glyphSize: 0,
    settings: bi,
    intensity: 0,
    ambientIntensity: 0,
    moving: false,
    splats: new Float32Array(U2 * X),
    splatCount: 0
  };
  #t = 0;
  #o = 0;
  #n = 0;
  stir(t3, s3, n2, e3, o2) {
    if (n2 <= 0) return;
    const r3 = Math.min(this.#t, U2 - 1), {
      splats: h4
    } = this.#i, l2 = r3 * X;
    h4[l2] = s3.x, h4[l2 + 1] = s3.y, h4[l2 + 2] = (s3.x - t3.x) / n2, h4[l2 + 3] = (s3.y - t3.y) / n2, this.#t = r3 + 1;
    const a4 = Math.hypot(h4[l2 + 2], h4[l2 + 3]);
    this.#o = Math.min(1, this.#s(e3, o2) + o2.fluidDye * Math.min(1, a4 / yi)), this.#n = e3;
  }
  alive(t3, s3) {
    return this.#s(t3, s3) >= Mi;
  }
  animating(t3, s3) {
    return this.alive(t3, s3) || this.#i.ambientIntensity >= 0.01 && s3.fluidAmbient > 0 && s3.fluidAmbientOpacity > 0;
  }
  frame(t3, s3, n2, e3, o2) {
    const r3 = this.#i;
    return r3.tone = t3, r3.glyphSize = s3.fluidGlyphSize, r3.settings = s3, r3.intensity = n2, r3.ambientIntensity = e3, r3.moving = this.#t > 0 || this.alive(o2, s3), r3.splatCount = this.#t, this.#t = 0, r3;
  }
  clear() {
    this.#t = 0, this.#o = 0, this.#i.intensity = 0, this.#i.ambientIntensity = 0;
  }
  #s(t3, s3) {
    return this.#o * Math.exp(-s3.fluidFade * (t3 - this.#n));
  }
};
var vi = {
  glowOn: true,
  glowStagger: 0.35,
  glowFade: 0.6
};
var Ii = 2e-3;
var Mt = class {
  values;
  settings = {
    ...vi
  };
  #i;
  #t;
  constructor(t3) {
    this.values = new Float32Array(t3.length), this.#i = new Float32Array(t3.length), this.#t = Float32Array.from(t3, (s3) => O(`${s3}:glow`) % 1e3 / 1e3);
  }
  clear() {
    this.values.fill(0);
  }
  step({
    pointer: t3,
    positions: s3,
    radius: n2,
    now: e3,
    dt: o2,
    reduced: r3
  }) {
    if (r3 || !this.settings.glowOn || n2 <= 0) return this.values.fill(0), false;
    const {
      glowFade: h4,
      glowStagger: l2
    } = this.settings, a4 = h4 > 0 ? 1 - Math.exp(-3 * o2 / h4) : 1, f3 = 1 - Math.exp(-24 * o2), u3 = (d4, m2) => d4 + (m2 - d4) * f3;
    let p2 = false;
    for (let d4 = 0; d4 < this.values.length; d4++) {
      const m2 = t3 ? Oi(t3, s3, d4, n2) : 0, y2 = this.#t[d4] * l2;
      p2 = wi(this.values, this.#i, d4, m2, e3, y2, u3, a4) || p2;
    }
    return p2;
  }
};
function wi(i3, t3, s3, n2, e3, o2, r3, h4) {
  const l2 = i3[s3];
  let a4 = l2;
  n2 >= l2 ? (n2 > 0 && (t3[s3] = e3), a4 = r3(l2, n2)) : e3 - t3[s3] >= o2 && (a4 = l2 + (n2 - l2) * h4);
  const f3 = Math.abs(a4 - n2) < Ii;
  return i3[s3] = f3 ? n2 : a4, !f3;
}
function Oi(i3, t3, s3, n2) {
  const e3 = Math.hypot(t3[s3 * k] - i3[0], t3[s3 * k + 1] - i3[1]);
  if (e3 >= n2) return 0;
  const o2 = 1 - e3 / n2;
  return o2 * o2 * (3 - 2 * o2);
}
var I2 = 4;
var Ai = 24;
var Si = 4096;
var Ri = class {
  #i = new Float32Array(0);
  #t = new Float32Array(0);
  #o = new Float32Array(0);
  #n = new Float32Array(0);
  #s = new Int32Array(0);
  #e = new Int32Array(0);
  #r = new Int32Array(0);
  #h = new Int32Array(0);
  #m = new Int32Array(0);
  #c = 0;
  #f = 0;
  #a = new Float32Array(0);
  #l = 2;
  #d = new Int32Array(Si);
  build(t3, s3, n2 = 3) {
    if (this.#a = t3, this.#l = n2, this.#f = 0, s3 === 0) return;
    this.#r.length < s3 && (this.#r = new Int32Array(s3));
    let e3 = 1 / 0, o2 = 1 / 0, r3 = -1 / 0, h4 = -1 / 0;
    for (let a4 = 0; a4 < s3; a4++) {
      const f3 = this.#a[a4 * n2], u3 = this.#a[a4 * n2 + 1];
      f3 < e3 && (e3 = f3), f3 > r3 && (r3 = f3), u3 < o2 && (o2 = u3), u3 > h4 && (h4 = u3);
    }
    const l2 = Math.max(r3 - e3, h4 - o2, 1) * 1.02;
    this.#b((e3 + r3) / 2 - l2 / 2, (o2 + h4) / 2 - l2 / 2, l2);
    for (let a4 = 0; a4 < s3; a4++) this.#g(0, a4, 0);
    this.#y();
  }
  queryCircle(t3, s3, n2, e3) {
    if (this.#f === 0) return;
    const o2 = n2 * n2;
    let r3 = 0;
    for (this.#d[r3++] = 0; r3 > 0; ) {
      const h4 = this.#d[--r3];
      if (this.#n[h4] === 0) continue;
      const l2 = this.#i[h4], a4 = this.#t[h4], f3 = this.#o[h4], u3 = Math.max(l2, Math.min(t3, l2 + f3)), p2 = Math.max(a4, Math.min(s3, a4 + f3));
      if (!((t3 - u3) ** 2 + (s3 - p2) ** 2 > o2)) {
        if (this.#p(h4)) {
          for (let d4 = this.#e[h4]; d4 !== -1; d4 = this.#r[d4]) {
            const m2 = t3 - this.#a[d4 * this.#l], y2 = s3 - this.#a[d4 * this.#l + 1];
            m2 * m2 + y2 * y2 <= o2 && e3(d4);
          }
          continue;
        }
        for (let d4 = 0; d4 < I2; d4++) {
          const m2 = this.#s[h4 * I2 + d4];
          m2 !== -1 && (this.#d[r3++] = m2);
        }
      }
    }
  }
  #y() {
    const t3 = this.#h, s3 = this.#m;
    let n2 = 0, e3 = 0;
    for (s3[e3++] = 0; e3 > 0; ) {
      const o2 = s3[--e3];
      t3[n2++] = o2;
      for (let r3 = 0; r3 < I2; r3++) {
        const h4 = this.#s[o2 * I2 + r3];
        h4 !== -1 && (s3[e3++] = h4);
      }
    }
    for (let o2 = n2 - 1; o2 >= 0; o2--) {
      const r3 = t3[o2];
      let h4 = 0;
      for (let l2 = this.#e[r3]; l2 !== -1; l2 = this.#r[l2]) h4++;
      for (let l2 = 0; l2 < I2; l2++) {
        const a4 = this.#s[r3 * I2 + l2];
        a4 !== -1 && (h4 += this.#n[a4]);
      }
      this.#n[r3] = h4;
    }
  }
  #g(t3, s3, n2) {
    if (!this.#p(t3)) {
      this.#u(t3, s3, n2);
      return;
    }
    const e3 = this.#e[t3];
    if (e3 === -1 || n2 >= Ai || this.#M(e3, s3)) {
      this.#r[s3] = e3, this.#e[t3] = s3;
      return;
    }
    this.#e[t3] = -1;
    for (let o2 = e3; o2 !== -1; ) {
      const r3 = this.#r[o2];
      this.#u(t3, o2, n2), o2 = r3;
    }
    this.#u(t3, s3, n2);
  }
  #p(t3) {
    for (let s3 = 0; s3 < I2; s3++)
      if (this.#s[t3 * I2 + s3] !== -1) return false;
    return true;
  }
  #M(t3, s3) {
    return this.#a[t3 * this.#l] === this.#a[s3 * this.#l] && this.#a[t3 * this.#l + 1] === this.#a[s3 * this.#l + 1];
  }
  #u(t3, s3, n2) {
    const e3 = this.#o[t3] / 2, o2 = this.#i[t3], r3 = this.#t[t3], h4 = this.#a[s3 * this.#l] >= o2 + e3 ? 1 : 0, l2 = this.#a[s3 * this.#l + 1] >= r3 + e3 ? 1 : 0, a4 = t3 * I2 + l2 * 2 + h4;
    let f3 = this.#s[a4];
    f3 === -1 && (f3 = this.#b(o2 + h4 * e3, r3 + l2 * e3, e3), this.#s[a4] = f3), this.#g(f3, s3, n2 + 1);
  }
  #b(t3, s3, n2) {
    this.#v(this.#f + 1);
    const e3 = this.#f++;
    return this.#i[e3] = t3, this.#t[e3] = s3, this.#o[e3] = n2, this.#n[e3] = 0, this.#e[e3] = -1, this.#s.fill(-1, e3 * I2, e3 * I2 + I2), e3;
  }
  #v(t3) {
    if (t3 <= this.#c) return;
    const s3 = Math.max(64, t3 * 2);
    this.#i = E2(this.#i, new Float32Array(s3)), this.#t = E2(this.#t, new Float32Array(s3)), this.#o = E2(this.#o, new Float32Array(s3)), this.#n = E2(this.#n, new Float32Array(s3)), this.#s = E2(this.#s, new Int32Array(s3 * I2)), this.#e = E2(this.#e, new Int32Array(s3)), this.#h = new Int32Array(s3), this.#m = new Int32Array(s3), this.#c = s3;
  }
};
function E2(i3, t3) {
  return t3.set(i3), t3;
}
function N3(i3, t3, s3) {
  const n2 = Math.hypot(i3[t3 * D2], i3[t3 * D2 + 1]);
  n2 <= s3 || (i3[t3 * D2] = i3[t3 * D2] * (s3 / n2), i3[t3 * D2 + 1] = i3[t3 * D2 + 1] * (s3 / n2));
}
function Ci(i3) {
  const {
    dragging: t3,
    maxRadius: s3,
    positions: n2,
    radius: e3,
    rootIndex: o2,
    settings: r3,
    tree: h4,
    velocities: l2
  } = i3;
  h4.build(n2, o2 + 1, k);
  for (let a4 = 0; a4 < o2; a4++) h4.queryCircle(n2[a4 * k], n2[a4 * k + 1], e3[a4] + s3 + r3.collidePad, (f3) => Pi(a4, f3, n2, l2, e3, r3, o2, t3));
}
function Ti(i3) {
  const {
    bounds: t3,
    positions: s3,
    radius: n2,
    rootIndex: e3,
    settings: o2,
    velocities: r3
  } = i3;
  for (let h4 = 0; h4 < e3; h4++) {
    const l2 = o2.margin + n2[h4];
    for (let a4 = 0; a4 < D2; a4++) {
      const f3 = h4 * k + a4, u3 = h4 * D2 + a4, p2 = Math.max(0, (a4 ? t3.halfHeight : t3.halfWidth) - l2), d4 = Ei(s3[f3], p2);
      d4 !== s3[f3] && (r3[u3] * s3[f3] > 0 && (r3[u3] = r3[u3] * -o2.restitution), s3[f3] = d4);
    }
  }
}
function Pi(i3, t3, s3, n2, e3, o2, r3, h4) {
  if (t3 <= i3) return;
  let l2 = s3[t3 * k] - s3[i3 * k], a4 = s3[t3 * k + 1] - s3[i3 * k + 1], f3 = Math.hypot(l2, a4);
  const u3 = e3[i3] + e3[t3] + o2.collidePad;
  if (f3 >= u3) return;
  f3 < 1e-3 && (l2 = i3 % 2 ? 1 : -1, a4 = t3 % 2 ? 1 : -1, f3 = Math.SQRT2);
  const p2 = i3 === h4 ? 0 : 1, d4 = t3 === h4 || t3 === r3 ? 0 : 1, m2 = p2 + d4 || 1, y2 = l2 / f3, M2 = a4 / f3, b4 = u3 - f3;
  s3[i3 * k] -= y2 * b4 * p2 / m2, s3[i3 * k + 1] -= M2 * b4 * p2 / m2, s3[t3 * k] += y2 * b4 * d4 / m2, s3[t3 * k + 1] += M2 * b4 * d4 / m2;
  const O4 = (n2[t3 * D2] - n2[i3 * D2]) * y2 + (n2[t3 * D2 + 1] - n2[i3 * D2 + 1]) * M2;
  if (O4 >= 0) return;
  const v3 = -(1 + o2.restitution) * O4 / m2;
  n2[i3 * D2] -= y2 * v3 * p2, n2[i3 * D2 + 1] -= M2 * v3 * p2, n2[t3 * D2] += y2 * v3 * d4, n2[t3 * D2 + 1] += M2 * v3 * d4;
}
function Ei(i3, t3) {
  return Math.max(-t3, Math.min(t3, i3));
}
function j(i3, t3) {
  return Math.max(0, 1 - (i3 / t3) ** 2) ** 2;
}
function K(i3, t3) {
  const s3 = i3.sectionOf[t3];
  return s3 < 0 ? 0 : Math.max(i3.settings.constrictOn ? i3.grip[s3] * i3.settings.constrict : 0, i3.hoverGrip[t3] * i3.settings.hoverConstrict);
}
function Z(i3, t3) {
  const s3 = i3.sectionOf[t3], n2 = Math.max(1, Math.min(i3.bounds.halfWidth, i3.bounds.halfHeight) - i3.settings.margin - i3.radius[t3]), e3 = i3.rings?.[t3], o2 = e3 ? n2 * e3 : i3.settings.linkLength * i3.unit * 4 ** (i3.samples[t3] * i3.settings.tertiaryRadiusJitter / 3), r3 = K(i3, t3), h4 = Math.min(n2, o2) * (1 - r3);
  if (!i3.pointer || !i3.settings.magnetOn || s3 < 0 || i3.dragging >= 0) return h4;
  const l2 = i3.pointer[0] - i3.positions[t3 * k] - i3.homeOffsets[t3 * 2], a4 = i3.pointer[1] - i3.positions[t3 * k + 1] - i3.homeOffsets[t3 * 2 + 1], f3 = j(Math.hypot(l2, a4), i3.settings.magnetRadius * i3.unit), u3 = Math.hypot(i3.pointer[0] - i3.positions[s3 * k] - i3.homeOffsets[s3 * 2], i3.pointer[1] - i3.positions[s3 * k + 1] - i3.homeOffsets[s3 * 2 + 1]);
  return h4 + (Math.min(n2, h4 * 2.2, u3) - h4) * f3 * 0.9;
}
function Y(i3, t3, s3 = false) {
  for (let n2 = 0; n2 < i3.rootIndex; n2++) {
    const e3 = i3.sectionOf[n2];
    if (e3 < 0) continue;
    const o2 = n2 * k, r3 = e3 * k, h4 = i3.positions[o2] - i3.positions[r3], l2 = i3.positions[o2 + 1] - i3.positions[r3 + 1], a4 = Math.hypot(h4, l2);
    if (i3.dragging === n2) {
      i3.lengths[n2] = a4;
      continue;
    }
    const f3 = i3.hoverGrip[n2] > 1e-3 ? Math.max(12, i3.settings.hoverResponse) : 12;
    i3.lengths[n2] += (Z(i3, n2) - i3.lengths[n2]) * (s3 ? 1 : 1 - Math.exp(-f3 * t3));
    let u3 = a4 > 1e-3 ? Math.atan2(l2, h4) : i3.samples[n2] * Math.PI;
    const p2 = i3.dragging === e3 ? i3.settings.grabSturdiness : 0;
    p2 && (u3 += Math.atan2(Math.sin(i3.angles[n2] - u3), Math.cos(i3.angles[n2] - u3)) * (1 - Math.exp(-30 * p2 * t3)));
    const d4 = Math.cos(u3), m2 = Math.sin(u3);
    i3.positions[o2] = i3.positions[r3] + d4 * i3.lengths[n2], i3.positions[o2 + 1] = i3.positions[r3 + 1] + m2 * i3.lengths[n2];
    const y2 = (i3.velocities[n2 * D2] - i3.velocities[e3 * D2]) * d4 + (i3.velocities[n2 * D2 + 1] - i3.velocities[e3 * D2 + 1]) * m2;
    i3.velocities[n2 * D2] -= d4 * y2, i3.velocities[n2 * D2 + 1] -= m2 * y2;
  }
}
function Fi(i3, t3) {
  const {
    centerFill: s3
  } = i3.settings;
  if (s3 <= 0) return;
  const n2 = Math.min(i3.bounds.halfWidth, i3.bounds.halfHeight);
  for (let e3 = 0; e3 < i3.rootIndex; e3++) {
    if (i3.sectionOf[e3] < 0 || e3 === i3.dragging) continue;
    const o2 = -F2(i3, e3, 0), r3 = -F2(i3, e3, 1), h4 = Math.hypot(o2, r3) || 1, l2 = s3 * 220 * i3.unit * Math.min(1, h4 / n2);
    t3[e3 * D2] += o2 / h4 * l2, t3[e3 * D2 + 1] += r3 / h4 * l2;
  }
}
function Di(i3, t3, s3) {
  const {
    driftOn: n2,
    drift: e3,
    driftScale: o2,
    driftSpeed: r3,
    driftGain: h4,
    driftLeaf: l2
  } = i3.settings;
  if (s3 || !n2 || e3 <= 0 || h4 <= 0) return;
  const a4 = o2 / 1e3, f3 = i3.time * r3;
  for (let u3 = 0; u3 < i3.rootIndex; u3++) {
    if (u3 === i3.dragging) continue;
    const p2 = i3.sectionOf[u3] < 0 ? 1 : l2;
    ki(F2(i3, u3, 0) * a4, F2(i3, u3, 1) * a4, f3, B2);
    for (let d4 = 0; d4 < D2; d4++) {
      const m2 = B2[d4] * e3 * i3.unit * p2 * i3.pace;
      t3[u3 * D2 + d4] += (m2 - i3.velocities[u3 * D2 + d4]) * h4 * p2;
    }
  }
}
function Li(i3, t3) {
  const s3 = i3.pointer, n2 = i3.repelVelocity;
  if (!s3) return i3.repelPointer = null, n2.fill(0), 0;
  const e3 = i3.repelPointer;
  if (e3 && (s3[0] !== e3[0] || s3[1] !== e3[1])) {
    const o2 = Math.max(t3, i3.time - i3.repelMoveTime);
    n2[0] = (s3[0] - e3[0]) / o2, n2[1] = (s3[1] - e3[1]) / o2;
  } else {
    const {
      repelFade: o2
    } = i3.settings, r3 = o2 > 0 ? Math.exp(-t3 / o2) : 0;
    n2[0] *= r3, n2[1] *= r3;
  }
  if (!e3 || s3[0] !== e3[0] || s3[1] !== e3[1]) {
    const o2 = i3.repelPointer = e3 ?? new Float64Array(2);
    o2[0] = s3[0], o2[1] = s3[1], i3.repelMoveTime = i3.time;
  }
  return Math.hypot(n2[0], n2[1]);
}
function Hi(i3, t3, s3, n2) {
  const {
    repelOn: e3,
    cursorRepel: o2,
    repelRadius: r3,
    repelSections: h4,
    repelInner: l2,
    repelCarry: a4,
    repelGate: f3,
    repelMaxSpeed: u3,
    repelShield: p2
  } = i3.settings, d4 = Li(i3, n2), m2 = i3.pointer;
  if (s3 || !m2 || i3.dragging >= 0 || i3.hovered >= 0 || !e3 || o2 <= 0 || r3 <= 0 || d4 <= f3 * i3.unit) return;
  const y2 = Math.min(d4, u3 * i3.unit), M2 = i3.repelVelocity[0] / d4, b4 = i3.repelVelocity[1] / d4, O4 = M2 * y2, v3 = b4 * y2, A4 = r3 * i3.unit, C2 = Math.max(1, l2 * i3.unit, i3.settings.magnetOn ? i3.settings.magnetRadius * i3.unit : 0);
  if (!(A4 <= C2))
    for (let w3 = 0; w3 < i3.rootIndex; w3++) {
      const T3 = F2(i3, w3, 0) - m2[0], P2 = F2(i3, w3, 1) - m2[1], S2 = Math.hypot(T3, P2);
      if (S2 <= C2 || S2 >= A4) continue;
      const L2 = 1 - (S2 - C2) / (A4 - C2), R2 = i3.sectionOf[w3] < 0 ? h4 : 1, H3 = (T3 * M2 + P2 * b4) / S2, J2 = 1 - p2 * Math.max(0, H3), _2 = L2 * L2 * o2 * R2 * J2 * i3.pace;
      t3[w3 * D2] += T3 / S2 * _2 * y2 + O4 * _2 * a4, t3[w3 * D2 + 1] += P2 / S2 * _2 * y2 + v3 * _2 * a4;
    }
}
function _i(i3, t3) {
  const {
    homeStrength: s3
  } = i3.settings;
  if (s3 <= 0) return;
  const n2 = Math.cos(i3.orbitPhase), e3 = Math.sin(i3.orbitPhase);
  for (let o2 = 0; o2 < i3.rootIndex; o2++) {
    if (o2 === i3.dragging) continue;
    const r3 = i3.sectionOf[o2];
    let h4, l2;
    if (r3 < 0) h4 = i3.home[o2 * 2] - i3.homeOffsets[o2 * 2], l2 = i3.home[o2 * 2 + 1] - i3.homeOffsets[o2 * 2 + 1];
    else {
      const a4 = 1 - K(i3, o2), f3 = (i3.home[o2 * 2] - i3.home[r3 * 2]) * a4, u3 = (i3.home[o2 * 2 + 1] - i3.home[r3 * 2 + 1]) * a4, p2 = i3.settings.orbitAlternate && i3.sectionOrdinal[r3] % 2 === 1 ? -e3 : e3;
      h4 = i3.positions[r3 * k] + f3 * n2 - u3 * p2, l2 = i3.positions[r3 * k + 1] + f3 * p2 + u3 * n2;
    }
    t3[o2 * D2] += (h4 - i3.positions[o2 * k]) * s3, t3[o2 * D2 + 1] += (l2 - i3.positions[o2 * k + 1]) * s3;
  }
}
function F2(i3, t3, s3) {
  return i3.positions[t3 * k + s3] + i3.homeOffsets[t3 * 2 + s3];
}
var B2 = new Float64Array(2);
function ki(i3, t3, s3, n2) {
  const o2 = (k2(i3 + 0.01, t3, s3) - k2(i3 - 0.01, t3, s3)) / 0.02, r3 = (k2(i3, t3 + 0.01, s3) - k2(i3, t3 - 0.01, s3)) / (2 * 0.01);
  n2[0] = r3, n2[1] = -o2;
}
function k2(i3, t3, s3) {
  const n2 = Math.floor(i3), e3 = Math.floor(t3), o2 = Math.floor(s3), r3 = G(i3 - n2), h4 = G(t3 - e3), l2 = G(s3 - o2);
  let a4 = 0;
  for (let f3 = 0; f3 < 2; f3++)
    for (let u3 = 0; u3 < 2; u3++)
      for (let p2 = 0; p2 < 2; p2++) {
        const d4 = (p2 ? r3 : 1 - r3) * (u3 ? h4 : 1 - h4) * (f3 ? l2 : 1 - l2);
        a4 += d4 * Gi(n2 + p2, e3 + u3, o2 + f3);
      }
  return a4 * 2 - 1;
}
function G(i3) {
  return i3 * i3 * (3 - 2 * i3);
}
function Gi(i3, t3, s3) {
  let n2 = i3 * 374761393 + t3 * 668265263 + s3 * 2147483647 | 0;
  return n2 = Math.imul(n2 ^ n2 >>> 13, 1274126177), ((n2 ^ n2 >>> 16) >>> 0) / 4294967296;
}
function Wi(i3, t3, s3, n2) {
  t3.fill(0), Ni(i3, s3), Ui(i3, t3), Yi(i3, s3), Bi(i3, t3), Vi(i3, t3, n2), Hi(i3, t3, n2, s3), Fi(i3, t3), Di(i3, t3, n2), i3.settings.orbitOn && (i3.orbitPhase += i3.settings.orbitSpeed * i3.pace * s3), _i(i3, t3), qi(i3, t3, s3, n2);
}
function Ni(i3, t3) {
  i3.calm += (i3.calmTarget - i3.calm) * (1 - Math.exp(-10 * t3)), Math.abs(i3.calmTarget - i3.calm) < 1e-4 && (i3.calm = i3.calmTarget), i3.pace = 1 - (1 - i3.settings.hoverSlow) * i3.calm;
}
function Ui(i3, t3) {
  const s3 = i3.settings.repelRange * i3.unit, n2 = s3 * s3;
  i3.weights[i3.rootIndex] = i3.settings.rootRepel;
  for (let e3 = 0; e3 <= i3.rootIndex; e3++)
    for (let o2 = e3 + 1; o2 <= i3.rootIndex; o2++) {
      let r3 = i3.positions[o2 * k] - i3.positions[e3 * k], h4 = i3.positions[o2 * k + 1] - i3.positions[e3 * k + 1];
      const l2 = r3 * r3 + h4 * h4;
      if (l2 >= n2) continue;
      let a4 = Math.sqrt(l2);
      a4 < 1e-3 && (r3 = (e3 - o2) * 0.01, h4 = 7e-3, a4 = Math.hypot(r3, h4));
      const f3 = i3.weights[e3], u3 = i3.weights[o2], p2 = i3.settings.repel * i3.unit ** 3 * (1 - a4 / s3) ** 2 / (a4 * a4 + 25 * i3.unit * i3.unit);
      t3[e3 * D2] -= r3 / a4 * p2 * u3, t3[e3 * D2 + 1] -= h4 / a4 * p2 * u3, t3[o2 * D2] += r3 / a4 * p2 * f3, t3[o2 * D2 + 1] += h4 / a4 * p2 * f3;
    }
  for (const e3 of i3.children[i3.rootIndex])
    for (const o2 of i3.hubs) {
      if (o2 <= e3) continue;
      const r3 = i3.positions[o2 * k] - i3.positions[e3 * k], h4 = i3.positions[o2 * k + 1] - i3.positions[e3 * k + 1], l2 = Math.hypot(r3, h4) || 1e-3, a4 = i3.settings.sectionRepel * Math.max(0, i3.settings.sectionSpace * i3.unit - l2) * 6;
      t3[e3 * D2] -= r3 / l2 * a4, t3[e3 * D2 + 1] -= h4 / l2 * a4, t3[o2 * D2] += r3 / l2 * a4, t3[o2 * D2 + 1] += h4 / l2 * a4;
    }
}
function Xi(i3, t3) {
  const {
    hoverResponse: s3,
    releaseRelaxation: n2
  } = i3.settings;
  i3.hovered >= 0 && (i3.hoverTime += t3);
  for (let e3 = 0; e3 < i3.rootIndex; e3++) {
    const o2 = i3.sectionOf[e3], r3 = i3.hoverGrip[e3], h4 = o2 >= 0 && o2 === i3.hovered && i3.hoverTime >= i3.hoverDelay[e3];
    if (!h4 && r3 === 0) continue;
    const l2 = r3 + ((h4 ? 1 : 0) - r3) * (1 - Math.exp(-(h4 ? s3 : n2) * t3));
    i3.hoverGrip[e3] = !h4 && l2 < 1e-4 ? 0 : l2;
  }
}
function Yi(i3, t3) {
  Xi(i3, t3);
  for (const s3 of i3.children[i3.rootIndex] ?? []) {
    const n2 = i3.dragging === s3 || i3.constraint === s3;
    i3.recovery[s3] = !n2 && i3.settings.constrictOn ? Math.max(i3.recovery[s3], i3.grip[s3]) * Math.exp(-i3.settings.releaseRelaxation * t3 * 0.5) : 0, i3.grip[s3] += ((n2 ? 1 : 0) - i3.grip[s3]) * (n2 ? Math.min(1, t3 * i3.settings.grabResponse) : 1 - Math.exp(-i3.settings.releaseRelaxation * t3));
  }
}
function Bi(i3, t3) {
  for (let s3 = 0; s3 < i3.rootIndex; s3++) {
    const n2 = i3.sectionOf[s3], e3 = n2 < 0 ? i3.rootIndex : n2, o2 = i3.positions[s3 * k] - i3.positions[e3 * k], r3 = i3.positions[s3 * k + 1] - i3.positions[e3 * k + 1], h4 = Math.hypot(o2, r3) || 1e-3, l2 = o2 / h4, a4 = r3 / h4, f3 = i3.dragging === s3 || i3.dragging === e3;
    let u3 = i3.settings.linkStiffness * (f3 ? 1 + i3.settings.dragStiffenBy : 1);
    n2 >= 0 && i3.grip[n2] > 1e-3 && (u3 = Math.max(u3, i3.settings.grabPull) * (1 + i3.grip[n2] * 2));
    const p2 = n2 >= 0 ? i3.hoverGrip[s3] : 0;
    p2 > 1e-3 && (u3 = Math.max(u3, i3.settings.grabPull * p2));
    const d4 = n2 < 0 ? i3.settings.trunkReach * Math.min(i3.bounds.halfWidth, i3.bounds.halfHeight) : i3.lengths[s3], m2 = (i3.velocities[s3 * D2] - i3.velocities[e3 * D2]) * l2 + (i3.velocities[s3 * D2 + 1] - i3.velocities[e3 * D2 + 1]) * a4, y2 = u3 * (h4 - d4) + 2 * Math.sqrt(u3) * i3.settings.linkDamp * (f3 ? 1 + i3.settings.dragDampenBy : 1) * m2;
    if (t3[e3 * D2] += l2 * y2, t3[e3 * D2 + 1] += a4 * y2, t3[s3 * D2] -= l2 * y2, t3[s3 * D2 + 1] -= a4 * y2, n2 < 0 || !i3.settings.orbitOn || i3.dragging === s3) continue;
    const M2 = i3.settings.orbitAlternate && i3.sectionOrdinal[n2] % 2 === 1 ? -1 : 1, b4 = i3.settings.orbitSpeed * i3.pace * M2 * (i3.dragging === n2 ? 1 - i3.settings.grabSturdiness : 1);
    t3[s3 * D2] += (i3.velocities[n2 * D2] * i3.settings.orbitFollow - b4 * r3 - i3.velocities[s3 * D2]) * i3.settings.orbitGain, t3[s3 * D2 + 1] += (i3.velocities[n2 * D2 + 1] * i3.settings.orbitFollow + b4 * o2 - i3.velocities[s3 * D2 + 1]) * i3.settings.orbitGain;
  }
}
function Vi(i3, t3, s3) {
  if (s3 || !i3.pointer || i3.dragging >= 0 || !i3.settings.magnetOn) return;
  const n2 = i3.settings.magnetRadius * i3.unit;
  for (let e3 = 0; e3 < i3.rootIndex; e3++) {
    const o2 = i3.pointer[0] - i3.positions[e3 * k] - i3.homeOffsets[e3 * 2], r3 = i3.pointer[1] - i3.positions[e3 * k + 1] - i3.homeOffsets[e3 * 2 + 1], h4 = Math.hypot(o2, r3);
    if (h4 >= n2) continue;
    const l2 = i3.sectionOf[e3] < 0 ? i3.settings.magnetSections : 1, a4 = j(h4, n2), f3 = i3.settings.magnet * 900 * a4 * l2 / Math.max(8, h4);
    t3[e3 * D2] += o2 * f3, t3[e3 * D2 + 1] += r3 * f3;
  }
}
function qi(i3, t3, s3, n2) {
  for (let e3 = 0; e3 < i3.rootIndex; e3++) {
    const o2 = e3 * k;
    if (e3 === i3.dragging) {
      i3.time - i3.dragTime > 0.08 && (i3.velocities[e3 * D2] *= Math.exp(-s3 / 0.06), i3.velocities[e3 * D2 + 1] *= Math.exp(-s3 / 0.06));
      continue;
    }
    const r3 = i3.sectionOf[e3], h4 = i3.recovery[r3 < 0 ? e3 : r3], l2 = Math.exp(-(n2 ? Math.max(4, i3.settings.velDamp) : i3.settings.velDamp + i3.settings.releaseDamping * h4) * s3);
    for (let a4 = 0; a4 < D2; a4++) {
      if (i3.frameBounded) {
        const p2 = (a4 ? i3.bounds.halfHeight : i3.bounds.halfWidth) - i3.settings.margin, d4 = i3.positions[o2 + a4] + i3.homeOffsets[e3 * 2 + a4], m2 = i3.settings.wallSoft * i3.unit;
        m2 > 0 && (t3[e3 * D2 + a4] += V(p2 + d4, m2, i3) - V(p2 - d4, m2, i3));
      }
      const f3 = t3[e3 * D2 + a4], u3 = (i3.velocities[e3 * D2 + a4] + (Number.isFinite(f3) ? f3 : 0) * s3) * l2;
      i3.velocities[e3 * D2 + a4] = Number.isFinite(u3) ? u3 : 0;
    }
    N3(i3.velocities, e3, i3.settings.maxSpeed * i3.unit), i3.positions[o2] += i3.velocities[e3 * D2] * s3, i3.positions[o2 + 1] += i3.velocities[e3 * D2 + 1] * s3;
  }
}
function V(i3, t3, s3) {
  return Math.max(0, 1 - i3 / t3) ** 2 * s3.settings.wallSoftForce * 700 * s3.unit;
}
function zi(i3) {
  const {
    angles: t3,
    children: s3,
    index: n2,
    positions: e3,
    rootIndex: o2,
    timestamp: r3,
    velocities: h4,
    x: l2,
    y: a4
  } = i3;
  if (n2 < 0 || n2 >= o2) return null;
  const f3 = n2 * k;
  h4[n2 * D2] = 0, h4[n2 * D2 + 1] = 0;
  for (const u3 of s3[n2] ?? []) t3[u3] = Math.atan2(e3[u3 * k + 1] - e3[f3 + 1], e3[u3 * k] - e3[f3]);
  return {
    index: n2,
    offset: [e3[f3] - l2, e3[f3 + 1] - a4],
    time: r3
  };
}
function $i(i3) {
  const {
    bounds: t3,
    children: s3,
    drag: n2,
    frameBounded: e3,
    maxSpeed: o2,
    positions: r3,
    radius: h4,
    settings: l2,
    timestamp: a4,
    velocities: f3,
    x: u3,
    y: p2
  } = i3;
  if (!n2 || !Number.isFinite(u3) || !Number.isFinite(p2)) return n2;
  const d4 = n2.index * k, m2 = l2.margin + h4[n2.index], y2 = e3 ? q(u3 + n2.offset[0], Math.max(0, t3.halfWidth - m2)) : u3 + n2.offset[0], M2 = e3 ? q(p2 + n2.offset[1], Math.max(0, t3.halfHeight - m2)) : p2 + n2.offset[1], b4 = y2 - r3[d4], O4 = M2 - r3[d4 + 1], v3 = Math.max(1e-3, (a4 - n2.time) / 1e3);
  f3[n2.index * D2] = f3[n2.index * D2] * 0.6 + b4 / v3 * 0.4, f3[n2.index * D2 + 1] = f3[n2.index * D2 + 1] * 0.6 + O4 / v3 * 0.4, N3(f3, n2.index, o2), r3[d4] = y2, r3[d4 + 1] = M2;
  for (const A4 of s3[n2.index] ?? []) r3[A4 * k] += b4 * l2.grabSturdiness, r3[A4 * k + 1] += O4 * l2.grabSturdiness;
  return {
    index: n2.index,
    offset: n2.offset,
    time: a4
  };
}
function ji(i3) {
  const {
    cancelled: t3,
    children: s3,
    drag: n2,
    maxSpeed: e3,
    settings: o2,
    timestamp: r3,
    velocities: h4
  } = i3;
  if (!n2) return null;
  const l2 = Math.exp(-Math.max(0, r3 - n2.time - 80) / 60), a4 = t3 || !o2.throwOn ? 0 : o2.throwScale * l2;
  h4[n2.index * D2] = h4[n2.index * D2] * a4, h4[n2.index * D2 + 1] = h4[n2.index * D2 + 1] * a4, N3(h4, n2.index, e3);
  for (const f3 of s3[n2.index] ?? [])
    for (let u3 = 0; u3 < D2; u3++) h4[f3 * D2 + u3] += (h4[n2.index * D2 + u3] - h4[f3 * D2 + u3]) * o2.grabSturdiness;
  return null;
}
function q(i3, t3) {
  return Math.max(-t3, Math.min(t3, i3));
}
function W(i3, t3) {
  return t3.responsive ? Math.max(0.4, Math.min(3, Math.min(i3.width, i3.height) / 741)) : 1;
}
var Ki = 2 * Math.PI / 3;
function Zi(i3) {
  const {
    bounds: t3,
    children: s3,
    lengths: n2,
    positions: e3,
    rootIndex: o2,
    sections: r3,
    settings: h4,
    slots: l2,
    targetRadius: a4
  } = i3, f3 = h4.trunkReach * Math.min(t3.halfWidth, t3.halfHeight), u3 = v(r3);
  for (const [p2, d4] of r3.entries()) {
    const m2 = -Math.PI / 2 + u3[p2] / Math.max(1, r3.length) * Math.PI * 2, y2 = d4 * k, M2 = l2?.get(d4);
    e3[y2] = M2 ? M2[0] * t3.halfWidth : Math.cos(m2) * f3 * h4.ringAspectX, e3[y2 + 1] = M2 ? M2[1] * t3.halfHeight : Math.sin(m2) * f3;
    const b4 = s3[d4] ?? [];
    for (const [O4, v3] of b4.entries()) {
      const A4 = m2 + O4 / Math.max(1, b4.length) * Math.PI * 2;
      n2[v3] = a4(v3);
      const C2 = n2[v3], w3 = e3[y2] + Math.cos(A4) * C2, T3 = e3[y2 + 1] + Math.sin(A4) * C2;
      e3[v3 * k] = w3, e3[v3 * k + 1] = T3;
      const P2 = s3[v3] ?? [], S2 = Math.atan2(T3, w3);
      for (const [L2, R2] of P2.entries()) {
        const H3 = P2.length > 1 ? (L2 / (P2.length - 1) - 0.5) * Ki : 0;
        n2[R2] = a4(R2), e3[R2 * k] = w3 + Math.cos(S2 + H3) * n2[R2], e3[R2 * k + 1] = T3 + Math.sin(S2 + H3) * n2[R2];
      }
    }
  }
  e3[o2 * k] = 0, e3[o2 * k + 1] = 0, e3[o2 * k + 2] = 0;
}
function z(i3, t3, s3) {
  for (let n2 = 0; n2 < t3; n2++) s3[n2 * 2] = i3[n2 * k], s3[n2 * 2 + 1] = i3[n2 * k + 1];
}
function Ji(i3) {
  const {
    bounds: t3,
    height: s3,
    homeOffsets: n2,
    lengths: e3,
    positions: o2,
    rootIndex: r3,
    sectionOf: h4,
    spawn: l2,
    velocities: a4,
    width: f3
  } = i3, u3 = f3 / (t3.halfWidth * 2), p2 = s3 / (t3.halfHeight * 2);
  if (Math.abs(u3 - 1) < 1e-4 && Math.abs(p2 - 1) < 1e-4) return t3;
  for (let d4 = 0; d4 < r3; d4++) {
    n2[d4 * 2] = n2[d4 * 2] * u3, n2[d4 * 2 + 1] = n2[d4 * 2 + 1] * p2, o2[d4 * k] = o2[d4 * k] * u3, o2[d4 * k + 1] = o2[d4 * k + 1] * p2, l2[d4 * 2] = l2[d4 * 2] * u3, l2[d4 * 2 + 1] = l2[d4 * 2 + 1] * p2, a4[d4 * 2] = a4[d4 * 2] * u3, a4[d4 * 2 + 1] = a4[d4 * 2 + 1] * p2;
    const m2 = h4[d4];
    m2 < 0 || (e3[d4] = Math.hypot(o2[d4 * k] - o2[m2 * k], o2[d4 * k + 1] - o2[m2 * k + 1]));
  }
  return {
    halfWidth: Math.max(1, f3 / 2),
    halfHeight: Math.max(1, s3 / 2)
  };
}
function Qi(i3, t3, s3) {
  let n2 = 1, e3 = 1;
  return o2(i3, 2), Math.max(0.01, Math.min(1, Math.max(1, t3.width / 2 - 24) / n2, Math.max(1, t3.height / 2 - 24) / e3));
  function o2(r3, h4) {
    for (let l2 = 0; l2 < r3.length; l2 += h4) n2 = Math.max(n2, Math.abs(r3[l2]) + 12), e3 = Math.max(e3, Math.abs(r3[l2 + 1]) + 12);
  }
}
function xi(i3, t3, s3) {
  const n2 = Qi(i3, s3), e3 = new Float32Array(t3.length * 2), o2 = s3.height > s3.width ? [0, 1] : [0];
  for (const r3 of o2) {
    const h4 = r3 ? s3.height : s3.width, l2 = Math.max(1, h4 / 2 - 36) / n2 - 12;
    let a4 = 1.8;
    for (let f3 = 0; f3 < t3.length; f3++) {
      const u3 = t3[f3] < 0 ? f3 : t3[f3], p2 = i3[u3 * 2 + r3];
      if (Math.abs(p2) < 1e-3) continue;
      const d4 = i3[f3 * 2 + r3] - p2;
      a4 = Math.min(a4, (Math.sign(p2) * l2 - d4) / p2);
    }
    if (!(a4 <= 1))
      for (let f3 = 0; f3 < t3.length; f3++) {
        const u3 = t3[f3] < 0 ? f3 : t3[f3];
        e3[f3 * 2 + r3] = i3[u3 * 2 + r3] * (a4 - 1);
      }
  }
  return e3;
}
function it(i3) {
  const {
    children: t3,
    rootIndex: s3,
    sectionOrdinal: n2,
    settings: e3
  } = i3, o2 = [...t3[s3]].sort((h4, l2) => n2[h4] - n2[l2]);
  o2.push(s3);
  const r3 = new Float32Array(s3 + 1).fill(1);
  for (const h4 of t3[s3]) r3[h4] = 1.8;
  return r3[s3] = e3.rootRepel, {
    ...i3,
    hubs: o2,
    weights: r3,
    frameBounded: true,
    pointer: null,
    dragging: -1,
    time: 0,
    dragTime: 0,
    constraint: -1,
    hovered: -1,
    hoverTime: 0,
    calmTarget: 0,
    calm: 0,
    pace: 1,
    repelVelocity: new Float64Array(2),
    repelPointer: null,
    repelMoveTime: 0,
    orbitPhase: 0
  };
}
var D3 = 1 / 120;
var tt = ["seed", "trunkReach", "tertiaryRadiusJitter", "ringAspectX", "linkLength"];
var $ = 1 / 20;
var bt = class {
  positions;
  velocities;
  radius;
  children;
  rootIndex;
  settings = {
    ...A2
  };
  time = 0;
  #i;
  #t;
  #o = 0;
  #n = 0;
  #s = this.settings.warmup;
  #e = false;
  #r = 0;
  #h = null;
  #m = new Ri();
  #c;
  #f;
  #a;
  #l;
  #d = 0;
  constructor(t3, s3) {
    this.#l = t3;
    const n2 = T2(t3, this.settings);
    this.rootIndex = n2.rootIndex, this.positions = new Float32Array((n2.count + 1) * k), this.velocities = new Float32Array((n2.count + 1) * 2), this.radius = n2.radius, this.children = n2.children, this.#a = n2.sections, this.#t = new Float32Array(n2.count * 2), this.#f = n2.maxRadius, this.#c = new Float32Array((n2.count + 1) * 2), this.#i = it({
      settings: this.settings,
      bounds: {
        halfWidth: Math.max(1, s3.width / 2),
        halfHeight: Math.max(1, s3.height / 2)
      },
      unit: W(s3, this.settings),
      rootIndex: this.rootIndex,
      positions: this.positions,
      velocities: this.velocities,
      radius: this.radius,
      sectionOf: n2.sectionOf,
      sectionOrdinal: n2.sectionOrdinal,
      children: this.children,
      samples: n2.samples,
      lengths: new Float32Array(n2.count),
      angles: new Float32Array(n2.count),
      grip: new Float32Array(n2.count),
      hoverGrip: new Float32Array(n2.count),
      hoverDelay: new Float32Array(n2.count),
      recovery: new Float32Array(n2.count),
      homeOffsets: new Float32Array(n2.count * 2),
      home: this.#t
    }), this.#y();
  }
  pinned = -1;
  get rings() {
    return this.#i.rings;
  }
  set rings(t3) {
    this.#i.rings = t3, this.reset();
  }
  get slots() {
    return this.#i.slots;
  }
  set slots(t3) {
    this.#i.slots = t3, this.reset();
  }
  get frameBounded() {
    return this.#i.frameBounded;
  }
  set frameBounded(t3) {
    this.#i.frameBounded = t3;
  }
  #reading;
  set readingMarks(indices) {
    if (this.#reading?.indices !== indices) this.#reading = indices && {indices,resumeAt:0};
  }
  #settleReadingMarks() {
    const reading = this.#reading;
    if (this.dragging >= 0 || this.time < reading.resumeAt || this.#i.grip[reading.indices[0]] > .05) return;
    if (!reading.origins) {
      reading.origins = reading.indices.map(i => [this.positions[i*k],this.positions[i*k+1]]);
      return;
    }
    // Keep the real pick, stem and caption together while a phone branch is being read.
    const reach = 2 * this.unit;
    reading.indices.forEach((i,j) => {
      const [x,y] = reading.origins[j];
      const dx = this.positions[i*k]-x, dy = this.positions[i*k+1]-y;
      const length = Math.hypot(dx,dy);
      if (length <= reach) return;
      const nx = dx/length, ny = dy/length;
      this.positions[i*k] = x+nx*reach;
      this.positions[i*k+1] = y+ny*reach;
      const outward = Math.max(0,this.velocities[i*2]*nx+this.velocities[i*2+1]*ny);
      this.velocities[i*2] -= outward*nx;
      this.velocities[i*2+1] -= outward*ny;
    });
  }
  get warming() {
    return !this.#e;
  }
  get pointer() {
    return this.#i.pointer;
  }
  get unit() {
    return this.#i.unit;
  }
  get dragging() {
    return this.#h?.index ?? -1;
  }
  get hoverEasing() {
    const {
      calm: t3,
      calmTarget: s3,
      hoverGrip: n2,
      hovered: e3,
      sectionOf: o2
    } = this.#i;
    if (t3 !== s3) return true;
    for (let r3 = 0; r3 < this.rootIndex; r3++) {
      const h4 = e3 >= 0 && o2[r3] === e3 ? 1 : 0;
      if (Math.abs(n2[r3] - h4) > 1e-3) return true;
    }
    return false;
  }
  get warmState() {
    return {
      context: this.#i,
      pinned: this.pinned,
      warmLeft: this.#s
    };
  }
  restoreWarm({
    context: t3,
    pinned: s3,
    warmLeft: n2
  }) {
    const e3 = this.#i;
    Object.assign(this.settings, t3.settings);
    for (const o2 of ["positions", "velocities", "radius", "home"]) e3[o2].set(t3[o2]);
    Object.assign(e3, {
      ...t3,
      settings: e3.settings,
      positions: e3.positions,
      velocities: e3.velocities,
      radius: e3.radius,
      home: e3.home,
      children: e3.children
    }), this.pinned = s3, this.#s = n2;
  }
  warm(t3 = this.settings.warmBudget) {
    const s3 = performance.now();
    for (; this.#s > 0 && (this.#g(D3, true), this.#g(D3, true), this.#s--, !(performance.now() - s3 >= t3)); ) ;
    return this.#s > 0 ? false : (this.velocities.fill(0), z(this.positions, this.rootIndex, this.#t), this.#d = this.settings.settleTime, this.#e = true, true);
  }
  step(t3, holdPositions = false) {
    if (!Number.isFinite(t3) || t3 <= 0 || this.warming) return;
    const s3 = Math.min(t3, $);
    this.time += s3;
    // Keep the interaction clock running while reduced motion holds the
    // warmed layout still. An explicit drag still uses the normal simulation.
    if (holdPositions && this.dragging < 0) return;
    let n2 = s3;
    for (this.#d > 0 && (this.#d -= s3, n2 *= 1 + this.settings.openingBoost), this.#r = Math.min(this.#r + n2, $); this.#r >= D3 - 1e-9; ) this.#r -= D3, this.#g(D3, false);
  }
  resize(t3, s3) {
    const n2 = Ji({
      width: t3,
      height: s3,
      bounds: this.#i.bounds,
      rootIndex: this.rootIndex,
      positions: this.positions,
      velocities: this.velocities,
      lengths: this.#i.lengths,
      sectionOf: this.#i.sectionOf,
      spawn: this.#t,
      homeOffsets: this.#i.homeOffsets
    });
    n2 !== this.#i.bounds && (this.#o = this.#n = 0, this.#i.bounds = n2, this.#i.unit = W({
      width: t3,
      height: s3
    }, this.settings));
  }
  spreadHome(t3) {
    if (this.warming || t3.width === this.#o && t3.height === this.#n) return;
    const s3 = this.#i.homeOffsets, n2 = this.#t.slice();
    for (let o2 = 0; o2 < this.rootIndex * 2; o2++) n2[o2] -= s3[o2];
    const e3 = this.#i.slots ? new Float32Array(this.rootIndex * 2) : xi(n2, this.#i.sectionOf, t3);
    for (let o2 = 0; o2 < this.rootIndex; o2++)
      for (let r3 = 0; r3 < 2; r3++) {
        const h4 = e3[o2 * 2 + r3] - s3[o2 * 2 + r3];
        this.positions[o2 * k + r3] += h4, this.#t[o2 * 2 + r3] += h4;
      }
    this.#i.homeOffsets = e3, this.#o = t3.width, this.#n = t3.height;
  }
  configure(t3, s3 = false) {
    const n2 = this.settings.seed, e3 = this.settings.warmup, o2 = tt.some((l2) => l2 in t3 && t3[l2] !== this.settings[l2]);
    Object.assign(this.settings, t3), y(this.radius, this.#l, this.settings), this.#f = Math.max(...this.radius), this.settings.seed !== n2 && I(this.#i.samples, this.#l, this.settings.seed);
    const {
      halfWidth: r3,
      halfHeight: h4
    } = this.#i.bounds;
    this.#i.unit = W({
      width: r3 * 2,
      height: h4 * 2
    }, this.settings), o2 ? this.reset() : s3 ? (this.#s = this.settings.warmup, this.#e = false) : this.warming && this.settings.warmup !== e3 && (this.#s = this.settings.warmup);
  }
  reset() {
    this.stop(), this.#i.constraint = -1, this.#i.homeOffsets.fill(0), this.#o = this.#n = 0, this.#i.grip.fill(0), this.#i.recovery.fill(0), this.#r = 0, this.#i.time = 0, this.#i.orbitPhase = 0, this.#s = this.settings.warmup, this.#e = false, this.#d = 0, this.#y();
  }
  stop() {
    this.endDrag(true), this.setPointer(null), this.velocities.fill(0);
  }
  beginDrag(t3, s3, n2, e3 = performance.now()) {
    if (this.#reading) this.#reading.origins = undefined;
    this.#h = zi({
      index: t3,
      x: s3,
      y: n2,
      timestamp: e3,
      rootIndex: this.rootIndex,
      positions: this.positions,
      velocities: this.velocities,
      angles: this.#i.angles,
      children: this.children
    }), this.#i.dragging = this.dragging, this.#i.dragTime = this.#i.time;
  }
  dragTo(t3, s3, n2 = performance.now()) {
    const e3 = $i({
      drag: this.#h,
      x: t3,
      y: s3,
      timestamp: n2,
      positions: this.positions,
      velocities: this.velocities,
      radius: this.radius,
      bounds: this.#i.bounds,
      frameBounded: this.frameBounded,
      settings: this.settings,
      maxSpeed: this.settings.maxSpeed * this.#i.unit,
      children: this.children
    });
    e3 !== this.#h && (this.#i.dragTime = this.#i.time), this.#h = e3, this.#i.dragging = this.dragging;
  }
  endDrag(t3 = false, s3 = performance.now()) {
    // Let the released spoke return to its native radius before recording its reading position.
    if (this.#reading && this.#h) this.#reading.resumeAt = this.time + .5;
    this.#h = ji({
      drag: this.#h,
      cancelled: t3,
      timestamp: s3,
      settings: this.settings,
      velocities: this.velocities,
      maxSpeed: this.settings.maxSpeed * this.#i.unit,
      children: this.children
    }), this.#i.dragging = -1, this.#i.dragTime = 0;
  }
  setPointer(t3) {
    const s3 = this.#i;
    s3.pointer = this.warming ? null : t3, !s3.pointer && (s3.repelPointer = null, s3.repelVelocity.fill(0));
  }
  setHovered(t3) {
    const s3 = this.#i, n2 = t3 >= 0 && t3 < this.rootIndex && s3.sectionOf[t3] < 0 ? t3 : -1;
    if (s3.calmTarget = t3 >= 0 && t3 < this.rootIndex && s3.sectionOf[t3] >= 0 ? 1 : 0, n2 === s3.hovered || (s3.hovered = n2, s3.hoverTime = 0, n2 < 0)) return;
    const e3 = s3.positions[n2 * k], o2 = s3.positions[n2 * k + 1];
    for (const r3 of this.children[n2] ?? []) {
      const h4 = (Math.atan2(s3.positions[r3 * k + 1] - o2, s3.positions[r3 * k] - e3) + Math.PI / 2) / (Math.PI * 2);
      s3.hoverDelay[r3] = (h4 - Math.floor(h4)) * this.settings.hoverStagger;
    }
  }
  setConstraint(t3, s3 = false) {
    this.#i.constraint = this.#i.sectionOf[t3] < 0 && t3 < this.rootIndex ? t3 : -1, s3 && (this.#i.grip.fill(0), this.#i.recovery.fill(0), this.#i.constraint >= 0 && (this.#i.grip[this.#i.constraint] = 1), this.#u(-1), Y(this.#i, 0, true), this.#u(1));
  }
  #y() {
    this.positions.fill(0), Zi({
      bounds: this.#i.bounds,
      settings: this.settings,
      rootIndex: this.rootIndex,
      sections: this.#a,
      children: this.children,
      positions: this.positions,
      lengths: this.#i.lengths,
      targetRadius: (t3) => Z(this.#i, t3),
      slots: this.#i.slots
    }), z(this.positions, this.rootIndex, this.#t);
  }
  #g(t3, s3) {
    this.#i.time += t3, this.#u(-1);
    try {
      Wi(this.#i, this.#c, t3, s3), this.#p(), this.#M(), s3 || (Ci({
        tree: this.#m,
        positions: this.positions,
        velocities: this.velocities,
        radius: this.radius,
        maxRadius: this.#f,
        settings: this.settings,
        rootIndex: this.rootIndex,
        dragging: this.dragging
      }), this.#p(), this.#M()), Y(this.#i, t3);
    } finally {
      this.#u(1);
    }
    this.frameBounded && Ti(this.#i);
    if (this.#reading && !s3) this.#settleReadingMarks();
  }
  #p() {
    const t3 = this.pinned;
    if (t3 < 0 || t3 >= this.rootIndex) return;
    const s3 = this.rootIndex * k;
    this.positions[t3 * k] = this.positions[s3] - this.#i.homeOffsets[t3 * 2], this.positions[t3 * k + 1] = this.positions[s3 + 1] - this.#i.homeOffsets[t3 * 2 + 1], this.velocities[t3 * 2] = this.velocities[t3 * 2 + 1] = 0;
  }
  #M() {
    const {
      bounds: t3,
      homeOffsets: s3,
      slots: n2
    } = this.#i;
    if (n2)
      for (const [e3, [o2, r3]] of n2) e3 !== this.dragging && (this.positions[e3 * k] = o2 * t3.halfWidth - s3[e3 * 2], this.positions[e3 * k + 1] = r3 * t3.halfHeight - s3[e3 * 2 + 1], this.velocities[e3 * 2] = this.velocities[e3 * 2 + 1] = 0);
  }
  #u(t3) {
    for (let s3 = 0; s3 < this.rootIndex; s3++) this.positions[s3 * k] += this.#i.homeOffsets[s3 * 2] * t3, this.positions[s3 * k + 1] += this.#i.homeOffsets[s3 * 2 + 1] * t3;
  }
};

// local/label-geometry-bLZ-6wUC.js
var G2 = 8;
function g2(A4, h4, E4, _2, t3, L2) {
  const B3 = _2 === "above" ? A4 - t3.width / 2 : _2 === "right" ? A4 + E4 + 2 : A4 - E4 - 2 - t3.width, I3 = _2 === "above" ? h4 - E4 - 8 - t3.height + 4 : h4 - (t3.lineHeight ?? 14) / 2 - 16 - 4;
  return L2 ? {
    left: a3(B3, L2.left + 8, L2.left + L2.width - 8 - t3.width),
    top: a3(I3, L2.top + 8, L2.top + L2.height - 8 - t3.height),
    width: t3.width,
    height: t3.height
  } : {
    left: B3,
    top: I3,
    width: t3.width,
    height: t3.height
  };
}
function a3(A4, h4, E4) {
  return Math.max(h4, Math.min(E4, A4));
}

// local/controller-g8G6FdXp.js
var ot = 1.18;
var vs = 0.18;
var ws = 1.75;
var Ss = 3;
var Mt2 = class {
  frame;
  labelFrame = {
    labels: [],
    bounds: {
      left: 0,
      top: 0,
      width: 0,
      height: 0
    }
  };
  #t;
  #o;
  #n;
  #e = [];
  #s = /* @__PURE__ */ new Map();
  constructor(t3, s3, i3 = v2) {
    this.#t = t3, this.#o = t3.map(({
      shape: e3,
      thumbnailUrl: n2
    }) => e3 === "image" && n2 ? s3.indexOf(n2) : -1), this.#n = i3, this.frame = {
      nodes: new Float32Array(0),
      nodeCount: 0,
      edges: new Float32Array(0),
      edgeCount: 0,
      background: i3.background,
      outline: i3.imageStroke
    };
  }
  build(t3, s3, i3, e3, n2, h4, o2, r3) {
    const l2 = e3.scene, u3 = e3.layout;
    if (!l2 || !u3) return this.frame;
    const f3 = e3.poses, p2 = this.#n, c3 = i3.left + i3.width / 2, d4 = i3.top + i3.height / 2, m2 = e3.returning, x2 = m2 ? void 0 : e3.junction, M2 = 1 + (p2.contextAlpha - 1) * n2.focus.alpha, g4 = o2 || m2 ? 0 : l2.edges.length;
    this.#h((r3?.nodeCount ?? 0) + g4 + f3.size + (x2 ? 1 : 0), (r3?.edgeCount ?? 0) + l2.edges.length + (x2 ? 1 : 0));
    const {
      nodes: y2,
      edges: b4
    } = this.frame;
    const ids = this.frame.nodeIds = r3 ? r3.nodeIds.slice(0, r3.nodeCount) : [];
    const links = this.frame.edgeLinks = r3 ? r3.edgeLinks.slice(0, r3.edgeCount) : [];
    let S2 = r3?.nodeCount ?? 0, I3 = r3?.edgeCount ?? 0;
    r3 && (y2.set(r3.nodes.subarray(0, S2 * a)), b4.set(r3.edges.subarray(0, I3 * i)));
    const k3 = (A4, E4, O4, R2, T3, w3, _2 = -1) => {
      const L2 = S2++ * a;
      return y2[L2] = A4 + c3, y2[L2 + 1] = E4 + d4, y2[L2 + 2] = O4, y2[L2 + 3] = R2, y2.set(T3, L2 + 4), y2[L2 + 7] = w3, y2[L2 + 8] = y2[L2 + 9] = 0, y2[L2 + 10] = t3, y2[L2 + 11] = s3, y2[L2 + c] = _2, y2[L2 + _] = 0, y2[L2 + d] = 0, L2;
    }, F3 = (A4, E4, O4, R2, T3 = p2.relatedWidth) => {
      const w3 = I3++ * i;
      b4[w3] = A4.x + c3, b4[w3 + 1] = A4.y + d4, b4[w3 + 2] = E4.x + c3, b4[w3 + 3] = E4.y + d4, b4[w3 + 4] = b4[w3 + 5] = T3, b4[w3 + 6] = b4[w3 + 7] = 0, b4.set(O4, w3 + 8), b4[w3 + 11] = R2, b4.set(O4, w3 + 12), b4[w3 + 15] = R2, b4[w3 + 16] = b4[w3 + 17] = 0, b4[w3 + 18] = t3, b4[w3 + 19] = s3;
    };
    for (const [A4, [E4, O4]] of l2.edges.entries()) {
      if (m2) break;
      const R2 = E4 === l2.center && l2.tags.includes(O4), T3 = R2 ? x2 : f3.get(E4), w3 = f3.get(O4);
      if (!T3 || !w3) continue;
      const _2 = n2.edges[A4].alpha, L2 = R2 ? 1 : Math.max(M2, _2), j2 = Math.min(T3.alpha, w3.alpha), B3 = R2 ? 0.7 : p2.relatedIdleAlpha, q2 = j2 * (B3 + (Math.max(B3, p2.relatedHoverAlpha) - B3) * _2) * L2;
      links[I3] = [R2 ? "@junction" : this.#t[E4].id, this.#t[O4].id, 0, 1];
      if (F3(T3, w3, l2.kind === "update" ? p2.ink : p2.related, q2, R2 ? 0.75 : p2.relatedWidth), !g4 || R2) continue;
      const $2 = E4 === n2.hovered || O4 === n2.hovered, z2 = (h4 * vs + ks(this.#c(E4), this.#c(O4))) % 1;
      k3(T3.x + (w3.x - T3.x) * z2, T3.y + (w3.y - T3.y) * z2, $2 ? 1.1 : 0.75, t.circle, $2 ? p2.hover : p2.tetherStart, j2 * (0.72 + 0.28 * _2) * L2 * ($2 ? p2.hoverAlpha : 1));
    }
    if (x2) {
      const A4 = f3.get(l2.center);
      links[I3] = [this.#t[l2.center].id, "@junction", 0, 1];
      F3(A4, x2, p2.ink, Math.min(A4.alpha, x2.alpha) * 0.25);
      ids[k3(x2.x, x2.y, Ss, t.square, p2.ink, x2.alpha) / a] = "@junction";
    }
    this.#e.length = 0;
    let C2;
    for (const [A4, E4] of f3) {
      const O4 = A4 === l2.center, R2 = l2.parents.includes(A4), T3 = l2.tags.includes(A4), w3 = this.#t[A4], _2 = w3.role !== "section" && w3.role !== "update";
      if (m2 && !_2) continue;
      const L2 = A4 === n2.hovered, j2 = m2 ? 0 : n2.nodeFocus(l2, A4), B3 = T3 ? ws : R2 ? 6 : e3.radius(A4), q2 = T3 ? t.circle : O4 || R2 ? t.ring : t[w3.shape], $2 = O4 ? -1 : this.#o[A4], z2 = k3(E4.x, E4.y, B3, q2, O4 ? p2.ink : this.#i(A4), E4.alpha * (O4 && l2.kind === "update" ? 0 : T3 || R2 ? 1 : Math.max(M2, j2)), $2);
      ids[z2 / a] = w3.id;
      if (L(y2, z2, j2, p2.hover, Math.max(j2 * E4.alpha, p2.imageStrokeAlpha * y2[z2 + 7])), !O4 && D(q2) && H(y2, z2, n2.ring(A4)), m2) continue;
      const tt2 = O4 || R2 || u3.titled || w3.role !== "update", st = n2.labels.get(A4)?.alpha ?? 0, K2 = n2.ring(A4), gt = E4.alpha * (O4 || R2 || T3 ? 1 : tt2 ? Math.max(M2, j2, K2) : Math.max(st, K2));
      if (gt < 0.01) continue;
      const D4 = this.#s.get(A4) ?? {
        ...Is,
        id: w3.id
      };
      this.#s.set(A4, D4), D4.x = E4.x + c3, D4.y = E4.y + d4, D4.radius = Math.max(B3, y2[z2 + 2]), D4.alpha = gt, D4.interactive = E4.alpha >= 0.8 && (tt2 || L2 || st >= 0.8), D4.side = e3.labelSide(A4), D4.maxWidth = u3.targets.get(A4)?.labelWidth, D4.detail = true, D4.caption = T3, D4.emphasized = !O4 && q2 !== t.square && (L2 || !tt2 && K2 > 0 && K2 >= st - 1e-3), L2 ? C2 = D4 : this.#e.push(D4);
    }
    return C2 && this.#e.unshift(C2), this.frame.nodeCount = S2, this.frame.edgeCount = I3, this.labelFrame.labels = this.#e, Object.assign(this.labelFrame.bounds, i3), this.frame;
  }
  #h(t3, s3) {
    this.frame.nodes.length < t3 * a && (this.frame.nodes = new Float32Array(t3 * a * 2)), this.frame.edges.length < s3 * i && (this.frame.edges = new Float32Array(s3 * i * 2));
  }
  #c(t3) {
    return this.#t[t3].id;
  }
  #i(t3) {
    const s3 = this.#t[t3];
    return s3.role === "section" ? this.#n.section : s3.role !== "update" ? this.#n.ink : s3.prominence === "featured" ? this.#n.featured : this.#n.update;
  }
};
var Is = {
  id: "",
  x: 0,
  y: 0,
  radius: 0,
  alpha: 0,
  interactive: false
};
function ks(a4, t3) {
  let s3 = 2166136261;
  for (const i3 of `${a4}\0${t3}`) s3 = Math.imul(s3 ^ i3.charCodeAt(0), 16777619);
  return (s3 >>> 0) / 4294967295;
}
var ht = 4;
var As2 = 4;
var Os2 = 0.5;
var vt = 0.05;
var Gt2 = class {
  offsets;
  sides = /* @__PURE__ */ new Map();
  #t = /* @__PURE__ */ new Map();
  #o = 0;
  constructor(t3) {
    this.offsets = new Float32Array(t3 * 2);
  }
  step(t3) {
    const {
      members: s3,
      positions: i3,
      bounds: e3,
      dt: n2,
      reduced: h4
    } = t3;
    this.#o += n2;
    const o2 = h4 ? 1 : 1 - Math.exp(-12 * n2), r3 = s3[0] ?? -1, l2 = new Set(s3), u3 = s3.map((c3, d4) => ({
      index: c3,
      slot: d4,
      x: i3[c3 * k] + this.offsets[c3 * 2],
      y: i3[c3 * k + 1] + this.offsets[c3 * 2 + 1],
      fixed: c3 === r3,
      size: t3.size(c3),
      radius: t3.radius(c3)
    }));
    for (const c3 of u3) {
      if (this.#t.delete(c3.index), !c3.size) continue;
      const d4 = this.sides.get(c3.index);
      d4 ? c3.fixed && this.sides.set(c3.index, this.#e(c3, d4, e3)) : this.sides.set(c3.index, c3 === u3[0] && t3.anchorSide ? t3.anchorSide : this.#n(c3, u3[0], e3));
    }
    const f3 = u3.filter((c3) => c3.size && this.sides.has(c3.index));
    for (let c3 = 0; c3 < (t3.still ? 0 : As2); c3++) {
      for (const d4 of f3)
        for (const m2 of u3) m2 === d4 || m2.slot < d4.slot && m2.size || (m2.slot < d4.slot ? this.#c(m2, d4, e3) : this.#c(d4, m2, e3));
      for (const d4 of u3) this.#a(d4, e3);
    }
    let p2 = false;
    for (const c3 of u3) {
      if (c3.fixed) continue;
      const d4 = c3.index * 2, m2 = c3.x - i3[c3.index * k] - this.offsets[d4], x2 = c3.y - i3[c3.index * k + 1] - this.offsets[d4 + 1];
      this.offsets[d4] += m2 * o2, this.offsets[d4 + 1] += x2 * o2, p2 ||= Math.hypot(m2, x2) * (1 - o2) > vt;
    }
    for (let c3 = 0; c3 < this.offsets.length / 2; c3++) {
      if (l2.has(c3)) continue;
      const d4 = c3 * 2;
      (this.offsets[d4] || this.offsets[d4 + 1]) && (this.offsets[d4] -= this.offsets[d4] * o2, this.offsets[d4 + 1] -= this.offsets[d4 + 1] * o2, Math.hypot(this.offsets[d4], this.offsets[d4 + 1]) < vt ? this.offsets[d4] = this.offsets[d4 + 1] = 0 : p2 = true);
    }
    for (const c3 of this.sides.keys()) {
      if (l2.has(c3)) continue;
      const d4 = this.#t.get(c3);
      d4 === void 0 ? this.#t.set(c3, this.#o) : this.#o - d4 >= Os2 && (this.sides.delete(c3), this.#t.delete(c3));
    }
    return p2 || this.#t.size > 0;
  }
  apply(t3) {
    for (let s3 = 0; s3 < this.offsets.length / 2; s3++) t3[s3 * k] += this.offsets[s3 * 2], t3[s3 * k + 1] += this.offsets[s3 * 2 + 1];
  }
  #n(t3, s3, i3) {
    const e3 = t3 === s3 ? t3.x > i3.left + i3.width / 2 ? "left" : "right" : t3.x < s3.x ? "left" : "right";
    return this.#e(t3, e3, i3);
  }
  #e(t3, s3, i3) {
    const {
      size: e3,
      radius: n2
    } = t3;
    if (!e3 || s3 === "above") return s3;
    const h4 = (r3) => r3 === "right" ? t3.x + n2 + e3.width <= i3.left + i3.width - G2 : t3.x - n2 - e3.width >= i3.left + G2, o2 = s3 === "left" ? "right" : "left";
    return !h4(s3) && h4(o2) ? o2 : s3;
  }
  #s(t3, s3) {
    const i3 = this.sides.get(t3.index);
    if (!(!t3.size || !i3)) return Es(g2(t3.x, t3.y, t3.radius, i3, t3.size, s3));
  }
  #h(t3) {
    const {
      radius: s3
    } = t3;
    return {
      left: t3.x - s3,
      top: t3.y - s3,
      right: t3.x + s3,
      bottom: t3.y + s3
    };
  }
  #c(t3, s3, i3) {
    if (t3.fixed && s3.fixed) return;
    const e3 = this.#s(t3, i3), n2 = this.#s(s3, i3);
    e3 && n2 && this.#i(t3, s3, e3, n2, i3) || e3 && this.#i(t3, s3, e3, this.#h(s3), i3) || n2 && this.#i(t3, s3, this.#h(t3), n2, i3);
  }
  #i(t3, s3, i3, e3, n2) {
    const h4 = Math.min(i3.right, e3.right) - Math.max(i3.left, e3.left) + ht, o2 = Math.min(i3.bottom, e3.bottom) - Math.max(i3.top, e3.top) + ht;
    if (h4 <= 0 || o2 <= 0) return false;
    const r3 = o2 <= h4, l2 = t3.fixed ? 0 : s3.fixed ? 1 : 0.5, u3 = 1 - l2, f3 = (d4, m2) => this.#l(t3, -d4 * m2 * l2, r3, n2) || this.#l(s3, d4 * m2 * u3, r3, n2);
    let p2 = r3 ? Math.sign(e3.top + e3.bottom - i3.top - i3.bottom) || 1 : Math.sign(e3.left + e3.right - i3.left - i3.right) || 1, c3 = r3 ? o2 : h4;
    if (f3(p2, c3)) {
      const d4 = -p2, m2 = (r3 ? d4 > 0 ? i3.bottom - e3.top : e3.bottom - i3.top : d4 > 0 ? i3.right - e3.left : e3.right - i3.left) + ht;
      f3(d4, m2) || (p2 = d4, c3 = m2);
    }
    return r3 ? (t3.y -= p2 * c3 * l2, s3.y += p2 * c3 * u3) : (t3.x -= p2 * c3 * l2, s3.x += p2 * c3 * u3), true;
  }
  #l(t3, s3, i3, e3) {
    const n2 = this.sides.get(t3.index);
    if (!s3 || !t3.size || !n2) return false;
    const h4 = g2(t3.x + (i3 ? 0 : s3), t3.y + (i3 ? s3 : 0), t3.radius, n2, t3.size);
    return i3 ? s3 < 0 ? h4.top < e3.top + G2 : h4.top + h4.height > e3.top + e3.height - G2 : s3 < 0 ? h4.left < e3.left + G2 : h4.left + h4.width > e3.left + e3.width - G2;
  }
  #a(t3, s3) {
    const {
      size: i3,
      radius: e3
    } = t3, n2 = this.sides.get(t3.index);
    if (t3.fixed || !i3 || !n2) return;
    const h4 = g2(t3.x, t3.y, e3, n2, i3), o2 = g2(t3.x, t3.y, e3, n2, i3, s3);
    t3.x += o2.left - h4.left, t3.y += o2.top - h4.top;
  }
};
function Es(a4) {
  return {
    left: a4.left,
    top: a4.top,
    right: a4.left + a4.width,
    bottom: a4.top + a4.height
  };
}
var rt = [
  [0.82],
  [0.82, 0.58],
  [0.82, 0.48, 0.65]
];
var Ts = 12;
var wt = {
  trunkReach: 0,
  rootRepel: 0,
  sectionSpace: 0
};
var Ls2 = 0.5;
var St = 12;
var It2 = 0.7;
function Rs(a4) {
  const t3 = Math.min(1, Math.max(0, a4 * 2 - 1));
  return t3 * t3 * (3 - 2 * t3);
}
var kt = () => {
};
var At = "explore-cluster:tags";
function Fs(a4, t3) {
  const s3 = a4[t3.center], i3 = [], e3 = [], n2 = [], h4 = (l2, u3) => {
    i3.push(l2), e3.push(u3), l2.primarySectionId && n2.push({
      source: l2.primarySectionId,
      target: l2.id,
      type: "contains"
    });
  };
  i3.push({
    ...at(s3, void 0),
    shape: "ring"
  }), delete i3[0].thumbnailUrl, e3.push(t3.center);
  for (const l2 of [...t3.parents, ...t3.around]) h4(at(a4[l2], s3.id), l2);
  let o2 = -1;
  const r3 = /* @__PURE__ */ new Set();
  if (t3.tags.length > 0) {
    o2 = i3.length, r3.add(o2), h4({
      id: At,
      role: "section",
      label: "",
      handle: "",
      prominence: "normal",
      shape: "square",
      primarySectionId: s3.id
    }, a4.length);
    for (const l2 of t3.tags) r3.add(i3.length), h4(at(a4[l2], At), l2);
  }
  return {
    tagHub: o2,
    resting: Uint8Array.from(i3, (l2, u3) => r3.has(u3) ? 0 : 1),
    data: {
      nodes: i3,
      edges: n2,
      relatedById: {},
      hubIds: s3.role === "section" ? [] : [s3.id]
    },
    labelIndex: Int32Array.from(e3)
  };
}
function Ds2(a4, t3) {
  const s3 = rt[Math.min(rt.length, Math.ceil(t3.length / Ts)) - 1] ?? rt[0], i3 = new Float32Array(a4);
  for (const [e3, n2] of t3.entries()) i3[n2] = s3[e3 % s3.length];
  return i3;
}
function at(a4, t3) {
  const s3 = a4.role === "section";
  return {
    id: a4.id,
    role: s3 ? "section" : "update",
    label: a4.label,
    handle: a4.handle,
    prominence: a4.prominence,
    shape: s3 || a4.role === "update" ? a4.shape : "circle",
    ...a4.thumbnailUrl && {
      thumbnailUrl: a4.thumbnailUrl
    },
    ..."weight" in a4 && a4.weight !== void 0 && {
      weight: a4.weight
    },
    ...t3 && {
      primarySectionId: t3
    }
  };
}
var _s = class {
  simulation;
  relations;
  spread;
  glow;
  flow;
  #t;
  #o;
  #n = /* @__PURE__ */ new Map();
  #e;
  #s;
  #h;
  #c;
  #i;
  #l;
  #a;
  #w;
  #L = 0;
  #u = 0;
  #f = 0;
  #A;
  #O;
  #E = 0;
  #S;
  #P;
  constructor(t3) {
    const {
      data: s3,
      labelIndex: i3,
      tagHub: e3,
      resting: n2
    } = Fs(t3.nodes, t3.scene);
    this.#o = i3;
    for (const [l2, u3] of i3.entries()) this.#n.set(u3, l2);
    this.#l = t3.labelSize, this.#a = n2, this.#w = t3.viewport, this.#A = t3.mixFrom ?? 0, this.#O = t3.opens ?? false, this.simulation = new bt(s3, t3.viewport), this.simulation.pinned = 0, this.simulation.configure({
      ...t3.motion,
      ...wt
    });
    const h4 = Ds2(s3.nodes.length, (this.simulation.children[0] ?? []).filter((l2) => l2 !== e3));
    for (e3 >= 0 && (h4[e3] = Ls2), this.simulation.rings = h4; !this.simulation.warm(Number.POSITIVE_INFINITY); ) ;
    this.relations = new To(s3), Object.assign(this.relations.settings, t3.relations), this.spread = new Gt2(s3.nodes.length), this.glow = new Mt(s3.nodes.map(({
      id: l2
    }) => l2)), Object.assign(this.glow.settings, t3.glow), this.#t = new wo(s3, this.simulation.radius, this.simulation.children, this.simulation.rootIndex, t3.style, t3.images), this.#t.scatterInks(s3.nodes.map(({
      id: l2
    }) => l2), t3.greenCenter), this.#t.persistent = {
      anchor: 0,
      held: Array.from({
        length: t3.scene.parents.length
      }, (l2, u3) => u3 + 1),
      holding: 0,
      resting: n2,
      fill: true
    }, this.flow = new F(this.#t.links.map((l2) => `${l2.from}:${l2.to}`)), Object.assign(this.flow.settings, t3.flow);
    const o2 = this.simulation.rootIndex;
    this.#s = {
      positions: new Float32Array((o2 + 1) * k),
      reveal: new Float32Array(o2 + 1),
      scale: new Float32Array(o2 + 1).fill(1),
      rootScale: 0
    }, this.#h = new Float32Array(o2 * 2), this.#c = new Uint8Array(o2);
    const r3 = t3.start(t3.scene.center) ?? {
      x: 0,
      y: 0
    };
    for (let l2 = 0; l2 < o2; l2++) {
      const u3 = i3[l2], f3 = u3 < t3.nodes.length ? t3.start(u3) : void 0;
      this.#c[l2] = f3 ? 1 : 0, this.#h[l2 * 2] = (f3 ?? r3).x, this.#h[l2 * 2 + 1] = (f3 ?? r3).y;
    }
    this.#i = Array.from({
      length: o2
    }, (l2, u3) => u3), this.#e = {
      nodes: this.relations.nodes,
      labels: this.relations.labels,
      rings: this.relations.rings,
      sectionRings: this.relations.sectionRings,
      glow: this.glow.values,
      focus: 0,
      hovered: -1,
      connections: this.relations.connections,
      sides: this.spread.sides
    };
  }
  get labelFrame() {
    return this.#t.labelFrame;
  }
  greenAt(index) {
    const slot = this.#n.get(index);
    return slot === undefined ? undefined : this.#t.isGreen(slot);
  }
  get mix() {
    return this.#f;
  }
  get arrived() {
    return this.#u;
  }
  get left() {
    return this.#S !== void 0 && this.#S.progress >= 1;
  }
  leave(t3) {
    this.#S || (this.endDrag(true), this.hover(-1), this.setPointer(null), this.#S = {
      home: t3,
      from: this.#f,
      elapsed: 0,
      progress: 0
    });
  }
  drawnAt(t3) {
    const s3 = this.#n.get(t3);
    if (s3 !== void 0) return {
      x: this.#s.positions[s3 * k],
      y: this.#s.positions[s3 * k + 1]
    };
  }
  configure(t3) {
    if (t3.motion && Object.keys(t3.motion).length > 0)
      for (this.simulation.configure({
        ...t3.motion,
        ...wt
      }); !this.simulation.warm(Number.POSITIVE_INFINITY); ) ;
    Object.assign(this.relations.settings, t3.relations), Object.assign(this.glow.settings, t3.glow), Object.assign(this.flow.settings, t3.flow);
  }
  resize(t3) {
    this.#w = t3, this.simulation.resize(t3.width, t3.height);
  }
  hover(t3) {
    const s3 = t3 < 0 ? -1 : this.#n.get(t3) ?? -1;
    this.relations.hover(s3, this.simulation.time), this.#e.hovered = s3, this.simulation.setHovered(s3 === this.simulation.pinned ? -1 : s3);
  }
  setPointer(t3) {
    this.simulation.setPointer(t3);
  }
  pick(t3, s3) {
    if (this.#S) return -1;
    const {
      positions: i3
    } = this.#s;
    let e3 = -1, n2 = Number.POSITIVE_INFINITY;
    for (let h4 = 0; h4 < this.simulation.rootIndex; h4++) {
      if (this.#s.reveal[h4] < 0.8) continue;
      const o2 = Math.hypot(t3 - i3[h4 * k], s3 - i3[h4 * k + 1]), r3 = h4 === 0 && this.#O ? St : Math.max(10, this.simulation.radius[h4]);
      o2 <= r3 && o2 < n2 && (n2 = o2, e3 = h4);
    }
    return e3 < 0 ? -1 : this.#o[e3];
  }
  get dragging() {
    const t3 = this.simulation.dragging;
    return t3 < 0 ? -1 : this.#o[t3];
  }
  beginDrag(t3, s3, i3, e3) {
    const n2 = this.#n.get(t3);
    n2 !== void 0 && n2 !== this.simulation.pinned && this.simulation.beginDrag(n2, s3, i3, e3);
  }
  dragTo(t3, s3, i3) {
    this.simulation.dragTo(t3, s3, i3);
  }
  endDrag(t3, s3) {
    this.simulation.endDrag(t3, s3);
  }
  step(t3, s3) {
    const i3 = Number.isFinite(t3) && t3 > 0 ? Math.min(t3, 0.05) : 0;
    this.#E += i3, this.#L += i3;
    const e3 = s3 ? 1 : Math.min(1, this.#L / It2);
    this.#u = 1 - (1 - e3) ** 3;
    let n2 = 1;
    const h4 = this.#S;
    h4 ? (h4.elapsed += i3, h4.progress = s3 ? 1 : Math.min(1, h4.elapsed / It2), n2 = (1 - h4.progress) ** 3, this.#f = h4.from * n2) : this.#f = this.#A + (1 - this.#A) * this.#u, this.simulation.step(t3);
    const o2 = this.relations.step(s3, this.simulation.positions, this.simulation.time);
    if (this.#e.focus = this.relations.focus, this.#O) {
      const g4 = this.relations.rings[0] ?? 0, y2 = g4 * g4 * (3 - 2 * g4);
      this.#s.scale[0] = 1 + (St / Math.max(1e-3, this.simulation.radius[0]) - 1) * y2;
    }
    const {
      positions: r3,
      reveal: l2
    } = this.#s, u3 = this.simulation.positions, f3 = this.simulation.rootIndex, p2 = h4?.home(this.#o[0]);
    for (let g4 = 0; g4 < f3; g4++) {
      const y2 = g4 * k;
      let b4 = this.#h[g4 * 2] + (u3[y2] - this.#h[g4 * 2]) * this.#u, S2 = this.#h[g4 * 2 + 1] + (u3[y2 + 1] - this.#h[g4 * 2 + 1]) * this.#u, I3 = g4 === 0 ? this.#f : this.#c[g4] ? 1 : this.#u;
      if (h4) {
        const k3 = h4.home(this.#o[g4]) ?? (this.#c[g4] ? void 0 : p2);
        k3 && (b4 = k3.x + (b4 - k3.x) * n2, S2 = k3.y + (S2 - k3.y) * n2), g4 > 0 && (!k3 || !this.#c[g4]) && (I3 *= n2);
      }
      r3[y2] = b4, r3[y2 + 1] = S2, r3[y2 + 2] = u3[y2 + 2], l2[g4] = I3;
    }
    r3.set(u3.subarray(f3 * k, (f3 + 1) * k), f3 * k);
    const c3 = this.#e.hovered, {
      sectionRings: d4
    } = this.#e, m2 = this.spread.step({
      members: this.#i,
      anchorSide: "above",
      still: true,
      positions: r3,
      size: (g4) => this.#a[g4] || g4 === c3 || (d4[g4] ?? 0) > 0 ? this.#l(this.#o[g4]) : void 0,
      radius: (g4) => this.simulation.radius[g4] * Math.max(0, this.#s.scale[g4]),
      bounds: {
        left: -this.#w.width / 2,
        top: -this.#w.height / 2,
        width: this.#w.width,
        height: this.#w.height
      },
      dt: i3,
      reduced: s3
    }), x2 = this.glow.step({
      pointer: this.simulation.pointer,
      positions: r3,
      radius: this.simulation.settings.repelRadius * this.simulation.unit,
      now: this.#E,
      dt: i3,
      reduced: s3
    }), M2 = !s3 && (this.simulation.settings.orbitOn || this.simulation.settings.driftOn || this.flow.settings.flowOn);
    return e3 < 1 || h4 !== void 0 && h4.progress < 1 || o2 || m2 || x2 || this.simulation.hoverEasing || M2;
  }
  build(t3, s3, i3, e3) {
    return this.#t.persistent.holding = this.#f, this.#t.build(t3, s3, this.#s, this.#e, e3 ? [] : this.flow.step(this.simulation.time), Rs(this.#f), i3, {
      fade: this.#f,
      labelSide: kt
    });
  }
  buildUnder(t3, s3, i3, e3, n2) {
    const h4 = this.#s, o2 = this.#P ??= {
      positions: new Float32Array(h4.positions.length),
      reveal: new Float32Array(h4.reveal.length),
      scale: new Float32Array(h4.scale.length),
      rootScale: 0
    };
    o2.positions.set(h4.positions), o2.scale.set(h4.scale);
    for (let r3 = 0; r3 < this.simulation.rootIndex; r3++) {
      o2.reveal[r3] = h4.reveal[r3] * e3;
      const l2 = n2.drawnAt(this.#o[r3]);
      l2 && (o2.positions[r3 * k] = l2.x, o2.positions[r3 * k + 1] = l2.y);
    }
    return this.#t.build(t3, s3, o2, this.#e, [], 0, i3, {
      fade: e3,
      labelSide: kt
    });
  }
};
var J = () => ({
  alpha: 0,
  alphaFrom: 0,
  alphaTarget: 0,
  alphaStartedAt: 0
});
var Ns = class {
  hovered = -1;
  focus = J();
  edges = [];
  labels = /* @__PURE__ */ new Map();
  rings = /* @__PURE__ */ new Map();
  #t = -1;
  #o = 0;
  #n = -1;
  #e = [];
  #s;
  constructor(t3) {
    this.#s = t3;
  }
  reset(t3) {
    this.hovered = this.#t = this.#n = -1, Object.assign(this.focus, J()), this.edges = (t3?.edges ?? []).map(J), this.labels.clear(), this.rings.clear(), this.#e = [];
  }
  ring(t3) {
    return this.rings.get(t3)?.alpha ?? 0;
  }
  hover(t3, s3) {
    this.hovered = t3, t3 !== this.#t && (this.#t = t3, this.#o = s3, this.#n = -1, this.#e = []);
  }
  nodeFocus(t3, s3) {
    if (s3 === this.hovered) return 1;
    let i3 = 0;
    for (const [e3, [n2, h4]] of t3.edges.entries()) (n2 === s3 || h4 === s3) && (i3 = Math.max(i3, this.edges[e3].alpha));
    return i3;
  }
  step(t3, s3, i3, e3, n2, h4) {
    const o2 = this.#t >= 0 && this.#t !== this.#n;
    o2 && i3 - this.#o >= this.#s.hoverIntentDelay && this.#h(t3, s3, this.#t, n2);
    const r3 = e3 ? 0 : this.#s.hoverFadeDuration;
    let l2 = o2;
    l2 = zt(this.focus, this.#n >= 0 ? 1 : 0, i3, r3) || l2, l2 = Vn(this.rings, this.hovered, i3, r3) || l2;
    for (const [f3, [p2, c3]] of t3.edges.entries()) {
      const d4 = p2 === this.#n || c3 === this.#n;
      l2 = zt(this.edges[f3], d4 ? 1 : 0, i3, r3) || l2;
    }
    const u3 = this.#e.slice(0, h4);
    for (const f3 of u3) this.labels.has(f3) || this.labels.set(f3, J());
    for (const [f3, p2] of this.labels) {
      const c3 = u3.includes(f3) ? 1 : 0;
      l2 = zt(p2, c3, i3, r3) || l2, p2.alpha === 0 && c3 === 0 && this.labels.delete(f3);
    }
    return l2;
  }
  #h(t3, s3, i3, e3) {
    this.#n = i3;
    const n2 = s3.get(i3), h4 = (r3) => {
      const l2 = s3.get(r3);
      return n2 && l2 ? Math.hypot(l2.x - n2.x, l2.y - n2.y) : 0;
    }, o2 = /* @__PURE__ */ new Set();
    for (const [r3, l2] of t3.edges) r3 === i3 && o2.add(l2), l2 === i3 && o2.add(r3);
    this.#e = [...o2].filter((r3) => r3 !== i3 && e3(r3)).sort((r3, l2) => h4(r3) - h4(l2)).slice(0, this.#s.relatedMax);
  }
};
function Cs2(a4, t3, s3, i3) {
  const e3 = a4[t3]?.role === "update", n2 = s3.filter((r3) => e3 && a4[r3]?.role === "section" && i3.some(([l2, u3]) => l2 === r3 && u3 === t3)), h4 = {
    persona: 0,
    outcome: 1,
    theme: 2,
    product: 3
  }, o2 = s3.filter((r3) => e3 && a4[r3].role in h4).sort((r3, l2) => h4[a4[r3].role] - h4[a4[l2].role]);
  return {
    kind: a4[t3].role,
    center: t3,
    parents: n2,
    tags: o2,
    around: s3.filter((r3) => !n2.includes(r3) && !o2.includes(r3)),
    edges: i3
  };
}
function Hs2(a4, t3, s3, i3) {
  const e3 = /* @__PURE__ */ new Map([
    [a4.center, {
      x: 0,
      y: 0,
      scale: 1,
      labelSide: "center",
      labelWidth: Math.min(260, s3 * 0.3)
    }]
  ]), n2 = Math.min(220, (s3 - 48) / Math.max(1, a4.parents.length));
  for (const [g4, y2] of a4.parents.entries()) e3.set(y2, {
    x: (g4 - (a4.parents.length - 1) / 2) * n2,
    y: -i3 * 0.38,
    scale: 1,
    labelSide: "above",
    labelWidth: n2 - 24
  });
  const h4 = s3 >= 700 ? 2 : 1, o2 = -s3 / 2 + 24, r3 = -Math.min(144, s3 * 0.2), l2 = Math.max(70, Math.min(180, (r3 - o2 - (h4 === 2 ? 80 : 12)) / h4)), u3 = [];
  for (let g4 = 0; g4 < Math.ceil(a4.tags.length / h4); g4++) {
    const y2 = Math.max(...a4.tags.slice(g4 * h4, (g4 + 1) * h4).map((b4) => t3[b4].length));
    u3.push((1 + Math.ceil(y2 * 7.2 / l2)) * 16 + 16);
  }
  const f3 = u3.reduce((g4, y2) => g4 + y2, 0), p2 = Math.max(12, Math.min(32, (i3 * 0.6 - f3) / Math.max(1, u3.length - 1))), c3 = f3 + p2 * Math.max(0, u3.length - 1);
  let d4 = -c3 / 2;
  for (const [g4, y2] of u3.entries()) {
    for (let b4 = 0; b4 < h4; b4++) {
      const S2 = a4.tags[g4 * h4 + b4];
      S2 !== void 0 && e3.set(S2, {
        x: b4 === 0 ? o2 : r3 - l2 - 10,
        y: d4 + y2 / 2,
        scale: 1,
        labelSide: "right",
        labelWidth: l2
      });
    }
    d4 += y2 + p2;
  }
  const m2 = Math.min(200, s3 * 0.22), x2 = Math.max(24, s3 / 2 - m2 - 32), M2 = Math.ceil(a4.around.length / P);
  for (let g4 = 0; g4 < M2; g4++) {
    const y2 = 1 - 0.35 * g4 / Math.max(1, M2 - 1), b4 = [];
    for (let I3 = 0; I3 < 360; I3++) {
      const k3 = -Math.PI / 2 + I3 * Math.PI / 180, F3 = Math.cos(k3) * x2 * y2, C2 = Math.sin(k3) * i3 * 0.44 * y2;
      a4.tags.length && F3 < -80 && Math.abs(C2) < c3 / 2 + 48 || a4.parents.length && C2 < -i3 * 0.25 && Math.abs(F3) < n2 * a4.parents.length / 2 + 32 || b4.push({
        x: F3,
        y: C2
      });
    }
    const S2 = a4.around.slice(g4 * P, (g4 + 1) * P);
    for (const [I3, k3] of S2.entries()) {
      const F3 = b4[Math.floor(I3 * b4.length / S2.length)];
      e3.set(k3, {
        ...F3,
        scale: 1,
        labelSide: F3.x < 0 ? "left" : "right",
        labelWidth: m2
      });
    }
  }
  return {
    targets: e3,
    titled: a4.around.length <= 10,
    ...a4.tags.length ? {
      junction: {
        x: (o2 + r3) / 2,
        y: 0
      }
    } : {}
  };
}
var Yt = 14;
var qt = 18;
var Us2 = 24;
var P = 14;
function lt(a4, t3, s3) {
  if (a4.labelWidth === void 0) return {
    left: a4.x - 8,
    top: a4.y - 8,
    width: 16,
    height: 16
  };
  const i3 = s3 ? qt : Yt, e3 = Math.min(3, Math.ceil(t3.length * i3 * 0.64 / a4.labelWidth) + 1);
  return {
    left: a4.labelSide === "left" ? a4.x - a4.labelWidth - 14 : a4.x - 8,
    top: a4.y - i3 / 2,
    width: a4.labelWidth + 22,
    height: Math.max(16, e3 * (i3 + 4))
  };
}
function Ps2(a4, t3, s3, i3) {
  if (a4.kind === "update") return Hs2(a4, t3, s3, i3);
  const e3 = [a4.center, ...a4.around], n2 = /* @__PURE__ */ new Map([
    [a4.center, {
      x: 0,
      y: 0
    }]
  ]);
  if (e3.length === 1) return {
    targets: /* @__PURE__ */ new Map([
      [a4.center, {
        x: 0,
        y: 0,
        scale: 1,
        labelSide: "right"
      }]
    ]),
    titled: false
  };
  const h4 = 170 + Math.sqrt(e3.length) * 32, o2 = Math.max(0.6, Math.min(1.6, s3 / Math.max(1, i3))), r3 = h4 * Math.sqrt(o2), l2 = h4 / Math.sqrt(o2), u3 = Math.ceil(a4.around.length / P);
  for (const [c3, d4] of a4.around.entries()) {
    const m2 = Math.floor(c3 / P), x2 = Math.min(P, a4.around.length - m2 * P), M2 = c3 % P, g4 = -Math.PI / 2 + M2 / x2 * Math.PI * 2 + m2 * 0.3, y2 = (m2 + 1) / u3;
    n2.set(d4, {
      x: Math.cos(g4) * r3 * y2,
      y: Math.sin(g4) * l2 * y2,
      labelSide: Math.cos(g4) < -0.1 ? "left" : "right"
    });
  }
  if (e3.length - 1 <= Us2 && s3 >= 250) {
    const c3 = p2(f3());
    if (c3.get(a4.center).scale >= 0.75) return {
      targets: c3,
      titled: true
    };
  }
  return {
    targets: p2(n2),
    titled: false
  };
  function f3() {
    const c3 = /* @__PURE__ */ new Map();
    for (const [d4, m2] of n2) {
      const x2 = d4 === a4.center, M2 = x2 ? qt : Yt;
      c3.set(d4, {
        ...m2,
        labelWidth: Math.min(x2 ? 280 : 220, Math.max(100, t3[d4].length * M2 * 0.64)),
        labelSide: m2.labelSide ?? (m2.x < 0 ? "left" : "right")
      });
    }
    for (let d4 = 0; d4 < 100; d4++) {
      let m2 = false;
      for (let x2 = 0; x2 < e3.length; x2++)
        for (let M2 = x2 + 1; M2 < e3.length; M2++) {
          const g4 = e3[x2], y2 = e3[M2], b4 = c3.get(g4), S2 = c3.get(y2), I3 = lt(b4, t3[g4], g4 === a4.center), k3 = lt(S2, t3[y2], y2 === a4.center), F3 = Math.min(I3.left + I3.width, k3.left + k3.width) - Math.max(I3.left, k3.left) + 16, C2 = Math.min(I3.top + I3.height, k3.top + k3.height) - Math.max(I3.top, k3.top) + 16;
          if (F3 <= 0 || C2 <= 0) continue;
          m2 = true;
          const A4 = I3.left + I3.width / 2 - k3.left - k3.width / 2, E4 = I3.top + I3.height / 2 - k3.top - k3.height / 2, O4 = Math.hypot(A4, E4), R2 = O4 ? A4 / O4 : 0, T3 = O4 ? E4 / O4 : 1, w3 = Math.min(F3 / Math.max(0.01, Math.abs(R2)), C2 / Math.max(0.01, Math.abs(T3))) + 1, _2 = g4 === a4.center ? 0 : y2 === a4.center ? 1 : 0.5;
          b4.x += R2 * w3 * _2, b4.y += T3 * w3 * _2, S2.x -= R2 * w3 * (1 - _2), S2.y -= T3 * w3 * (1 - _2);
        }
      if (!m2) break;
    }
    return c3;
  }
  function p2(c3) {
    let d4 = 0, m2 = 0;
    for (const [y2, b4] of c3) {
      const S2 = lt(b4, t3[y2], y2 === a4.center);
      d4 = Math.max(d4, Math.abs(S2.left), Math.abs(S2.left + S2.width)), m2 = Math.max(m2, Math.abs(S2.top), Math.abs(S2.top + S2.height));
    }
    const x2 = Math.min(32, s3 * 0.06, i3 * 0.06), M2 = Math.min(1.4, Math.max(1, s3 - x2 * 2) / Math.max(1, d4 * 2), Math.max(1, i3 - x2 * 2) / Math.max(1, m2 * 2)), g4 = /* @__PURE__ */ new Map();
    for (const [y2, b4] of c3) {
      const S2 = Math.min(b4.labelWidth ?? 220, s3 * 0.3), I3 = Math.max(0, s3 / 2 - x2 - S2 - 22);
      g4.set(y2, {
        x: Math.max(-I3, Math.min(I3, b4.x * M2)),
        y: b4.y * M2,
        scale: M2,
        labelSide: b4.labelSide ?? (b4.x < 0 ? "left" : "right"),
        labelWidth: S2
      });
    }
    return g4;
  }
}
var js2 = 0.7;
var zs2 = 4;
var Bs2 = class {
  scene;
  layout;
  poses = /* @__PURE__ */ new Map();
  junction;
  #t;
  #o = /* @__PURE__ */ new Map();
  #n = 0;
  #e = 0;
  #s;
  #h;
  #c;
  #i;
  #l = /* @__PURE__ */ new Map();
  constructor(t3, s3) {
    this.#h = t3, this.#c = s3;
  }
  get active() {
    return this.scene !== void 0;
  }
  get returning() {
    return this.#s !== void 0;
  }
  get arrived() {
    return this.returning ? this.#e : 0;
  }
  leave(t3) {
    this.endDrag(), this.#o = new Map([...this.poses].map(([s3, i3]) => [s3, {
      ...i3
    }])), this.#n = 0, this.#e = 0, this.#s = t3;
  }
  show(t3, s3, i3) {
    const e3 = /* @__PURE__ */ new Map();
    for (const n2 of [t3.center, ...t3.parents, ...t3.tags, ...t3.around]) e3.set(n2, this.poses.get(n2) ?? {
      ...i3(n2),
      alpha: 0,
      scale: 1
    });
    this.scene = t3, this.#a(s3, e3);
  }
  relayout(t3) {
    this.#a(t3, new Map(this.poses));
  }
  get dragging() {
    return this.#i?.index ?? -1;
  }
  beginDrag(t3, s3, i3) {
    const e3 = this.poses.get(t3);
    !e3 || this.returning || (this.#i = {
      index: t3,
      offsetX: e3.x - s3,
      offsetY: e3.y - i3
    });
  }
  dragTo(t3, s3) {
    if (!this.#i) return;
    const {
      index: i3,
      offsetX: e3,
      offsetY: n2
    } = this.#i, h4 = {
      x: t3 + e3,
      y: s3 + n2
    };
    this.#l.set(i3, h4), Object.assign(this.poses.get(i3), h4);
  }
  endDrag() {
    this.#i = void 0;
  }
  clear() {
    this.endDrag(), this.#l.clear(), this.scene = void 0, this.layout = void 0, this.poses.clear(), this.junction = this.#t = void 0, this.#o.clear(), this.#s = void 0;
  }
  step(t3, s3) {
    const i3 = this.layout;
    if (!i3) return false;
    this.#n += t3;
    const e3 = s3 ? 1 : Math.min(1, this.#n / js2), n2 = this.#e = 1 - (1 - e3) ** 3, h4 = this.#s;
    if (h4 && e3 === 1) return this.clear(), false;
    for (const [o2, r3] of this.#o) {
      const l2 = h4 ? {
        ...h4(o2),
        scale: 1
      } : i3.targets.get(o2), u3 = this.poses.get(o2), f3 = h4 ? void 0 : this.#l.get(o2);
      u3.x = f3?.x ?? r3.x + (l2.x - r3.x) * n2, u3.y = f3?.y ?? r3.y + (l2.y - r3.y) * n2, u3.scale = r3.scale + (l2.scale - r3.scale) * n2, u3.alpha = r3.alpha + ((l2.alpha ?? 1) - r3.alpha) * n2;
    }
    if (this.junction && this.#t && i3.junction) {
      const o2 = this.#t;
      this.junction.x = o2.x + (i3.junction.x - o2.x) * n2, this.junction.y = o2.y + (i3.junction.y - o2.y) * n2, this.junction.alpha = o2.alpha + (1 - o2.alpha) * n2;
    }
    return h4 !== void 0 || e3 < 1;
  }
  radius(t3) {
    const s3 = this.poses.get(t3);
    return (t3 === this.scene?.center ? this.#h[this.#c] : t3 >= this.#c ? zs2 : this.#h[t3]) * Math.max(0.75, s3?.scale ?? 1);
  }
  pick(t3, s3) {
    if (this.returning) return -1;
    let i3 = -1, e3 = 1 / 0;
    for (const [n2, h4] of this.poses) {
      if (h4.alpha < 0.8) continue;
      const o2 = Math.hypot(t3 - h4.x, s3 - h4.y);
      o2 < Math.max(10, this.radius(n2) + 5) && o2 < e3 && (e3 = o2, i3 = n2);
    }
    return i3;
  }
  labelSide(t3) {
    const s3 = this.scene;
    return !s3 || !this.#l.has(t3) && !this.#l.has(s3.center) || !s3.around.includes(t3) ? this.layout?.targets.get(t3)?.labelSide : this.poses.get(t3).x < this.poses.get(s3.center).x ? "left" : "right";
  }
  #a(t3, s3) {
    this.endDrag(), this.#l.clear(), this.layout = t3, this.#t = t3.junction ? {
      ...this.junction ?? s3.get(this.scene.center)
    } : void 0, this.junction = this.#t ? {
      ...this.#t
    } : void 0, this.#o = s3, this.#n = 0, this.#s = void 0, this.poses.clear();
    for (const [i3, e3] of s3) this.poses.set(i3, {
      ...e3
    });
  }
};
var Ws2 = Math.PI / 180;
var $t = {
  introOn: true,
  introSeedIn: 0.25,
  introSeedFrom: 0,
  introDelay: 0,
  introStagger: 0.07,
  introTravel: 1.1,
  introHold: 0,
  introLeafDelay: 0.45,
  introLeafStagger: 0.025,
  introSwell: 0.7,
  introScale: 5.6,
  introScaleHold: 0.25,
  introScaleRelease: 1.75,
  introScalePow: 3,
  introScaleInOut: 0.2,
  introSpin: -180,
  introSpinDuration: 3,
  introLeafSpin: -67,
  introLeafSpinDuration: 3
};
function V2(a4) {
  return Math.max(0, Math.min(1, a4));
}
function introStemExtent(time, hold) {
  // Keep the native birth schedule. Give the tip a short acceleration before
  // its longer deceleration so it does not launch at maximum speed.
  if (hold <= 0) return 1 - (1+4*time)*(1-time)**4;
  // An explicitly configured hold retains the original staged reveal.
  if (hold >= 1) return time*.12;
  if (time < hold) return time/hold*.12;
  return .12+.88*(1-(1-(time-hold)/(1-hold))**5);
}
var Ys2 = class {
  birth;
  reveal;
  travel;
  extent;
  scale;
  positions;
  settings;
  rootScale = 0;
  done = false;
  #t = 0;
  #o = [];
  #n;
  #e;
  #s;
  #h;
  constructor(t3, s3 = {}) {
    this.settings = {
      ...$t,
      ...s3
    }, this.#h = t3.nodes.length, this.birth = new Float32Array(this.#h), this.reveal = new Float32Array(this.#h), this.travel = new Float32Array(this.#h), this.extent = new Float32Array(this.#h), this.scale = new Float32Array(this.#h), this.positions = new Float32Array((this.#h + 1) * k), this.#s = new Int32Array(this.#h).fill(this.#h);
    const i3 = new Map(t3.nodes.map((o2, r3) => [o2.id, r3])), e3 = new Set(t3.hubIds ?? []), n2 = t3.nodes.map((o2, r3) => ({
      node: o2,
      index: r3
    })).filter(({
      node: o2
    }) => o2.role === "section" || e3.has(o2.id)).sort((o2, r3) => o2.node.id.localeCompare(r3.node.id)).map(({
      index: o2
    }) => o2), h4 = /* @__PURE__ */ new Map();
    for (const o2 of n2) h4.set(o2, []);
    for (const [o2, r3] of t3.nodes.entries()) {
      if (r3.role === "section" || e3.has(r3.id)) continue;
      const l2 = i3.get(r3.primarySectionId ?? "");
      if (l2 === void 0 || t3.nodes[l2]?.role !== "section" && !e3.has(t3.nodes[l2].id)) throw new Error(`Graph update ${r3.id} is missing a primary section`);
      this.#s[o2] = l2, h4.get(l2)?.push(o2);
    }
    this.#n = n2, this.#e = h4, this.#c();
  }
  configure(t3) {
    Object.assign(this.settings, t3), this.#c();
  }
  #c() {
    const t3 = [], s3 = v(this.#n);
    for (const [i3, e3] of this.#n.entries()) {
      const n2 = this.settings.introDelay + s3[i3] * this.settings.introStagger;
      this.birth[e3] = n2, t3.push(e3);
      for (const [h4, o2] of (this.#e.get(e3) ?? []).entries()) t3.push(o2), this.birth[o2] = n2 + this.settings.introLeafDelay + h4 * this.settings.introLeafStagger;
    }
    this.#o = t3;
  }
  reset() {
    this.#t = 0, this.done = false, this.rootScale = 0, this.reveal.fill(0), this.travel.fill(0), this.extent.fill(0), this.scale.fill(0);
  }
  seed(t3) {
    const s3 = V2(this.settings.introSeedFrom / this.breath(0));
    return this.settings.introSeedIn > 0 ? s3 + (1 - s3) * (1 - (1 - V2(t3 / this.settings.introSeedIn)) ** 5) : 1;
  }
  spin(t3, s3, i3, e3) {
    return !i3 || e3 <= 0 ? 0 : i3 * Ws2 * (1 - V2((t3 - s3) / e3)) ** 5;
  }
  breath(t3) {
    const {
      introScale: s3,
      introScaleHold: i3,
      introScaleRelease: e3,
      introScalePow: n2,
      introScaleInOut: h4
    } = this.settings;
    if (s3 <= 1 || e3 <= 0) return 1;
    const o2 = V2((t3 - i3) / e3), r3 = 1 - (1 - o2) ** n2, l2 = o2 < 0.5 ? 2 ** (n2 - 1) * o2 ** n2 : 1 - (-2 * o2 + 2) ** n2 / 2;
    return s3 ** (1 - (r3 + (l2 - r3) * h4));
  }
  step(t3, s3, i3 = false) {
    this.#t += Math.max(0, t3);
    const e3 = this.done || i3 || !this.settings.introOn, n2 = e3 ? 1 : this.breath(this.#t);
    this.done = e3 || n2 === 1 && this.seed(this.#t) === 1 && this.#t >= Math.max(this.settings.introSpinDuration, this.settings.introLeafSpinDuration);
    const h4 = e3 ? 0 : this.spin(this.#t, 0, this.settings.introSpin, this.settings.introSpinDuration), o2 = e3 ? 0 : this.spin(this.#t, 0, this.settings.introLeafSpin, this.settings.introLeafSpinDuration), r3 = this.#h * k;
    this.positions[r3] = s3[r3] ?? 0, this.positions[r3 + 1] = s3[r3 + 1] ?? 0, this.positions[r3 + 2] = s3[r3 + 2] ?? 0;
    for (const f3 of this.#o) {
      const p2 = this.#s[f3], c3 = this.settings.introTravel * (p2 === this.#h ? 1 : 0.9), d4 = e3 || c3 <= 0 ? 1 : V2((this.#t - this.birth[f3]) / c3), m2 = introStemExtent(d4, this.settings.introHold), x2 = f3 * k, M2 = p2 * k, g4 = Math.atan2(s3[x2 + 1] - (s3[M2 + 1] ?? 0), s3[x2] - (s3[M2] ?? 0)) + (p2 === this.#h ? h4 : o2), y2 = Math.hypot(s3[x2] - (s3[M2] ?? 0), s3[x2 + 1] - (s3[M2 + 1] ?? 0)) * m2;
      this.positions[x2] = this.positions[M2] + Math.cos(g4) * y2, this.positions[x2 + 1] = this.positions[M2 + 1] + Math.sin(g4) * y2, this.positions[x2 + 2] = s3[x2 + 2] ?? 0, this.travel[f3] = d4, this.extent[f3] = m2, this.reveal[f3] = Math.min(1, d4 * 6), this.scale[f3] = this.reveal[f3] * (1 + Math.sin(Math.PI * d4) * this.settings.introSwell) * n2, this.done &&= d4 === 1;
    }
    const l2 = this.#t - this.settings.introDelay, u3 = e3 || l2 < 0 || l2 > 0.6 ? 1 : 1 + Math.sin(Math.PI * l2 / 0.6) * this.settings.introSwell * 0.6;
    this.rootScale = (e3 ? 1 : this.seed(this.#t)) * u3 * n2;
  }
};
var Vt = {
  pluckOn: true,
  pluckReach: 8,
  pluckStretch: 220,
  pluckRoundness: 0.3,
  pluckFollowRate: 6,
  pluckFollowDamping: 0.6,
  pluckWiggleRate: 3.1,
  pluckWiggleDamping: 0.15,
  pluckBrushOn: true,
  pluckBrush: 0.2,
  pluckBrushLimit: 14
};
var Y2 = 48;
var qs2 = 65;
var Ot = 0.06;
var Et = 0.94;
var Tt = 1 / 240;
var Lt = 0.05;
var Rt = (a4) => a4.animated && a4.alpha >= 0.5;
function Ft(a4, t3, s3, i3, e3, n2, h4) {
  const o2 = t3 ? Pe(t3.peak, t3.at, t3.peak) : 0, r3 = h4 + Math.abs(t3?.x ?? 0) * o2, l2 = h4 + Math.abs(t3?.y ?? 0) * o2;
  return e3 >= Math.min(a4.from.x, a4.point.x) - r3 && s3 <= Math.max(a4.from.x, a4.point.x) + r3 && n2 >= Math.min(a4.from.y, a4.point.y) - l2 && i3 <= Math.max(a4.from.y, a4.point.y) + l2;
}
function $s2(a4) {
  if (a4 >= 1) return Math.exp(-1);
  const t3 = Math.sqrt(1 - a4 * a4);
  return Math.exp(-a4 / t3 * Math.atan2(t3, a4));
}
var Vs2 = class {
  settings = {
    ...Vt
  };
  #t;
  #o;
  #n;
  #e = /* @__PURE__ */ new Map();
  #s;
  #h = {
    x: 0,
    y: 0
  };
  #c = {
    x: 0,
    y: 0
  };
  constructor(t3, s3, i3 = () => []) {
    this.#t = t3, this.#o = s3, this.#n = i3;
  }
  overCard(t3, s3) {
    for (const i3 of this.#n()) {
      const e3 = i3.left ?? i3.x, n2 = i3.top ?? i3.y;
      if (t3 >= e3 && t3 <= e3 + (i3.width ?? 0) && s3 >= n2 && s3 <= n2 + (i3.height ?? 0)) return true;
    }
    return false;
  }
  bend = (t3) => this.#e.get(t3);
  pick(t3, s3) {
    if (!this.settings.pluckOn || this.#o() || this.overCard(t3, s3)) return;
    let i3, e3 = this.settings.pluckReach;
    for (const n2 of this.#t()) {
      if (!Rt(n2)) continue;
      const h4 = this.#e.get(n2.id);
      if (!Ft(n2, h4, t3, s3, t3, s3, e3)) continue;
      const o2 = this.#c;
      o2.x = n2.from.x, o2.y = n2.from.y;
      for (let r3 = 1; r3 <= Y2; r3++) {
        const l2 = Nt(this.#h, n2.from, n2.point, n2.handle, r3 / Y2, h4), u3 = l2.x - o2.x, f3 = l2.y - o2.y, p2 = u3 * u3 + f3 * f3, c3 = p2 > 0 ? Math.max(0, Math.min(1, ((t3 - o2.x) * u3 + (s3 - o2.y) * f3) / p2)) : 0, d4 = Math.hypot(o2.x + u3 * c3 - t3, o2.y + f3 * c3 - s3), m2 = (r3 - 1 + c3) / Y2;
        d4 < e3 && m2 >= Ot && m2 <= Et && (e3 = d4, i3 = {
          id: n2.id,
          at: m2
        }), o2.x = l2.x, o2.y = l2.y;
      }
    }
    return i3;
  }
  grab(t3, s3) {
    const i3 = this.pick(t3, s3);
    if (!i3) return false;
    const e3 = this.#e.get(i3.id), n2 = e3 ? Pe(i3.at, e3.at, e3.peak) : 0, h4 = vo(i3.at, this.settings.pluckRoundness);
    return this.#e.set(i3.id, {
      at: i3.at,
      peak: e3?.peak ?? h4,
      peakTo: e3 ? h4 : void 0,
      x: (e3?.x ?? 0) * n2,
      y: (e3?.y ?? 0) * n2,
      vx: (e3?.vx ?? 0) * n2,
      vy: (e3?.vy ?? 0) * n2
    }), this.#s = {
      id: i3.id,
      x: t3,
      y: s3
    }, true;
  }
  drag(t3, s3) {
    this.#s && (this.#s.x = t3, this.#s.y = s3);
  }
  release() {
    this.#s = void 0;
  }
  brush(t3, s3, i3, e3) {
    const {
      pluckOn: n2,
      pluckBrushOn: h4,
      pluckBrush: o2,
      pluckBrushLimit: r3
    } = this.settings;
    if (!n2 || !h4 || o2 <= 0 || r3 <= 0 || this.#o() || t3.x === s3.x && t3.y === s3.y) return false;
    const {
      omega: l2,
      damping: u3
    } = this.#i(false), f3 = r3 * l2 / $s2(u3);
    let p2 = false;
    for (const c3 of this.#t()) {
      if (!Rt(c3) || this.#s?.id === c3.id) continue;
      let d4 = this.#e.get(c3.id);
      if (e3 - (d4?.brushed ?? -1 / 0) < qs2) continue;
      const m2 = this.#l(c3, t3, s3);
      if (!m2) continue;
      const {
        at: x2,
        nx: M2,
        ny: g4
      } = m2, y2 = ((s3.x - t3.x) * M2 + (s3.y - t3.y) * g4) / Math.max(i3, 8e-3), b4 = d4 ? Pe(x2, d4.at, d4.peak) : 1;
      if (!d4) {
        const F3 = Math.min(Et, Math.max(Ot, x2));
        d4 = {
          at: F3,
          peak: vo(F3, this.settings.pluckRoundness),
          x: 0,
          y: 0,
          vx: 0,
          vy: 0
        }, this.#e.set(c3.id, d4);
      }
      d4.brushed = e3;
      const S2 = d4.vx * M2 + d4.vy * g4, I3 = Math.max(f3, Math.abs(S2)), k3 = Math.max(-I3, Math.min(I3, S2 + y2 * o2 * b4));
      d4.vx += (k3 - S2) * M2, d4.vy += (k3 - S2) * g4, p2 = true;
    }
    return p2;
  }
  clear() {
    this.#e.clear(), this.#s = void 0;
  }
  step(t3) {
    if (this.#o()) return this.clear(), false;
    const s3 = this.#t();
    for (const [i3, e3] of this.#e) {
      const n2 = s3.find((c3) => c3.id === i3);
      if (!n2) {
        this.#e.delete(i3), this.#s?.id === i3 && (this.#s = void 0);
        continue;
      }
      this.#s?.id === i3 && (!n2.animated || !this.settings.pluckOn) && (this.#s = void 0);
      const h4 = this.#s?.id === i3 ? this.#s : void 0;
      let o2 = 0, r3 = 0;
      if (h4) {
        const c3 = Nt(this.#h, n2.from, n2.point, n2.handle, e3.at), d4 = h4.x - c3.x, m2 = h4.y - c3.y, x2 = Math.hypot(d4, m2), M2 = Math.max(1, this.settings.pluckStretch), g4 = x2 > 0 ? M2 * Math.tanh(x2 / M2) / x2 : 0;
        o2 = d4 * g4, r3 = m2 * g4;
      }
      if (e3.peakTo !== void 0) {
        const c3 = e3.peakTo - e3.peak;
        Math.abs(c3) < 1e-3 ? (e3.peak = e3.peakTo, e3.peakTo = void 0) : e3.peak += c3 * (1 - Math.exp(-12 * t3));
      }
      const {
        omega: l2,
        damping: u3
      } = this.#i(h4 !== void 0), f3 = l2 * l2, p2 = 2 * u3 * l2;
      for (let c3 = t3; c3 > 0; c3 -= Tt) {
        const d4 = Math.min(Tt, c3);
        e3.vx += (f3 * (o2 - e3.x) - p2 * e3.vx) * d4, e3.vy += (f3 * (r3 - e3.y) - p2 * e3.vy) * d4, e3.x += e3.vx * d4, e3.y += e3.vy * d4;
      }
      !h4 && Math.hypot(e3.x, e3.y) < Lt && Math.hypot(e3.vx, e3.vy) < Lt * 10 && this.#e.delete(i3);
    }
    return this.#e.size > 0;
  }
  #i(t3) {
    const {
      pluckFollowRate: s3,
      pluckFollowDamping: i3,
      pluckWiggleRate: e3,
      pluckWiggleDamping: n2
    } = this.settings;
    return {
      omega: 2 * Math.PI * Math.max(0.25, t3 ? s3 : e3),
      damping: Math.max(0.02, t3 ? i3 : n2)
    };
  }
  #l(t3, s3, i3) {
    const e3 = this.#e.get(t3.id);
    if (!Ft(t3, e3, Math.min(s3.x, i3.x), Math.min(s3.y, i3.y), Math.max(s3.x, i3.x), Math.max(s3.y, i3.y), 1)) return;
    const n2 = i3.x - s3.x, h4 = i3.y - s3.y, o2 = this.#c;
    o2.x = t3.from.x, o2.y = t3.from.y;
    for (let r3 = 1; r3 <= Y2; r3++) {
      const l2 = Nt(this.#h, t3.from, t3.point, t3.handle, r3 / Y2, e3), u3 = l2.x - o2.x, f3 = l2.y - o2.y, p2 = n2 * f3 - h4 * u3;
      if (Math.abs(p2) > 1e-9) {
        const c3 = o2.x - s3.x, d4 = o2.y - s3.y, m2 = (c3 * f3 - d4 * u3) / p2, x2 = (c3 * h4 - d4 * n2) / p2;
        if (m2 >= 0 && m2 <= 1 && x2 >= 0 && x2 <= 1 && !this.overCard(o2.x + u3 * x2, o2.y + f3 * x2)) {
          const M2 = Math.hypot(u3, f3);
          return {
            at: (r3 - 1 + x2) / Y2,
            nx: -f3 / M2,
            ny: u3 / M2
          };
        }
      }
      o2.x = l2.x, o2.y = l2.y;
    }
  }
};
var Ks2 = class {
  #t;
  #o;
  #n;
  #e;
  #s = true;
  constructor(t3, s3, i3, e3) {
    this.#t = t3, this.#o = i3, this.#n = e3, Zs2({
      nodes: s3.nodes,
      hubIds: s3.hubIds,
      state: t3.warmState,
      width: i3,
      height: e3
    }).catch(() => {
    }).then((n2) => {
      this.#e = n2, this.#s = false;
    });
  }
  get pending() {
    return this.#s;
  }
  fits(t3, s3) {
    return t3 === this.#o && s3 === this.#n;
  }
  apply() {
    const t3 = this.#e;
    this.#e = void 0, t3 && this.#t.warming && ft(this.#t.warmState, t3.from) && this.#t.restoreWarm(t3.to);
  }
};
function Zs2() {
  return Promise.resolve();
}
function ft(a4, t3) {
  if (Object.is(a4, t3)) return true;
  if (ArrayBuffer.isView(a4) && ArrayBuffer.isView(t3)) {
    const i3 = new Uint8Array(a4.buffer, a4.byteOffset, a4.byteLength), e3 = new Uint8Array(t3.buffer, t3.byteOffset, t3.byteLength);
    return a4.constructor === t3.constructor && i3.length === e3.length && i3.every((n2, h4) => n2 === e3[h4]);
  }
  if (a4 instanceof Map && t3 instanceof Map) return a4.size === t3.size && [...a4].every(([i3, e3]) => t3.has(i3) && ft(e3, t3.get(i3)));
  if (!Dt(a4) || !Dt(t3)) return false;
  const s3 = Object.keys(a4);
  return s3.length === Object.keys(t3).length && s3.every((i3) => i3 in t3 && ft(a4[i3], t3[i3]));
}
function Dt(a4) {
  return typeof a4 == "object" && a4 !== null;
}
var _t = 40;
var Js2 = 160;
function Qs2(a4) {
  const {
    sample: t3
  } = a4;
  return a4.reduced || a4.journey || a4.sectionId !== a4.firstSectionId || t3.label >= 1 ? 0 : 1 - r(a2(t3.scroll, _t, _t + Js2));
}
var ti = 0.35;
const ambientBloomDuration = 2.15;
var Nt2 = [];
var ei = [];
var Ct = 3;
var Ht2 = {
  in: 0.2,
  hold: 2.2,
  out: 0.4
};
var bi2 = class {
  simulation;
  intro;
  relations;
  spread;
  glow;
  flow;
  pluck = new Vs2(() => this.#$(), () => this.reducedMotion, () => this.#d?.anchors ?? ei);
  scene;
  pointerLayout;
  reducedMotion = false;
  #t;
  glyphLayers = false;
  heroGlyphs = true;
  sectionLabels = false;
  #o;
  get sectionSeats() {
    return this.#o;
  }
  set sectionSeats(t3) {
    if (t3 === this.#o) return;
    this.#o = t3;
    const {
      children: s3,
      rootIndex: i3
    } = this.simulation, e3 = /* @__PURE__ */ new Map();
    for (const n2 of s3[i3] ?? []) {
      const h4 = this.#u.nodes[n2];
      if (h4?.role !== "section") continue;
      const o2 = t3?.[h4.handle];
      if (!o2) {
        e3.clear();
        break;
      }
      e3.set(n2, o2);
    }
    this.simulation.slots = e3.size > 0 ? e3 : void 0;
  }
  ambientSections = false;
  ambientSectionIndices;
  #lastAmbient = -1;
  #repeatedAmbient = false;
  #n;
  #e = null;
  #nextBloomAt = null;
  #bloomEndsAt = 0;
  #c = false;
  #i;
  #l;
  #a;
  #w;
  #L;
  #u;
  #f;
  #A;
  #O = {
    ...b2
  };
  #E = {
    ...ct
  };
  #S = {
    painting: false,
    from: [0, 0, 0],
    to: [0, 0, 0],
    mix: 0,
    originX: 0,
    originY: 0,
    settings: this.#E
  };
  #P = {
    id: "",
    index: -1
  };
  #I = new yt();
  #k = {
    ...bi
  };
  #T = v2;
  #y;
  #R;
  #F;
  #x;
  #M;
  #D;
  #Q;
  #B = {
    fade: 0,
    labelSide: (t3) => {
      if (this.scene.poses.has(t3)) return this.intro.positions[t3 * k] > 0 ? "left" : "right";
    }
  };
  #b = 0;
  #_;
  #N;
  #j = 0;
  #C;
  #g;
  #p;
  #r;
  #m = 0;
  #d;
  #W;
  #G;
  #v;
  #Y;
  #tt = {
    labels: [],
    bounds: {
      left: 0,
      top: 0,
      width: 0,
      height: 0
    }
  };
  constructor(t3, s3) {
    this.#u = t3, this.#G = new Map(t3.nodes.flatMap((h4, o2) => h4.role === "section" ? [
      [h4.handle, o2]
    ] : [])), this.#f = Io(t3), this.#A = this.#f.map(({
      label: h4
    }) => h4), this.#Y = t3.nodes.map(({
      id: h4
    }) => ({
      id: h4,
      x: 0,
      y: 0,
      radius: 0,
      alpha: 0,
      interactive: false
    })), this.simulation = new bt(t3, s3), this.intro = new Ys2(t3), this.relations = new To(t3), this.spread = new Gt2(t3.nodes.length), this.glow = new Mt(t3.nodes.map(({
      id: h4
    }) => h4)), this.#_ = new Float32Array(this.#f.length * 3), this.#N = new Float32Array(t3.nodes.length * 3), this.#g = s3.width, this.#p = s3.height, this.#r = {
      left: 0,
      top: 0,
      width: s3.width,
      height: s3.height
    }, this.#y = new wo(t3, this.simulation.radius, this.simulation.children, this.simulation.rootIndex), this.#R = new Ro(t3, this.simulation.radius, this.simulation.children, this.simulation.rootIndex), this.#F = new bo(t3, this.simulation.radius, this.simulation.children, this.simulation.rootIndex);
    const i3 = () => this.#i, e3 = () => this.#a, n2 = () => this.scene;
    this.pointerLayout = {
      get active() {
        return i3() !== void 0 || e3() !== void 0 || n2().active;
      },
      get dragging() {
        return i3()?.dragging ?? (e3() ? -1 : n2().dragging);
      },
      pick: (h4, o2) => this.#i ? this.#i.pick(h4, o2) : this.#a ? -1 : this.scene.pick(h4, o2),
      beginDrag: (h4, o2, r3, l2) => {
        this.#i ? this.#i.beginDrag(h4, o2, r3, l2) : this.#a || this.scene.beginDrag(h4, o2, r3);
      },
      dragTo: (h4, o2, r3) => {
        this.#i ? this.#i.dragTo(h4, o2, r3) : this.#a || this.scene.dragTo(h4, o2);
      },
      endDrag: (h4, o2) => {
        this.#i ? this.#i.endDrag(h4, o2) : this.#a || this.scene.endDrag();
      },
      setPointer: (h4) => this.#i?.setPointer(h4)
    }, this.scene = new Bs2(this.simulation.radius, this.simulation.rootIndex), this.#M = new Ns(this.relations.settings), this.#D = new Mt2(this.#f, this.#y.images), this.flow = new F(this.#y.links.map((h4) => `${h4.from}:${h4.to}`)), this.#x = {
      nodes: this.relations.nodes,
      labels: this.relations.labels,
      rings: this.relations.rings,
      sectionRings: this.relations.sectionRings,
      glow: this.glow.values,
      sides: this.spread.sides,
      focus: 0,
      hovered: -1,
      ambient: -1,
      connections: this.relations.connections
    }, this.#n = t3.nodes.flatMap(({
      role: h4
    }, o2) => h4 === "section" ? [o2] : []);
  }
  get labelFrame() {
    const t3 = this.#i ?? this.#a;
    return !this.#d && t3 ? t3.labelFrame : this.#d ? this.#st(this.#d) : this.exploring ? this.#D.labelFrame : this.#y.labelFrame;
  }
  #st(t3) {
    const s3 = this.#tt;
    Object.assign(s3.bounds, {
      left: 0,
      top: 0,
      width: this.#g,
      height: this.#p
    }), s3.labels.length = 0;
    const i3 = this.#v?.nodes;
    if (!i3 || this.reducedMotion) return s3;
    const e3 = Qs2(t3);
    if (e3 > 0)
      for (const n2 of this.#n) {
        const h4 = i3[n2];
        if (!h4) continue;
        const o2 = this.#Y[n2];
        o2.alpha = h4.alpha * e3, !(o2.alpha < 0.01) && (o2.x = h4.x, o2.y = h4.y, o2.radius = h4.radius, o2.side = this.#y.nameSide(n2) ?? o2.side, s3.labels.push(o2));
      }
    return s3;
  }
  get section() {
    const t3 = this.#d, s3 = this.#v;
    return t3 && s3 && {
      frame: t3,
      presentation: s3
    };
  }
  get heroMedia() {
    return this.#d ? this.#v?.hero : void 0;
  }
  pinCard(t3) {
    const s3 = this.#q();
    this.#t = {
      id: t3,
      since: this.#t?.id === t3 && s3 > 0 ? this.#m - Ht2.in : this.#m
    };
  }
  #q() {
    if (!this.#t) return 0;
    const t3 = this.#m - this.#t.since, {
      in: s3,
      hold: i3,
      out: e3
    } = Ht2;
    return t3 >= s3 + i3 + e3 ? (this.#t = void 0, 0) : Q(Math.min(1, t3 / s3, (s3 + i3 + e3 - t3) / e3));
  }
  cardWire(t3) {
    return this.#$().find((s3) => s3.id === t3 && s3.alpha >= 0.3 && !this.pluck.bend(t3));
  }
  sectionHubPoint(t3) {
    const s3 = this.#G.get(t3), i3 = this.#d && s3 !== void 0 ? this.#v?.nodes[s3] : void 0;
    return i3 && i3.alpha > 0.05 ? {
      x: i3.x,
      y: i3.y
    } : void 0;
  }
  #$() {
    return this.#d ? this.#v?.tethers ?? Nt2 : Nt2;
  }
  get images() {
    return this.#y.images;
  }
  get labelReveal() {
    return this.#b;
  }
  get introDone() {
    return this.intro.done;
  }
  setLabelSize(t3, s3, i3, e3) {
    t3 < 0 || t3 * 3 >= this.#_.length || this.#_.set([s3, i3, e3], t3 * 3);
  }
  setTitleSize(t3, s3, i3, e3) {
    t3 < 0 || t3 * 3 >= this.#N.length || this.#N.set([s3, i3, e3], t3 * 3);
  }
  resize(t3, s3, i3 = {
    left: 0,
    top: 0,
    width: t3,
    height: s3
  }) {
    this.#g = t3, this.#p = s3;
    const e3 = i3.width !== this.#r.width || i3.height !== this.#r.height;
    this.#r = i3, this.#l?.resize(i3), this.#a?.resize(i3), this.#i ? this.#i.resize(i3) : e3 && this.exploring && this.scene.relayout(this.#V(this.scene.scene)), this.simulation.resize(i3.width, i3.height), this.simulation.spreadHome(i3);
  }
  get origin() {
    return {
      x: this.#r.left + this.#r.width / 2,
      y: this.#r.top + this.#r.height / 2
    };
  }
  configure(t3) {
    const s3 = H2(t3, A2);
    this.simulation.configure(s3), Object.keys(s3).length > 0 && (this.#j = this.simulation.time + Ct), this.intro.configure(H2(t3, $t));
    const i3 = H2(t3, R), e3 = H2(t3, xe), n2 = H2(t3, vi);
    Object.assign(this.flow.settings, i3), Object.assign(this.relations.settings, e3), Object.assign(this.glow.settings, n2), Object.assign(this.pluck.settings, H2(t3, Vt)), Object.assign(this.#E, H2(t3, ct)), Object.assign(this.#k, H2(t3, bi)), this.#i?.configure({
      motion: s3,
      relations: e3,
      glow: n2,
      flow: i3
    });
    const h4 = H2(t3, b2);
    Object.keys(h4).length !== 0 && (Object.assign(this.#O, h4), this.#T = A3(this.#O), this.#y = new wo(this.#u, this.simulation.radius, this.simulation.children, this.simulation.rootIndex, this.#T), this.#D = new Mt2(this.#f, this.#y.images, this.#T), this.#R = new Ro(this.#u, this.simulation.radius, this.simulation.children, this.simulation.rootIndex, this.#T));
  }
  hover(t3) {
    if (this.#i) {
      this.#i.hover(t3);
      return;
    }
    if (this.#a) {
      this.simulation.setHovered(-1);
      return;
    }
    if (this.scene.active) {
      this.simulation.setHovered(-1), this.exploring && this.#M.hover(t3, this.#m);
      return;
    }
    const s3 = t3 < this.#u.nodes.length ? t3 : -1;
    this.relations.hover(s3, this.simulation.time), this.#x.hovered = s3, this.simulation.setHovered(s3);
  }
  explore(t3, s3 = [], i3 = [], e3 = false, greenCenter) {
    this.hover(-1), this.simulation.setPointer(null);
    const n2 = Cs2(this.#f, t3, s3, i3);
    if (e3) {
      this.#nt(n2.kind === "section" ? n2 : n2.kind === "update" ? this.#it(n2) : this.#et(n2), greenCenter);
      return;
    }
    this.#i = this.#l = this.#a = void 0;
    const {
      positions: h4
    } = this.intro, o2 = t3 < this.#u.nodes.length ? t3 : this.simulation.rootIndex, r3 = this.scene.poses.get(t3) ?? {
      x: h4[o2 * k],
      y: h4[o2 * k + 1]
    };
    this.scene.show(n2, this.#V(n2), (l2) => l2 < this.#u.nodes.length ? {
      x: h4[l2 * k],
      y: h4[l2 * k + 1]
    } : r3), this.#M.reset(n2);
  }
  #it(t3) {
    const s3 = new Set(t3.around);
    return {
      ...t3,
      around: this.relations.related(t3.center, this.relations.settings.exploreRelatedMax, this.simulation.positions).filter((i3) => s3.has(i3))
    };
  }
  #et(t3) {
    const s3 = (i3) => {
      const e3 = this.#f[i3];
      return e3?.role === "update" ? qs(e3.weight) : 0;
    };
    return {
      ...t3,
      around: [...t3.around].sort((i3, e3) => s3(e3) - s3(i3)).slice(0, this.relations.settings.exploreRelatedMax)
    };
  }
  #nt(t3, greenCenter) {
    const s3 = this.#i, i3 = this.#a;
    this.#a = void 0, this.#l = this.reducedMotion ? void 0 : s3;
    const {
      positions: e3
    } = this.intro, n2 = new Map(this.scene.poses);
    this.scene.clear(), this.#M.reset(void 0);
    const h4 = this.#_;
    this.#i = new _s({
      nodes: this.#f,
      scene: t3,
      greenCenter: greenCenter ?? (t3.kind === "section" ? this.#y.isGreen(t3.center)
        : s3?.greenAt(t3.center) ?? this.#y.isGreen(t3.center)),
      viewport: {
        width: this.#r.width,
        height: this.#r.height
      },
      motion: this.simulation.settings,
      flow: this.flow.settings,
      relations: this.relations.settings,
      glow: this.glow.settings,
      style: this.#T,
      images: this.#y.images,
      mixFrom: s3 ? 0 : i3?.mix ?? 0,
      opens: t3.kind === "update" || t3.kind === "section",
      start: (o2) => s3?.drawnAt(o2) ?? i3?.drawnAt(o2) ?? n2.get(o2) ?? (o2 < this.#u.nodes.length ? {
        x: e3[o2 * k],
        y: e3[o2 * k + 1]
      } : void 0),
      labelSize: (o2) => h4[o2 * 3] ? {
        width: h4[o2 * 3],
        height: h4[o2 * 3 + 1],
        lineHeight: h4[o2 * 3 + 2]
      } : void 0
    });
  }
  showAll() {
    if (this.#i) {
      const s3 = this.#i;
      if (this.#i = this.#l = void 0, this.reducedMotion) return;
      const {
        positions: i3
      } = this.intro;
      s3.leave((e3) => e3 < this.#u.nodes.length ? {
        x: i3[e3 * k],
        y: i3[e3 * k + 1]
      } : void 0), this.#a = s3;
      return;
    }
    if (!this.exploring) return;
    if (this.#M.reset(void 0), this.reducedMotion) {
      this.scene.clear();
      return;
    }
    const {
      positions: t3
    } = this.intro;
    this.scene.leave((s3) => {
      const i3 = s3 < this.#u.nodes.length, e3 = i3 ? s3 : this.simulation.rootIndex;
      return {
        x: t3[e3 * k],
        y: t3[e3 * k + 1],
        alpha: i3 ? 1 : 0
      };
    });
  }
  get focusArrived() {
    return this.#i?.arrived >= 1;
  }
  get exploring() {
    return this.#i !== void 0 || this.scene.active && !this.scene.returning;
  }
  #V(t3) {
    const s3 = Math.min(20, this.#r.width * 0.04);
    return Ps2(t3, this.#A, this.#r.width - s3 * 2, this.#r.height - s3 * 2);
  }
  setScrollFrame(t3) {
    if (!t3) {
      if (!this.#d) return;
      this.#d = void 0, this.#I.clear(), this.#v = void 0, this.#F.reset(), this.pluck.clear();
      return;
    }
    this.#i = this.#l = this.#a = void 0, this.scene.clear(), this.#M.reset(void 0), this.#d = t3;
  }
  get #H() {
    return this.glyphLayers && !this.reducedMotion;
  }
  pageInput = {
    pick: (t3, s3) => this.pluck.pick(t3, s3),
    grab: (t3, s3) => this.pluck.grab(t3, s3),
    drag: (t3, s3) => this.pluck.drag(t3, s3),
    release: () => this.pluck.release(),
    hover: (t3) => (this.#W = t3, this.#F.hoverChanges(t3)),
    brush: (t3, s3, i3, e3) => {
      const n2 = this.#H && !!this.#d?.fluidTone;
      return n2 && this.#I.stir(t3, s3, i3, this.#m, this.#k), this.pluck.brush(t3, s3, i3, e3) || n2;
    }
  };
  stirHero(t3, s3, i3) {
    return this.#z ? (this.#I.stir(t3, s3, i3, this.#m, this.#k), true) : false;
  }
  get #z() {
    return this.#H && this.heroGlyphs && !this.#d && !this.#i && !this.#a && !this.scene.active && !this.scene.returning;
  }
  warmInWorker(t3, s3) {
    this.simulation.warming && !this.#C && (this.#C = new Ks2(this.simulation, this.#u, t3, s3));
  }
  #X() {
    const t3 = this.#C;
    return t3 ? t3.pending && t3.fits(this.#r.width, this.#r.height) ? true : (t3.apply(), this.#C = void 0, false) : false;
  }
  replayIntro() {
    this.intro.reset(), this.#b = 0;
  }
  step(t3) {
    const s3 = Number.isFinite(t3) && t3 > 0 ? Math.min(t3, 0.05) : 0;
    if (this.#m += s3, this.#d) {
      this.glow.clear(), this.#nextBloomAt = null, this.#c && (this.#U(-1), this.relations.step(true, this.simulation.positions, this.simulation.time));
      const u3 = this.simulation.warming;
      u3 && !this.#X() && this.simulation.warm() && (this.simulation.spreadHome(this.#r), this.#F.reset()), u3 || this.intro.step(t3 * ot, this.simulation.positions, this.reducedMotion), this.#v = this.#J();
      const f3 = this.pluck.step(s3);
      return u3 || !this.intro.done || f3 || this.#t !== void 0 || this.#H && this.#I.animating(this.#m, this.#k) || (this.#v?.moving ?? false);
    }
    if (this.simulation.warming) return !this.#X() && this.simulation.warm() && this.simulation.spreadHome(this.#r), true;
    this.simulation.step(t3, this.reducedMotion), this.intro.step(t3 * ot, this.simulation.positions, this.reducedMotion);
    const i3 = this.#ot(this.simulation.time), e3 = this.relations.step(this.reducedMotion, this.simulation.positions, this.simulation.time);
    this.#x.focus = this.relations.focus, this.#x.ambient = this.relations.ambientSection;
    const n2 = this.#rt(s3), h4 = this.glow.step({
      pointer: this.scene.active || this.#i || this.#a ? null : this.simulation.pointer,
      positions: this.intro.positions,
      radius: this.simulation.settings.repelRadius * this.simulation.unit,
      now: this.#m,
      dt: s3,
      reduced: this.reducedMotion
    }), o2 = this.#at(s3), r3 = this.#ht(t3);
    this.simulation.dragging >= 0 && (this.#j = this.simulation.time + Ct), this.intro.done ? this.reducedMotion ? this.#b = 1 : this.#b = Math.min(1, this.#b + t3 * ot / ti) : this.#b = 0;
    const l2 = !this.reducedMotion && (this.simulation.settings.orbitOn || this.simulation.settings.driftOn || this.flow.settings.flowOn);
    return o2 || !this.intro.done || this.#b < 1 || e3 || n2 || h4 || r3 || this.simulation.hoverEasing || this.simulation.time < this.#j || l2 || this.#z && this.#I.animating(this.#m, this.#k) || i3;
  }
  #ot(now) {
    const pointer = this.simulation.pointer;
    const interacting = pointer !== this.#e || this.#x.hovered >= 0 || this.simulation.dragging >= 0;
    this.#e = pointer;
    if (!this.ambientSections || this.reducedMotion || !this.intro.done || this.scene.active || this.#i || this.#a || interacting) {
      this.#nextBloomAt = null;
      this.#U(-1);
      return false;
    }
    // Sample once when the map goes quiet, then leave longer pauses between blooms.
    this.#nextBloomAt ??= now + 4 + Math.random() * 4;
    if (this.#c && now >= this.#bloomEndsAt) this.#U(-1);
    if (now >= this.#nextBloomAt) {
      const choices = this.ambientSectionIndices ?? this.#n;
      // With two branches, excluding the last pick every time forces alternation.
      const pool = this.#repeatedAmbient && choices.length > 1 ? choices.filter(id => id !== this.#lastAmbient) : choices;
      const next = pool[Math.floor(Math.random() * pool.length)] ?? -1;
      this.#repeatedAmbient = next === this.#lastAmbient;
      this.#lastAmbient = next;
      this.#U(next);
      this.#bloomEndsAt = now + ambientBloomDuration;
      this.#nextBloomAt = now + 8 + Math.random() * 8;
    }
    return true;
  }
  #U(t3) {
    this.relations.ambient(t3), this.#c = t3 >= 0;
  }
  #ht(t3) {
    let s3 = this.#i?.step(t3, this.reducedMotion) ?? false;
    return this.#l && (this.#l.step(t3, this.reducedMotion), !this.#i || this.#i.arrived >= 1 ? this.#l = void 0 : s3 = true), this.#a && (this.#a.step(t3, this.reducedMotion), this.#a.left && (this.#a = void 0), s3 = true), s3;
  }
  #rt(t3) {
    const {
      positions: s3,
      scale: i3
    } = this.intro, e3 = this.#_, n2 = this.relations.labelled.length > 0, h4 = n2 ? this.relations.labelled : this.relations.titled, o2 = this.spread.step({
      members: h4,
      positions: s3,
      anchorSide: n2 ? void 0 : this.#y.nameSide(h4[0] ?? -1),
      size: (r3) => {
        if (!n2 && r3 !== h4[0]) return;
        const l2 = !n2 && this.#N[r3 * 3] ? this.#N : e3;
        return l2[r3 * 3] ? {
          width: l2[r3 * 3],
          height: l2[r3 * 3 + 1],
          lineHeight: l2[r3 * 3 + 2]
        } : void 0;
      },
      radius: (r3) => {
        const l2 = this.simulation.radius[r3] * Math.max(0, i3[r3]);
        if (!n2) return l2;
        const u3 = r3 === h4[0] ? h : A;
        return this.#u.nodes[r3]?.shape === "circle" ? Math.max(l2, u3) : l2;
      },
      bounds: {
        left: -this.#r.width / 2,
        top: -this.#r.height / 2,
        width: this.#r.width,
        height: this.#r.height
      },
      dt: t3,
      reduced: this.reducedMotion
    });
    return this.spread.apply(s3), o2;
  }
  #at(t3) {
    const s3 = this.scene.scene;
    if (!s3) return false;
    if (this.scene.returning) return this.scene.step(t3, this.reducedMotion);
    const i3 = this.scene.step(t3, this.reducedMotion), e3 = this.scene.layout, n2 = this.#M.step(s3, this.scene.poses, this.#m, this.reducedMotion, (o2) => !e3.titled && o2 !== s3.center && this.#f[o2]?.role === "update", Math.max(1, Math.floor(this.#r.width / 150))), h4 = !this.reducedMotion && s3.edges.length > 0;
    return i3 || n2 || h4;
  }
  build() {
    const t3 = this.#i ?? this.#a;
    if (!this.#d && t3) return this.#ct(t3);
    if (!this.#d && this.scene.returning) {
      const u3 = this.#y.build(this.#g, this.#p, this.#dt(), this.#x, X2, Q(this.#b), this.#r, this.#B);
      return this.#D.build(this.#g, this.#p, this.#r, this.scene, this.#M, this.#m, this.reducedMotion, u3);
    }
    if (!this.#d && this.scene.active) return this.#D.build(this.#g, this.#p, this.#r, this.scene, this.#M, this.#m, this.reducedMotion);
    if (!this.#d) {
      const u3 = this.#y.build(this.#g, this.#p, this.intro, this.#x, this.reducedMotion ? X2 : this.flow.step(this.simulation.time), Q(this.#b), this.#r, void 0, this.sectionLabels), f3 = this.#k;
      return u3.fluid = this.#z ? this.#I.frame(mt, f3, f3.fluidHeroOpacity, f3.fluidAmbientHeroOpacity, this.#m) : void 0, u3;
    }
    const s3 = this.#v ?? this.#J();
    if (!s3) return this.#R.frame;
    const i3 = this.#R.build(s3, this.#g, this.#p, this.#m, this.flow, this.reducedMotion, this.pluck.bend);
    i3.pageColour = this.#lt(i3.nodes);
    const e3 = this.#d, n2 = this.#H && !e3.reduced && e3.fluidTone, h4 = e3.journey || e3.sectionId !== e3.firstSectionId ? 1 : e3.sample.focus ** 2, {
      open: o2
    } = e3.sample, r3 = this.#k, l2 = (u3) => {
      const f3 = this.heroGlyphs ? u3 : 0;
      return f3 + (1 - f3) * h4;
    };
    return i3.fluid = n2 ? this.#I.frame(n2, r3, l2(r3.fluidHeroOpacity) * (1 + (r3.fluidReadingOpacity - 1) * o2), l2(r3.fluidAmbientHeroOpacity) * (1 + (r3.fluidAmbientReadingOpacity - 1) * o2), this.#m) : void 0, i3;
  }
  #lt(t3) {
    const s3 = this.#d, i3 = s3?.pageColours;
    if (!s3 || !i3?.length || s3.reduced || this.reducedMotion) return;
    const e3 = this.#E;
    let n2 = i3[0], h4;
    for (const u3 of i3)
      if (h4 = pt(u3.progress, e3), n2 = u3, h4 !== void 0) break;
    const o2 = this.#S;
    o2.painting = h4 !== void 0, o2.from = n2.from, o2.to = n2.to, o2.mix = h4 ?? 0;
    const r3 = this.#P;
    r3.id !== n2.sectionId && (r3.id = n2.sectionId, r3.index = this.#u.nodes.findIndex(({
      id: u3
    }) => u3 === r3.id));
    const l2 = e3.pageColourOrigin === "root" ? this.simulation.rootIndex : r3.index;
    return e3.pageColourOrigin === "center" ? (o2.originX = this.#g / 2, o2.originY = this.#p / 2) : l2 >= 0 && (o2.originX = t3[l2 * a], o2.originY = t3[l2 * a + 1]), o2;
  }
  buildHero() {
    return this.#y.build(this.#g, this.#p, this.intro, this.#x, X2, Q(this.#b), this.#r);
  }
  buildHeroExplored() {
    const t3 = this.#i ?? this.#a;
    if (!t3) return;
    const s3 = this.#K(1, t3);
    for (let i3 = 0; i3 < s3.reveal.length; i3++) t3.drawnAt(i3) || (s3.reveal[i3] *= 1 - t3.mix);
    return this.#y.build(this.#g, this.#p, s3, this.#x, X2, 0, this.#r);
  }
  #ct(t3) {
    const s3 = t3.build(this.#g, this.#p, this.#r, this.reducedMotion);
    if (this.#l && t3 === this.#i) return this.#Z(this.#l.buildUnder(this.#g, this.#p, this.#r, 1 - t3.arrived, t3), s3);
    if (t3.mix >= 1) return s3;
    const i3 = 1 - t3.mix, e3 = this.#y.build(this.#g, this.#p, this.#K(i3, t3), this.#x, X2, 0, this.#r, {
      fade: i3,
      labelSide: () => {
      }
    });
    return this.#Z(e3, s3);
  }
  #K(t3, s3) {
    const {
      positions: i3,
      reveal: e3,
      scale: n2,
      rootScale: h4
    } = this.intro, o2 = this.#w ??= {
      positions: new Float32Array(i3.length),
      reveal: new Float32Array(e3.length),
      scale: new Float32Array(n2.length),
      rootScale: h4
    };
    o2.positions.set(i3), o2.reveal.set(e3), o2.scale.set(n2), o2.rootScale = h4;
    for (let r3 = 0; r3 < this.#u.nodes.length; r3++) {
      o2.reveal[r3] *= t3;
      const l2 = s3.drawnAt(r3);
      l2 && (o2.positions[r3 * k] = l2.x, o2.positions[r3 * k + 1] = l2.y);
    }
    return o2;
  }
  #Z(t3, s3) {
    const i3 = t3.nodeCount + s3.nodeCount, e3 = t3.edgeCount + s3.edgeCount;
    let n2 = this.#L;
    (!n2 || n2.nodes.length < i3 * a || n2.edges.length < e3 * i) && (n2 = this.#L = {
      nodes: new Float32Array(i3 * a),
      nodeGreen: new Uint8Array(i3),
      nodeCount: 0,
      edges: new Float32Array(e3 * i),
      edgeCount: 0,
      background: s3.background
    });
    // The two scenes can contain the same logical id during focus changes.
    // Offset indices into the second scene so wires follow their own copy.
    const lowerLinks = t3.edgeLinks.slice(0, t3.edgeCount);
    const upperLinks = s3.edgeLinks.slice(0, s3.edgeCount).map(link => [
      link[0], link[1], link[2], link[3], link[4] + t3.nodeCount, link[5] + t3.nodeCount,
      link[6], link[7], link[8], link[9], link[10], link[11], link[12], link[13]
    ]);
    n2.edgeLinks = lowerLinks.concat(upperLinks);
    n2.nodeIds = [...t3.nodeIds, ...s3.nodeIds];
    n2.nodeGreen.set(t3.nodeGreen.subarray(0,t3.nodeCount));
    n2.nodeGreen.set(s3.nodeGreen.subarray(0,s3.nodeCount),t3.nodeCount);
    n2.nodes.set(t3.nodes.subarray(0, t3.nodeCount * a)), n2.nodes.set(s3.nodes.subarray(0, s3.nodeCount * a), t3.nodeCount * a), n2.edges.set(t3.edges.subarray(0, t3.edgeCount * i)), n2.edges.set(s3.edges.subarray(0, s3.edgeCount * i), t3.edgeCount * i), n2.nodeCount = i3, n2.edgeCount = e3, n2.background = s3.background, n2.outline = s3.outline;
    return n2;
  }
  #dt() {
    const {
      positions: t3,
      reveal: s3,
      scale: i3,
      rootScale: e3
    } = this.intro, n2 = this.#Q ??= {
      positions: new Float32Array(t3.length),
      reveal: new Float32Array(s3.length),
      scale: new Float32Array(i3.length),
      rootScale: e3
    };
    n2.positions.set(t3), n2.reveal.set(s3), n2.scale.set(i3), n2.rootScale = e3;
    const h4 = this.scene.arrived;
    this.#B.fade = h4;
    for (let o2 = 0; o2 < n2.reveal.length; o2++) this.scene.poses.has(o2) || (n2.reveal[o2] *= h4);
    for (const [o2, r3] of this.scene.poses) o2 >= this.#u.nodes.length || (n2.positions[o2 * k] = r3.x, n2.positions[o2 * k + 1] = r3.y, n2.scale[o2] = i3[o2] * Math.max(0.75, r3.scale));
    return n2;
  }
  #J() {
    if (!this.#d) return;
    const t3 = this.reducedMotion && !this.#d.reduced ? {
      ...this.#d,
      reduced: true
    } : this.#d;
    return this.#F.present(t3, {
      pointer: this.#W,
      positions: this.simulation.positions,
      width: this.#g,
      height: this.#p,
      viewport: {
        left: 0,
        top: 0,
        width: this.#g,
        height: this.#p
      },
      homeCamera: {
        scale: 1,
        cx: this.#g / 2 - this.origin.x,
        cy: this.#p / 2 - this.origin.y
      },
      clock: this.#m,
      homePresentation: this.#R.homePresentation,
      homePose: this.intro,
      style: this.#T,
      orbit: this.simulation.settings,
      pinned: this.#t && {
        id: this.#t.id,
        weight: this.#q()
      }
    });
  }
};
var X2 = [];
function Q(a4) {
  return a4 * a4 * (3 - 2 * a4);
}
function H2(a4, t3) {
  const s3 = {};
  for (const i3 of Object.keys(t3)) i3 in a4 && (s3[i3] = a4[i3]);
  return s3;
}

// local/buildGraphIndex-C3BQu6G8.js
function h3(c3) {
  const o2 = /* @__PURE__ */ new Map(), s3 = /* @__PURE__ */ new Map(), r3 = /* @__PURE__ */ new Map(), d4 = /* @__PURE__ */ new Map(), g4 = /* @__PURE__ */ new Map(), n2 = /* @__PURE__ */ new Map();
  for (const e3 of c3.nodes) {
    if (o2.has(e3.id)) throw new Error(`Duplicate graph node ${e3.id}`);
    o2.set(e3.id, e3);
    const t3 = s3.get(e3.type) ?? /* @__PURE__ */ new Set();
    t3.add(e3.id), s3.set(e3.type, t3), d4.set(e3.id, []), g4.set(e3.id, []), n2.set(e3.id, []);
  }
  for (const e3 of c3.edges) {
    const t3 = d4.get(e3.source), i3 = g4.get(e3.target), p2 = n2.get(e3.source), u3 = n2.get(e3.target);
    if (!t3 || !i3 || !p2 || !u3) throw new Error(`Invalid graph endpoints for ${e3.id}: ${e3.source} \u2192 ${e3.target}`);
    const a4 = r3.get(e3.type) ?? [];
    a4.push(e3), r3.set(e3.type, a4), t3.push(e3), i3.push(e3), p2.push(e3), e3.source !== e3.target && u3.push(e3);
  }
  return {
    nodesById: o2,
    nodesByType: s3,
    edgesByType: r3,
    outgoing: d4,
    incoming: g4,
    undirected: n2
  };
}

// local/getProductAreaMatches-BMTzck5J.js
function g3(e3, s3) {
  const n2 = /* @__PURE__ */ new Map();
  if (e3.nodesById.get(s3)?.type !== "update") return [];
  for (const {
    type: c3,
    target: t3
  } of e3.outgoing.get(s3) ?? [])
    if (!(c3 !== "assigned_to" || e3.nodesById.get(t3)?.type !== "product"))
      for (const o2 of e3.incoming.get(t3) ?? []) {
        if (o2.type !== "assigned_to" || o2.source === s3) continue;
        const r3 = n2.get(o2.source) ?? [];
        r3.push(t3), n2.set(o2.source, r3);
      }
  return [...n2].map(([c3, t3]) => ({
    id: c3,
    productAreaIds: t3
  }));
}

// local/graphThumbnailUrl-BS_hfECj.js
function s2(r3) {
  if (!URL.canParse(r3)) return r3;
  const e3 = new URL(r3);
  return e3.hostname !== "cdn.shopify.com" ? r3 : (e3.searchParams.set("width", "128"), e3.searchParams.set("height", "128"), e3.searchParams.delete("crop"), e3.href);
}

// local/getExponentialGraphPayload-SVHUn78w.js
var E3 = 4;
function O3(i3, s3 = {}, n2 = h3(i3)) {
  const r3 = /* @__PURE__ */ new Map(), p2 = [];
  for (const {
    source: e3,
    target: t3,
    type: o2
  } of i3.edges) o2 === "contains" && (r3.has(t3) || r3.set(t3, e3), p2.push({
    source: e3,
    target: t3,
    type: o2
  }));
  const l2 = [], m2 = [];
  for (const e3 of i3.nodes)
    if (e3.type === "section") l2.push({
      id: e3.id,
      role: "section",
      label: e3.label,
      handle: e3.handle,
      prominence: "normal",
      shape: "square"
    });
    else if (e3.type === "update") {
      const t3 = s3[e3.ref], o2 = t3 && s2(t3);
      l2.push({
        id: e3.id,
        role: "update",
        label: e3.label,
        handle: e3.handle,
        primarySectionId: r3.get(e3.id),
        prominence: "normal",
        shape: o2 ? "image" : "circle",
        ...o2 && {
          thumbnailUrl: o2
        },
        ...e3.weight !== void 0 && {
          weight: e3.weight
        }
      });
    } else m2.push({
      id: e3.id,
      role: e3.type,
      label: e3.label,
      handle: e3.handle,
      prominence: "normal",
      shape: "ring"
    });
  const a4 = Object.fromEntries([...n2.nodesByType.get("update") ?? []].map((e3) => [e3, g3(n2, e3)])), h4 = Object.fromEntries(Object.entries(a4).map(([e3, t3]) => [e3, t3.map((o2) => o2.id)])), u3 = new Map(i3.nodes.map(({
    id: e3,
    weight: t3
  }) => [e3, t3])), d4 = (e3) => qs(u3.get(e3)), c3 = /* @__PURE__ */ new Set(), f3 = Object.keys(a4).filter((e3) => d4(e3) >= E3).sort((e3, t3) => d4(t3) - d4(e3));
  for (const e3 of f3) {
    if (c3.has(e3)) continue;
    const t3 = w2(a4[e3].filter(({
      id: o2
    }) => !c3.has(o2)), d4);
    t3 && (c3.add(e3), c3.add(t3), p2.push({
      source: e3,
      target: t3,
      type: "related_to"
    }));
  }
  return {
    nodes: l2,
    concepts: m2,
    edges: p2,
    relatedById: h4,
    productAreaMatchesById: a4
  };
}
function w2(i3, s3) {
  let n2;
  for (const r3 of i3) (!n2 || s3(r3.id) > s3(n2.id) || s3(r3.id) === s3(n2.id) && r3.productAreaIds.length > n2.productAreaIds.length) && (n2 = r3);
  return n2?.id;
}

// local/exploreGraph-c2U0pF4f.js
function u2(o2) {
  return (e3) => {
    const n2 = o2.nodesById.get(e3);
    if (!n2) return;
    const r3 = o2.outgoing.get(e3) ?? [], s3 = o2.incoming.get(e3) ?? [], c3 = n2.type === "update" ? [...s3.filter(({
      type: t3
    }) => t3 === "contains"), ...r3.filter(({
      type: t3
    }) => t3 === "assigned_to")] : n2.type === "section" ? r3.filter(({
      type: t3
    }) => t3 === "contains") : s3.filter(({
      type: t3
    }) => t3 === "assigned_to"), g4 = g3(o2, e3), a4 = new Set(c3.map(({
      source: t3,
      target: i3
    }) => t3 === e3 ? i3 : t3));
    for (const t3 of g4) a4.add(t3.id);
    return {
      id: e3,
      type: n2.type,
      neighbors: [...a4],
      edges: c3,
      productAreaMatches: g4
    };
  };
}
export {
  SectionBloom,
  restingBranchGreen,
  activeBranchBlue,
  activeBranchGreen,
  bi2 as GraphController,
  h3 as buildGraphIndex,
  u2 as createGraphExplorer,
  O3 as getExponentialGraphPayload
};
