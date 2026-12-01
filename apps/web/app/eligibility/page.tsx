import type { Metadata } from 'next';
import React from 'react';
import Link from 'next/link';
import { PublicPageHeader, PublicSection } from '../../components/public';

export const metadata: Metadata = {
  title: 'Eligibility Guide — Phase 1 IIT Madras BS Scope',
  description:
    'Review Phase 1 eligibility: verified adults aged 18+ actively enrolled in the four approved IIT Madras non-campus BS programme families. Institutional inbox confirmation precedes manual review.',
  alternates: {
    canonical: '/eligibility',
  },
};

const APPROVED_FAMILIES = [
  {
    name: 'BS in Data Science and Applications',
    levels: 'Foundation · Diploma · Degree',
    detail: 'Open to verified adult learners actively enrolled at any recognised BS-DSA level.',
  },
  {
    name: 'BS in Electronic Systems',
    levels: 'Foundation · Diploma · Degree',
    detail: 'Open to verified adult learners currently enrolled in the Electronic Systems track.',
  },
  {
    name: 'BS in Aeronautics and Space Technology',
    levels: 'Foundation · Diploma · Degree',
    detail: 'Included among the four approved Phase 1 non-campus BS programme families.',
  },
  {
    name: 'BS in Management and Data Science',
    levels: 'Foundation · Diploma · Degree',
    detail: 'Included among the four approved Phase 1 non-campus BS programme families.',
  },
] as const;

const PROTECTED_IDENTITY_FIELDS = [
  'Exact birth date (only 18+ eligibility is verified; exact DOB is withheld from Discover cards)',
  'Student roll numbers and institutional registry numbers',
  'Confidential student verification evidence and case notes',
  'Institutional email prefixes, full email addresses, and account identifiers',
] as const;

export default function EligibilityPage() {
  return (
    <div className="flex-1 bg-[#070B16] text-[#F1F5FB] font-ui overflow-x-clip">
      <PublicPageHeader
        eyebrow="Phase 1 cohort scope"
        title="Eligibility"
        description="SayMyName is currently available to verified adults enrolled in four approved IIT Madras non-campus BS programme families."
        fieldVariant="ambient"
        fieldIntensity="low"
      />

      {/* Approved Four Programme Families — Clean Editorial List */}
      <PublicSection
        eyebrow="Approved Pathways"
        title="Four IIT Madras non-campus BS programme families"
        description="No other universities, external institutions, or campus-only degrees are included in Phase 1."
      >
        <div className="border-t border-[#2B4266] divide-y divide-[#2B4266]">
          {APPROVED_FAMILIES.map((family) => (
            <div
              key={family.name}
              className="py-5 grid grid-cols-1 md:grid-cols-12 gap-2 md:gap-6 items-start"
            >
              <div className="md:col-span-5">
                <h3 className="text-base font-semibold text-[#F1F5FB]">{family.name}</h3>
                <p className="text-xs text-[#6BB5FF] mt-1">{family.levels}</p>
              </div>
              <p className="md:col-span-7 text-sm text-[#B6C3D6] leading-relaxed">
                {family.detail}
              </p>
            </div>
          ))}
        </div>
      </PublicSection>

      {/* Adult Age & Email vs Enrolment Review */}
      <PublicSection surface="deep" eyebrow="Verification Stages" title="How eligibility is confirmed">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 lg:gap-12">
          <div className="flex flex-col gap-3">
            <h3 className="text-base font-semibold text-[#F1F5FB]">18+ adult boundary</h3>
            <p className="text-sm text-[#B6C3D6] leading-relaxed">
              Members must be at least 18 years old at registration regardless of admission age into
              Foundation coursework. Eligibility is enforced on the server before dating routes
              unlock, and exact birth dates are never shown on public profile cards.
            </p>
          </div>

          <div className="flex flex-col gap-3">
            <h3 className="text-base font-semibold text-[#F1F5FB]">
              Institutional email confirmation vs enrolment review
            </h3>
            <p className="text-sm text-[#B6C3D6] leading-relaxed">
              Account sign-up accepts approved IIT Madras BS study domains:{' '}
              <span className="font-mono text-xs text-[#F1F5FB]">@study.iitm.ac.in</span>,{' '}
              <span className="font-mono text-xs text-[#F1F5FB]">@ds.study.iitm.ac.in</span>, and{' '}
              <span className="font-mono text-xs text-[#F1F5FB]">@es.study.iitm.ac.in</span>.
              Campus/faculty domains (<span className="font-mono text-xs">@iitm.ac.in</span>,{' '}
              <span className="font-mono text-xs">@smail.iitm.ac.in</span>) are outside scope.
            </p>
            <p className="text-sm text-[#B6C3D6] leading-relaxed">
              Confirming an expiring email OTP verifies inbox ownership only and{' '}
              <strong className="text-[#F1F5FB] font-medium">
                never grants Discover access by itself
              </strong>
              . Submitted age and enrolment details enter confidential manual verification review (
              <span className="text-[#E6BC69]">pending review</span>), with resubmit support if
              clarification is needed.
            </p>
          </div>
        </div>
      </PublicSection>

      {/* Protected Identifiers & Independent Disclosure */}
      <PublicSection
        borderBottom={false}
        eyebrow="Identity Privacy"
        title="Information withheld from public profiles"
      >
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
          <ul className="lg:col-span-7 border-t border-[#2B4266] divide-y divide-[#2B4266]">
            {PROTECTED_IDENTITY_FIELDS.map((item) => (
              <li key={item} className="py-3.5 text-sm text-[#B6C3D6] leading-relaxed">
                {item}
              </li>
            ))}
          </ul>

          <div className="lg:col-span-5 rounded-[12px] border border-[#2B4266] bg-[#0D172A] p-6 flex flex-col gap-4">
            <h3 className="text-base font-semibold text-[#F1F5FB]">
              Independent platform notice
            </h3>
            <p className="text-sm text-[#B6C3D6] leading-relaxed">
              SayMyName.in is an independent platform. It is not owned, endorsed, operated by, or
              officially affiliated with IIT Madras.
            </p>
            <div className="flex flex-wrap gap-3 pt-1">
              <Link
                href="/onboarding"
                className="min-h-[46px] px-5 inline-flex items-center justify-center rounded-[8px] bg-[#1263CC] hover:bg-[#0F56B5] active:bg-[#0D4A9E] text-white text-sm font-semibold transition-colors ps-focus-ring"
              >
                Create Account
              </Link>
              <Link
                href="/safety"
                className="min-h-[46px] px-5 inline-flex items-center justify-center rounded-[8px] border border-[#48699B] bg-[#14213A] hover:bg-[#1B2C49] text-[#F1F5FB] text-sm font-medium transition-colors ps-focus-ring"
              >
                Read Safety Guidelines
              </Link>
            </div>
          </div>
        </div>
      </PublicSection>
    </div>
  );
}
