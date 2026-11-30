"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { submitLead } from "@/lib/submitLead";
import { quoteReply, quoteReplyDays } from "@/lib/promise";
import type { SceneKind, ArtMode, BoxStyle, Finish, InsertType, LogoInk, MockupConfig, MockupScene, ProductType } from "@/lib/mockup3d";

type Unit = "in" | "cm" | "mm";
const MM_PER: Record<Unit, number> = { in: 25.4, cm: 10, mm: 1 };

const STYLES: { id: BoxStyle; name: string; note: string; size: [number, number, number] }[] = [
  { id: "mailer", name: "Mailer box", note: "Opens like a lid, for subscriptions and e-commerce", size: [10, 8, 3] },
  { id: "tuck", name: "Tuck end box", note: "Folding carton for cosmetics and retail", size: [3, 2, 6] },
  { id: "rigid", name: "Rigid lid box", note: "Two-piece luxury gift box", size: [9, 7, 4] },
  { id: "shipping", name: "Shipping box", note: "Corrugated carton with top flaps", size: [14, 10, 8] },
  { id: "magnetic", name: "Magnetic gift box", note: "Rigid box with a hinged lid that snaps shut", size: [9, 7, 3.5] },
  { id: "sleeve", name: "Sleeve and tray", note: "A drawer that slides out of a printed sleeve", size: [8, 6, 2.5] },
  { id: "pillow", name: "Pillow box", note: "Curved box for small gifts and accessories", size: [8, 4, 1.8] },
  { id: "hexagon", name: "Hexagon box", note: "Six-sided gift box with a lid", size: [6, 6, 3] },
  { id: "display", name: "Display box", note: "Counter display with a printed header", size: [12, 8, 7] },
];

const COLOURS = [
  { name: "White", hex: "#f7f5f0" },
  { name: "Kraft", hex: "#b98a5a", kraft: true },
  { name: "Black", hex: "#1b1a1d" },
  { name: "Mulberry", hex: "#5a2150" },
  { name: "Navy", hex: "#1f2c4c" },
  { name: "Sage", hex: "#9caf88" },
  { name: "Blush", hex: "#ecc6c2" },
];

const INKS: { id: LogoInk; name: string }[] = [
  { id: "original", name: "Logo colours" },
  { id: "white", name: "White" },
  { id: "black", name: "Black" },
  { id: "gold", name: "Gold foil" },
  { id: "silver", name: "Silver foil" },
];

const FINISHES: { id: Finish; name: string }[] = [
  { id: "matte", name: "Matte" },
  { id: "gloss", name: "Gloss" },
  { id: "soft", name: "Soft-touch" },
];

const INSIDE_COLOURS = [
  { name: "White", hex: "#f4f1ec" },
  { name: "Kraft", hex: "#b98a5a", kraft: true },
  { name: "Black", hex: "#1b1a1d" },
  { name: "Mulberry", hex: "#5a2150" },
  { name: "Navy", hex: "#1f2c4c" },
  { name: "Blush", hex: "#ecc6c2" },
  { name: "Apricot", hex: "#f2a25a" },
];

const INSIDE_PRINTS: { id: MockupConfig["inside"]["print"]; name: string }[] = [
  { id: "none", name: "Plain" },
  { id: "logo", name: "Logo inside the lid" },
  { id: "pattern", name: "Logo pattern all over" },
];

const INSERTS: { id: InsertType; name: string }[] = [
  { id: "none", name: "No insert" },
  { id: "dividers", name: "Card dividers" },
  { id: "foam", name: "Foam with cut-outs" },
  { id: "card", name: "Card insert with cut-outs" },
];

const ART_MODES: { id: ArtMode; name: string }[] = [
  { id: "cover", name: "Fill each side" },
  { id: "wrap", name: "Wrap around the box" },
  { id: "pattern", name: "Repeat as a pattern" },
];

const WINDOWS: { id: MockupConfig["window"]; name: string }[] = [
  { id: "none", name: "No window" },
  { id: "top", name: "Window on the lid" },
  { id: "front", name: "Window on the front" },
];

const PRODUCTS: { id: ProductType; name: string }[] = [
  { id: "none", name: "None" },
  { id: "jar", name: "Jar" },
  { id: "bottle", name: "Bottle" },
  { id: "tube", name: "Tube" },
  { id: "carton", name: "Small box" },
];

const PRODUCT_COLOURS = [
  { id: "clear", name: "Clear glass", hex: "#e8eef2" },
  { id: "amber", name: "Amber glass", hex: "#a4581c" },
  { id: "white", name: "White", hex: "#f3f1ee" },
  { id: "black", name: "Black", hex: "#1c1b1f" },
  { id: "pink", name: "Pink", hex: "#f0b8c4" },
];

