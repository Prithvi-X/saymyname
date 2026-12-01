'use client';

import React, { useState } from 'react';
import { Input } from '../../ui';
import { CheckIcon } from '../../icons';
import { PixelSignalField } from '../PixelSignalField';
import { usePrototypeChrome } from './PrototypeChromeContext';
import { PixelSignalPublicHeader } from './PixelSignalPublicHeader';
import { APPROVED_MOCK_TRACKS } from './mock-data';

type OnboardingStep = 1 | 2 | 3 | 4 | 5;
type OnboardingVisualState =
  | 'default'
  | 'invalid-email'
  | 'invalid-password'
  | 'password-mismatch'
  | 'otp-invalid'
  | 'otp-expired'
  | 'resend-cooldown'
  | 'verification-pending'
  | 'student-pending'
  | 'verification-failed'
  | 'incomplete-profile'
  | 'completed';

const STEPS: readonly { step: OnboardingStep; full: string; short: string }[] = [
  { step: 1, full: 'Account', short: 'Acct' },
  { step: 2, full: 'Email', short: 'OTP' },
  { step: 3, full: 'Age 18+', short: '18+' },
  { step: 4, full: 'BS Track', short: 'Track' },
  { step: 5, full: 'Profile', short: 'Profile' },
];

const STATE_OPTIONS: readonly { id: OnboardingVisualState; label: string; jumpStep?: OnboardingStep }[] = [
  { id: 'default', label: 'Normal Flow' },
  { id: 'invalid-email', label: 'Invalid Email', jumpStep: 1 },
  { id: 'invalid-password', label: 'Weak Password', jumpStep: 1 },
  { id: 'password-mismatch', label: 'Password Mismatch', jumpStep: 1 },
  { id: 'otp-invalid', label: 'OTP Invalid', jumpStep: 2 },
  { id: 'otp-expired', label: 'OTP Expired', jumpStep: 2 },
  { id: 'resend-cooldown', label: 'Resend Cooldown', jumpStep: 2 },
  { id: 'verification-pending', label: 'Verification Pending', jumpStep: 3 },
  { id: 'student-pending', label: 'Student Review Pending', jumpStep: 4 },
  { id: 'verification-failed', label: 'Verification Failed', jumpStep: 4 },
  { id: 'incomplete-profile', label: 'Incomplete Profile', jumpStep: 5 },
  { id: 'completed', label: 'Onboarding Complete', jumpStep: 5 },
];

/**
 * Prototype 3: Account Registration & Five-Step Onboarding
 * Features compact single-row responsive stepper (no 2+2+1 mobile wrap)
 * and full visual inspection of all required validation/review states.
 */
