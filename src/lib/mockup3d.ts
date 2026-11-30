/**
 * The 3D box on /free-mockup, drawn with three.js in the visitor's browser (no server, no paid service).
 * MockupViewer.tsx loads this file only on that page, so three.js never slows down the rest of the site.
 *
 * Axes: L (length) runs along x, W (width) along z, H (height) along y. The front of the box faces +z.
 * Every panel is a thin slab whose printed (outside) face is its +z face before it is turned into place.
 */
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";

export type BoxStyle = "mailer" | "tuck" | "rigid" | "shipping" | "magnetic" | "sleeve" | "pillow" | "hexagon" | "display";
export type LogoInk = "original" | "white" | "black" | "gold" | "silver";
export type Finish = "matte" | "gloss" | "soft";
export type SceneKind = "studio" | "desk" | "marble" | "shelf" | "dark";
export type InsertType = "none" | "dividers" | "foam" | "card";
export type ProductType = "none" | "jar" | "bottle" | "tube" | "carton";
export type ArtMode = "cover" | "wrap" | "pattern";

export type MockupConfig = {
  style: BoxStyle;
  /** Length, width and height in millimetres. */
  mm: { l: number; w: number; h: number };
  colour: string;
  kraft: boolean;
  /** Inside board colour and print: a logo inside the lid, or a small logo pattern on every inside face. */
  inside: { colour: string; kraft: boolean; print: "none" | "logo" | "pattern" };
  /** What sits inside: card dividers, foam or a card platform with product cut-outs. */
  insert: { type: InsertType; spaces: number };
  finish: Finish;
  /** The logo, already trimmed and with its background removed (see MockupStudio). */
  logo: HTMLCanvasElement | null;
  /** Brand name drawn when there is no logo file. */
  text: string;
  font: string;
  ink: LogoInk;
  /** Logo width as a share of the face, 0.2 to 0.9. */
  logoScale: number;
  print: { top: boolean; front: boolean; sides: boolean };
  /** A full design printed over the board: on each side, wrapped around the sides, or repeated as a pattern. */
  art: { img: HTMLImageElement | null; mode: ArtMode; scale: number };
  /** A clear window cut into the lid or the front. */
  window: "none" | "top" | "front";
  /** The customer's product, shown in each space of the insert. */
  product: { type: ProductType; colour: string };
  /** Extra text, special logo finishes and finishing touches. */
  extras: {
    tagline: string;
    website: string;
    recycle: boolean;
    logoFx: "print" | "spot" | "emboss" | "deboss";
    ribbon: string | null;
    sticker: boolean;
    tissue: string | null;
    tissueLogo: boolean;
  };
};

type FaceOpts = { wrap?: { u0: number; P: number }; window?: boolean; face?: "top" | "front" | "back" | "side" };

/** Small lines of text: the tagline under the front logo, the web address and recycling mark on the back and sides. */
function drawLines(g: CanvasRenderingContext2D, cfg: MockupConfig, pw: number, ph: number, opts: FaceOpts, markBottom: number) {
  const x = cfg.extras;
  const ink = cfg.art.img ? "#1d1422" : isDark(cfg.kraft ? KRAFT : cfg.colour) ? "#ffffff" : "#1d1422";
  g.save();
  g.fillStyle = ink;
  g.textAlign = "center";
  g.textBaseline = "middle";
  const fit = (t: string, size: number, maxW: number) => {
    g.font = `600 ${size}px ${cfg.font}`;
    const w = g.measureText(t).width;
    if (w > maxW) g.font = `600 ${(size * maxW) / w}px ${cfg.font}`;
  };
  if (opts.face === "front" && !opts.window && x.tagline.trim()) {
    const size = Math.min(ph * 0.075, pw * 0.05);
    fit(x.tagline.trim(), size, pw * 0.8);
    g.fillText(x.tagline.trim(), pw / 2, Math.min(markBottom + size * 1.2, ph - size * 1.2));
  }
  if ((opts.face === "back" || opts.face === "side") && x.website.trim()) {
    const size = Math.min(ph * 0.06, pw * 0.045);
    fit(x.website.trim(), size, pw * 0.7);
    g.fillText(x.website.trim(), pw / 2, ph - size * 1.6);
  }
  if (opts.face === "back" && x.recycle) {
    const size = Math.min(ph * 0.14, pw * 0.1);
    g.font = `${size}px sans-serif`;
    g.fillText("\u267B", pw - size * 1.1, ph - size * 0.9);
  }
  g.restore();
}

type Built = {
  group: THREE.Group;
  pose: (open: number) => void;
  disposables: { dispose(): void }[];
  /** Where inserts, products and tissue go, and the size of that space (the drawer of a sleeve box). */
  inner?: { parent: THREE.Object3D; L: number; W: number; H: number; t: number };
  /** Styles with no rectangular space for inserts or tissue (pillow, hexagon). */
  noInsert?: boolean;
};

const INK: Record<Exclude<LogoInk, "original">, string> = { white: "#ffffff", black: "#141014", gold: "#d4af37", silver: "#c9ccd1" };
const KRAFT = "#b98a5a";
const FOIL = {
  gold: ["#fff3c4", "#e2b54a", "#f9e08f", "#b9862a", "#f3d27a", "#c8962f"],
  silver: ["#ffffff", "#c3c8cf", "#f3f5f8", "#8f959e", "#e6e9ee", "#a7adb6"],
};

// ---------- textures ----------

let kraftNoise: HTMLCanvasElement | null = null;
/** A small tile of paper fibres, drawn once and reused for every kraft face. */
function kraftTile() {
  if (kraftNoise) return kraftNoise;
  const c = document.createElement("canvas");
  c.width = c.height = 256;
  const g = c.getContext("2d")!;
  const img = g.createImageData(256, 256);
  for (let i = 0; i < img.data.length; i += 4) {
    const n = 200 + Math.random() * 55;
    img.data[i] = img.data[i + 1] = img.data[i + 2] = n;
    img.data[i + 3] = 255;
  }
  g.putImageData(img, 0, 0);
  g.globalAlpha = 0.12;
  g.strokeStyle = "#6b4a2a";
  for (let i = 0; i < 260; i++) {
    const x = Math.random() * 256, y = Math.random() * 256, a = Math.random() * Math.PI;
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(x + Math.cos(a) * 14, y + Math.sin(a) * 14);
    g.stroke();
  }
  kraftNoise = c;
  return c;
}

/**
 * Turns an uploaded logo into a clean mark: removes a plain background (the white box around most JPG
 * logos), then trims empty space so the size slider fits the mark itself.
 */
export function prepareLogo(img: HTMLImageElement, removeBackground: boolean): HTMLCanvasElement {
  const iw = img.naturalWidth || 512, ih = img.naturalHeight || 512;
  const k = Math.min(1, 1200 / Math.max(iw, ih));
  const w = Math.max(1, Math.round(iw * k)), h = Math.max(1, Math.round(ih * k));
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const g = c.getContext("2d", { willReadFrequently: true })!;
  g.drawImage(img, 0, 0, w, h);
  const data = g.getImageData(0, 0, w, h);
  const px = data.data;

  if (removeBackground) {
    // The background colour is the most common colour around the border.
    const border: number[] = [];
    for (let x = 0; x < w; x++) border.push(x, (h - 1) * w + x);
    for (let y = 0; y < h; y++) border.push(y * w, y * w + w - 1);
    const counts = new Map<number, number>();
    for (const i of border) {
      if (px[i * 4 + 3] < 200) continue;
      const key = ((px[i * 4] >> 4) << 8) | ((px[i * 4 + 1] >> 4) << 4) | (px[i * 4 + 2] >> 4);
      counts.set(key, (counts.get(key) ?? 0) + 1);
    }
    let best = -1, bestN = 0;
    counts.forEach((n, key) => n > bestN && ((best = key), (bestN = n)));
    if (best >= 0 && bestN > border.length * 0.5) {
      const br = ((best >> 8) << 4) + 8, bg = (((best >> 4) & 15) << 4) + 8, bb = ((best & 15) << 4) + 8;
      const dist = (i: number) => Math.hypot(px[i * 4] - br, px[i * 4 + 1] - bg, px[i * 4 + 2] - bb);
      const TOL = 60;
      // Every pixel close to the background colour goes, including holes inside letters and rings.
      for (let i = 0; i < w * h; i++) {
        const d = dist(i);
        // Fade the edge pixels instead of cutting them, so curves stay smooth.
        if (d < TOL) px[i * 4 + 3] = d < TOL * 0.5 ? 0 : Math.round(px[i * 4 + 3] * ((d - TOL * 0.5) / (TOL * 0.5)));
      }
      g.putImageData(data, 0, 0);
    }
  }

  // Trim to the visible mark.
  let x0 = w, y0 = h, x1 = -1, y1 = -1;
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++)
      if (px[(y * w + x) * 4 + 3] > 24) {
        if (x < x0) x0 = x;
        if (x > x1) x1 = x;
        if (y < y0) y0 = y;
        if (y > y1) y1 = y;
      }
  if (x1 < 0) return c;
  const out = document.createElement("canvas");
  out.width = x1 - x0 + 1;
  out.height = y1 - y0 + 1;
  out.getContext("2d")!.drawImage(c, x0, y0, out.width, out.height, 0, 0, out.width, out.height);
  return out;
}

/** Fills a canvas with the board colour, plus fibres when the board is kraft. */
function paintBoard(g: CanvasRenderingContext2D, w: number, h: number, colour: string, kraft: boolean) {
  g.fillStyle = colour;
  g.fillRect(0, 0, w, h);
  if (!kraft) {
    // A faint grain so printed board doesn't look like plastic.
    g.save();
    g.globalCompositeOperation = "multiply";
    g.globalAlpha = 0.07;
    g.fillStyle = g.createPattern(kraftTile(), "repeat")!;
    g.fillRect(0, 0, w, h);
    g.restore();
  }
  if (kraft) {
    g.save();
    g.globalCompositeOperation = "multiply";
    g.fillStyle = g.createPattern(kraftTile(), "repeat")!;
    g.fillRect(0, 0, w, h);
    g.restore();
  }
}

