'use client';

import React, { useEffect, useRef } from 'react';

const ACTION_TARGET_SELECTOR = 'a, button, [role="button"], [role="tab"], summary';
const INPUT_TARGET_SELECTOR = 'input, textarea, select, [contenteditable="true"]';

export interface PixelCursorReticleProps {
  enabled: boolean;
}

/**
 * PixelCursorReticle — Lightweight hollow square Pixel Signal follower.
 *
 * - Keeps the native OS arrow cursor visible at all times (`cursor: none` is never used).
 * - Public & auth routes only (suppressed inside `member-quiet`, `static`, touch, and `quiet`).
 * - Open canvas: crisp 10px cyan square (#35C8F4).
 * - Links / buttons: expands gently to 18px and shifts to Signal Rose (#F2789F).
 * - Text inputs: fades out so I-beam selection and typing stay unobstructed.
 * - Zero React state updates during pointer movement; all animation runs in one coalesced rAF.
 */
export const PixelCursorReticle: React.FC<PixelCursorReticleProps> = ({ enabled }) => {
  const reticleRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!enabled || typeof window === 'undefined') return;
    const el = reticleRef.current;
    if (!el) return;

    let rafId: number | null = null;
    let visible = false;
    let pressed = false;
    let hoverState: 'idle' | 'action' | 'input' = 'idle';
    let targetX = -100;
    let targetY = -100;
    let curX = -100;
    let curY = -100;

    const applyVisuals = () => {
      if (!visible || hoverState === 'input') {
        el.style.opacity = '0';
      } else {
        el.style.opacity = hoverState === 'action' ? '0.92' : '0.72';
      }

      const size = hoverState === 'action' ? 18 : 10;
      const scale = pressed ? 0.72 : 1;
      const half = size / 2;
      el.style.width = `${size}px`;
      el.style.height = `${size}px`;
      el.style.borderColor = hoverState === 'action' ? '#F2789F' : '#35C8F4';
      el.style.transform = `translate3d(${(curX - half).toFixed(1)}px, ${(curY - half).toFixed(1)}px, 0) scale(${scale})`;
      el.dataset.state = hoverState;
    };

    const tick = () => {
      rafId = null;
      const dx = targetX - curX;
      const dy = targetY - curY;
      curX += dx * 0.28;
      curY += dy * 0.28;
      if (Math.abs(dx) < 0.4 && Math.abs(dy) < 0.4) {
        curX = targetX;
        curY = targetY;
      } else {
        rafId = requestAnimationFrame(tick);
      }
      applyVisuals();
    };

    const schedule = () => {
      if (rafId !== null) return;
      rafId = requestAnimationFrame(tick);
    };

    const handleMove = (e: PointerEvent) => {
      if (e.pointerType && e.pointerType !== 'mouse' && e.pointerType !== 'pen') return;
      if (!visible) {
        curX = e.clientX;
        curY = e.clientY;
        visible = true;
      }
      targetX = e.clientX;
      targetY = e.clientY;

      const t = e.target as Element | null;
      if (t && typeof t.closest === 'function') {
        if (t.closest(INPUT_TARGET_SELECTOR)) {
          hoverState = 'input';
        } else if (t.closest(ACTION_TARGET_SELECTOR)) {
          hoverState = 'action';
        } else {
          hoverState = 'idle';
        }
      } else {
        hoverState = 'idle';
      }
      schedule();
    };

    const handleDown = () => {
      pressed = true;
      applyVisuals();
    };

    const handleUp = () => {
      pressed = false;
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
      if (rafId !== null) cancelAnimationFrame(rafId);
      window.removeEventListener('pointermove', handleMove);
      window.removeEventListener('pointerdown', handleDown);
      window.removeEventListener('pointerup', handleUp);
      window.removeEventListener('pointerleave', handleLeave);
    };
  }, [enabled]);

  if (!enabled) return null;

  return (
    <div
      ref={reticleRef}
      aria-hidden="true"
      data-ps-reticle="true"
      data-state="idle"
      style={{
        width: '10px',
        height: '10px',
        opacity: 0,
        borderColor: '#35C8F4',
        transform: 'translate3d(-100px, -100px, 0)',
        transition:
          'opacity 120ms ease, width 140ms ease, height 140ms ease, border-color 140ms ease',
      }}
      className="pointer-events-none select-none fixed top-0 left-0 z-[90] border-[1.5px] rounded-[2px] shadow-[0_0_8px_rgba(53,200,244,0.28)]"
    />
  );
};
