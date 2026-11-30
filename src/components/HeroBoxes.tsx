import Link from "next/link";

/**
 * Four small CSS-only 3D box animations for the packaging hub hero:
 * a mailer box opening, a tuck end box flipping its flap, a rigid drawer box sliding open
 * and a paper bag swinging. No JavaScript, so it adds nothing to page load beyond a few
 * hundred bytes of markup; motion is switched off for prefers-reduced-motion.
 */

function Faces({ skip = [] as string[] }) {
  return (
    <>
      {["front", "back", "left", "right", "top", "bottom"]
        .filter((f) => !skip.includes(f))
        .map((f) => (
          <span key={f} className={`f f-${f}`} />
        ))}
    </>
  );
}

function Mailer() {
  return (
    <span className="hb-obj hb-mailer">
      <span className="cub">
        <Faces skip={["top"]} />
        <span className="lid" />
      </span>
    </span>
  );
}

function Tuck() {
  return (
    <span className="hb-obj hb-tuck">
      <span className="cub">
        <Faces skip={["top"]} />
        <span className="lid">
          <span className="tab" />
        </span>
      </span>
    </span>
  );
}

function Drawer() {
  return (
    <span className="hb-obj hb-drawer">
      <span className="cub tray">
        <Faces skip={["top"]} />
      </span>
      <span className="cub sleeve">
        <Faces skip={["left", "right"]} />
      </span>
    </span>
  );
}

function Bag() {
  return (
    <svg className="hb-bag" viewBox="0 0 100 124" width="92" height="114">
      <path d="M34 34 C34 8 66 8 66 34" fill="none" stroke="#8f4a10" strokeWidth="4" strokeLinecap="round" />
      <path d="M20 34 L80 34 L86 118 L14 118 Z" fill="#e9c9a4" />
      <path d="M80 34 L92 40 L96 112 L86 118 Z" fill="#cfa576" />
      <path d="M20 34 L80 34 L80 40 L20 40 Z" fill="#f2a25a" />
      <circle cx="50" cy="76" r="15" fill="#f2a25a" />
      <text x="50" y="82" textAnchor="middle" fontSize="17" fontWeight="800" fill="#5a2150" fontFamily="var(--display)">S</text>
    </svg>
  );
}

const items = [
  { href: "/packaging/mailer-boxes", label: "Mailer box", art: <Mailer /> },
  { href: "/packaging/tuck-boxes", label: "Tuck end box", art: <Tuck /> },
  { href: "/packaging/rigid-boxes", label: "Rigid drawer box", art: <Drawer /> },
  { href: "/packaging/paper-bags", label: "Paper bag", art: <Bag /> },
];

export function HeroBoxes() {
  return (
    <nav className="hero-boxes" aria-label="Popular packaging styles">
      {items.map((it) => (
        <Link key={it.href} href={it.href} className="hb-tile">
          <span className="hb-scene" aria-hidden="true">
            {it.art}
          </span>
          <span className="hb-label">{it.label}</span>
        </Link>
      ))}
    </nav>
  );
}