/** The logo (or brand name) as a single-colour or full-colour picture, sized to fit a box of bw × bh pixels. */
function drawMark(g: CanvasRenderingContext2D, cfg: MockupConfig, cx: number, cy: number, bw: number, bh: number, solid: string | CanvasGradient | null) {
  const tmp = document.createElement("canvas");
  if (cfg.logo) {
    const iw = cfg.logo.width || 512, ih = cfg.logo.height || 512;
    const k = Math.min(bw / iw, bh / ih);
    tmp.width = Math.max(1, Math.round(iw * k));
    tmp.height = Math.max(1, Math.round(ih * k));
    tmp.getContext("2d")!.drawImage(cfg.logo, 0, 0, tmp.width, tmp.height);
  } else if (cfg.text.trim()) {
    const t = cfg.text.trim().slice(0, 40);
    const m = document.createElement("canvas").getContext("2d")!;
    m.font = `700 100px ${cfg.font}`;
    const tw = m.measureText(t).width || 1;
    const size = Math.min((bw / tw) * 100, bh * 0.8);
    tmp.width = Math.max(1, Math.ceil((tw * size) / 100) + 8);
    tmp.height = Math.max(1, Math.ceil(size * 1.3));
    const tg = tmp.getContext("2d")!;
    tg.font = `700 ${size}px ${cfg.font}`;
    tg.textAlign = "center";
    tg.textBaseline = "middle";
    tg.fillStyle = cfg.ink === "original" ? (isDark(cfg.colour) ? "#ffffff" : "#1d1422") : "#000";
    tg.fillText(t, tmp.width / 2, tmp.height / 2);
  } else return;
  if (solid) {
    const tg = tmp.getContext("2d")!;
    tg.globalCompositeOperation = "source-in";
    if (typeof solid === "string") tg.fillStyle = solid;
    else {
      // Foil: a metallic sweep across the mark, so it catches light like the real thing.
      const gr = tg.createLinearGradient(0, 0, tmp.width, tmp.height);
      FOIL[cfg.ink as "gold" | "silver"].forEach((c, i, a) => gr.addColorStop(i / (a.length - 1), c));
      tg.fillStyle = gr;
    }
    tg.fillRect(0, 0, tmp.width, tmp.height);
  }
  g.drawImage(tmp, cx - tmp.width / 2, cy - tmp.height / 2);
}

function isDark(hex: string) {
  const c = new THREE.Color(hex);
  return c.r * 0.299 + c.g * 0.587 + c.b * 0.114 < 0.5;
}

/** Soft shading along the edges of a face, like the rounded fold of real board. */
function foldShade(g: CanvasRenderingContext2D, w: number, h: number) {
  const d = Math.max(4, Math.min(w, h) * 0.035);
  const edges: [number, number, number, number, number, number, number, number][] = [
    [0, 0, 0, d, 0, 0, w, d],
    [0, h, 0, h - d, 0, h - d, w, d],
    [0, 0, d, 0, 0, 0, d, h],
    [w, 0, w - d, 0, w - d, 0, d, h],
  ];
  for (const [x0, y0, x1, y1, rx, ry, rw, rh] of edges) {
    const gr = g.createLinearGradient(x0, y0, x1, y1);
    gr.addColorStop(0, "rgba(0,0,0,0.13)");
    gr.addColorStop(1, "rgba(0,0,0,0)");
    g.fillStyle = gr;
    g.fillRect(rx, ry, rw, rh);
  }
}

/** The printed face of w × h scene units: board, print and, for foil, a separate shiny layer. */
/** Draws the uploaded design onto a face canvas of pw × ph pixels that is w scene units wide. */
function drawArt(g: CanvasRenderingContext2D, cfg: MockupConfig, pw: number, ph: number, w: number, opts: FaceOpts) {
  const img = cfg.art.img;
  if (!img) return;
  const aw = img.naturalWidth || 1000, ah = img.naturalHeight || 1000;
  const k = pw / w;
  if (cfg.art.mode === "pattern") {
    // The tile is the same real size on every face.
    const tw = cfg.art.scale * 0.6 * k, th = (tw * ah) / aw;
    for (let y = 0; y < ph; y += th) for (let x = 0; x < pw; x += tw) g.drawImage(img, x, y, tw, th);
    return;
  }
  if (cfg.art.mode === "wrap" && opts.wrap) {
    // One picture runs around all four sides; this face shows its slice.
    const total = opts.wrap.P * k;
    const sc = Math.max(total / aw, ph / ah);
    g.drawImage(img, -opts.wrap.u0 * k + (total - aw * sc) / 2, (ph - ah * sc) / 2, aw * sc, ah * sc);
    return;
  }
  const sc = Math.max(pw / aw, ph / ah);
  g.drawImage(img, (pw - aw * sc) / 2, (ph - ah * sc) / 2, aw * sc, ah * sc);
}

function faceMaps(cfg: MockupConfig, w: number, h: number, withMark: boolean, scale = 1, opts: FaceOpts = {}) {
  const long = 1024;
  const pw = Math.max(64, Math.round(w >= h ? long : (long * w) / h));
  const ph = Math.max(64, Math.round(h >= w ? long : (long * h) / w));
  const colour = document.createElement("canvas");
  colour.width = pw;
  colour.height = ph;
  const g = colour.getContext("2d")!;
  paintBoard(g, pw, ph, cfg.kraft ? KRAFT : cfg.colour, cfg.kraft);
  drawArt(g, cfg, pw, ph, w, opts);
  const hasMark = withMark && (cfg.logo || cfg.text.trim());
  const s = cfg.logoScale * scale;
  // With a window in the middle, the logo moves to the strip below it.
  const cy = opts.window ? ph * 0.87 : ph / 2;
  const bw = opts.window ? pw * Math.min(s, 0.5) : pw * s, bh = opts.window ? ph * 0.16 : ph * Math.min(0.85, s * 1.1);
  const foil = cfg.ink === "gold" || cfg.ink === "silver";
  if (hasMark && !foil) drawMark(g, cfg, pw / 2, cy, bw, bh, cfg.ink === "original" ? null : INK[cfg.ink as "white" | "black"]);
  drawLines(g, cfg, pw, ph, opts, hasMark ? cy + bh / 2 : ph * 0.6);
  foldShade(g, pw, ph);

  const fx = cfg.extras.logoFx;
  const out: { map: THREE.CanvasTexture; foil?: THREE.CanvasTexture; gloss?: THREE.CanvasTexture; bump?: THREE.CanvasTexture } = { map: tex(colour) };
  if (hasMark && fx === "spot" && !foil) {
    // Spot UV: the logo again, on a clear glossy layer.
    const m = document.createElement("canvas");
    m.width = pw;
    m.height = ph;
    drawMark(m.getContext("2d")!, cfg, pw / 2, cy, bw, bh, cfg.ink === "original" ? null : INK[cfg.ink as "white" | "black"]);
    out.gloss = tex(m);
  }
  if (hasMark && (fx === "emboss" || fx === "deboss")) {
    // A soft height map of the logo: raised (emboss) or pressed in (deboss).
    const m = document.createElement("canvas");
    m.width = pw;
    m.height = ph;
    const mg = m.getContext("2d")!;
    mg.fillStyle = "#000";
    mg.fillRect(0, 0, pw, ph);
    mg.filter = `blur(${Math.max(1.5, pw / 500)}px)`;
    drawMark(mg, cfg, pw / 2, cy, bw, bh, "#fff");
    out.bump = tex(m, false);
  }
  if (hasMark && foil) {
    const m = document.createElement("canvas");
    m.width = pw;
    m.height = ph;
    const mg = m.getContext("2d")!;
    drawMark(mg, cfg, pw / 2, cy, bw, bh, mg.createLinearGradient(0, 0, 1, 1));
    out.foil = tex(m);
  }
  return out;
}

