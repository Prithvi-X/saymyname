import React from 'react';
import {
  DESKTOP_PIXEL_CELLS,
  MOBILE_PIXEL_CELLS,
  PIXEL_TONE_HEX,
  normalizeIntensity,
  normalizeMotion,
  normalizePinkAccent,
  normalizeScale,
  normalizeVariant,
  type PixelCell,
  type PixelSignalIntensity,
  type PixelSignalMotion,
  type PixelSignalPinkAccent,
  type PixelSignalScale,
  type PixelSignalVariant,
} from './pixel-field-data';

export type {
  PixelSignalVariant,
  PixelSignalIntensity,
  PixelSignalScale,
  PixelSignalPinkAccent,
  PixelSignalMotion,
};

export interface PixelSignalFieldProps {
  variant?: PixelSignalVariant;
  intensity?: PixelSignalIntensity;
  pixelScale?: PixelSignalScale;
  pinkAccent?: PixelSignalPinkAccent;
  motion?: PixelSignalMotion;
  /** Disables runtime LivingField binding explicitly when false (member quiet / static tiles). */
  interactive?: boolean;
  className?: string;
}

const INTENSITY_MULTIPLIER: Record<PixelSignalIntensity, number> = {
  low: 0.52,
  medium: 1.0,
  high: 1.32,
};

const VARIANT_MULTIPLIER: Record<PixelSignalVariant, number> = {
  auth: 1.0,
  public: 0.92,
  member: 0.42,
  ambient: 0.32,
};

const PINK_MULTIPLIER: Record<PixelSignalPinkAccent, number> = {
  none: 0,
  subtle: 0.52,
  default: 1.0,
};

const TRAIL_POOL_SIZE = 12;
const RIPPLE_POOL_SIZE = 2;
const RIPPLE_RECTS_PER_RING = 12;

function computeCellRenderProps(
  cell: PixelCell,
  variant: PixelSignalVariant,
  intensityMult: number,
  pixelScale: PixelSignalScale,
  pinkMult: number,
): { visible: boolean; opacity: number; size: number } {
  const isBloom = cell.group === 'bloom';
  if (isBloom && pinkMult === 0) {
    return { visible: false, opacity: 0, size: cell.size };
  }

  // Member & ambient variants keep the center quiet, focusing only outer perimeter + subtle accents
  if (variant === 'member' && cell.x > 520 && !isBloom && cell.group !== 'edge') {
    return { visible: false, opacity: 0, size: cell.size };
  }
  if (variant === 'ambient' && cell.tier === 'macro' && cell.x > 460) {
    return { visible: false, opacity: 0, size: cell.size };
  }

  // Scale filtering / calibration
  let scaledSize = cell.size;
  if (pixelScale === 'macro') {
    if (cell.tier === 'micro') return { visible: false, opacity: 0, size: cell.size };
    if (cell.tier === 'medium') scaledSize = Math.round(cell.size * 1.45);
  } else if (pixelScale === 'medium') {
    if (cell.tier === 'macro') scaledSize = Math.round(cell.size * 0.68);
  } else if (pixelScale === 'micro') {
    if (cell.tier === 'macro') scaledSize = Math.max(10, Math.round(cell.size * 0.34));
    if (cell.tier === 'medium') scaledSize = Math.max(8, Math.round(cell.size * 0.55));
  }

  const groupMult = isBloom
    ? pinkMult * (variant === 'member' ? 0.55 : variant === 'ambient' ? 0.45 : 1)
    : VARIANT_MULTIPLIER[variant];

  const finalOpacity = Number(
    Math.min(0.92, Math.max(0.05, cell.baseOpacity * intensityMult * groupMult)).toFixed(3),
  );

  return { visible: finalOpacity > 0.04, opacity: finalOpacity, size: scaledSize };
}

function renderPixelLayer(
  cells: readonly PixelCell[],
  variant: PixelSignalVariant,
  intensityMult: number,
  pixelScale: PixelSignalScale,
  pinkMult: number,
  motion: PixelSignalMotion,
  rawMotionProvided: boolean,
  layerFilter: 'main' | 'fore',
): React.ReactNode {
  return cells.map((cell) => {
    const isForeground = cell.tier === 'micro' || cell.group === 'edge';
    if ((layerFilter === 'fore') !== isForeground) return null;

    const computed = computeCellRenderProps(
      cell,
      variant,
      intensityMult,
      pixelScale,
      pinkMult,
    );
    if (!computed.visible) return null;

    const motionClass =
      motion === 'subtle'
        ? `smn-ps-field-drift-${cell.driftPhase}`
        : !rawMotionProvided && variant !== 'member'
          ? `smn-ps-ambient-${cell.driftPhase}`
          : undefined;

    return (
      <rect
        key={cell.id}
        x={cell.x}
        y={cell.y}
        width={computed.size}
        height={computed.size}
        fill={PIXEL_TONE_HEX[cell.tone]}
        fillOpacity={computed.opacity}
        stroke={cell.outlined ? '#5CB8FF' : undefined}
        strokeOpacity={cell.outlined ? Math.min(0.24, computed.opacity * 0.35) : undefined}
        strokeWidth={cell.outlined ? 1 : undefined}
        data-ps-cell={cell.id}
        data-ps-base-op={computed.opacity}
        data-ps-base-fill={PIXEL_TONE_HEX[cell.tone]}
        data-ps-base-stroke={cell.outlined ? Math.min(0.24, computed.opacity * 0.35) : 0}
        data-ps-pink={cell.group === 'bloom' ? '1' : '0'}
        data-ps-fore={isForeground ? '1' : '0'}
        className={motionClass}
      />
    );
  });
}

