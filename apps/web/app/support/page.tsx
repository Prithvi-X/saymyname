import type { Metadata } from 'next';
import React from 'react';
import Link from 'next/link';
import { getConfiguredSupportEmail } from '../../lib/public-config';
import { PublicPageHeader, PublicSection } from '../../components/public';

export const metadata: Metadata = {
  title: 'Member Support & Account Recovery',
  description:
    'Password reset, verification review status lookup, and safety escalation resources for SayMyName.in members.',
  alternates: {
    canonical: '/support',
  },
};

const SUPPORT_FAQ_ITEMS = [
  {
    category: 'Account access',
    question: 'How do I recover my password or active sessions?',
    answer:
      'Use Reset Password to receive a single-use institutional recovery link at your registered IIT Madras BS email. Resetting your password automatically invalidates older active sessions.',
  },
  {
    category: 'Email verification',
    question: 'Which email domains can receive verification OTP codes?',
    answer:
      'Only approved IIT Madras non-campus BS study inboxes (@study.iitm.ac.in, @ds.study.iitm.ac.in, and @es.study.iitm.ac.in) are accepted. Campus @iitm.ac.in and @smail.iitm.ac.in accounts are outside Phase 1 scope.',
  },
  {
    category: 'Student verification',
    question: 'Why does Discover stay locked right after email OTP confirmation?',
    answer:
      'Email confirmation verifies inbox ownership only. Access to Discover requires both 18+ eligibility confirmation and separate student enrolment review before verification completes.',
  },
  {
    category: 'Profile and photos',
    question: 'Who can see my portrait photos and what stays hidden?',
    answer:
      'Portraits reside in private R2 storage delivered only via short-lived authorised links to eligible members. Your institutional email prefix, roll number, and exact birth date are never displayed on profile cards.',
  },
  {
    category: 'Matches and conversations',
    question: 'When can I send a private message, audio call, or Together invite?',
    answer:
      'Text chat and voice notes open strictly after two verified peers match mutually. Live audio calls and Together games or virtual dates require an explicit invitation and explicit acceptance.',
  },
  {
    category: 'Reporting and safety',
    question: 'How do I stop contact or report a member immediately?',
    answer:
      'Open the options menu on any Discover profile, Match, or Conversation to Block, Unmatch, or submit a moderation Report. Blocking terminates match and message access on the server immediately.',
  },
  {
    category: 'Privacy and deletion',
    question: 'How can I pause visibility or request account deletion?',
    answer:
      'Signed-in members can pause Discover visibility, exit Relationship Mode independently, revoke other sessions, or initiate account deletion from Account Security in Profile settings.',
  },
] as const;

