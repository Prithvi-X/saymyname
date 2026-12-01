'use client';

import React from 'react';
import { Button, Input } from '../ui';
import { maskEmailForDisplay } from '../../lib/onboarding-helpers';
import { OnboardingAlert } from './OnboardingAlert';

export interface StepEmailOtpFormProps {
  email: string;
  otp: string;
  devOtpHint: string | null;
  resendCooldown: number;
  error: string | null;
  notice?: string | null;
  loading: boolean;
  canChangeEmail?: boolean;
  onOtpChange: (cleanedDigits: string) => void;
  onResend: () => void;
  onSubmit: (e: React.FormEvent) => void;
  onChangeEmail?: () => void;
}

/**
 * Step 02 — Institutional Email OTP Confirmation.
 * Note: confirms mailbox access only; BS programme verification completes separately in Step 04.
 */
export const StepEmailOtpForm: React.FC<StepEmailOtpFormProps> = ({
  email,
  otp,
  devOtpHint,
  resendCooldown,
  error,
  notice,
  loading,
  canChangeEmail = false,
  onOtpChange,
  onResend,
  onSubmit,
  onChangeEmail,
}) => {
  const maskedDestination = maskEmailForDisplay(email) || 'your IITM student email';

  return (
    <form onSubmit={onSubmit} className="space-y-5" noValidate>
      <div className="space-y-1.5">
        <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-[#8CE7FF]">
          Step 02 · Email Confirmation
        </p>
        <h2 className="text-[22px] sm:text-[24px] font-display font-bold tracking-[-0.015em] text-[#F1F5FB]">
          Verify your IITM email
        </h2>
        <p className="text-[13px] leading-relaxed text-[#B6C3D6]">
          Enter the 6-digit verification code sent to{' '}
          <span className="font-mono text-[#F1F5FB]">{maskedDestination}</span>. Confirming your
          mailbox unlocks age confirmation next; BS track verification follows in Step 04.
        </p>
      </div>

      {error ? <OnboardingAlert variant="danger">{error}</OnboardingAlert> : null}
      {notice ? <OnboardingAlert variant="info">{notice}</OnboardingAlert> : null}

      {devOtpHint ? (
        <OnboardingAlert variant="info">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span>Development verification code:</span>
            <span className="font-mono font-semibold text-[#F1F5FB] tracking-[0.2em]">
              {devOtpHint}
            </span>
          </div>
        </OnboardingAlert>
      ) : null}

      <Input
        theme="pixel-signal"
        label="6-Digit Verification Code"
        type="text"
        inputMode="numeric"
        autoComplete="one-time-code"
        maxLength={6}
        placeholder="000000"
        value={otp}
        onChange={(e) => onOtpChange(e.target.value.replace(/\D/g, '').slice(0, 6))}
        className="text-center font-mono text-[22px] tracking-[0.34em]"
      />

      <Button
        theme="pixel-signal"
        type="submit"
        variant="primary"
        size="lg"
        className="w-full"
        isLoading={loading}
      >
        Verify Email
      </Button>

      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pt-2">
        <Button
          theme="pixel-signal"
          type="button"
          variant="secondary"
          size="md"
          disabled={resendCooldown > 0 || loading}
          onClick={onResend}
          className="w-full sm:w-auto"
        >
          {resendCooldown > 0 ? `Resend Code (${resendCooldown}s)` : 'Resend Code'}
        </Button>

        {canChangeEmail && onChangeEmail ? (
          <Button
            theme="pixel-signal"
            type="button"
            variant="quiet"
            size="md"
            disabled={loading}
            onClick={onChangeEmail}
            className="w-full sm:w-auto"
          >
            Change Email
          </Button>
        ) : null}
      </div>
    </form>
  );
};
