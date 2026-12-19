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
  onEmailChange: (value: string) => void;
  onPasswordChange: (value: string) => void;
  onConfirmPasswordChange: (value: string) => void;
  onDisplayNameChange: (value: string) => void;
  onGoogleContinue?: () => void;
  onCancelGoogleSignup?: () => void;
  onSubmit: (e: React.FormEvent) => void;
}

/**
 * Step 01 — Account Registration Form.
 * Validates IITM BS domain eligibility, 8+ char password, and pseudonym/first-name hygiene.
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
  onEmailChange,
  onPasswordChange,
  onConfirmPasswordChange,
  onDisplayNameChange,
  onGoogleContinue,
  onCancelGoogleSignup,
  onSubmit,
}) => {
  return (
    <form onSubmit={onSubmit} className="space-y-5" noValidate>
      <div className="space-y-1.5">
        <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-[#8CE7FF]">
          Step 01 · Member Account
        </p>
        <h2 className="text-[22px] sm:text-[24px] font-display font-bold tracking-[-0.015em] text-[#F1F5FB]">
          {googleSignupActive ? 'Verify your IITM study email' : 'Create your account'}
        </h2>
        <p className="text-[13px] leading-relaxed text-[#B6C3D6]">
          {googleSignupActive
            ? 'Google authentication does not confirm IIT Madras BS enrolment. Verify an approved study inbox to continue.'
            : 'Eligibility requires an official IIT Madras non-campus BS email address and confirmed 18+ age.'}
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

      {!googleSignupActive && googleEnabled && onGoogleContinue ? (
        <div className="space-y-3">
          <GoogleSignInButton
            label="Continue with IITM Google"
            onClick={onGoogleContinue}
            isLoading={googleLoading}
            disabled={loading}
            testId="onboarding-google-btn"
          />
          <p className="text-[12px] leading-relaxed text-[#9AB0CE]">
            Use your official IIT Madras student account (<span className="font-mono text-[#B6C3D6]">@*.study.iitm.ac.in</span>) to verify your programme automatically. With your permission, we also read your Google profile birthday strictly to confirm 18+ eligibility privately — your date of birth is never published on your profile, and you can enter it manually if unavailable.
          </p>
          <div className="relative flex items-center py-0.5" aria-hidden="true">
            <div className="flex-grow border-t border-[#2B4266]/70" />
            <span className="px-3 text-[11px] font-mono uppercase tracking-[0.14em] text-[#8797B0]">
              or register with email &amp; password
            </span>
            <div className="flex-grow border-t border-[#2B4266]/70" />
          </div>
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
