'use client';

import React, { useEffect, useId, useRef } from 'react';

export interface DialogProps {
  theme?: 'legacy' | 'pixel-signal';
  isOpen: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
  maxWidth?: 'sm' | 'md' | 'lg';
}

const FOCUSABLE_SELECTOR =
  'a[href], button:not([disabled]), textarea:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])';

/**
 * SayMyName Accessible Dialog / Modal
 * Enforces Escape close, keyboard Tab focus trap, focus restoration, mobile max-height
 * containment, and zero excessive glassmorphism.
 */
export const Dialog: React.FC<DialogProps> = ({
  theme = 'legacy',
  isOpen,
  onClose,
  title,
  description,
  children,
  footer,
  maxWidth = 'md',
}) => {
  const titleId = useId();
  const descriptionId = useId();
  const panelRef = useRef<HTMLDivElement | null>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;
  const isPixelSignal = theme === 'pixel-signal';

  useEffect(() => {
    if (!isOpen) return;
    previousFocusRef.current =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;
    document.body.style.overflow = 'hidden';

    const focusTimer = window.setTimeout(() => {
      const panel = panelRef.current;
      if (!panel) return;
      const focusable = panel.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR);
      if (focusable.length > 0) {
        focusable[0].focus();
      } else {
        panel.focus();
      }
    }, 0);

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onCloseRef.current();
        return;
      }
      if (e.key === 'Tab' && panelRef.current) {
        const focusable = Array.from(
          panelRef.current.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR),
        );
        if (focusable.length === 0) {
          e.preventDefault();
          panelRef.current.focus();
          return;
        }
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.clearTimeout(focusTimer);
      document.body.style.overflow = '';
      window.removeEventListener('keydown', handleKeyDown);
      previousFocusRef.current?.focus?.();
    };
  }, [isOpen]);

  if (!isOpen) return null;

  const widthMap = {
    sm: 'max-w-md',
    md: 'max-w-lg',
    lg: 'max-w-2xl',
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
      aria-describedby={description ? descriptionId : undefined}
      data-ui-theme={theme}
    >
      {/* Solid Dim Backdrop (zero blur/glass) */}
      <div
        className={`fixed inset-0 transition-opacity duration-180 ${
          isPixelSignal ? 'bg-[#070B16]/85' : 'bg-stage/85'
        }`}
        onClick={onClose}
        aria-hidden="true"
      />

      {/* Scroll-Contained Surface Panel */}
      <div
        ref={panelRef}
        tabIndex={-1}
        className={`relative w-full ${widthMap[maxWidth]} max-h-[90dvh] rounded-[12px] p-5 sm:p-7 flex flex-col gap-4 z-10 focus:outline-none overflow-hidden ${
          isPixelSignal
            ? 'bg-[#0D172A] border border-[#48699B] shadow-2xl'
            : 'smn-dialog-surface smn-dialog-enter'
        }`}
      >
        <div className="flex items-start justify-between gap-4 shrink-0">
          <div className="min-w-0">
            <h2
              id={titleId}
              className={`text-lg sm:text-xl font-semibold tracking-tight ${
                isPixelSignal ? 'text-[#F1F5FB]' : 'text-chalk'
              }`}
            >
              {title}
            </h2>
            {description && (
              <p
                id={descriptionId}
                className={`text-sm mt-1 leading-relaxed ${
                  isPixelSignal ? 'text-[#B6C3D6]' : 'text-silver'
                }`}
              >
                {description}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close dialog"
            className={`min-w-[44px] min-h-[44px] w-11 h-11 inline-flex items-center justify-center rounded-[8px] transition-colors shrink-0 ${
              isPixelSignal
                ? 'text-[#B6C3D6] hover:text-[#F1F5FB] hover:bg-[#14213A] ps-focus-ring'
                : 'text-silver hover:text-chalk hover:bg-slate focus-visible:outline-2 focus-visible:outline-iris'
            }`}
          >
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <div
          className={`flex-1 min-h-0 overflow-y-auto pr-1 text-sm leading-relaxed ${
            isPixelSignal ? 'text-[#B6C3D6]' : 'text-silver'
          }`}
        >
          {children}
        </div>

        {footer && (
          <div
            className={`flex flex-wrap items-center justify-end gap-3 pt-4 border-t shrink-0 ${
              isPixelSignal ? 'border-[#2B4266]' : 'border-edge'
            }`}
          >
            {footer}
          </div>
        )}
      </div>
    </div>
  );
};
