/**
 * THE INTERVAL: PIXEL SIGNAL — Deterministic Artwork Data Engine
 *
 * Pure deterministic orthographic pixel field lattice aligned to 40px / 20px / 10px
 * architectural modules. Zero runtime Math.random() calls so SSR, hydration, and
 * cross-device renders remain 100% reproducible.
 */

export type PixelSignalVariant = 'auth' | 'public' | 'member' | 'ambient';
export type PixelSignalIntensity = 'low' | 'medium' | 'high';
export type PixelSignalScale = 'macro' | 'medium' | 'micro' | 'mixed';
export type PixelSignalPinkAccent = 'none' | 'subtle' | 'default';
export type PixelSignalMotion = 'static' | 'subtle';

export type PixelTone =
  | 'deep-navy'
  | 'cobalt'
  | 'electric-blue'
  | 'cyan-crest'
  | 'indigo'
  | 'orchid-bridge'
  | 'rose-bloom'
  | 'rose-warm';

export type PixelSizeTier = 'macro' | 'medium' | 'micro';
export type PixelClusterGroup = 'source' | 'cascade' | 'edge' | 'bloom' | 'perimeter';

export interface PixelCell {
  id: string;
  x: number;
  y: number;
  size: number;
  tier: PixelSizeTier;
  tone: PixelTone;
  baseOpacity: number;
  group: PixelClusterGroup;
  driftPhase: 0 | 1 | 2;
  /** Subtle faint structural border on select macro tiles */
  outlined?: boolean;
}

export const PIXEL_TONE_HEX: Record<PixelTone, string> = {
  'deep-navy': '#0F2557',
  cobalt: '#1249A8',
  'electric-blue': '#1677F2',
  'cyan-crest': '#35C8F4',
  indigo: '#243C8F',
  'orchid-bridge': '#835BE7',
  'rose-bloom': '#EB37A8',
  'rose-warm': '#F2789F',
};

const VALID_VARIANTS: readonly PixelSignalVariant[] = ['auth', 'public', 'member', 'ambient'];
const VALID_INTENSITIES: readonly PixelSignalIntensity[] = ['low', 'medium', 'high'];
const VALID_SCALES: readonly PixelSignalScale[] = ['macro', 'medium', 'micro', 'mixed'];
const VALID_PINKS: readonly PixelSignalPinkAccent[] = ['none', 'subtle', 'default'];
const VALID_MOTIONS: readonly PixelSignalMotion[] = ['static', 'subtle'];

export function normalizeVariant(value?: string): PixelSignalVariant {
  return VALID_VARIANTS.includes(value as PixelSignalVariant)
    ? (value as PixelSignalVariant)
    : 'auth';
}

export function normalizeIntensity(value?: string): PixelSignalIntensity {
  return VALID_INTENSITIES.includes(value as PixelSignalIntensity)
    ? (value as PixelSignalIntensity)
    : 'medium';
}

export function normalizeScale(value?: string): PixelSignalScale {
  return VALID_SCALES.includes(value as PixelSignalScale)
    ? (value as PixelSignalScale)
    : 'mixed';
}

export function normalizePinkAccent(value?: string): PixelSignalPinkAccent {
  return VALID_PINKS.includes(value as PixelSignalPinkAccent)
    ? (value as PixelSignalPinkAccent)
    : 'default';
}

export function normalizeMotion(value?: string): PixelSignalMotion {
  return VALID_MOTIONS.includes(value as PixelSignalMotion)
    ? (value as PixelSignalMotion)
    : 'static';
}

/** Deterministic integer hash in [0, 1) from grid indices — no Math.random(). */
function hash2d(ix: number, iy: number, seed = 17): number {
  const n = Math.sin(ix * 127.1 + iy * 311.7 + seed * 74.7) * 43758.5453123;
  return n - Math.floor(n);
}

