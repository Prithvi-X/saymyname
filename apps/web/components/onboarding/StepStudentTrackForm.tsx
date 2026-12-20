'use client';

import React from 'react';
import {
  EVIDENCE_TYPE_OPTIONS,
  PATHWAY_OPTIONS,
  PROGRAMME_OPTIONS,
  type PathwayCode,
  type StudentEvidenceDocType,
} from '../../lib/onboarding-helpers';
import { Button } from '../ui';
import { OnboardingAlert } from './OnboardingAlert';

export interface StepStudentTrackFormProps {
  programmeFamily: string;
  pathwayCode: PathwayCode;
  evidenceType: StudentEvidenceDocType;
  evidenceFile: File | null;
  error: string | null;
  notice?: string | null;
  loading: boolean;
  canReturnToReview?: boolean;
  lockedProgrammeFamily?: string | null;
  lockedEmailDomain?: string | null;
  onProgrammeChange: (value: string) => void;
  onPathwayChange: (value: PathwayCode) => void;
  onEvidenceTypeChange: (value: StudentEvidenceDocType) => void;
  onEvidenceFileChange: (file: File | null) => void;
  onReturnToReview?: () => void;
  onSubmit: (e: React.FormEvent) => void;
}

/**
 * Step 04 — IIT Madras Non-Campus BS Track & Enrolment Verification.
 * Displays strictly the four approved Phase 1 BS programme families and optional non-gov-ID proof.
 */
