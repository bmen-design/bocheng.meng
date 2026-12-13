// Shopify Editions Fall 2026. Graph rendering modules and local shader assets.
// disabledByUrl-iUMtXRf9.js
function a() {
  const {
    __BUGSNAG_RELEASE_STAGE__: e4
  } = window;
  return e4 !== "production" && new URLSearchParams(location.search).has("no-webgpu");
}

// clamp-co6UzHBn.js
function c(a3, t3, n3) {
  return Math.min(Math.max(a3, t3), n3);
}

// colorPalette-VQpnhwit.js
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
var r = "blue";

// wire-BRlyKbjJ.js
var e = {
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

// style-CMMBboSm.js
var f = {
  brand: `var(${o.blue.customProperty})`,
  graph: {
    background: "color(display-p3 0.0063 0.0167 0.0937)"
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
var h = /^color\(\s*display-p3\s+([\d.]+)\s+([\d.]+)\s+([\d.]+)(?:\s*\/\s*([\d.]+)(%?))?\s*\)$/i;
var s = m(o.blue.displayP3);
var b = {
  inkColor: "color(display-p3 0.2187 0.2992 0.9102)",
  hoverColor: "color(display-p3 0.4975 0.9331 0.5992 / 0.4)",
  sectionColor: "color(display-p3 0.4093 0.4751 0.9644)",
  updateColor: "color(display-p3 0.2578 0.3231 0.8094)",
  featuredColor: "#00ffdf",
  imageStrokeColor: "color(display-p3 1 1 1 / 0.4)",
  sectionRingColor: "color(display-p3 1 1 1 / 0.75)",
  tetherStartColor: "color(display-p3 0.4093 0.4751 0.9644)",
  tetherEndColor: "color(display-p3 0.4093 0.4751 0.9644 / 0.4)",
  relatedColor: "color(display-p3 0.7596 0.788 1)",
  sectionInk1: "color(display-p3 0.1078 0.4878 0.8202)",
  sectionInk2: "color(display-p3 0.4199 0.9855 0.7027 / 0.4)",
  sectionInk3: "color(display-p3 0.4199 0.5707 0.9855 / 0.4)",
  sectionInk1End: "color(display-p3 0.4093 0.4751 0.9644 / 0.4)",
  sectionInk2End: "color(display-p3 0.4093 0.4751 0.9644 / 0.4)",
  sectionInk3End: "color(display-p3 0.4093 0.4751 0.9644 / 0.4)",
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
function A(o3) {
  return {
    background: [...s, 0],
    backdrop: m(f.graph.background),
    ink: t(o3.inkColor),
    hover: t(o3.hoverColor),
    hoverAlpha: n(o3.hoverColor),
    root: s,
    section: t(o3.sectionColor),
    update: t(o3.updateColor),
    featured: t(o3.featuredColor),
    imageStroke: t(o3.imageStrokeColor),
    imageStrokeAlpha: n(o3.imageStrokeColor),
    sectionRing: t(o3.sectionRingColor),
    sectionRingAlpha: n(o3.sectionRingColor),
    tetherStart: t(o3.tetherStartColor),
    tetherEnd: t(o3.tetherEndColor),
    tetherEndAlpha: n(o3.tetherEndColor),
    rootTetherEnd: t("#26ff9e"),
    related: t(o3.relatedColor),
    sectionInks: [t(o3.sectionInk1), t(o3.sectionInk2), t(o3.sectionInk3)],
    sectionInkAlphas: [n(o3.sectionInk1), n(o3.sectionInk2), n(o3.sectionInk3)],
    sectionInkEnds: [t(o3.sectionInk1End), t(o3.sectionInk2End), t(o3.sectionInk3End)],
    sectionInkEndAlphas: [n(o3.sectionInk1End), n(o3.sectionInk2End), n(o3.sectionInk3End)],
    tetherWidth: o3.tetherWidth,
    relatedWidth: o3.relatedWidth,
    relatedHoverWidth: o3.relatedHoverWidth,
    relatedIdleAlpha: o3.relatedIdleAlpha,
    relatedHoverAlpha: o3.relatedHoverAlpha,
    containsAlpha: o3.containsAlpha,
    contextAlpha: o3.contextAlpha,
    pageLineAlpha: e.alpha,
    pageMarkAlpha: o3.pageMarkAlpha,
    flowWidth: o3.flowWidth
  };
}
var v = A(b);
function E(o3, e4, a3) {
  const c4 = p(o3), l2 = p(e4), u3 = p(a3);
  return [d(0.8224621 * c4 + 0.177538 * l2), d(0.0331941 * c4 + 0.9668058 * l2), d(0.0170827 * c4 + 0.0723974 * l2 + 0.9105199 * u3)];
}
function C([o3, e4, a3]) {
  const c4 = p(o3), l2 = p(e4), u3 = p(a3), i3 = (y2) => d(Math.min(1, Math.max(0, y2)));
  return [i3(1.2249401 * c4 - 0.2249404 * l2), i3(-0.0420569 * c4 + 1.0420571 * l2), i3(-0.0196376 * c4 - 0.0786361 * l2 + 1.0982735 * u3)];
}
function t(o3) {
  const e4 = h.exec(o3.trim());
  if (e4) return [Number(e4[1]), Number(e4[2]), Number(e4[3])];
  const a3 = /^#([\da-f]{2})([\da-f]{2})([\da-f]{2})$/i.exec(o3.trim());
  return a3 ? E(parseInt(a3[1], 16) / 255, parseInt(a3[2], 16) / 255, parseInt(a3[3], 16) / 255) : [0, 0, 0];
}
function n(o3) {
  const e4 = h.exec(o3.trim());
  if (!e4?.[4]) return 1;
  const a3 = Number(e4[4]) / (e4[5] ? 100 : 1);
  return Math.min(1, Math.max(0, a3));
}
function m(o3) {
  const e4 = h.exec(o3);
  if (!e4) throw new Error(`Not a display-p3 colour: ${o3}`);
  return [Number(e4[1]), Number(e4[2]), Number(e4[3])];
}
function p(o3) {
  return o3 <= 0.04045 ? o3 / 12.92 : ((o3 + 0.055) / 1.055) ** 2.4;
}
function d(o3) {
  return o3 <= 31308e-7 ? o3 * 12.92 : 1.055 * o3 ** (1 / 2.4) - 0.055;
}

// frame-D9XWMqrL.js
var a2 = 16;
var c2 = 12;
var _ = 13;
var O = 1.5;
var d2 = 14;
var e2 = 15;
var i = 20;
var N = 6;
var t2 = {
  ring: 2,
  image: 3,
  projectMorph: 5
};
function isPhotoShape(shape) {
  return shape === t2.image || shape >= t2.projectMorph;
}
function I(s3) {
  const n3 = s3.fade ?? 1, o3 = Math.min(1, s3.markFade ?? n3);
  return n3 < 1 && o3 > n3 ? (o3 - n3) / (1 - n3) : 0;
}

// color-I2aEsUk2.js
function e3(r3, o3, a3, t3) {
  return `color(display-p3 ${c3(r3)} ${c3(o3)} ${c3(a3)} / ${c(t3, 0, 1)})`;
}
function f2(r3) {
  try {
    return r3.createLinearGradient(0, 0, 1, 0).addColorStop(0, e3(1, 0, 0, 1)), e3;
  } catch {
    return p2;
  }
}
function p2(r3, o3, a3, t3) {
  const [u3, d4, i3] = C([c(r3, 0, 1), c(o3, 0, 1), c(a3, 0, 1)]);
  return `rgba(${Math.round(u3 * 255)}, ${Math.round(d4 * 255)}, ${Math.round(i3 * 255)}, ${c(t3, 0, 1)})`;
}
function c3(r3) {
  return Math.round(c(r3, 0, 1) * 1e4) / 1e4;
}

// edges-ZSe9aC0k.js
var G = 2e-3;
var E2 = 5;
var I2 = class {
  #n;
  constructor(t3 = e3) {
    this.#n = t3;
  }
  #t = new Float32Array(0);
  #o = 0;
  #s = new Float32Array(0);
  update(t3, o3) {
    this.#t = t3, this.#o = Math.min(o3, Math.floor(t3.length / i));
  }
  draw(t3, o3, s3) {
    const n3 = Math.fround(o3), a3 = Math.fround(s3);
    let i3 = 0;
    for (; i3 < this.#o; ) {
      const c4 = i3 * i, h4 = this.#t[c4 + 16], r3 = this.#t[c4 + 17], f4 = this.#t[c4 + 18], p5 = this.#t[c4 + 19];
      if (!this.#r(i3) || f4 <= h4 || p5 <= r3) {
        i3++;
        continue;
      }
      const l2 = this.#a(i3), e4 = h4 > 0 || r3 > 0 || f4 < n3 || p5 < a3;
      e4 && (t3.save(), t3.beginPath(), t3.rect(h4, r3, f4 - h4, p5 - r3), t3.clip()), t3.fillStyle = l2 - i3 > 1 && !this.#c(i3, l2) ? this.#d(t3, i3, l2) : this.#l(t3, i3), t3.beginPath();
      for (let d4 = i3; d4 < l2; d4++) this.#f(t3, d4);
      t3.fill(), e4 && t3.restore(), i3 = l2;
    }
  }
  dispose() {
    this.#t = new Float32Array(0), this.#o = 0, this.#s = new Float32Array(0);
  }
  #r(t3) {
    const o3 = t3 * i;
    return this.#t[o3 + 4] > 0 || this.#t[o3 + 5] > 0;
  }
  #a(t3) {
    let o3 = t3 + 1;
    for (; o3 < this.#o && this.#t[o3 * i + N] === 1 && this.#r(o3) && this.#e((o3 - 1) * i + 12, o3 * i + 8); ) o3++;
    return o3;
  }
  #c(t3, o3) {
    const s3 = t3 * i + 8;
    for (let n3 = t3; n3 < o3; n3++)
      if (!this.#e(s3, n3 * i + 12)) return false;
    return true;
  }
  #e(t3, o3) {
    const s3 = this.#t;
    return s3[t3] === s3[o3] && s3[t3 + 1] === s3[o3 + 1] && s3[t3 + 2] === s3[o3 + 2] && s3[t3 + 3] === s3[o3 + 3];
  }
  #h(t3) {
    const o3 = this.#t;
    return this.#n(o3[t3], o3[t3 + 1], o3[t3 + 2], o3[t3 + 3]);
  }
  #l(t3, o3) {
    const s3 = o3 * i, n3 = this.#h(s3 + 8), a3 = this.#h(s3 + 12);
    if (n3 === a3) return n3;
    const i3 = this.#t[s3], c4 = this.#t[s3 + 1], h4 = this.#t[s3 + 2], r3 = this.#t[s3 + 3], f4 = this.#t[s3 + 4], p5 = this.#t[s3 + 5], l2 = Math.hypot(h4 - i3, r3 - c4), e4 = t3.createLinearGradient(l2 > 0 ? i3 : i3 - f4 / 2, c4, l2 > 0 ? h4 : h4 + Math.max(f4, p5) / 2, r3);
    return e4.addColorStop(0, n3), e4.addColorStop(1, a3), e4;
  }
  #d(t3, o3, s3) {
    const n3 = this.#t, a3 = o3 * i, i3 = (s3 - 1) * i, c4 = n3[a3], h4 = n3[a3 + 1], r3 = n3[i3 + 2], f4 = n3[i3 + 3], p5 = r3 - c4, l2 = f4 - h4, e4 = p5 * p5 + l2 * l2, d4 = s3 - o3 + 1;
    this.#s.length < d4 * E2 && (this.#s = new Float32Array(d4 * E2 * 2));
    const S = this.#s;
    let w2 = 0;
    for (let u3 = 0; u3 < d4; u3++) {
      const y2 = u3 === d4 - 1, v2 = y2 ? i3 : a3 + u3 * i, X2 = n3[v2 + (y2 ? 2 : 0)], Y = n3[v2 + (y2 ? 3 : 1)];
      w2 = Math.max(w2, e4 > 0 ? c(((X2 - c4) * p5 + (Y - h4) * l2) / e4, 0, 1) : u3 / (d4 - 1));
      const P = u3 * E2, A2 = v2 + (y2 ? 12 : 8);
      S[P] = w2;
      for (let M2 = 0; M2 < 4; M2++) S[P + 1 + M2] = n3[A2 + M2];
    }
    const T2 = t3.createLinearGradient(c4, h4, r3, f4);
    this.#i(T2, 0);
    let C3 = 0;
    for (let u3 = 1; u3 < d4 - 1; u3++) O2(S, C3, u3, u3 + 1) || (this.#i(T2, u3), C3 = u3);
    return this.#i(T2, d4 - 1), T2;
  }
  #i(t3, o3) {
    const s3 = o3 * E2, n3 = this.#s;
    t3.addColorStop(n3[s3], this.#n(n3[s3 + 1], n3[s3 + 2], n3[s3 + 3], n3[s3 + 4]));
  }
  #f(t3, o3) {
    const s3 = o3 * i, n3 = this.#t[s3], a3 = this.#t[s3 + 1], i3 = this.#t[s3 + 2], c4 = this.#t[s3 + 3], h4 = Math.max(0, this.#t[s3 + 4]) / 2, r3 = Math.max(0, this.#t[s3 + 5]) / 2, f4 = i3 - n3, p5 = c4 - a3, l2 = Math.hypot(f4, p5);
    if (l2 <= 0) {
      const e4 = Math.max(h4, r3);
      t3.moveTo(n3 - e4, a3 - e4), t3.lineTo(n3 + e4, a3 - e4), t3.lineTo(n3 + e4, a3 + e4), t3.lineTo(n3 - e4, a3 + e4);
    } else {
      const e4 = -p5 / l2, d4 = f4 / l2;
      t3.moveTo(n3 + e4 * h4, a3 + d4 * h4), t3.lineTo(n3 - e4 * h4, a3 - d4 * h4), t3.lineTo(i3 - e4 * r3, c4 - d4 * r3), t3.lineTo(i3 + e4 * r3, c4 + d4 * r3);
    }
    t3.closePath();
  }
};
function O2(g, t3, o3, s3) {
  const n3 = t3 * E2, a3 = o3 * E2, i3 = s3 * E2, c4 = g[i3] - g[n3], h4 = c4 > 0 ? (g[a3] - g[n3]) / c4 : 0;
  for (let r3 = 1; r3 < E2; r3++) {
    const f4 = g[n3 + r3] + (g[i3 + r3] - g[n3 + r3]) * h4;
    if (Math.abs(g[a3 + r3] - f4) > G) return false;
  }
  return true;
}