function tex(c: HTMLCanvasElement, srgb = true) {
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

/** White everywhere except a rounded window in the middle of the face (the strip below is left for the logo). */
function windowMask(w: number, h: number) {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = Math.max(32, Math.round((512 * h) / w));
  const g = c.getContext("2d")!;
  g.fillStyle = "#fff";
  g.fillRect(0, 0, c.width, c.height);
  g.fillStyle = "#000";
  const ww = c.width * 0.62, wh = c.height * 0.56, r = Math.min(ww, wh) * 0.14;
  g.beginPath();
  g.roundRect((c.width - ww) / 2, c.height * 0.12, ww, wh, r);
  g.fill();
  return tex(c, false);
}

/** White everywhere except a half-moon thumb notch at the top middle: cut out of the tuck box front. */
function notchMask(w: number, h: number) {
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = Math.max(32, Math.round((256 * h) / w));
  const g = c.getContext("2d")!;
  g.fillStyle = "#fff";
  g.fillRect(0, 0, c.width, c.height);
  g.fillStyle = "#000";
  g.beginPath();
  g.arc(c.width / 2, 0, Math.min(c.width * 0.13, c.height * 0.12), 0, Math.PI);
  g.fill();
  return tex(c, false);
}

// ---------- materials and panels ----------

type UV = { repeat: [number, number]; offset: [number, number] };

class Kit {
  disposables: { dispose(): void }[] = [];
  /** Foil layers to lay over a printed face, found by that face's material. */
  private foils = new WeakMap<THREE.Material, THREE.Material>();
  private windows = new WeakMap<THREE.Material, THREE.Texture>();
  constructor(private cfg: MockupConfig, private t: number) {}

  track<T extends { dispose(): void }>(x: T) {
    this.disposables.push(x);
    return x;
  }

  printed(w: number, h: number, withMark: boolean, scale = 1, uv?: UV, opts: FaceOpts = {}) {
    const { map, foil, gloss, bump } = faceMaps(this.cfg, w, h, withMark, scale, opts);
    this.track(map);
    for (const t of [map, foil, gloss, bump]) {
      if (t && uv) {
        t.repeat.set(...uv.repeat);
        t.offset.set(...uv.offset);
      }
    }
    const f = this.cfg.finish;
    const m = new THREE.MeshPhysicalMaterial({
      map,
      roughness: f === "gloss" ? 0.3 : f === "soft" ? 0.95 : 0.74,
      clearcoat: f === "gloss" ? 0.45 : 0,
      clearcoatRoughness: 0.12,
      sheen: f === "soft" ? 0.5 : 0,
      sheenRoughness: 0.8,
    });
    if (bump) {
      this.track(bump);
      m.bumpMap = bump;
      m.bumpScale = this.cfg.extras.logoFx === "emboss" ? 12 : -12;
    }
    if (gloss) {
      this.track(gloss);
      this.foils.set(
        m,
        this.track(
          new THREE.MeshPhysicalMaterial({ map: gloss, transparent: true, alphaTest: 0.35, roughness: 0.05, clearcoat: 1, clearcoatRoughness: 0.02, envMapIntensity: 1.6, polygonOffset: true, polygonOffsetFactor: -2 }),
        ),
      );
    }
    if (foil) {
      this.track(foil);
      this.foils.set(
        m,
        this.track(
          new THREE.MeshStandardMaterial({
            map: foil,
            transparent: true,
            alphaTest: 0.35,
            metalness: 1,
            roughness: 0.28,
            envMapIntensity: 2.2,
            // A little glow of its own so foil reads as gold or silver from every angle, not only in a reflection.
            emissive: "#ffffff",
            emissiveMap: foil,
            emissiveIntensity: 0.28,
            polygonOffset: true,
            polygonOffsetFactor: -2,
            bumpMap: bump ?? null,
            bumpScale: bump ? m.bumpScale : 1,
          }),
        ),
      );
    }
    return this.track(m);
  }

  plain(kind: "outside" | "edge") {
    const c = this.cfg;
    const colour = kind === "edge" ? (c.style === "rigid" ? (c.kraft ? KRAFT : c.colour) : c.inside.kraft || c.kraft ? "#c79c6c" : "#ece6dc") : c.kraft ? KRAFT : c.colour;
    return this.track(new THREE.MeshStandardMaterial({ color: colour, roughness: 0.85 }));
  }

  /**
   * The inside of a w × h face: inside colour, the logo pattern if chosen, and for a lid (lid = true) the logo
   * in the middle. Lids are turned 180° so the logo reads the right way up when the lid is open.
   */
  inner(w = 1, h = 1, lid = false) {
    const c = this.cfg, ins = c.inside;
    const base = ins.kraft ? KRAFT : ins.colour;
    const hasMark = !!(c.logo || c.text.trim());
    const ink = isDark(base) ? "rgba(255,255,255,0.9)" : "rgba(29,20,34,0.85)";
    if (lid && ins.print === "logo" && hasMark) {
      const long = 1024;
      const cv = document.createElement("canvas");
      cv.width = Math.max(64, Math.round(w >= h ? long : (long * w) / h));
      cv.height = Math.max(64, Math.round(h >= w ? long : (long * h) / w));
      const g = cv.getContext("2d")!;
      paintBoard(g, cv.width, cv.height, base, ins.kraft);
      g.translate(cv.width / 2, cv.height / 2);
      g.rotate(Math.PI);
      const sc = c.logoScale * 0.9;
      const plainInk = c.ink === "original" ? null : c.ink === "white" || c.ink === "black" ? INK[c.ink] : ink;
      drawMark(g, c, 0, 0, cv.width * sc, cv.height * Math.min(0.85, sc * 1.1), plainInk);
      return this.track(new THREE.MeshStandardMaterial({ map: this.track(tex(cv)), roughness: 0.8 }));
    }
    // A 512px tile covers half a scene unit, so the pattern is the same size on every face.
    const cv = document.createElement("canvas");
    cv.width = cv.height = 512;
    const g = cv.getContext("2d")!;
    paintBoard(g, 512, 512, base, ins.kraft);
    if (ins.print === "pattern" && hasMark) {
      g.globalAlpha = 0.5;
      for (const [x, y] of [[128, 128], [384, 384]] as const) drawMark(g, c, x, y, 170, 110, ink);
      g.globalAlpha = 1;
    }
    const t = this.track(tex(cv));
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(Math.max(w * 2, 0.2), Math.max(h * 2, 0.2));
    if (lid) {
      t.center.set(0.5, 0.5);
      t.rotation = Math.PI;
    }
    return this.track(new THREE.MeshStandardMaterial({ map: t, roughness: 0.85 }));
  }

  /** An unprinted outside face: the board, plus the full design if there is one. */
  surface(w: number, h: number) {
    return this.cfg.art.img ? this.printed(w, h, false) : this.plain("outside");
  }

  /** Cuts a window into a face and remembers to put clear film in it. */
  windowed(w: number, h: number, outside: THREE.Material, inside: THREE.Material) {
    const mask = this.track(windowMask(w, h));
    for (const m of [outside, inside]) {
      (m as THREE.MeshStandardMaterial).alphaMap = mask;
      m.alphaTest = 0.5;
    }
    this.windows.set(outside, mask);
  }

  /** Cuts a thumb notch into the panel's faces (tuck box fronts). */
  notch(w: number, h: number, ...mats: THREE.Material[]) {
    const mask = this.track(notchMask(w, h));
    for (const m of mats) {
      (m as THREE.MeshStandardMaterial).alphaMap = mask;
      m.alphaTest = 0.5;
    }
  }

  /** A flat panel w wide and h tall whose +z face is the outside. */
  panel(w: number, h: number, outside: THREE.Material, inside?: THREE.Material, thick = this.t) {
    const geo = this.track(new THREE.BoxGeometry(Math.max(w, 0.001), Math.max(h, 0.001), thick));
    const edge = this.plain("edge");
    const mesh = new THREE.Mesh(geo, [edge, edge, edge, edge, outside, inside ?? this.inner(w, h)]);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    const win = this.windows.get(outside);
    if (win) {
      // Clear film behind the window, and a shadow with a hole in it.
      const film = new THREE.MeshPhysicalMaterial({ color: "#ffffff", transparent: true, opacity: 0.12, roughness: 0.04, metalness: 0, clearcoat: 1, envMapIntensity: 1.4, depthWrite: false });
      const plane = new THREE.Mesh(this.track(new THREE.PlaneGeometry(w * 0.66, h * 0.6)), this.track(film));
      plane.position.set(0, h * 0.5 - h * 0.12 - h * 0.28, 0);
      mesh.add(plane);
      mesh.customDepthMaterial = this.track(new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, alphaMap: win, alphaTest: 0.5 }));
    }
    const foil = this.foils.get(outside);
    if (foil) {
      const plane = new THREE.Mesh(this.track(new THREE.PlaneGeometry(w, h)), foil);
      plane.position.z = thick / 2 + 0.0006;
      mesh.add(plane);
    }
    return mesh;
  }
}

// Turn a panel so its outside faces a direction. The picture stays upright for someone looking at the front.
const FACE = {
  front: (m: THREE.Object3D) => m,
  back: (m: THREE.Object3D) => ((m.rotation.y = Math.PI), m),
  right: (m: THREE.Object3D) => ((m.rotation.y = Math.PI / 2), m),
  left: (m: THREE.Object3D) => ((m.rotation.y = -Math.PI / 2), m),
  up: (m: THREE.Object3D) => ((m.rotation.x = -Math.PI / 2), m),
  down: (m: THREE.Object3D) => ((m.rotation.x = Math.PI / 2), m),
};

function at<T extends THREE.Object3D>(o: T, x: number, y: number, z: number) {
  o.position.set(x, y, z);
  return o;
}

/** Four walls and a bottom: the tray every style starts from. */
function tray(k: Kit, cfg: MockupConfig, L: number, W: number, H: number, t: number, sideMark = cfg.print.sides, frontMark = cfg.print.front, thumbNotch = false) {
  const g = new THREE.Group();
  g.add(at(FACE.down(k.panel(L, W, k.surface(L, W))), 0, t / 2, 0));
  // Going round the box from the front: front, right, back, left. A wrap-around design runs in that order.
  const P = 2 * L + 2 * W;
  const win = cfg.window === "front" && !thumbNotch;
  const front = k.printed(L, H, frontMark, 0.8, undefined, { wrap: { u0: 0, P }, window: win, face: "front" }), frontIn = k.inner(L, H);
  if (thumbNotch) k.notch(L, H, front, frontIn);
  if (win) k.windowed(L, H, front, frontIn);
  g.add(at(FACE.front(k.panel(L, H, front, frontIn)), 0, H / 2, W / 2 - t / 2));
  g.add(at(FACE.right(k.panel(W - 2 * t, H, k.printed(W - 2 * t, H, sideMark, 0.6, undefined, { wrap: { u0: L, P }, face: "side" }))), L / 2 - t / 2, H / 2, 0));
  g.add(at(FACE.back(k.panel(L, H, k.printed(L, H, sideMark, 0.6, undefined, { wrap: { u0: L + W, P }, face: "back" }))), 0, H / 2, -W / 2 + t / 2));
  g.add(at(FACE.left(k.panel(W - 2 * t, H, k.printed(W - 2 * t, H, sideMark, 0.6, undefined, { wrap: { u0: 2 * L + W, P }, face: "side" }))), -L / 2 + t / 2, H / 2, 0));
  return g;
}

/** The printed top of a lid, with its window if the customer chose one there. */
function topPanel(k: Kit, cfg: MockupConfig, w: number, h: number, scale: number) {
  const win = cfg.window === "top";
  const out = k.printed(w, h, cfg.print.top, scale, undefined, { window: win, face: "top" }), inn = k.inner(w, h, true);
  if (win) k.windowed(w, h, out, inn);
  return k.panel(w, h, out, inn);
}

const ease = (x: number) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
const part = (open: number, a: number, b: number) => ease(Math.min(1, Math.max(0, (open - a) / (b - a))));

// ---------- styles ----------

function mailer(k: Kit, cfg: MockupConfig, L: number, W: number, H: number, t: number): Built {
  const group = tray(k, cfg, L, W, H, t);
  const lid = at(new THREE.Group(), 0, H, -W / 2);
  lid.add(at(FACE.up(topPanel(k, cfg, L, W, 1)), 0, t / 2, W / 2));
  // Front tuck flap: tucks inside the front wall when closed.
  const fh = H * 0.82;
  const flap = at(new THREE.Group(), 0, 0, W);
  flap.add(at(k.panel(L - 4 * t, fh, k.surface(L - 4 * t, fh)), 0, -fh / 2, -1.5 * t));
  lid.add(flap);
  // Dust flaps on the lid's sides fold down inside the side walls.
  for (const s of [1, -1]) {
    const d = at(new THREE.Group(), s * (L / 2 - 2.5 * t), 0, W / 2);
    const p = k.panel(W * 0.8, H * 0.7, k.inner());
    p.rotation.y = (s * Math.PI) / 2;
    d.add(at(p, 0, -H * 0.35, 0));
    lid.add(d);
  }
  group.add(lid);
  return {
    group,
    disposables: k.disposables,
    pose(open) {
      lid.rotation.x = -part(open, 0, 0.85) * THREE.MathUtils.degToRad(105);
      flap.rotation.x = part(open, 0.15, 1) * THREE.MathUtils.degToRad(70);
    },
  };
}

