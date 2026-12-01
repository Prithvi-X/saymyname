import React from 'react';
import Link from 'next/link';
import { Button } from '../ui';

const PROGRAMME_FAMILIES = [
  {
    code: 'BS · DS',
    title: 'BS in Data Science and Applications',
    pathways: 'Foundation · Diploma · Degree',
    detail: 'Statistics, machine learning, programming, and applied data systems.',
  },
  {
    code: 'BS · ES',
    title: 'BS in Electronic Systems',
    pathways: 'Foundation · Diploma · Degree',
    detail: 'Digital design, embedded hardware, circuits, and signal analysis.',
  },
  {
    code: 'BS · AST',
    title: 'BS in Aeronautics and Space Technology',
    pathways: 'Approved Cohort Track',
    detail: 'Flight mechanics, orbital principles, propulsion, and aerospace engineering.',
  },
  {
    code: 'BS · MDS',
    title: 'BS in Management and Data Science',
    pathways: 'Approved Cohort Track',
    detail: 'Quantitative management, analytics, operations, and decision systems.',
  },
];

const VERIFICATION_GATES = [
  {
    step: '01',
    title: 'Institutional Domain & Password',
    desc: 'Register with an approved IIT Madras non-campus BS study inbox and confirm ownership via expiring one-time code.',
  },
  {
    step: '02',
    title: 'Strict 18+ Adult Eligibility',
    desc: 'SayMyName enforces an 18+ adult boundary independent of IITM programme admission age.',
  },
  {
    step: '03',
    title: 'Enrolment Review Boundary',
    desc: 'Programme family and Foundation, Diploma, or Degree level enter review — domain strings alone never grant verification.',
  },
  {
    step: '04',
    title: 'Guided Draft & Genuine Portrait',
    desc: 'Save profile drafts freely while setting up, then upload at least one portrait into private storage before entering Discover.',
  },
];

const CONSENT_INVARIANTS = [
  {
    label: 'MUTUAL MATCH GATE',
    title: 'A Like is never permission to message',
    body: 'Direct chat opens only after two verified adults express mutual interest. Unilateral outreach, open public directories, and stranger DMs do not exist.',
  },
  {
    label: 'BILATERAL SHARED SPACES',
    title: 'Every call, game, and date requires consent',
    body: 'Voice notes, live audio sessions, cohort mini-games, and scheduled virtual dates require an explicit invitation and explicit partner acceptance.',
  },
  {
    label: 'RELATIONSHIP MODE',
    title: 'Two affirmative actions to pair, one to leave',
    body: 'Activating Relationship Mode pauses active Discover visibility while opening shared milestones and journals. Either partner can exit independently at any time.',
  },
  {
    label: 'LOCATION & MEDIA HYGIENE',
    title: 'City & state only · Short-lived media links',
    body: 'Exact coordinates are never collected. Portrait images remain inside private storage buckets served via short-lived authorised signatures.',
  },
];

/**
 * Archived Pre-Phase-5 Legacy Homepage preserved for emergency rollback reference.
 */
export function LegacyHomePageArchive() {
  return (
    <div className="bg-void text-chalk font-ui smn-stage-wrap">
      <section className="relative border-b border-edge smn-ambient-hero overflow-hidden">
        <div
          aria-hidden="true"
          className="pointer-events-none hidden md:block absolute -top-24 -right-24 w-[520px] h-[520px] rounded-[16px] smn-hero-plane-a"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none hidden lg:block absolute top-14 right-[10%] w-[380px] h-[380px] rounded-[16px] smn-hero-plane-b smn-ambient-breathe"
        />
        <div className="relative container-wide py-12 sm:py-16 lg:py-24 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          <div className="lg:col-span-7 flex flex-col gap-6">
            <h1 className="text-3xl sm:text-4xl lg:text-[3.1rem] font-semibold tracking-[-0.03em] leading-[1.08] text-chalk">
              Intentional dating across distance, built around verified peers and mutual consent.
            </h1>
            <p className="text-base sm:text-lg text-silver leading-relaxed max-w-2xl">
              Remote degrees bridge cities and terms, yet rarely leave room for thoughtful
              personal connection. SayMyName connects verified adult learners (18+) in IIT
              Madras&apos;s four non-campus BS programmes.
            </p>
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Link href="/onboarding">
                <Button variant="primary" size="lg">
                  Create Account
                </Button>
              </Link>
              <Link href="/eligibility">
                <Button variant="secondary" size="lg">
                  Explore Eligibility
                </Button>
              </Link>
            </div>
          </div>
          <div className="lg:col-span-5">
            <div className="relative bg-coal/92 border border-edge rounded-[12px] p-6 sm:p-7 smn-surface-elevated">
              <div className="space-y-2.5 text-xs">
                {VERIFICATION_GATES.map((g) => (
                  <div key={g.step} className="px-3 py-2 bg-iron/70 border border-edge rounded-[6px]">
                    <p className="text-chalk font-semibold">{g.title}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>
      <section className="container-wide py-12 grid grid-cols-1 md:grid-cols-2 gap-4">
        {PROGRAMME_FAMILIES.map((p) => (
          <div key={p.code} className="bg-coal border border-edge rounded-[10px] p-5">
            <h2 className="text-base font-semibold text-chalk">{p.title}</h2>
            <p className="text-sm text-silver mt-1">{p.detail}</p>
          </div>
        ))}
        {CONSENT_INVARIANTS.map((c) => (
          <div key={c.label} className="bg-coal border border-edge rounded-[10px] p-5">
            <h3 className="text-base font-semibold text-chalk">{c.title}</h3>
            <p className="text-sm text-silver mt-1">{c.body}</p>
          </div>
        ))}
      </section>
    </div>
  );
}