// nodes-CIDxvDr7.js
var y = [1, 1, 1];
var F = class {
  #e;
  #material;
  constructor(i3 = e3) {
    this.#e = i3;
  }
  #i = new Float32Array(0);
  #o = 0;
  #r = y;
  #a = [];
  #s = [];
  #h = Promise.resolve();
  #n = null;
  #l = false;
  #t = 0;
  update(i3, a3, e4 = y) {
    this.#r = e4, this.#i = i3, this.#o = Math.min(a3, Math.floor(i3.length / a2));
  }
  loadImages(i3, a3) {
    if ((this.#l || !this.#n?.aborted) && D(this.#a, i3)) return this.#h;
    const e4 = ++this.#t;
    this.#n = a3, this.#l = false;
    const t3 = /* @__PURE__ */ new Map();
    for (const [s3, h4] of this.#a.entries()) {
      const n3 = this.#s[s3];
      n3 && t3.set(h4, n3);
    }
    for (const [s3, h4] of t3) i3.includes(s3) || h4.close();
    return this.#a = [...i3], this.#s = i3.map((s3) => t3.get(s3) ?? null), this.#h = Promise.all(i3.map((s3, h4) => this.#s[h4] ? void 0 : this.#m(s3, h4, a3, e4))).then(() => {
      e4 === this.#t && !a3.aborted && (this.#l = true);
    }), this.#h;
  }
  async #m(i3, a3, e4, t3) {
    try {
      const s3 = await fetch(i3, {
        signal: e4
      });
      if (!s3.ok) throw new Error(`Failed to load image: ${s3.status}`);
      const h4 = await createImageBitmap(await s3.blob());
      if (e4.aborted || t3 !== this.#t) {
        h4.close();
        return;
      }
      this.#s[a3] = h4;
    } catch {
      !e4.aborted && t3 === this.#t && (this.#s[a3] = null);
    }
  }
  imageAspect(slot) {
    const image = this.#s[slot];
    return image ? image.width / image.height : 1;
  }
  draw(i3) {
    this.#f(i3);
  }
  drawMarks(i3) {
    this.#f(i3, false);
  }
  drawThumbnails(i3) {
    this.#f(i3, true);
  }
  #drawMorph(ctx, x, y, hw, hh, photo, opaqueColor, alpha, phase) {
    ctx.save();
    ctx.globalAlpha = alpha;
    if (!photo || phase === 0) {
      ctx.fillStyle = opaqueColor;
      ctx.fillRect(x - hw, y - hh, hw * 2, hh * 2);
    } else {
      // Mix the two materials before applying the node opacity and its silhouette once.
      this.#material ??= document.createElement("canvas").getContext("2d", { colorSpace: "display-p3" });
      const material = this.#material;
      const scale = ctx.getTransform();
      const width = Math.max(1, Math.ceil(hw * 2 * scale.a));
      const height = Math.max(1, Math.ceil(hh * 2 * scale.d));
      if (material.canvas.width < width) material.canvas.width = width;
      if (material.canvas.height < height) material.canvas.height = height;
      material.clearRect(0, 0, width, height);
      material.fillStyle = opaqueColor;
      material.globalAlpha = 1 - phase;
      material.fillRect(0, 0, width, height);
      material.globalCompositeOperation = "lighter";
      material.globalAlpha = phase;
      const sourceWidth = Math.min(photo.width, photo.height * hw / hh);
      const sourceHeight = sourceWidth * hh / hw;
      material.drawImage(photo, (photo.width - sourceWidth) / 2, (photo.height - sourceHeight) / 2,
        sourceWidth, sourceHeight, 0, 0, width, height);
      material.globalCompositeOperation = "source-over";
      material.globalAlpha = 1;
      ctx.drawImage(material.canvas, 0, 0, width, height, x - hw, y - hh, hw * 2, hh * 2);
    }
    ctx.restore();
  }
  #f(i3, a3) {
    for (let e4 = 0; e4 < this.#o; e4++) {
      const t3 = e4 * a2;
      if (a3 !== undefined && isPhotoShape(this.#i[t3 + 3]) !== a3) continue;
      const s3 = this.#i[t3 + 2], h4 = this.#i[t3 + 7], n3 = this.#i[t3 + 8], c4 = this.#i[t3 + 9], w2 = this.#i[t3 + 10], E4 = this.#i[t3 + 11];
      if (s3 <= 0 || h4 <= 0 || w2 <= n3 || E4 <= c4) continue;
      const f4 = this.#i[t3], m2 = this.#i[t3 + 1], r3 = this.#i[t3 + 3], d4 = isPhotoShape(r3) ? this.#s[this.#i[t3 + c2]] : null, N2 = this.#e(this.#i[t3 + 4], this.#i[t3 + 5], this.#i[t3 + 6], h4), [u3, p5] = d4 ? U(s3, d4.width / d4.height) : [s3, s3];
      const morph = r3 >= t2.projectMorph;
      const phase = morph ? Math.min(1, r3 - t2.projectMorph) : 1;
      const hw = morph ? s3 + phase * (u3 - s3) : u3;
      const hh = morph ? s3 + phase * (p5 - s3) : p5;
      i3.save();
      i3.beginPath();
      i3.rect(n3, c4, w2 - n3, E4 - c4);
      i3.clip();
      if (r3 === t2.ring) {
        i3.strokeStyle = N2;
        i3.lineWidth = 1;
        i3.strokeRect(f4 - s3, m2 - s3, 2*s3, 2*s3);
      } else if (morph) {
        const color = this.#e(this.#i[t3 + 4], this.#i[t3 + 5], this.#i[t3 + 6], 1);
        this.#drawMorph(i3, f4, m2, hw, hh, d4, color, h4, phase);
      } else if (d4) {
        i3.globalAlpha = h4;
        i3.drawImage(d4, f4 - u3, m2 - p5, u3 * 2, p5 * 2);
      } else {
        // Native dots (0), square marks (1), legacy tips (4) and missing images.
        i3.fillStyle = N2;
        i3.fillRect(f4 - s3, m2 - s3, 2*s3, 2*s3);
      }
      const T2 = this.#i[t3 + _];
      if (isPhotoShape(r3) && T2 * phase > 0) {
        const gap = O * phase, I4 = hw + gap, O3 = hh + gap;
        i3.globalAlpha = 1;
        const S = this.#i[t3 + d2] ?? 0, b4 = (g) => this.#r[g] + (this.#i[t3 + 4 + g] - this.#r[g]) * S;
        i3.strokeStyle = this.#e(b4(0), b4(1), b4(2), T2 * phase);
        i3.lineWidth = 0.5;
        i3.strokeRect(f4 - I4, m2 - O3, I4 * 2, O3 * 2);
      }
      i3.restore();
    }
  }
  dispose() {
    this.#material = null;
    this.#i = new Float32Array(0), this.#o = 0, this.#a = [], this.#h = Promise.resolve(), this.#t++, this.#d();
  }
  #d() {
    for (const i3 of this.#s) i3?.close();
    this.#s = [];
  }
};
function D(o3, i3) {
  if (o3.length !== i3.length) return false;
  for (let a3 = 0; a3 < o3.length; a3++)
    if (o3[a3] !== i3[a3]) return false;
  return true;
}
function U(o3, i3) {
  return !Number.isFinite(i3) || i3 <= 0 ? [o3, o3] : i3 >= 1 ? [o3, o3 / i3] : [o3 * i3, o3];
}

