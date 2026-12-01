import React from 'react';

export interface PortraitArtworkProps {
  initials: string;
  tone?: 'blue' | 'cyan' | 'rose';
  altLabel: string;
  /** Internal dev-review monogram cue only; always false in Presentation Mode and user UI. */
  showInternalTag?: boolean;
  className?: string;
}

const TONE_PALETTE = {
  blue: {
    backdrop: '#0A1430',
    glow: 'rgba(22, 119, 242, 0.34)',
    rim: 'rgba(53, 200, 244, 0.25)',
    silhouette: '#1B2C49',
    highlight: '#3B5E99',
  },
  cyan: {
    backdrop: '#09182D',
    glow: 'rgba(53, 200, 244, 0.28)',
    rim: 'rgba(107, 181, 255, 0.24)',
    silhouette: '#193250',
    highlight: '#357AA8',
  },
  rose: {
    backdrop: '#12122B',
    glow: 'rgba(235, 55, 168, 0.22)',
    rim: 'rgba(22, 119, 242, 0.28)',
    silhouette: '#24294A',
    highlight: '#5E4B8A',
  },
} as const;

/**
 * Studio-grade synthetic portrait placeholder maintaining realistic photographic
 * 4:5 vertical portrait proportions offline with zero real-user media or external URLs.
 */
export const PortraitArtwork: React.FC<PortraitArtworkProps> = ({
  initials,
  tone = 'blue',
  altLabel,
  showInternalTag = false,
  className = '',
}) => {
  const palette = TONE_PALETTE[tone];

  return (
    <div
      role="img"
      aria-label={altLabel}
      data-synthetic-sample="true"
      className={`relative overflow-hidden bg-[#0D172A] select-none ${className}`}
      style={{
        backgroundColor: palette.backdrop,
        backgroundImage: `radial-gradient(64% 58% at 28% 22%, ${palette.glow}, transparent 75%), radial-gradient(50% 44% at 78% 72%, ${palette.rim}, transparent 76%)`,
      }}
    >
      <svg
        viewBox="0 0 320 400"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="w-full h-full object-cover"
        aria-hidden="true"
      >
        {/* Subtle studio pixel horizon markers (outer top-left corner only) */}
        <rect x="20" y="20" width="12" height="12" fill="#1677F2" fillOpacity="0.22" />
        <rect x="36" y="20" width="8" height="8" fill="#35C8F4" fillOpacity="0.26" />
        <rect x="20" y="36" width="8" height="8" fill="#1677F2" fillOpacity="0.14" />

        {/* Architectural head & shoulders bust silhouette */}
        <circle cx="160" cy="148" r="52" fill={palette.silhouette} stroke={palette.highlight} strokeOpacity="0.45" strokeWidth="1.5" />
        <path
          d="M54 400C54 304 101.458 242 160 242C218.542 242 266 304 266 400H54Z"
          fill={palette.silhouette}
          stroke={palette.highlight}
          strokeOpacity="0.4"
          strokeWidth="1.5"
        />

        {/* Bottom studio vignette for legible contrast */}
        <defs>
          <linearGradient id={`vignette-${initials}`} x1="160" y1="220" x2="160" y2="400" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#070B16" stopOpacity="0" />
            <stop offset="100%" stopColor="#070B16" stopOpacity="0.88" />
          </linearGradient>
        </defs>
        <rect y="220" width="320" height="180" fill={`url(#vignette-${initials})`} />
      </svg>

      {showInternalTag && (
        <span className="absolute top-3.5 right-3.5 px-2.5 py-1 rounded-[6px] bg-[#070B16]/80 border border-[#2B4266] text-[11px] font-mono tracking-wider text-[#B6C3D6]">
          {initials}
        </span>
      )}
    </div>
  );
};
