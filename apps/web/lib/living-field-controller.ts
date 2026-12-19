import type { LivingFieldPreset } from './living-field-config';

export interface PixelNodeRecord {
  el: SVGRectElement;
  x: number;
  y: number;
  size: number;
  baseOpacity: number;
  baseFill: string;
  baseStrokeOpacity: number;
  isPink: boolean;
  isForeground: boolean;
}

export interface TrailNodeRecord {
  el: SVGRectElement;
  active: boolean;
  x: number;
  y: number;
  size: number;
  createdAt: number;
  fill: string;
}

export interface RippleGroupRecord {
  groupEl: SVGGElement;
  rects: SVGRectElement[];
  active: boolean;
  x: number;
  y: number;
  startedAt: number;
}

export interface LivingFieldHost {
  id: string;
  containerEl: HTMLElement;
  svgEl: SVGSVGElement | null;
  viewBoxW: number;
  viewBoxH: number;
  bgGradientEl: HTMLElement | null;
  cursorGlowEl?: SVGCircleElement | null;
  mainLayerEl: SVGGElement | null;
  foreLayerEl: SVGGElement | null;
  pixels: PixelNodeRecord[];
  trailPool: TrailNodeRecord[];
  ripplePool: RippleGroupRecord[];
  cachedRect: DOMRect | null;
}

export interface LivingFieldMetrics {
  mode: string;
  presetId: string;
  listenersAttached: boolean;
  hostCount: number;
  rafScheduled: boolean;
  frameCount: number;
  activePixelCount: number;
  lastFrameDurationMs: number;
}

const INTERACTIVE_SELECTOR =
  'button, a, input, textarea, select, label, summary, details, form, [role="button"], [role="dialog"], [role="menu"], [role="menuitem"], [role="tab"], [role="alert"], [contenteditable="true"]';

const FORM_DAMPEN_SELECTOR =
  'input, textarea, select, button, a, form, [role="dialog"], [role="alert"], [role="menuitem"], [role="tab"], [data-testid="login-form-panel"]';

const SPOTLIGHT_CARD_SELECTOR = '[data-ps-spotlight="true"], [data-testid="login-form-panel"]';

const RIPPLE_WAVE_1_OFFSETS: ReadonlyArray<readonly [number, number]> = [
  [-1, 0],
  [1, 0],
  [0, -1],
  [0, 1],
  [-0.72, -0.72],
  [0.72, 0.72],
];

const RIPPLE_WAVE_2_OFFSETS: ReadonlyArray<readonly [number, number]> = [
  [-0.78, 0.78],
  [0.78, -0.78],
  [-0.95, -0.32],
  [0.95, 0.32],
  [0.32, -0.95],
  [-0.32, 0.95],
];

function nowMs(): number {
  return typeof performance !== 'undefined' && typeof performance.now === 'function'
    ? performance.now()
    : Date.now();
}

/**
 * Shared singleton interaction coordinator for Pixel Signal Living Field.
 *
 * Performance & lifecycle guarantees:
 * - Zero React state updates during pointer/animation frames.
 * - At most ONE scheduled `requestAnimationFrame` at a time.
 * - Attaches at most ONE set of window/document listeners while interactive modes run,
 *   and tears them down completely when switching into `member-quiet`, `static`, or unmount.
 * - Uses fixed preallocated pools for trails (<= 10 rects) and ripples (<= 2 rings).
 */
export class LivingFieldController {
  private preset: LivingFieldPreset;
  private hosts = new Map<string, LivingFieldHost>();
  private excitedPixels = new Map<SVGRectElement, PixelNodeRecord>();
  private listenersAttached = false;
  private rafId: number | null = null;
  private docHidden = false;
  private lowPower = false;

  // Pointer & parallax targets (in viewport client coordinates)
  private pointerActive = false;
  private clientX = 0;
  private clientY = 0;
  private lastTrailClientX = -9999;
  private lastTrailClientY = -9999;
  private trailCursorIdx = 0;
  private rippleCursorIdx = 0;
  private currentParallaxX = 0;
  private currentParallaxY = 0;
  private targetParallaxX = 0;
  private targetParallaxY = 0;
  private dampenActive = false;
  private currentAttenuation = 1;
  private activeSpotlightCard: HTMLElement | null = null;