// renderer-ObA0-sKL.js
var U2 = 16;
var X = 4;
var mt = m(o[r].surface.displayP3);
var B = new Float64Array(2);
var Ki = 2 * Math.PI / 3;
var D2 = 1 / 120;
var $ = 1 / 20;
var vt = class {
  kind = "canvas2d";
  paintedPageColour = false;
  #i;
  #t;
  #o;
  #n;
  #s;
  #e;
  #r;
  #h = 1;
  constructor(t3) {
    const s3 = t3.getContext("2d", {
      colorSpace: "display-p3"
    });
    if (!s3) throw new Error("Canvas2DRenderer requires a 2d context");
    this.#i = t3, this.#t = s3, this.#s = f2(s3), this.#o = new I2(this.#s), this.#n = new F(this.#s), this.#e = t3.width, this.#r = t3.height;
  }
  resize(t3, s3, n3) {
    this.#e = t3, this.#r = s3, this.#h = Math.max(n3, 1), this.#i.width = Math.round(t3 * this.#h), this.#i.height = Math.round(s3 * this.#h);
  }
  loadImages(t3, s3) {
    return this.#n.loadImages(t3, s3);
  }
  imageAspect(slot) {
    return this.#n.imageAspect(slot);
  }
  draw(t3) {
    this.#o.update(t3.edges, t3.edgeCount), this.#n.update(t3.nodes, t3.nodeCount, t3.outline), this.#t.save(), this.#t.setTransform(this.#h, 0, 0, this.#h, 0, 0), this.#t.globalAlpha = 1, this.#t.clearRect(0, 0, this.#e, this.#r), t3.background[3] > 0 && (this.#t.fillStyle = this.#s(...t3.background), this.#t.fillRect(0, 0, this.#e, this.#r)), this.#o.draw(this.#t, this.#e, this.#r);
    const s3 = t3.fade ?? 1;
    if (s3 < 1) {
      this.#n.drawMarks(this.#t);
      this.#t.globalCompositeOperation = "destination-in", this.#t.fillStyle = `rgba(0, 0, 0, ${s3})`, this.#t.fillRect(0, 0, this.#e, this.#r), this.#t.globalCompositeOperation = "source-over";
      const n3 = I(t3);
      n3 > 0 && (this.#t.globalAlpha = n3, this.#n.drawMarks(this.#t), this.#t.globalAlpha = 1);
      this.#n.drawThumbnails(this.#t);
    } else this.#n.draw(this.#t);
    this.#t.restore();
  }
  dispose() {
    this.#o.dispose(), this.#n.dispose();
  }
};

// surface-myOAtwnz.js
var b2 = class extends Error {
};
var h2 = "createWebGPUSurface.deviceLost";
async function w(o3, r3, p5, v2 = false) {
  if (r3.throwIfAborted(), !navigator.gpu) throw new b2("WebGPU is unavailable in this browser.");
  const s3 = await navigator.gpu.requestAdapter();
  if (r3.throwIfAborted(), !s3) throw new b2("No WebGPU adapter is available.");
  const e4 = await s3.requestDevice();
  r3.aborted && (e4.destroy(), r3.throwIfAborted());
  const a3 = o3.getContext("webgpu");
  if (!a3) throw e4.destroy(), new Error("The canvas cannot create a WebGPU context.");
  const c4 = v2 && matchMedia("(dynamic-range: high)").matches;
  c4 && a3.configure({
    device: e4,
    format: "rgba16float",
    toneMapping: {
      mode: "extended"
    }
  });
  const n3 = c4 && a3.getConfiguration?.()?.toneMapping?.mode === "extended";
  n3 && (o3.style.borderTopLeftRadius = "1px");
  let d4 = false;
  function u3(t3, g) {
    !d4 && !r3.aborted && p5(t3, g);
  }
  function f4(t3) {
    u3(t3.error.message, "createWebGPUSurface.uncapturedError");
  }
  function i3() {
    d4 || (d4 = true, n3 && (o3.style.borderTopLeftRadius = ""), r3.removeEventListener("abort", i3), e4.removeEventListener("uncapturederror", f4), a3.unconfigure(), e4.destroy());
  }
  return e4.addEventListener("uncapturederror", f4), r3.addEventListener("abort", i3, {
    once: true
  }), e4.lost.then((t3) => u3(t3.message || `WebGPU device lost: ${t3.reason}`, h2)), {
    kind: "webgpu",
    canvas: o3,
    device: e4,
    context: a3,
    format: n3 ? "rgba16float" : navigator.gpu.getPreferredCanvasFormat(),
    hdr: n3,
    dispose: i3
  };
}

// shader-7sCtY4bJ.js
var i2 = {
  color: {
    srcFactor: "one",
    dstFactor: "one-minus-src-alpha",
    operation: "add"
  },
  alpha: {
    srcFactor: "one",
    dstFactor: "one-minus-src-alpha",
    operation: "add"
  }
};
var h3 = {
  color: {
    srcFactor: "one-minus-dst-alpha",
    dstFactor: "one",
    operation: "add"
  },
  alpha: {
    srcFactor: "one-minus-dst-alpha",
    dstFactor: "one",
    operation: "add"
  }
};
async function s2(a3, r3, o3) {
  o3.throwIfAborted();
  const t3 = await fetch(a3, {
    signal: o3
  });
  if (o3.throwIfAborted(), !t3.ok) throw new Error(`Failed to load ${r3} shader: ${t3.status} ${t3.statusText}`);
  const n3 = await t3.text();
  return o3.throwIfAborted(), n3;
}
async function u(a3, r3, o3, t3) {
  const n3 = await s2(r3, o3, t3), c4 = await d3(a3, n3, o3);
  return t3.throwIfAborted(), c4;
}
async function d3(a3, r3, o3) {
  const t3 = a3.createShaderModule({
    code: r3,
    label: o3
  }), c4 = (await t3.getCompilationInfo()).messages.filter((e4) => e4.type === "error");
  if (c4.length > 0) throw new Error(`${o3} shader compilation failed:
${c4.map((e4) => `${e4.lineNum}:${e4.linePos} ${e4.message}`).join(`
`)}`);
  return t3;
}
function l(a3, r3) {
  let o3 = Math.max(1, a3);
  for (; o3 < r3; ) o3 *= 2;
  return o3;
}

// edges-YCRA0y8B.js
var p3 = Float32Array.BYTES_PER_ELEMENT;
var r2 = i * p3;
var f3 = class _f {
  static async create(t3, e4, a3, s3) {
    const i3 = await u(t3, new URL("./shaders/edges-D3622bAh.wgsl", import.meta.url), "graph edges", s3);
    s3.throwIfAborted();
    const o3 = await t3.createRenderPipelineAsync({
      label: "graph-edges",
      layout: "auto",
      vertex: {
        module: i3,
        entryPoint: "vertexMain",
        buffers: [{
          arrayStride: r2,
          stepMode: "instance",
          attributes: [{
            shaderLocation: 0,
            offset: 0,
            format: "float32x4"
          }, {
            shaderLocation: 1,
            offset: 16,
            format: "float32x4"
          }, {
            shaderLocation: 2,
            offset: 32,
            format: "float32x4"
          }, {
            shaderLocation: 3,
            offset: 48,
            format: "float32x4"
          }, {
            shaderLocation: 4,
            offset: 64,
            format: "float32x4"
          }]
        }]
      },
      fragment: {
        module: i3,
        entryPoint: "fragmentMain",
        targets: [{
          format: e4,
          blend: i2
        }]
      },
      primitive: {
        topology: "triangle-list"
      }
    });
    s3.throwIfAborted();
    const h4 = t3.createBuffer({
      label: "graph-edges-instances",
      size: r2,
      usage: GPUBufferUsage.VERTEX | GPUBufferUsage.COPY_DST
    }), u3 = t3.createBindGroup({
      label: "graph-edges-bind-group",
      layout: o3.getBindGroupLayout(0),
      entries: [{
        binding: 0,
        resource: {
          buffer: a3
        }
      }]
    });
    return new _f(t3, o3, u3, h4);
  }
  #r;
  #a;
  #i;
  #e;
  #s = 1;
  #t = 0;
  #joined = new Float32Array(0);
  constructor(t3, e4, a3, s3) {
    this.#r = t3, this.#a = e4, this.#i = a3, this.#e = s3;
  }
  update(t3, e4) {
    this.#t = Math.min(e4, Math.floor(t3.length / i));
    if (!this.#t) return;
    this.#o(this.#t);
    const size = this.#t * i;
    if (this.#joined.length < size) this.#joined = new Float32Array(this.#s * i);
    const joined = this.#joined;
    joined.set(t3.subarray(0, size));
    let prevX = 0, prevY = 0, prevLength = 0;
    for (let j = 0; j < size; j += i) {
      const dx = t3[j+2] - t3[j], dy = t3[j+3] - t3[j+1];
      const length = Math.hypot(dx,dy);
      // A value outside the supported miter range leaves the native cap.
      joined[j+6] = joined[j+7] = 4;
      if (j && t3[j+6] === 1 && length > .0001 && prevLength > .0001 &&
          t3[j] === t3[j-i+2] && t3[j+1] === t3[j-i+3]) {
        const denominator = prevLength * length + prevX*dx + prevY*dy;
        const slope = (prevX*dy - prevY*dx) / denominator;
        if (Math.abs(slope) <= 3) {
          joined[j-i+7] = slope;
          joined[j+6] = -slope;
        }
      }
      prevX = dx; prevY = dy; prevLength = length;
    }
    this.#r.queue.writeBuffer(this.#e, 0, joined.buffer, 0, this.#t * r2);
  }
  draw(t3) {
    this.#t !== 0 && (t3.setPipeline(this.#a), t3.setBindGroup(0, this.#i), t3.setVertexBuffer(0, this.#e), t3.draw(6, this.#t));
  }
  dispose() {
    this.#e.destroy(), this.#t = 0, this.#s = 0;
    this.#joined = new Float32Array(0);
  }
  #o(t3) {
    t3 <= this.#s || (this.#s = l(this.#s, t3), this.#e.destroy(), this.#e = this.#r.createBuffer({
      label: "graph-edges-instances",
      size: this.#s * r2,
      usage: GPUBufferUsage.VERTEX | GPUBufferUsage.COPY_DST
    }));
  }
};

