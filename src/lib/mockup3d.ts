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

export type BoxStyle = "mailer" | "tuck" | "rigid" | "shipping";
export type LogoInk = "original" | "white" | "black" | "gold" | "silver";
export type Finish = "matte" | "gloss" | "soft";

export type MockupConfig = {
  style: BoxStyle;
  /** Length, width and height in millimetres. */
  mm: { l: number; w: number; h: number };
  colour: string;
  kraft: boolean;
  inside: "white" | "kraft";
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
};

type Built = { group: THREE.Group; pose: (open: number) => void; disposables: { dispose(): void }[] };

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
function faceMaps(cfg: MockupConfig, w: number, h: number, withMark: boolean, scale = 1) {
  const long = 1024;
  const pw = Math.max(64, Math.round(w >= h ? long : (long * w) / h));
  const ph = Math.max(64, Math.round(h >= w ? long : (long * h) / w));
  const colour = document.createElement("canvas");
  colour.width = pw;
  colour.height = ph;
  const g = colour.getContext("2d")!;
  paintBoard(g, pw, ph, cfg.kraft ? KRAFT : cfg.colour, cfg.kraft);
  const hasMark = withMark && (cfg.logo || cfg.text.trim());
  const s = cfg.logoScale * scale;
  const bw = pw * s, bh = ph * Math.min(0.85, s * 1.1);
  const foil = cfg.ink === "gold" || cfg.ink === "silver";
  if (hasMark && !foil) drawMark(g, cfg, pw / 2, ph / 2, bw, bh, cfg.ink === "original" ? null : INK[cfg.ink as "white" | "black"]);
  foldShade(g, pw, ph);

  const out: { map: THREE.CanvasTexture; foil?: THREE.CanvasTexture } = { map: tex(colour) };
  if (hasMark && foil) {
    const m = document.createElement("canvas");
    m.width = pw;
    m.height = ph;
    const mg = m.getContext("2d")!;
    drawMark(mg, cfg, pw / 2, ph / 2, bw, bh, mg.createLinearGradient(0, 0, 1, 1));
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
  constructor(private cfg: MockupConfig, private t: number) {}

  track<T extends { dispose(): void }>(x: T) {
    this.disposables.push(x);
    return x;
  }

  printed(w: number, h: number, withMark: boolean, scale = 1, uv?: UV) {
    const { map, foil } = faceMaps(this.cfg, w, h, withMark, scale);
    this.track(map);
    for (const t of [map, foil]) {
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
          }),
        ),
      );
    }
    return this.track(m);
  }

  plain(kind: "outside" | "inside" | "edge") {
    const c = this.cfg;
    const insideKraft = c.inside === "kraft" || c.kraft;
    if (kind === "inside" && insideKraft) {
      const cv = document.createElement("canvas");
      cv.width = cv.height = 512;
      paintBoard(cv.getContext("2d")!, 512, 512, KRAFT, true);
      return this.track(new THREE.MeshStandardMaterial({ map: this.track(tex(cv)), roughness: 0.9 }));
    }
    const colour = kind === "inside" ? "#f4f1ec" : kind === "edge" ? (c.style === "rigid" ? (c.kraft ? KRAFT : c.colour) : insideKraft ? "#c79c6c" : "#ece6dc") : c.kraft ? KRAFT : c.colour;
    return this.track(new THREE.MeshStandardMaterial({ color: colour, roughness: 0.85 }));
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
    const mesh = new THREE.Mesh(geo, [edge, edge, edge, edge, outside, inside ?? this.plain("inside")]);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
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
  g.add(at(FACE.down(k.panel(L, W, k.plain("outside"))), 0, t / 2, 0));
  const front = k.printed(L, H, frontMark, 0.8), frontIn = k.plain("inside");
  if (thumbNotch) k.notch(L, H, front, frontIn);
  g.add(at(FACE.front(k.panel(L, H, front, frontIn)), 0, H / 2, W / 2 - t / 2));
  g.add(at(FACE.back(k.panel(L, H, k.printed(L, H, sideMark, 0.6))), 0, H / 2, -W / 2 + t / 2));
  g.add(at(FACE.right(k.panel(W - 2 * t, H, k.printed(W - 2 * t, H, sideMark, 0.6))), L / 2 - t / 2, H / 2, 0));
  g.add(at(FACE.left(k.panel(W - 2 * t, H, k.printed(W - 2 * t, H, sideMark, 0.6))), -L / 2 + t / 2, H / 2, 0));
  return g;
}

const ease = (x: number) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
const part = (open: number, a: number, b: number) => ease(Math.min(1, Math.max(0, (open - a) / (b - a))));

// ---------- styles ----------

