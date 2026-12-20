import React from 'react';
import { PixelSignalMark } from '../../pixel-signal/PixelSignalMark';

/**
 * Deterministic far-field star pixels for deep space depth without canvas overhead.
 */
const STAR_PIXELS: ReadonlyArray<{ x: number; y: number; size: number; op: number; fill: string }> = [
  { x: 6, y: 8, size: 2, op: 0.45, fill: '#6BB5FF' },
  { x: 14, y: 22, size: 2, op: 0.28, fill: '#8CE7FF' },
  { x: 24, y: 12, size: 3, op: 0.35, fill: '#35C8F4' },
  { x: 38, y: 6, size: 2, op: 0.24, fill: '#F1F5FB' },
  { x: 52, y: 15, size: 2, op: 0.22, fill: '#6BB5FF' },
  { x: 74, y: 9, size: 3, op: 0.32, fill: '#8CE7FF' },
  { x: 86, y: 18, size: 2, op: 0.38, fill: '#35C8F4' },
  { x: 93, y: 11, size: 2, op: 0.26, fill: '#F1F5FB' },
  { x: 10, y: 39, size: 2, op: 0.3, fill: '#F1F5FB' },
  { x: 28, y: 46, size: 3, op: 0.26, fill: '#6BB5FF' },
  { x: 67, y: 34, size: 2, op: 0.28, fill: '#8CE7FF' },
  { x: 82, y: 43, size: 3, op: 0.24, fill: '#FF7CC9' },
  { x: 91, y: 54, size: 2, op: 0.3, fill: '#35C8F4' },
  { x: 8, y: 64, size: 2, op: 0.25, fill: '#FF7CC9' },
  { x: 19, y: 74, size: 3, op: 0.3, fill: '#35C8F4' },
  { x: 42, y: 69, size: 2, op: 0.22, fill: '#F1F5FB' },
  { x: 71, y: 76, size: 2, op: 0.28, fill: '#6BB5FF' },
  { x: 89, y: 81, size: 3, op: 0.34, fill: '#8CE7FF' },
  { x: 15, y: 91, size: 2, op: 0.24, fill: '#6BB5FF' },
  { x: 58, y: 89, size: 2, op: 0.22, fill: '#FF7CC9' },
  { x: 84, y: 94, size: 2, op: 0.3, fill: '#F1F5FB' },
];

export const StoryStarField: React.FC = () => (
  <div
    aria-hidden="true"
    className="pointer-events-none absolute inset-0 overflow-hidden"
  >
    <div
      className="home-parallax-far absolute inset-[-8%_0]"
    >
      <svg
        viewBox="0 0 100 100"
        preserveAspectRatio="xMidYMid slice"
        className="w-full h-full"
        focusable="false"
      >
        {STAR_PIXELS.map((star, idx) => (
          <rect
            key={idx}
            x={star.x}
            y={star.y}
            width={star.size * 0.16}
            height={star.size * 0.16}
            fill={star.fill}
            opacity={star.op}
          />
        ))}
      </svg>
    </div>
  </div>
);

/**
 * Unboxed floating Hero dual-signal orbital diagram.
 * Two distinct pixel clusters (cyan peer + rose peer) orbiting the real PixelSignalMark.
 */
