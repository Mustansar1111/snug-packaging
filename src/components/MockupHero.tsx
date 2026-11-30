"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";
import gsap from "gsap";

/** Box size on screen, in px: length, width (depth) and height. */
const L = 230, W = 170, H = 86;

const COLOURS = [
  { name: "Mulberry", hex: "#6b2a60" },
  { name: "Kraft", hex: "#b98a5a" },
  { name: "Navy", hex: "#22325a" },
  { name: "Blush", hex: "#e9b7b9" },
  { name: "Black", hex: "#1f1d22" },
];

const TITLE = ["Free", "3D", "mockup", "of", "your", "custom", "box."];

/** Logo stand-in: a ring and "YOUR BRAND", drawn in the current colour. */
function Mark({ small }: { small?: boolean }) {
  return (
    <svg viewBox="0 0 160 60" className={small ? "mh-mark small" : "mh-mark"}>
      <circle cx="28" cy="30" r="18" fill="none" stroke="currentColor" strokeWidth="9" />
      <text x="56" y="28" fill="currentColor" fontSize="19" fontWeight="800" letterSpacing="1">YOUR</text>
      <text x="56" y="48" fill="currentColor" fontSize="19" fontWeight="800" letterSpacing="1">BRAND</text>
    </svg>
  );
}

/**
 * Hero for /free-mockup. The heading and intro rise in with CSS (so they paint at once and never hold back
 * the page). Beside them, a small 3D box acts out what the tool below does, on a loop with GSAP: colours are
 * picked, a logo is uploaded and lands on the lid, it turns to gold foil, then the lid opens to show an insert.
 * Visitors who ask for reduced motion see the finished box, still.
 */
