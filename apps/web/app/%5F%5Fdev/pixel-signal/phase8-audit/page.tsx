'use client';

import React, { Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { AccountLifecycleState, ProgrammeFamily } from '@saymyname/contracts';
import Navbar from '../../../../components/Navbar';
import BottomNav from '../../../../components/BottomNav';
import MemberSessionHydrator from '../../../../components/MemberSessionHydrator';
import { AuthProvider, type UserContext } from '../../../../lib/auth-context';
import MatchesPage from '../../../(app)/matches/page';
import ChatsPage from '../../../(app)/chats/page';

const SYNTHETIC_ACTIVE_MEMBER: UserContext = {
  id: 'synthetic-member-qa-01',
  email: 'synthetic.member@ds.study.iitm.ac.in',
  displayName: 'Meera Krishnan',
  accountStatus: 'ACTIVE',
  emailVerified: true,
  hasPassword: true,
  lifecycleState: AccountLifecycleState.ACTIVE_MEMBER,
  eligibility: {
    ageStatus: 'VERIFIED',
    studentStatus: 'VERIFIED',
    programmeFamily: ProgrammeFamily.DATA_SCIENCE_APPLICATIONS,
    pathwayCode: 'diploma',
    discoveryEligible: true,
  },
  profile: {
    id: 'synthetic-member-profile-01',
    displayName: 'Meera Krishnan',
    profileStatus: 'PUBLISHED',
    isPublished: true,
    isPaused: false,
  },
};

function Phase8AuditInner() {
  const params = useSearchParams();
  const page = params.get('page') === 'chats' ? 'chats' : 'matches';

  return (
    <AuthProvider>
      <MemberSessionHydrator initialUser={SYNTHETIC_ACTIVE_MEMBER}>
        <div className="min-h-screen bg-[#070B16] text-[#F1F5FB] font-ui flex flex-col">
          <Navbar />
          <div className="flex-1 min-h-0 flex flex-col">
            {page === 'chats' ? <ChatsPage /> : <MatchesPage />}
          </div>
          <BottomNav />
        </div>
      </MemberSessionHydrator>
    </AuthProvider>
  );
}

/**
 * Dev-only member QA audit mount rendering the real production MatchesPage and ChatsPage
 * components inside MemberSessionHydrator without any synthetic debug overlay.
 * Blocked strictly in production via NODE_ENV guard and `__dev/pixel-signal/layout.tsx` notFound().
 */
export default function PixelSignalPhase8AuditPage() {
  if (process.env.NODE_ENV === 'production') {
    return null;
  }
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#070B16]" />}>
      <Phase8AuditInner />
    </Suspense>
  );
}