export const PrototypeOnboarding: React.FC = () => {
  const { isPresentation } = usePrototypeChrome();
  const [step, setStep] = useState<OnboardingStep>(1);
  const [visualState, setVisualState] = useState<OnboardingVisualState>('default');
  const [selectedTrack, setSelectedTrack] = useState('BS-DSA');
  const [studyLevel, setStudyLevel] = useState('Diploma Level');
  const [ageConfirmed, setAgeConfirmed] = useState(true);

  const selectVisualState = (next: OnboardingVisualState) => {
    setVisualState(next);
    const meta = STATE_OPTIONS.find((o) => o.id === next);
    if (meta?.jumpStep) setStep(meta.jumpStep);
  };

  return (
    <div className="min-h-[100dvh] bg-[#070B16] text-[#F1F5FB] font-ui flex flex-col overflow-x-clip">
      <PixelSignalPublicHeader activePage="signup" />

      <main className="relative flex-1 py-6 sm:py-10">
        <PixelSignalField
          variant="member"
          intensity="low"
          pixelScale="medium"
          pinkAccent="none"
          className="absolute inset-0"
        />

        <div className="relative z-10 ps-container-reading flex flex-col gap-5 sm:gap-6">
          {/* Compact State Inspector Toolbar — Hidden completely in Presentation Mode */}
          {!isPresentation && (
            <div className="rounded-[10px] border border-[#2B4266] bg-[#0D172A]/95 p-3 flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="font-mono text-[#6BB5FF] uppercase tracking-wider">
                Prototype State Inspector
              </span>
              <select
                aria-label="Onboarding visual state preset"
                value={visualState}
                onChange={(e) => selectVisualState(e.target.value as OnboardingVisualState)}
                className="h-9 py-1 rounded-[6px] border border-[#48699B] bg-[#070B16] px-2.5 text-xs leading-normal text-[#F1F5FB] focus:outline-none focus:border-[#5CB8FF]"
              >
                {STATE_OPTIONS.map((opt) => (
                  <option key={opt.id} value={opt.id}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* Intentional Compact 5-Step Progress Indicator (never wraps 2+2+1 on 360px) */}
          <nav
            aria-label="Onboarding Steps"
            data-testid="ps-onboarding-stepper"
            className="rounded-[12px] border border-[#2B4266] bg-[#0D172A] px-3 py-3 sm:px-5"
          >
            <ol className="grid grid-cols-5 gap-1.5 sm:gap-2">
              {STEPS.map((item) => {
                const isDone = item.step < step || visualState === 'completed';
                const isActive = item.step === step && visualState !== 'completed';
                return (
                  <li key={item.step} className="min-w-0">
                    <button
                      type="button"
                      onClick={() => {
                        setStep(item.step);
                        setVisualState('default');
                      }}
                      aria-current={isActive ? 'step' : undefined}
                      className={`w-full min-h-[44px] px-1.5 sm:px-2.5 py-1.5 rounded-[8px] flex flex-col items-start justify-center gap-1 border text-left transition-colors ps-focus-ring ${
                        isActive
                          ? 'bg-[#14213A] border-[#1677F2]'
                          : isDone
                            ? 'bg-[#132B24]/70 border-[#77C5A1]/40'
                            : 'bg-[#070B16]/70 border-[#2B4266]/70 hover:border-[#48699B]'
                      }`}
                    >
                      <div className="flex items-center justify-between w-full gap-1">
                        <span
                          className={`text-[10px] font-mono ${
                            isActive ? 'text-[#6BB5FF]' : isDone ? 'text-[#77C5A1]' : 'text-[#8797B0]'
                          }`}
                        >
                          0{item.step}
                        </span>
                        {isDone && (
                          <CheckIcon size={11} color="#77C5A1" strokeWidth={2.4} aria-hidden="true" />
                        )}
                      </div>
                      <span
                        className={`text-[11px] sm:text-xs font-medium truncate w-full ${
                          isActive ? 'text-[#F1F5FB]' : isDone ? 'text-[#77C5A1]' : 'text-[#B6C3D6]'
                        }`}
                      >
                        <span className="sm:hidden">{item.short}</span>
                        <span className="hidden sm:inline">{item.full}</span>
                      </span>
                    </button>
                  </li>
                );
              })}
            </ol>
          </nav>

          {/* Form Surface */}
          <div className="rounded-[12px] border border-[#2B4266] bg-[#0D172A] p-6 sm:p-8 flex flex-col gap-6">
            {visualState === 'completed' ? (
              <div className="flex flex-col gap-4">
                <span className="self-start px-2.5 py-1 rounded bg-[#132B24] border border-[#77C5A1]/40 text-xs font-medium text-[#77C5A1]">
                  Profile Active · Discover Ready
                </span>
                <h1 className="text-2xl font-semibold text-[#F1F5FB]">Verification &amp; profile complete</h1>
                <p className="text-sm text-[#B6C3D6] leading-relaxed">
                  Your 18+ confirmation, BS enrolment review, and starter profile are complete. You can now browse verified cohort peers inside Discover.
                </p>
                <div className="flex gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => selectVisualState('default')}
                    className="min-h-[46px] px-5 rounded-[8px] bg-[#1263CC] hover:bg-[#0F56B5] text-white font-semibold text-sm ps-focus-ring"
                  >
                    Reset Prototype
                  </button>
                </div>
              </div>
            ) : (
              <>
                {step === 1 && (
                  <div className="flex flex-col gap-5">
                    <div>
                      <h1 className="text-2xl font-semibold text-[#F1F5FB]">Create your verified account</h1>
                      <p className="text-sm text-[#B6C3D6] mt-1">
                        Step 1 of 5 · Use your official IIT Madras BS study email address.
                      </p>
                    </div>
                    <Input
                      label="Institutional BS Email"
                      type="email"
                      defaultValue="synthetic.learner@study.iitm.ac.in"
                      error={
                        visualState === 'invalid-email'
                          ? 'Use an approved @study.iitm.ac.in, @ds.study.iitm.ac.in, or @es.study.iitm.ac.in email.'
                          : undefined
                      }
                      className="!bg-[#070B16] !border-[#48699B] !text-[#F1F5FB]"
                    />
                    <Input
                      label="Display Name (Optional)"
                      type="text"
                      placeholder="First name or preferred nickname"
                      helperText="Never include a roll number or personal contact handle."
                      className="!bg-[#070B16] !border-[#48699B] !text-[#F1F5FB]"
                    />
                    <Input
                      label="Password"
                      type="password"
                      defaultValue="••••••••••"
                      error={
                        visualState === 'invalid-password'
                          ? 'Password must be at least 8 characters and include letters and numbers.'
                          : undefined
                      }
                      className="!bg-[#070B16] !border-[#48699B] !text-[#F1F5FB]"
                    />
                    <Input
                      label="Confirm Password"
                      type="password"
                      defaultValue="••••••••"
                      error={
                        visualState === 'password-mismatch'
                          ? 'Passwords do not match. Re-enter both fields identically.'
                          : undefined
                      }
                      className="!bg-[#070B16] !border-[#48699B] !text-[#F1F5FB]"
                    />
                    <div className="flex justify-end pt-2">
                      <button
                        type="button"
                        onClick={() => setStep(2)}
                        className="w-full sm:w-auto min-h-[48px] px-6 rounded-[8px] bg-[#1263CC] hover:bg-[#0F56B5] text-white font-semibold text-sm ps-focus-ring"
                      >
                        Create Account &amp; Send Verification Code
                      </button>
                    </div>
                  </div>
                )}

                {step === 2 && (
                  <div className="flex flex-col gap-5">
                    <div>
                      <h1 className="text-2xl font-semibold text-[#F1F5FB]">Verify your email code</h1>
                      <p className="text-sm text-[#B6C3D6] mt-1">
                        Sent to <span className="font-mono text-[#F1F5FB]">synthetic.learner@study.iitm.ac.in</span>
                      </p>
                    </div>
                    <Input
                      label="6-Digit Verification Code"
                      inputMode="numeric"
                      defaultValue={visualState === 'otp-invalid' || visualState === 'otp-expired' ? '000000' : '482910'}
                      error={
                        visualState === 'otp-invalid'
                          ? 'Verification code did not match. Remaining attempts are rate-limited.'
                          : visualState === 'otp-expired'
                            ? 'This verification code has expired. Request a new code below.'
                            : undefined
                      }
                      className="!bg-[#070B16] !border-[#48699B] !text-[#F1F5FB] font-mono tracking-[0.2em]"
                    />
                    <div className="flex flex-wrap items-center justify-between gap-3 text-xs">
                      <button
                        type="button"
                        disabled={visualState === 'resend-cooldown'}
                        className={`min-h-[40px] px-3 rounded-[6px] border border-[#2B4266] bg-[#14213A] ${
                          visualState === 'resend-cooldown' ? 'text-[#8797B0] cursor-not-allowed' : 'text-[#6BB5FF] hover:text-[#F1F5FB]'
                        }`}
                      >
                        {visualState === 'resend-cooldown' ? 'Resend available in 42s' : 'Resend Code'}
                      </button>
                      <button
                        type="button"
                        onClick={() => setStep(1)}
                        className="min-h-[40px] px-2 text-[#6BB5FF] hover:underline"
                      >
                        Change email address
                      </button>
                    </div>
                    <div className="flex justify-between gap-3 pt-2">
                      <button
                        type="button"
                        onClick={() => setStep(1)}
                        className="min-h-[46px] px-4 rounded-[8px] border border-[#48699B] bg-[#14213A] text-sm font-medium text-[#F1F5FB]"
                      >
                        Back
                      </button>
                      <button
                        type="button"
                        onClick={() => setStep(3)}
                        className="min-h-[46px] px-6 rounded-[8px] bg-[#1263CC] hover:bg-[#0F56B5] text-white font-semibold text-sm ps-focus-ring"
                      >
                        Verify Code
                      </button>
                    </div>
                  </div>
                )}

                {step === 3 && (
                  <div className="flex flex-col gap-5">
                    <div>
                      <h1 className="text-2xl font-semibold text-[#F1F5FB]">Confirm 18+ age eligibility</h1>
                      <p className="text-sm text-[#B6C3D6] mt-1">
                        Date of birth is strictly verified server-side and never displayed publicly on your Discover profile.
                      </p>
                    </div>
                    {visualState === 'verification-pending' && (
                      <div className="p-3.5 rounded-[8px] bg-[#2E2412] border border-[#E6BC69]/40 text-xs text-[#E6BC69]">
                        Verification pending review — age confirmation saved and queued with enrolment review.
                      </div>
                    )}
                    <Input
                      label="Date of Birth (Private — 18+ Required)"
                      type="date"
                      defaultValue="2004-06-15"
                      className="!bg-[#070B16] !border-[#48699B] !text-[#F1F5FB]"
                    />
                    <label className="flex items-start gap-3 p-3.5 rounded-[8px] border border-[#2B4266] bg-[#070B16] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={ageConfirmed}
                        onChange={(e) => setAgeConfirmed(e.target.checked)}
                        className="mt-0.5 w-4 h-4 accent-[#1677F2]"
                      />
                      <span className="text-xs sm:text-sm text-[#B6C3D6] leading-relaxed">
                        I confirm that I am at least 18 years old and agree to accurate student eligibility verification.
                      </span>
                    </label>
                    <div className="flex justify-between gap-3 pt-2">
                      <button
                        type="button"
                        onClick={() => setStep(2)}
                        className="min-h-[46px] px-4 rounded-[8px] border border-[#48699B] bg-[#14213A] text-sm font-medium text-[#F1F5FB]"
                      >
                        Back
                      </button>
                      <button
                        type="button"
                        onClick={() => setStep(4)}
                        className="min-h-[46px] px-6 rounded-[8px] bg-[#1263CC] hover:bg-[#0F56B5] text-white font-semibold text-sm ps-focus-ring"
                      >
                        Continue
                      </button>
                    </div>
                  </div>
                )}

                {step === 4 && (
                  <div className="flex flex-col gap-5">
                    <div>
                      <h1 className="text-2xl font-semibold text-[#F1F5FB]">Select BS track &amp; upload proof</h1>
                      <p className="text-sm text-[#B6C3D6] mt-1">
                        Submit institutional enrolment evidence (never a government ID) for manual reviewer approval.
                      </p>
                    </div>

                    {visualState === 'student-pending' && (
                      <div className="p-3.5 rounded-[8px] bg-[#2E2412] border border-[#E6BC69]/40 text-xs text-[#E6BC69]">
                        Student verification pending: Evidence uploaded to private review storage. Manual verification takes place before Discover access unlocks.
                      </div>
                    )}
                    {visualState === 'verification-failed' && (
                      <div className="p-3.5 rounded-[8px] bg-[#34161D] border border-[#F07878]/40 text-xs text-[#F07878]">
                        Verification rejected: Evidence could not confirm active enrolment in an approved Phase 1 IITM BS track. Upload an updated study dashboard PDF/screenshot.
                      </div>
                    )}

                    <fieldset className="flex flex-col gap-2.5">
                      <legend className="text-xs font-medium text-[#B6C3D6] mb-1">
                        Approved IIT Madras Non-Campus BS Families
                      </legend>
                      {APPROVED_MOCK_TRACKS.map((track) => {
                        const checked = selectedTrack === track.id;
                        return (
                          <label
                            key={track.id}
                            className={`min-h-[48px] px-4 py-3 rounded-[8px] border flex items-center justify-between gap-3 cursor-pointer transition-colors ${
                              checked
                                ? 'bg-[#14213A] border-[#1677F2]'
                                : 'bg-[#070B16] border-[#2B4266] hover:border-[#48699B]'
                            }`}
                          >
                            <div className="flex items-center gap-3 min-w-0">
                              <input
                                type="radio"
                                name="proto-bs-track"
                                value={track.id}
                                checked={checked}
                                onChange={() => setSelectedTrack(track.id)}
                                className="w-4 h-4 accent-[#1677F2] shrink-0"
                              />
                              <span className="text-sm font-medium text-[#F1F5FB]">{track.name}</span>
                            </div>
                            <span className="text-[11px] font-mono text-[#8797B0] shrink-0">{track.shortCode}</span>
                          </label>
                        );
                      })}
                    </fieldset>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <label className="flex flex-col gap-1.5 text-xs text-[#B6C3D6]">
                        <span>Current Study Level</span>
                        <select
                          value={studyLevel}
                          onChange={(e) => setStudyLevel(e.target.value)}
                          className="h-12 rounded-[8px] border border-[#48699B] bg-[#070B16] px-3 text-sm text-[#F1F5FB]"
                        >
                          <option>Foundation Level</option>
                          <option>Diploma Level</option>
                          <option>Degree Level</option>
                        </select>
                      </label>
                      <div className="flex flex-col gap-1.5 text-xs text-[#B6C3D6]">
                        <span>Enrolment Proof (Non-Gov ID)</span>
                        <div className="h-12 rounded-[8px] border border-dashed border-[#6489C4] bg-[#070B16] px-3 flex items-center justify-between">
                          <span className="text-[#B6C3D6] truncate">enrolment-term4.png</span>
                          <span className="text-[#77C5A1] font-mono shrink-0">Ready</span>
                        </div>
                      </div>
                    </div>

                    <div className="flex justify-between gap-3 pt-2">
                      <button
                        type="button"
                        onClick={() => setStep(3)}
                        className="min-h-[46px] px-4 rounded-[8px] border border-[#48699B] bg-[#14213A] text-sm font-medium text-[#F1F5FB]"
                      >
                        Back
                      </button>
                      <button
                        type="button"
                        onClick={() => setStep(5)}
                        className="min-h-[46px] px-6 rounded-[8px] bg-[#1263CC] hover:bg-[#0F56B5] text-white font-semibold text-sm ps-focus-ring"
                      >
                        Continue
                      </button>
                    </div>
                  </div>
                )}

                {step === 5 && (
                  <div className="flex flex-col gap-5">
                    <div>
                      <h1 className="text-2xl font-semibold text-[#F1F5FB]">Complete starter profile</h1>
                      <p className="text-sm text-[#B6C3D6] mt-1">
                        Save draft anytime. At least one genuine portrait photo is required before publishing into Discover.
                      </p>
                    </div>

                    {visualState === 'incomplete-profile' && (
                      <div className="p-3.5 rounded-[8px] bg-[#2E2412] border border-[#E6BC69]/40 text-xs text-[#E6BC69]">
                        Incomplete profile: Add at least 1 clear portrait photo before publishing to Discover. Draft fields remain saved.
                      </div>
                    )}

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <Input
                        label="City &amp; State (Coarse Location)"
                        defaultValue="Bengaluru, Karnataka"
                        className="!bg-[#070B16] !border-[#48699B] !text-[#F1F5FB]"
                      />
                      <Input
                        label="Optional Study Prompt"
                        placeholder="Optional conversation prompt"
                        helperText="Optional — leave blank if you prefer."
                        className="!bg-[#070B16] !border-[#48699B] !text-[#F1F5FB]"
                      />
                    </div>

                    <label className="flex flex-col gap-1.5 text-[13px] font-medium text-[#B6C3D6]">
                      <span>Short Bio (Required to Publish)</span>
                      <textarea
                        rows={3}
                        defaultValue="Completing Diploma term coursework while exploring quiet weekend runs and architectural books."
                        className="rounded-[8px] border border-[#48699B] bg-[#070B16] p-3 text-sm text-[#F1F5FB] focus:outline-none focus:border-[#5CB8FF]"
                      />
                    </label>

                    <div className="flex flex-col gap-2">
                      <span className="text-[13px] font-medium text-[#B6C3D6]">
                        Profile Photo (Required before Discover publish, optional for draft)
                      </span>
                      <div className="grid grid-cols-3 gap-3 max-w-sm">
                        <div className="aspect-[4/5] rounded-[8px] border border-[#48699B] bg-[#14213A] flex flex-col items-center justify-center text-xs text-[#77C5A1] p-2 text-center">
                          <span>Photo 1</span>
                          <span className="text-[10px] font-mono text-[#B6C3D6] mt-1">Primary</span>
                        </div>
                        <div className="aspect-[4/5] rounded-[8px] border border-dashed border-[#2B4266] bg-[#070B16] flex items-center justify-center text-xs text-[#8797B0]">
                          + Optional
                        </div>
                        <div className="aspect-[4/5] rounded-[8px] border border-dashed border-[#2B4266] bg-[#070B16] flex items-center justify-center text-xs text-[#8797B0]">
                          + Optional
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-wrap justify-between gap-3 pt-2">
                      <button
                        type="button"
                        onClick={() => setStep(4)}
                        className="min-h-[46px] px-4 rounded-[8px] border border-[#48699B] bg-[#14213A] text-sm font-medium text-[#F1F5FB]"
                      >
                        Back
                      </button>
                      <button
                        type="button"
                        onClick={() => selectVisualState('completed')}
                        className="min-h-[46px] px-6 rounded-[8px] bg-[#1263CC] hover:bg-[#0F56B5] text-white font-semibold text-sm ps-focus-ring"
                      >
                        Publish Profile
                      </button>
                    </div>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </main>
    </div>
  );
};
