'use client';

import React from 'react';
import { Button, Input } from '../ui';
import { OnboardingAlert } from './OnboardingAlert';

export interface StepAgeFormProps {
  dateOfBirth: string;
  error: string | null;
  notice?: string | null;
  loading: boolean;
  googleBirthdayFallbackMessage?: string | null;
  canRetryGoogleBirthday?: boolean;
  googleRetryLoading?: boolean;
  onRetryGoogleBirthday?: () => void;
  onDateOfBirthChange: (value: string) => void;
  onSubmit: (e: React.FormEvent) => void;
}

/**
 * Step 03 — Age 18+ Verification.
 * Exact date of birth is server-checked strictly and never exposed publicly on member profiles.
 */
export const StepAgeForm: React.FC<StepAgeFormProps> = ({
  dateOfBirth,
  error,
  notice,
  loading,
  googleBirthdayFallbackMessage,
  canRetryGoogleBirthday = false,
  googleRetryLoading = false,
  onRetryGoogleBirthday,
  onDateOfBirthChange,
  onSubmit,
}) => {
  return (
    <form onSubmit={onSubmit} className="space-y-5" noValidate>
      <div className="space-y-1.5">
        <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-[#8CE7FF]">
          Age Eligibility Gate
        </p>
        <h2 className="text-[22px] sm:text-[24px] font-display font-bold tracking-[-0.015em] text-[#F1F5FB]">
          Confirm you are 18 or older
        </h2>
        <p className="text-[13px] leading-relaxed text-[#B6C3D6]">
          SayMyName is strictly restricted to verified adults (18+). Your exact date of birth is
          stored privately for eligibility and never displayed on your profile.
        </p>
      </div>

      {error ? <OnboardingAlert variant="danger">{error}</OnboardingAlert> : null}
      {notice ? <OnboardingAlert variant="info">{notice}</OnboardingAlert> : null}
      {googleBirthdayFallbackMessage ? (
        <OnboardingAlert variant="info">{googleBirthdayFallbackMessage}</OnboardingAlert>
      ) : null}

      <Input
        theme="pixel-signal"
        label="Date of Birth"
        type="date"
        required
        value={dateOfBirth}
        onChange={(e) => onDateOfBirthChange(e.target.value)}
        helperText="Must calculate to at least 18 years on today's date."
      />

      <div className="rounded-[8px] bg-[#0A1430] border border-[#2B4266] p-3.5 text-[12px] leading-relaxed text-[#B6C3D6]">
        Under-18 accounts are automatically denied dating capabilities in accordance with Phase 1
        safety rules.
      </div>

      <div className="space-y-2.5">
        <Button
          theme="pixel-signal"
          type="submit"
          variant="primary"
          size="lg"
          className="w-full"
          isLoading={loading}
        >
          Confirm Age
        </Button>

        {canRetryGoogleBirthday && onRetryGoogleBirthday ? (
          <Button
            theme="pixel-signal"
            type="button"
            variant="secondary"
            size="md"
            className="w-full"
            isLoading={googleRetryLoading}
            disabled={loading}
            onClick={onRetryGoogleBirthday}
            data-testid="retry-google-birthday-btn"
          >
            Retrieve Birthday from IITM Google
          </Button>
        ) : null}
      </div>
    </form>
  );
};
