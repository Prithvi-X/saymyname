'use client';

import React from 'react';
import { type CompletionReport } from './types';

export interface ProfileOverviewSectionProps {
  completionReport: CompletionReport;
  isPublished: boolean;
  isPaused: boolean;
  programmeFamily: string;
  onEditPublicCard: () => void;
}

/**
 * Compact horizontal Profile Readiness banner (member-ui-contract.md §4).
 * Renders ONLY when profile completion < 100%; hides completely once complete.
 * Zero spec-sheet jargon (verification summary lives strictly in Account tab).
 */
export const ProfileOverviewSection: React.FC<ProfileOverviewSectionProps> = ({
  completionReport,
}) => {
  if (completionReport.percentage >= 100) return null;

  const missingLabels = completionReport.checks
    .filter((c) => !c.done)
    .map((c) => c.label.toLowerCase());

  const summary =
    missingLabels.length > 0
      ? `Next: ${missingLabels.slice(0, 2).join(' · ')}${missingLabels.length > 2 ? ` (+${missingLabels.length - 2} more)` : ''}`
      : 'Almost ready';

  return (
    <div
      data-testid="profile-readiness-banner"
      className="rounded-[12px] border border-white/[0.07] bg-[#12151B] px-4 py-3.5 flex flex-col gap-2.5"
    >
      <div className="flex items-center justify-between gap-3 text-[13px]">
        <span className="font-medium text-[#F0F1EE]">
          Profile{' '}
          <span data-testid="profile-readiness-pct" className="tabular-nums font-semibold">
            {completionReport.percentage}%
          </span>{' '}
          complete
        </span>
        <span className="text-[12px] text-[#A6B0BC] truncate">{summary}</span>
      </div>
      <div className="w-full h-1.5 rounded-full bg-white/[0.08] overflow-hidden">
        <div
          className="h-full bg-[#2F7CF6] rounded-full transition-all duration-300"
          style={{ width: `${completionReport.percentage}%` }}
        />
      </div>
    </div>
  );
};