/**
 * Curated desktop artwork (viewBox 1600x1000):
 * - Upper-left / top electric-blue diagonal cascade sweeping toward center-top
 * - Wide quiet dark negative-space pocket (x: 0..480, y: 180..660) framing brand mark & headline
 * - Lower-left diagonal electric-pink/rose flow rising gently from bottom-left (y >= 640, x <= 560)
 * - Right region (x >= 880) kept >95% negative space so forms stay crisp & dark
 */
function buildDesktopCells(): PixelCell[] {
  const cells: PixelCell[] = [];
  const step = 36;
  const cols = 24; // covers x = 0..864 cleanly, leaving x >= 880 quiet negative space
  const rows = 28; // covers y = 0..1008

  for (let gy = 0; gy < rows; gy++) {
    for (let gx = 0; gx < cols; gx++) {
      const cx = gx * step;
      const cy = gy * step;
      const h = hash2d(gx, gy, 31);
      const h2 = hash2d(gx, gy, 97);

      // 1. Primary upper diagonal electric-blue trail:
      // Sweeps down-right from upper-left/top crest (390, 0) -> (760, 520)
      const beamSpineX = 395 + cy * 0.68;
      const dxBeam = (cx - beamSpineX) / 145;
      const beamFadeY = Math.max(0, 1 - cy / 640);
      const beamStrength = Math.exp(-(dxBeam * dxBeam) * 1.35) * beamFadeY;

      // Secondary upper-left ambient scatter trailing off the main diagonal
      const dxCrest = (cx - 430) / 170;
      const dyCrest = (cy - 70) / 125;
      const topCrestStrength = Math.exp(-(dxCrest * dxCrest + dyCrest * dyCrest) * 1.15);

      // 2. Lower-left diagonal rose/pink trail:
      // Rises gently from bottom-left (40, 960) -> (380, 720) cleanly below headline pocket
      const roseSpineY = 980 - cx * 0.56;
      const dyRoseDiag = (cy - roseSpineY) / 115;
      const roseSpanX = Math.max(0, 1 - Math.max(0, cx - 260) / 280);
      const roseStrength =
        cy >= 640 && cx <= 560
          ? Math.exp(-(dyRoseDiag * dyRoseDiag) * 1.35) * roseSpanX
          : 0;

      // Keep wide dark pocket behind brand mark + hero headline clean
      const inHeadlinePocket = cx < 410 && cy >= 170 && cy <= 670;
      if (inHeadlinePocket && h > 0.04) continue;

      const combinedBlue = Math.max(beamStrength, topCrestStrength * 0.92);
      const totalEnergy = Math.max(combinedBlue, roseStrength);

      // Sparse independent isolated pixels in quiet peripheral band (x: 680..855)
      const isWhisperScatter =
        cx >= 680 && cx < 860 && cy >= 80 && cy <= 860 && h < 0.075 && h2 > 0.55;

      if (!isWhisperScatter) {
        if (totalEnergy < 0.16) continue;
        if (totalEnergy < 0.36 && h > 0.38) continue;
        if (totalEnergy >= 0.36 && h > 0.84) continue;
      }

      // Determine group & tone
      const isBloom = !isWhisperScatter && roseStrength > 0.22 && roseStrength >= combinedBlue * 0.6;
      let tone: PixelTone;
      let group: PixelClusterGroup;

      if (isBloom) {
        group = 'bloom';
        if (roseStrength > 0.66 && h2 > 0.3) {
          tone = 'rose-warm';
        } else if (roseStrength > 0.38) {
          tone = 'rose-bloom';
        } else {
          tone = 'orchid-bridge';
        }
      } else if (isWhisperScatter || cx >= 740) {
        group = 'edge';
        tone = h2 > 0.68 ? 'cobalt' : 'deep-navy';
      } else if (beamStrength > 0.66 || (topCrestStrength > 0.72 && h2 > 0.45)) {
        group = 'source';
        tone = h2 > 0.72 ? 'cyan-crest' : 'electric-blue';
      } else {
        group = cx < 260 && cy > 460 ? 'perimeter' : 'cascade';
        if (combinedBlue > 0.52) {
          tone = h2 > 0.6 ? 'electric-blue' : 'cobalt';
        } else if (combinedBlue > 0.28) {
          tone = h2 > 0.5 ? 'cobalt' : 'indigo';
        } else {
          tone = 'deep-navy';
        }
      }

      // Orthographic size hierarchy: strong 34px crest tiles dissolving into 18px & 10px particles
      let tier: PixelSizeTier = 'macro';
      let size = 34;
      let offsetX = 0;
      let offsetY = 0;

      if (isWhisperScatter || cx >= 720 || totalEnergy < 0.32 || (h2 < 0.28 && totalEnergy < 0.7)) {
        tier = isWhisperScatter || h2 < 0.18 || cx >= 780 ? 'micro' : 'medium';
        if (tier === 'micro') {
          size = h > 0.5 ? 10 : 12;
          offsetX = Math.floor(hash2d(gx, gy, 53) * 3) * 10;
          offsetY = Math.floor(hash2d(gx, gy, 61) * 3) * 10;
        } else {
          size = 18;
          offsetX = hash2d(gx, gy, 43) > 0.5 ? 16 : 0;
          offsetY = hash2d(gx, gy, 47) > 0.5 ? 16 : 0;
        }
      }

      const rawOpacity = isWhisperScatter
        ? 0.24
        : isBloom
          ? 0.26 + roseStrength * 0.62
          : 0.14 + combinedBlue * 0.68;
      const baseOpacity = Number(Math.min(0.9, Math.max(0.12, rawOpacity)).toFixed(2));

      cells.push({
        id: `d-${gx}-${gy}`,
        x: cx + offsetX,
        y: cy + offsetY,
        size,
        tier,
        tone,
        baseOpacity,
        group,
        driftPhase: ((gx + gy) % 3) as 0 | 1 | 2,
        outlined: tier === 'macro' && baseOpacity > 0.48 && h2 > 0.66,
      });
    }
  }

  // Curated optical anchors reinforcing diagonal crest & lower-left pink warmth without vertical clumping
  const focalAccents: PixelCell[] = [
    { id: 'd-focal-1', x: 396, y: 36, size: 34, tier: 'macro', tone: 'cyan-crest', baseOpacity: 0.86, group: 'source', driftPhase: 0, outlined: true },
    { id: 'd-focal-2', x: 432, y: 72, size: 34, tier: 'macro', tone: 'electric-blue', baseOpacity: 0.82, group: 'source', driftPhase: 1, outlined: true },
    { id: 'd-focal-3', x: 468, y: 108, size: 34, tier: 'macro', tone: 'electric-blue', baseOpacity: 0.74, group: 'source', driftPhase: 2 },
    { id: 'd-focal-4', x: 540, y: 180, size: 18, tier: 'medium', tone: 'cyan-crest', baseOpacity: 0.68, group: 'source', driftPhase: 0 },
    { id: 'd-focal-5', x: 144, y: 900, size: 34, tier: 'macro', tone: 'rose-warm', baseOpacity: 0.84, group: 'bloom', driftPhase: 1, outlined: true },
    { id: 'd-focal-6', x: 180, y: 864, size: 34, tier: 'macro', tone: 'rose-bloom', baseOpacity: 0.76, group: 'bloom', driftPhase: 2 },
    { id: 'd-focal-7', x: 252, y: 828, size: 34, tier: 'macro', tone: 'rose-bloom', baseOpacity: 0.64, group: 'bloom', driftPhase: 0 },
    { id: 'd-focal-8', x: 324, y: 792, size: 18, tier: 'medium', tone: 'orchid-bridge', baseOpacity: 0.56, group: 'bloom', driftPhase: 1 },
    // Sparse isolated peripheral pixel whispers
    { id: 'd-whisper-l1', x: 756, y: 396, size: 12, tier: 'micro', tone: 'cobalt', baseOpacity: 0.34, group: 'edge', driftPhase: 2 },
    { id: 'd-whisper-l2', x: 648, y: 864, size: 14, tier: 'micro', tone: 'cobalt', baseOpacity: 0.28, group: 'edge', driftPhase: 1 },
    { id: 'd-whisper-r1', x: 1520, y: 900, size: 18, tier: 'medium', tone: 'cobalt', baseOpacity: 0.22, group: 'edge', driftPhase: 2 },
    { id: 'd-whisper-r2', x: 1548, y: 868, size: 10, tier: 'micro', tone: 'cyan-crest', baseOpacity: 0.24, group: 'edge', driftPhase: 0 },
  ];

  // Avoid coordinate collisions between curated accents and grid tiles
  const existingKeys = new Set(focalAccents.map((c) => `${c.x}:${c.y}`));
  const deduped = cells.filter((c) => !existingKeys.has(`${c.x}:${c.y}`));
  return [...deduped, ...focalAccents];
}