function tuck(k: Kit, cfg: MockupConfig, L: number, W: number, H: number, t: number): Built {
  const group = tray(k, cfg, L, W, H, t, cfg.print.sides, cfg.print.front || cfg.print.top, true);
  const lid = at(new THREE.Group(), 0, H, -W / 2);
  lid.add(at(FACE.up(topPanel(k, cfg, L, W, 0.75)), 0, t / 2, W / 2));
  const fh = Math.min(W * 0.55, H * 0.3);
  const flap = at(new THREE.Group(), 0, 0, W);
  flap.add(at(k.panel(L - 4 * t, fh, k.surface(L - 4 * t, fh)), 0, -fh / 2, -1.5 * t));
  lid.add(flap);
  group.add(lid);
  // Dust flaps hinged on the side walls, folded in under the lid.
  const dusts: THREE.Group[] = [];
  const dd = Math.min(L * 0.4, W * 0.5);
  for (const s of [1, -1]) {
    const d = at(new THREE.Group(), s * (L / 2 - t), H - t, 0);
    d.add(at(FACE.up(k.panel(dd, W - 4 * t, k.inner())), -s * (dd / 2), 0, 0));
    group.add(d);
    dusts.push(d);
  }
  return {
    group,
    disposables: k.disposables,
    pose(open) {
      lid.rotation.x = -part(open, 0, 0.7) * THREE.MathUtils.degToRad(115);
      flap.rotation.x = part(open, 0.1, 0.8) * THREE.MathUtils.degToRad(60);
      const a = part(open, 0.45, 1) * THREE.MathUtils.degToRad(95);
      dusts[0].rotation.z = -a;
      dusts[1].rotation.z = a;
    },
  };
}

function rigid(k: Kit, cfg: MockupConfig, L: number, W: number, H: number, t: number): Built {
  const group = new THREE.Group();
  const base = tray(k, cfg, L, W, H, t, cfg.print.sides, false);
  group.add(base);
  const gap = t * 1.2;
  const LL = L + 2 * (t + gap), WW = W + 2 * (t + gap);
  const D = Math.min(H * 0.42, Math.max(H * 0.25, Math.min(L, W) * 0.18));
  const lidIn = new THREE.Group();
  lidIn.add(at(FACE.up(topPanel(k, cfg, LL, WW, 1)), 0, t / 2, 0));
  lidIn.add(at(FACE.front(k.panel(LL, D, k.printed(LL, D, cfg.print.front, 0.9))), 0, -D / 2 + t, WW / 2 - t / 2));
  lidIn.add(at(FACE.back(k.panel(LL, D, k.surface(LL, D))), 0, -D / 2 + t, -WW / 2 + t / 2));
  lidIn.add(at(FACE.right(k.panel(WW - 2 * t, D, k.surface(WW - 2 * t, D))), LL / 2 - t / 2, -D / 2 + t, 0));
  lidIn.add(at(FACE.left(k.panel(WW - 2 * t, D, k.surface(WW - 2 * t, D))), -LL / 2 + t / 2, -D / 2 + t, 0));
  // The lid's pivot sits on its back edge so it can tip back as it lifts.
  const lid = new THREE.Group();
  lidIn.position.set(0, 0, WW / 2);
  lid.add(lidIn);
  group.add(lid);
  return {
    group,
    disposables: k.disposables,
    pose(open) {
      // Lift the lid off, then stand it up behind the base, so the logo inside the lid faces you.
      const up = part(open, 0, 0.4), tip = part(open, 0.25, 1);
      const lifted = H + up * D * 1.3;
      const yEnd = D * 0.1 + 0.004, zEnd = -WW / 2 - D - 0.02;
      lid.position.set(0, lifted * (1 - tip) + yEnd * tip + Math.sin(Math.PI * tip) * H * 0.35, -WW / 2 + (zEnd + WW / 2) * tip);
      lid.rotation.x = -tip * THREE.MathUtils.degToRad(84);
    },
  };
}

function shipping(k: Kit, cfg: MockupConfig, L: number, W: number, H: number, t: number): Built {
  const group = tray(k, cfg, L, W, H, t);
  const hw = W / 2;
  const flaps: { g: THREE.Group; axis: "x" | "z"; dir: number; a: [number, number] }[] = [];
  // Long flaps meet in the middle. The top print runs across both, like on a real carton.
  const fl = at(new THREE.Group(), 0, H, W / 2);
  fl.add(at(FACE.up(k.panel(L, hw, k.printed(L, W, cfg.print.top, 1, { repeat: [1, 0.5], offset: [0, 0] }))), 0, t / 2, -hw / 2));
  const bl = at(new THREE.Group(), 0, H, -W / 2);
  bl.add(at(FACE.up(k.panel(L, hw, k.printed(L, W, cfg.print.top, 1, { repeat: [1, 0.5], offset: [0, 0.5] }))), 0, t / 2, hw / 2));
  flaps.push({ g: fl, axis: "x", dir: 1, a: [0, 0.6] }, { g: bl, axis: "x", dir: -1, a: [0.08, 0.68] });
  // Short flaps sit under the long ones.
  for (const s of [1, -1]) {
    const d = at(new THREE.Group(), s * L / 2, H - t, 0);
    d.add(at(FACE.up(k.panel(hw, W - 2 * t, k.surface(hw, W - 2 * t))), -s * (hw / 2), t / 2, 0));
    group.add(d);
    flaps.push({ g: d, axis: "z", dir: -s, a: [0.4, 1] });
  }
  group.add(fl, bl);
  // Packing tape over the seam, shown only when the box is shut.
  const tapeM = new THREE.MeshPhysicalMaterial({ color: cfg.kraft ? "#a77b4c" : "#d8cfc2", roughness: 0.25, transparent: true, opacity: 0.85 });
  k.disposables.push(tapeM);
  const tw = Math.min(W * 0.18, 0.12);
  const tape = new THREE.Group();
  const tg1 = new THREE.BoxGeometry(L + 0.002, 0.002, tw);
  k.disposables.push(tg1);
  tape.add(at(new THREE.Mesh(tg1, tapeM), 0, H + t + 0.001, 0));
  const tg2 = new THREE.BoxGeometry(0.002, H * 0.25, tw);
  k.disposables.push(tg2);
  for (const s of [1, -1]) tape.add(at(new THREE.Mesh(tg2, tapeM), s * (L / 2 + 0.001), H - H * 0.125 + t, 0));
  group.add(tape);
  return {
    group,
    disposables: k.disposables,
    pose(open) {
      tape.visible = open < 0.02;
      for (const f of flaps) {
        const a = part(open, f.a[0], f.a[1]) * THREE.MathUtils.degToRad(f.axis === "x" ? 115 : 100) * f.dir;
        if (f.axis === "x") f.g.rotation.x = a;
        else f.g.rotation.z = a;
      }
    },
  };
}

function magnetic(k: Kit, cfg: MockupConfig, L: number, W: number, H: number, t: number): Built {
  const group = tray(k, cfg, L, W, H, t, cfg.print.sides, false);
  const gap = t * 1.2;
  const LL = L + 2 * (t + gap), back = -W / 2 - t - gap;
  // The spine covers the back wall and carries the hinge.
  group.add(at(FACE.back(k.panel(LL, H + t, k.surface(LL, H + t))), 0, (H + t) / 2, back - t / 2));
  const WW = W + 2 * (t + gap);
  const lid = at(new THREE.Group(), 0, H, back);
  lid.add(at(FACE.up(topPanel(k, cfg, LL, WW, 1)), 0, t / 2, WW / 2));
  // The front flap closes over the top of the front, where the magnets are.
  const fh = H * 0.45;
  const flapMat = k.printed(LL, fh, cfg.print.front, 0.8, undefined, { face: "front" });
  lid.add(at(k.panel(LL, fh, flapMat), 0, t - fh / 2, WW - t / 2));
  group.add(lid);
  return {
    group,
    disposables: k.disposables,
    pose(open) {
      lid.rotation.x = -part(open, 0, 1) * THREE.MathUtils.degToRad(112);
    },
  };
}

function sleeve(k: Kit, cfg: MockupConfig, L: number, W: number, H: number, t: number): Built {
  const group = new THREE.Group();
  // The sleeve: a printed tube, open at the front and back.
  group.add(at(FACE.up(k.panel(L, W, k.printed(L, W, cfg.print.top, 1, undefined, { face: "top" }), k.inner(L, W))), 0, H - t / 2, 0));
  group.add(at(FACE.down(k.panel(L, W, k.surface(L, W))), 0, t / 2, 0));
  for (const sgn of [1, -1]) {
    const side = k.panel(W, H - 2 * t, k.printed(W, H - 2 * t, cfg.print.sides || !cfg.print.top, 0.6, undefined, { face: "side" }));
    group.add(at(sgn > 0 ? FACE.right(side) : FACE.left(side), sgn * (L / 2 - t / 2), H / 2, 0));
  }
  // The drawer slides out of the front.
  const g = t * 0.8;
  const Li = L - 2 * t - g, Wi = W - g, Hi = H - 2 * t - g;
  const drawer = at(new THREE.Group(), 0, t + g / 2, 0);
  drawer.add(tray(k, cfg, Li, Wi, Hi, t * 0.8, false, cfg.print.front));
  group.add(drawer);
  return {
    group,
    disposables: k.disposables,
    inner: { parent: drawer, L: Li, W: Wi, H: Hi, t: t * 0.8 },
    pose(open) {
      drawer.position.z = part(open, 0, 1) * W * 0.72;
    },
  };
}

function pillow(k: Kit, cfg: MockupConfig, L: number, W: number, H: number): Built {
  const group = new THREE.Group();
  const half = H / 2;
  const bulge = (x: number) => half * Math.sqrt(Math.max(0, 1 - (x / (L / 2)) ** 2));
  // Curved top and bottom, pinched at the two ends.
  for (const sgn of [1, -1]) {
    const geo = k.track(new THREE.PlaneGeometry(L, W, 80, 2));
    geo.rotateX(sgn > 0 ? -Math.PI / 2 : Math.PI / 2);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) pos.setY(i, half + sgn * bulge(pos.getX(i)));
    geo.computeVertexNormals();
    const mat = sgn > 0 ? k.printed(L, W, cfg.print.top || cfg.print.front, 0.9, undefined, { face: "top" }) : k.surface(L, W);
    const m = new THREE.Mesh(geo, mat);
    m.castShadow = m.receiveShadow = true;
    group.add(m);
  }
  // Lens-shaped side panels.
  const shape = new THREE.Shape();
  const n = 60;
  for (let i = 0; i <= n; i++) {
    const x = -L / 2 + (L * i) / n;
    if (i === 0) shape.moveTo(x, half + bulge(x));
    else shape.lineTo(x, half + bulge(x));
  }
  for (let i = n; i >= 0; i--) {
    const x = -L / 2 + (L * i) / n;
    shape.lineTo(x, half - bulge(x));
  }
  const sideGeo = k.track(new THREE.ShapeGeometry(shape));
  const sideMat = k.surface(L, H) as THREE.MeshStandardMaterial;
  for (const sgn of [1, -1]) {
    const m = new THREE.Mesh(sideGeo, sideMat);
    m.position.z = (sgn * W) / 2;
    if (sgn < 0) m.rotation.y = Math.PI;
    group.add(m);
  }
  return { group, disposables: k.disposables, noInsert: true, pose() {} };
}