export default function SupportPage() {
  const supportEmail = getConfiguredSupportEmail() ?? 'support@saymyname.in';

  return (
    <div className="flex-1 bg-[#070B16] text-[#F1F5FB] font-ui overflow-x-clip">
      <PublicPageHeader
        eyebrow="Member support"
        title="How can we help?"
        description="Self-service account recovery, verification status lookup, and verified safety guidance."
        fieldVariant="ambient"
        fieldIntensity="low"
      />

      {/* Primary Self-Service Recovery Paths */}
      <PublicSection eyebrow="Account & Verification" title="Direct self-service actions">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="rounded-[12px] border border-[#2B4266] bg-[#0D172A] p-6 flex flex-col justify-between gap-5">
            <div>
              <h3 className="text-base font-semibold text-[#F1F5FB] mb-2">
                Password &amp; session recovery
              </h3>
              <p className="text-sm text-[#B6C3D6] leading-relaxed">
                Issue a single-use recovery link to your registered institutional study email and
                clear older active sessions.
              </p>
            </div>
            <div>
              <Link
                href="/forgot-password"
                className="min-h-[48px] px-5 inline-flex items-center justify-center rounded-[8px] border border-[#6489C4] bg-[#14213A] hover:bg-[#1B2C49] text-sm font-medium text-[#F1F5FB] transition-colors ps-focus-ring"
              >
                Reset Password
              </Link>
            </div>
          </div>

          <div className="rounded-[12px] border border-[#2B4266] bg-[#0D172A] p-6 flex flex-col justify-between gap-5">
            <div>
              <h3 className="text-base font-semibold text-[#F1F5FB] mb-2">
                Verification review status
              </h3>
              <p className="text-sm text-[#B6C3D6] leading-relaxed">
                Sign in to inspect your current onboarding stage, check enrolment review status, or
                complete draft profile details.
              </p>
            </div>
            <div>
              <Link
                href="/onboarding"
                className="min-h-[48px] px-5 inline-flex items-center justify-center rounded-[8px] border border-[#6489C4] bg-[#14213A] hover:bg-[#1B2C49] text-sm font-medium text-[#F1F5FB] transition-colors ps-focus-ring"
              >
                Check Verification Status
              </Link>
            </div>
          </div>
        </div>
      </PublicSection>

      {/* Support Categories & Accessible Accordions */}
      <PublicSection
        surface="deep"
        eyebrow="Common Questions"
        title="Platform help by subject"
      >
        <div className="border-t border-[#2B4266] divide-y divide-[#2B4266]">
          {SUPPORT_FAQ_ITEMS.map((item) => (
            <details key={item.question} className="group py-2">
              <summary className="cursor-pointer list-none min-h-[48px] py-2 flex items-center justify-between gap-4 text-left ps-focus-ring rounded-[6px]">
                <div className="flex flex-col sm:flex-row sm:items-baseline gap-1 sm:gap-3">
                  <span className="text-xs font-medium text-[#6BB5FF] shrink-0 sm:w-44">
                    {item.category}
                  </span>
                  <span className="text-sm sm:text-base font-medium text-[#F1F5FB] group-hover:text-[#6BB5FF] transition-colors">
                    {item.question}
                  </span>
                </div>
                <svg
                  width="18"
                  height="18"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  aria-hidden="true"
                  className="shrink-0 text-[#8797B0] transition-transform duration-150 group-open:rotate-180"
                >
                  <path d="m6 9 6 6 6-6" />
                </svg>
              </summary>
              <p className="pb-3 pt-1 sm:pl-[11.75rem] text-sm text-[#B6C3D6] leading-relaxed max-w-3xl">
                {item.answer}
              </p>
            </details>
          ))}
        </div>
      </PublicSection>

      {/* Direct Support Contact & Safety Route */}
      <PublicSection
        borderBottom={false}
        eyebrow="Direct Contact & Safety"
        title="Safety reporting & support mailbox"
      >
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-8 text-sm text-[#B6C3D6] leading-relaxed space-y-3">
            {supportEmail ? (
              <p>
                For verification review questions, privacy requests, or urgent safety concerns, write
                to{' '}
                <a
                  href={`mailto:${supportEmail}`}
                  className="text-[#6BB5FF] font-semibold underline hover:text-[#F1F5FB] ps-focus-ring rounded-[4px]"
                >
                  {supportEmail}
                </a>
                .
              </p>
            ) : (
              <p>
                A monitored public support mailbox is not yet active on this environment. Inside the
                app, immediate blocking and reporting remain available across Discover, Matches, and
                Conversations.
              </p>
            )}
            <p className="text-[#8797B0]">
              Review our complete{' '}
              <Link
                href="/safety"
                className="text-[#6BB5FF] underline hover:text-[#F1F5FB] ps-focus-ring rounded-[4px]"
              >
                Safety &amp; Consent rules
              </Link>{' '}
              and{' '}
              <Link
                href="/privacy"
                className="text-[#6BB5FF] underline hover:text-[#F1F5FB] ps-focus-ring rounded-[4px]"
              >
                Privacy Notice
              </Link>{' '}
              for full details on enforced controls and data handling.
            </p>
          </div>

          <div className="lg:col-span-4 flex flex-wrap lg:justify-end">
            <Link
              href="/safety"
              className="min-h-[48px] px-5 inline-flex items-center justify-center rounded-[8px] border border-[#48699B] bg-[#0D172A] hover:bg-[#14213A] text-sm font-medium text-[#F1F5FB] transition-colors ps-focus-ring"
            >
              Read Safety Guidelines
            </Link>
          </div>
        </div>
      </PublicSection>
    </div>
  );
}
