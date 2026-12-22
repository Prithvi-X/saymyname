import type { Metadata } from 'next';
import React from 'react';
import Link from 'next/link';
import { getConfiguredSupportEmail } from '../../lib/public-config';
import { LegalDocumentLayout } from '../../components/public';

export const metadata: Metadata = {
  title: 'Privacy Notice',
  description:
    'How SayMyName handles IIT Madras BS institutional email data, age and enrolment verification evidence, private portrait storage, and member privacy controls.',
  alternates: {
    canonical: '/privacy',
  },
};

const PRIVACY_SECTIONS = [
  { id: 'account-verification', title: '1. Account & Institutional Verification Data' },
  { id: 'profile-media', title: '2. Dating Profile & Media Controls' },
  { id: 'private-communications', title: '3. Private Communications & Security Logging' },
  { id: 'governance-requests', title: '4. Governance & Privacy Requests' },
] as const;

export default function PrivacyPage() {
  const supportEmail = getConfiguredSupportEmail() ?? 'support@saymyname.in';

  return (
    <LegalDocumentLayout
      eyebrow="Privacy Notice"
      title="How SayMyName handles your data"
      subtitle="Independent Phase 1 privacy commitments governing onboarding, eligibility records, and dating interactions."
      statusLabel="Pre-launch policy status · Formal entity & statutory update date pending final review"
      sections={PRIVACY_SECTIONS}
    >
      <section id="account-verification" className="py-7 first:pt-0 scroll-mt-24">
        <h2 className="text-lg font-semibold text-[#F1F5FB] mb-3">
          1. Account &amp; Institutional Verification Data
        </h2>
        <div className="space-y-3 text-sm sm:text-[15px] text-[#B6C3D6] leading-relaxed">
          <p>
            We collect your approved IIT Madras BS institutional Google Workspace identity and study
            email address, an optional salted cryptographic password hash, your BS programme family
            (derived automatically from your verified institutional email domain), optional admission
            cohort metadata when supported by your student address format (keeping numeric student
            roll sequences private and never published), and your 18+ age eligibility check outcome.
            During IITM Google onboarding, if you grant permission to the Google People API birthday
            scope (<code className="text-[#8CE7FF]">user.birthday.read</code>), we read your
            Google profile birth date solely to verify 18+ eligibility privately; if declined or
            incomplete, you can submit your date of birth manually. Neither your exact date of
            birth nor Google account data is ever exposed publicly, shared with advertisers, or used
            for model training. Non-government verification case evidence, when submitted, is stored
            inside private access-controlled Cloudflare R2 storage with time-bounded retention
            schedules.
          </p>
          <p className="text-[#F1F5FB]">
            SayMyName does not collect or accept government-issued identity documents in the current
            release.
          </p>
        </div>
      </section>

      <section id="profile-media" className="py-7 scroll-mt-24">
        <h2 className="text-lg font-semibold text-[#F1F5FB] mb-3">
          2. Dating Profile &amp; Media Controls
        </h2>
        <div className="space-y-3 text-sm sm:text-[15px] text-[#B6C3D6] leading-relaxed">
          <p>
            Discover profiles show only what you intentionally publish: a chosen display name (never
            your institutional email prefix or roll number), optional academic context, coarse city
            and state, interests, prompts, and portrait photographs uploaded to private R2 storage
            and delivered via short-lived signed links. Precise GPS coordinates are never collected.
          </p>
        </div>
      </section>

      <section id="private-communications" className="py-7 scroll-mt-24">
        <h2 className="text-lg font-semibold text-[#F1F5FB] mb-3">
          3. Private Communications &amp; Security Logging
        </h2>
        <div className="space-y-3 text-sm sm:text-[15px] text-[#B6C3D6] leading-relaxed">
          <p>
            One-to-one messages, voice notes, audio call rooms, and Relationship Mode entries exist
            strictly for verified mutual matches. Audio calls are not recorded by default. Private
            communications are never shared with advertisers or used to train machine learning models.
          </p>
        </div>
      </section>

      <section id="governance-requests" className="py-7 last:pb-0 scroll-mt-24">
        <h2 className="text-lg font-semibold text-[#F1F5FB] mb-3">
          4. Governance &amp; Privacy Requests
        </h2>
        <div className="space-y-3 text-sm sm:text-[15px] text-[#B6C3D6] leading-relaxed">
          <p>
            You can pause Discover visibility, withdraw likes, unmatch, exit Relationship Mode, or
            revoke active sessions directly from account settings, or initiate account deletion from
            Account Security in Profile settings.
          </p>
          <p className="text-[#F1F5FB] pt-1">
            Grievance &amp; Privacy Contact:{' '}
            <a
              href={`mailto:${supportEmail}`}
              className="text-[#6BB5FF] underline hover:text-[#F1F5FB] ps-focus-ring rounded-[4px]"
            >
              {supportEmail}
            </a>
          </p>
          <p className="text-[#8797B0] text-sm">
            Grievance, safety, and data-deletion requests sent to{' '}
            <a
              href={`mailto:${supportEmail}`}
              className="text-[#6BB5FF] underline hover:text-[#F1F5FB] ps-focus-ring rounded-[4px]"
            >
              {supportEmail}
            </a>{' '}
            are acknowledged within 24–48 hours and addressed as promptly as possible in accordance
            with applicable Indian IT and data-protection rules. For account recovery and FAQs, see{' '}
            <Link
              href="/support"
              className="text-[#6BB5FF] underline hover:text-[#F1F5FB] ps-focus-ring rounded-[4px]"
            >
              Member Support
            </Link>
            .
          </p>
        </div>
      </section>
    </LegalDocumentLayout>
  );
}
