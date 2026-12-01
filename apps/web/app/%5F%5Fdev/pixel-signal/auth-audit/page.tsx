'use client';

import React, { useState } from 'react';
import { AccountLifecycleState, ProgrammeFamily } from '@saymyname/contracts';
import {
  OnboardingProgress,
  StepAccountForm,
  StepAgeForm,
  StepEmailOtpForm,
  StepProfileSetup,
  StepStudentTrackForm,
  StepVerificationReview,
  type ProfileSubStep,
} from '../../../../components/onboarding';
import { PixelSignalMark } from '../../../../components/pixel-signal/PixelSignalMark';
import {
  INTENTION_OPTIONS,
  type PathwayCode,
  type StudentEvidenceDocType,
} from '../../../../lib/onboarding-helpers';

type AuditStage = 'step1' | 'step2' | 'step3' | 'step4' | 'review' | 'step5';

const STAGE_TABS: readonly { key: AuditStage; label: string; stepIndex: number }[] = [
  { key: 'step1', label: '01 Account', stepIndex: 0 },
  { key: 'step2', label: '02 Email OTP', stepIndex: 1 },
  { key: 'step3', label: '03 Age 18+', stepIndex: 2 },
  { key: 'step4', label: '04 BS Track', stepIndex: 3 },
  { key: 'review', label: '04B Review', stepIndex: 3 },
  { key: 'step5', label: '05 Profile', stepIndex: 4 },
];

/**
 * Dev-only visual harness over the real extracted Phase 6 Onboarding subcomponents.
 * Blocked strictly in production by both this check and `__dev/pixel-signal/layout.tsx`.
 */
export default function PixelSignalAuthAuditPage() {
  if (process.env.NODE_ENV === 'production') {
    return null;
  }
  return <PixelSignalAuthAuditInner />;
}