  // Lightweight metrics for verification & telemetry
  private frameCount = 0;
  private activePixelCount = 0;
  private lastFrameDurationMs = 0;

  constructor(initialPreset: LivingFieldPreset, lowPower = false) {
    this.preset = initialPreset;
    this.lowPower = lowPower;
  }

  public setPreset(nextPreset: LivingFieldPreset, lowPower = this.lowPower): void {
    const prevMode = this.preset.mode;
    const prevId = this.preset.id;
    this.preset = nextPreset;
    this.lowPower = lowPower;

    const needsListeners =
      (nextPreset.pointerInteractive ||
        nextPreset.opticalHoverEnabled ||
        nextPreset.rippleEnabled) &&
      nextPreset.mode !== 'member-quiet' &&
      nextPreset.mode !== 'static';

    if (!needsListeners) {
      this.teardown();
      return;
    }

    if (prevMode !== nextPreset.mode || prevId !== nextPreset.id) {
      this.resetVisualState();
    }

    this.ensureListeners();
  }

  public registerHost(host: LivingFieldHost): () => void {
    this.hosts.set(host.id, host);
    if (host.svgEl) {
      host.cachedRect = host.svgEl.getBoundingClientRect();
    }
    const needsListeners =
      (this.preset.pointerInteractive ||
        this.preset.opticalHoverEnabled ||
        this.preset.rippleEnabled) &&
      this.preset.mode !== 'member-quiet' &&
      this.preset.mode !== 'static';

    if (needsListeners && !this.docHidden) {
      this.ensureListeners();
    }

    return () => {
      this.unregisterHost(host.id);
    };
  }

  public unregisterHost(id: string): void {
    const host = this.hosts.get(id);
    if (host) {
      for (const px of host.pixels) {
        this.excitedPixels.delete(px.el);
      }
      this.resetHostVisuals(host);
      this.hosts.delete(id);
    }
    if (this.hosts.size === 0) {
      this.teardown();
    }
  }

  public getMetrics(): LivingFieldMetrics {
    return {
      mode: this.preset.mode,
      presetId: this.preset.id,
      listenersAttached: this.listenersAttached,
      hostCount: this.hosts.size,
      rafScheduled: this.rafId !== null,
      frameCount: this.frameCount,
      activePixelCount: this.activePixelCount,
      lastFrameDurationMs: Number(this.lastFrameDurationMs.toFixed(3)),
    };
  }

  public teardown(): void {
    this.cancelRaf();
    this.removeListeners();
    this.resetVisualState();
  }

  private cancelRaf(): void {
    if (this.rafId !== null && typeof cancelAnimationFrame === 'function') {
      cancelAnimationFrame(this.rafId);
    }
    this.rafId = null;
  }

  private scheduleRaf(): void {
    if (this.rafId !== null || this.docHidden) return;
    if (typeof requestAnimationFrame !== 'function') return;
    this.rafId = requestAnimationFrame(this.onFrame);
  }

