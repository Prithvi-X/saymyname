'use client';

import React from 'react';
import Link from 'next/link';
import { Badge } from '../ui';
import { PROGRAMME_OPTIONS } from '../../lib/onboarding-helpers';

export interface IdentityRecognitionCardProps {
  email?: string | null;
  programmeFamily?: string | null;
  admissionYear?: number | null;
  entryTerm?: string | null;
  ageStatus?: string | null;
  dobSource?: string | null;
  dobPermissionStatus?: string | null;
  credentialSource?: string | null;
  compact?: boolean;
}

function formatAgeStatusLabel(
  ageStatus?: string | null,
  dobSource?: string | null,
  dobPermissionStatus?: string | null,
): string {
  if (ageStatus === 'approved') {
    return dobSource === 'GOOGLE_PROFILE_BIRTHDAY'
      ? 'Verified 18+ from Google profile birthday'
      : '18+ confirmed (verify via Google later for badge)';
  }
  if (ageStatus === 'rejected') {
    return 'Not eligible (under 18)';
  }
  if (ageStatus === 'pending' || ageStatus === 'in_review') {
    return 'Age check under review';
  }
  if (dobPermissionStatus === 'denied') {
    return 'Birthday permission declined — manual DOB needed';
  }
  if (
    dobPermissionStatus === 'partial' ||
    dobPermissionStatus === 'unavailable' ||
    dobPermissionStatus === 'conflicting' ||
    dobPermissionStatus === 'invalid' ||
    dobPermissionStatus === 'wrong_source'
  ) {
    return 'Complete Google birthday unavailable — manual DOB needed';
  }
  return 'Date of birth needed below';
}

/**
 * Compact Smart Identity recognition summary rendered on /onboarding.
 * Shows verified institutional email, auto-detected BS programme, optional entry cohort,
 * and 18+ age status — strictly excluding numeric student sequence numbers and exact DOB.
 */
export const IdentityRecognitionCard: React.FC<IdentityRecognitionCardProps> = ({
  email,
  programmeFamily,
  admissionYear,
  entryTerm,
  ageStatus,
  dobSource,
  dobPermissionStatus,
  credentialSource,
  compact = false,
}) => {
  const programmeLabel =
    PROGRAMME_OPTIONS.find((opt) => opt.value === programmeFamily)?.label ||
    (programmeFamily ? programmeFamily : 'Manual track selection required');

  const cohortText =
    admissionYear && entryTerm
      ? `${entryTerm} ${admissionYear}`
      : admissionYear
        ? String(admissionYear)
        : null;

  const isCredentialAutoVerified = credentialSource === 'IITM_ISSUED_STUDENT_EMAIL';

  return (
    <section
      aria-label="Recognised IITM institutional identity"
      data-testid="identity-recognition-card"
      className={`rounded-[10px] border border-[#2C6EC4]/55 bg-[#0A1430]/85 ${
        compact ? 'p-4 mb-5' : 'p-4 sm:p-5 mb-5'
      } space-y-3`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#8CE7FF]">
            IITM Google Identity
          </p>
          <h3 className="text-[16px] sm:text-[17px] font-display font-bold text-[#F1F5FB] mt-0.5">
            Your IITM identity is recognised.
          </h3>
        </div>
        <Badge
          theme="pixel-signal"
          variant={isCredentialAutoVerified ? 'verified' : 'accent'}
          size="sm"
        >
          {isCredentialAutoVerified ? 'IITM Credential Verified' : 'Email Verified'}
        </Badge>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-[12.5px]">
        {email ? (
          <div className="rounded-[8px] border border-[#2B4266]/80 bg-[#070B16]/85 px-3 py-2.5 min-w-0">
            <span className="block font-mono text-[10px] uppercase tracking-[0.12em] text-[#8797B0]">
              Verified Institutional Email
            </span>
            <span className="block text-[#F1F5FB] font-medium mt-0.5 truncate" title={email}>
              {email}
            </span>
          </div>
        ) : null}

        <div className="rounded-[8px] border border-[#2B4266]/80 bg-[#070B16]/85 px-3 py-2.5 min-w-0">
          <span className="block font-mono text-[10px] uppercase tracking-[0.12em] text-[#8797B0]">
            Detected Programme
          </span>
          <span className="block text-[#F1F5FB] font-medium mt-0.5">{programmeLabel}</span>
          {programmeFamily ? (
            <Link
              href="/support?topic=programme-mapping"
              className="inline-block mt-1 text-[11px] text-[#6BB5FF] hover:text-[#8CE7FF] underline ps-focus-ring rounded-[3px]"
            >
              Report incorrect mapping
            </Link>
          ) : null}
        </div>

        {cohortText ? (
          <div className="rounded-[8px] border border-[#2B4266]/80 bg-[#070B16]/85 px-3 py-2.5 min-w-0">
            <span className="block font-mono text-[10px] uppercase tracking-[0.12em] text-[#8797B0]">
              Admission Entry Cohort
            </span>
            <span className="block text-[#F1F5FB] font-medium mt-0.5">{cohortText}</span>
          </div>
        ) : null}

        <div className="rounded-[8px] border border-[#2B4266]/80 bg-[#070B16]/85 px-3 py-2.5 min-w-0">
          <span className="block font-mono text-[10px] uppercase tracking-[0.12em] text-[#8797B0]">
            Age 18+ Verification
          </span>
          <span
            className={`block font-medium mt-0.5 ${
              ageStatus === 'approved'
                ? 'text-[#77C5A1]'
                : ageStatus === 'rejected'
                  ? 'text-[#F07878]'
                  : 'text-[#F1F5FB]'
            }`}
          >
            {formatAgeStatusLabel(ageStatus, dobSource, dobPermissionStatus)}
          </span>
        </div>
      </div>
    </section>
  );
};
