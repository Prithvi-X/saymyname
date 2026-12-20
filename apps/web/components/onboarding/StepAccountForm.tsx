'use client';

import React from 'react';
import Link from 'next/link';
import { Button, Input, PasswordInput } from '../ui';
import { GoogleSignInButton } from '../auth';
import { OnboardingAlert } from './OnboardingAlert';

export interface StepAccountFormProps {
  email: string;
  password: string;
  confirmPassword: string;
  displayName: string;
  error: string | null;
  notice?: string | null;
  loading: boolean;
  loginHref: string;
  googleEnabled?: boolean;
  googleLoading?: boolean;
  googleSignupActive?: boolean;
  googleEmailHint?: string | null;
  emailFormExpanded?: boolean;
  onToggleEmailForm?: (expanded: boolean) => void;
  onEmailChange: (value: string) => void;
  onPasswordChange: (value: string) => void;
  onConfirmPasswordChange: (value: string) => void;
  onDisplayNameChange: (value: string) => void;
  onGoogleContinue?: () => void;
  onCancelGoogleSignup?: () => void;
  onSubmit: (e: React.FormEvent) => void;
}

/**
 * Step 01 — Minimal Google-first Account Registration Form.
 * When IITM Google OAuth is enabled, only the Google CTA and a secondary
 * "Continue with email & password" toggle are shown by default to keep entry calm and scannable.
 */
