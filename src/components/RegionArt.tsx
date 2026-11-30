/**
 * Small landmark scenes for the region cards on the home page (RegionsBand in sections.tsx).
 * Hand-drawn SVG in the brand colours, so there are no photo licences to track and nothing extra to download.
 * Each scene shares the same dusk sky, a low apricot sun and a skyline layer; the landmark sits on top.
 */
import type { ReactNode } from "react";

const SKY = "#5a2150";
const FAR = "#4a1a43"; // distant skyline
const NEAR = "#2c0f28"; // landmark silhouette
const SUN = "var(--apricot)";
const LIT = "#f7b877"; // lit windows, torch, clock

function Scene({ id, label, children }: { id: string; label: string; children: ReactNode }) {
  return (
    <svg className="reg-art" viewBox="0 0 320 150" role="img" aria-label={label} preserveAspectRatio="xMidYMax slice">
      <defs>
        <linearGradient id={`sky-${id}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#3b1536" />
          <stop offset="1" stopColor={SKY} />
        </linearGradient>
      </defs>
      <rect width="320" height="150" fill={`url(#sky-${id})`} />
      <circle cx="266" cy="42" r="15" fill={SUN} opacity=".95" />
      <circle cx="266" cy="42" r="26" fill={SUN} opacity=".12" />
      <g fill="#fbf3f8" opacity=".55">
        <circle cx="40" cy="22" r="1.2" />
        <circle cx="96" cy="14" r="1" />
        <circle cx="168" cy="26" r="1.1" />
        <circle cx="286" cy="18" r="1" />
      </g>
      {children}
    </svg>
  );
}

function UnitedStates() {
  return (
    <Scene id="us" label="Statue of Liberty and the New York skyline">
      {/* Manhattan skyline */}
      <path fill={FAR} d="M150 150V96h12V84h10v12h8V70h4V58h2v12h4v26h10V80h14v16h8V66h12v30h10V90h12v60z" />
      <path fill={FAR} d="M252 150V100h14V88h10v62zM280 150V94h16v56zM300 150v-44h20v44z" />
      {/* water */}
      <rect y="132" width="320" height="18" fill={NEAR} opacity=".55" />
      {/* Statue of Liberty */}
      <g fill={NEAR}>
        <path d="M60 150v-24h-6v-8h52v8h-6v24z" />
        <path d="M66 118v-10h28v10z" />
        <path d="M72 108c-2-14 0-30 4-42h12c3 12 5 28 2 42z" />
        <circle cx="82" cy="60" r="6" />
        {/* crown rays */}
        <path d="M76 56l-6-6 7 3zM79 53l-2-8 4 7zM82 52l0-9 2 9zM85 53l3-8-1 8zM88 56l6-6-4 7z" />
        {/* raised arm and torch */}
        <path d="M86 70l6-30h5l-5 32z" />
        <path d="M90 40h10l-2 5h-6z" />
        {/* tablet */}
        <path d="M70 76l-6 10 6 2 4-10z" />
      </g>
      <path fill={LIT} d="M95 28c3 4 4 7 0 12-4-5-3-8 0-12z" />
    </Scene>
  );
}

function UnitedKingdom() {
  return (
    <Scene id="uk" label="Big Ben and the Houses of Parliament">
      {/* Houses of Parliament */}
      <path
        fill={FAR}
        d="M108 150v-38h8v-8h4v8h10v-6h4v6h10v-8h4v8h10v-6h4v6h10v-8h4v8h10v-6h4v6h10v-8h4v8h10v-6h4v6h10v-8h4v8h12v-20h6v-8h4v8h6v20h10v52z"
      />
      <g fill={LIT} opacity=".6">
        <rect x="126" y="122" width="4" height="7" />
        <rect x="150" y="122" width="4" height="7" />
        <rect x="174" y="122" width="4" height="7" />
        <rect x="198" y="122" width="4" height="7" />
        <rect x="222" y="122" width="4" height="7" />
      </g>
      {/* Thames */}
      <rect y="136" width="320" height="14" fill={NEAR} opacity=".55" />
      {/* Elizabeth Tower */}
      <g fill={NEAR}>
        <path d="M72 150V60h24v90z" />
        <path d="M68 62h32v-6H68z" />
        <path d="M72 56V44h24v12z" />
        <path d="M70 44l14-22 14 22z" />
        <path d="M83 22h2V8h-2z" />
      </g>
      <circle cx="84" cy="74" r="8" fill={LIT} />
      <path stroke={NEAR} strokeWidth="1.6" strokeLinecap="round" d="M84 74v-5M84 74l3 2" />
      <g fill={LIT} opacity=".5">
        <rect x="78" y="92" width="3" height="10" />
        <rect x="87" y="92" width="3" height="10" />
        <rect x="78" y="112" width="3" height="10" />
        <rect x="87" y="112" width="3" height="10" />
      </g>
    </Scene>
  );
}

function Australia() {
  return (
    <Scene id="au" label="Sydney Opera House and Harbour Bridge">
      {/* Harbour Bridge */}
      <g fill="none" stroke={FAR} strokeWidth="4">
        <path d="M150 122c30-56 120-56 150 0" />
        <path d="M150 122h170" />
      </g>
      <g stroke={FAR} strokeWidth="1.6">
        <path d="M170 104v18M190 92v30M210 86v36M230 84v38M250 86v36M270 92v30M290 104v18" />
      </g>
      <path fill={FAR} d="M142 150v-40h14v40zM296 150v-40h14v40z" />
      {/* water */}
      <rect y="132" width="320" height="18" fill={NEAR} opacity=".55" />
      {/* Opera House */}
      <path fill={NEAR} d="M20 136v-8h140v8z" />
      <g fill="#fbf3f8">
        <path d="M30 128c2-26 14-44 34-52-6 16-6 34-2 52z" />
        <path d="M58 128c2-30 16-50 40-58-8 18-8 38-4 58z" />
        <path d="M92 128c2-24 12-40 30-46-5 14-5 30-2 46z" />
        <path d="M118 128c1-16 8-26 20-30-3 10-3 20-1 30z" />
      </g>
      <g fill="#e2cfdc">
        <path d="M62 128c-4-18-4-36 2-52 6 18 6 36 4 52z" />
        <path d="M94 128c-4-20-4-40 4-58 6 20 6 40 2 58z" />
        <path d="M120 128c-3-16-3-32 2-46 5 16 5 32 2 46z" />
      </g>
    </Scene>
  );
}

function Europe() {
  return (
    <Scene id="eu" label="Eiffel Tower in Paris">
      {/* Paris rooftops */}
      <path fill={FAR} d="M0 150v-26l14-8 14 8v-6h18v-8l12-8 12 8v14h20v-10h16v10h10v26zM200 150v-30h16l10-10 10 10h16v-8h14l10 8h14v-12l10-6 10 6v42z" />
      <rect y="138" width="320" height="12" fill={NEAR} opacity=".55" />
      {/* Eiffel Tower */}
      <g fill={NEAR}>
        <path d="M159 4h2v10h-2z" />
        <path d="M156 14h8l2 30h-12z" />
        <path d="M152 44h16v4h-16z" />
        <path d="M153 48h14l8 42h-30z" />
        <path d="M140 90h40v5h-40z" />
        <path d="M142 95h36l24 55h-18c-4-18-14-28-24-28s-20 10-24 28h-18z" />
      </g>
      <g fill={SKY}>
        <path d="M158 54h4l4 30h-12z" />
        <path d="M157 22h6l1 18h-8z" />
      </g>
      <path stroke={LIT} strokeWidth="1.4" opacity=".7" d="M152 46h16M141 92h38" />
    </Scene>
  );
}

const art: Record<string, () => ReactNode> = { us: UnitedStates, uk: UnitedKingdom, australia: Australia, europe: Europe };

export function RegionArt({ slug }: { slug: string }) {
  const Art = art[slug];
  return Art ? <Art /> : null;
}
