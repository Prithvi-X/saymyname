import type { Metadata } from 'next';
import React from 'react';
import Link from 'next/link';
import { LegalDocumentLayout } from '../../components/public';

export const metadata: Metadata = {
  title: 'Terms of Use',
  description:
    'Independent platform status, strict 18+ and non-campus BS eligibility criteria, member conduct rules, and pre-launch governance for SayMyName.in.',
  alternates: {
    canonical: '/terms',
  },
};

const TERMS_SECTIONS = [
  { id: 'independent-status', title: '1. Independent Platform Status' },
  { id: 'eligibility-criteria', title: '2. Strict 18+ & Enrolment Eligibility' },
  { id: 'respectful-conduct', title: '3. Respectful Conduct & Anti-Scraping Rules' },
  { id: 'service-finalisation', title: '4. Service Availability & Pre-Launch Legal Finalisation' },
] as const;

export default function TermsPage() {
  return (
    <LegalDocumentLayout
      eyebrow="Terms of Use"
      title="Platform Eligibility & Member Conduct"
      subtitle="Core participation conditions for SayMyName.in Phase 1."
      statusLabel="Pre-launch terms status · Formal entity & dispute provisions pending final legal review"
      sections={TERMS_SECTIONS}
    >
      <section id="independent-status" className="py-7 first:pt-0 scroll-mt-24">
        <h2 className="text-lg font-semibold text-[#F1F5FB] mb-3">
          1. Independent Platform Status
        </h2>
        <p className="text-sm sm:text-[15px] text-[#B6C3D6] leading-relaxed">
          SayMyName.in is operated as an independent dating-first service for adult learners in IIT
          Madras non-campus BS programmes. It is not owned, endorsed, managed, or verified by the
          Indian Institute of Technology Madras.
        </p>
      </section>

      <section id="eligibility-criteria" className="py-7 scroll-mt-24">
        <h2 className="text-lg font-semibold text-[#F1F5FB] mb-3">
          2. Strict 18+ &amp; Enrolment Eligibility
        </h2>
        <p className="text-sm sm:text-[15px] text-[#B6C3D6] leading-relaxed">
          To create or maintain an account you must be at least 18 years old and actively enrolled
          in one of the four approved Phase 1 non-campus BS programme families as described on our{' '}
          <Link
            href="/eligibility"
            className="text-[#6BB5FF] underline hover:text-[#F1F5FB] ps-focus-ring rounded-[4px]"
          >
            Eligibility Guide
          </Link>
          . Misrepresenting age, institutional status, or identity will result in denial or
          suspension of access.
        </p>
      </section>

      <section id="respectful-conduct" className="py-7 scroll-mt-24">
        <h2 className="text-lg font-semibold text-[#F1F5FB] mb-3">
          3. Respectful Conduct &amp; Anti-Scraping Rules
        </h2>
        <p className="text-sm sm:text-[15px] text-[#B6C3D6] leading-relaxed">
          Members agree not to harass other users, distribute private profile photos or chat
          contents outside the platform, impersonate another learner, or run automated scraping
          against profile or messaging endpoints. Any reported harassment or safety abuse is
          subject to moderation action including immediate account suspension.
        </p>
      </section>

      <section id="service-finalisation" className="py-7 last:pb-0 scroll-mt-24">
        <h2 className="text-lg font-semibold text-[#F1F5FB] mb-3">
          4. Service Availability &amp; Pre-Launch Legal Finalisation
        </h2>
        <p className="text-sm sm:text-[15px] text-[#B6C3D6] leading-relaxed">
          SayMyName is currently in structured phased rollout. Formal operating entity disclosures and
          binding consumer dispute provisions are undergoing pre-launch legal review prior to open
          public launch.
        </p>
      </section>
    </LegalDocumentLayout>
  );
}