/**
 * PixelSignalField — Pure Server-Component-Compatible Pixel Artwork & Living Field Canvas
 *
 * Preserves 100% deterministic SSR SVG rendering (zero hooks, zero Math.random()) while
 * exposing lightweight SVG/layer hooks (`data-ps-interactive`, `data-ps-cell`, `data-ps-trail`,
 * `data-ps-ripple-ring`) animated cleanly at runtime by the single global LivingFieldController.
 */
export const PixelSignalField: React.FC<PixelSignalFieldProps> = ({
  variant: rawVariant,
  intensity: rawIntensity,
  pixelScale: rawScale,
  pinkAccent: rawPink,
  motion: rawMotion,
  interactive = true,
  className = '',
}) => {
  const variant = normalizeVariant(rawVariant);
  const intensity = normalizeIntensity(rawIntensity);
  const pixelScale = normalizeScale(rawScale);
  const pinkAccent = normalizePinkAccent(rawPink);
  const motion = variant === 'member' ? 'static' : normalizeMotion(rawMotion);
  const rawMotionProvided = rawMotion !== undefined;

  const intensityMult = INTENSITY_MULTIPLIER[intensity];
  const pinkMult = PINK_MULTIPLIER[pinkAccent];
  const hostInteractiveFlag = interactive && variant !== 'member' ? '1' : '0';

  const blueBeamAlpha = Math.min(0.46, 0.28 * intensityMult * VARIANT_MULTIPLIER[variant]);
  const cyanCrestAlpha = Math.min(0.24, 0.14 * intensityMult * VARIANT_MULTIPLIER[variant]);
  const roseBloomAlpha =
    pinkMult === 0
      ? 0
      : Math.min(0.36, 0.26 * intensityMult * pinkMult * (variant === 'member' ? 0.5 : 1));

  return (
    <div
      aria-hidden="true"
      data-pixel-signal-field="true"
      data-ps-interactive={hostInteractiveFlag}
      data-variant={variant}
      data-intensity={intensity}
      data-pixel-scale={pixelScale}
      data-pink-accent={pinkAccent}
      data-motion={motion}
      className={`pointer-events-none select-none overflow-hidden bg-[#070B16] ${className}`}
    >
      {/* Layer 1: Atmospheric Lighting Gradient */}
      <div
        data-ps-bg-gradient="true"
        className="absolute inset-0"
        style={{
          backgroundImage: [
            `radial-gradient(54% 46% at 28% 8%, rgba(22, 119, 242, ${blueBeamAlpha.toFixed(3)}), rgba(10, 20, 48, 0.4) 48%, transparent 78%)`,
            `radial-gradient(30% 22% at 26% 7%, rgba(53, 200, 244, ${(cyanCrestAlpha * 1.15).toFixed(3)}), transparent 70%)`,
            variant === 'public'
              ? `radial-gradient(48% 40% at 62% 8%, rgba(22, 119, 242, ${(blueBeamAlpha * 0.34).toFixed(3)}), transparent 74%)`
              : `radial-gradient(38% 34% at 40% 34%, rgba(22, 119, 242, ${(blueBeamAlpha * 0.42).toFixed(3)}), transparent 76%)`,
            roseBloomAlpha > 0
              ? `radial-gradient(38% 30% at 14% 92%, rgba(235, 55, 168, ${roseBloomAlpha.toFixed(3)}), rgba(131, 91, 231, ${(roseBloomAlpha * 0.36).toFixed(3)}) 46%, transparent 78%)`
              : 'none',
            variant === 'auth' || variant === 'public'
              ? `radial-gradient(24% 20% at 96% 96%, rgba(53, 200, 244, ${(cyanCrestAlpha * 0.42).toFixed(3)}), transparent 72%)`
              : 'none',
          ]
            .filter((layer) => layer !== 'none')
            .join(', '),
        }}
      />

      {/* Restrained faint local architectural grid solely beneath auth pixel trails */}
      {variant === 'auth' && (
        <div
          className="hidden md:block absolute inset-0 opacity-45"
          style={{
            backgroundImage:
              'linear-gradient(to right, rgba(43, 66, 102, 0.14) 1px, transparent 1px), linear-gradient(to bottom, rgba(43, 66, 102, 0.14) 1px, transparent 1px)',
            backgroundSize: '36px 36px',
            maskImage:
              'radial-gradient(48% 42% at 32% 16%, #000 0%, transparent 75%), radial-gradient(36% 32% at 16% 88%, #000 0%, transparent 75%)',
            WebkitMaskImage:
              'radial-gradient(48% 42% at 32% 16%, #000 0%, transparent 75%), radial-gradient(36% 32% at 16% 88%, #000 0%, transparent 75%)',
          }}
        />
      )}

      {/* Desktop & Tablet Composition (md and above) */}
      <svg
        data-ps-canvas="desktop"
        viewBox="0 0 1600 1000"
        preserveAspectRatio="xMinYMid slice"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="hidden md:block absolute inset-0 w-full h-full"
        focusable="false"
      >
        {variant !== 'member' && (
          <defs>
            <radialGradient id="ps-lf-glow-d" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#35C8F4" stopOpacity="0.28" />
              <stop offset="45%" stopColor="#1677F2" stopOpacity="0.14" />
              <stop offset="100%" stopColor="#1677F2" stopOpacity="0" />
            </radialGradient>
          </defs>
        )}
        {variant !== 'member' && (
          <circle
            data-ps-cursor-glow="true"
            cx={0}
            cy={0}
            r={210}
            fill="url(#ps-lf-glow-d)"
            opacity={0}
          />
        )}
        <g data-layer="desktop-pixel-lattice">
          {renderPixelLayer(
            DESKTOP_PIXEL_CELLS,
            variant,
            intensityMult,
            pixelScale,
            pinkMult,
            motion,
            rawMotionProvided,
            'main',
          )}
        </g>
        <g data-layer="desktop-foreground-lattice">
          {renderPixelLayer(
            DESKTOP_PIXEL_CELLS,
            variant,
            intensityMult,
            pixelScale,
            pinkMult,
            motion,
            rawMotionProvided,
            'fore',
          )}
        </g>
        {variant !== 'member' && (
          <>
            <g data-layer="living-trail-pool">
              {Array.from({ length: TRAIL_POOL_SIZE }).map((_, idx) => (
                <rect
                  key={`dt-${idx}`}
                  data-ps-trail={idx}
                  x={0}
                  y={0}
                  width={idx % 2 === 0 ? 18 : 14}
                  height={idx % 2 === 0 ? 18 : 14}
                  fill={idx % 3 === 0 ? '#35C8F4' : '#1677F2'}
                  fillOpacity={0}
                />
              ))}
            </g>
            <g data-layer="living-ripple-pool">
              {Array.from({ length: RIPPLE_POOL_SIZE }).map((_, rIdx) => (
                <g key={`dr-${rIdx}`} data-ps-ripple-ring={rIdx}>
                  {Array.from({ length: RIPPLE_RECTS_PER_RING }).map((__, pIdx) => (
                    <rect
                      key={`dr-${rIdx}-${pIdx}`}
                      x={0}
                      y={0}
                      width={8}
                      height={8}
                      fill={pIdx % 2 === 0 ? '#35C8F4' : '#6BB5FF'}
                      fillOpacity={0}
                    />
                  ))}
                </g>
              ))}
            </g>
          </>
        )}
      </svg>

      {/* Dedicated Mobile Composition (below md) */}
      <svg
        data-ps-canvas="mobile"
        viewBox="0 0 430 880"
        preserveAspectRatio="xMidYMin slice"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="block md:hidden absolute inset-0 w-full h-full"
        focusable="false"
      >
        <g data-layer="mobile-pixel-lattice">
          {renderPixelLayer(
            MOBILE_PIXEL_CELLS,
            variant,
            intensityMult,
            pixelScale,
            pinkMult,
            motion,
            rawMotionProvided,
            'main',
          )}
        </g>
        <g data-layer="mobile-foreground-lattice">
          {renderPixelLayer(
            MOBILE_PIXEL_CELLS,
            variant,
            intensityMult,
            pixelScale,
            pinkMult,
            motion,
            rawMotionProvided,
            'fore',
          )}
        </g>
        {variant !== 'member' && (
          <g data-layer="mobile-living-ripple-pool">
            {Array.from({ length: RIPPLE_POOL_SIZE }).map((_, rIdx) => (
              <g key={`mr-${rIdx}`} data-ps-ripple-ring={rIdx}>
                {Array.from({ length: RIPPLE_RECTS_PER_RING }).map((__, pIdx) => (
                  <rect
                    key={`mr-${rIdx}-${pIdx}`}
                    x={0}
                    y={0}
                    width={7}
                    height={7}
                    fill={pIdx % 2 === 0 ? '#35C8F4' : '#6BB5FF'}
                    fillOpacity={0}
                  />
                ))}
              </g>
            ))}
          </g>
        )}
      </svg>
    </div>
  );
};