/** The six sides of a hexagon box as one strip: logo on the front side, and on the others if chosen. */
function hexSideMaterial(k: Kit, cfg: MockupConfig, R: number, H: number, withMarks: boolean) {
  const per = 512;
  const c = document.createElement("canvas");
  c.width = per * 6;
  c.height = Math.max(64, Math.round((per * H) / R));
  const g = c.getContext("2d")!;
  paintBoard(g, c.width, c.height, cfg.kraft ? KRAFT : cfg.colour, cfg.kraft);
  drawArt(g, cfg, c.width, c.height, 6 * R, { wrap: { u0: 0, P: 6 * R } });
  if (withMarks && (cfg.logo || cfg.text.trim())) {
    const foil = cfg.ink === "gold" || cfg.ink === "silver";
    const ink = cfg.ink === "original" ? null : foil ? "#c9a24a" : INK[cfg.ink as "white" | "black"];
    for (let i = 0; i < 6; i++) {
      if (i !== 0 && !cfg.print.sides) continue;
      drawMark(g, cfg, per * (i + 0.5), c.height / 2, per * cfg.logoScale * (i === 0 ? 1 : 0.7), c.height * 0.7, ink);
    }
  }
  for (let i = 0; i < 6; i++) {
    g.save();
    g.translate(per * i, 0);
    foldShade(g, per, c.height);
    g.restore();
  }
  const f = cfg.finish;
  return k.track(new THREE.MeshPhysicalMaterial({ map: k.track(tex(c)), roughness: f === "gloss" ? 0.3 : 0.74, clearcoat: f === "gloss" ? 0.45 : 0 }));
}

function hexagon(k: Kit, cfg: MockupConfig, L: number, _W: number, H: number, t: number): Built {
  const group = new THREE.Group();
  const R = L / 2 / Math.cos(Math.PI / 6);
  const start = -Math.PI / 6;
  const outer = new THREE.Mesh(k.track(new THREE.CylinderGeometry(R, R, H, 6, 1, true, start)), hexSideMaterial(k, cfg, R, H, cfg.print.front));
  outer.position.y = H / 2;
  const innerMat = k.inner(R * 3, H);
  innerMat.side = THREE.BackSide;
  const inner = new THREE.Mesh(k.track(new THREE.CylinderGeometry(R - t, R - t, H, 6, 1, true, start)), innerMat);
  inner.position.y = H / 2;
  const floor = new THREE.Mesh(k.track(new THREE.CircleGeometry(R, 6, -2 * Math.PI / 3)), k.inner(R * 2, R * 2));
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = t;
  outer.castShadow = inner.receiveShadow = floor.receiveShadow = true;
  group.add(outer, inner, floor);

  // The lid: a shallow hexagon that fits over the top.
  const D = Math.min(H * 0.3, R * 0.5), RL = R + t * 2.2;
  const lidSide = hexSideMaterial(k, cfg, RL, D, false);
  const topMat = k.printed(2 * RL, 2 * RL, cfg.print.top, 0.9, undefined, { face: "top" });
  const hidden = k.track(new THREE.MeshBasicMaterial({ visible: false }));
  const lidIn = new THREE.Group();
  const shell = new THREE.Mesh(k.track(new THREE.CylinderGeometry(RL, RL, D, 6, 1, false, start)), [lidSide, hidden, hidden]);
  const cap = new THREE.Mesh(k.track(new THREE.CircleGeometry(RL, 6, -2 * Math.PI / 3)), topMat);
  cap.rotation.x = -Math.PI / 2;
  cap.position.y = D / 2 + 0.0005;
  // Square-mapped cap: rotate the texture so the logo faces the front.
  const lidInnerMat = k.inner(RL * 2, RL * 2, true);
  const under = new THREE.Mesh(k.track(new THREE.CircleGeometry(RL - t, 6, -2 * Math.PI / 3)), lidInnerMat);
  under.rotation.x = Math.PI / 2;
  under.position.y = D / 2 - t;
  const shellInMat = k.inner(RL * 3, D);
  shellInMat.side = THREE.BackSide;
  const shellIn = new THREE.Mesh(k.track(new THREE.CylinderGeometry(RL - t, RL - t, D, 6, 1, true, start)), shellInMat);
  shell.castShadow = cap.castShadow = true;
  lidIn.add(shell, cap, under, shellIn);
  const lid = new THREE.Group();
  lid.add(lidIn);
  group.add(lid);
  return {
    group,
    disposables: k.disposables,
    noInsert: true,
    pose(open) {
      const up = part(open, 0, 0.4), tip = part(open, 0.25, 1);
      const y0 = H + t - D / 2 + up * D * 1.4;
      lid.position.set(0, y0 * (1 - tip) + RL * 0.95 * tip + Math.sin(Math.PI * tip) * H * 0.3, -tip * (R + D + 0.03));
      lid.rotation.x = -tip * THREE.MathUtils.degToRad(84);
    },
  };
}

function display(k: Kit, cfg: MockupConfig, L: number, W: number, H: number, t: number): Built {
  const group = new THREE.Group();
  const hf = H * 0.3, hb = H * 0.58;
  group.add(at(FACE.down(k.panel(L, W, k.surface(L, W))), 0, t / 2, 0));
  // Low front lip, and a tall printed header at the back that faces the shopper.
  group.add(at(FACE.front(k.panel(L, hf, k.printed(L, hf, cfg.print.front, 0.6, undefined, { face: "front" }))), 0, hf / 2, W / 2 - t / 2));
  const header = k.printed(L, H, cfg.print.top || cfg.print.front, 1, undefined, { face: "front" });
  group.add(at(FACE.front(k.panel(L, H, header, k.surface(L, H))), 0, H / 2, -W / 2 + t / 2));
  // Sloped sides.
  const shape = new THREE.Shape();
  shape.moveTo(W / 2, 0);
  shape.lineTo(W / 2, hf);
  shape.lineTo(-W / 2 + t, hb);
  shape.lineTo(-W / 2 + t, 0);
  shape.closePath();
  const sideGeo = k.track(new THREE.ExtrudeGeometry(shape, { depth: t, bevelEnabled: false }));
  const sideMat = k.surface(W, hb);
  for (const sgn of [1, -1]) {
    const m = new THREE.Mesh(sideGeo, sideMat);
    m.rotation.y = -Math.PI / 2;
    m.position.x = sgn > 0 ? L / 2 : -L / 2 + t;
    m.castShadow = true;
    group.add(m);
  }
  return { group, disposables: k.disposables, pose() {} };
}

// ---------- scenes ----------

const SCENES: Record<SceneKind, { bg: string; floor?: (g: CanvasRenderingContext2D) => void; wall?: string; repeat?: number }> = {
  studio: { bg: "#f3eef4" },
  desk: {
    bg: "#efe6da",
    wall: "#efe6da",
    repeat: 3,
    floor(g) {
      // Oak boards.
      g.fillStyle = "#b9895c";
      g.fillRect(0, 0, 512, 512);
      for (let y = 0; y < 512; y += 64) {
        g.fillStyle = `hsl(28 ${38 + Math.random() * 8}% ${46 + Math.random() * 10}%)`;
        g.fillRect(0, y, 512, 62);
        g.strokeStyle = "rgba(70,40,15,0.25)";
        for (let i = 0; i < 9; i++) {
          g.beginPath();
          const yy = y + 4 + Math.random() * 56;
          g.moveTo(0, yy);
          g.bezierCurveTo(170, yy + Math.random() * 8 - 4, 340, yy + Math.random() * 8 - 4, 512, yy);
          g.stroke();
        }
      }
    },
  },
  marble: {
    bg: "#eceae7",
    wall: "#e9e6e2",
    repeat: 2,
    floor(g) {
      g.fillStyle = "#f4f2ef";
      g.fillRect(0, 0, 512, 512);
      g.strokeStyle = "rgba(120,115,110,0.35)";
      for (let i = 0; i < 14; i++) {
        g.lineWidth = Math.random() * 2 + 0.4;
        g.beginPath();
        let x = Math.random() * 512, y = Math.random() * 512;
        g.moveTo(x, y);
        for (let j = 0; j < 8; j++) {
          x += Math.random() * 90 - 30;
          y += Math.random() * 90 - 45;
          g.lineTo(x, y);
        }
        g.stroke();
      }
    },
  },
  shelf: {
    bg: "#d9e0d3",
    wall: "#d9e0d3",
    repeat: 2,
    floor(g) {
      g.fillStyle = "#f1ede6";
      g.fillRect(0, 0, 512, 512);
    },
  },
  dark: {
    bg: "#2a2730",
    wall: "#2e2a33",
    repeat: 2,
    floor(g) {
      g.fillStyle = "#3a3640";
      g.fillRect(0, 0, 512, 512);
      const img = g.getImageData(0, 0, 512, 512);
      for (let i = 0; i < img.data.length; i += 4) {
        const n = Math.random() * 18 - 9;
        img.data[i] += n;
        img.data[i + 1] += n;
        img.data[i + 2] += n;
      }
      g.putImageData(img, 0, 0);
    },
  },
};

const BUILDERS = { mailer, tuck, rigid, shipping, magnetic, sleeve, pillow, hexagon, display };

/** Columns × rows for a number of product spaces. */
const GRID: Record<number, [number, number]> = { 1: [1, 1], 2: [2, 1], 3: [3, 1], 4: [2, 2], 6: [3, 2], 8: [4, 2], 9: [3, 3], 12: [4, 3] };

