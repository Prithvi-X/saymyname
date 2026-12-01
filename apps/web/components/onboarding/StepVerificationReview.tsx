'use client';

import React from 'react';
import { AccountLifecycleState } from '@saymyname/contracts';
import type { VerificationCaseSummary } from '../../lib/api';
import { Badge, Button } from '../ui';
import { OnboardingAlert } from './OnboardingAlert';

export interface StepVerificationReviewProps {
  lifecycleState: AccountLifecycleState;
  verificationSummary: { ageStatus: string; studentStatus: string } | null;
  verificationCases: VerificationCaseSummary[];
  error: string | null;
  notice?: string | null;
  loading: boolean;
  onRefresh: () => void;
  onResubmit: () => void;
}

/**
 * Step 04B — Manual Enrolment Review / Needs Info / Eligibility Denied State.
 * Distinguishes institutional email confirmation from enrolment eligibility verification.
 */
export const StepVerificationReview: React.FC<StepVerificationReviewProps> = ({
  lifecycleState,
  verificationSummary,
  verificationCases,
  error,
  notice,
  loading,
  onRefresh,
  onResubmit,
}) => {
  const isRejected = lifecycleState === AccountLifecycleState.VERIFICATION_REJECTED;
  const needsInfo = lifecycleState === AccountLifecycleState.VERIFICATION_NEEDS_INFORMATION;

  return (
    <div className="space-y-5">
      <div className="space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-[#8CE7FF]">
            Step 04 · Verification Status
          </p>
          <Badge theme="pixel-signal" variant={isRejected ? 'danger' : 'warning'} size="sm">
            {isRejected ? 'Not Eligible' : needsInfo ? 'Needs Information' : 'Pending Review'}
          </Badge>
        </div>
        <h2 className="text-[22px] sm:text-[24px] font-display font-bold tracking-[-0.015em] text-[#F1F5FB]">
          {isRejected
            ? 'Verification Not Approved'
            : needsInfo
              ? 'Additional Verification Details Required'
              : 'Enrolment Under Review'}
        </h2>
        <p className="text-[13px] leading-relaxed text-[#B6C3D6]">
          {isRejected
            ? 'Your submission could not be verified for Phase 1 IITM non-campus BS eligibility. Dating features remain unavailable.'
            : needsInfo
              ? 'A reviewer needs updated BS enrolment details or a clearer document before discovery can unlock.'
              : 'Your institutional email is confirmed, and your IITM BS enrolment check is queued for review. Discovery opens once both age and student status are approved.'}
        </p>
      </div>

      {error ? <OnboardingAlert variant="danger">{error}</OnboardingAlert> : null}
      {notice ? <OnboardingAlert variant="info">{notice}</OnboardingAlert> : null}

      <div className="rounded-[10px] border border-[#2B4266] bg-[#070B16] p-4 space-y-2.5 text-[13px]">
        <div className="flex items-center justify-between gap-3">
          <span className="text-[#8797B0]">Age 18+ Status</span>
          <span className="font-mono text-[12px] text-[#F1F5FB]">
            {verificationSummary?.ageStatus || 'PENDING'}
          </span>
        </div>
        <div className="flex items-center justify-between gap-3 pt-2 border-t border-[#2B4266]/60">
          <span className="text-[#8797B0]">Student Enrolment Status</span>
          <span className="font-mono text-[12px] text-[#F1F5FB]">
            {verificationSummary?.studentStatus || 'PENDING'}
          </span>
        </div>
      </div>

      {verificationCases.length > 0 ? (
        <div className="space-y-2">
          <h3 className="text-[12px] font-mono uppercase tracking-[0.12em] text-[#8797B0]">
            Verification Case Log
          </h3>
          <div className="space-y-2">
            {verificationCases.map((vc) => (
              <div
                key={vc.id}
                className="rounded-[8px] border border-[#2B4266] bg-[#0A1430]/75 px-3.5 py-2.5 text-[12px]"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-medium text-[#F1F5FB]">
                    {vc.checkType} · {vc.providerCode}
                  </span>
                  <span className="font-mono text-[#8CE7FF]">{vc.status}</span>
                </div>
                {vc.rejectionReason ? (
                  <p className="mt-1.5 text-[#F07878]">{vc.rejectionReason}</p>
                ) : null}
              </div>
            ))}
          </div>
        </div>
      ) : null}

      <div className="flex flex-col sm:flex-row gap-3 pt-1">
        <Button
          theme="pixel-signal"
          type="button"
          variant="primary"
          size="md"
          isLoading={loading}
          onClick={onRefresh}
          className="w-full sm:flex-1"
        >
          Refresh Status
        </Button>
        {needsInfo ? (
          <Button
            theme="pixel-signal"
            type="button"
            variant="secondary"
            size="md"
            disabled={loading}
            onClick={onResubmit}
            className="w-full sm:flex-1"
          >
            Resubmit Details
          </Button>
        ) : null}
      </div>
    </div>
  );
};
