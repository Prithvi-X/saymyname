'use client';

import React, { useState } from 'react';
import { AccountLifecycleState } from '@saymyname/contracts';
import Navbar from '../../../../components/Navbar';
import BottomNav from '../../../../components/BottomNav';
import PublicFooter from '../../../../components/PublicFooter';
import MemberSessionHydrator from '../../../../components/MemberSessionHydrator';
import { AuthProvider, type UserContext } from '../../../../lib/auth-context';
import {
  Avatar,
  Badge,
  Button,
  Dialog,
  Divider,
  EmptyState,
  Input,
  IntervalEmptyComposition,
  PageHeader,
  PasswordInput,
  Skeleton,
  StructuredListRow,
  Tabs,
} from '../../../../components/ui';
import { HeartIcon, ShieldIcon } from '../../../../components/icons';
import { PixelEmptyStateStudy } from '../../../../components/pixel-signal/PixelSignalStudies';

const SYNTHETIC_MEMBER_USER: UserContext = {
  id: 'synthetic-audit-member',
  email: 'synthetic.learner@study.iitm.ac.in',
  displayName: 'Meera Krishnan',
  accountStatus: 'ACTIVE',
  emailVerified: true,
  hasPassword: true,
  lifecycleState: AccountLifecycleState.ACTIVE_MEMBER,
  eligibility: {
    ageStatus: 'VERIFIED',
    studentStatus: 'VERIFIED',
    programmeFamily: 'DATA_SCIENCE',
    discoveryEligible: true,
  },
  profile: {
    id: 'synthetic-audit-profile',
    displayName: 'Meera Krishnan',
    profileStatus: 'PUBLISHED',
    isPublished: true,
    isPaused: false,
  },
};