// fontFamily-DUpol7iY.js
var o2 = {
  sans: ["PP Neue Montreal", "Noto Sans JP", "PP Neue Montreal Fallback", "system-ui", "sans-serif"],
  mono: ["Sohne Mono", "Noto Sans JP", "ui-monospace", "SFMono-Regular", "Menlo", "monospace"]
};

// nodes-Bwya_1kJ.js
var n2 = 128;
var T = "rgba8unorm";
var b3 = 4;
var x = class {
  #r;
  #d;
  #a;
  #e;
  #h = 1;
  #o = 0;
  #n = 0;
  #s = new Float32Array(0);
  #c = Promise.resolve();
  #t = /* @__PURE__ */ new Set();
  #i = /* @__PURE__ */ new Map();
  #u = /* @__PURE__ */ new Map();
  #l = new Float32Array(0);
  constructor(t3) {
    this.#r = t3, this.#d = t3.createSampler({
      label: "graph-node-texture-sampler",
      addressModeU: "clamp-to-edge",
      addressModeV: "clamp-to-edge",
      magFilter: "linear",
      minFilter: "linear",
      mipmapFilter: "linear"
    }), this.#a = this.#y(this.#h), this.#e = this.#a.createView({
      dimension: "2d-array"
    });
  }
  get sampler() {
    return this.#d;
  }
  get view() {
    return this.#e;
  }
  get version() {
    return this.#n;
  }
  load(t3, e4) {
    const s3 = this.#c.then(() => this.#f(t3, e4));
    return this.#c = s3.catch(() => {
    }), s3;
  }
  async #f(t3, e4) {
    e4.throwIfAborted();
    const s3 = /* @__PURE__ */ new Map();
    let i3 = this.#o;
    for (const r3 of t3)
      if (!(!r3 || this.#t.has(r3) || this.#i.has(r3) || s3.has(r3))) {
        if (i3 >= this.#r.limits.maxTextureArrayLayers) break;
        s3.set(r3, i3++);
      }
    this.#g(i3), this.#o = i3, this.#m(t3);
    const a3 = [...s3];
    await Promise.all(Array.from({
      length: b3
    }, () => this.#p(a3, t3, e4))), e4.throwIfAborted();
  }
  async #p(t3, e4, s3) {
    for (let i3 = t3.shift(); i3; i3 = t3.shift()) {
      const [a3, r3] = i3;
      try {
        const h4 = await this.#w(a3, r3, s3);
        this.#i.set(a3, r3), this.#u.set(a3, h4), this.#m(e4);
      } catch {
        s3.aborted || this.#t.add(a3);
      }
    }
  }
  #m(t3) {
    this.#s = Float32Array.from(t3, (e4) => this.#i.get(e4) ?? -1), this.#l = Float32Array.from(t3, (e4) => this.#u.get(e4) ?? 0);
  }
  layerFor(t3) {
    if (!Number.isFinite(t3) || t3 < 0) return -1;
    const e4 = Math.trunc(t3);
    return e4 < this.#s.length ? this.#s[e4] : -1;
  }
  aspectFor(t3) {
    if (!Number.isFinite(t3) || t3 < 0) return 0;
    const e4 = Math.trunc(t3);
    return e4 < this.#l.length ? this.#l[e4] : 0;
  }
  dispose() {
    this.#a.destroy(), this.#s = new Float32Array(0), this.#l = new Float32Array(0), this.#u.clear(), this.#t.clear(), this.#i.clear(), this.#o = 0, this.#h = 0;
  }
  #g(t3) {
    if (t3 <= this.#h) return;
    const e4 = Math.min(l(this.#h, t3), this.#r.limits.maxTextureArrayLayers), s3 = this.#y(e4);
    if (this.#o > 0) {
      const i3 = this.#r.createCommandEncoder({
        label: "graph-node-texture-copy"
      });
      i3.copyTextureToTexture({
        texture: this.#a
      }, {
        texture: s3
      }, {
        width: n2,
        height: n2,
        depthOrArrayLayers: this.#o
      }), this.#r.queue.submit([i3.finish()]);
    }
    this.#a.destroy(), this.#a = s3, this.#e = s3.createView({
      dimension: "2d-array"
    }), this.#h = e4, this.#n += 1;
  }
  async #w(t3, e4, s3) {
    s3.throwIfAborted();
    const i3 = await fetch(t3, {
      signal: s3
    });
    if (s3.throwIfAborted(), !i3.ok) throw new Error(`Failed to load graph thumbnail: ${i3.status} ${i3.statusText}`);
    const a3 = await createImageBitmap(await i3.blob());
    let r3, h4;
    try {
      s3.throwIfAborted(), r3 = a3.width / a3.height, h4 = await createImageBitmap(a3, {
        resizeWidth: n2,
        resizeHeight: n2,
        resizeQuality: "high"
      });
    } finally {
      a3.close();
    }
    try {
      s3.throwIfAborted(), this.#r.queue.copyExternalImageToTexture({
        source: h4
      }, {
        texture: this.#a,
        origin: {
          x: 0,
          y: 0,
          z: e4
        },
        colorSpace: "display-p3"
      }, {
        width: n2,
        height: n2,
        depthOrArrayLayers: 1
      });
    } finally {
      h4.close();
    }
    return Number.isFinite(r3) && r3 > 0 ? r3 : 0;
  }
  #y(t3) {
    return this.#r.createTexture({
      label: "graph-node-textures",
      dimension: "2d",
      format: T,
      size: {
        width: n2,
        height: n2,
        depthOrArrayLayers: t3
      },
      usage: GPUTextureUsage.TEXTURE_BINDING | GPUTextureUsage.COPY_DST | GPUTextureUsage.COPY_SRC | GPUTextureUsage.RENDER_ATTACHMENT
    });
  }
};
var E3 = Float32Array.BYTES_PER_ELEMENT;
var u2 = a2 * E3;
var p4 = class _p {
  static async create(t3, e4, s3, i3) {
    const a3 = await u(t3, new URL("./shaders/nodes-Bn_GbK6F.wgsl?v=7928f95c", import.meta.url), "graph nodes", i3);
    i3.throwIfAborted();
    const r3 = await t3.createRenderPipelineAsync({
      label: "graph-nodes",
      layout: "auto",
      vertex: {
        module: a3,
        entryPoint: "vertexMain",
        buffers: [{
          arrayStride: u2,
          stepMode: "instance",
          attributes: [{
            shaderLocation: 0,
            offset: 0,
            format: "float32x4"
          }, {
            shaderLocation: 1,
            offset: 16,
            format: "float32x4"
          }, {
            shaderLocation: 2,
            offset: 32,
            format: "float32x4"
          }, {
            shaderLocation: 3,
            offset: 48,
            format: "float32x4"
          }]
        }]
      },
      fragment: {
        module: a3,
        entryPoint: "fragmentMain",
        targets: [{
          format: e4,
          blend: i2
        }]
      },
      primitive: {
        topology: "triangle-list"
      }
    });
    i3.throwIfAborted();
    const h4 = new x(t3), c4 = t3.createBuffer({
      label: "graph-nodes-instances",
      size: u2,
      usage: GPUBufferUsage.VERTEX | GPUBufferUsage.COPY_DST
    });
    return new _p(t3, r3, s3, h4, c4);
  }
  #r;
  #d;
  #a;
  #e;
  #h;
  #o;
  #n;
  #s = new Float32Array(a2);
  #c = 1;
  #t = 0;
  #i = 0;
  #u = 0;
  constructor(t3, e4, s3, i3, a3) {
    this.#r = t3, this.#d = e4, this.#a = s3, this.#e = i3, this.#h = this.#f(), this.#o = i3.version, this.#n = a3;
  }
  loadImages(t3, e4) {
    return this.#e.load(t3, e4);
  }
  imageAspect(slot) {
    return this.#e.aspectFor(slot) || 1;
  }
  update(t3, e4, s3, layered) {
    if (this.#t = Math.min(e4, Math.floor(t3.length / a2)), this.#i = 0, this.#u = 0, this.#t === 0) return;
    this.#p(s3 > 0 ? this.#t * 2 : this.#t);
    let i3 = 0;
    // Fade only the marks during transitions. Settled frames are already
    // depth-sorted and every shape shares the same instanced node pipeline.
    for (const a3 of layered ? [false, true] : [null]) {
      for (let r3 = 0; r3 < this.#t; r3++) {
        const h4 = r3 * a2;
        if (a3 !== null && isPhotoShape(t3[h4 + 3]) !== a3) continue;
        this.#s.set(t3.subarray(h4, h4 + a2), i3 * a2);
        const c4 = i3 * a2, l2 = this.#s[c4 + c2];
        this.#s[c4 + c2] = this.#e.layerFor(l2), this.#s[c4 + e2] = this.#e.aspectFor(l2), i3++;
      }
      if (a3 === false) this.#i = i3;
    }
    if (s3 > 0) {
      const a3 = this.#i * a2, r3 = this.#t * a2;
      this.#s.copyWithin(r3, 0, a3);
      for (let h4 = r3; h4 < r3 + a3; h4 += a2) this.#s[h4 + 7] *= s3;
      this.#u = this.#i;
    }
    this.#r.queue.writeBuffer(this.#n, 0, this.#s.buffer, 0, (this.#t + this.#u) * u2);
  }
  draw(t3) {
    this.#l(t3, 0, this.#t);
  }
  drawMarks(t3) {
    this.#l(t3, 0, this.#i);
  }
  drawThumbnails(t3) {
    this.#l(t3, this.#i, this.#t - this.#i);
  }
  drawBoost(t3) {
    this.#l(t3, this.#t, this.#u);
  }
  #l(t3, e4, s3) {
    s3 !== 0 && (this.#o !== this.#e.version && (this.#h = this.#f(), this.#o = this.#e.version), t3.setPipeline(this.#d), t3.setBindGroup(0, this.#h), t3.setVertexBuffer(0, this.#n), t3.draw(6, s3, 0, e4));
  }
  dispose() {
    this.#e.dispose(), this.#n.destroy(), this.#t = 0, this.#i = 0, this.#u = 0, this.#c = 0;
  }
  #f() {
    return this.#r.createBindGroup({
      label: "graph-nodes-bind-group",
      layout: this.#d.getBindGroupLayout(0),
      entries: [{
        binding: 0,
        resource: {
          buffer: this.#a
        }
      }, {
        binding: 1,
        resource: this.#e.sampler
      }, {
        binding: 2,
        resource: this.#e.view
      }]
    });
  }
  #p(t3) {
    t3 <= this.#c || (this.#c = l(this.#c, t3), this.#n.destroy(), this.#n = this.#r.createBuffer({
      label: "graph-nodes-instances",
      size: this.#c * u2,
      usage: GPUBufferUsage.VERTEX | GPUBufferUsage.COPY_DST
    }), this.#s = new Float32Array(this.#c * a2));
  }
};