export const HeroOrbitalDiagram: React.FC = () => (
  <div
    aria-hidden="true"
    className="relative w-full max-w-[360px] sm:max-w-[390px] lg:max-w-[520px] aspect-[5/4] mx-auto select-none pointer-events-none flex items-center justify-center"
  >
    <svg
      viewBox="0 0 520 400"
      fill="none"
      className="relative z-10 w-full h-full overflow-visible"
      focusable="false"
    >
      {/* Seamless wide radial glow inside SVG viewBox (zero box edges) */}
      <circle cx="150" cy="248" r="128" fill="url(#ps-hero-glow-cyan)" />
      <circle cx="372" cy="148" r="124" fill="url(#ps-hero-glow-rose)" />
      <circle cx="260" cy="200" r="110" fill="url(#ps-hero-glow-center)" />

      {/* Dual tilted orbital rings framing the real brand mark */}
      <g transform="rotate(-18 260 200)">
        <ellipse
          cx="260"
          cy="200"
          rx="168"
          ry="72"
          stroke="url(#ps-hero-orbit-grad)"
          strokeWidth="1.25"
          strokeDasharray="4 7"
          opacity="0.72"
        />
        <ellipse
          cx="260"
          cy="200"
          rx="212"
          ry="98"
          stroke="rgba(107,181,255,0.18)"
          strokeWidth="1"
          strokeDasharray="2 10"
        />
      </g>

      {/* Secondary quiet horizontal alignment hairlines */}
      <line x1="158" y1="200" x2="210" y2="200" stroke="url(#ps-hero-line-l)" strokeWidth="1" opacity="0.55" />
      <line x1="310" y1="200" x2="362" y2="200" stroke="url(#ps-hero-line-r)" strokeWidth="1" opacity="0.55" />

      {/* Left Cyan Pixel Cluster (Peer A) */}
      <g className="home-cluster-a">
        <rect x="116" y="238" width="20" height="20" fill="#35C8F4" opacity="0.96" />
        <rect x="96" y="220" width="12" height="12" fill="#1677F2" opacity="0.88" />
        <rect x="142" y="218" width="10" height="10" fill="#6BB5FF" opacity="0.78" />
        <rect x="98" y="264" width="10" height="10" fill="#6BB5FF" opacity="0.62" />
        <rect x="140" y="262" width="12" height="12" fill="#1677F2" opacity="0.76" />
        <rect x="78" y="246" width="8" height="8" fill="#35C8F4" opacity="0.48" />
        <rect x="122" y="280" width="7" height="7" fill="#35C8F4" opacity="0.42" />
      </g>

      {/* Right Rose Pixel Cluster (Peer B) */}
      <g className="home-cluster-b">
        <rect x="380" y="136" width="20" height="20" fill="#EB37A8" opacity="0.94" />
        <rect x="404" y="120" width="12" height="12" fill="#FF7CC9" opacity="0.82" />
        <rect x="358" y="156" width="10" height="10" fill="#FF9ED6" opacity="0.72" />
        <rect x="404" y="162" width="10" height="10" fill="#EB37A8" opacity="0.54" />
        <rect x="360" y="118" width="12" height="12" fill="#C9288F" opacity="0.68" />
        <rect x="424" y="142" width="8" height="8" fill="#FF9ED6" opacity="0.46" />
        <rect x="386" y="102" width="7" height="7" fill="#FF7CC9" opacity="0.38" />
      </g>

      <defs>
        <linearGradient id="ps-hero-orbit-grad" x1="92" y1="252" x2="416" y2="140" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#35C8F4" />
          <stop offset="50%" stopColor="#8CE7FF" />
          <stop offset="100%" stopColor="#EB37A8" />
        </linearGradient>
        <linearGradient id="ps-hero-line-l" x1="158" y1="200" x2="210" y2="200" gradientUnits="userSpaceOnUse">
          <stop stopColor="#35C8F4" stopOpacity="0" />
          <stop offset="100%" stopColor="#35C8F4" stopOpacity="0.9" />
        </linearGradient>
        <linearGradient id="ps-hero-line-r" x1="310" y1="200" x2="362" y2="200" gradientUnits="userSpaceOnUse">
          <stop stopColor="#EB37A8" stopOpacity="0.9" />
          <stop offset="100%" stopColor="#EB37A8" stopOpacity="0" />
        </linearGradient>
        <radialGradient id="ps-hero-glow-cyan" cx="0" cy="0" r="1" gradientUnits="userSpaceOnUse" gradientTransform="translate(150 248) scale(128)">
          <stop stopColor="#35C8F4" stopOpacity="0.22" />
          <stop offset="0.55" stopColor="#1677F2" stopOpacity="0.08" />
          <stop offset="1" stopColor="#050812" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="ps-hero-glow-rose" cx="0" cy="0" r="1" gradientUnits="userSpaceOnUse" gradientTransform="translate(372 148) scale(124)">
          <stop stopColor="#EB37A8" stopOpacity="0.2" />
          <stop offset="0.55" stopColor="#EB37A8" stopOpacity="0.06" />
          <stop offset="1" stopColor="#050812" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="ps-hero-glow-center" cx="0" cy="0" r="1" gradientUnits="userSpaceOnUse" gradientTransform="translate(260 200) scale(110)">
          <stop stopColor="#1677F2" stopOpacity="0.18" />
          <stop offset="1" stopColor="#050812" stopOpacity="0" />
        </radialGradient>
      </defs>
    </svg>

    {/* Real PixelSignalMark emblem centered inside the orbit */}
    <div className="home-orbit-pulse absolute inset-0 z-20 flex items-center justify-center">
      <PixelSignalMark
        variant="color"
        size={58}
        centerTone="rose"
        decorative
        className="drop-shadow-[0_0_24px_rgba(53,200,244,0.34)]"
      />
    </div>
  </div>
);