let foamTile: HTMLCanvasElement | null = null;
function foamTexture() {
  if (!foamTile) {
    foamTile = document.createElement("canvas");
    foamTile.width = foamTile.height = 256;
    const g = foamTile.getContext("2d")!;
    const img = g.createImageData(256, 256);
    for (let i = 0; i < img.data.length; i += 4) {
      const n = Math.random() * 255;
      img.data[i] = img.data[i + 1] = img.data[i + 2] = n;
      img.data[i + 3] = 255;
    }
    g.putImageData(img, 0, 0);
  }
  return foamTile;
}

function insertHeight(cfg: MockupConfig, L: number, W: number, H: number) {
  return Math.min(H * (cfg.insert.type === "foam" ? 0.55 : 0.35), Math.max(L, W) * 0.5);
}

/** A label for a jar or bottle: the logo on a white band, wrapped round the product. */
function labelTexture(cfg: MockupConfig, around: number, tall: number) {
  const c = document.createElement("canvas");
  c.width = 1024;
  c.height = Math.max(64, Math.round((1024 * tall) / around));
  const g = c.getContext("2d")!;
  paintBoard(g, c.width, c.height, cfg.kraft ? KRAFT : cfg.colour, cfg.kraft);
  drawArt(g, cfg, c.width, c.height, around, {});
  if (cfg.logo || cfg.text.trim()) drawMark(g, cfg, c.width / 2, c.height / 2, c.width * 0.26, c.height * 0.7, cfg.ink === "original" ? null : cfg.ink === "white" || cfg.ink === "black" ? INK[cfg.ink] : "#b38a2e");
  return tex(c);
}

/** The customer's product (jar, bottle, tube or small carton), one in each space of the insert. */
function buildProducts(k: Kit, cfg: MockupConfig, L: number, W: number, H: number, t: number): THREE.Group | null {
  const { type, colour } = cfg.product;
  if (type === "none") return null;
  const g = new THREE.Group();
  const iL = L - 2 * t, iW = W - 2 * t;
  const [cols, rows] = cfg.insert.type === "none" ? [1, 1] : (GRID[cfg.insert.spaces] ?? [2, 2]);
  const cw = iL / cols, ch = iW / rows;
  const y0 = t + (cfg.insert.type === "foam" || cfg.insert.type === "card" ? insertHeight(cfg, L, W, H) * 0.25 : 0);
  const room = Math.max(H - y0 - Math.max(t * 2, 0.01), 0.05);
  const r = Math.min(cw, ch) * (cfg.insert.type === "none" ? 0.3 : 0.29);
  const glass = colour === "clear" || colour === "amber";
  const tint = { clear: "#ffffff", amber: "#a4581c", white: "#f3f1ee", black: "#1c1b1f", pink: "#f0b8c4" }[colour] ?? "#ffffff";
  const body = k.track(
    glass
      ? new THREE.MeshPhysicalMaterial({ color: tint, transmission: 0.92, roughness: 0.06, thickness: r * 0.3, ior: 1.5, clearcoat: 1, transparent: true, opacity: colour === "clear" ? 0.55 : 0.85 })
      : new THREE.MeshPhysicalMaterial({ color: tint, roughness: 0.35, clearcoat: 0.6 }),
  );
  const cap = k.track(new THREE.MeshStandardMaterial({ color: colour === "black" ? "#c9a24a" : "#1d1c21", metalness: colour === "black" ? 1 : 0.2, roughness: 0.35 }));

  const make = () => {
    const p = new THREE.Group();
    if (type === "carton") {
      const bw = r * 1.7, bd = r * 1.25, bh = Math.min(room * 0.92, r * 3.2);
      const m = k.printed(bw, bh, true, 0.9);
      const box = new THREE.Mesh(k.track(new THREE.BoxGeometry(bw, bh, bd)), [k.surface(bd, bh), k.surface(bd, bh), k.surface(bw, bd), k.surface(bw, bd), m, k.surface(bw, bh)]);
      box.position.y = bh / 2;
      p.add(box);
      return p;
    }
    if (type === "tube") {
      // A squeeze tube standing on its cap.
      const h = Math.min(room * 0.95, r * 7);
      const capH = h * 0.14;
      p.add(at(new THREE.Mesh(k.track(new THREE.CylinderGeometry(r * 0.55, r * 0.6, capH, 32)), cap), 0, capH / 2, 0));
      const pts = [new THREE.Vector2(r * 0.25, 0), new THREE.Vector2(r * 0.8, h * 0.06), new THREE.Vector2(r * 0.85, h * 0.45), new THREE.Vector2(r * 0.7, h * 0.75), new THREE.Vector2(r * 0.3, h * 0.84), new THREE.Vector2(0.001, h * 0.86)];
      const tube = new THREE.Mesh(k.track(new THREE.LatheGeometry(pts, 40)), k.track(new THREE.MeshPhysicalMaterial({ color: tint, roughness: 0.3, clearcoat: 0.5 })));
      tube.position.y = capH;
      p.add(tube);
      const band = new THREE.Mesh(k.track(new THREE.CylinderGeometry(r * 0.852, r * 0.852, h * 0.3, 40, 1, true)), k.track(new THREE.MeshStandardMaterial({ map: k.track(labelTexture(cfg, 2 * Math.PI * r * 0.85, h * 0.3)), roughness: 0.5 })));
      band.rotation.y = Math.PI;
      band.position.y = capH + h * 0.27;
      p.add(band);
      const crimp = new THREE.Mesh(k.track(new THREE.BoxGeometry(r * 1.5, h * 0.08, r * 0.08)), cap);
      crimp.position.y = capH + h * 0.88;
      p.add(crimp);
      return p;
    }
    const tall = type === "bottle";
    const h = Math.min(room * 0.96, tall ? r * 5.5 : r * 2.1);
    const pts = tall
      ? [new THREE.Vector2(0.001, 0), new THREE.Vector2(r * 0.96, 0), new THREE.Vector2(r, h * 0.04), new THREE.Vector2(r, h * 0.58), new THREE.Vector2(r * 0.75, h * 0.7), new THREE.Vector2(r * 0.36, h * 0.78), new THREE.Vector2(r * 0.34, h * 0.84)]
      : [new THREE.Vector2(0.001, 0), new THREE.Vector2(r * 0.95, 0), new THREE.Vector2(r, h * 0.05), new THREE.Vector2(r, h * 0.72), new THREE.Vector2(r * 0.9, h * 0.78)];
    const jar = new THREE.Mesh(k.track(new THREE.LatheGeometry(pts, 48)), body);
    p.add(jar);
    const capR = tall ? r * 0.38 : r * 0.98, capY0 = tall ? h * 0.84 : h * 0.76, capH = h - capY0;
    p.add(at(new THREE.Mesh(k.track(new THREE.CylinderGeometry(capR, capR, capH, 40)), cap), 0, capY0 + capH / 2, 0));
    const lh = tall ? h * 0.36 : h * 0.4;
    const band = new THREE.Mesh(k.track(new THREE.CylinderGeometry(r * 1.004, r * 1.004, lh, 48, 1, true)), k.track(new THREE.MeshStandardMaterial({ map: k.track(labelTexture(cfg, 2 * Math.PI * r, lh)), roughness: 0.55 })));
    band.rotation.y = Math.PI;
    band.position.y = tall ? h * 0.32 : h * 0.38;
    p.add(band);
    return p;
  };

  for (let i = 0; i < cols; i++)
    for (let j = 0; j < rows; j++) {
      const p = make();
      p.position.set(-iL / 2 + cw * (i + 0.5), y0, -iW / 2 + ch * (j + 0.5));
      p.traverse((o) => ((o as THREE.Mesh).castShadow = true));
      g.add(p);
    }
  return g;
}