// viewport-BKeGopHj.js
var M = class {
  buffer;
  #t;
  #e = new Float32Array([0, 0, 1, 1, 1, 1, 1, 1]);
  #a = this.#e.subarray(4, 7);
  #s = false;
  constructor(t3) {
    this.#t = t3, this.buffer = t3.device.createBuffer({
      label: "graph-viewport",
      size: 32,
      usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST
    });
  }
  get pixelRatio() {
    return this.#e[2];
  }
  resize(t3, e4, c4) {
    const i3 = Math.max(1, t3), a3 = Math.max(1, e4), o3 = this.#t.device.limits.maxTextureDimension2D, r3 = Math.min(Math.max(c4, 1), o3 / i3, o3 / a3), h4 = Math.max(1, Math.min(o3, Math.round(i3 * r3))), l2 = Math.max(1, Math.min(o3, Math.round(a3 * r3))), d4 = h4 / i3, f4 = l2 / a3;
    this.#t.canvas.width = h4, this.#t.canvas.height = l2, this.#t.context.configure({
      device: this.#t.device,
      format: this.#t.format,
      alphaMode: "premultiplied",
      colorSpace: "display-p3",
      toneMapping: {
        mode: this.#t.hdr ? "extended" : "standard"
      }
    }), this.#e[0] = i3, this.#e[1] = a3, this.#e[2] = d4, this.#e[3] = f4, this.#t.device.queue.writeBuffer(this.buffer, 0, this.#e);
  }
  setOutline(t3 = [1, 1, 1]) {
    t3.every((e4, c4) => this.#a[c4] === Math.fround(e4)) || (this.#a.set(t3), this.#t.device.queue.writeBuffer(this.buffer, 16, this.#e, 4, 4));
  }
  draw(t3, e4, c4) {
    const i3 = this.#t.device.createCommandEncoder({
      label: "graph-render"
    });
    c4?.(i3);
    const a3 = i3.beginRenderPass({
      label: "graph-pass",
      colorAttachments: [{
        view: this.#t.context.getCurrentTexture().createView(),
        clearValue: {
          r: t3[0] * t3[3],
          g: t3[1] * t3[3],
          b: t3[2] * t3[3],
          a: t3[3]
        },
        loadOp: "clear",
        storeOp: "store"
      }]
    });
    e4(a3), a3.end(), this.#t.device.queue.submit([i3.finish()]);
  }
  dispose() {
    this.#s || (this.#s = true, this.buffer.destroy(), this.#t.dispose());
  }
};