function mailer(k: Kit, cfg: MockupConfig, L: number, W: number, H: number, t: number): Built {
  const group = tray(k, cfg, L, W, H, t);
  const lid = at(new THREE.Group(), 0, H, -W / 2);
  lid.add(at(FACE.up(k.panel(L, W, k.printed(L, W, cfg.print.top))), 0, t / 2, W / 2));
  // Front tuck flap: tucks inside the front wall when closed.
  const fh = H * 0.82;
  const flap = at(new THREE.Group(), 0, 0, W);
  flap.add(at(k.panel(L - 4 * t, fh, k.plain("outside")), 0, -fh / 2, -1.5 * t));
  lid.add(flap);
  // Dust flaps on the lid's sides fold down inside the side walls.
  for (const s of [1, -1]) {
    const d = at(new THREE.Group(), s * (L / 2 - 2.5 * t), 0, W / 2);
    const p = k.panel(W * 0.8, H * 0.7, k.plain("inside"));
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
  lid.add(at(FACE.up(k.panel(L, W, k.printed(L, W, cfg.print.top, 0.75))), 0, t / 2, W / 2));
  const fh = Math.min(W * 0.55, H * 0.3);
  const flap = at(new THREE.Group(), 0, 0, W);
  flap.add(at(k.panel(L - 4 * t, fh, k.plain("outside")), 0, -fh / 2, -1.5 * t));
  lid.add(flap);
  group.add(lid);
  // Dust flaps hinged on the side walls, folded in under the lid.
  const dusts: THREE.Group[] = [];
  const dd = Math.min(L * 0.4, W * 0.5);
  for (const s of [1, -1]) {
    const d = at(new THREE.Group(), s * (L / 2 - t), H - t, 0);
    d.add(at(FACE.up(k.panel(dd, W - 4 * t, k.plain("inside"))), -s * (dd / 2), 0, 0));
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
  lidIn.add(at(FACE.up(k.panel(LL, WW, k.printed(LL, WW, cfg.print.top))), 0, t / 2, 0));
  lidIn.add(at(FACE.front(k.panel(LL, D, k.printed(LL, D, cfg.print.front, 0.9))), 0, -D / 2 + t, WW / 2 - t / 2));
  lidIn.add(at(FACE.back(k.panel(LL, D, k.plain("outside"))), 0, -D / 2 + t, -WW / 2 + t / 2));
  lidIn.add(at(FACE.right(k.panel(WW - 2 * t, D, k.plain("outside"))), LL / 2 - t / 2, -D / 2 + t, 0));
  lidIn.add(at(FACE.left(k.panel(WW - 2 * t, D, k.plain("outside"))), -LL / 2 + t / 2, -D / 2 + t, 0));
  // The lid's pivot sits on its back edge so it can tip back as it lifts.
  const lid = new THREE.Group();
  lidIn.position.set(0, 0, WW / 2);
  lid.add(lidIn);
  group.add(lid);
  return {
    group,
    disposables: k.disposables,
    pose(open) {
      const up = part(open, 0, 0.6), tip = part(open, 0.35, 1);
      lid.position.set(0, H + up * (D + H * 0.25) + tip * H * 0.15, -WW / 2 - tip * WW * 0.35);
      lid.rotation.x = -tip * THREE.MathUtils.degToRad(60);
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
    d.add(at(FACE.up(k.panel(hw, W - 2 * t, k.plain("outside"))), -s * (hw / 2), t / 2, 0));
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

const BUILDERS = { mailer, tuck, rigid, shipping };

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
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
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
    key.shadow.mapSize.set(2048, 2048);
    key.shadow.camera.left = key.shadow.camera.bottom = -3;
    key.shadow.camera.right = key.shadow.camera.top = 3;
    key.shadow.radius = 4;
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
    }
    this.controls.update();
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
    const L = Math.max(cfg.mm.l, min) * s, W = Math.max(cfg.mm.w, min) * s, H = Math.max(cfg.mm.h, min) * s;
    const board = cfg.style === "rigid" ? 2.5 : cfg.style === "shipping" ? 4 : cfg.style === "mailer" ? 2.5 : 0.6;
    const t = Math.min(Math.max(board * s, 0.006), Math.min(L, W, H) / 8);
    const kit = new Kit(cfg, t);
    this.built = BUILDERS[cfg.style](kit, cfg, L, W, H, t);
    this.built.pose(this.open);
    this.built.group.add(contactShadow(kit, L, W));
    this.scene.add(this.built.group);
    this.ground.position.y = 0;
    // Aim at the middle of the box, open and shut, and back the camera off far enough to fit it.
    const bounds = new THREE.Box3();
    for (const o of [0, 1]) {
      this.built.pose(o);
      this.built.group.updateMatrixWorld(true);
      bounds.union(new THREE.Box3().setFromObject(this.built.group));
    }
    this.built.pose(this.open);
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
    this.scene.background = new THREE.Color("#f3eef4");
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

  rotateTo(view: "front" | "top" | "angle") {
    const d = this.camera.position.distanceTo(this.controls.target);
    const dir = view === "front" ? new THREE.Vector3(0, 0.12, 1) : view === "top" ? new THREE.Vector3(0, 1, 0.35) : new THREE.Vector3(0.55, 0.42, 0.75);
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
