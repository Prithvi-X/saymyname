'use client';

import React from 'react';
import { Button } from '../ui';
import { CheckIcon, ShieldIcon } from '../icons';
import { PROGRAMME_LABELS, type CompletionReport } from './types';

export interface ProfileOverviewSectionProps {
  completionReport: CompletionReport;
  isPublished: boolean;
  isPaused: boolean;
  programmeFamily: string;
  onEditPublicCard: () => void;
}

/**
 * Pixel Signal Member Profile Overview:
 * Discovery readiness checklist, verified 18+/IITM BS cohort status, and privacy isolation guarantees.
 */
export const ProfileOverviewSection: React.FC<ProfileOverviewSectionProps> = ({
  completionReport,
  isPublished,
  isPaused,
  programmeFamily,
  onEditPublicCard,
}) => {
  return (
    <div className="rounded-[12px] border border-[#2B4266] bg-[#0D172A] divide-y divide-[#2B4266] overflow-hidden">
      <div className="grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:divide-x divide-[#2B4266]">
        <div className="p-5 sm:p-6 flex flex-col justify-between gap-5">
          <div>
            <div className="flex items-center justify-between mb-3">
              <span className="text-[11px] font-mono uppercase tracking-[0.12em] text-[#6BB5FF]">
                Profile readiness
              </span>
              <span
                data-testid="profile-readiness-pct"
                className="text-sm font-semibold text-[#F1F5FB] tabular-nums"
              >
                {completionReport.percentage}% Complete
              </span>
            </div>
            <div className="w-full h-2 rounded-[4px] bg-[#070B16] overflow-hidden mb-4 border border-[#2B4266]/60">
              <div
                className="h-full bg-[#1263CC] transition-all duration-300"
                style={{ width: `${completionReport.percentage}%` }}
              />
            </div>
            <p className="text-sm text-[#B6C3D6] leading-relaxed">
              Complete your public card and add at least one verified portrait before publishing to eligible peers.
            </p>
          </div>

          <div className="pt-4 border-t border-[#2B4266] flex flex-wrap items-center justify-between gap-3">
            <span className="text-[13px] text-[#B6C3D6]">
              Status:{' '}
              <strong className="text-[#F1F5FB]">
                {isPublished && !isPaused
                  ? 'Live in Discover'
                  : isPaused
                    ? 'Paused'
                    : 'Draft (Private)'}
              </strong>
            </span>
            <Button theme="pixel-signal" variant="secondary" size="sm" onClick={onEditPublicCard}>
              Edit Public Card
            </Button>
          </div>
        </div>

        <div className="p-5 sm:p-6 flex flex-col justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-4 text-[#6BB5FF]">
              <ShieldIcon size={16} color="#77C5A1" aria-hidden="true" />
              <span className="text-[11px] font-mono uppercase tracking-[0.12em]">
                Verified cohort status
              </span>
            </div>
            <ul className="space-y-3 text-[13px] text-[#B6C3D6]">
              <li className="flex items-start gap-2.5">
                <CheckIcon size={15} color="#77C5A1" className="shrink-0 mt-0.5" aria-hidden="true" />
                <div>
                  <strong className="text-[#F1F5FB] block">18+ Adult Boundary</strong>
                  <span className="text-xs text-[#8797B0]">
                    Verified via date of birth and manual review
                  </span>
                </div>
              </li>
              <li className="flex items-start gap-2.5">
                <CheckIcon size={15} color="#77C5A1" className="shrink-0 mt-0.5" aria-hidden="true" />
                <div>
                  <strong className="text-[#F1F5FB] block">IIT Madras BS Enrolment</strong>
                  <span className="text-xs text-[#8797B0]">
                    {PROGRAMME_LABELS[programmeFamily] || programmeFamily}
                  </span>
                </div>
              </li>
              <li className="flex items-start gap-2.5">
                <CheckIcon size={15} color="#77C5A1" className="shrink-0 mt-0.5" aria-hidden="true" />
                <div>
                  <strong className="text-[#F1F5FB] block">Student privacy isolation</strong>
                  <span className="text-xs text-[#8797B0]">
                    Roll numbers and exact DOB stay off public cards
                  </span>
                </div>
              </li>
            </ul>
          </div>

          <div className="pt-3 border-t border-[#2B4266] text-xs text-[#8797B0]">
            Independent platform. Not owned or endorsed by IIT Madras.
          </div>
        </div>
      </div>

      {/* Discovery Readiness Checklist */}
      <div className="p-5 sm:p-6">
        <div className="flex items-center justify-between gap-2 mb-4">
          <h2 className="text-base font-semibold text-[#F1F5FB]">
            Discovery Readiness Checklist
          </h2>
          <span className="text-xs font-mono text-[#B6C3D6] tabular-nums">
            {completionReport.completedCount} of {completionReport.total} complete
          </span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {completionReport.checks.map((item) => (
            <div
              key={item.key}
              className={`px-3.5 py-3 rounded-[8px] border text-[13px] flex items-center justify-between gap-3 ${
                item.done
                  ? 'bg-[#14213A] border-[#48699B] text-[#F1F5FB]'
                  : 'bg-[#070B16] border-[#2B4266] text-[#B6C3D6]'
              }`}
            >
              <span>{item.label}</span>
              {item.done ? (
                <CheckIcon size={15} color="#77C5A1" className="shrink-0" aria-hidden="true" />
              ) : (
                <span className="text-xs text-[#E6BC69] font-medium shrink-0">
                  Required
                </span>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