/**
 * Weaving cyan & rose orbital spline running vertically down "How It Works"
 * with scroll-linked stroke-dashoffset progression.
 */
export const HowItWorksSignalPath: React.FC = () => (
  <svg
    aria-hidden="true"
    focusable="false"
    viewBox="0 0 240 660"
    fill="none"
    preserveAspectRatio="none"
    className="pointer-events-none select-none hidden md:block absolute left-1/2 -translate-x-1/2 top-0 h-full w-[220px] lg:w-[240px] [mask-image:linear-gradient(to_bottom,transparent_0%,black_14%,black_86%,transparent_100%)]"
  >
    {/* Subtle base tracks */}
    <path
      d="M120 0 C120 90, 88 125, 118 195 C148 265, 162 295, 126 355 C90 415, 102 455, 120 510 C138 565, 120 610, 120 660"
      stroke="rgba(53,200,244,0.16)"
      strokeWidth="1.5"
    />
    <path
      d="M124 0 C124 95, 154 135, 124 205 C94 275, 86 310, 116 362 C146 414, 134 456, 120 510 C106 564, 120 610, 120 660"
      stroke="rgba(255,124,201,0.15)"
      strokeWidth="1.5"
    />

    {/* Scroll-drawn active signals */}
    <path
      pathLength={1}
      d="M120 0 C120 90, 88 125, 118 195 C148 265, 162 295, 126 355 C90 415, 102 455, 120 510 C138 565, 120 610, 120 660"
      stroke="#35C8F4"
      strokeWidth="1.6"
      strokeLinecap="round"
      className="home-signal-draw-cyan"
    />
    <path
      pathLength={1}
      d="M124 0 C124 95, 154 135, 124 205 C94 275, 86 310, 116 362 C146 414, 134 456, 120 510 C106 564, 120 610, 120 660"
      stroke="#FF7CC9"
      strokeWidth="1.4"
      strokeLinecap="round"
      className="home-signal-draw-rose"
    />
  </svg>
);

/**
 * Quiet concentric orbital boundary rings behind "Privacy & Consent".
 */
export const PrivacyBoundaryRing: React.FC = () => (
  <div
    aria-hidden="true"
    className="pointer-events-none select-none absolute inset-0 flex items-center justify-center overflow-hidden"
  >
    <svg
      viewBox="0 0 840 840"
      fill="none"
      className="home-parallax-ring w-[620px] sm:w-[760px] lg:w-[860px] max-w-none opacity-80"
      focusable="false"
    >
      <circle
        cx="420"
        cy="420"
        r="190"
        stroke="rgba(107,181,255,0.16)"
        strokeWidth="1"
        strokeDasharray="3 8"
      />
      <circle
        cx="420"
        cy="420"
        r="285"
        stroke="rgba(107,181,255,0.12)"
        strokeWidth="1"
        strokeDasharray="4 9"
      />
      <circle
        cx="420"
        cy="420"
        r="380"
        stroke="rgba(107,181,255,0.08)"
        strokeWidth="1"
        strokeDasharray="2 10"
      />
      {/* Four tiny compass pixel nodes on the outer ring */}
      <rect x="417" y="37" width="6" height="6" fill="#35C8F4" opacity="0.45" />
      <rect x="417" y="797" width="6" height="6" fill="#35C8F4" opacity="0.45" />
      <rect x="37" y="417" width="6" height="6" fill="#6BB5FF" opacity="0.35" />
      <rect x="797" y="417" width="6" height="6" fill="#6BB5FF" opacity="0.35" />
    </svg>
  </div>
);

