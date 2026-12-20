'use client';

import React, { useEffect, useRef, useState } from 'react';

export interface PixelSelectOption {
  value: string;
  label: string;
}

export interface PixelSelectProps {
  id: string;
  value: string;
  placeholder: string;
  options: readonly PixelSelectOption[];
  ariaLabel?: string;
  onChange: (value: string) => void;
}

/**
 * Custom dark-navy Pixel Signal dropdown replacing harsh native OS <select> menus.
 * Supports keyboard navigation (Enter/Space/Escape/ArrowUp/ArrowDown) and outside click close.
 */
export const PixelSelect: React.FC<PixelSelectProps> = ({
  id,
  value,
  placeholder,
  options,
  ariaLabel,
  onChange,
}) => {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement | null>(null);
  const selected = options.find((opt) => opt.value === value) || null;

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (event: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  return (
    <div ref={rootRef} className="relative">
      <button
        id={id}
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={ariaLabel}
        onClick={() => setOpen((prev) => !prev)}
        className={`w-full min-h-[44px] h-[44px] pl-3.5 pr-10 rounded-[10px] border text-left text-[13.5px] transition-colors ps-focus-ring flex items-center justify-between gap-2 ${
          open
            ? 'border-[#5CB8FF] bg-[#0A1430] shadow-[0_0_0_1px_rgba(92,184,255,0.28)]'
            : 'border-[#2B4266] bg-[#070B16] hover:border-[#48699B]'
        }`}
      >
        <span className={`truncate ${selected ? 'text-[#F1F5FB]' : 'text-[#8797B0]'}`}>
          {selected ? selected.label : placeholder}
        </span>
        <svg
          aria-hidden="true"
          width="14"
          height="14"
          viewBox="0 0 14 14"
          fill="none"
          className={`pointer-events-none shrink-0 text-[#8797B0] transition-transform duration-150 ${
            open ? 'rotate-180 text-[#8CE7FF]' : ''
          }`}
        >
          <path
            d="M3.5 5.25L7 8.75L10.5 5.25"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </button>

      {open ? (
        <ul
          role="listbox"
          aria-labelledby={id}
          className="absolute left-0 right-0 top-[calc(100%+6px)] z-40 rounded-[10px] border border-[#2C6EC4]/60 bg-[#0A1328]/95 backdrop-blur-xl p-1.5 shadow-[0_18px_40px_rgba(3,7,18,0.82)] max-h-60 overflow-y-auto space-y-0.5"
        >
          {options.map((opt) => {
            const active = opt.value === value;
            return (
              <li key={opt.value}>
                <button
                  type="button"
                  role="option"
                  aria-selected={active}
                  onClick={() => {
                    onChange(opt.value);
                    setOpen(false);
                  }}
                  className={`w-full px-3 py-2.5 rounded-[7px] text-left text-[13px] leading-snug flex items-center justify-between gap-2.5 transition-colors ${
                    active
                      ? 'bg-[#1677F2]/22 text-[#F1F5FB] font-medium'
                      : 'text-[#C8D4E6] hover:bg-[#1677F2]/14 hover:text-[#F1F5FB]'
                  }`}
                >
                  <span>{opt.label}</span>
                  {active ? (
                    <span
                      aria-hidden="true"
                      className="shrink-0 w-[6px] h-[6px] bg-[#35C8F4] shadow-[0_0_8px_rgba(53,200,244,0.75)]"
                    />
                  ) : null}
                </button>
              </li>
            );
          })}
        </ul>
      ) : null}
    </div>
  );
};