export default function ShellAuditClient() {
  const [mode, setMode] = useState<'member' | 'visitor'>('member');
  const [activeTab, setActiveTab] = useState('buttons');
  const [dialogOpen, setDialogOpen] = useState(false);

  const shellContent = (
    <div className="min-h-screen bg-[#070B16] text-[#F1F5FB] font-ui flex flex-col">
      <Navbar />

      <main
        id="main-content"
        tabIndex={-1}
        className="app-main-content ps-container-shell py-8 flex-1 flex flex-col gap-8"
      >
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-[10px] border border-[#2B4266] bg-[#0D172A] px-4 py-3 text-xs">
          <span>Phase 4 Shell &amp; Shared UI Audit (Dev-Only Synthetic Harness)</span>
          <div className="flex items-center gap-2">
            <Button
              theme="pixel-signal"
              variant={mode === 'member' ? 'primary' : 'secondary'}
              size="sm"
              onClick={() => setMode('member')}
            >
              Member Shell
            </Button>
            <Button
              theme="pixel-signal"
              variant={mode === 'visitor' ? 'primary' : 'secondary'}
              size="sm"
              onClick={() => setMode('visitor')}
            >
              Visitor Shell
            </Button>
          </div>
        </div>

        <PageHeader
          theme="pixel-signal"
          contextLabel="Shared component primitives"
          title="Pixel Signal Opt-In Variants"
          description="Production shell and opt-in shared UI variants verified across focus, keyboard navigation, and responsive viewports."
          actions={
            <Button
              theme="pixel-signal"
              variant="secondary"
              size="sm"
              onClick={() => setDialogOpen(true)}
            >
              Open Modal Test
            </Button>
          }
        />

        <Tabs
          theme="pixel-signal"
          idPrefix="shell-audit"
          ariaLabel="Component Variant Sections"
          activeTab={activeTab}
          onChange={setActiveTab}
          tabs={[
            { id: 'buttons', label: 'Controls & Inputs', panelId: 'panel-controls' },
            { id: 'lists', label: 'Lists & States', badge: 2, panelId: 'panel-lists' },
            { id: 'empty', label: 'Empty States', panelId: 'panel-empty' },
          ]}
        />

        <section
          id="panel-controls"
          role="tabpanel"
          aria-labelledby="shell-audit-tab-buttons"
          hidden={activeTab !== 'buttons'}
          className="flex flex-col gap-6"
        >
          <div className="rounded-[12px] border border-[#2B4266] bg-[#0D172A] p-6 flex flex-wrap items-center gap-3">
            <Button theme="pixel-signal" variant="primary" size="md">
              Primary Action
            </Button>
            <Button theme="pixel-signal" variant="secondary" size="md">
              Secondary Action
            </Button>
            <Button theme="pixel-signal" variant="quiet" size="md">
              Quiet Action
            </Button>
            <Button theme="pixel-signal" variant="destructive" size="md">
              Block Peer
            </Button>
            <Button
              theme="pixel-signal"
              variant="icon-only"
              aria-label="Like action"
            >
              <HeartIcon size={18} color="#EB37A8" aria-hidden="true" />
            </Button>
            <Button theme="pixel-signal" variant="primary" size="md" isLoading>
              Loading
            </Button>
            <Button theme="pixel-signal" variant="primary" size="md" disabled>
              Disabled
            </Button>
          </div>

          <div className="rounded-[12px] border border-[#2B4266] bg-[#0D172A] p-6 grid grid-cols-1 md:grid-cols-2 gap-5">
            <Input
              theme="pixel-signal"
              label="IITM Study Email"
              placeholder="name@study.iitm.ac.in"
              helperText="Official enrolled BS study email"
            />
            <PasswordInput
              theme="pixel-signal"
              label="Password"
              defaultValue="SyntheticSecret!1"
            />
            <Input
              theme="pixel-signal"
              label="Read-Only Programme"
              value="BS in Data Science and Applications"
              readOnly
            />
            <Input
              theme="pixel-signal"
              label="Error Validation State"
              defaultValue="invalid-handle"
              error="Use an approved @study.iitm.ac.in address."
            />
          </div>

          <div className="rounded-[12px] border border-[#2B4266] bg-[#0D172A] p-5 flex flex-wrap items-center gap-2.5">
            <Badge theme="pixel-signal" variant="verified">
              Verified
            </Badge>
            <Badge theme="pixel-signal" variant="success" icon={<ShieldIcon size={12} aria-hidden="true" />}>
              Active
            </Badge>
            <Badge theme="pixel-signal" variant="warning">
              Pending Review
            </Badge>
            <Badge theme="pixel-signal" variant="danger">
              Blocked
            </Badge>
            <Badge theme="pixel-signal" variant="accent">
              BS Data Science
            </Badge>
          </div>
        </section>

        <section
          id="panel-lists"
          role="tabpanel"
          aria-labelledby="shell-audit-tab-lists"
          hidden={activeTab !== 'lists'}
          className="rounded-[12px] border border-[#2B4266] overflow-hidden"
        >
          <StructuredListRow
            theme="pixel-signal"
            selected
            media={<Avatar theme="pixel-signal" name="Aarav Mehta" size="md" verified />}
            actions={
              <Button theme="pixel-signal" variant="primary" size="sm">
                Open Chat
              </Button>
            }
          >
            <p className="text-sm font-semibold text-[#F1F5FB]">Aarav Mehta</p>
            <p className="text-xs text-[#B6C3D6]">Data Science and Applications · Bengaluru</p>
          </StructuredListRow>
          <StructuredListRow
            theme="pixel-signal"
            media={<Skeleton theme="pixel-signal" width={44} height={44} rounded="control" />}
          >
            <Skeleton theme="pixel-signal" width="45%" height={16} />
            <Skeleton theme="pixel-signal" width="30%" height={12} className="mt-2" />
          </StructuredListRow>
        </section>

        <section
          id="panel-empty"
          role="tabpanel"
          aria-labelledby="shell-audit-tab-empty"
          hidden={activeTab !== 'empty'}
          className="flex flex-col gap-6"
        >
          <EmptyState
            theme="pixel-signal"
            title="Quiet conversation space"
            description="Private messaging opens automatically once two peers mutually match."
            pixelArtwork={<PixelEmptyStateStudy preset="no-conversations" />}
            actionLabel="Open Discover"
            onAction={() => setActiveTab('buttons')}
          />
          <Divider theme="pixel-signal" label="Full Composition" />
          <IntervalEmptyComposition
            theme="pixel-signal"
            eyebrow="Discover queue"
            title="No profiles waiting right now"
            description="New verified peers appear here as cohorts update."
            variant="discover"
          />
        </section>
      </main>

      {mode === 'visitor' && <PublicFooter />}
      {mode === 'member' && <BottomNav />}

      <Dialog
        theme="pixel-signal"
        isOpen={dialogOpen}
        onClose={() => setDialogOpen(false)}
        title="Accessible Focus & Scroll Test"
        description="Press Escape or Tab across interactive controls to verify containment and focus restoration."
        footer={
          <>
            <Button theme="pixel-signal" variant="quiet" size="sm" onClick={() => setDialogOpen(false)}>
              Cancel
            </Button>
            <Button theme="pixel-signal" variant="primary" size="sm" onClick={() => setDialogOpen(false)}>
              Confirm
            </Button>
          </>
        }
      >
        <p>
          Dialog panel contains overflow scrolling gracefully on compact mobile heights without excessive glassmorphism.
        </p>
      </Dialog>
    </div>
  );

  if (mode === 'member') {
    return (
      <AuthProvider key="audit-member">
        <MemberSessionHydrator initialUser={SYNTHETIC_MEMBER_USER}>
          {shellContent}
        </MemberSessionHydrator>
      </AuthProvider>
    );
  }

  return <AuthProvider key="audit-visitor">{shellContent}</AuthProvider>;
}
