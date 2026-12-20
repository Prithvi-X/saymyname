'use client';

import React, { useEffect, useRef } from 'react';
import { useAuth } from '../../../lib/auth-context';
import { useLivingField } from '../../pixel-signal/LivingFieldContext';
import { STORY_CHAPTERS } from './HomeStoryData';

export interface HomeStoryShellProps {
  children: React.ReactNode;
}

function clamp01(value: number): number {
  if (value <= 0) return 0;
  if (value >= 1) return 1;
  return value;
}

/**
 * HomeStoryShell — Continuous parallax and chapter-progress controller for `/`.
 *
 * Performance & scroll invariants:
 * - Natural browser scrolling only (zero scroll-jacking, zero nested scrollbars).
 * - Single passive scroll listener + rAF coalescing updating CSS custom properties directly.
 * - Zero React re-renders per scroll frame (chapter rail updates only on section boundary change).
 * - Locks cleanly to static transforms when Effects: Quiet or prefers-reduced-motion is active.
 */
export const HomeStoryShell: React.FC<HomeStoryShellProps> = ({ children }) => {
  const rootRef = useRef<HTMLDivElement | null>(null);
  const { lifecycleState, isLoading: authLoading } = useAuth();
  const livingField = useLivingField();
  const isQuiet =
    Boolean(livingField?.capabilities.reducedMotion) ||
    livingField?.userPref === 'quiet';

  // Active verified members belong in Discover, never stranded on the visitor landing page.
  useEffect(() => {
    if (!authLoading && lifecycleState === 'ACTIVE_MEMBER' && typeof window !== 'undefined') {
      window.location.replace('/discover');
    }
  }, [authLoading, lifecycleState]);

  useEffect(() => {
    const rootEl = rootRef.current;
    if (!rootEl) return;

    const resetVars = () => {
      rootEl.style.setProperty('--story-progress', '0');
      rootEl.style.setProperty('--story-p1', '0');
      rootEl.style.setProperty('--story-p2', '1');
      rootEl.style.setProperty('--story-p3', '0.5');
      rootEl.style.setProperty('--story-p4', '0.5');
      rootEl.style.setProperty('--story-p5', '1');
    };

    if (isQuiet) {
      resetVars();
      return;
    }

    let rafId: number | null = null;
    const sectionEls = STORY_CHAPTERS.map((ch) => document.getElementById(ch.id));

    // Smooth damped spring targets so wheel ticks turn into buttery parallax without 100% idle CPU
    const current = { global: 0, p: [0.45, 0.85, 0.5, 0.5, 0.8] };
    const target = { global: 0, p: [0.45, 0.85, 0.5, 0.5, 0.8] };

    const readTargets = () => {
      const vh = window.innerHeight || 800;
      const maxScroll = Math.max(1, document.documentElement.scrollHeight - vh);
      const y = window.scrollY || 0;
      target.global = clamp01(y / maxScroll);
      sectionEls.forEach((el, idx) => {
        if (!el) return;
        const rect = el.getBoundingClientRect();
        const span = vh + Math.max(1, rect.height);
        target.p[idx] = clamp01((vh - rect.top) / span);
      });
    };

    const applyVars = () => {
      rootEl.style.setProperty('--story-progress', current.global.toFixed(4));
      for (let i = 0; i < current.p.length; i += 1) {
        rootEl.style.setProperty(`--story-p${i + 1}`, current.p[i].toFixed(4));
      }
    };

    const tick = () => {
      rafId = null;
      const ease = 0.14;
      let moving = false;

      const dg = target.global - current.global;
      if (Math.abs(dg) > 0.0005) {
        current.global += dg * ease;
        moving = true;
      } else {
        current.global = target.global;
      }

      for (let i = 0; i < current.p.length; i += 1) {
        const dp = target.p[i] - current.p[i];
        if (Math.abs(dp) > 0.0005) {
          current.p[i] += dp * ease;
          moving = true;
        } else {
          current.p[i] = target.p[i];
        }
      }

      applyVars();
      if (moving) {
        rafId = window.requestAnimationFrame(tick);
      }
    };

    const schedule = () => {
      readTargets();
      if (rafId !== null) return;
      rafId = window.requestAnimationFrame(tick);
    };

    // Snap immediately on first mount (no startup jump)
    readTargets();
    current.global = target.global;
    for (let i = 0; i < target.p.length; i += 1) current.p[i] = target.p[i];
    applyVars();

    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule, { passive: true });

    // Smoothly reveal section content blocks as they enter the viewport (SSR stays visible)
    const revealEls = Array.from(rootEl.querySelectorAll<HTMLElement>('[data-story-reveal]'));
    const revealObserver = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            (entry.target as HTMLElement).setAttribute('data-story-reveal', 'visible');
            revealObserver.unobserve(entry.target);
          }
        }
      },
      { rootMargin: '0px 0px -8% 0px', threshold: 0.1 },
    );

    const vhInit = window.innerHeight || 800;
    revealEls.forEach((el) => {
      const rect = el.getBoundingClientRect();
      if (rect.top < vhInit * 0.92) {
        el.setAttribute('data-story-reveal', 'visible');
      } else {
        el.setAttribute('data-story-reveal', 'hidden');
        revealObserver.observe(el);
      }
    });

    return () => {
      if (rafId !== null) window.cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
      revealObserver.disconnect();
    };
  }, [isQuiet]);

  return (
    <div
      ref={rootRef}
      data-home-story-quiet={isQuiet ? 'true' : 'false'}
      className="home-story-root relative flex-1 -mt-[64px] md:-mt-[68px] bg-[#050812] text-[#F1F5FB] font-ui overflow-x-clip"
    >
      {children}
    </div>
  );
};
