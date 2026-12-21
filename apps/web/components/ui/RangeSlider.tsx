'use client';

import React from 'react';

export interface RangeSliderProps {
  min: number;
  max: number;
  valueMin: number;
  valueMax: number;
  step?: number;
  onChange: (nextMin: number, nextMax: number) => void;
  label?: string;
  formatValue?: (val: number) => string;
  minGap?: number;
}

/**
 * Custom dark dual-handle RangeSlider (member-ui-contract.md §3).
 * Eliminates ugly native browser number input spinner arrows.
 */
export const RangeSlider: React.FC<RangeSliderProps> = ({
  min,
  max,
  valueMin,
  valueMax,
  step = 1,
  onChange,
  label = 'Range',
  formatValue = (v) => String(v),
  minGap = 1,
}) => {
  const clampedMin = Math.max(min, Math.min(valueMin, max - minGap));
  const clampedMax = Math.min(max, Math.max(valueMax, clampedMin + minGap));
  const leftPct = ((clampedMin - min) / (max - min)) * 100;
  const rightPct = ((clampedMax - min) / (max - min)) * 100;

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between text-[13px]">
        <span className="font-medium text-[#A6B0BC]">{label}</span>
        <span className="font-semibold text-[#F0F1EE] tabular-nums">
          {formatValue(clampedMin)} – {formatValue(clampedMax)}
        </span>
      </div>

      <div className="relative h-6 flex items-center">
        <div className="w-full h-1.5 rounded-full bg-white/[0.1] overflow-hidden">
          <div
            className="h-full bg-[#2F7CF6] rounded-full absolute top-1/2 -translate-y-1/2"
            style={{
              left: `${leftPct}%`,
              width: `${Math.max(0, rightPct - leftPct)}%`,
            }}
          />
        </div>

        <input
          type="range"
          min={min}
          max={max}
          step={step}
          value={clampedMin}
          aria-label={`Minimum ${label}`}
          onChange={(e) => {
            const next = Number(e.target.value);
            onChange(Math.min(next, clampedMax - minGap), clampedMax);
          }}
          className="smn-range-thumb absolute inset-0 w-full h-full appearance-none bg-transparent pointer-events-none focus:outline-none"
        />

        <input
          type="range"
          min={min}
          max={max}
          step={step}
          value={clampedMax}
          aria-label={`Maximum ${label}`}
          onChange={(e) => {
            const next = Number(e.target.value);
            onChange(clampedMin, Math.max(next, clampedMin + minGap));
          }}
          className="smn-range-thumb absolute inset-0 w-full h-full appearance-none bg-transparent pointer-events-none focus:outline-none"
        />
      </div>

      <div className="flex justify-between text-[11px] text-[#6F7A87] tabular-nums">
        <span>{formatValue(min)}</span>
        <span>{formatValue(max)}</span>
      </div>
    </div>
  );
};

export default RangeSlider;
