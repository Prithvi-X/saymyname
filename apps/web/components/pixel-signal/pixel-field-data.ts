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
 * - Upper-left electric-blue source sweeping down-right across the left stage
 * - Center-left irregular cobalt/indigo pixel cascade dissolving past x = 820
 * - Lower-left controlled rose/orchid bloom rising from (480..720, 740..980)
 * - Right region (x >= 880) kept >95% negative space so forms stay crisp & dark
 */
function buildDesktopCells(): PixelCell[] {
  const cells: PixelCell[] = [];
  const step = 40;
  const cols = 24; // covers x = 0..960 cleanly, leaving right 640px quiet negative space
  const rows = 25; // covers y = 0..1000

  for (let gy = 0; gy < rows; gy++) {
    for (let gx = 0; gx < cols; gx++) {
      const cx = gx * step;
      const cy = gy * step;
      const h = hash2d(gx, gy, 31);
      const h2 = hash2d(gx, gy, 97);

      // 1. Upper-left diagonal light crest & macro transition field (spine curves from (120,0) -> (680,440))
      const dxBeam = (cx - (260 + cy * 0.65)) / 240;
      const beamStrength = Math.exp(-(dxBeam * dxBeam) * 1.45) * Math.max(0, 1 - cy / 760);

      // 2. Central-left vertical architectural cascade column (strong around x: 480..740)
      const dxCol = (cx - 600) / 145;
      const colEnvelope = Math.exp(-(dxCol * dxCol) * 1.35);

      // 3. Secondary upper-mid pixel halo around (440..760, 40..360) matching reference tile cluster
      const dxTopCluster = (cx - 560) / 210;
      const dyTopCluster = (cy - 180) / 180;
      const topClusterStrength = Math.exp(-(dxTopCluster * dxTopCluster + dyTopCluster * dyTopCluster) * 1.2);

      // 4. Lower-left rose emotional bloom anchored around (560, 880)
      const dxRose = (cx - 570) / 150;
      const dyRose = (cy - 900) / 175;
      const roseStrength = Math.exp(-(dxRose * dxRose + dyRose * dyRose) * 1.45);

      const combinedBlue = Math.max(beamStrength * 0.92, colEnvelope * 0.72, topClusterStrength * 0.95);
      const totalEnergy = Math.max(combinedBlue, roseStrength);

      // Keep far-right edge (x >= 840) ultra-sparse dissolving micro fragments
      if (cx >= 840 && h > 0.14) continue;
      if (cx >= 780 && h > 0.36 && combinedBlue < 0.35) continue;

      // Skip weak background tiles to form intentional dark negative pockets
      if (totalEnergy < 0.14) continue;
      if (totalEnergy < 0.34 && h > 0.42) continue;
      if (totalEnergy >= 0.34 && h > 0.82) continue;

      // Determine group & tone
      const isBloom = roseStrength > 0.28 && roseStrength >= combinedBlue * 0.52;
      let tone: PixelTone;
      let group: PixelClusterGroup;

      if (isBloom) {
        group = 'bloom';
        if (roseStrength > 0.62 && h2 > 0.35) {
          tone = 'rose-warm';
        } else if (roseStrength > 0.38) {
          tone = 'rose-bloom';
        } else {
          tone = 'orchid-bridge';
        }
      } else if (cx >= 740) {
        group = 'edge';
        tone = h2 > 0.68 ? 'cobalt' : 'deep-navy';
      } else if (beamStrength > 0.62 || (topClusterStrength > 0.68 && h2 > 0.55)) {
        group = 'source';
        tone = h2 > 0.8 ? 'cyan-crest' : 'electric-blue';
      } else {
        group = cx < 320 && cy > 460 ? 'perimeter' : 'cascade';
        if (combinedBlue > 0.55) {
          tone = h2 > 0.65 ? 'electric-blue' : 'cobalt';
        } else if (combinedBlue > 0.3) {
          tone = h2 > 0.5 ? 'cobalt' : 'indigo';
        } else {
          tone = 'deep-navy';
        }
      }

      // Determine module scale on 40px / 20px / 10px orthographic grid
      let tier: PixelSizeTier = 'macro';
      let size = 38; // 38px inside 40px cell gives crisp 2px architectural seam
      let offsetX = 0;
      let offsetY = 0;

      if (cx >= 720 || totalEnergy < 0.28 || (h2 < 0.26 && !isBloom)) {
        tier = h2 < 0.14 || cx >= 800 ? 'micro' : 'medium';
        if (tier === 'micro') {
          size = h > 0.5 ? 10 : 12;
          offsetX = Math.floor(hash2d(gx, gy, 53) * 3) * 12;
          offsetY = Math.floor(hash2d(gx, gy, 61) * 3) * 12;
        } else {
          size = 19;
          offsetX = hash2d(gx, gy, 43) > 0.5 ? 20 : 0;
          offsetY = hash2d(gx, gy, 47) > 0.5 ? 20 : 0;
        }
      }

      // Opacity calibrated by energy & tone so bright cores pop while periphery breathes
      const rawOpacity = isBloom
        ? 0.28 + roseStrength * 0.54
        : 0.14 + combinedBlue * 0.58;
      const baseOpacity = Number(Math.min(0.86, Math.max(0.12, rawOpacity)).toFixed(2));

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
        outlined: tier === 'macro' && baseOpacity > 0.42 && h2 > 0.62,
      });
    }
  }

  // Add curated bright sub-pixels near upper-left spine & lower-left bloom for sharper optical detail
  const focalAccents: PixelCell[] = [
    { id: 'd-focal-1', x: 520, y: 80, size: 38, tier: 'macro', tone: 'electric-blue', baseOpacity: 0.72, group: 'source', driftPhase: 0, outlined: true },
    { id: 'd-focal-2', x: 560, y: 120, size: 38, tier: 'macro', tone: 'cyan-crest', baseOpacity: 0.56, group: 'source', driftPhase: 1, outlined: true },
    { id: 'd-focal-3', x: 480, y: 160, size: 38, tier: 'macro', tone: 'electric-blue', baseOpacity: 0.66, group: 'source', driftPhase: 2 },
    { id: 'd-focal-4', x: 640, y: 160, size: 19, tier: 'medium', tone: 'cyan-crest', baseOpacity: 0.64, group: 'source', driftPhase: 0 },
    { id: 'd-focal-5', x: 580, y: 880, size: 38, tier: 'macro', tone: 'rose-warm', baseOpacity: 0.78, group: 'bloom', driftPhase: 1, outlined: true },
    { id: 'd-focal-6', x: 540, y: 840, size: 38, tier: 'macro', tone: 'rose-bloom', baseOpacity: 0.68, group: 'bloom', driftPhase: 2 },
    { id: 'd-focal-7', x: 620, y: 920, size: 38, tier: 'macro', tone: 'rose-bloom', baseOpacity: 0.62, group: 'bloom', driftPhase: 0 },
    { id: 'd-focal-8', x: 660, y: 860, size: 19, tier: 'medium', tone: 'orchid-bridge', baseOpacity: 0.52, group: 'bloom', driftPhase: 1 },
    // Distant quiet bottom-right micro edge whisper (outside content panel zone)
    { id: 'd-whisper-r1', x: 1520, y: 900, size: 19, tier: 'medium', tone: 'cobalt', baseOpacity: 0.24, group: 'edge', driftPhase: 2 },
    { id: 'd-whisper-r2', x: 1548, y: 868, size: 10, tier: 'micro', tone: 'cyan-crest', baseOpacity: 0.28, group: 'edge', driftPhase: 0 },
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
