'use client';

import React from 'react';

export interface SegmentedOption<T extends string> {
  value: T;
  label: string;
}

export interface SegmentedControlProps<T extends string> {
  options: readonly SegmentedOption<T>[];
  value: T | T[];
  onChange: (next: T) => void;
  multiple?: boolean;
  ariaLabel?: string;
  className?: string;
}

/**
 * Soft tonal SegmentedControl for single or multi-select member controls.
 * Replaces harsh bordered pill grids.
 */
export function SegmentedControl<T extends string>({
  options,
  value,
  onChange,
  multiple = false,
  ariaLabel,
  className = '',
}: SegmentedControlProps<T>) {
  const isSelected = (optValue: T) =>
    Array.isArray(value) ? value.includes(optValue) : value === optValue;

  return (
    <div
      role={multiple ? 'group' : 'radiogroup'}
      aria-label={ariaLabel}
      className={`inline-flex flex-wrap gap-1 p-1 rounded-[10px] bg-[#0E1116] border border-white/[0.07] ${className}`}
    >
      {options.map((opt) => {
        const active = isSelected(opt.value);
        return (
          <button
            key={opt.value}
            type="button"
            role={multiple ? undefined : 'radio'}
            aria-checked={multiple ? undefined : active}
            aria-pressed={multiple ? active : undefined}
            onClick={() => onChange(opt.value)}
            className={`min-h-[38px] px-3.5 rounded-[8px] text-[13px] font-medium transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#2F7CF6] ${
              active
                ? 'bg-[#181C24] text-[#F0F1EE] shadow-[0_1px_2px_rgba(0,0,0,0.35)]'
                : 'text-[#A6B0BC] hover:text-[#F0F1EE]'
            }`}
          >
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}

export default SegmentedControl;
