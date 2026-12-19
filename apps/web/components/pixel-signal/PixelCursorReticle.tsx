'use client';

import React, { useEffect, useRef } from 'react';

export type PixelCursorKind =
  | 'idle'
  | 'action'
  | 'text'
  | 'wait'
  | 'crosshair'
  | 'move'
  | 'grab'
  | 'grabbing'
  | 'resize-ew'
  | 'resize-ns'
  | 'resize-nwse'
  | 'resize-nesw'
  | 'zoom-in'
  | 'zoom-out'
  | 'not-allowed'
  | 'help';

const TEXT_INPUT_SELECTOR =
  'input:not([type="checkbox"]):not([type="radio"]):not([type="range"]):not([type="button"]):not([type="submit"]):not([type="reset"]):not([type="file"]):not([type="color"]), textarea, [contenteditable="true"], [data-cursor="text"], .cursor-text';
const DISABLED_SELECTOR =
  'button:disabled, input:disabled, select:disabled, textarea:disabled, [aria-disabled="true"], [data-cursor="not-allowed"], .cursor-not-allowed';
const ACTION_TARGET_SELECTOR =
  'a, button, [role="button"], [role="tab"], summary, label[for], select, input[type="checkbox"], input[type="radio"], input[type="submit"], input[type="button"], [data-cursor="pointer"], .cursor-pointer';

function resolveCursorKind(target: EventTarget | null, pressed: boolean): PixelCursorKind {
  const el = target as Element | null;
  if (!el || typeof el.closest !== 'function') return 'idle';

  if (el.closest(DISABLED_SELECTOR)) return 'not-allowed';
  if (el.closest('[aria-busy="true"], [data-cursor="wait"], [data-cursor="progress"], .cursor-wait, .cursor-progress')) {
    return 'wait';
  }
  if (el.closest('[data-cursor="crosshair"], .cursor-crosshair')) return 'crosshair';
  if (el.closest('[data-cursor="grabbing"], .cursor-grabbing')) return 'grabbing';
  if (el.closest('[data-cursor="grab"], .cursor-grab, [draggable="true"]')) {
    return pressed ? 'grabbing' : 'grab';
  }
  if (el.closest('[data-cursor="move"], .cursor-move')) return 'move';
  if (el.closest('[data-cursor="ew-resize"], [data-cursor="col-resize"], .cursor-ew-resize, .cursor-col-resize')) {
    return 'resize-ew';
  }
  if (el.closest('[data-cursor="ns-resize"], [data-cursor="row-resize"], .cursor-ns-resize, .cursor-row-resize')) {
    return 'resize-ns';
  }
  if (el.closest('[data-cursor="nwse-resize"], .cursor-nwse-resize')) return 'resize-nwse';
  if (el.closest('[data-cursor="nesw-resize"], .cursor-nesw-resize')) return 'resize-nesw';
  if (el.closest('[data-cursor="zoom-in"], .cursor-zoom-in')) return 'zoom-in';
  if (el.closest('[data-cursor="zoom-out"], .cursor-zoom-out')) return 'zoom-out';
  if (el.closest('[data-cursor="help"], .cursor-help, abbr[title]')) return 'help';
  if (el.closest(TEXT_INPUT_SELECTOR)) return 'text';
  if (el.closest(ACTION_TARGET_SELECTOR)) return 'action';
  return 'idle';
}