function PixelSignalAuthAuditInner() {
  const [stage, setStage] = useState<AuditStage>('step2');
  const [otp, setOtp] = useState('482910');
  const [dob, setDob] = useState('2003-08-19');
  const [programme, setProgramme] = useState<string>(ProgrammeFamily.DATA_SCIENCE_APPLICATIONS);
  const [pathway, setPathway] = useState<PathwayCode>('diploma');
  const [evidenceType, setEvidenceType] = useState<StudentEvidenceDocType>(
    'student_enrolment_letter',
  );
  const [profileStep, setProfileStep] = useState<ProfileSubStep>('basics');
  const [displayName, setDisplayName] = useState('Ananya');
  const [bio, setBio] = useState(
    'Building statistical models by morning, sketching city transit maps by night.',
  );
  const [selectedInterests, setSelectedInterests] = useState<string[]>([
    'Statistical Learning',
    'Indie Cinema',
  ]);
  const [consent, setConsent] = useState(true);

  const stepIndex = STAGE_TABS.find((t) => t.key === stage)?.stepIndex ?? 0;

  return (
    <div className="min-h-screen bg-[#070B16] text-[#F1F5FB] px-4 sm:px-6 lg:px-8 py-6">
      <div className="mx-auto max-w-4xl space-y-5">
        {/* Dev-only switcher bar */}
        <div
          role="tablist"
          aria-label="Onboarding visual stage audit switcher"
          className="flex flex-wrap items-center gap-2 rounded-[10px] border border-[#2B4266] bg-[#0A1430] p-2.5"
        >
          <span className="text-[11px] font-mono uppercase tracking-[0.14em] text-[#8CE7FF] px-2">
            Dev Stage Harness
          </span>
          {STAGE_TABS.map((tab) => (
            <button
              key={tab.key}
              type="button"
              role="tab"
              aria-selected={stage === tab.key}
              onClick={() => setStage(tab.key)}
              className={`min-h-[36px] px-3 rounded-[6px] text-[12px] font-mono transition-colors ${
                stage === tab.key
                  ? 'bg-[#1263CC] text-white font-semibold'
                  : 'bg-[#070B16] text-[#B6C3D6] hover:text-white'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <header className="rounded-[12px] border border-[#2B4266] bg-[#0D172A] p-5 sm:p-6 space-y-5">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-[8px] bg-[#0A1430] border border-[#2B4266] flex items-center justify-center">
                <PixelSignalMark variant="compact" size={22} centerTone="rose" decorative />
              </div>
              <div>
                <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#8CE7FF]">
                  SayMyName · Phase 1 Onboarding
                </p>
                <h1 className="text-[18px] sm:text-[20px] font-display font-bold text-[#F1F5FB]">
                  Verified IITM BS Access
                </h1>
              </div>
            </div>
            <span className="text-[11px] font-mono text-[#8797B0] px-2.5 py-1 rounded-[6px] border border-[#2B4266] bg-[#070B16]">
              18+ Cohort Only
            </span>
          </div>

          <OnboardingProgress currentStepIndex={stepIndex} />
        </header>

        <main className="rounded-[12px] border border-[#2B4266] bg-[#0D172A] p-5 sm:p-8">
          {stage === 'step1' ? (
            <StepAccountForm
              email="sample.student@ds.study.iitm.ac.in"
              password="SamplePassword123!"
              confirmPassword="SamplePassword123!"
              displayName="Ananya"
              error={null}
              notice={null}
              loading={false}
              loginHref="/login"
              onEmailChange={() => {}}
              onPasswordChange={() => {}}
              onConfirmPasswordChange={() => {}}
              onDisplayNameChange={() => {}}
              onSubmit={(e) => e.preventDefault()}
            />
          ) : null}

          {stage === 'step2' ? (
            <StepEmailOtpForm
              email="sample.student@ds.study.iitm.ac.in"
              otp={otp}
              devOtpHint="482910"
              resendCooldown={42}
              error={null}
              notice={null}
              loading={false}
              canChangeEmail
              onOtpChange={setOtp}
              onResend={() => {}}
              onSubmit={(e) => e.preventDefault()}
              onChangeEmail={() => setStage('step1')}
            />
          ) : null}

          {stage === 'step3' ? (
            <StepAgeForm
              dateOfBirth={dob}
              error={null}
              notice={null}
              loading={false}
              onDateOfBirthChange={setDob}
              onSubmit={(e) => e.preventDefault()}
            />
          ) : null}

          {stage === 'step4' ? (
            <StepStudentTrackForm
              programmeFamily={programme}
              pathwayCode={pathway}
              evidenceType={evidenceType}
              evidenceFile={null}
              error={null}
              notice={null}
              loading={false}
              canReturnToReview
              onProgrammeChange={setProgramme}
              onPathwayChange={setPathway}
              onEvidenceTypeChange={setEvidenceType}
              onEvidenceFileChange={() => {}}
              onReturnToReview={() => setStage('review')}
              onSubmit={(e) => e.preventDefault()}
            />
          ) : null}

          {stage === 'review' ? (
            <StepVerificationReview
              lifecycleState={AccountLifecycleState.VERIFICATION_NEEDS_INFORMATION}
              verificationSummary={{ ageStatus: 'VERIFIED', studentStatus: 'NEEDS_INFORMATION' }}
              verificationCases={[
                {
                  id: 'case-synthetic-01',
                  checkType: 'STUDENT_ENROLMENT',
                  providerCode: 'MANUAL_REVIEW',
                  status: 'NEEDS_INFORMATION',
                  rejectionReason: 'Please upload a clearer current-term IITM BS portal screenshot.',
                  submittedAt: '2026-11-30T10:00:00Z',
                },
              ]}
              error={null}
              notice={null}
              loading={false}
              onRefresh={() => {}}
              onResubmit={() => setStage('step4')}
            />
          ) : null}

          {stage === 'step5' ? (
            <StepProfileSetup
              profileStep={profileStep}
              displayName={displayName}
              bio={bio}
              termOrYear="Diploma Term 2"
              locationCity="Bengaluru"
              locationState="Karnataka"
              intention={INTENTION_OPTIONS[0]}
              selectedInterests={selectedInterests}
              selectedPromptId="prompt-1"
              promptAnswer="Exploring late-night filter coffee spots and deriving Linear Algebra proofs."
              photos={[]}
              catalogInterests={[
                { id: '1', name: 'Statistical Learning' },
                { id: '2', name: 'Indie Cinema' },
                { id: '3', name: 'Open Source' },
                { id: '4', name: 'Crossword Puzzles' },
              ]}
              catalogPrompts={[
                { id: 'prompt-1', promptText: 'A quiet Sunday for me usually involves...' },
              ]}
              allowedMimes={['image/jpeg', 'image/png', 'image/webp']}
              acceptGuidelinesConsent={consent}
              programmeLabel="BS in Data Science and Applications"
              error={null}
              statusMessage={null}
              loading={false}
              uploadingPhoto={false}
              onProfileStepChange={setProfileStep}
              onDisplayNameChange={setDisplayName}
              onBioChange={setBio}
              onTermOrYearChange={() => {}}
              onLocationCityChange={() => {}}
              onLocationStateChange={() => {}}
              onIntentionChange={() => {}}
              onToggleInterest={(name) =>
                setSelectedInterests((prev) =>
                  prev.includes(name) ? prev.filter((x) => x !== name) : [...prev, name],
                )
              }
              onSelectedPromptIdChange={() => {}}
              onPromptAnswerChange={() => {}}
              onPhotoUpload={() => {}}
              onRemovePhoto={() => {}}
              onAcceptGuidelinesChange={setConsent}
              onSaveDraft={(next) => {
                if (next) setProfileStep(next);
              }}
              onPublish={() => {}}
            />
          ) : null}
        </main>
      </div>
    </div>
  );
}