export function MockupHero() {
  const stage = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const root = stage.current;
    if (!root || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const $ = <T extends Element = HTMLElement>(s: string) => root.querySelector(s) as unknown as T;
    const $$ = (s: string) => Array.from(root.querySelectorAll<HTMLElement>(s));

    const ctx = gsap.context(() => {
      const box = $(".mh-box"), tilt = $(".mh-tilt"), hinge = $(".mh-hinge"), cursor = $(".mh-cursor");
      const logos = $$(".mh-box .mh-mark"), swatches = $$(".mh-palette .sw"), cavities = $$(".mh-cavity"), jars = $$(".mh-jar");
      gsap.set(box, { rotationX: -24, rotationY: -36, "--c": "#f4f1ec" });
      gsap.set(hinge, { x: 0, y: -H / 2, z: -W / 2, rotationX: 0 });
      gsap.set(logos, { opacity: 0, scale: 2.2, color: "#1d1422" });
      gsap.set([cavities, jars], { scale: 0 });
      gsap.set(".mh-bar i", { scaleX: 0 });
      gsap.set([".mh-foil", ".mh-open"], { scale: 0, opacity: 0 });
      const file = $(".mh-file b");
      const label = (t: string) => () => (file.textContent = t);
      label("Uploading logo…")();

      // Entrance: the box drops in, cards slide out from behind it.
      gsap
        .timeline({ defaults: { ease: "power3.out" } })
        .from(tilt, { y: 60, scale: 0.7, opacity: 0, duration: 1.1 })
        .from(box, { rotationY: -200, duration: 1.6, ease: "power2.out" }, 0)
        .from(".mh-card, .mh-tag", { opacity: 0, y: 24, scale: 0.9, stagger: 0.12, duration: 0.7 }, 0.5);

      // A slow sway forever, so the box always feels alive.
      gsap.to(box, { rotationY: -14, duration: 4.5, ease: "sine.inOut", yoyo: true, repeat: -1, delay: 1.6 });
      gsap.to(tilt, { y: -8, duration: 2.6, ease: "sine.inOut", yoyo: true, repeat: -1, delay: 1.2 });

      const tl = gsap.timeline({ delay: 1.4, repeat: -1, repeatDelay: 0.4, defaults: { ease: "power2.inOut" } });
      // 1. Pick colours: the cursor taps each swatch and the box changes.
      COLOURS.slice(0, 3).forEach((c, i) => {
        const sw = swatches[i];
        tl.to(cursor, { x: sw.offsetLeft + sw.offsetWidth / 2 - 4, y: sw.offsetTop + sw.offsetHeight / 2 - 2, duration: 0.55 })
          .to(cursor, { scale: 0.75, duration: 0.1, yoyo: true, repeat: 1 })
          .to(sw, { scale: 1.25, duration: 0.15, yoyo: true, repeat: 1 }, "<")
          .to(box, { "--c": c.hex, duration: 0.5 }, "<")
          .to({}, { duration: 0.45 });
      });
      // 2. Upload a logo: the bar fills, the logo lands on the lid and the front.
      tl.to(".mh-bar i", { scaleX: 1, duration: 0.9, ease: "power1.inOut" })
        .call(label("logo.png ✓"))
        .to(logos, { opacity: 1, scale: 1, color: "#fbf3f8", duration: 0.7, ease: "back.out(2)", stagger: 0.15 })
        .to({}, { duration: 0.5 })
        // 3. Gold foil.
        .to(".mh-foil", { scale: 1, opacity: 1, duration: 0.45, ease: "back.out(2)" })
        .to(logos, { color: "#e7bd55", duration: 0.5 }, "<.1")
        .fromTo(".mh-shine", { xPercent: -120 }, { xPercent: 220, duration: 0.9, ease: "power2.inOut" }, "<")
        .to({}, { duration: 0.5 })
        // 4. Open the box: the lid swings up and the insert fills with products.
        .to(".mh-open", { scale: 1, opacity: 1, duration: 0.45, ease: "back.out(2)" })
        .to(box, { rotationX: -38, duration: 0.8 }, "<")
        .to(hinge, { rotationX: 112, duration: 1.1, ease: "power3.inOut" }, "<.2")
        .to(cavities, { scale: 1, duration: 0.35, stagger: 0.08, ease: "back.out(2)" }, "-=0.3")
        .to(jars, { scale: 1, duration: 0.45, stagger: 0.1, ease: "back.out(2.4)" })
        .to({}, { duration: 1.4 })
        .to(hinge, { rotationX: 0, duration: 0.9, ease: "power3.inOut" })
        .to(box, { rotationX: -24, duration: 0.8 }, "<")
        .to([jars, cavities], { scale: 0, duration: 0.01 })
        // Back to the start.
        .to([".mh-foil", ".mh-open"], { scale: 0, opacity: 0, duration: 0.3 }, "+=0.4")
        .to(logos, { opacity: 0, scale: 0.6, duration: 0.4 }, "<")
        .to(box, { "--c": "#f4f1ec", duration: 0.5 }, "<")
        .set(logos, { scale: 2.2, color: "#1d1422" })
        .set(".mh-bar i", { scaleX: 0 })
        .call(label("Uploading logo…"));
    }, root);

    // Lean the box towards the pointer.
    const move = (e: PointerEvent) => {
      const r = root.getBoundingClientRect();
      gsap.to(root.querySelector(".mh-scene"), {
        rotationY: ((e.clientX - r.left) / r.width - 0.5) * 16,
        rotationX: -((e.clientY - r.top) / r.height - 0.5) * 10,
        duration: 0.7,
        overwrite: "auto",
      });
    };
    const leave = () => gsap.to(root.querySelector(".mh-scene"), { rotationX: 0, rotationY: 0, duration: 0.9 });
    root.addEventListener("pointermove", move);
    root.addEventListener("pointerleave", leave);
    return () => {
      root.removeEventListener("pointermove", move);
      root.removeEventListener("pointerleave", leave);
      ctx.revert();
    };
  }, []);

  return (
    <section className="page-hero mock-hero band on-dark">
      <div className="wrap mh-grid">
        <div className="mh-copy">
          <nav className="crumbs" aria-label="Breadcrumb">
            <Link href="/">Home</Link> <span>/</span> <span>Free 3D mockup</span>
          </nav>
          <h1 aria-label={TITLE.join(" ")}>
            {TITLE.map((w, i) => (
              <span key={i} className="mh-w" style={{ "--i": i } as React.CSSProperties} aria-hidden="true">
                {w === "3D" ? <em>{w}</em> : w}{" "}
              </span>
            ))}
          </h1>
          <p className="lede">
            Pick a box style, add your size, colour and logo, and <mark>see it in 3D</mark> right here. Turn it around, open it, download a
            picture, then send it to us for a <mark>free quote</mark>.
          </p>
          <div className="ctas">
            <a className="btn btn-apricot" href="#mockup-tool">
              Start designing ↓
            </a>
            <Link className="btn btn-ghost" href="/quote">
              Get a quote
            </Link>
          </div>
          <ul className="mh-facts">
            <li>9 box styles</li>
            <li>Inserts, windows and foil</li>
            <li>Free, no account</li>
          </ul>
        </div>

        <div className="mh-stage" ref={stage} aria-hidden="true">
          <div className="mh-scene">
            <div className="mh-tilt">
              <div className="mh-box" style={{ "--L": `${L}px`, "--W": `${W}px`, "--H": `${H}px` } as React.CSSProperties}>
                <div className="mh-f mh-front">
                  <Mark small />
                </div>
                <div className="mh-f mh-back" />
                <div className="mh-f mh-right" />
                <div className="mh-f mh-left" />
                <div className="mh-f mh-bottom" />
                <div className="mh-i mh-front" />
                <div className="mh-i mh-back" />
                <div className="mh-i mh-right" />
                <div className="mh-i mh-left" />
                <div className="mh-i mh-floor">
                  {[0, 1, 2, 3].map((n) => (
                    <span key={n} className="mh-cavity">
                      <span className="mh-jar" />
                    </span>
                  ))}
                </div>
                <div className="mh-hinge">
                  <div className="mh-lid mh-out">
                    <Mark />
                    <span className="mh-shine" />
                  </div>
                  <div className="mh-lid mh-in" />
                </div>
              </div>
              <div className="mh-shadow" />
            </div>
          </div>

          <div className="mh-card mh-palette">
            <span className="mini">Box colour</span>
            <div>
              {COLOURS.map((c) => (
                <span key={c.name} className="sw" style={{ background: c.hex }} />
              ))}
            </div>
            <span className="mh-cursor" />
          </div>
          <div className="mh-card mh-upload">
            <span className="mh-file">
              <svg viewBox="0 0 24 24" width="18" height="18">
                <path d="M6 2h8l4 4v16H6z" fill="none" stroke="currentColor" strokeWidth="1.8" />
              </svg>
              <b>Uploading logo…</b>
            </span>
            <span className="mh-bar">
              <i />
            </span>
          </div>
          <span className="mh-tag">
            10 × 8 × 3 <small>in</small>
          </span>
          <span className="mh-chip mh-foil">Gold foil</span>
          <span className="mh-chip mh-open">Open the box ↗</span>
        </div>
      </div>
    </section>
  );
}