const ACCENT_MAP: Record<PixelCursorKind, { color: string; fill: string; glow: string; scale: number; pressedScale: number }> = {
  idle: {
    color: '#35C8F4',
    fill: 'rgba(53, 200, 244, 0.11)',
    glow: '0 0 12px rgba(53, 200, 244, 0.36), inset 0 0 6px rgba(53, 200, 244, 0.14)',
    scale: 0.72,
    pressedScale: 0.58,
  },
  action: {
    color: '#F2789F',
    fill: 'rgba(242, 120, 159, 0.15)',
    glow: '0 0 16px rgba(242, 120, 159, 0.44), inset 0 0 8px rgba(242, 120, 159, 0.20)',
    scale: 1.0,
    pressedScale: 0.84,
  },
  text: {
    color: '#35C8F4',
    fill: 'rgba(53, 200, 244, 0.08)',
    glow: '0 0 10px rgba(53, 200, 244, 0.38)',
    scale: 0.92,
    pressedScale: 0.84,
  },
  wait: {
    color: '#6BB5FF',
    fill: 'rgba(107, 181, 255, 0.12)',
    glow: '0 0 14px rgba(107, 181, 255, 0.40)',
    scale: 0.96,
    pressedScale: 0.88,
  },
  crosshair: {
    color: '#35C8F4',
    fill: 'rgba(53, 200, 244, 0.06)',
    glow: '0 0 10px rgba(53, 200, 244, 0.34)',
    scale: 1.0,
    pressedScale: 0.86,
  },
  move: {
    color: '#35C8F4',
    fill: 'rgba(53, 200, 244, 0.12)',
    glow: '0 0 12px rgba(53, 200, 244, 0.38)',
    scale: 1.0,
    pressedScale: 0.88,
  },
  grab: {
    color: '#35C8F4',
    fill: 'rgba(53, 200, 244, 0.12)',
    glow: '0 0 12px rgba(53, 200, 244, 0.38)',
    scale: 0.96,
    pressedScale: 0.84,
  },
  grabbing: {
    color: '#F2789F',
    fill: 'rgba(242, 120, 159, 0.18)',
    glow: '0 0 14px rgba(242, 120, 159, 0.45)',
    scale: 0.84,
    pressedScale: 0.8,
  },
  'resize-ew': {
    color: '#35C8F4',
    fill: 'rgba(53, 200, 244, 0.12)',
    glow: '0 0 12px rgba(53, 200, 244, 0.36)',
    scale: 0.96,
    pressedScale: 0.86,
  },
  'resize-ns': {
    color: '#35C8F4',
    fill: 'rgba(53, 200, 244, 0.12)',
    glow: '0 0 12px rgba(53, 200, 244, 0.36)',
    scale: 0.96,
    pressedScale: 0.86,
  },
  'resize-nwse': {
    color: '#35C8F4',
    fill: 'rgba(53, 200, 244, 0.12)',
    glow: '0 0 12px rgba(53, 200, 244, 0.36)',
    scale: 0.96,
    pressedScale: 0.86,
  },
  'resize-nesw': {
    color: '#35C8F4',
    fill: 'rgba(53, 200, 244, 0.12)',
    glow: '0 0 12px rgba(53, 200, 244, 0.36)',
    scale: 0.96,
    pressedScale: 0.86,
  },
  'zoom-in': {
    color: '#35C8F4',
    fill: 'rgba(53, 200, 244, 0.14)',
    glow: '0 0 14px rgba(53, 200, 244, 0.42)',
    scale: 1.0,
    pressedScale: 0.88,
  },
  'zoom-out': {
    color: '#35C8F4',
    fill: 'rgba(53, 200, 244, 0.14)',
    glow: '0 0 14px rgba(53, 200, 244, 0.42)',
    scale: 1.0,
    pressedScale: 0.88,
  },
  'not-allowed': {
    color: '#F07878',
    fill: 'rgba(240, 120, 120, 0.14)',
    glow: '0 0 14px rgba(240, 120, 120, 0.42)',
    scale: 0.92,
    pressedScale: 0.84,
  },
  help: {
    color: '#6BB5FF',
    fill: 'rgba(107, 181, 255, 0.14)',
    glow: '0 0 14px rgba(107, 181, 255, 0.42)',
    scale: 1.0,
    pressedScale: 0.88,
  },
};

export interface PixelCursorReticleProps {
  enabled: boolean;
}