/**
 * Tailored Mobile Composition (viewBox 430x880):
 * - Anchors primary electric-blue source & crisp pixel shoulder in upper-left/top perimeter (y: 0..290)
 * - Clears mid-viewport (y: 300..640) where stacked headlines and form inputs sit
 * - Positions subtle rose signal low at bottom-left margin (y: 740..860)
 */
function buildMobileCells(): PixelCell[] {
  const cells: PixelCell[] = [];
  const step = 28;
  const cols = 15; // 420px
  const rows = 31; // 868px

  for (let gy = 0; gy < rows; gy++) {
    for (let gx = 0; gx < cols; gx++) {
      const cx = gx * step;
      const cy = gy * step;
      const h = hash2d(gx, gy, 19);
      const h2 = hash2d(gx, gy, 83);

      // Upper-left beam + cascade fading cleanly above y = 210 so eyebrow & headline stay high-contrast
      const dxTop = (cx - 95) / 140;
      const dyTop = (cy - 36) / 96;
      const topEnergy = Math.exp(-(dxTop * dxTop + dyTop * dyTop) * 1.25);

      // Keep vertical band y: 215..700 ultra-quiet for mobile eyebrow, headline, copy & stacked form contrast
      const isMidQuiet = cy >= 215 && cy <= 700;

      // Subtle bottom-left rose bloom at footer edge
      const dxBot = (cx - 90) / 110;
      const dyBot = (cy - 845) / 85;
      const botEnergy = Math.exp(-(dxBot * dxBot + dyBot * dyBot) * 1.4);

      if (isMidQuiet && h > 0.05) continue;
      const energy = Math.max(topEnergy, botEnergy);
      if (energy < 0.24) continue;
      if (h > 0.66) continue;

      const isBloom = botEnergy > 0.3 && cy > 700;
      const tone: PixelTone = isBloom
        ? botEnergy > 0.55 ? 'rose-warm' : 'rose-bloom'
        : topEnergy > 0.65
          ? h2 > 0.72 ? 'cyan-crest' : 'electric-blue'
          : topEnergy > 0.4 ? 'cobalt' : 'deep-navy';

      const tier: PixelSizeTier =
        energy > 0.6 && !isMidQuiet ? 'macro' : energy > 0.36 ? 'medium' : 'micro';
      const size = tier === 'macro' ? 24 : tier === 'medium' ? 14 : 8;
      const baseOpacity = Number(
        Math.min(0.56, Math.max(0.12, energy * (isBloom ? 0.48 : 0.52))).toFixed(2),
      );

      cells.push({
        id: `m-${gx}-${gy}`,
        x: cx,
        y: cy,
        size,
        tier,
        tone,
        baseOpacity,
        group: isBloom ? 'bloom' : isMidQuiet ? 'edge' : 'source',
        driftPhase: ((gx + gy) % 3) as 0 | 1 | 2,
      });
    }
  }

  return cells;
}

export const DESKTOP_PIXEL_CELLS: readonly PixelCell[] = buildDesktopCells();
export const MOBILE_PIXEL_CELLS: readonly PixelCell[] = buildMobileCells();
