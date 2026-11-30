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
  logo: HTMLImageElement | null;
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

/** Fills a canvas with the board colour, plus fibres when the board is kraft. */
function paintBoard(g: CanvasRenderingContext2D, w: number, h: number, colour: string, kraft: boolean) {
  g.fillStyle = colour;
  g.fillRect(0, 0, w, h);
  if (kraft) {
    g.save();
    g.globalCompositeOperation = "multiply";
    g.fillStyle = g.createPattern(kraftTile(), "repeat")!;
    g.fillRect(0, 0, w, h);
    g.restore();
  }
}

/** The logo (or brand name) as a single-colour or full-colour picture, sized to fit a box of bw × bh pixels. */
function drawMark(g: CanvasRenderingContext2D, cfg: MockupConfig, cx: number, cy: number, bw: number, bh: number, solid: string | null) {
  const tmp = document.createElement("canvas");
  if (cfg.logo) {
    const iw = cfg.logo.naturalWidth || 512, ih = cfg.logo.naturalHeight || 512;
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
    tg.fillStyle = solid;
    tg.fillRect(0, 0, tmp.width, tmp.height);
  }
  g.drawImage(tmp, cx - tmp.width / 2, cy - tmp.height / 2);
}

function isDark(hex: string) {
  const c = new THREE.Color(hex);
  return c.r * 0.299 + c.g * 0.587 + c.b * 0.114 < 0.5;
}

/** Colour, roughness and metalness maps for one printed face of w × h scene units. */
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
  if (hasMark) drawMark(g, cfg, pw / 2, ph / 2, bw, bh, cfg.ink === "original" ? null : INK[cfg.ink]);

  const out: { map: THREE.CanvasTexture; metal?: THREE.CanvasTexture } = { map: tex(colour) };
  if (hasMark && foil) {
    // White where the foil is, black elsewhere: three.js reads this as "metal here".
    const m = document.createElement("canvas");
    m.width = pw;
    m.height = ph;
    const mg = m.getContext("2d")!;
    mg.fillStyle = "#000";
    mg.fillRect(0, 0, pw, ph);
    drawMark(mg, cfg, pw / 2, ph / 2, bw, bh, "#fff");
    out.metal = tex(m, false);
  }
  return out;
}

function tex(c: HTMLCanvasElement, srgb = true) {
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

// ---------- materials and panels ----------

class Kit {
  disposables: { dispose(): void }[] = [];
  constructor(private cfg: MockupConfig, private t: number) {}

  private track<T extends { dispose(): void }>(x: T) {
    this.disposables.push(x);
    return x;
  }

  printed(w: number, h: number, withMark: boolean, scale = 1, uv?: { repeat: [number, number]; offset: [number, number] }) {
    const { map, metal } = faceMaps(this.cfg, w, h, withMark, scale);
    this.track(map);
    if (metal) this.track(metal);
    for (const t of [map, metal]) {
      if (t && uv) {
        t.repeat.set(...uv.repeat);
        t.offset.set(...uv.offset);
      }
    }
    const f = this.cfg.finish;
    const m = new THREE.MeshPhysicalMaterial({
      map,
      roughness: f === "gloss" ? 0.32 : f === "soft" ? 0.95 : 0.78,
      clearcoat: f === "gloss" ? 0.7 : 0,
      clearcoatRoughness: 0.15,
      sheen: f === "soft" ? 0.4 : 0,
      metalness: metal ? 1 : 0,
      metalnessMap: metal ?? null,
    });
    if (metal) {
      // Foil is shiny even on a matte box.
      m.roughnessMap = metal;
      m.roughness = f === "gloss" ? 0.32 : 0.78;
      m.onBeforeCompile = (s) => {
        s.fragmentShader = s.fragmentShader.replace(
          "#include <roughnessmap_fragment>",
          "float roughnessFactor = roughness;\n#ifdef USE_ROUGHNESSMAP\n roughnessFactor = mix(roughness, 0.18, texture2D(roughnessMap, vRoughnessMapUv).g);\n#endif",
        );
      };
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

  /** A flat panel w wide and h tall whose +z face is the outside. */
  panel(w: number, h: number, outside: THREE.Material, inside?: THREE.Material, thick = this.t) {
    const geo = this.track(new THREE.BoxGeometry(Math.max(w, 0.001), Math.max(h, 0.001), thick));
    const edge = this.plain("edge");
    const mesh = new THREE.Mesh(geo, [edge, edge, edge, edge, outside, inside ?? this.plain("inside")]);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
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
function tray(k: Kit, cfg: MockupConfig, L: number, W: number, H: number, t: number, sideMark = cfg.print.sides, frontMark = cfg.print.front) {
  const g = new THREE.Group();
  g.add(at(FACE.down(k.panel(L, W, k.plain("outside"))), 0, t / 2, 0));
  g.add(at(FACE.front(k.panel(L, H, k.printed(L, H, frontMark, 0.8))), 0, H / 2, W / 2 - t / 2));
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
  const group = tray(k, cfg, L, W, H, t, cfg.print.sides, cfg.print.front || cfg.print.top);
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
    this.scene.environmentIntensity = 0.55;

    const key = new THREE.DirectionalLight("#fff6ee", 2.4);
    key.position.set(3, 5, 2);
    key.castShadow = true;
    key.shadow.mapSize.set(2048, 2048);
    key.shadow.camera.left = key.shadow.camera.bottom = -3;
    key.shadow.camera.right = key.shadow.camera.top = 3;
    key.shadow.radius = 5;
    key.shadow.bias = -0.0004;
    key.shadow.normalBias = 0.01;
    const fill = new THREE.DirectionalLight("#e9e4ff", 0.5);
    fill.position.set(-4, 2, 3);
    this.scene.add(key, fill, new THREE.HemisphereLight("#ffffff", "#d8c8d6", 0.35));

    this.ground = new THREE.Mesh(new THREE.PlaneGeometry(30, 30), new THREE.ShadowMaterial({ opacity: 0.22 }));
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
    const radius = sphere.radius * 0.92;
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