/** Ribbon with a bow and a round sticker seal (shown on the shut box), and tissue paper lining the inside. */
function buildTouches(k: Kit, cfg: MockupConfig, shut: THREE.Box3, L: number, W: number, H: number, t: number) {
  const x = cfg.extras;
  const closedOnly = new THREE.Group(), inside = new THREE.Group();
  const top = shut.max.y, zf = shut.max.z, zb = shut.min.z, xr = shut.max.x;
  const e = 0.003;

  if (x.ribbon) {
    const mat = k.track(new THREE.MeshPhysicalMaterial({ color: x.ribbon, roughness: 0.35, sheen: 1, sheenColor: new THREE.Color("#ffffff"), sheenRoughness: 0.3, clearcoat: 0.3 }));
    const rw = Math.min(L, W) * 0.09, th = 0.004;
    const strip = (w: number, h: number, d: number, px: number, py: number, pz: number) => {
      const m = new THREE.Mesh(k.track(new THREE.BoxGeometry(w, h, d)), mat);
      m.position.set(px, py, pz);
      m.castShadow = true;
      closedOnly.add(m);
    };
    // One band front to back, one side to side, crossing on the lid.
    strip(rw, th, zf - zb + 2 * e, 0, top + e, (zf + zb) / 2);
    strip(rw, top, th, 0, top / 2, zf + e);
    strip(rw, top, th, 0, top / 2, zb - e);
    strip(2 * xr + 2 * e, th, rw, 0, top + 2 * e, (zf + zb) / 2);
    strip(th, top, rw, xr + e, top / 2, (zf + zb) / 2);
    strip(th, top, rw, -xr - e, top / 2, (zf + zb) / 2);
    // The bow: two loops and two tails.
    const loopR = rw * 1.5;
    for (const s of [1, -1]) {
      const loop = new THREE.Mesh(k.track(new THREE.TorusGeometry(loopR, rw * 0.22, 12, 32)), mat);
      loop.scale.set(1, 0.55, 1.6);
      loop.rotation.set(0, (s * Math.PI) / 5, 0);
      loop.position.set(s * loopR * 0.9, top + loopR * 0.45, (zf + zb) / 2);
      loop.castShadow = true;
      closedOnly.add(loop);
      const tail = new THREE.Mesh(k.track(new THREE.BoxGeometry(rw * 0.8, th, loopR * 2.2)), mat);
      tail.position.set(s * rw * 0.9, top + 3 * e, (zf + zb) / 2 + loopR * 1.1);
      tail.rotation.y = s * 0.35;
      closedOnly.add(tail);
    }
    const knot = new THREE.Mesh(k.track(new THREE.SphereGeometry(rw * 0.55, 16, 12)), mat);
    knot.scale.set(1, 0.6, 1);
    knot.position.set(0, top + rw * 0.25, (zf + zb) / 2);
    closedOnly.add(knot);
  }

  if (x.sticker) {
    // A round seal with the logo, across the front edge of the lid.
    const r = Math.min(L, W, H * 1.4) * 0.16;
    const c = document.createElement("canvas");
    c.width = c.height = 512;
    const g = c.getContext("2d")!;
    g.fillStyle = cfg.extras.ribbon ?? (isDark(cfg.colour) && !cfg.kraft ? "#f4f1ec" : "#5a2150");
    g.beginPath();
    g.arc(256, 256, 256, 0, Math.PI * 2);
    g.fill();
    const light = isDark(g.fillStyle as string);
    if (cfg.logo || cfg.text.trim()) drawMark(g, cfg, 256, 256, 330, 300, light ? "#ffffff" : "#1d1422");
    const map = k.track(tex(c));
    const mat = k.track(new THREE.MeshPhysicalMaterial({ map, transparent: true, alphaTest: 0.5, roughness: 0.25, clearcoat: 0.6 }));
    const front = new THREE.Mesh(k.track(new THREE.CircleGeometry(r, 48, Math.PI, Math.PI)), mat);
    front.position.set(x.ribbon ? L * 0.3 : 0, top, zf + e * 1.5);
    closedOnly.add(front);
    const over = new THREE.Mesh(k.track(new THREE.CircleGeometry(r, 48, 0, Math.PI)), mat);
    over.rotation.x = -Math.PI / 2;
    over.position.set(front.position.x, top + e * 1.5, zf);
    closedOnly.add(over);
  }

  if (x.tissue) {
    // A sheet of tissue lining the floor and walls, with soft wrinkles.
    const iL = L - 2 * t - 0.006, iW = W - 2 * t - 0.006;
    const up = H * 0.9;
    const A = iL / 2 + up, B = iW / 2 + up;
    const geo = k.track(new THREE.PlaneGeometry(2 * A, 2 * B, 90, 90));
    geo.rotateX(-Math.PI / 2);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const u = pos.getX(i), v = pos.getZ(i);
      const ux = Math.max(0, Math.abs(u) - iL / 2), vz = Math.max(0, Math.abs(v) - iW / 2);
      const rise = Math.max(ux, vz);
      const wr = Math.sin(u * 37 + v * 11) * 0.004 + Math.sin(v * 53 - u * 7) * 0.003 + Math.sin((u + v) * 90) * 0.0015;
      const px = Math.sign(u) * Math.min(Math.abs(u), iL / 2) - (ux > 0 ? Math.sign(u) * (0.004 + wr) : 0);
      const pz = Math.sign(v) * Math.min(Math.abs(v), iW / 2) - (vz > 0 ? Math.sign(v) * (0.004 + wr) : 0);
      pos.setXYZ(i, px, t + 0.003 + Math.min(rise, up) + (rise === 0 ? Math.abs(wr) : 0), pz);
    }
    geo.computeVertexNormals();
    const c = document.createElement("canvas");
    c.width = c.height = 512;
    const g = c.getContext("2d")!;
    g.fillStyle = x.tissue;
    g.fillRect(0, 0, 512, 512);
    if (x.tissueLogo && (cfg.logo || cfg.text.trim())) {
      g.globalAlpha = 0.45;
      const ink = isDark(x.tissue) ? "#ffffff" : "#1d1422";
      for (const [px, py] of [[128, 128], [384, 384]] as const) drawMark(g, cfg, px, py, 160, 110, ink);
    }
    const map = k.track(tex(c));
    map.wrapS = map.wrapT = THREE.RepeatWrapping;
    map.repeat.set(4 * A, 4 * B);
    const mat = k.track(new THREE.MeshStandardMaterial({ map, roughness: 0.95, side: THREE.DoubleSide, transparent: true, opacity: 0.94 }));
    const sheet = new THREE.Mesh(geo, mat);
    sheet.receiveShadow = true;
    inside.add(sheet);
  }
  return { closedOnly, inside };
}

/** The insert that sits on the floor of the box: dividers, or foam / card with a cut-out for each product. */
function buildInsert(k: Kit, cfg: MockupConfig, L: number, W: number, H: number, t: number): THREE.Group | null {
  const { type, spaces } = cfg.insert;
  if (type === "none") return null;
  const g = new THREE.Group();
  const iL = L - 2 * t - 0.004, iW = W - 2 * t - 0.004;
  const [cols, rows] = GRID[spaces] ?? [2, 2];

  if (type === "dividers") {
    const hd = H * 0.86, dt = Math.max(t * 0.8, 0.005);
    for (let i = 1; i < cols; i++) {
      const p = k.panel(iW, hd, k.inner(iW, hd), k.inner(iW, hd), dt);
      g.add(at(FACE.right(p), -iL / 2 + (iL * i) / cols, t + hd / 2, 0));
    }
    for (let j = 1; j < rows; j++) {
      const p = k.panel(iL, hd, k.inner(iL, hd), k.inner(iL, hd), dt);
      g.add(at(p, 0, t + hd / 2, -iW / 2 + (iW * j) / rows));
    }
    return g;
  }

  const foam = type === "foam";
  const hp = insertHeight(cfg, L, W, H);
  const shape = new THREE.Shape();
  shape.moveTo(-iL / 2, -iW / 2);
  shape.lineTo(iL / 2, -iW / 2);
  shape.lineTo(iL / 2, iW / 2);
  shape.lineTo(-iL / 2, iW / 2);
  shape.closePath();
  const cw = iL / cols, ch = iW / rows;
  const m = Math.min(cw, ch) * 0.14;
  const hw = cw / 2 - m, hh = ch / 2 - m;
  const r = foam ? Math.min(hw, hh) * 0.35 : Math.min(hw, hh) * 0.08;
  for (let i = 0; i < cols; i++)
    for (let j = 0; j < rows; j++) {
      const cx = -iL / 2 + cw * (i + 0.5), cy = -iW / 2 + ch * (j + 0.5);
      const hole = new THREE.Path();
      hole.moveTo(cx - hw + r, cy - hh);
      hole.lineTo(cx + hw - r, cy - hh);
      hole.quadraticCurveTo(cx + hw, cy - hh, cx + hw, cy - hh + r);
      hole.lineTo(cx + hw, cy + hh - r);
      hole.quadraticCurveTo(cx + hw, cy + hh, cx + hw - r, cy + hh);
      hole.lineTo(cx - hw + r, cy + hh);
      hole.quadraticCurveTo(cx - hw, cy + hh, cx - hw, cy + hh - r);
      hole.lineTo(cx - hw, cy - hh + r);
      hole.quadraticCurveTo(cx - hw, cy - hh, cx - hw + r, cy - hh);
      shape.holes.push(hole);
    }
  const geo = k.track(new THREE.ExtrudeGeometry(shape, { depth: hp, bevelEnabled: false, curveSegments: 10 }));
  let mat: THREE.Material;
  if (foam) {
    const bump = k.track(new THREE.CanvasTexture(foamTexture()));
    bump.wrapS = bump.wrapT = THREE.RepeatWrapping;
    bump.repeat.set(6, 6);
    mat = k.track(new THREE.MeshStandardMaterial({ color: "#232126", roughness: 1, bumpMap: bump, bumpScale: 1.2 }));
  } else mat = k.inner(1, 1);
  const block = new THREE.Mesh(geo, mat);
  block.rotation.x = -Math.PI / 2;
  block.position.y = t;
  block.castShadow = block.receiveShadow = true;
  g.add(block);
  // The cut-outs have a floor, so the product sits a quarter of the way up.
  const floor = new THREE.Mesh(k.track(new THREE.BoxGeometry(iL, hp * 0.25, iW)), mat);
  floor.position.y = t + hp * 0.125;
  floor.receiveShadow = true;
  g.add(floor);
  return g;
}

/** A soft dark patch right under the box, so it sits on the floor instead of floating. */
function contactShadow(k: Kit, L: number, W: number) {
  const c = document.createElement("canvas");
  c.width = c.height = 256;
  const g = c.getContext("2d")!;
  g.filter = "blur(18px)";
  g.fillStyle = "rgba(40,20,40,0.55)";
  g.fillRect(40, 40, 176, 176);
  const m = k.track(new THREE.MeshBasicMaterial({ map: k.track(tex(c)), transparent: true, depthWrite: false }));
  const p = new THREE.Mesh(k.track(new THREE.PlaneGeometry(L * 1.45, W * 1.45)), m);
  p.rotation.x = -Math.PI / 2;
  p.position.y = 0.002;
  p.renderOrder = -1;
  return p;
}

// ---------- scene ----------

export class MockupScene {
  private renderer: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  private camera = new THREE.PerspectiveCamera(32, 1, 0.01, 100);
  private controls: OrbitControls;
  private built: Built | null = null;
  private closedOnly: THREE.Group | null = null;
  private open = 0;
  private openTarget = 0;
  private frame = 0;
  private pending: MockupConfig | null = null;
  private ground: THREE.Mesh;
  private resizeObs: ResizeObserver;
  private visible = true;
  private io: IntersectionObserver;

  constructor(private host: HTMLElement, reducedMotion: boolean) {
    this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.05;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.VSMShadowMap;
    host.appendChild(this.renderer.domElement);

    const pmrem = new THREE.PMREMGenerator(this.renderer);
    const room = new RoomEnvironment();
    this.scene.environment = pmrem.fromScene(room, 0.04).texture;
    room.dispose();
    pmrem.dispose();
    this.scene.environmentIntensity = 0.7;

    const key = new THREE.DirectionalLight("#fff6ee", 2.4);
    key.position.set(2, 6, 3);
    key.castShadow = true;
    key.shadow.mapSize.set(1024, 1024);
    key.shadow.camera.left = key.shadow.camera.bottom = -3;
    key.shadow.camera.right = key.shadow.camera.top = 3;
    key.shadow.radius = 12;
    key.shadow.blurSamples = 16;
    key.shadow.bias = -0.0004;
    key.shadow.normalBias = 0.01;
    const fill = new THREE.DirectionalLight("#e9e4ff", 0.5);
    fill.position.set(-4, 2, 3);
    this.scene.add(key, fill, new THREE.HemisphereLight("#ffffff", "#d8c8d6", 0.35));

    this.ground = new THREE.Mesh(new THREE.PlaneGeometry(30, 30), new THREE.ShadowMaterial({ opacity: 0.14 }));
    this.ground.rotation.x = -Math.PI / 2;
    this.ground.receiveShadow = true;
    this.scene.add(this.ground);

    this.camera.position.set(2.6, 2.0, 3.6);
    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = true;
    this.controls.enablePan = false;
    this.controls.minPolarAngle = 0.15;
    this.controls.maxPolarAngle = Math.PI / 2 - 0.04;
    this.controls.autoRotate = !reducedMotion;
    this.controls.autoRotateSpeed = 1.2;
    this.controls.addEventListener("start", () => (this.controls.autoRotate = false));

    this.resizeObs = new ResizeObserver(() => this.resize());
    this.resizeObs.observe(host);
    this.io = new IntersectionObserver(([e]) => (this.visible = e.isIntersecting));
    this.io.observe(host);
    this.resize();
    this.loop();
  }