const LOGO_FX: { id: MockupConfig["extras"]["logoFx"]; name: string }[] = [
  { id: "print", name: "Printed" },
  { id: "spot", name: "Spot UV (gloss)" },
  { id: "emboss", name: "Embossed" },
  { id: "deboss", name: "Debossed" },
];

const RIBBONS = [
  { name: "Mulberry", hex: "#6b2a60" },
  { name: "Gold", hex: "#c9a24a" },
  { name: "Black", hex: "#1b1a1d" },
  { name: "White", hex: "#f7f5f0" },
  { name: "Red", hex: "#b3202c" },
  { name: "Blush", hex: "#e9b7b9" },
];

const TISSUES = [
  { name: "White", hex: "#fbfaf7" },
  { name: "Black", hex: "#1f1e22" },
  { name: "Blush", hex: "#f3d3d1" },
  { name: "Mulberry", hex: "#6b2a60" },
  { name: "Kraft", hex: "#c69c6d" },
];

/** Styles without a rectangular inside, so no inserts or tissue. */
const NO_INSERT: BoxStyle[] = ["pillow", "hexagon"];
/** Styles a window can go on, and where. */
const WINDOW_AT: Partial<Record<BoxStyle, MockupConfig["window"][]>> = { mailer: ["top", "front"], rigid: ["top"], magnetic: ["top"], tuck: ["top"] };

const SCENE_LIST: { id: SceneKind; name: string }[] = [
  { id: "studio", name: "Studio" },
  { id: "desk", name: "Desk" },
  { id: "marble", name: "Marble" },
  { id: "shelf", name: "Shop shelf" },
  { id: "dark", name: "Dark" },
];