export const StepStudentTrackForm: React.FC<StepStudentTrackFormProps> = ({
  programmeFamily,
  pathwayCode,
  evidenceType,
  evidenceFile,
  error,
  notice,
  loading,
  canReturnToReview = false,
  lockedProgrammeFamily = null,
  lockedEmailDomain = null,
  onProgrammeChange,
  onPathwayChange,
  onEvidenceTypeChange,
  onEvidenceFileChange,
  onReturnToReview,
  onSubmit,
}) => {
  return (
    <form onSubmit={onSubmit} className="space-y-5" noValidate>
      <div className="space-y-1.5">
        <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-[#8CE7FF]">
          Step 04 · Programme Eligibility
        </p>
        <h2 className="text-[22px] sm:text-[24px] font-display font-bold tracking-[-0.015em] text-[#F1F5FB]">
          Select your IITM BS track
        </h2>
        <p className="text-[13px] leading-relaxed text-[#B6C3D6]">
          Phase 1 is exclusively for verified adults enrolled in one of the four approved IIT
          Madras non-campus BS programme families.
        </p>
      </div>

      {error ? <OnboardingAlert variant="danger">{error}</OnboardingAlert> : null}
      {notice ? <OnboardingAlert variant="info">{notice}</OnboardingAlert> : null}

      <div className="space-y-2">
        <span className="block text-[13px] font-medium text-[#B6C3D6]">
          Approved IITM BS Programme Family
        </span>
        {lockedProgrammeFamily ? (
          <div
            data-testid="locked-programme-card"
            className="rounded-[10px] border border-[#2C6EC4]/65 bg-[#0A1430] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
          >
            <div>
              <p className="text-[14px] font-semibold text-[#F1F5FB]">
                {PROGRAMME_OPTIONS.find((o) => o.value === lockedProgrammeFamily)?.label ||
                  lockedProgrammeFamily}
              </p>
              <p className="text-[12px] text-[#8797B0] mt-0.5">
                Automatically verified from{' '}
                <span className="font-mono text-[#8CE7FF]">
                  @{lockedEmailDomain || 'study.iitm.ac.in'}
                </span>
                . Cannot be changed manually.
              </p>
            </div>
            <span className="shrink-0 inline-flex items-center self-start sm:self-center gap-1.5 px-2.5 py-1 rounded-[6px] border border-[#77C5A1]/40 bg-[#132B24] text-[#77C5A1] text-[11px] font-mono uppercase tracking-[0.08em]">
              Locked
            </span>
          </div>
        ) : (
          <div
            role="radiogroup"
            aria-label="IITM BS Programme Family"
            className="grid grid-cols-1 sm:grid-cols-2 gap-2.5"
          >
            {PROGRAMME_OPTIONS.map((option) => {
              const selected = programmeFamily === option.value;
              return (
                <button
                  key={option.value}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  onClick={() => onProgrammeChange(option.value)}
                  className={`text-left rounded-[10px] border p-3.5 min-h-[56px] transition-colors ps-focus-ring ${
                    selected
                      ? 'bg-[#0A1430] border-[#1677F2] ring-1 ring-[#5CB8FF] text-[#F1F5FB]'
                      : 'bg-[#070B16] border-[#2B4266] hover:border-[#48699B] text-[#B6C3D6]'
                  }`}
                >
                  <span className="flex items-start justify-between gap-2">
                    <span className="text-[13px] font-semibold leading-snug">{option.label}</span>
                    <span
                      aria-hidden="true"
                      className={`shrink-0 mt-0.5 w-3.5 h-3.5 rounded-full border flex items-center justify-center ${
                        selected ? 'border-[#5CB8FF] bg-[#1677F2]' : 'border-[#48699B]'
                      }`}
                    >
                      {selected ? <span className="w-1.5 h-1.5 rounded-full bg-white" /> : null}
                    </span>
                  </span>
                  <span className="block mt-1 text-[11px] text-[#8797B0]">{option.summary}</span>
                </button>
              );
            })}
          </div>
        )}
      </div>

      <div className="space-y-2">
        <span className="block text-[13px] font-medium text-[#B6C3D6]">Current Academic Level</span>
        <div role="radiogroup" aria-label="Academic level" className="grid grid-cols-1 sm:grid-cols-3 gap-2">
          {PATHWAY_OPTIONS.map((level) => {
            const selected = pathwayCode === level.value;
            return (
              <button
                key={level.value}
                type="button"
                role="radio"
                aria-checked={selected}
                onClick={() => onPathwayChange(level.value)}
                className={`min-h-[44px] px-3 rounded-[8px] border text-[12px] font-medium transition-colors ps-focus-ring ${
                  selected
                    ? 'bg-[#1263CC] border-[#5CB8FF] text-white font-semibold'
                    : 'bg-[#070B16] border-[#2B4266] hover:border-[#48699B] text-[#B6C3D6]'
                }`}
              >
                {level.label}
              </button>
            );
          })}
        </div>
      </div>

      <div className="rounded-[10px] border border-[#2B4266] bg-[#070B16]/90 p-4 space-y-3">
        <div>
          <p className="text-[13px] font-medium text-[#F1F5FB]">
            Enrolment Verification Evidence (Optional)
          </p>
          <p className="text-[11px] leading-relaxed text-[#8797B0] mt-0.5">
            Attach a non-government-ID academic document if needed (enrolment letter, portal
            screenshot, or term receipt). Never upload Aadhaar, PAN, passport, or driver&apos;s
            licence documents.
          </p>
        </div>

        <div className="flex flex-col gap-1.5">
          <label htmlFor="evidence-doc-type" className="text-[12px] font-medium text-[#B6C3D6]">
            Verification Evidence Method
          </label>
          <select
            id="evidence-doc-type"
            value={evidenceType}
            onChange={(e) => {
              const next = e.target.value as StudentEvidenceDocType;
              onEvidenceTypeChange(next);
              if (next === 'none') {
                onEvidenceFileChange(null);
              }
            }}
            className="w-full min-h-[44px] h-[44px] rounded-[8px] border border-[#6489C4] bg-[#070B16] px-3 text-[13px] text-[#F1F5FB] ps-focus-ring"
          >
            {EVIDENCE_TYPE_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>

        {evidenceType !== 'none' ? (
          <div className="flex flex-col gap-1.5">
            <label htmlFor="evidence-doc-file" className="text-[12px] font-medium text-[#B6C3D6]">
              Upload Document (PDF, JPG, PNG, WebP · Max 10 MB)
            </label>
            <input
              id="evidence-doc-file"
              type="file"
              accept=".pdf,image/jpeg,image/png,image/webp"
              onChange={(e) => onEvidenceFileChange(e.target.files?.[0] || null)}
              className="w-full min-h-[44px] text-[12px] text-[#B6C3D6] file:mr-2.5 file:h-9 file:px-3 file:rounded-[6px] file:border file:border-[#48699B] file:bg-[#14213A] file:text-[12px] file:font-medium file:text-[#F1F5FB] hover:file:bg-[#1D2E50] file:cursor-pointer"
            />
            {evidenceFile ? (
              <p className="text-[12px] text-[#8CE7FF] font-mono truncate">
                Attached: {evidenceFile.name}
              </p>
            ) : null}
          </div>
        ) : null}
      </div>

      <div className="flex flex-col sm:flex-row gap-3">
        <Button
          theme="pixel-signal"
          type="submit"
          variant="primary"
          size="lg"
          className="w-full sm:flex-1"
          isLoading={loading}
        >
          Submit Verification Details
        </Button>
        {canReturnToReview && onReturnToReview ? (
          <Button
            theme="pixel-signal"
            type="button"
            variant="secondary"
            size="lg"
            disabled={loading}
            onClick={onReturnToReview}
            className="w-full sm:w-auto"
          >
            Back to Status
          </Button>
        ) : null}
      </div>
    </form>
  );
};
