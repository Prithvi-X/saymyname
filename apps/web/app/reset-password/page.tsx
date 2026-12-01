'use client';

import React, { Suspense, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { AuthSplitShell } from '../../components/auth';
import { OnboardingAlert } from '../../components/onboarding';
import { PixelSignalMark } from '../../components/pixel-signal/PixelSignalMark';
import { Button, Input, PasswordInput } from '../../components/ui';
import { api } from '../../lib/api';
import { validateResetPasswordInputs } from '../../lib/onboarding-helpers';

function ResetPasswordFormContent() {
  const searchParams = useSearchParams();
  const tokenFromQuery = searchParams.get('token') || '';

  const [token, setToken] = useState(tokenFromQuery);
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccessMsg('');

    const validation = validateResetPasswordInputs(token, newPassword, confirmPassword);
    if (!validation.valid) {
      setError(validation.error || 'Verify your reset details.');
      return;
    }

    setLoading(true);
    try {
      const res = await api.resetPassword(validation.cleanedToken, newPassword);
      setSuccessMsg(res.message);
    } catch (err: unknown) {
      setError(
        err instanceof Error ? err.message : 'Unable to reset password. Token may have expired.',
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthSplitShell
      variant="quiet"
      footerNote="Changing your password invalidates existing active sessions across devices."
    >
      <div className="space-y-6">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-[10px] bg-[#0A1430] border border-[#2B4266] flex items-center justify-center shrink-0">
            <PixelSignalMark variant="compact" size={24} centerTone="rose" decorative />
          </div>
          <div>
            <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-[#8CE7FF]">
              Set New Password
            </p>
            <h1 className="text-[22px] font-display font-bold tracking-[-0.015em] text-[#F1F5FB]">
              Update account credentials
            </h1>
          </div>
        </div>

        <p className="text-[13px] leading-relaxed text-[#B6C3D6]">
          Choose a strong password of at least 10 characters for your verified account.
        </p>

        {error ? <OnboardingAlert variant="danger">{error}</OnboardingAlert> : null}

        {successMsg ? (
          <div className="space-y-4">
            <OnboardingAlert variant="success">{successMsg}</OnboardingAlert>
            <Link
              href="/login"
              className="w-full min-h-[46px] inline-flex items-center justify-center rounded-[8px] bg-[#1263CC] hover:bg-[#0F56B5] active:bg-[#0D4A9E] text-white text-[14px] font-medium ps-focus-ring transition-colors"
            >
              Proceed to Sign In
            </Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4" noValidate>
            {!tokenFromQuery ? (
              <Input
                theme="pixel-signal"
                label="Reset Token"
                type="text"
                required
                placeholder="Paste the token from your reset email"
                value={token}
                onChange={(e) => setToken(e.target.value)}
              />
            ) : null}

            <PasswordInput
              theme="pixel-signal"
              label="New Password"
              required
              minLength={10}
              autoComplete="new-password"
              placeholder="Minimum 10 characters"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
            />

            <PasswordInput
              theme="pixel-signal"
              label="Confirm New Password"
              required
              minLength={10}
              autoComplete="new-password"
              placeholder="Re-enter new password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
            />

            <Button
              theme="pixel-signal"
              type="submit"
              variant="primary"
              size="lg"
              className="w-full"
              isLoading={loading}
            >
              Update Password
            </Button>
          </form>
        )}

        <div className="pt-4 border-t border-[#2B4266]/70 flex items-center justify-center">
          <Link
            href="/login"
            className="text-[13px] font-medium text-[#8CE7FF] hover:text-[#F1F5FB] ps-focus-ring rounded-[6px] px-2 py-1 transition-colors"
          >
            Back to Sign In
          </Link>
        </div>
      </div>
    </AuthSplitShell>
  );
}

export default function ResetPasswordPage() {
  return (
    <Suspense
      fallback={
        <div className="flex-1 min-h-full bg-[#070B16] flex items-center justify-center p-6 text-[#8797B0] text-[13px]">
          Loading password reset...
        </div>
      }
    >
      <ResetPasswordFormContent />
    </Suspense>
  );
}