// pointer-B5TvE967.js
var ve = {
  color: {
    srcFactor: "zero",
    dstFactor: "constant",
    operation: "add"
  },
  alpha: {
    srcFactor: "zero",
    dstFactor: "constant",
    operation: "add"
  }
};
var D3 = class _D {
  static async create(e4, t3, i3) {
    const r3 = await u(e4, new URL("./shaders/fade-B68uA3tH.wgsl", import.meta.url), "graph fade", i3);
    i3.throwIfAborted();
    const o3 = await e4.createRenderPipelineAsync({
      label: "graph-fade",
      layout: "auto",
      vertex: {
        module: r3,
        entryPoint: "vertexMain"
      },
      fragment: {
        module: r3,
        entryPoint: "fragmentMain",
        targets: [{
          format: t3,
          blend: ve
        }]
      },
      primitive: {
        topology: "triangle-list"
      }
    });
    return new _D(o3);
  }
  #e;
  constructor(e4) {
    this.#e = e4;
  }
  draw(e4, t3) {
    e4.setPipeline(this.#e), e4.setBlendConstant([t3, t3, t3, t3]), e4.draw(3);
  }
};
var R = "rgba16float";
var I3 = "r16float";
function Ae(a3, e4, t3, i3, r3, o3, u3) {
  const f4 = [], p5 = (y2, P) => {
    const E4 = a3.createTexture({
      label: `graph-fluid-${y2}`,
      size: [o3, u3],
      format: P,
      usage: GPUTextureUsage.RENDER_ATTACHMENT | GPUTextureUsage.TEXTURE_BINDING
    });
    return f4.push(E4), E4.createView();
  }, d4 = p5("state", R), x2 = p5("advected", R), c4 = p5("divergence", I3), h4 = p5("pressure", I3), b4 = p5("pressure-next", I3), m2 = p5("cells", R), g = {
    binding: 0,
    resource: {
      buffer: t3.uniform
    }
  }, s3 = (y2, P) => a3.createBindGroup({
    layout: y2.getBindGroupLayout(0),
    entries: [g, ...P]
  });
  return {
    width: o3,
    height: u3,
    textures: f4,
    views: {
      state: d4,
      cells: m2,
      advected: x2,
      divergence: c4,
      pressure: [h4, b4]
    },
    passes: {
      advect: s3(e4.advect, [{
        binding: 1,
        resource: {
          buffer: t3.splats
        }
      }, {
        binding: 2,
        resource: d4
      }, {
        binding: 3,
        resource: i3.sampler
      }]),
      divergence: s3(e4.divergence, [{
        binding: 2,
        resource: x2
      }]),
      pressure: [s3(e4.pressure, [{
        binding: 4,
        resource: h4
      }, {
        binding: 5,
        resource: c4
      }]), s3(e4.pressure, [{
        binding: 4,
        resource: b4
      }, {
        binding: 5,
        resource: c4
      }])],
      project: s3(e4.project, [{
        binding: 2,
        resource: x2
      }, {
        binding: 4,
        resource: h4
      }]),
      cell: s3(e4.cell, [{
        binding: 2,
        resource: d4
      }, {
        binding: 6,
        resource: {
          buffer: i3.text
        }
      }]),
      composite: s3(e4.composite, [{
        binding: 2,
        resource: d4
      }, {
        binding: 3,
        resource: i3.sampler
      }, {
        binding: 7,
        resource: i3.texture.createView()
      }, {
        binding: 8,
        resource: m2
      }, {
        binding: 9,
        resource: r3.texture.createView()
      }])
    }
  };
}
var Te = `${["e\u02E3", "d/dx e\u02E3=e\u02E3", "1 2 4 8 16 32 64 128 256 512 1024", "2\xB9\u2070=1024", "N(t)=N\u2080e^(rt)", "dN/dt=rN", "a\u2099=a\u2080\xB7r\u207F", "\u03A32^k=2\u207F\u207A\xB9\u22121", "f(n+1)=2\xB7f(n)", "lim(1+x/n)\u207F=e\u02E3", "P=P\u2080(1+r)^t", "log\u2082(2\u207F)=n", "ln(e\u02E3)=x", "e\u22482.718281828", "O(2\u207F)", "x\u2192\u221E", "10\xB3 10\u2076 10\u2079 10\xB9\xB2", "e^(i\u03B8)=cos\u03B8+i\xB7sin\u03B8", "x\u207F\u207A\xB9", "2^2^2^2=65536", "F\u2099\u2248\u03C6\u207F/\u221A5", "\u222Bf(x)dx=F(b)\u2212F(a)", "e^i\u03C0+1=0", "\u2207\xB7E=\u03C1/\u03B5\u2080", "\u2202u/\u2202t=\u03B1\u2207\xB2u", "\u03A3k=n(n+1)/2", "x\xB2+y\xB2=r\xB2", "\u03B6(s)=\u03A31/n\u02E2", "\u03C6=(1+\u221A5)/2", "dy/dx=ky", "n!\u2248\u221A(2\u03C0n)(n/e)\u207F", "\u222EB\xB7dl=\u03BC\u2080I", "P(A|B)=P(B|A)P(A)/P(B)", "\u2200\u03B5>0\u2203\u03B4>0", "e\u02E3=\u03A3x\u207F/n!", "\u0394x\xB7\u0394p\u2265\u0127/2", "sin\xB2\u03B8+cos\xB2\u03B8=1", "lim(1+1/n)\u207F=e", "det(A\u2212\u03BBI)=0", "\u27E8\u03C8|\u03C6\u27E9", "O(n\xB7log n)", "\u2202\xB2f/\u2202x\u2202y", "a\xB2+b\xB2=c\xB2", "f(x+h)\u2248f(x)+hf\u2032(x)"].join("  ")}  `;
var Z = [{
  glyph: "\uE000",
  large: false,
  filled: true
}, {
  glyph: "\uE001",
  large: false,
  filled: true
}, {
  glyph: "\uE002",
  large: false,
  filled: false
}, {
  glyph: "\uE003",
  large: false,
  filled: false
}, {
  glyph: "\uE004",
  large: true,
  filled: false
}, {
  glyph: "\uE005",
  large: true,
  filled: false
}, {
  glyph: "\uE006",
  large: true,
  filled: true
}, {
  glyph: "\uE007",
  large: true,
  filled: true
}];
var J = {
  small: 13,
  large: 22
};
var Q = {
  small: 2.5,
  large: 3.5
};
var Se = [" ", "\uE000", "\uE001", ":", "\uE002", "-", "\uE003", "=", "+", "\xD7", "\uE004", "*", "\uE005", "\u2248", "\u2211", "\u222B", "\uE006", "\u2202", "\u2207", "\uE007", "#", "\u2588"].join("");
var Le = "\u2588";
var F2 = {
  width: 30,
  height: 48
};
function ee(a3) {
  const e4 = Math.max(4, Math.round(a3));
  return {
    width: Math.round(e4 * (F2.width / F2.height)),
    height: e4
  };
}
var C2 = 16;
var ne = (a3) => `300 ${a3}px ${o2.mono.join(", ")}`;
async function Re(a3) {
  await document.fonts.load(ne(16)).catch(() => []), a3.throwIfAborted();
}
function Ue(a3, e4) {
  const t3 = e4 / F2.height, i3 = [...Te], r3 = [...Se], o3 = [.../* @__PURE__ */ new Set([" ", ...Z.map(({
    glyph: c4
  }) => c4), ...i3, ...r3])], u3 = new Map(Z.map((c4) => [c4.glyph, c4])), f4 = Math.ceil(o3.length / C2), p5 = document.createElement("canvas");
  p5.width = a3 * C2, p5.height = e4 * f4;
  const d4 = p5.getContext("2d");
  if (!d4) throw new Error("No 2D context for the graph glyphs.");
  d4.fillStyle = "white", d4.textAlign = "center", d4.textBaseline = "middle", d4.font = ne(e4 * 0.62);
  for (const [c4, h4] of o3.entries()) {
    const b4 = c4 % C2 * a3, m2 = Math.floor(c4 / C2) * e4;
    d4.save(), d4.beginPath(), d4.rect(b4, m2, a3, e4), d4.clip();
    const g = u3.get(h4);
    g ? Be(d4, b4 + a3 / 2, m2 + e4 / 2, g, t3) : h4 === Le ? d4.fillRect(b4 + 2 * t3, m2 + 4 * t3, a3 - 4 * t3, e4 - 8 * t3) : d4.fillText(h4, b4 + a3 / 2, m2 + e4 * 0.54), d4.restore();
  }
  const x2 = new Map(o3.map((c4, h4) => [c4, h4]));
  return {
    canvas: p5,
    slot: {
      width: a3,
      height: e4
    },
    columns: C2,
    rows: f4,
    glyphCount: o3.length,
    text: Uint32Array.from([...i3, ...r3], (c4) => x2.get(c4)),
    expressionLength: i3.length,
    rampLength: r3.length
  };
}
function Be(a3, e4, t3, i3, r3) {
  const o3 = (i3.large ? J.large : J.small) * r3, u3 = (i3.large ? Q.large : Q.small) * r3, f4 = i3.filled ? o3 : o3 - u3;
  a3.beginPath();
  a3.rect(e4 - f4 / 2, t3 - f4 / 2, f4, f4);
  if (i3.filled) {
    a3.fill();
    return;
  }
  a3.strokeStyle = "white", a3.lineWidth = u3, a3.stroke();
}
var Ce = class {
  atlas;
  texture;
  text;
  sampler;
  constructor(e4, t3) {
    this.atlas = t3, this.text = e4.createBuffer({
      label: "graph-glyph-text",
      size: t3.text.byteLength,
      usage: GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_DST
    }), e4.queue.writeBuffer(this.text, 0, t3.text), this.texture = e4.createTexture({
      label: "graph-glyphs",
      size: [t3.canvas.width, t3.canvas.height],
      format: "r8unorm",
      usage: GPUTextureUsage.TEXTURE_BINDING | GPUTextureUsage.COPY_DST | GPUTextureUsage.RENDER_ATTACHMENT
    }), e4.queue.copyExternalImageToTexture({
      source: t3.canvas
    }, {
      texture: this.texture
    }, [t3.canvas.width, t3.canvas.height]), this.sampler = e4.createSampler({
      magFilter: "linear",
      minFilter: "linear"
    });
  }
  dispose() {
    this.text.destroy(), this.texture.destroy();
  }
};
function Ge(a3) {
  return s2(new URL("./shaders/glyph-glitch-B2Z5f8XO.wgsl", import.meta.url), "graph glyph glitch", a3);
}
async function Ie(a3, e4, t3, i3, r3) {
  const o3 = await Promise.all([e4, s2(t3, i3, r3)]);
  return d3(a3, o3.join(`
`), i3);
}
function G2(a3, e4, t3, i3) {
  const r3 = a3.beginRenderPass({
    colorAttachments: [{
      view: e4,
      loadOp: "clear",
      storeOp: "store"
    }]
  });
  r3.setPipeline(t3), r3.setBindGroup(0, i3), r3.draw(3), r3.end();
}
var Oe = 16;
var te = 60;
var z = class _z {
  static async create(e4, t3, i3, r3) {
    const o3 = Re(r3), u3 = await Ie(e4, Promise.all([Ge(r3), s2(new URL("./shaders/fluid-ambient-DZxvUrJl.wgsl", import.meta.url), "graph fluid ambient", r3)]).then((m2) => m2.join(`
`)), new URL("./shaders/fluid-C2hBBz1h.wgsl", import.meta.url), "graph fluid", r3);
    r3.throwIfAborted();
    const f4 = (m2, g, s3) => e4.createRenderPipelineAsync({
      label: `graph-fluid-${m2}`,
      layout: "auto",
      vertex: {
        module: u3,
        entryPoint: "vertexMain"
      },
      fragment: {
        module: u3,
        entryPoint: m2,
        targets: [g],
        constants: s3
      }
    }), [p5, d4, x2, c4, h4, b4] = await Promise.all([f4("advectMain", {
      format: R
    }), f4("divergenceMain", {
      format: I3
    }), f4("pressureMain", {
      format: I3
    }), f4("projectMain", {
      format: R
    }), f4("cellMain", {
      format: R
    }), f4("compositeMain", {
      format: t3,
      blend: h3
    }, {
      hdr: Number(i3)
    })]);
    return await o3, new _z(e4, {
      advect: p5,
      divergence: d4,
      pressure: x2,
      project: c4,
      cell: h4,
      composite: b4
    });
  }
  #e;
  #t;
  #s;
  #i;
  #o;
  #r;
  #a = new Float32Array(te);
  #n;
  #c = 1;
  #u = 1;
  #l = 1;
  #d = false;
  #f = false;
  #h = 0;
  constructor(e4, t3) {
    this.#e = e4, this.#t = t3, this.#o = e4.createBuffer({
      label: "graph-fluid-uniforms",
      size: te * Float32Array.BYTES_PER_ELEMENT,
      usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST
    }), this.#r = e4.createBuffer({
      label: "graph-fluid-splats",
      size: U2 * X * Float32Array.BYTES_PER_ELEMENT,
      usage: GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_DST
    });
  }
  resize(e4, t3, i3) {
    this.#c = Math.max(1, e4), this.#u = Math.max(1, t3), this.#l = i3;
  }
  update(e4) {
    const t3 = performance.now(), i3 = e4 !== void 0 && Math.max(e4.intensity, e4.ambientIntensity) >= 0.01;
    i3 && !this.#d && this.#g(), this.#d = i3;
    const r3 = Math.min((t3 - this.#h) / 1e3, 1 / 30);
    if (this.#h = t3, !e4 || !i3) return;
    this.#f = e4.moving;
    const o3 = this.#l, u3 = ee(e4.glyphSize), f4 = Math.max(1, Math.round(u3.width * o3)), p5 = Math.max(1, Math.round(u3.height * o3)), d4 = ee(e4.settings.fluidAmbientGlyphSize), x2 = Math.max(1, Math.round(d4.width * o3)), c4 = Math.max(1, Math.round(d4.height * o3)), h4 = this.#s = this.#m(this.#s, f4, p5), b4 = this.#i = this.#m(this.#i, x2, c4), m2 = this.#b(Math.ceil(this.#c / u3.width), Math.ceil(this.#u / u3.height), h4, b4), {
      atlas: g
    } = h4, {
      settings: s3
    } = e4, y2 = t3 / 1e3 % 1e3, P = Math.ceil(this.#c / d4.width), E4 = Math.ceil(this.#u / d4.height), U3 = P * E4, L = Math.floor(Math.min(s3.fluidAmbient, U3)), B2 = y2 * s3.fluidAmbientSpeed, T2 = Math.floor(B2);
    this.#a.set([m2.width, m2.height, u3.width, u3.height, ...e4.tone, 1, r3, e4.splatCount, this.#l, g.expressionLength, g.rampLength, g.columns, g.rows, y2, g.glyphCount, s3.fluidRadius, s3.fluidForce, s3.fluidDye, s3.fluidFade, s3.fluidTurbulence, s3.fluidToneLift, s3.fluidEdgeLift, s3.fluidGlitch, s3.fluidTumble, L, e4.intensity, s3.fluidAir, s3.fluidMask, Number(s3.fluidFlat), Number(s3.fluidMarksOnly), s3.fluidHdrShare, s3.fluidHdrIntensity, s3.fluidHdrVariance, s3.fluidOpacity, s3.fluidAmbientOpacity, B2 - T2, d4.width, d4.height, s3.fluidAmbientSizeVariety, Number(s3.fluidAmbientMarksOnly), s3.fluidAmbientTumble, s3.fluidAmbientHdrShare, s3.fluidAmbientHdrIntensity, s3.fluidAmbientHdrVariance, s3.fluidGlyphFade, s3.fluidAmbientFade, s3.fluidAmbientToneLift, s3.fluidMaskScale, s3.fluidMaskSpeed, s3.fluidMaskGrain, Number(s3.fluidMaskView), e4.ambientIntensity, P, E4, T2, T2 * L % U3, 0, 0]), this.#e.queue.writeBuffer(this.#o, 0, this.#a), e4.splatCount > 0 && this.#e.queue.writeBuffer(this.#r, 0, e4.splats.buffer, e4.splats.byteOffset, e4.splatCount * X * Float32Array.BYTES_PER_ELEMENT);
  }
  prepare(e4) {
    const t3 = this.#n;
    if (!this.#d || !t3) return;
    const {
      views: i3,
      passes: r3
    } = t3, o3 = this.#t;
    this.#f && this.#p(e4, t3), G2(e4, i3.cells, o3.cell, r3.cell);
  }
  #p(e4, {
    views: t3,
    passes: i3
  }) {
    const r3 = this.#t;
    G2(e4, t3.advected, r3.advect, i3.advect), G2(e4, t3.divergence, r3.divergence, i3.divergence);
    for (let o3 = 0; o3 < Oe; o3++) G2(e4, t3.pressure[(o3 + 1) % 2], r3.pressure, i3.pressure[o3 % 2]);
    G2(e4, t3.state, r3.project, i3.project);
  }
  draw(e4) {
    !this.#d || !this.#n || (e4.setPipeline(this.#t.composite), e4.setBindGroup(0, this.#n.passes.composite), e4.draw(3));
  }
  dispose() {
    this.#o.destroy(), this.#r.destroy(), this.#s?.dispose(), this.#i?.dispose(), this.#g(), this.#d = false;
  }
  #g() {
    for (const e4 of this.#n?.textures ?? []) e4.destroy();
    this.#n = void 0;
  }
  #m(e4, t3, i3) {
    const r3 = e4?.atlas.slot;
    return e4 && r3?.width === t3 && r3.height === i3 ? e4 : (e4?.dispose(), this.#g(), new Ce(this.#e, Ue(t3, i3)));
  }
  #b(e4, t3, i3, r3) {
    return this.#n?.width === e4 && this.#n.height === t3 ? this.#n : (this.#g(), this.#n = Ae(this.#e, this.#t, {
      uniform: this.#o,
      splats: this.#r
    }, i3, r3, e4, t3), this.#n);
  }
};
var q = class _q {
  static async create(e4, t3) {
    const i3 = new M(e4), r3 = D3.create(e4.device, e4.format, t3), o3 = f3.create(e4.device, e4.format, i3.buffer, t3), u3 = p4.create(e4.device, e4.format, i3.buffer, t3);
    try {
      const [f4, p5, d4] = await Promise.all([r3, o3, u3]);
      return t3.throwIfAborted(), new _q(e4, i3, p5, d4, f4);
    } catch (f4) {
      for (const p5 of [o3, u3]) p5.then((d4) => d4.dispose(), () => {
      });
      throw i3.dispose(), f4;
    }
  }
  kind = "webgpu";
  #e;
  #t;
  #s;
  #i;
  #o;
  #r;
  #a;
  #n = /* @__PURE__ */ new Set();
  #c = new AbortController();
  #u = [1, 1];
  #l = 1;
  #d = (e4) => {
    this.#s.draw(e4);
    if (this.#l < 1) {
      this.#i.drawMarks(e4);
      this.#o.draw(e4, this.#l);
      this.#i.drawBoost(e4);
      this.#i.drawThumbnails(e4);
    } else this.#i.draw(e4);
    this.#a?.draw(e4);
  };
  #f = (e4) => {
    this.#a?.prepare(e4);
  };
  #h = false;
  constructor(e4, t3, i3, r3, o3) {
    this.#e = e4, this.#t = t3, this.#s = i3, this.#i = r3, this.#o = o3, this.resize(e4.canvas.clientWidth || e4.canvas.width || 1, e4.canvas.clientHeight || e4.canvas.height || 1, 1);
  }
  get paintedPageColour() {
    return this.#r?.painting ?? false;
  }
  resize(e4, t3, i3) {
    this.#t.resize(e4, t3, i3), this.#u = [e4, t3], this.#a?.resize(e4, t3, this.#t.pixelRatio);
  }
  loadImages(e4, t3) {
    return this.#i.loadImages(e4, t3);
  }
  imageAspect(slot) {
    return this.#i.imageAspect(slot);
  }
  draw(e4) {
    this.#l = e4.fade ?? 1;
    this.#s.update(e4.edges, e4.edgeCount), this.#i.update(e4.nodes, e4.nodeCount, I(e4), this.#l < 1), this.#t.setOutline(e4.outline), e4.fluid && this.#p("fluid", (t3) => z.create(this.#e.device, this.#e.format, this.#e.hdr, t3), (t3) => {
      t3.resize(...this.#u, this.#t.pixelRatio), this.#a = t3;
    }), this.#a?.update(e4.fluid), void 0, this.#t.draw(e4.background, this.#d, this.#f);
  }
  dispose() {
    this.#h || (this.#h = true, this.#c.abort(), this.#s.dispose(), this.#i.dispose(), this.#r?.dispose(), this.#a?.dispose(), this.#t.dispose());
  }
  #p(e4, t3, i3) {
    if (this.#n.has(e4)) return;
    this.#n.add(e4);
    const r3 = this.#c.signal;
    t3(r3).then((o3) => {
      this.#h ? o3.dispose() : i3(o3);
    }, (o3) => {
      r3.aborted || console.error(`Fall 2026 graph ${e4} failed to load`, o3);
    });
  }
};
async function Xe(a3, e4, t3, i3, r3 = false) {
  if (t3.throwIfAborted(), e4 === "canvas2d") return new vt(a3);
  if (a()) throw new b2("WebGPU is disabled by ?no-webgpu.");
  const o3 = await w(a3, t3, i3, r3);
  try {
    return await q.create(o3, t3);
  } catch (u3) {
    throw o3.dispose(), u3;
  }
}
export {
  vt as CanvasRenderer,
  Xe as createRenderer
};
