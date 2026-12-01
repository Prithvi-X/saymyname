'use client';

import React, { Suspense, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { AuthSplitShell } from '../../components/auth';
import { OnboardingAlert } from '../../components/onboarding';
import { Button, Input, PasswordInput } from '../../components/ui';
import { api } from '../../lib/api';
import { useAuth } from '../../lib/auth-context';
import { buildSafeOtpResumeHref } from '../../lib/onboarding-helpers';
import { appendSafeReturnUrl, resolveSafeReturnUrl } from '../../lib/return-path';

function LockIcon() {
  return (
    <svg
      width="14"
      height="14"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className="shrink-0 text-[#8CE7FF]"
    >
      <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
      <path d="M7 11V7a5 5 0 0 1 10 0v4" />
    </svg>
  );
}

function LoginFormContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const rawReturn = searchParams.get('returnUrl');
  const accountDeleted = searchParams.get('deleted') === '1';
  const onboardingHref = appendSafeReturnUrl('/onboarding', rawReturn);
  const { hydrateSessionUser } = useAuth();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [needsEmailOtp, setNeedsEmailOtp] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setNeedsEmailOtp(false);

    const normalizedEmail = email.trim().toLowerCase();
    if (!normalizedEmail) {
      setError('Enter your IITM student email address.');
      return;
    }
    if (!password) {
      setError('Enter your password.');
      return;
    }

    setLoading(true);
    try {
      const response = await api.login({ email: normalizedEmail, password });
      const user = await hydrateSessionUser(response.account);
      if (user?.lifecycleState === 'ACTIVE_MEMBER') {
        router.push(resolveSafeReturnUrl(rawReturn, '/discover'));
      } else {
        router.push(onboardingHref);
      }
    } catch (err: unknown) {
      if ((err as { code?: string } | null)?.code === 'EMAIL_NOT_VERIFIED') {
        setNeedsEmailOtp(true);
      }
      setError(
        err instanceof Error ? err.message : 'Unable to sign in. Verify your details and try again.',
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthSplitShell variant="split">
      <div className="space-y-6">
        <div className="space-y-1.5">
          <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-[#8CE7FF]">
            Member Sign In
          </p>
          <h2 className="text-[24px] sm:text-[26px] font-display font-bold tracking-[-0.015em] text-[#F1F5FB]">
            Sign in to SayMyName
          </h2>
          <p className="text-[13px] leading-relaxed text-[#B6C3D6]">
            Use your verified IIT Madras non-campus BS institutional email and password.
          </p>
        </div>

        {accountDeleted ? (
          <OnboardingAlert variant="success">
            Your account has been permanently deleted.
          </OnboardingAlert>
        ) : null}

        {error ? (
          <OnboardingAlert variant="danger">
            <p>{error}</p>
            {needsEmailOtp ? (
              <Link
                href={buildSafeOtpResumeHref(email, rawReturn)}
                className="inline-block mt-2 font-medium text-[#8CE7FF] hover:text-[#F1F5FB] underline ps-focus-ring rounded-[4px]"
              >
                Verify Email with OTP
              </Link>
            ) : null}
          </OnboardingAlert>
        ) : null}

        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
          <Input
            theme="pixel-signal"
            label="IITM Student Email"
            type="email"
            required
            autoComplete="email"
            placeholder="rollnumber@ds.study.iitm.ac.in"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />

          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[13px] font-medium text-[#B6C3D6]">Password</span>
              <Link
                href="/forgot-password"
                className="text-[12px] text-[#8CE7FF] hover:text-[#F1F5FB] ps-focus-ring rounded-[4px] px-1 py-0.5 transition-colors"
              >
                Forgot password?
              </Link>
            </div>
            <PasswordInput
              theme="pixel-signal"
              aria-label="Password"
              required
              autoComplete="current-password"
              placeholder="Enter your password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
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
            Sign In
          </Button>
        </form>

        <div className="rounded-[8px] border border-[#2B4266]/80 bg-[#070B16]/85 px-3.5 py-2.5 flex items-center gap-2.5 text-[12px] text-[#B6C3D6]">
          <LockIcon />
          <span>Protected httpOnly session. No public feed or unsolicited stranger messages.</span>
        </div>

        <div className="pt-4 border-t border-[#2B4266]/70 flex flex-wrap items-center justify-between gap-2 text-[13px] text-[#8797B0]">
          <span>New to SayMyName?</span>
          <Link
            href={onboardingHref}
            className="text-[#8CE7FF] hover:text-[#F1F5FB] font-medium ps-focus-ring rounded-[6px] px-2 py-1 transition-colors"
          >
            Create an account
          </Link>
        </div>
      </div>
    </AuthSplitShell>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="flex-1 min-h-full bg-[#070B16] flex items-center justify-center p-6 text-[#8797B0] text-[13px]">
          Loading sign-in portal...
        </div>
      }
    >
      <LoginFormContent />
    </Suspense>
  );
}
