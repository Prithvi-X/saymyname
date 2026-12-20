'use client';

import React, { Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { GoogleSignInButton, LoginCanvas } from '../../components/auth';
import { OnboardingAlert } from '../../components/onboarding';
import { Button, Input, PasswordInput } from '../../components/ui';
import { api } from '../../lib/api';
import { useAuth } from '../../lib/auth-context';
import { resolveGoogleOAuthErrorMessage } from '../../lib/google-auth-helpers';
import { buildSafeOtpResumeHref } from '../../lib/onboarding-helpers';
import { appendSafeReturnUrl, resolveSafeReturnUrl } from '../../lib/return-path';

function MailIcon() {
  return (
    <svg
      width="17"
      height="17"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className="text-[#9AB0CE]"
    >
      <rect x="2" y="4" width="20" height="16" rx="2" />
      <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" />
    </svg>
  );
}

function LockIcon({ size = 17, className = 'text-[#9AB0CE]' }: { size?: number; className?: string }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={`shrink-0 ${className}`}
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
  const { hydrateSessionUser, lifecycleState, isLoading: authLoading } = useAuth();
  const safePostAuthTarget =
    rawReturn && rawReturn !== '/' ? resolveSafeReturnUrl(rawReturn, '/discover') : '/discover';

  useEffect(() => {
    if (!authLoading && lifecycleState === 'ACTIVE_MEMBER') {
      if (typeof window !== 'undefined') {
        window.location.replace(safePostAuthTarget);
      } else {
        router.replace(safePostAuthTarget);
      }
    }
  }, [authLoading, lifecycleState, router, safePostAuthTarget]);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState(() =>
    resolveGoogleOAuthErrorMessage(searchParams.get('oauth_error')),
  );
  const [needsEmailOtp, setNeedsEmailOtp] = useState(false);
  const [loading, setLoading] = useState(false);
  const [googleEnabled, setGoogleEnabled] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);

  useEffect(() => {
    let cancelled = false;
    if (typeof api.getGoogleAuthStatus === 'function') {
      api
        .getGoogleAuthStatus()
        .then((res) => {
          if (!cancelled && res?.enabled) {
            setGoogleEnabled(true);
          }
        })
        .catch(() => {
          // Leave disabled when API unavailable or OAuth disabled
        });
    }
    return () => {
      cancelled = true;
    };
  }, []);

  const handleGoogleSignIn = async () => {
    setError('');
    setNeedsEmailOtp(false);
    setGoogleLoading(true);
    try {
      const res = await api.startGoogleAuth({
        intent: 'signin',
        ...(rawReturn ? { returnUrl: rawReturn } : {}),
      });
      window.location.assign(res.authorizationUrl);
    } catch (err: unknown) {
      setError(
        err instanceof Error
          ? err.message
          : 'Google sign-in is unavailable right now. Use your IITM study email and password.',
      );
      setGoogleLoading(false);
    }
  };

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
      const user = await hydrateSessionUser({
        ...(response.account || {}),
        profile: response.profile ?? response.account?.profile ?? null,
        lifecycleState: response.lifecycleState ?? response.account?.lifecycleState,
      });
      if (user?.lifecycleState === 'ACTIVE_MEMBER') {
        router.replace(safePostAuthTarget);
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

  if (!authLoading && lifecycleState === 'ACTIVE_MEMBER') {
    return (
      <div className="flex-1 min-h-full bg-[#060A15] flex flex-col items-center justify-center gap-3 p-6 text-[#8797B0] text-[13px]">
        <p>Opening Discover...</p>
        <a
          href={safePostAuthTarget}
          className="text-[#8CE7FF] hover:text-[#F1F5FB] underline ps-focus-ring rounded-[4px]"
        >
          Go to Discover
        </a>
      </div>
    );
  }

  return (
    <LoginCanvas>
      <div className="space-y-4">
        <h2 className="text-[24px] sm:text-[28px] font-display font-bold tracking-[-0.02em] leading-tight text-[#F1F5FB]">
          Sign In
        </h2>

        {accountDeleted ? (
          <OnboardingAlert variant="success" className="!py-2 !px-3.5 !text-[12.5px]">
            Your account has been permanently deleted.
          </OnboardingAlert>
        ) : null}

        {error ? (
          <OnboardingAlert variant="danger" className="!py-2 !px-3.5 !text-[12.5px] !leading-snug">
            <p>{error}</p>
            {needsEmailOtp ? (
              <Link
                href={buildSafeOtpResumeHref(email, rawReturn)}
                className="inline-block mt-1.5 font-medium text-[#8CE7FF] hover:text-[#F1F5FB] underline ps-focus-ring rounded-[4px]"
              >
                Verify Email with OTP
              </Link>
            ) : null}
          </OnboardingAlert>
        ) : null}

        {googleEnabled ? (
          <div className="space-y-2.5 pt-0.5">
            <div className="flex items-center justify-end">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-[6px] border border-[#35C8F4]/40 bg-[#0B223D]/80 font-mono text-[10px] uppercase tracking-[0.12em] text-[#8CE7FF]">
                <span aria-hidden="true" className="w-[4px] h-[4px] bg-[#35C8F4]" />
                <span>Recommended · Fastest</span>
              </span>
            </div>
            <GoogleSignInButton
              label="Continue with IITM Google"
              onClick={handleGoogleSignIn}
              isLoading={googleLoading}
              disabled={loading}
              testId="login-google-btn"
            />
            <div className="relative flex items-center pt-1" aria-hidden="true">
              <div className="flex-grow border-t border-[#2B4266]/70" />
              <span className="px-3 text-[11px] font-mono uppercase tracking-[0.14em] text-[#8797B0]">
                or
              </span>
              <div className="flex-grow border-t border-[#2B4266]/70" />
            </div>
          </div>
        ) : null}

        <form onSubmit={handleSubmit} className="space-y-3" noValidate>
          <div>
            <label htmlFor="login-email" className="sr-only">
              IITM study email
            </label>
            <Input
              id="login-email"
              theme="pixel-signal"
              type="email"
              required
              autoComplete="email"
              placeholder="IITM study email"
              leftIcon={<MailIcon />}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="!bg-[#0A1328]/85 !border-[#2D4D7B] hover:!border-[#4875B2] focus:!border-[#5CB8FF] !rounded-[10px]"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="login-password" className="sr-only">
              Password
            </label>
            <PasswordInput
              id="login-password"
              theme="pixel-signal"
              required
              autoComplete="current-password"
              placeholder="Password"
              leftIcon={<LockIcon />}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="!bg-[#0A1328]/85 !border-[#2D4D7B] hover:!border-[#4875B2] focus:!border-[#5CB8FF] !rounded-[10px]"
            />
            <div className="flex justify-end">
              <Link
                href="/forgot-password"
                className="text-[12.5px] font-medium text-[#3FA9F5] hover:text-[#8CE7FF] ps-focus-ring rounded-[4px] px-1 py-0.5 transition-colors"
              >
                Forgot password?
              </Link>
            </div>
          </div>

          <Button
            theme="pixel-signal"
            type="submit"
            variant="primary"
            size="lg"
            className="relative overflow-hidden w-full !h-11 sm:!h-12 !rounded-[10px] !border-[#5CB8FF]/55 !bg-[linear-gradient(95deg,#136BD0_0%,#1263CC_58%,#0D4FA8_100%)] hover:!bg-[linear-gradient(95deg,#1677E6_0%,#146CE0_58%,#0F5BBF_100%)] !shadow-[0_6px_24px_rgba(22,119,242,0.3)]"
            isLoading={loading}
          >
            <svg
              aria-hidden="true"
              focusable="false"
              width="96"
              height="48"
              viewBox="0 0 96 48"
              fill="none"
              className="pointer-events-none select-none absolute right-0 inset-y-0 h-full opacity-85"
            >
              <rect x="88" y="0" width="8" height="8" fill="#0B3B84" fillOpacity="0.55" />
              <rect x="88" y="8" width="8" height="8" fill="#35C8F4" fillOpacity="0.65" />
              <rect x="88" y="16" width="8" height="8" fill="#6BB5FF" fillOpacity="0.8" />
              <rect x="88" y="24" width="8" height="8" fill="#35C8F4" fillOpacity="0.7" />
              <rect x="88" y="32" width="8" height="8" fill="#0B3B84" fillOpacity="0.75" />
              <rect x="88" y="40" width="8" height="8" fill="#35C8F4" fillOpacity="0.6" />
              <rect x="80" y="8" width="8" height="8" fill="#0B3B84" fillOpacity="0.45" />
              <rect x="80" y="16" width="8" height="8" fill="#35C8F4" fillOpacity="0.55" />
              <rect x="80" y="24" width="8" height="8" fill="#0D4A9E" fillOpacity="0.65" />
              <rect x="80" y="32" width="8" height="8" fill="#6BB5FF" fillOpacity="0.7" />
              <rect x="80" y="40" width="8" height="8" fill="#0B3B84" fillOpacity="0.55" />
              <rect x="72" y="16" width="8" height="8" fill="#6BB5FF" fillOpacity="0.4" />
              <rect x="72" y="24" width="8" height="8" fill="#35C8F4" fillOpacity="0.5" />
              <rect x="72" y="32" width="8" height="8" fill="#0B3B84" fillOpacity="0.45" />
              <rect x="64" y="24" width="8" height="8" fill="#35C8F4" fillOpacity="0.3" />
              <rect x="64" y="40" width="8" height="8" fill="#6BB5FF" fillOpacity="0.3" />
              <rect x="56" y="32" width="8" height="8" fill="#35C8F4" fillOpacity="0.2" />
            </svg>
            <span className="relative z-10">Sign In</span>
          </Button>
        </form>

        <div className="pt-3 border-t border-[#2B4266]/65 space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2 text-[13px] text-[#9AB0CE]">
            <span>New to SayMyName?</span>
            <Link
              href={onboardingHref}
              className="font-medium text-[#6BB5FF] hover:text-[#8CE7FF] border border-[#2C6EC4]/45 bg-[#0B1733]/75 hover:bg-[#12244D]/85 rounded-[8px] px-3 py-1 ps-focus-ring transition-colors"
            >
              Create an account
            </Link>
          </div>
          <p className="flex items-center gap-2 text-[11.5px] text-[#8797B0]">
            <LockIcon size={12} className="text-[#6BB5FF]" />
            <span>18+ verified IITM BS · Protected httpOnly session</span>
          </p>
        </div>
      </div>
    </LoginCanvas>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="flex-1 min-h-full bg-[#060A15] flex items-center justify-center p-6 text-[#8797B0] text-[13px]">
          Loading sign-in portal...
        </div>
      }
    >
      <LoginFormContent />
    </Suspense>
  );
}