/**
 * Emotional finale artwork: cyan & rose signal waves converging symmetrically from opposite
 * edges directly into the vertical center of the real PixelSignalMark brand emblem.
 * Uses a 3-part flex row so alignment is mathematically exact across every viewport width.
 */
export const FinaleConvergeMark: React.FC = () => (
  <div
    aria-hidden="true"
    className="relative w-full h-[148px] sm:h-[168px] lg:h-[184px] flex items-center pointer-events-none select-none mb-5 sm:mb-7"
  >
    {/* Left Cyan Wave — always ends at exact vertical midpoint (y=80/160) */}
    <svg
      viewBox="0 0 600 160"
      fill="none"
      preserveAspectRatio="none"
      className="flex-1 min-w-0 h-full"
      focusable="false"
    >
      <path
        d="M0 14 C180 14, 340 80, 600 80"
        stroke="url(#ps-finale-cyan)"
        strokeWidth="1.75"
        vectorEffect="non-scaling-stroke"
        strokeLinecap="round"
        opacity="0.55"
      />
      {/* Traveling cyan signal pulse converging into center */}
      <path
        pathLength={1}
        d="M0 14 C180 14, 340 80, 600 80"
        stroke="#8CE7FF"
        strokeWidth="2.5"
        vectorEffect="non-scaling-stroke"
        strokeLinecap="round"
        className="finale-pulse-cyan"
      />
      <defs>
        <linearGradient id="ps-finale-cyan" x1="0" y1="14" x2="600" y2="80" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#35C8F4" stopOpacity="0.12" />
          <stop offset="65%" stopColor="#35C8F4" stopOpacity="0.78" />
          <stop offset="100%" stopColor="#8CE7FF" stopOpacity="1" />
        </linearGradient>
      </defs>
    </svg>

    {/* Exact Center Convergence Anchor with real PixelSignalMark */}
    <div className="relative shrink-0 flex items-center gap-3 sm:gap-4 px-1">
      {/* Soft breathing convergence halo behind emblem */}
      <div className="finale-center-halo pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-[210px] h-[210px] bg-[radial-gradient(circle,rgba(53,200,244,0.24)_0%,rgba(235,55,168,0.12)_48%,transparent_72%)]" />
      {/* Expanding mutual-match pulse ring triggered when both signals arrive */}
      <div
        aria-hidden="true"
        className="finale-match-ring pointer-events-none absolute left-1/2 top-1/2 w-[68px] h-[68px] rounded-[14px] border border-[#8CE7FF]/55"
      />
      <span className="finale-dot-cyan relative z-10 w-1.5 h-1.5 rounded-full bg-[#35C8F4] shadow-[0_0_12px_#35C8F4]" />
      <PixelSignalMark
        variant="color"
        size={56}
        centerTone="rose"
        decorative
        className="finale-mark-pulse relative z-10 drop-shadow-[0_0_26px_rgba(53,200,244,0.42)]"
      />
      <span className="finale-dot-rose relative z-10 w-1.5 h-1.5 rounded-full bg-[#EB37A8] shadow-[0_0_12px_#EB37A8]" />
    </div>

    {/* Right Rose Wave — always starts at exact vertical midpoint (y=80/160) */}
    <svg
      viewBox="0 0 600 160"
      fill="none"
      preserveAspectRatio="none"
      className="flex-1 min-w-0 h-full"
      focusable="false"
    >
      <path
        d="M0 80 C260 80, 420 14, 600 14"
        stroke="url(#ps-finale-rose)"
        strokeWidth="1.75"
        vectorEffect="non-scaling-stroke"
        strokeLinecap="round"
        opacity="0.55"
      />
      {/* Traveling rose signal pulse converging into center */}
      <path
        pathLength={1}
        d="M0 80 C260 80, 420 14, 600 14"
        stroke="#FF9ED6"
        strokeWidth="2.5"
        vectorEffect="non-scaling-stroke"
        strokeLinecap="round"
        className="finale-pulse-rose"
      />
      <defs>
        <linearGradient id="ps-finale-rose" x1="0" y1="80" x2="600" y2="14" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FF7CC9" stopOpacity="1" />
          <stop offset="35%" stopColor="#EB37A8" stopOpacity="0.78" />
          <stop offset="100%" stopColor="#EB37A8" stopOpacity="0.12" />
        </linearGradient>
      </defs>
    </svg>
  </div>
);