  private ensureListeners(): void {
    if (this.listenersAttached || typeof window === 'undefined' || this.hosts.size === 0) {
      return;
    }
    window.addEventListener('pointermove', this.handlePointerMove, { passive: true });
    window.addEventListener('pointerdown', this.handlePointerDown, { passive: true });
    window.addEventListener('pointerleave', this.handlePointerLeave, { passive: true });
    window.addEventListener('resize', this.handleResizeOrScroll, { passive: true });
    window.addEventListener('scroll', this.handleResizeOrScroll, { passive: true });
    window.addEventListener('focusin', this.handleFocusIn, { passive: true });
    window.addEventListener('focusout', this.handleFocusOut, { passive: true });
    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', this.handleVisibilityChange);
    }
    this.listenersAttached = true;
  }

  private removeListeners(): void {
    if (!this.listenersAttached || typeof window === 'undefined') {
      return;
    }
    window.removeEventListener('pointermove', this.handlePointerMove);
    window.removeEventListener('pointerdown', this.handlePointerDown);
    window.removeEventListener('pointerleave', this.handlePointerLeave);
    window.removeEventListener('resize', this.handleResizeOrScroll);
    window.removeEventListener('scroll', this.handleResizeOrScroll);
    window.removeEventListener('focusin', this.handleFocusIn);
    window.removeEventListener('focusout', this.handleFocusOut);
    if (typeof document !== 'undefined') {
      document.removeEventListener('visibilitychange', this.handleVisibilityChange);
    }
    this.listenersAttached = false;
  }

  private resetHostVisuals(host: LivingFieldHost): void {
    if (host.bgGradientEl) host.bgGradientEl.style.transform = '';
    if (host.mainLayerEl) host.mainLayerEl.style.transform = '';
    if (host.foreLayerEl) host.foreLayerEl.style.transform = '';
    if (host.cursorGlowEl) host.cursorGlowEl.setAttribute('opacity', '0');

    for (const px of host.pixels) {
      px.el.style.transform = '';
      px.el.setAttribute('fill-opacity', String(px.baseOpacity));
      px.el.setAttribute('fill', px.baseFill);
      if (px.baseStrokeOpacity > 0) {
        px.el.setAttribute('stroke-opacity', String(px.baseStrokeOpacity));
      } else {
        px.el.removeAttribute('stroke');
        px.el.removeAttribute('stroke-opacity');
      }
    }

    for (const tr of host.trailPool) {
      tr.active = false;
      tr.el.setAttribute('fill-opacity', '0');
    }

    for (const rp of host.ripplePool) {
      rp.active = false;
      for (const r of rp.rects) {
        r.setAttribute('fill-opacity', '0');
      }
    }
  }

  private clearActiveSpotlight(): void {
    if (this.activeSpotlightCard) {
      this.activeSpotlightCard.style.setProperty('--ps-spot-op', '0');
      this.activeSpotlightCard = null;
    }
  }

  private resetVisualState(): void {
    this.pointerActive = false;
    this.dampenActive = false;
    this.currentAttenuation = 1;
    this.currentParallaxX = 0;
    this.currentParallaxY = 0;
    this.targetParallaxX = 0;
    this.targetParallaxY = 0;
    this.activePixelCount = 0;
    this.clearActiveSpotlight();
    this.excitedPixels.clear();
    for (const host of this.hosts.values()) {
      this.resetHostVisuals(host);
    }
  }

  private handleResizeOrScroll = (): void => {
    for (const host of this.hosts.values()) {
      host.cachedRect = host.svgEl ? host.svgEl.getBoundingClientRect() : null;
    }
  };

  private handleVisibilityChange = (): void => {
    if (typeof document === 'undefined') return;
    this.docHidden = document.visibilityState === 'hidden';
    if (this.docHidden) {
      this.cancelRaf();
      this.resetVisualState();
    }
  };

  private handleFocusIn = (e: FocusEvent): void => {
    if (!this.preset.attenuateOnInteractiveHover) return;
    const target = e.target as Element | null;
    if (target && typeof target.closest === 'function' && target.closest(FORM_DAMPEN_SELECTOR)) {
      this.dampenActive = true;
      this.scheduleRaf();
    }
  };

  private handleFocusOut = (): void => {
    if (!this.preset.attenuateOnInteractiveHover) return;
    const active = typeof document !== 'undefined' ? (document.activeElement as Element | null) : null;
    if (!active || !active.closest(FORM_DAMPEN_SELECTOR)) {
      this.dampenActive = false;
      this.scheduleRaf();
    }
  };

  private handlePointerLeave = (): void => {
    this.pointerActive = false;
    this.targetParallaxX = 0;
    this.targetParallaxY = 0;
    this.clearActiveSpotlight();
    this.scheduleRaf();
  };

  private handlePointerMove = (e: PointerEvent): void => {
    const pointerActiveMode =
      this.preset.pointerInteractive || Boolean(this.preset.opticalHoverEnabled);
    if (!pointerActiveMode || this.docHidden) return;
    if (e.pointerType && e.pointerType !== 'mouse' && e.pointerType !== 'pen') return;

    const dx = Math.abs(e.clientX - this.clientX);
    const dy = Math.abs(e.clientY - this.clientY);
    if (this.pointerActive && dx < 1.5 && dy < 1.5) return;

    this.pointerActive = true;
    this.clientX = e.clientX;
    this.clientY = e.clientY;

    // Update border-only spotlight CSS variables on the hovered Pixel Signal card
    const targetEl = e.target as Element | null;
    const spotCard =
      targetEl && typeof targetEl.closest === 'function'
        ? (targetEl.closest(SPOTLIGHT_CARD_SELECTOR) as HTMLElement | null)
        : null;
    if (spotCard) {
      if (this.activeSpotlightCard && this.activeSpotlightCard !== spotCard) {
        this.activeSpotlightCard.style.setProperty('--ps-spot-op', '0');
      }
      this.activeSpotlightCard = spotCard;
      if (typeof spotCard.getBoundingClientRect === 'function') {
        const cr = spotCard.getBoundingClientRect();
        spotCard.style.setProperty('--ps-mx', `${(e.clientX - cr.left).toFixed(1)}px`);
        spotCard.style.setProperty('--ps-my', `${(e.clientY - cr.top).toFixed(1)}px`);
        spotCard.style.setProperty('--ps-spot-op', '1');
      }
    } else if (this.activeSpotlightCard) {
      this.clearActiveSpotlight();
    }

    if (typeof window !== 'undefined' && window.innerWidth > 0 && window.innerHeight > 0) {
      this.targetParallaxX = (e.clientX / window.innerWidth - 0.5) * 2;
      this.targetParallaxY = (e.clientY / window.innerHeight - 0.5) * 2;
    }

    if (this.preset.attenuateOnInteractiveHover) {
      const target = e.target as Element | null;
      const hoveringInteractive =
        Boolean(target && typeof target.closest === 'function' && target.closest(FORM_DAMPEN_SELECTOR));
      const focusedInteractive =
        typeof document !== 'undefined' &&
        Boolean(
          document.activeElement &&
            typeof (document.activeElement as Element).closest === 'function' &&
            (document.activeElement as Element).closest(FORM_DAMPEN_SELECTOR),
        );
      this.dampenActive = hoveringInteractive || focusedInteractive;
    } else {
      this.dampenActive = false;
    }

    // Stamp trail point only when distance moved >= 20px and not dampened inside form controls
    if (this.preset.trailEnabled && (!this.dampenActive || !this.preset.attenuateOnInteractiveHover)) {
      const distTrail = Math.hypot(
        e.clientX - this.lastTrailClientX,
        e.clientY - this.lastTrailClientY,
      );
      if (distTrail >= 20) {
        this.lastTrailClientX = e.clientX;
        this.lastTrailClientY = e.clientY;
        this.spawnTrailPoint(e.clientX, e.clientY);
      }
    }

    this.scheduleRaf();
  };

  private handlePointerDown = (e: PointerEvent): void => {
    if (!this.preset.rippleEnabled || this.docHidden) return;
    const target = e.target as Element | null;
    if (target && typeof target.closest === 'function' && target.closest(INTERACTIVE_SELECTOR)) {
      return;
    }
    this.spawnRipple(e.clientX, e.clientY);
    this.scheduleRaf();
  };

  private clientToSvgCoords(
    host: LivingFieldHost,
    clientX: number,
    clientY: number,
  ): { x: number; y: number } | null {
    if (!host.svgEl) return null;
    const rect = host.cachedRect || host.svgEl.getBoundingClientRect();
    host.cachedRect = rect;
    if (!rect || rect.width <= 0 || rect.height <= 0) return null;
    if (
      clientX < rect.left - 80 ||
      clientX > rect.right + 80 ||
      clientY < rect.top - 80 ||
      clientY > rect.bottom + 80
    ) {
      return null;
    }

    // Account for preserveAspectRatio slice scaling cleanly
    const scaleX = rect.width / host.viewBoxW;
    const scaleY = rect.height / host.viewBoxH;
    const scale = Math.max(scaleX, scaleY);
    const renderedW = host.viewBoxW * scale;
    const renderedH = host.viewBoxH * scale;
    const offsetX = host.viewBoxW === 430 ? (rect.width - renderedW) / 2 : 0;
    const offsetY = host.viewBoxH === 430 ? 0 : (rect.height - renderedH) / 2;

    return {
      x: (clientX - rect.left - offsetX) / scale,
      y: (clientY - rect.top - offsetY) / scale,
    };
  }

  private spawnTrailPoint(clientX: number, clientY: number): void {
    const now = nowMs();
    for (const host of this.hosts.values()) {
      if (!host.trailPool.length) continue;
      const svgPt = this.clientToSvgCoords(host, clientX, clientY);
      if (!svgPt) continue;
      const poolLen = Math.min(this.preset.maxTrailPoints, host.trailPool.length);
      if (poolLen <= 0) continue;
      const slot = host.trailPool[this.trailCursorIdx % poolLen];
      this.trailCursorIdx = (this.trailCursorIdx + 1) % poolLen;
      const snapX = Math.round(svgPt.x / 18) * 18;
      const snapY = Math.round(svgPt.y / 18) * 18;
      slot.active = true;
      slot.x = snapX - slot.size / 2;
      slot.y = snapY - slot.size / 2;
      slot.createdAt = now;
      slot.el.setAttribute('x', String(slot.x));
      slot.el.setAttribute('y', String(slot.y));
    }
  }

  private spawnRipple(clientX: number, clientY: number): void {
    const now = nowMs();
    for (const host of this.hosts.values()) {
      if (!host.ripplePool.length) continue;
      const svgPt = this.clientToSvgCoords(host, clientX, clientY);
      if (!svgPt) continue;
      const slot = host.ripplePool[this.rippleCursorIdx % host.ripplePool.length];
      this.rippleCursorIdx = (this.rippleCursorIdx + 1) % host.ripplePool.length;
      slot.active = true;
      slot.x = svgPt.x;
      slot.y = svgPt.y;
      slot.startedAt = now;
    }
  }

  private onFrame = (): void => {
    this.rafId = null;
    if (this.docHidden) return;
    const tStart = nowMs();
    this.frameCount += 1;

    // Smooth attenuation factor lerp
    const targetAtten =
      this.preset.attenuateOnInteractiveHover && this.dampenActive
        ? this.preset.hoverAttenuationFactor
        : 1;
    this.currentAttenuation += (targetAtten - this.currentAttenuation) * 0.22;
    if (Math.abs(targetAtten - this.currentAttenuation) < 0.01) {
      this.currentAttenuation = targetAtten;
    }

    // Parallax interpolation
    let needsMoreFrames = Math.abs(targetAtten - this.currentAttenuation) >= 0.01;
    if (this.preset.parallaxEnabled) {
      this.currentParallaxX += (this.targetParallaxX - this.currentParallaxX) * 0.14;
      this.currentParallaxY += (this.targetParallaxY - this.currentParallaxY) * 0.14;
      const pxDiff =
        Math.abs(this.targetParallaxX - this.currentParallaxX) +
        Math.abs(this.targetParallaxY - this.currentParallaxY);
      if (pxDiff > 0.015) {
        needsMoreFrames = true;
      } else {
        this.currentParallaxX = this.targetParallaxX;
        this.currentParallaxY = this.targetParallaxY;
      }
    }

    const now = nowMs();
    const nextActiveMap = new Map<SVGRectElement, PixelNodeRecord>();
    let anyTrailsActive = false;
    let anyRipplesActive = false;
    const maxActiveUpdates = this.lowPower ? 18 : 34;

    for (const host of this.hosts.values()) {
      // 1. Update parallax layers (zero content shift)
      if (this.preset.parallaxEnabled) {
        const [bgMax, mainMax, foreMax] = this.preset.parallaxLayers;
        if (host.bgGradientEl) {
          host.bgGradientEl.style.transform = `translate3d(${(this.currentParallaxX * bgMax).toFixed(2)}px, ${(this.currentParallaxY * bgMax).toFixed(2)}px, 0)`;
        }
        if (host.mainLayerEl) {
          host.mainLayerEl.style.transform = `translate3d(${(this.currentParallaxX * mainMax).toFixed(2)}px, ${(this.currentParallaxY * mainMax).toFixed(2)}px, 0)`;
        }
        if (host.foreLayerEl) {
          host.foreLayerEl.style.transform = `translate3d(${(this.currentParallaxX * foreMax).toFixed(2)}px, ${(this.currentParallaxY * foreMax).toFixed(2)}px, 0)`;
        }
      }

      // 2. Proximity illumination & bounded displacement on visible pixels only
      const pointerOrOptical =
        this.preset.pointerInteractive || Boolean(this.preset.opticalHoverEnabled);
      const svgPt =
        this.pointerActive && pointerOrOptical
          ? this.clientToSvgCoords(host, this.clientX, this.clientY)
          : null;

      if (host.cursorGlowEl) {
        if (svgPt && pointerOrOptical) {
          host.cursorGlowEl.setAttribute('cx', svgPt.x.toFixed(1));
          host.cursorGlowEl.setAttribute('cy', svgPt.y.toFixed(1));
          const glowPeak = this.preset.pointerInteractive ? 0.9 : 0.62;
          host.cursorGlowEl.setAttribute(
            'opacity',
            (glowPeak * this.currentAttenuation).toFixed(2),
          );
        } else {
          host.cursorGlowEl.setAttribute('opacity', '0');
        }
      }

      if (svgPt && this.preset.proximityRadius > 0) {
        const radius = this.preset.proximityRadius;
        const radiusSq = radius * radius;
        let updatedCount = 0;

        for (let i = 0; i < host.pixels.length; i++) {
          const px = host.pixels[i];
          const cx = px.x + px.size * 0.5;
          const cy = px.y + px.size * 0.5;
          const dx = cx - svgPt.x;
          const dy = cy - svgPt.y;
          const distSq = dx * dx + dy * dy;
          if (distSq > radiusSq) continue;
          if (updatedCount >= maxActiveUpdates) break;

          const dist = Math.sqrt(distSq);
          const falloff = 0.5 * (1 + Math.cos((Math.PI * dist) / radius));
          const atten = this.currentAttenuation;
          const toneScale = px.isPink ? this.preset.pinkResponseScale : 1;
          const boost = falloff * this.preset.maxIlluminationBoost * atten * toneScale;
          const nextOpacity = Number(Math.min(1, px.baseOpacity + boost).toFixed(3));
          px.el.setAttribute('fill-opacity', String(nextOpacity));

          // Crisp highlight color shift & glowing rim on strongly illuminated tiles
          const strength = falloff * atten;
          if (!px.isPink && strength > 0.36) {
            px.el.setAttribute('fill', strength > 0.72 ? '#8CE7FF' : '#35C8F4');
            px.el.setAttribute('stroke', '#8CE7FF');
            px.el.setAttribute('stroke-opacity', (strength * 0.65).toFixed(2));
            px.el.setAttribute('stroke-width', '1');
          } else if (px.isPink && strength > 0.45) {
            px.el.setAttribute('fill', '#F2789F');
            px.el.setAttribute('stroke', '#F2789F');
            px.el.setAttribute('stroke-opacity', (strength * 0.48).toFixed(2));
            px.el.setAttribute('stroke-width', '1');
          } else {
            px.el.setAttribute('fill', px.baseFill);
            if (px.baseStrokeOpacity > 0) {
              px.el.setAttribute('stroke-opacity', String(px.baseStrokeOpacity));
            } else {
              px.el.removeAttribute('stroke-opacity');
            }
          }

          if (this.preset.maxDisplacementPx > 0 && dist > 4) {
            const disp = falloff * this.preset.maxDisplacementPx * atten;
            const tx = ((-dx / dist) * disp).toFixed(2);
            const ty = ((-dy / dist) * disp).toFixed(2);
            px.el.style.transform = `translate3d(${tx}px, ${ty}px, 0)`;
          } else {
            px.el.style.transform = '';
          }

          nextActiveMap.set(px.el, px);
          updatedCount++;
        }
      }

      // 3. Decay bounded cursor trail pool
      for (const tr of host.trailPool) {
        if (!tr.active) continue;
        const age = now - tr.createdAt;
        if (age >= this.preset.trailDurationMs || !this.preset.trailEnabled) {
          tr.active = false;
          tr.el.setAttribute('fill-opacity', '0');
        } else {
          const life = 1 - age / this.preset.trailDurationMs;
          const opacity = (life * 0.68 * this.currentAttenuation).toFixed(3);
          tr.el.setAttribute('fill-opacity', opacity);
          anyTrailsActive = true;
        }
      }

      // 4. Staggered 2-wave orthographic square-pixel click/tap ripples
      const wave2DelayMs = 90;
      for (const rp of host.ripplePool) {
        if (!rp.active) continue;
        const age = now - rp.startedAt;
        const totalDuration = this.preset.rippleDurationMs + wave2DelayMs;
        if (age >= totalDuration || !this.preset.rippleEnabled) {
          rp.active = false;
          for (const r of rp.rects) {
            r.setAttribute('fill-opacity', '0');
          }
          continue;
        }

        const p1 = Math.min(1, Math.max(0, age / (this.preset.rippleDurationMs * 0.72)));
        const ease1 = 1 - Math.pow(1 - p1, 2.4);
        const spread1 = 10 + ease1 * 56;
        const size1 = Math.max(4, Math.round(9 - p1 * 5));
        const alpha1 =
          p1 >= 1
            ? '0'
            : ((1 - p1) * (this.preset.mode === 'auth-interactive' ? 0.85 : 0.95)).toFixed(3);

        const p2 =
          age < wave2DelayMs
            ? 0
            : Math.min(1, (age - wave2DelayMs) / this.preset.rippleDurationMs);
        const ease2 = 1 - Math.pow(1 - p2, 2.1);
        const spread2 = 22 + ease2 * 116;
        const size2 = Math.max(6, Math.round(13 - p2 * 6));
        const alpha2 =
          age < wave2DelayMs || p2 >= 1
            ? '0'
            : ((1 - p2) * (this.preset.mode === 'auth-interactive' ? 0.62 : 0.78)).toFixed(3);

        const w1Count = Math.min(RIPPLE_WAVE_1_OFFSETS.length, rp.rects.length);
        for (let i = 0; i < w1Count; i++) {
          const [ox, oy] = RIPPLE_WAVE_1_OFFSETS[i];
          const rect = rp.rects[i];
          const sx = Math.round((rp.x + ox * spread1 - size1 / 2) / 4) * 4;
          const sy = Math.round((rp.y + oy * spread1 - size1 / 2) / 4) * 4;
          rect.setAttribute('x', String(sx));
          rect.setAttribute('y', String(sy));
          rect.setAttribute('width', String(size1));
          rect.setAttribute('height', String(size1));
          rect.setAttribute('fill', i === 0 ? '#F2789F' : '#35C8F4');
          rect.setAttribute('fill-opacity', alpha1);
        }

        for (let j = 0; j < RIPPLE_WAVE_2_OFFSETS.length; j++) {
          const rectIdx = w1Count + j;
          if (rectIdx >= rp.rects.length) break;
          const [ox, oy] = RIPPLE_WAVE_2_OFFSETS[j];
          const rect = rp.rects[rectIdx];
          const sx = Math.round((rp.x + ox * spread2 - size2 / 2) / 4) * 4;
          const sy = Math.round((rp.y + oy * spread2 - size2 / 2) / 4) * 4;
          rect.setAttribute('x', String(sx));
          rect.setAttribute('y', String(sy));
          rect.setAttribute('width', String(size2));
          rect.setAttribute('height', String(size2));
          rect.setAttribute('fill', j % 2 === 0 ? '#6BB5FF' : '#1677F2');
          rect.setAttribute('fill-opacity', alpha2);
        }
        anyRipplesActive = true;
      }
    }

    // Restore any previously excited pixels that fell out of proximity range
    for (const [el, px] of this.excitedPixels.entries()) {
      if (!nextActiveMap.has(el)) {
        el.setAttribute('fill-opacity', String(px.baseOpacity));
        el.setAttribute('fill', px.baseFill);
        if (px.baseStrokeOpacity > 0) {
          el.setAttribute('stroke-opacity', String(px.baseStrokeOpacity));
        } else {
          el.removeAttribute('stroke');
          el.removeAttribute('stroke-opacity');
        }
        el.style.transform = '';
      }
    }
    this.excitedPixels = nextActiveMap;
    this.activePixelCount = nextActiveMap.size;
    this.lastFrameDurationMs = nowMs() - tStart;

    if (needsMoreFrames || anyTrailsActive || anyRipplesActive) {
      this.scheduleRaf();
    }
  };
}
