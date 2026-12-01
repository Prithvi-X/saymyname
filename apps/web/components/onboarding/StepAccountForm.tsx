'use client';

import React from 'react';
import Link from 'next/link';
import { Button, Input, PasswordInput } from '../ui';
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
  onEmailChange: (value: string) => void;
  onPasswordChange: (value: string) => void;
  onConfirmPasswordChange: (value: string) => void;
  onDisplayNameChange: (value: string) => void;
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
  onEmailChange,
  onPasswordChange,
  onConfirmPasswordChange,
  onDisplayNameChange,
  onSubmit,
}) => {
  return (
    <form onSubmit={onSubmit} className="space-y-5" noValidate>
      <div className="space-y-1.5">
        <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-[#8CE7FF]">
          Step 01 · Member Account
        </p>
        <h2 className="text-[22px] sm:text-[24px] font-display font-bold tracking-[-0.015em] text-[#F1F5FB]">
          Create your account
        </h2>
        <p className="text-[13px] leading-relaxed text-[#B6C3D6]">
          Eligibility requires an official IIT Madras non-campus BS email address and confirmed 18+ age.
        </p>
      </div>

      {error ? <OnboardingAlert variant="danger">{error}</OnboardingAlert> : null}
      {notice ? <OnboardingAlert variant="info">{notice}</OnboardingAlert> : null}

      <Input
        theme="pixel-signal"
        label="IITM Student Email"
        type="email"
        required
        autoComplete="email"
        placeholder="rollnumber@ds.study.iitm.ac.in"
        helperText="Approved: @study.iitm.ac.in, @ds.study.iitm.ac.in, @es.study.iitm.ac.in"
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

      <Button
        theme="pixel-signal"
        type="submit"
        variant="primary"
        size="lg"
        className="w-full"
        isLoading={loading}
      >
        Create Account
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
