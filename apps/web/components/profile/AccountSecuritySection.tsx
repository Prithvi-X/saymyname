'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { Badge, Button, VerifiedSeal } from '../ui';
import { CheckIcon } from '../icons';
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
  const [pushEnabled, setPushEnabled] = useState(true);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [notifSaving, setNotifSaving] = useState(false);

  useEffect(() => {
    let active = true;
    void fetch('/api/bff/v1/notifications/preferences', { credentials: 'include' })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!active || !data) return;
        if (typeof data.pushEnabled === 'boolean') setPushEnabled(data.pushEnabled);
        if (typeof data.soundEnabled === 'boolean') setSoundEnabled(data.soundEnabled);
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, []);

  const updateNotifPref = async (patch: { pushEnabled?: boolean; soundEnabled?: boolean }) => {
    const prevPush = pushEnabled;
    const prevSound = soundEnabled;
    if (patch.pushEnabled !== undefined) setPushEnabled(patch.pushEnabled);
    if (patch.soundEnabled !== undefined) setSoundEnabled(patch.soundEnabled);
    setNotifSaving(true);
    try {
      const res = await fetch('/api/bff/v1/notifications/preferences', {
        method: 'PUT',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(patch),
      });
      if (!res.ok) {
        setPushEnabled(prevPush);
        setSoundEnabled(prevSound);
      }
    } catch {
      setPushEnabled(prevPush);
      setSoundEnabled(prevSound);
    } finally {
      setNotifSaving(false);
    }
  };

  return (
    <div
      data-testid="account-security-section"
      className="rounded-[16px] border border-white/[0.07] bg-[#12151B] divide-y divide-white/[0.07] overflow-hidden"
    >
      {/* Verified Student Enrolment — clean hairline-divided rows (zero nested boxes) */}
      <div className="p-5 sm:p-6 flex flex-col">
        <h2 className="text-[16px] font-semibold text-[#F0F1EE] mb-3">
          Verification
        </h2>

        <div className="divide-y divide-white/[0.07]">
          <div className="py-3.5 flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="text-[13.5px] font-medium text-[#F0F1EE]">Age verification</p>
              <p className="text-[12px] text-[#6F7A87] mt-0.5">
                {dobSource === 'GOOGLE_PROFILE_BIRTHDAY'
                  ? 'Verified via Google · Exact date of birth stays private'
                  : 'Exact date of birth stays private'}
              </p>
            </div>
            <span className="inline-flex items-center gap-1.5 text-[13px] font-medium text-[#6DBE98]">
              <CheckIcon size={14} color="#6DBE98" aria-hidden="true" />
              18+ Verified
            </span>
          </div>

          <div className="py-3.5 flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="text-[13.5px] font-medium text-[#F0F1EE]">IITM BS enrolment</p>
              <p className="text-[12px] text-[#6F7A87] mt-0.5">
                {PROGRAMME_LABELS[programmeFamily] || programmeFamily}
                {admissionYear && entryTerm
                  ? ` · ${entryTerm} ${admissionYear}`
                  : ''}
              </p>
            </div>
            <span className="inline-flex items-center gap-1.5 text-[13px] font-medium text-[#6DBE98]">
              <CheckIcon size={14} color="#6DBE98" aria-hidden="true" />
              {credentialSource === 'IITM_ISSUED_STUDENT_EMAIL' ? 'Verified' : 'Enrolled'}
            </span>
          </div>

          {accountEmail && (
            <div className="py-3.5 flex flex-wrap items-center justify-between gap-2">
              <div className="min-w-0">
                <p className="text-[13.5px] font-medium text-[#F0F1EE]">Institutional email</p>
                <p
                  data-testid="confidential-account-email"
                  className="text-[12.5px] text-[#A6B0BC] mt-0.5 break-all"
                >
                  {accountEmail}
                </p>
              </div>
              <VerifiedSeal size={16} showLabel />
            </div>
          )}
        </div>

        <p className="text-[12px] text-[#6F7A87] pt-3 border-t border-white/[0.07]">
          Your email, roll number, and date of birth never appear on your public profile.
        </p>
      </div>

      {/* Notification Preferences */}
      <div className="p-5 sm:p-6 flex flex-col">
        <h2 className="text-[16px] font-semibold text-[#F0F1EE] mb-2">
          Notifications
        </h2>
        <div className="divide-y divide-white/[0.07]">
          <div className="py-3.5 flex items-center justify-between gap-4">
            <div>
              <p className="text-[13.5px] font-medium text-[#F0F1EE]">Push notifications</p>
              <p className="text-[12px] text-[#6F7A87] mt-0.5">
                Alerts on your linked phone for likes, matches, messages, and calls.
              </p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={pushEnabled}
              disabled={notifSaving}
              onClick={() => void updateNotifPref({ pushEnabled: !pushEnabled })}
              className={`relative w-11 h-6 rounded-full transition-colors shrink-0 ${
                pushEnabled ? 'bg-[#2F7CF6]' : 'bg-white/15'
              }`}
            >
              <span
                className={`block w-4 h-4 rounded-full bg-white transition-transform ${
                  pushEnabled ? 'translate-x-6' : 'translate-x-1'
                }`}
              />
            </button>
          </div>
          <div className="py-3.5 flex items-center justify-between gap-4">
            <div>
              <p className="text-[13.5px] font-medium text-[#F0F1EE]">Sound</p>
              <p className="text-[12px] text-[#6F7A87] mt-0.5">
                Play alert sound for incoming notifications.
              </p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={soundEnabled}
              disabled={notifSaving}
              onClick={() => void updateNotifPref({ soundEnabled: !soundEnabled })}
              className={`relative w-11 h-6 rounded-full transition-colors shrink-0 ${
                soundEnabled ? 'bg-[#2F7CF6]' : 'bg-white/15'
              }`}
            >
              <span
                className={`block w-4 h-4 rounded-full bg-white transition-transform ${
                  soundEnabled ? 'translate-x-6' : 'translate-x-1'
                }`}
              />
            </button>
          </div>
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
