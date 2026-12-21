'use client';

import React, { useEffect, useId, useRef } from 'react';

export interface ModalSheetProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
  maxWidth?: 'sm' | 'md' | 'lg' | 'xl';
  noBodyPadding?: boolean;
}

const FOCUSABLE_SELECTOR =
  'a[href], button:not([disabled]), textarea:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])';

/**
 * Universal ModalSheet (member-ui-contract.md §3).
 * - Centered dialog on desktop (default max-w-[520px]), bottom sheet on mobile.
 * - Single top-right × close icon — never renders a duplicate bottom Close button.
 */
export const ModalSheet: React.FC<ModalSheetProps> = ({
  isOpen,
  onClose,
  title,
  description,
  children,
  footer,
  maxWidth = 'md',
  noBodyPadding = false,
}) => {
  const titleId = useId();
  const descriptionId = useId();
  const panelRef = useRef<HTMLDivElement | null>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    if (!isOpen) return;
    previousFocusRef.current =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;
    document.body.style.overflow = 'hidden';

    const timer = window.setTimeout(() => {
      const panel = panelRef.current;
      if (!panel) return;
      const focusable = panel.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR);
      if (focusable.length > 0) focusable[0].focus();
      else panel.focus();
    }, 0);

    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onCloseRef.current();
        return;
      }
      if (e.key === 'Tab' && panelRef.current) {
        const focusable = Array.from(
          panelRef.current.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR),
        );
        if (focusable.length === 0) return;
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

    window.addEventListener('keydown', handleKey);
    return () => {
      window.clearTimeout(timer);
      document.body.style.overflow = '';
      window.removeEventListener('keydown', handleKey);
      previousFocusRef.current?.focus?.();
    };
  }, [isOpen]);

  if (!isOpen) return null;

  const widthMap = {
    sm: 'sm:max-w-[420px]',
    md: 'sm:max-w-[520px]',
    lg: 'sm:max-w-[680px]',
    xl: 'sm:max-w-[820px]',
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
      aria-describedby={description ? descriptionId : undefined}
    >
      <div
        className="fixed inset-0 bg-[#0B0D10]/80 backdrop-blur-[2px]"
        onClick={onClose}
        aria-hidden="true"
      />
      <div
        ref={panelRef}
        tabIndex={-1}
        className={`relative z-10 w-full ${widthMap[maxWidth]} max-h-[90dvh] rounded-t-[20px] sm:rounded-[16px] bg-[#12151B] border border-white/[0.08] shadow-[0_24px_70px_rgba(0,0,0,0.6)] flex flex-col overflow-hidden focus:outline-none`}
      >
        <div className="sm:hidden flex justify-center pt-2.5 pb-1 shrink-0" aria-hidden="true">
          <span className="w-9 h-1 rounded-full bg-white/15" />
        </div>

        <div className="px-5 py-3.5 flex items-start justify-between gap-3 border-b border-white/[0.07] shrink-0">
          <div className="min-w-0">
            <h2 id={titleId} className="text-[16px] font-semibold text-[#F0F1EE] tracking-[-0.01em] truncate">
              {title}
            </h2>
            {description && (
              <p id={descriptionId} className="text-[12.5px] text-[#A6B0BC] mt-0.5 leading-snug">
                {description}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="shrink-0 w-9 h-9 -mr-1 rounded-[8px] flex items-center justify-center text-[#A6B0BC] hover:text-[#F0F1EE] hover:bg-white/[0.06] transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#2F7CF6]"
          >
            <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M18 6 6 18" />
              <path d="m6 6 12 12" />
            </svg>
          </button>
        </div>

        <div className={`flex-1 overflow-y-auto ${noBodyPadding ? '' : 'p-5'}`}>
          {children}
        </div>

        {footer && (
          <div className="px-5 py-3.5 border-t border-white/[0.07] bg-[#0E1116]/60 shrink-0 pb-[max(0.875rem,env(safe-area-inset-bottom))]">
            {footer}
          </div>
        )}
      </div>
    </div>
  );
};

export default ModalSheet;
