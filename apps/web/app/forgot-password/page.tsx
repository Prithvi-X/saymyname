'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { isApprovedIitmBsEmail, normalizeInstitutionalEmail } from '@saymyname/validation';
import { AuthSplitShell } from '../../components/auth';
import { OnboardingAlert } from '../../components/onboarding';
import { PixelSignalMark } from '../../components/pixel-signal/PixelSignalMark';
import { Button, Input } from '../../components/ui';
import { api } from '../../lib/api';

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [submittedMsg, setSubmittedMsg] = useState('');
  const [devResetToken, setDevResetToken] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmittedMsg('');
    setDevResetToken(null);

    const normalized = normalizeInstitutionalEmail(email || '');
    if (!isApprovedIitmBsEmail(normalized)) {
      setError('Enter your verified IITM student email address.');
      return;
    }

    setLoading(true);
    try {
      const res = await api.forgotPassword(normalized);
      setSubmittedMsg(res.message);
      if (res.devResetToken) {
        setDevResetToken(res.devResetToken);
      }
    } catch (err: unknown) {
      setError(
        err instanceof Error ? err.message : 'Unable to process recovery request right now.',
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthSplitShell
      variant="quiet"
      footerNote="Password reset tokens are single-use and do not reveal account registration status."
    >
      <div className="space-y-6">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-[10px] bg-[#0A1430] border border-[#2B4266] flex items-center justify-center shrink-0">
            <PixelSignalMark variant="compact" size={24} centerTone="rose" decorative />
          </div>
          <div>
            <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-[#8CE7FF]">
              Account Recovery
            </p>
            <h1 className="text-[22px] font-display font-bold tracking-[-0.015em] text-[#F1F5FB]">
              Reset your password
            </h1>
          </div>
        </div>

        <p className="text-[13px] leading-relaxed text-[#B6C3D6]">
          Enter your IIT Madras BS institutional email to receive a password reset link.
        </p>

        {error ? <OnboardingAlert variant="danger">{error}</OnboardingAlert> : null}

        {submittedMsg ? (
          <OnboardingAlert variant="success">
            <p>{submittedMsg}</p>
            {devResetToken ? (
              <div className="mt-3 pt-2.5 border-t border-[#77C5A1]/25 space-y-2 text-[#F1F5FB]">
                <p className="text-[11px] font-mono uppercase tracking-[0.12em] text-[#8CE7FF]">
                  Development Recovery Link
                </p>
                <Link
                  href={`/reset-password?token=${encodeURIComponent(devResetToken)}`}
                  className="inline-block font-medium text-[#8CE7FF] hover:text-[#F1F5FB] underline ps-focus-ring rounded-[4px]"
                >
                  Open Reset Password Page
                </Link>
              </div>
            ) : null}
          </OnboardingAlert>
        ) : (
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

            <Button
              theme="pixel-signal"
              type="submit"
              variant="primary"
              size="lg"
              className="w-full"
              isLoading={loading}
            >
              Send Reset Link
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
