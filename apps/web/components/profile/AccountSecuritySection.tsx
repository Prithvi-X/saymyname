'use client';

import React from 'react';
import Link from 'next/link';
import { Badge, Button } from '../ui';
import { CheckIcon, LockIcon } from '../icons';
import { PROGRAMME_LABELS } from './types';

export interface AccountSecuritySectionProps {
  accountEmail?: string | null;
  programmeFamily: string;
  admissionYear?: number | null;
  entryTerm?: string | null;
  dobSource?: string | null;
  credentialSource?: string | null;
  isRevokingOthers: boolean;
  hasPassword?: boolean;
  googleEnabled?: boolean;
  googleLinked?: boolean;
  googleEmailMasked?: string | null;
  onRevokeOtherSessions: () => void;
  onOpenConnectGoogle?: () => void;
  onOpenUnlinkGoogle?: () => void;
  onOpenSetPassword?: () => void;
  onSignOut: () => void;
  onOpenDeleteAccount: () => void;
}

/**
 * Pixel Signal Confidential Account, Institutional Isolation & Security Controls:
 * Shows verified 18+ / BS enrolment, confidential email, Google sign-in linking,
 * local password setup/reset, active session revocation, and 30-day account deletion.
 */
export const AccountSecuritySection: React.FC<AccountSecuritySectionProps> = ({
  accountEmail,
  programmeFamily,
  admissionYear = null,
  entryTerm = null,
  dobSource = null,
  credentialSource = null,
  isRevokingOthers,
  hasPassword = true,
  googleEnabled = false,
  googleLinked = false,
  googleEmailMasked = null,
  onRevokeOtherSessions,
  onOpenConnectGoogle,
  onOpenUnlinkGoogle,
  onOpenSetPassword,
  onSignOut,
  onOpenDeleteAccount,
}) => {
  return (
    <div
      data-testid="account-security-section"
      className="rounded-[12px] border border-[#2B4266] bg-[#0D172A] divide-y divide-[#2B4266] overflow-hidden"
    >
      {/* Verified Student Enrolment */}
      <div className="p-5 sm:p-6 flex flex-col gap-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-lg font-semibold text-[#F1F5FB]">
            Verified Student Enrolment
          </h2>
          <Badge theme="pixel-signal" variant="accent" size="sm">
            Confidential
          </Badge>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="p-4 rounded-[8px] bg-[#070B16] border border-[#2B4266]">
            <span className="text-xs font-mono uppercase tracking-[0.08em] text-[#8797B0]">
              Age Gate Status
            </span>
            <div className="text-sm font-semibold text-[#F1F5FB] mt-1.5 flex items-center gap-1.5">
              <CheckIcon size={15} color="#77C5A1" aria-hidden="true" />
              <span>18+ Adult Verified</span>
            </div>
            <p className="text-xs text-[#8797B0] mt-1">
              {dobSource === 'GOOGLE_PROFILE_BIRTHDAY'
                ? 'Source: Google Profile Birthday (exact DOB stays private)'
                : dobSource === 'USER_DECLARED_DOB'
                  ? 'Source: User-Declared DOB (exact DOB stays private)'
                  : 'Exact birth date stays private'}
            </p>
          </div>

          <div className="p-4 rounded-[8px] bg-[#070B16] border border-[#2B4266]">
            <span className="text-xs font-mono uppercase tracking-[0.08em] text-[#8797B0]">
              Academic Enrolment Status
            </span>
            <div className="text-sm font-semibold text-[#F1F5FB] mt-1.5 flex items-center gap-1.5">
              <CheckIcon size={15} color="#77C5A1" aria-hidden="true" />
              <span>
                {credentialSource === 'IITM_ISSUED_STUDENT_EMAIL'
                  ? 'IITM-Issued BS Google Account'
                  : 'IITM Non-Campus BS Enrolled'}
              </span>
            </div>
            <p className="text-xs text-[#8797B0] mt-1">
              {PROGRAMME_LABELS[programmeFamily] || programmeFamily}
              {admissionYear && entryTerm
                ? ` · Entry cohort: ${entryTerm} ${admissionYear}`
                : ''}
            </p>
          </div>
        </div>

        {accountEmail && (
          <div className="p-4 rounded-[8px] bg-[#070B16] border border-[#2B4266] flex flex-wrap items-center justify-between gap-2">
            <div>
              <span className="text-xs font-mono uppercase tracking-[0.08em] text-[#8797B0] block">
                Registered Institutional Email (Private)
              </span>
              <span
                data-testid="confidential-account-email"
                className="text-sm font-medium text-[#F1F5FB] mt-0.5 block break-all"
              >
                {accountEmail}
              </span>
            </div>
            <Badge theme="pixel-signal" variant="verified" size="sm">
              Verified
            </Badge>
          </div>
        )}

        <div className="p-4 rounded-[8px] bg-[#14213A] border border-[#2B4266] text-[13px] text-[#B6C3D6] flex items-start gap-2.5 leading-relaxed">
          <LockIcon size={15} color="#6BB5FF" className="shrink-0 mt-0.5" aria-hidden="true" />
          <span>
            <strong className="text-[#F1F5FB]">Institutional privacy rule:</strong> Student roll numbers, verification evidence, email addresses, and exact date of birth are never exposed on public APIs or rendered on peer profile cards.
          </span>
        </div>
      </div>

      {/* Session & Device Security */}
      <div className="p-5 sm:p-6 flex flex-col gap-4">
        <h2 className="text-lg font-semibold text-[#F1F5FB]">
          Session &amp; Credential Security
        </h2>
        <p className="text-[13px] text-[#B6C3D6] leading-relaxed">
          Signed in on this browser. If you accessed your account from a shared device, sign out all other active sessions immediately. Password resets require institutional email verification.
        </p>

        <div className="p-4 rounded-[8px] bg-[#070B16] border border-[#2B4266] flex flex-col gap-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <span className="text-xs font-mono uppercase tracking-[0.08em] text-[#8797B0] block">
                Google Sign-In Integration
              </span>
              <p className="text-sm font-medium text-[#F1F5FB] mt-0.5">
                {googleLinked
                  ? `Connected${googleEmailMasked ? ` (${googleEmailMasked})` : ''}`
                  : 'Not connected'}
              </p>
              <p className="text-xs text-[#8797B0] mt-0.5">
                {googleLinked
                  ? hasPassword
                    ? 'You can sign in with either Google or your institutional email and password.'
                    : 'Set an account password before disconnecting Google so you never lose access.'
                  : googleEnabled
                    ? 'Optionally link your Google identity for one-click sign-in after verification.'
                    : 'Google sign-in configuration is disabled in this environment.'}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {googleLinked ? (
                <Button
                  theme="pixel-signal"
                  variant="secondary"
                  size="sm"
                  disabled={!hasPassword}
                  onClick={onOpenUnlinkGoogle}
                  data-testid="unlink-google-btn"
                >
                  Disconnect Google
                </Button>
              ) : googleEnabled && onOpenConnectGoogle ? (
                <Button
                  theme="pixel-signal"
                  variant="secondary"
                  size="sm"
                  onClick={onOpenConnectGoogle}
                  data-testid="connect-google-btn"
                >
                  Connect Google Account
                </Button>
              ) : null}
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 pt-1">
          <Button
            theme="pixel-signal"
            variant="secondary"
            size="md"
            onClick={onRevokeOtherSessions}
            disabled={isRevokingOthers}
            isLoading={isRevokingOthers}
            data-testid="revoke-sessions-btn"
          >
            {isRevokingOthers ? 'Revoking...' : 'Sign Out Other Active Devices'}
          </Button>
          {hasPassword ? (
            <Link href="/forgot-password">
              <Button theme="pixel-signal" variant="secondary" size="md">
                Reset Password via Email
              </Button>
            </Link>
          ) : onOpenSetPassword ? (
            <Button
              theme="pixel-signal"
              variant="secondary"
              size="md"
              onClick={onOpenSetPassword}
              data-testid="open-set-password-btn"
            >
              Set Account Password
            </Button>
          ) : null}
          <Button
            theme="pixel-signal"
            variant="destructive"
            size="md"
            onClick={onSignOut}
            data-testid="account-signout-btn"
          >
            Sign Out
          </Button>
        </div>
      </div>

      {/* Account Deletion */}
      <div className="p-5 sm:p-6 bg-[#34161D]/25 border-t border-[#F07878]/35 flex flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#2B4266] pb-3">
          <h2 className="text-lg font-semibold text-[#F1F5FB]">
            Delete Account &amp; Data
          </h2>
          <Badge theme="pixel-signal" variant="warning" size="sm">
            30-Day Purge Window
          </Badge>
        </div>
        <p className="text-xs text-[#B6C3D6] leading-relaxed">
          Deactivates your account immediately, closes all active matches, chats, voice-note streams, and calls, and permanently purges personal profile data and media after the 30-day safety window (except items retained under active trust &amp; safety holds).
        </p>
        <div className="pt-1">
          <Button
            theme="pixel-signal"
            data-testid="open-delete-account-btn"
            variant="destructive"
            size="sm"
            onClick={onOpenDeleteAccount}
          >
            Delete Account
          </Button>
        </div>
      </div>
    </div>
  );
};