/**
 * PixelCursorReticle — Zero-latency Weighted Lens Square cursor system.
 *
 * Applies the unified Pixel Signal Lens Square theme across every action cursor:
 * idle (arrow), action (pointer/hand), text (I-beam), wait/busy, crosshair,
 * move/grab/grabbing, resize (ew/ns/nwse/nesw), zoom-in/out, not-allowed, and help.
 *
 * Active ONLY on fine-pointer desktop public/auth routes (suppressed in `member-quiet`,
 * `static`, touch, `quiet`, and `reduced-motion` Auto).
 */
export const PixelCursorReticle: React.FC<PixelCursorReticleProps> = ({ enabled }) => {
  const outerRef = useRef<HTMLDivElement | null>(null);
  const frameRef = useRef<HTMLDivElement | null>(null);
  const dotRef = useRef<HTMLDivElement | null>(null);
  const tickRefs = useRef<(HTMLSpanElement | null)[]>([]);
  const glyphRefs = useRef<Partial<Record<PixelCursorKind, HTMLDivElement | null>>>({});

  useEffect(() => {
    if (!enabled || typeof window === 'undefined') return;
    const outer = outerRef.current;
    const frame = frameRef.current;
    const dot = dotRef.current;
    if (!outer || !frame || !dot) return;

    const htmlEl = document.documentElement;
    htmlEl.dataset.psCustomCursor = 'on';

    let visible = false;
    let pressed = false;
    let cursorKind: PixelCursorKind = 'idle';
    let lastTarget: EventTarget | null = null;
    let curX = -100;
    let curY = -100;

    const applyVisuals = () => {
      outer.style.transform = `translate3d(${curX - 13}px, ${curY - 13}px, 0)`;
      outer.style.opacity = visible ? '1' : '0';
      outer.dataset.state = cursorKind;

      const cfg = ACCENT_MAP[cursorKind];
      const scale = pressed ? cfg.pressedScale : cfg.scale;

      // Show frame box for every cursor except pure I-beam text mode (which uses bracketed stem)
      const hideBox = cursorKind === 'text';
      frame.style.opacity = hideBox ? '0' : '1';
      frame.style.transform = `scale(${scale})`;
      frame.style.borderColor = cfg.color;
      frame.style.backgroundColor = cfg.fill;
      frame.style.boxShadow = cfg.glow;

      // Show crisp 4px center pixel only for idle & action states
      const showDot = cursorKind === 'idle' || cursorKind === 'action';
      dot.style.opacity = showDot ? '1' : '0';
      dot.style.backgroundColor = cfg.color;
      dot.style.boxShadow = `0 0 8px ${cfg.color}`;
      dot.style.transform = pressed ? 'scale(1.25)' : 'scale(1)';

      for (const tick of tickRefs.current) {
        if (tick) tick.style.backgroundColor = cfg.color;
      }

      // Toggle the matching glyph SVG overlay
      const allKeys: PixelCursorKind[] = [
        'text',
        'wait',
        'crosshair',
        'move',
        'grab',
        'grabbing',
        'resize-ew',
        'resize-ns',
        'resize-nwse',
        'resize-nesw',
        'zoom-in',
        'zoom-out',
        'not-allowed',
        'help',
      ];
      for (const k of allKeys) {
        const g = glyphRefs.current[k];
        if (!g) continue;
        g.style.opacity = k === cursorKind ? '1' : '0';
        g.style.color = cfg.color;
      }
    };

    const handleMove = (e: PointerEvent) => {
      if (e.pointerType && e.pointerType !== 'mouse' && e.pointerType !== 'pen') return;
      visible = true;
      curX = e.clientX;
      curY = e.clientY;
      lastTarget = e.target;
      cursorKind = resolveCursorKind(e.target, pressed);
      applyVisuals();
    };

    const handleDown = (e: PointerEvent) => {
      if (e.pointerType && e.pointerType !== 'mouse' && e.pointerType !== 'pen') return;
      curX = e.clientX;
      curY = e.clientY;
      lastTarget = e.target;
      pressed = true;
      cursorKind = resolveCursorKind(e.target, true);
      applyVisuals();
    };

    const handleUp = () => {
      pressed = false;
      cursorKind = resolveCursorKind(lastTarget, false);
      applyVisuals();
    };

    const handleLeave = () => {
      visible = false;
      pressed = false;
      applyVisuals();
    };

    window.addEventListener('pointermove', handleMove, { passive: true });
    window.addEventListener('pointerdown', handleDown, { passive: true });
    window.addEventListener('pointerup', handleUp, { passive: true });
    window.addEventListener('pointerleave', handleLeave, { passive: true });

    return () => {
      delete htmlEl.dataset.psCustomCursor;
      window.removeEventListener('pointermove', handleMove);
      window.removeEventListener('pointerdown', handleDown);
      window.removeEventListener('pointerup', handleUp);
      window.removeEventListener('pointerleave', handleLeave);
    };
  }, [enabled]);

  if (!enabled) return null;

  const setGlyph = (kind: PixelCursorKind) => (el: HTMLDivElement | null) => {
    glyphRefs.current[kind] = el;
  };

  return (
    <div
      ref={outerRef}
      aria-hidden="true"
      data-ps-reticle="true"
      data-state="idle"
      style={{
        width: '26px',
        height: '26px',
        opacity: 0,
        transform: 'translate3d(-100px, -100px, 0)',
        transition: 'opacity 70ms ease',
        willChange: 'transform, opacity',
      }}
      className="pointer-events-none select-none fixed top-0 left-0 z-[90] flex items-center justify-center"
    >
      {/* Weighted Lens Square Frame */}
      <div
        ref={frameRef}
        style={{
          width: '26px',
          height: '26px',
          borderColor: '#35C8F4',
          backgroundColor: 'rgba(53, 200, 244, 0.11)',
          transform: 'scale(0.72)',
          boxShadow: '0 0 12px rgba(53, 200, 244, 0.36), inset 0 0 6px rgba(53, 200, 244, 0.14)',
          transition:
            'transform 105ms ease-out, border-color 105ms ease-out, background-color 105ms ease-out, box-shadow 105ms ease-out, opacity 80ms ease',
          willChange: 'transform',
        }}
        className="relative w-[26px] h-[26px] border-[2px] rounded-[2px]"
      >
        <span ref={(el) => { tickRefs.current[0] = el; }} style={{ backgroundColor: '#35C8F4' }} className="absolute -top-[1.5px] -left-[1.5px] w-[3px] h-[3px]" />
        <span ref={(el) => { tickRefs.current[1] = el; }} style={{ backgroundColor: '#35C8F4' }} className="absolute -top-[1.5px] -right-[1.5px] w-[3px] h-[3px]" />
        <span ref={(el) => { tickRefs.current[2] = el; }} style={{ backgroundColor: '#35C8F4' }} className="absolute -bottom-[1.5px] -left-[1.5px] w-[3px] h-[3px]" />
        <span ref={(el) => { tickRefs.current[3] = el; }} style={{ backgroundColor: '#35C8F4' }} className="absolute -bottom-[1.5px] -right-[1.5px] w-[3px] h-[3px]" />
      </div>

      {/* Idle & Action Center Pixel */}
      <div
        ref={dotRef}
        style={{
          backgroundColor: '#35C8F4',
          boxShadow: '0 0 8px #35C8F4',
          transition: 'transform 90ms ease-out, background-color 105ms ease-out, box-shadow 105ms ease-out, opacity 70ms ease',
        }}
        className="absolute w-[4px] h-[4px] rounded-[0.5px]"
      />

      {/* Text / I-Beam */}
      <div ref={setGlyph('text')} style={{ opacity: 0, color: '#35C8F4' }} className="absolute inset-0 flex items-center justify-center transition-opacity duration-75">
        <svg width="18" height="22" viewBox="0 0 18 22" fill="none">
          <rect x="4" y="1" width="10" height="2.5" fill="currentColor" />
          <rect x="7.75" y="2.5" width="2.5" height="17" fill="currentColor" />
          <rect x="4" y="18.5" width="10" height="2.5" fill="currentColor" />
          <rect x="7.25" y="9.75" width="3.5" height="2.5" fill="#F2789F" />
        </svg>
      </div>

      {/* Wait / Busy */}
      <div ref={setGlyph('wait')} style={{ opacity: 0, color: '#6BB5FF' }} className="absolute inset-0 flex items-center justify-center transition-opacity duration-75">
        <svg width="16" height="16" viewBox="0 0 16 16" fill="none" className="ps-cursor-spin">
          <rect x="6.5" y="1" width="3" height="3" fill="currentColor" opacity="1" />
          <rect x="11" y="2.5" width="2.5" height="2.5" fill="currentColor" opacity="0.82" />
          <rect x="12" y="6.5" width="3" height="3" fill="currentColor" opacity="0.65" />
          <rect x="11" y="11" width="2.5" height="2.5" fill="currentColor" opacity="0.48" />
          <rect x="6.5" y="12" width="3" height="3" fill="currentColor" opacity="0.34" />
          <rect x="2.5" y="11" width="2.5" height="2.5" fill="currentColor" opacity="0.22" />
          <rect x="1" y="6.5" width="3" height="3" fill="currentColor" opacity="0.14" />
        </svg>
      </div>

      {/* Crosshair */}
      <div ref={setGlyph('crosshair')} style={{ opacity: 0, color: '#35C8F4' }} className="absolute inset-0 flex items-center justify-center transition-opacity duration-75">
        <svg width="18" height="18" viewBox="0 0 18 18" fill="none">
          <rect x="8" y="1" width="2" height="5" fill="currentColor" />
          <rect x="8" y="12" width="2" height="5" fill="currentColor" />
          <rect x="1" y="8" width="5" height="2" fill="currentColor" />
          <rect x="12" y="8" width="5" height="2" fill="currentColor" />
          <rect x="8" y="8" width="2" height="2" fill="#F2789F" />
        </svg>
      </div>

      {/* Move / Grab / Grabbing */}
      <div ref={setGlyph('move')} style={{ opacity: 0, color: '#35C8F4' }} className="absolute inset-0 flex items-center justify-center transition-opacity duration-75">
        <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
          <path d="M8 1L11 4.5H5L8 1Z" fill="currentColor" />
          <path d="M8 15L5 11.5H11L8 15Z" fill="currentColor" />
          <path d="M1 8L4.5 5V11L1 8Z" fill="currentColor" />
          <path d="M15 8L11.5 11V5L15 8Z" fill="currentColor" />
          <rect x="6.5" y="6.5" width="3" height="3" fill="currentColor" />
        </svg>
      </div>
      <div ref={setGlyph('grab')} style={{ opacity: 0, color: '#35C8F4' }} className="absolute inset-0 flex items-center justify-center transition-opacity duration-75">
        <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
          <rect x="3" y="4" width="2" height="6" fill="currentColor" />
          <rect x="6" y="2.5" width="2" height="7.5" fill="currentColor" />
          <rect x="9" y="3" width="2" height="7" fill="currentColor" />
          <rect x="12" y="5" width="2" height="5.5" fill="currentColor" />
          <rect x="3" y="9.5" width="11" height="4" rx="0.5" fill="currentColor" opacity="0.85" />
        </svg>
      </div>
      <div ref={setGlyph('grabbing')} style={{ opacity: 0, color: '#F2789F' }} className="absolute inset-0 flex items-center justify-center transition-opacity duration-75">
        <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
          <rect x="2.5" y="4" width="9" height="7.5" rx="0.5" fill="currentColor" />
          <rect x="4" y="2.5" width="6" height="2" fill="currentColor" opacity="0.8" />
        </svg>
      </div>

      {/* Resize Arrows */}
      <div ref={setGlyph('resize-ew')} style={{ opacity: 0, color: '#35C8F4' }} className="absolute inset-0 flex items-center justify-center transition-opacity duration-75">
        <svg width="18" height="12" viewBox="0 0 18 12" fill="none">
          <path d="M1 6L5 2.5V9.5L1 6Z" fill="currentColor" />
          <rect x="5" y="5" width="8" height="2" fill="currentColor" />
          <path d="M17 6L13 9.5V2.5L17 6Z" fill="currentColor" />
        </svg>
      </div>
      <div ref={setGlyph('resize-ns')} style={{ opacity: 0, color: '#35C8F4' }} className="absolute inset-0 flex items-center justify-center transition-opacity duration-75">
        <svg width="12" height="18" viewBox="0 0 12 18" fill="none">
          <path d="M6 1L9.5 5H2.5L6 1Z" fill="currentColor" />
          <rect x="5" y="5" width="2" height="8" fill="currentColor" />
          <path d="M6 17L2.5 13H9.5L6 17Z" fill="currentColor" />
        </svg>
      </div>
      <div ref={setGlyph('resize-nwse')} style={{ opacity: 0, color: '#35C8F4' }} className="absolute inset-0 flex items-center justify-center transition-opacity duration-75">
        <svg width="18" height="12" viewBox="0 0 18 12" fill="none" style={{ transform: 'rotate(45deg)' }}>
          <path d="M1 6L5 2.5V9.5L1 6Z" fill="currentColor" />
          <rect x="5" y="5" width="8" height="2" fill="currentColor" />
          <path d="M17 6L13 9.5V2.5L17 6Z" fill="currentColor" />
        </svg>
      </div>
      <div ref={setGlyph('resize-nesw')} style={{ opacity: 0, color: '#35C8F4' }} className="absolute inset-0 flex items-center justify-center transition-opacity duration-75">
        <svg width="18" height="12" viewBox="0 0 18 12" fill="none" style={{ transform: 'rotate(-45deg)' }}>
          <path d="M1 6L5 2.5V9.5L1 6Z" fill="currentColor" />
          <rect x="5" y="5" width="8" height="2" fill="currentColor" />
          <path d="M17 6L13 9.5V2.5L17 6Z" fill="currentColor" />
        </svg>
      </div>

      {/* Zoom In / Out */}
      <div ref={setGlyph('zoom-in')} style={{ opacity: 0, color: '#35C8F4' }} className="absolute inset-0 flex items-center justify-center transition-opacity duration-75">
        <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
          <rect x="5" y="1.5" width="2" height="9" fill="currentColor" />
          <rect x="1.5" y="5" width="9" height="2" fill="currentColor" />
        </svg>
      </div>
      <div ref={setGlyph('zoom-out')} style={{ opacity: 0, color: '#35C8F4' }} className="absolute inset-0 flex items-center justify-center transition-opacity duration-75">
        <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
          <rect x="1.5" y="5" width="9" height="2" fill="currentColor" />
        </svg>
      </div>

      {/* Not Allowed */}
      <div ref={setGlyph('not-allowed')} style={{ opacity: 0, color: '#F07878' }} className="absolute inset-0 flex items-center justify-center transition-opacity duration-75">
        <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
          <line x1="2.5" y1="2.5" x2="13.5" y2="13.5" stroke="currentColor" strokeWidth="2.2" />
        </svg>
      </div>

      {/* Help */}
      <div ref={setGlyph('help')} style={{ opacity: 0, color: '#6BB5FF' }} className="absolute inset-0 flex items-center justify-center transition-opacity duration-75">
        <span className="text-[13px] font-bold leading-none select-none" style={{ color: '#6BB5FF' }}>
          ?
        </span>
      </div>
    </div>
  );
};