  private resize() {
    const w = this.host.clientWidth || 1, h = this.host.clientHeight || 1;
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
  }

  private sceneKind: SceneKind = "studio";
  private sceneProps = new THREE.Group();
  private turn: { start: number; secs: number; from: THREE.Vector3 } | null = null;

  /** Puts the box on a desk, marble, a shop shelf or a dark table, or back in the plain studio. */
  setScene(kind: SceneKind) {
    if (kind === this.sceneKind) return;
    this.sceneKind = kind;
    this.scene.remove(this.sceneProps);
    this.sceneProps.traverse((o) => {
      const m = o as THREE.Mesh;
      m.geometry?.dispose();
      const mat = m.material as THREE.MeshStandardMaterial | undefined;
      mat?.map?.dispose();
      mat?.dispose();
    });
    this.sceneProps = new THREE.Group();
    const sc = SCENES[kind];
    this.ground.visible = kind === "studio";
    this.scene.background = kind === "studio" ? null : new THREE.Color(sc.bg);
    if (sc.floor) {
      const c = document.createElement("canvas");
      c.width = c.height = 512;
      sc.floor(c.getContext("2d")!);
      const t = tex(c);
      t.wrapS = t.wrapT = THREE.RepeatWrapping;
      t.repeat.set(sc.repeat ?? 2, sc.repeat ?? 2);
      const floorMat = new THREE.MeshStandardMaterial({ map: t, roughness: kind === "marble" ? 0.25 : 0.7 });
      if (kind === "shelf") {
        // A shelf plank with a front edge.
        const plank = new THREE.Mesh(new THREE.BoxGeometry(9, 0.12, 3.4), floorMat);
        plank.position.set(0, -0.06, -0.2);
        plank.receiveShadow = true;
        this.sceneProps.add(plank);
      } else {
        const floor = new THREE.Mesh(new THREE.PlaneGeometry(14, 14), floorMat);
        floor.rotation.x = -Math.PI / 2;
        floor.position.y = -0.001;
        floor.receiveShadow = true;
        this.sceneProps.add(floor);
      }
      const wall = new THREE.Mesh(new THREE.PlaneGeometry(16, 9), new THREE.MeshStandardMaterial({ color: sc.wall, roughness: 0.95 }));
      wall.position.set(0, 4.5, -1.9);
      wall.receiveShadow = true;
      this.sceneProps.add(wall);
    }
    this.scene.add(this.sceneProps);
  }

  /**
   * Records the box turning once around, as a video the customer can download and share.
   * Uses the browser's own recorder (MP4 in Safari, WebM elsewhere), so nothing leaves the device.
   */
  recordTurntable(secs = 6): Promise<Blob | null> {
    const canvas = this.renderer.domElement;
    if (!("captureStream" in canvas) || typeof MediaRecorder === "undefined") return Promise.resolve(null);
    const type = ["video/mp4;codecs=avc1", "video/mp4", "video/webm;codecs=vp9", "video/webm"].find((t) => MediaRecorder.isTypeSupported(t));
    if (!type) return Promise.resolve(null);
    const bg = this.scene.background;
    if (!bg) this.scene.background = new THREE.Color(SCENES.studio.bg);
    const rec = new MediaRecorder(canvas.captureStream(30), { mimeType: type, videoBitsPerSecond: 6_000_000 });
    const parts: Blob[] = [];
    rec.ondataavailable = (e) => e.data.size && parts.push(e.data);
    this.controls.autoRotate = false;
    this.turn = { start: performance.now(), secs, from: this.camera.position.clone().sub(this.controls.target) };
    return new Promise((resolve) => {
      rec.onstop = () => {
        this.scene.background = bg;
        resolve(parts.length ? new Blob(parts, { type: type.split(";")[0] }) : null);
      };
      rec.start();
      setTimeout(() => {
        this.turn = null;
        rec.stop();
      }, secs * 1000 + 150);
    });
  }

  private loop = () => {
    this.frame = requestAnimationFrame(this.loop);
    if (this.pending) {
      this.rebuild(this.pending);
      this.pending = null;
    }
    if (!this.visible) return;
    if (Math.abs(this.open - this.openTarget) > 0.0005) {
      this.open += (this.openTarget - this.open) * 0.08;
      if (Math.abs(this.open - this.openTarget) < 0.002) this.open = this.openTarget;
      this.built?.pose(this.open);
      if (this.closedOnly) this.closedOnly.visible = this.open < 0.02;
    }
    if (this.turn) {
      const a = (((performance.now() - this.turn.start) / 1000 / this.turn.secs) * Math.PI * 2) % (Math.PI * 2);
      this.camera.position.copy(this.controls.target).add(this.turn.from.clone().applyAxisAngle(new THREE.Vector3(0, 1, 0), a));
      this.camera.lookAt(this.controls.target);
    } else this.controls.update();
    this.renderer.render(this.scene, this.camera);
  };

  /** Rebuilds the box on the next frame (many quick changes, like dragging a slider, cost one rebuild). */
  set(cfg: MockupConfig) {
    this.pending = cfg;
  }

  setOpen(open: boolean) {
    this.openTarget = open ? 1 : 0;
  }

  private rebuild(cfg: MockupConfig) {
    const first = !this.built;
    if (this.built) {
      this.scene.remove(this.built.group);
      this.built.disposables.forEach((d) => d.dispose());
    }
    const max = Math.max(cfg.mm.l, cfg.mm.w, cfg.mm.h);
    const s = 2 / max;
    // Keep very flat or very thin boxes visible.
    const min = max / 25;
    const L = Math.max(cfg.mm.l, min) * s, H = Math.max(cfg.mm.h, min) * s;
    // A hexagon box is as deep as it is wide.
    const W = cfg.style === "hexagon" ? L : Math.max(cfg.mm.w, min) * s;
    const board = { rigid: 2.5, magnetic: 2.5, sleeve: 1.5, hexagon: 2, shipping: 4, mailer: 2.5, display: 3, tuck: 0.6, pillow: 0.6 }[cfg.style];
    const t = Math.min(Math.max(board * s, 0.006), Math.min(L, W, H) / 8);
    const kit = new Kit(cfg, t);
    this.built = BUILDERS[cfg.style](kit, cfg, L, W, H, t);
    this.built.pose(this.open);
    const space = this.built.inner ?? { parent: this.built.group, L, W, H, t };
    const insert = this.built.noInsert ? null : buildInsert(kit, cfg, space.L, space.W, space.H, space.t);
    if (insert) space.parent.add(insert);
    const products = buildProducts(kit, this.built.noInsert ? { ...cfg, insert: { type: "none", spaces: 1 } } : cfg, space.L, space.W, space.H, space.t);
    if (products) space.parent.add(products);
    this.scene.add(this.built.group);
    this.ground.position.y = 0;
    // Aim at the middle of the box, open and shut, and back the camera off far enough to fit it.
    const bounds = new THREE.Box3();
    let shut = new THREE.Box3();
    for (const o of [0, 1]) {
      this.built.pose(o);
      this.built.group.updateMatrixWorld(true);
      const b = new THREE.Box3().setFromObject(this.built.group);
      if (o === 0) shut = b;
      bounds.union(b);
    }
    // Ribbon and sticker sit on the shut box; tissue paper lines the inside.
    const touches = buildTouches(kit, this.built.noInsert ? { ...cfg, extras: { ...cfg.extras, tissue: null } } : cfg, shut, space.L, space.W, space.H, space.t);
    this.closedOnly = touches.closedOnly;
    this.built.group.add(contactShadow(kit, L, W));
    this.built.group.add(touches.closedOnly);
    space.parent.add(touches.inside);
    this.built.pose(this.open);
    this.closedOnly.visible = this.open < 0.02;
    const sphere = bounds.getBoundingSphere(new THREE.Sphere());
    const target = sphere.center.clone().lerp(new THREE.Vector3(0, H / 2, 0), 0.4);
    const radius = sphere.radius * 0.82;
    const fov = THREE.MathUtils.degToRad(this.camera.fov);
    const fit = Math.max(radius / Math.sin(fov / 2), radius / Math.sin(Math.atan(Math.tan(fov / 2) * this.camera.aspect))) * 1.0;
    const dir = first ? new THREE.Vector3(0.55, 0.42, 0.75).normalize() : this.camera.position.clone().sub(this.controls.target).normalize();
    this.controls.target.copy(target);
    this.camera.position.copy(target).addScaledVector(dir, fit);
    this.controls.minDistance = fit * 0.45;
    this.controls.maxDistance = fit * 2.2;
  }

  /** A JPEG of the current view on a light backdrop, for the email and the download button. */
  snapshot(): Promise<Blob | null> {
    const bg = this.scene.background;
    if (!bg) this.scene.background = new THREE.Color(SCENES.studio.bg);
    this.renderer.render(this.scene, this.camera);
    return new Promise((resolve) => {
      this.renderer.domElement.toBlob(
        (b) => {
          this.scene.background = bg;
          resolve(b);
        },
        "image/jpeg",
        0.9,
      );
    });
  }

  rotateTo(view: "front" | "top" | "angle" | "inside") {
    const d = this.camera.position.distanceTo(this.controls.target);
    const dir =
      view === "front" ? new THREE.Vector3(0, 0.12, 1) : view === "top" ? new THREE.Vector3(0, 1, 0.35) : view === "inside" ? new THREE.Vector3(0.25, 1, 0.75) : new THREE.Vector3(0.55, 0.42, 0.75);
    this.controls.autoRotate = false;
    this.camera.position.copy(this.controls.target).addScaledVector(dir.normalize(), d);
  }

  dispose() {
    cancelAnimationFrame(this.frame);
    this.resizeObs.disconnect();
    this.io.disconnect();
    this.built?.disposables.forEach((d) => d.dispose());
    this.controls.dispose();
    this.scene.environment?.dispose();
    this.renderer.dispose();
    this.renderer.domElement.remove();
  }
}