/** Turns a design into a short text for the share link (base64url JSON), and back. */
const encodeDesign = (d: object) => btoa(unescape(encodeURIComponent(JSON.stringify(d)))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const decodeDesign = (s: string) => {
  try {
    return JSON.parse(decodeURIComponent(escape(atob(s.replace(/-/g, "+").replace(/_/g, "/"))))) as Record<string, unknown>;
  } catch {
    return null;
  }
};

const QUANTITIES = ["100", "250", "500", "1,000", "2,500+", "Not sure"];
const MAX_LOGO = 8 * 1024 * 1024;

const fmt = (mm: number, u: Unit) => {
  const v = mm / MM_PER[u];
  return u === "mm" ? String(Math.round(v)) : v.toFixed(u === "cm" ? 1 : 2).replace(/\.?0+$/, "");
};

/** Build your own box in 3D: style, size, colour and logo, then send it to us as a mockup and quote request. */
export function MockupStudio() {
  const pathname = usePathname();
  const host = useRef<HTMLDivElement>(null);
  const engine = useRef<MockupScene | null>(null);
  const [ready, setReady] = useState<"loading" | "ok" | "nogl">("loading");

  const [style, setStyle] = useState<BoxStyle>("mailer");
  const [units, setUnits] = useState<Unit>("in");
  const [dims, setDims] = useState({ l: "10", w: "8", h: "3" });
  const touched = useRef(false);
  const [colour, setColour] = useState(COLOURS[0]);
  const [custom, setCustom] = useState("#2f6f73");
  const [insideColour, setInsideColour] = useState<{ name: string; hex: string; kraft?: boolean }>(INSIDE_COLOURS[0]);
  const [insidePrint, setInsidePrint] = useState<MockupConfig["inside"]["print"]>("none");
  const [insert, setInsert] = useState<InsertType>("none");
  const [spaces, setSpaces] = useState(4);
  const [finish, setFinish] = useState<Finish>("matte");
  const [logoFile, setLogoFile] = useState<File | null>(null);
  const [artFile, setArtFile] = useState<File | null>(null);
  const [artImg, setArtImg] = useState<HTMLImageElement | null>(null);
  const [artMode, setArtMode] = useState<ArtMode>("cover");
  const [artScale, setArtScale] = useState(0.6);
  const [windowAt, setWindowAt] = useState<MockupConfig["window"]>("none");
  const [product, setProduct] = useState<ProductType>("none");
  const [tagline, setTagline] = useState("");
  const [website, setWebsite] = useState("");
  const [recycle, setRecycle] = useState(false);
  const [logoFx, setLogoFx] = useState<MockupConfig["extras"]["logoFx"]>("print");
  const [ribbon, setRibbon] = useState<string | null>(null);
  const [sticker, setSticker] = useState(false);
  const [tissue, setTissue] = useState<string | null>(null);
  const [tissueLogo, setTissueLogo] = useState(false);
  const [productColour, setProductColour] = useState("clear");
  const [logoSrc, setLogoSrc] = useState<HTMLImageElement | null>(null);
  const [cutBg, setCutBg] = useState(true);
  const [logoImg, setLogoImg] = useState<HTMLCanvasElement | null>(null);
  const [text, setText] = useState("Your Brand");
  const [ink, setInk] = useState<LogoInk>("original");
  const [scale, setScale] = useState(0.55);
  const [print, setPrint] = useState({ top: true, front: true, sides: false });
  const [open, setOpen] = useState(false);
  const [sceneKind, setSceneKind] = useState<SceneKind>("studio");
  const [recording, setRecording] = useState(false);
  const [copied, setCopied] = useState(false);
  const [font, setFont] = useState("sans-serif");

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [quantity, setQuantity] = useState("500");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [state, setState] = useState<"idle" | "sending" | "done">("idle");

  const mm = useMemo(() => {
    const n = [dims.l, dims.w, dims.h].map((v) => parseFloat(v) * MM_PER[units]);
    const def = STYLES.find((s) => s.id === style)!.size.map((v) => v * 25.4);
    // Fall back to the style's usual size while a field is empty, and keep sizes in a sensible range.
    const [l, w, h] = n.map((v, i) => (v > 0 ? Math.min(Math.max(v, 10), 1500) : def[i]));
    return { l, w, h };
  }, [dims, units, style]);

  // Load three.js and the box only on this page, after the page has painted.
  useEffect(() => {
    let alive = true;
    const c = document.createElement("canvas");
    const gl = !!(c.getContext("webgl2") || c.getContext("webgl"));
    import("@/lib/mockup3d").then(({ MockupScene }) => {
      if (!alive || !host.current) return;
      if (!gl) return setReady("nogl");
      setFont(getComputedStyle(document.querySelector("h1") ?? document.body).fontFamily || "sans-serif");
      engine.current = new MockupScene(host.current, window.matchMedia("(prefers-reduced-motion: reduce)").matches);
      // Open a shared design from the link (#design=...).
      const shared = location.hash.startsWith("#design=") ? decodeDesign(location.hash.slice(8)) : null;
      if (shared) {
        touched.current = true;
        for (const [k, v] of Object.entries(shared)) settersRef.current[k]?.(v as never);
      }
      setReady("ok");
    });
    return () => {
      alive = false;
      engine.current?.dispose();
      engine.current = null;
    };
  }, []);

  const config: MockupConfig = useMemo(
    () => ({
      style,
      mm,
      colour: colour.name === "Custom" ? custom : colour.hex,
      kraft: !!colour.kraft,
      inside: { colour: insideColour.hex, kraft: !!insideColour.kraft, print: insidePrint },
      art: { img: artImg, mode: artMode, scale: artScale },
      window: WINDOW_AT[style]?.includes(windowAt) ? windowAt : "none",
      product: { type: product, colour: productColour },
      extras: { tagline, website, recycle, logoFx, ribbon, sticker, tissue, tissueLogo },
      insert: { type: insert, spaces: insert === "dividers" && spaces === 1 ? 2 : spaces },
      finish,
      logo: logoImg,
      text,
      font,
      ink,
      logoScale: scale,
      print,
    }),
    [style, mm, colour, custom, insideColour, insidePrint, insert, spaces, artImg, artMode, artScale, windowAt, product, productColour, tagline, website, recycle, logoFx, ribbon, sticker, tissue, tissueLogo, finish, logoImg, text, font, ink, scale, print],
  );

  // Clean up the logo (remove a plain background, trim) whenever it or the option changes.
  useEffect(() => {
    if (!logoSrc) return;
    let alive = true;
    import("@/lib/mockup3d").then(({ prepareLogo }) => alive && setLogoImg(prepareLogo(logoSrc, cutBg)));
    return () => {
      alive = false;
    };
  }, [logoSrc, cutBg]);

  useEffect(() => {
    if (ready === "ok") engine.current?.set(config);
  }, [config, ready]);

  useEffect(() => {
    engine.current?.setOpen(open);
  }, [open, ready]);

  useEffect(() => {
    engine.current?.setScene(sceneKind);
  }, [sceneKind, ready]);

  /** Open the box and look down into it, so inside changes show straight away. */
  function lookInside() {
    setOpen(true);
    engine.current?.rotateTo("inside");
  }

  function pickStyle(s: BoxStyle) {
    setStyle(s);
    if (!touched.current) {
      const size = STYLES.find((x) => x.id === s)!.size;
      setDims({ l: fmt(size[0] * 25.4, units), w: fmt(size[1] * 25.4, units), h: fmt(size[2] * 25.4, units) });
    }
    if (s === "shipping" && !touched.current) setColour(COLOURS[1]);
  }

  function switchUnits(u: Unit) {
    if (u === units) return;
    const conv = (v: string) => {
      const n = parseFloat(v);
      return Number.isNaN(n) ? v : fmt(n * MM_PER[units], u);
    };
    setDims({ l: conv(dims.l), w: conv(dims.w), h: conv(dims.h) });
    setUnits(u);
  }

  function onArt(f: File | null) {
    setError("");
    if (!f) {
      setArtFile(null);
      setArtImg(null);
      return;
    }
    if (f.size > MAX_LOGO) return setError("That design is over 8 MB. Try a smaller JPG or PNG.");
    if (!/^image\/(png|jpe?g|svg\+xml|webp)$/.test(f.type)) return setError("The 3D view can show PNG, JPG, SVG or WebP designs. You can send PDF or AI files by email after you submit.");
    const img = new Image();
    img.onload = () => {
      setArtFile(f);
      setArtImg(img);
    };
    img.onerror = () => setError("We couldn't read that image. Try a PNG or JPG.");
    img.src = URL.createObjectURL(f);
  }

  function onLogo(f: File | null) {
    setError("");
    if (!f) {
      setLogoFile(null);
      setLogoSrc(null);
      setLogoImg(null);
      return;
    }
    if (f.size > MAX_LOGO) return setError("That file is over 8 MB. Try a smaller PNG or SVG.");
    if (!/^image\/(png|jpe?g|svg\+xml|webp|gif)$/.test(f.type)) {
      return setError("The 3D view can show PNG, JPG, SVG or WebP logos. For AI, EPS or PDF files, type your brand name here and send the file with your request.");
    }
    const url = URL.createObjectURL(f);
    const img = new Image();
    img.onload = () => {
      setLogoFile(f);
      setLogoSrc(img);
    };
    img.onerror = () => setError("We couldn't read that image. Try a PNG or JPG.");
    img.src = url;
  }

  // Everything except uploaded pictures goes into the share link.
  const design = {
    style, units, dims, colour, custom, insideColour, insidePrint, insert, spaces, finish, artMode, artScale, windowAt, product, productColour,
    tagline, website, recycle, logoFx, ribbon, sticker, tissue, tissueLogo, text, ink, scale, print, sceneKind,
  };
  const setters: Record<string, (v: never) => void> = {
    style: setStyle, units: setUnits, dims: setDims, colour: setColour, custom: setCustom, insideColour: setInsideColour, insidePrint: setInsidePrint,
    insert: setInsert, spaces: setSpaces, finish: setFinish, artMode: setArtMode, artScale: setArtScale, windowAt: setWindowAt, product: setProduct,
    productColour: setProductColour, tagline: setTagline, website: setWebsite, recycle: setRecycle, logoFx: setLogoFx, ribbon: setRibbon,
    sticker: setSticker, tissue: setTissue, tissueLogo: setTissueLogo, text: setText, ink: setInk, scale: setScale, print: setPrint, sceneKind: setSceneKind,
  };
  const settersRef = useRef(setters);

  async function copyLink() {
    const url = `${location.origin}${location.pathname}#design=${encodeDesign(design)}`;
    history.replaceState(null, "", url);
    try {
      await navigator.clipboard.writeText(url);
    } catch {
      /* The address bar has the link too. */
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  }

  async function video() {
    if (!engine.current || recording) return;
    setRecording(true);
    const b = await engine.current.recordTurntable(6);
    setRecording(false);
    if (!b) return setError("Your browser can't record video here. Try Chrome, Edge or Safari, or download a picture instead.");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(b);
    a.download = `snug-packaging-3d-mockup.${b.type.includes("mp4") ? "mp4" : "webm"}`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  }

  async function download() {
    const b = await engine.current?.snapshot();
    if (!b) return;
    const a = document.createElement("a");
    a.href = URL.createObjectURL(b);
    a.download = "snug-packaging-3d-mockup.jpg";
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  }

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return setError("Add your email so we can send your mockup and price.");
    setError("");
    setState("sending");
    const honeypot = (new FormData(e.currentTarget).get("company_website") as string) || "";
    const snap = await engine.current?.snapshot().catch(() => null);
    const st = STYLES.find((s) => s.id === style)!;
    try {
      await submitLead(
        "mockup",
        {
          style: st.name,
          quantity,
          dimensions: `${fmt(mm.l, units)} × ${fmt(mm.w, units)} × ${fmt(mm.h, units)} ${units}`,
          units,
          colour: colour.name === "Custom" ? `Custom ${custom}` : colour.name,
          inside: `${insideColour.name}, ${INSIDE_PRINTS.find((i) => i.id === insidePrint)!.name.toLowerCase()}`,
          insert: insert === "none" ? "" : `${INSERTS.find((i) => i.id === insert)!.name}, ${insert === "dividers" && spaces === 1 ? 2 : spaces} spaces`,
          finish: FINISHES.find((f) => f.id === finish)!.name,
          logo_ink: INKS.find((i) => i.id === ink)!.name,
          logo_on: [print.top && "Top", print.front && "Front", print.sides && "Sides"].filter(Boolean).join(", ") || "None",
          brand_text: logoImg ? "" : text,
          artwork_layout: artImg ? ART_MODES.find((a) => a.id === artMode)!.name : "",
          window: windowAt === "none" ? "" : WINDOWS.find((w) => w.id === windowAt)!.name,
          tagline,
          website,
          extras: [
            logoFx !== "print" && `Logo: ${LOGO_FX.find((f) => f.id === logoFx)!.name}`,
            recycle && "Recycling mark",
            ribbon && `Ribbon: ${RIBBONS.find((r) => r.hex === ribbon)?.name}`,
            sticker && "Sticker seal",
            tissue && `Tissue paper: ${TISSUES.find((r) => r.hex === tissue)?.name}${tissueLogo ? " with logo" : ""}`,
          ]
            .filter(Boolean)
            .join(", "),
          product: product === "none" ? "" : `${PRODUCTS.find((x) => x.id === product)!.name}, ${PRODUCT_COLOURS.find((c) => c.id === productColour)!.name}`,
          name,
          email,
          message,
          page: pathname,
          company_website: honeypot,
        },
        logoFile,
        snap ? new File([snap], "3d-mockup.jpg", { type: "image/jpeg" }) : null,
        artFile,
      );
      setState("done");
    } catch (err) {
      setState("idle");
      setError(err instanceof Error && err.message ? err.message : "Something went wrong. Please try again.");
    }
  }

  const st = STYLES.find((s) => s.id === style)!;

  return (
    <section className="block band studio-band" id="mockup-tool" aria-labelledby="studio-title">
      <div className="wrap studio">
        <div className="studio-view">
          <div className="studio-canvas" ref={host} aria-label={`3D view of your ${st.name.toLowerCase()}. Drag to turn it.`} role="img">
            {ready === "loading" && <p className="studio-msg">Loading your box…</p>}
            {ready === "nogl" && <p className="studio-msg">Your browser can&apos;t show 3D here. Fill in the details and we&apos;ll email you the mockup instead.</p>}
            {ready === "ok" && (
              <button type="button" className="btn btn-apricot studio-open" aria-pressed={open} onClick={() => (open ? setOpen(false) : lookInside())}>
                {open ? "Close the box" : "Open the box and look inside"}
              </button>
            )}
          </div>
          <div className="studio-bar">
            <button type="button" className="chip" onClick={lookInside}>Inside</button>
            <button type="button" className="chip" onClick={() => engine.current?.rotateTo("front")}>Front</button>
            <button type="button" className="chip" onClick={() => engine.current?.rotateTo("top")}>Top</button>
            <button type="button" className="chip" onClick={() => engine.current?.rotateTo("angle")}>Angle</button>
            <button type="button" className="chip" onClick={download} disabled={ready !== "ok"}>Download image</button>
            <button type="button" className="chip" onClick={video} disabled={ready !== "ok" || recording}>
              {recording ? "Recording…" : "Download video"}
            </button>
            <button type="button" className="chip" onClick={copyLink} disabled={ready !== "ok"}>
              {copied ? "Link copied" : "Copy share link"}
            </button>
          </div>
          <div className="studio-bar" role="group" aria-label="Scene">
            {SCENE_LIST.map((x) => (
              <button key={x.id} type="button" className="chip" aria-pressed={sceneKind === x.id} onClick={() => setSceneKind(x.id)}>
                {x.name}
              </button>
            ))}
          </div>
          <p className="studio-hint">
            Drag to turn the box, pinch or scroll to zoom. Share links keep everything except uploaded pictures. {fmt(mm.l, units)} × {fmt(mm.w, units)} × {fmt(mm.h, units)} {units}.
          </p>
        </div>

        <div className="studio-panel form">
          <h2 className="form-title" id="studio-title">Design your box</h2>
          <p className="form-sub">Everything stays in your browser until you choose to send it.</p>

          <fieldset className="field">
            <legend className="lbl">1. Box style</legend>
            <div className="style-pick">
              {STYLES.map((s) => (
                <button key={s.id} type="button" aria-pressed={style === s.id} onClick={() => pickStyle(s.id)}>
                  <b>{s.name}</b>
                  <span>{s.note}</span>
                </button>
              ))}
            </div>
          </fieldset>

          <div className="field">
            <div className="sublabel">
              <span className="lbl">2. Inside size (L × W × H)</span>
              <div className="units" role="group" aria-label="Units">
                {(["in", "cm", "mm"] as const).map((u) => (
                  <button key={u} type="button" aria-pressed={units === u} onClick={() => switchUnits(u)}>
                    {u}
                  </button>
                ))}
              </div>
            </div>
            <div className="row">
              {(["l", "w", "h"] as const).map((k) => (
                <input
                  key={k}
                  inputMode="decimal"
                  placeholder={{ l: "Length", w: "Width", h: "Height" }[k]}
                  aria-label={{ l: "Length", w: "Width", h: "Height" }[k]}
                  value={style === "hexagon" && k === "w" ? dims.l : dims[k]}
                  disabled={style === "hexagon" && k === "w"}
                  title={style === "hexagon" && k === "w" ? "A hexagon box is as deep as it is wide" : undefined}
                  onChange={(e) => {
                    touched.current = true;
                    setDims((d) => ({ ...d, [k]: e.target.value }));
                  }}
                />
              ))}
            </div>
          </div>

          <fieldset className="field">
            <legend className="lbl">3. Box colour</legend>
            <div className="swatches">
              {COLOURS.map((c) => (
                <button key={c.name} type="button" className={c.kraft ? "sw kraft" : "sw"} style={{ background: c.hex }} aria-pressed={colour.name === c.name} aria-label={c.name} title={c.name} onClick={() => setColour(c)} />
              ))}
              <label className="sw custom" title="Pick any colour" aria-pressed={colour.name === "Custom"} style={{ background: custom }}>
                <span className="sr">Pick any colour</span>
                <input
                  type="color"
                  value={custom}
                  onChange={(e) => {
                    setCustom(e.target.value);
                    setColour({ name: "Custom", hex: e.target.value });
                  }}
                />
              </label>
            </div>
            <div className="studio-two">
              <div>
                <span className="mini">Finish</span>
                <div className="chips">
                  {FINISHES.map((f) => (
                    <button key={f.id} type="button" className="chip" aria-pressed={finish === f.id} onClick={() => setFinish(f.id)}>
                      {f.name}
                    </button>
                  ))}
                </div>
              </div>
            </div>
            {WINDOW_AT[style] && (
              <>
                <span className="mini">Window</span>
                <div className="chips">
                  {WINDOWS.filter((w) => w.id === "none" || WINDOW_AT[style]!.includes(w.id)).map((w) => (
                    <button key={w.id} type="button" className="chip" aria-pressed={windowAt === w.id} onClick={() => setWindowAt(w.id)}>
                      {w.name}
                    </button>
                  ))}
                </div>
              </>
            )}
          </fieldset>

          <fieldset className="field">
            <legend className="lbl">4. Full design (optional)</legend>
            <input type="file" accept=".png,.jpg,.jpeg,.svg,.webp" aria-label="Upload a full design" onChange={(e) => onArt(e.target.files?.[0] ?? null)} />
            <span className="hint">Got a full print design, photo or pattern? Upload it to cover the box. Your logo goes on top.</span>
            {artImg && (
              <>
                <div className="chips">
                  {ART_MODES.map((a) => (
                    <button key={a.id} type="button" className="chip" aria-pressed={artMode === a.id} onClick={() => setArtMode(a.id)}>
                      {a.name}
                    </button>
                  ))}
                </div>
                {artMode === "pattern" && (
                  <label className="range">
                    <span className="mini">Pattern size</span>
                    <input type="range" min={0.15} max={1.6} step={0.01} value={artScale} onChange={(e) => setArtScale(parseFloat(e.target.value))} />
                  </label>
                )}
              </>
            )}
          </fieldset>

          <fieldset className="field">
            <legend className="lbl">5. Your logo</legend>
            <input type="file" accept=".png,.jpg,.jpeg,.svg,.webp" aria-label="Upload your logo" onChange={(e) => onLogo(e.target.files?.[0] ?? null)} />
            {!logoImg && (
              <input aria-label="Or type your brand name" placeholder="No logo yet? Type your brand name" value={text} maxLength={40} onChange={(e) => setText(e.target.value)} />
            )}
            {logoImg ? (
              <label className="check">
                <input type="checkbox" checked={cutBg} onChange={(e) => setCutBg(e.target.checked)} /> Remove the logo&apos;s background
              </label>
            ) : null}
            <span className="hint">PNG, JPG or SVG. We remove a plain background for you. Nothing is uploaded until you send.</span>
            <div className="chips" role="group" aria-label="Logo colour">
              {INKS.map((i) => (
                <button key={i.id} type="button" className="chip" aria-pressed={ink === i.id} onClick={() => setInk(i.id)}>
                  {i.name}
                </button>
              ))}
            </div>
            <div className="studio-two">
              <label className="range">
                <span className="mini">Logo size</span>
                <input type="range" min={0.2} max={0.9} step={0.01} value={scale} onChange={(e) => setScale(parseFloat(e.target.value))} />
              </label>
              <div>
                <span className="mini">Print on</span>
                <div className="chips">
                  {(["top", "front", "sides"] as const).map((p) => (
                    <button key={p} type="button" className="chip" aria-pressed={print[p]} onClick={() => setPrint((v) => ({ ...v, [p]: !v[p] }))}>
                      {p[0].toUpperCase() + p.slice(1)}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </fieldset>

          <fieldset className="field">
            <legend className="lbl">6. Text and finishing touches</legend>
            <div className="row2">
              <input aria-label="Tagline on the front" placeholder="Tagline on the front" maxLength={60} value={tagline} onChange={(e) => setTagline(e.target.value)} />
              <input aria-label="Web address on the back" placeholder="Web address on the back" maxLength={60} value={website} onChange={(e) => setWebsite(e.target.value)} />
            </div>
            <label className="check">
              <input type="checkbox" checked={recycle} onChange={(e) => setRecycle(e.target.checked)} /> Recycling mark on the back
            </label>
            <span className="mini">Logo finish</span>
            <div className="chips">
              {LOGO_FX.map((f) => (
                <button key={f.id} type="button" className="chip" aria-pressed={logoFx === f.id} onClick={() => setLogoFx(f.id)}>
                  {f.name}
                </button>
              ))}
            </div>
            <span className="mini">Ribbon</span>
            <div className="swatches">
              <button type="button" className="sw none" aria-pressed={!ribbon} aria-label="No ribbon" title="No ribbon" onClick={() => setRibbon(null)} />
              {RIBBONS.map((r) => (
                <button
                  key={r.name}
                  type="button"
                  className="sw"
                  style={{ background: r.hex }}
                  aria-pressed={ribbon === r.hex}
                  aria-label={`${r.name} ribbon`}
                  title={r.name}
                  onClick={() => {
                    setRibbon(r.hex);
                    setOpen(false);
                  }}
                />
              ))}
            </div>
            <label className="check">
              <input
                type="checkbox"
                checked={sticker}
                onChange={(e) => {
                  setSticker(e.target.checked);
                  if (e.target.checked) setOpen(false);
                }}
              />{" "}
              Round sticker seal with your logo
            </label>
            {!NO_INSERT.includes(style) && style !== "display" && <span className="mini">Tissue paper inside</span>}
            <div className="swatches" hidden={NO_INSERT.includes(style) || style === "display"}>
              <button type="button" className="sw none" aria-pressed={!tissue} aria-label="No tissue paper" title="No tissue paper" onClick={() => setTissue(null)} />
              {TISSUES.map((r) => (
                <button
                  key={r.name}
                  type="button"
                  className="sw"
                  style={{ background: r.hex }}
                  aria-pressed={tissue === r.hex}
                  aria-label={`${r.name} tissue paper`}
                  title={r.name}
                  onClick={() => {
                    setTissue(r.hex);
                    lookInside();
                  }}
                />
              ))}
            </div>
            {tissue && (
              <label className="check">
                <input type="checkbox" checked={tissueLogo} onChange={(e) => setTissueLogo(e.target.checked)} /> Print my logo on the tissue
              </label>
            )}
          </fieldset>

          <fieldset className="field">
            <legend className="lbl">7. Inside the box</legend>
            <span className="mini">Inside colour</span>
            <div className="swatches">
              {INSIDE_COLOURS.map((c) => (
                <button
                  key={c.name}
                  type="button"
                  className={c.kraft ? "sw kraft" : "sw"}
                  style={{ background: c.hex }}
                  aria-pressed={insideColour.name === c.name}
                  aria-label={`Inside ${c.name}`}
                  title={c.name}
                  onClick={() => {
                    setInsideColour(c);
                    lookInside();
                  }}
                />
              ))}
            </div>
            <span className="mini">Print inside</span>
            <div className="chips">
              {INSIDE_PRINTS.map((i) => (
                <button
                  key={i.id}
                  type="button"
                  className="chip"
                  aria-pressed={insidePrint === i.id}
                  onClick={() => {
                    setInsidePrint(i.id);
                    lookInside();
                  }}
                >
                  {i.name}
                </button>
              ))}
            </div>
            {!NO_INSERT.includes(style) && <span className="mini">Insert</span>}
            <div className="chips" hidden={NO_INSERT.includes(style)}>
              {INSERTS.map((i) => (
                <button
                  key={i.id}
                  type="button"
                  className="chip"
                  aria-pressed={insert === i.id}
                  onClick={() => {
                    setInsert(i.id);
                    lookInside();
                  }}
                >
                  {i.name}
                </button>
              ))}
            </div>
            {insert !== "none" && !NO_INSERT.includes(style) && (
              <>
                <span className="mini">Spaces for products</span>
                <div className="chips">
                  {(insert === "dividers" ? [2, 3, 4, 6, 9] : [1, 2, 3, 4, 6]).map((n) => (
                    <button key={n} type="button" className="chip" aria-pressed={spaces === n || (insert === "dividers" && n === 2 && spaces === 1)} onClick={() => setSpaces(n)}>
                      {n}
                    </button>
                  ))}
                </div>
              </>
            )}
          </fieldset>

          <fieldset className="field">
            <legend className="lbl">8. Put your product in</legend>
            <div className="chips">
              {PRODUCTS.map((x) => (
                <button
                  key={x.id}
                  type="button"
                  className="chip"
                  aria-pressed={product === x.id}
                  onClick={() => {
                    setProduct(x.id);
                    if (x.id !== "none") lookInside();
                  }}
                >
                  {x.name}
                </button>
              ))}
            </div>
            {product !== "none" && product !== "carton" && (
              <div className="swatches">
                {PRODUCT_COLOURS.filter((c) => product !== "tube" || (c.id !== "clear" && c.id !== "amber")).map((c) => (
                  <button key={c.id} type="button" className="sw" style={{ background: c.hex }} aria-pressed={productColour === c.id} aria-label={c.name} title={c.name} onClick={() => setProductColour(c.id)} />
                ))}
              </div>
            )}
            <span className="hint">One goes in each space of your insert, so you can check the fit.</span>
          </fieldset>

          {state === "done" ? (
            <div className="studio-done" aria-live="polite">
              <h3>Thanks, your design is with us.</h3>
              <p>
                We&apos;ve got your 3D mockup and logo. A packaging specialist will email you a price {quoteReply}, {quoteReplyDays}, with a print-ready
                proof to check. Check your spam folder if nothing arrives.
              </p>
            </div>
          ) : (
            <form className="studio-send" onSubmit={submit} noValidate>
              <span className="lbl">9. Send it to us for a free quote</span>
              <div className="chips" role="group" aria-label="Quantity">
                {QUANTITIES.map((q) => (
                  <button key={q} type="button" className="chip" aria-pressed={quantity === q} onClick={() => setQuantity(q)}>
                    {q}
                  </button>
                ))}
              </div>
              <div className="row2">
                <div className="field">
                  <label htmlFor="m-name">Name</label>
                  <input id="m-name" autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} />
                </div>
                <div className="field">
                  <label htmlFor="m-email">Work email</label>
                  <input id="m-email" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />
                </div>
              </div>
              <div className="field">
                <label htmlFor="m-msg">Anything else? (optional)</label>
                <textarea id="m-msg" value={message} onChange={(e) => setMessage(e.target.value)} placeholder="Inserts, deadline, a second colour…" />
              </div>
              <div className="hp" aria-hidden="true">
                <label htmlFor="m-hp">Company website</label>
                <input id="m-hp" name="company_website" tabIndex={-1} autoComplete="off" />
              </div>
              {error && <p className="err" role="alert">{error}</p>}
              <button className="btn btn-plum" type="submit" disabled={state === "sending"}>
                {state === "sending" ? "Sending…" : "Send my mockup and get a quote"}
              </button>
              <p className="hint">Free, no payment and no account. Our designers check every file and send a proper proof before anything is printed.</p>
            </form>
          )}
        </div>
      </div>
    </section>
  );
}
