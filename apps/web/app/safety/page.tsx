import type { Metadata } from 'next';
import React from 'react';
import Link from 'next/link';
import { ConnectionSignalStudy } from '../../components/pixel-signal/PixelSignalStudies';
import { PublicPageHeader, PublicSection } from '../../components/public';

export const metadata: Metadata = {
  title: 'Safety Architecture & Consent Rules',
  description:
    'Learn how SayMyName enforces server-side eligibility checks, mutual-match messaging gates, instant block and unmatch isolation, coarse city/state privacy, and private portrait media links.',
  alternates: {
    canonical: '/safety',
  },
};

const SAFETY_CONTROLS = [
  {
    heading: 'Block a peer',
    detail:
      'Executes atomically on the server: ends any active match, closes conversation access, removes discovery visibility in both directions, and stops any Relationship Mode session.',
  },
  {
    heading: 'Report safety or conduct issues',
    detail:
      'Accessible from Discover profile options, Matches, and conversation menus across verified safety categories including harassment, impersonation, suspected minors, and offline safety concerns for moderation review.',
  },
  {
    heading: 'Unmatch quietly',
    detail:
      'Ends an active match and closes conversation access cleanly between both members without filing a moderation report.',
  },
  {
    heading: 'Exit Relationship Mode independently',
    detail:
      'Activating Relationship Mode requires two independent affirmative actions; leaving or pausing requires only one partner decision at any time.',
  },
] as const;

export default function SafetyPage() {
  return (
    <div className="flex-1 bg-[#070B16] text-[#F1F5FB] font-ui overflow-x-clip">
      <PublicPageHeader
        eyebrow="Trust, safety & consent"
        title="Connection should always be a choice."
        description="Every interaction gate in SayMyName is enforced on the server before messaging, voice notes, calling, or shared Relationship spaces unlock."
        fieldVariant="member"
        fieldIntensity="low"
        aside={
          <div className="w-full max-w-[320px] rounded-[12px] border border-[#2B4266] bg-[#0D172A]/95 p-5 flex flex-col items-center gap-3">
            <ConnectionSignalStudy state="aligned" />
            <p className="text-xs text-[#B6C3D6] text-center">
              Private communication opens only when mutual consent aligns.
            </p>
          </div>
        }
      />

      {/* Mutual Consent & Private Interest */}
      <PublicSection
        eyebrow="Matching & Interest"
        title="How consent governs discovery and messaging"
      >
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 lg:gap-12">
          <div className="border-t border-[#2B4266] pt-4 flex flex-col gap-2.5">
            <h3 className="text-base font-semibold text-[#F1F5FB]">Private interest &amp; matching</h3>
            <p className="text-sm text-[#B6C3D6] leading-relaxed">
              Sending a Like is private and never opens a conversation on its own. Passing a profile
              never notifies the other peer. If you sent a pending Like and change your mind before
              it is returned, you may withdraw it from Sent Likes.
            </p>
          </div>

          <div className="border-t border-[#2B4266] pt-4 flex flex-col gap-2.5">
            <h3 className="text-base font-semibold text-[#F1F5FB]">
              Messaging, calls &amp; Together permissions
            </h3>
            <p className="text-sm text-[#B6C3D6] leading-relaxed">
              One-to-one messaging and voice notes become available strictly upon mutual match — there
              are no stranger DMs or open public directories. Live audio calls (with no default
              recording) and Together games or virtual dates require an explicit invitation and
              explicit acceptance before starting.
            </p>
          </div>
        </div>
      </PublicSection>

      {/* Blocking, Reporting & Unmatching */}
      <PublicSection
        surface="deep"
        eyebrow="Member Boundaries"
        title="Blocking, reporting, unmatching & Relationship exit"
      >
        <div className="border-t border-[#2B4266] divide-y divide-[#2B4266]">
          {SAFETY_CONTROLS.map((ctrl) => (
            <div
              key={ctrl.heading}
              className="py-5 grid grid-cols-1 md:grid-cols-12 gap-2 md:gap-6 items-start"
            >
              <h3 className="md:col-span-4 text-base font-semibold text-[#F1F5FB]">
                {ctrl.heading}
              </h3>
              <p className="md:col-span-8 text-sm text-[#B6C3D6] leading-relaxed">
                {ctrl.detail}
              </p>
            </div>
          ))}
        </div>
      </PublicSection>

      {/* Media Hygiene & Server Isolation */}
      <PublicSection
        borderBottom={false}
        eyebrow="Infrastructure Privacy"
        title="Media isolation & location boundaries"
      >
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-8 flex flex-col gap-3 text-sm text-[#B6C3D6] leading-relaxed">
            <p>
              Discover profiles use coarse self-declared city and state labels only; real-time GPS
              tracking or exact coordinates are never collected. Portrait photographs and verification
              records remain inside private Cloudflare R2 storage served only through short-lived
              authorised signed links.
            </p>
            <p>
              Private chats, voice notes, audio rooms, and Relationship Mode entries are never shared
              for advertising or used for external model training.
            </p>
          </div>

          <div className="lg:col-span-4 flex flex-wrap lg:flex-col gap-3">
            <Link
              href="/privacy"
              className="min-h-[46px] px-5 inline-flex items-center justify-center rounded-[8px] border border-[#48699B] bg-[#0D172A] hover:bg-[#14213A] text-sm font-medium text-[#F1F5FB] transition-colors ps-focus-ring"
            >
              Read Privacy Notice
            </Link>
            <Link
              href="/support"
              className="min-h-[46px] px-5 inline-flex items-center justify-center rounded-[8px] border border-[#2B4266] bg-[#14213A] hover:bg-[#1B2C49] text-sm font-medium text-[#B6C3D6] hover:text-[#F1F5FB] transition-colors ps-focus-ring"
            >
              Contact Support
            </Link>
          </div>
        </div>
      </PublicSection>
    </div>
  );
}