export const StepAccountForm: React.FC<StepAccountFormProps> = ({
  email,
  password,
  confirmPassword,
  displayName,
  error,
  notice,
  loading,
  loginHref,
  googleEnabled = false,
  googleLoading = false,
  googleSignupActive = false,
  googleEmailHint = null,
  emailFormExpanded,
  onToggleEmailForm,
  onEmailChange,
  onPasswordChange,
  onConfirmPasswordChange,
  onDisplayNameChange,
  onGoogleContinue,
  onCancelGoogleSignup,
  onSubmit,
}) => {
  const [internalEmailExpanded, setInternalEmailExpanded] = React.useState(false);
  const canUseGoogleFirst = !googleSignupActive && googleEnabled && Boolean(onGoogleContinue);
  const isEmailExpanded =
    !canUseGoogleFirst || Boolean(emailFormExpanded ?? internalEmailExpanded);

  const setExpanded = (next: boolean) => {
    setInternalEmailExpanded(next);
    onToggleEmailForm?.(next);
  };

  return (
    <form onSubmit={onSubmit} className="space-y-5" noValidate>
      <div className="space-y-1.5">
        {isEmailExpanded ? (
          <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-[#8CE7FF]">
            Step 01 · Member Account
          </p>
        ) : null}
        <h2 className="text-[22px] sm:text-[26px] font-display font-bold tracking-[-0.02em] text-[#F1F5FB]">
          {googleSignupActive ? 'Verify your IITM study email' : 'Create your account'}
        </h2>
        <p className="text-[13px] leading-relaxed text-[#B6C3D6]">
          {googleSignupActive
            ? 'Verify an approved IITM BS study inbox to finish connecting your account.'
            : 'Official IIT Madras non-campus BS students (18+) only.'}
        </p>
      </div>

      {googleSignupActive ? (
        <OnboardingAlert variant="info">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="font-medium text-[#F1F5FB]">
                Google identity verified{googleEmailHint ? ` (${googleEmailHint})` : ''}
              </p>
              <p className="text-[12px] text-[#B6C3D6] mt-0.5">
                Your Google name and photo are never published automatically. You can optionally add a local password later in Account Security.
              </p>
            </div>
            {onCancelGoogleSignup ? (
              <button
                type="button"
                onClick={onCancelGoogleSignup}
                className="text-[12px] font-medium text-[#8CE7FF] hover:text-[#F1F5FB] underline ps-focus-ring rounded-[4px]"
              >
                Use email &amp; password instead
              </button>
            ) : null}
          </div>
        </OnboardingAlert>
      ) : null}

      {error ? <OnboardingAlert variant="danger">{error}</OnboardingAlert> : null}
      {notice ? <OnboardingAlert variant="info">{notice}</OnboardingAlert> : null}

      {canUseGoogleFirst && !isEmailExpanded ? (
        <div className="space-y-3.5">
          <div className="space-y-2">
            <div className="flex items-center justify-end">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-[6px] border border-[#35C8F4]/40 bg-[#0B223D]/80 font-mono text-[10px] uppercase tracking-[0.12em] text-[#8CE7FF]">
                <span aria-hidden="true" className="w-[4px] h-[4px] bg-[#35C8F4]" />
                <span>Recommended · Fastest</span>
              </span>
            </div>
            <GoogleSignInButton
              label="Continue with IITM Google"
              onClick={onGoogleContinue}
              isLoading={googleLoading}
              disabled={loading}
              testId="onboarding-google-btn"
            />
          </div>
          <p className="text-[12px] leading-relaxed text-[#8797B0] text-center">
            Auto-verifies your <span className="font-mono text-[#B6C3D6]">@*.study.iitm.ac.in</span> programme. Your date of birth stays private.
          </p>

          <div className="relative flex items-center py-0.5" aria-hidden="true">
            <div className="flex-grow border-t border-[#2B4266]/70" />
            <span className="px-3 text-[11px] font-mono uppercase tracking-[0.14em] text-[#8797B0]">
              or
            </span>
            <div className="flex-grow border-t border-[#2B4266]/70" />
          </div>

          <Button
            theme="pixel-signal"
            type="button"
            variant="secondary"
            size="lg"
            className="w-full"
            disabled={loading || googleLoading}
            onClick={() => setExpanded(true)}
            data-testid="onboarding-use-email-btn"
          >
            Continue with email &amp; password
          </Button>
        </div>
      ) : (
        <div className="space-y-5">
          {canUseGoogleFirst ? (
            <div className="flex items-center justify-between gap-2 pb-1">
              <button
                type="button"
                onClick={() => setExpanded(false)}
                className="text-[12.5px] font-medium text-[#8CE7FF] hover:text-[#F1F5FB] underline ps-focus-ring rounded-[4px]"
                data-testid="onboarding-back-to-google-btn"
              >
                Use IITM Google instead
              </button>
            </div>
          ) : null}

          <Input
            theme="pixel-signal"
            label="IITM Student Email"
            type="email"
            required
            autoComplete="email"
            placeholder="rollnumber@ds.study.iitm.ac.in"
            helperText="Approved: @study.iitm.ac.in, @ds/es/ae/mg.study.iitm.ac.in"
            value={email}
            onChange={(e) => onEmailChange(e.target.value)}
          />

          <Input
            theme="pixel-signal"
            label="Public First Name or Pseudonym (Optional)"
            type="text"
            placeholder="e.g., Aarav"
            helperText="Keep full legal name, roll number, and phone number private."
            value={displayName}
            onChange={(e) => onDisplayNameChange(e.target.value)}
          />

          {!googleSignupActive ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <PasswordInput
                theme="pixel-signal"
                label="Password"
                required
                minLength={8}
                autoComplete="new-password"
                placeholder="Minimum 8 characters"
                value={password}
                onChange={(e) => onPasswordChange(e.target.value)}
              />
              <PasswordInput
                theme="pixel-signal"
                label="Confirm Password"
                required
                minLength={8}
                autoComplete="new-password"
                placeholder="Re-enter password"
                value={confirmPassword}
                onChange={(e) => onConfirmPasswordChange(e.target.value)}
              />
            </div>
          ) : null}

          <Button
            theme="pixel-signal"
            type="submit"
            variant="primary"
            size="lg"
            className="w-full"
            isLoading={loading}
          >
            {googleSignupActive ? 'Verify Institutional Email' : 'Create Account'}
          </Button>
        </div>
      )}

      <div className="pt-4 border-t border-[#2B4266]/70 flex flex-wrap items-center justify-between gap-2 text-[13px] text-[#8797B0]">
        <span>Already registered?</span>
        <Link
          href={loginHref}
          className="text-[#8CE7FF] hover:text-[#F1F5FB] font-medium ps-focus-ring rounded-[6px] px-1.5 py-1 transition-colors"
        >
          Sign In
        </Link>
      </div>
    </form>
  );
};
