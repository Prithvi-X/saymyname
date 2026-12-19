import React from 'react';
import { SMART_GOOGLE_STEP_META, STEP_META } from '../../lib/onboarding-helpers';

export interface OnboardingProgressProps {
  currentStepIndex: number;
  mode?: 'standard' | 'smart-google';
}

/**
 * OnboardingProgress — Single-row horizontal step indicator.
 * Renders streamlined 3-step IITM Google flow or full 5-step email/password flow.
 */
export const OnboardingProgress: React.FC<OnboardingProgressProps> = ({
  currentStepIndex,
  mode = 'standard',
}) => {
  const steps = mode === 'smart-google' ? SMART_GOOGLE_STEP_META : STEP_META;
  const gridColsClass = mode === 'smart-google' ? 'grid-cols-3' : 'grid-cols-5';
  const clampedIndex = Math.min(Math.max(currentStepIndex, 0), steps.length - 1);

  return (
    <nav aria-label="Onboarding steps" className="w-full">
      <div className="flex items-center justify-between mb-2.5 text-[12px]">
        <span className="font-mono uppercase tracking-[0.14em] text-[#8CE7FF]">
          Step {String(clampedIndex + 1).padStart(2, '0')} of{' '}
          {String(steps.length).padStart(2, '0')}
        </span>
        <span className="text-[#B6C3D6] font-medium">
          {steps[clampedIndex]?.label || steps[0].label}
        </span>
      </div>

      <ol className={`grid ${gridColsClass} gap-1.5 sm:gap-2.5 w-full`}>
        {steps.map((step) => {
          const isCompleted = step.index < clampedIndex;
          const isActive = step.index === clampedIndex;

          return (
            <li
              key={step.num}
              aria-current={isActive ? 'step' : undefined}
              className="min-w-0 flex flex-col gap-1.5"
            >
              <div
                className={`h-1.5 w-full rounded-full transition-colors ${
                  isCompleted
                    ? 'bg-[#77C5A1]'
                    : isActive
                      ? 'bg-[#1677F2]'
                      : 'bg-[#1D2D4C]'
                }`}
              />
              <div className="flex items-center gap-1 min-w-0">
                {isCompleted ? (
                  <span
                    aria-hidden="true"
                    className="shrink-0 inline-flex items-center justify-center w-3.5 h-3.5 rounded-full bg-[#132B24] text-[#77C5A1]"
                  >
                    <svg width="9" height="9" viewBox="0 0 12 12" fill="none">
                      <path
                        d="M2.25 6.25L4.75 8.75L9.75 3.25"
                        stroke="currentColor"
                        strokeWidth="1.8"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                  </span>
                ) : (
                  <span
                    className={`shrink-0 font-mono text-[10px] ${
                      isActive ? 'text-[#8CE7FF] font-semibold' : 'text-[#8797B0]'
                    }`}
                  >
                    {step.num}
                  </span>
                )}
                <span
                  className={`truncate text-[11px] sm:text-[12px] ${
                    isActive
                      ? 'text-[#F1F5FB] font-semibold'
                      : isCompleted
                        ? 'text-[#B6C3D6] font-medium'
                        : 'text-[#8797B0]'
                  }`}
                >
                  <span className="sm:hidden">{step.shortLabel}</span>
                  <span className="hidden sm:inline">{step.label}</span>
                </span>
              </div>
            </li>
          );
        })}
      </ol>
    </nav>
  );
};
