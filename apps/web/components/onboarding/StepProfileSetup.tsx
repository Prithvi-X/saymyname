'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  GENDER_OPTIONS,
  INTENTION_OPTIONS,
  INTERESTED_IN_OPTIONS,
  type GenderIdentity,
} from '../../lib/onboarding-helpers';
import {
  TERM_OR_LEVEL_OPTIONS,
  filterCities,
  filterStates,
  findStateForCity,
} from '../../lib/india-locations';
import { PixelSignalMark } from '../pixel-signal/PixelSignalMark';
import { Badge, Button, Input } from '../ui';
import { OnboardingAlert } from './OnboardingAlert';
import { PixelSelect } from './PixelSelect';

export type ProfileSubStep = 'basics' | 'intentions' | 'interests' | 'prompts' | 'photos';

export interface CatalogInterest {
  id: string;
  name: string;
}

export interface CatalogPrompt {
  id: string;
  promptText: string;
}

export interface ProfilePhotoItem {
  id: string;
  photoUrl: string | null;
  isPrimary: boolean;
}

export interface StepProfileSetupProps {
  profileStep: ProfileSubStep;
  displayName: string;
  bio: string;
  termOrYear: string;
  locationCity: string;
  locationState: string;
  intention: string;
  gender?: GenderIdentity | null;
  showGenderOnProfile?: boolean;
  interestedIn?: GenderIdentity[];
  selectedInterests: string[];
  selectedPromptId: string;
  promptAnswer: string;
  photos: ProfilePhotoItem[];
  catalogInterests: CatalogInterest[];
  catalogPrompts: CatalogPrompt[];
  allowedMimes: string[];
  acceptGuidelinesConsent: boolean;
  programmeLabel: string;
  error: string | null;
  statusMessage?: string | null;
  loading: boolean;
  uploadingPhoto: boolean;
  onProfileStepChange: (step: ProfileSubStep) => void;
  onDisplayNameChange: (value: string) => void;
  onBioChange: (value: string) => void;
  onTermOrYearChange: (value: string) => void;
  onLocationCityChange: (value: string) => void;
  onLocationStateChange: (value: string) => void;
  onIntentionChange: (value: string) => void;
  onGenderChange?: (value: GenderIdentity) => void;
  onShowGenderOnProfileChange?: (checked: boolean) => void;
  onToggleInterestedIn?: (value: GenderIdentity) => void;
  onSelectEveryone?: () => void;
  onToggleInterest: (name: string) => void;
  onSelectedPromptIdChange: (value: string) => void;
  onPromptAnswerChange: (value: string) => void;
  onPhotoUpload: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onRemovePhoto: (photoId: string) => void;
  onAcceptGuidelinesChange: (checked: boolean) => void;
  onSaveDraft: (nextStep?: ProfileSubStep) => void;
  onPublish: () => void;
}

const PROFILE_SUBTABS: readonly { key: ProfileSubStep; label: string }[] = [
  { key: 'basics', label: 'Basic Info' },
  { key: 'intentions', label: 'Bio & Intent' },
  { key: 'interests', label: 'Interests' },
  { key: 'prompts', label: 'Prompts' },
  { key: 'photos', label: 'Photos & Publish' },
] as const;

/**
 * Step 05 — Member Profile Setup, Draft Save, Live Card Preview, and Publish Gate.
 * Supports saving profile drafts without photos while enforcing photo + checklist + consent gates on publish.
 */
export const StepProfileSetup: React.FC<StepProfileSetupProps> = ({
  profileStep,
  displayName,
  bio,
  termOrYear,
  locationCity,
  locationState,
  intention,
  gender,
  showGenderOnProfile = true,
  interestedIn = [],
  selectedInterests,
  selectedPromptId,
  promptAnswer,
  photos,
  catalogInterests,
  catalogPrompts,
  allowedMimes,
  acceptGuidelinesConsent,
  programmeLabel,
  error,
  statusMessage,
  loading,
  uploadingPhoto,
  onProfileStepChange,
  onDisplayNameChange,
  onBioChange,
  onTermOrYearChange,
  onLocationCityChange,
  onLocationStateChange,
  onIntentionChange,
  onGenderChange,
  onShowGenderOnProfileChange,
  onToggleInterestedIn,
  onSelectEveryone,
  onToggleInterest,
  onSelectedPromptIdChange,
  onPromptAnswerChange,
  onPhotoUpload,
  onRemovePhoto,
  onAcceptGuidelinesChange,
  onSaveDraft,
  onPublish,
}) => {
  const primaryPhoto = photos.find((p) => p.isPrimary) || photos[0] || null;
  const [cityOpen, setCityOpen] = useState(false);
  const [stateOpen, setStateOpen] = useState(false);
  const citySuggestions = filterCities(locationCity);
  const stateSuggestions = filterStates(locationState);
  const levelOptions =
    termOrYear && !TERM_OR_LEVEL_OPTIONS.includes(termOrYear)
      ? [termOrYear, ...TERM_OR_LEVEL_OPTIONS]
      : TERM_OR_LEVEL_OPTIONS;
  const readyName = displayName.trim().length >= 2;
  const readyBio = bio.trim().length >= 20;
  const readyInterests = selectedInterests.length >= 2;
  const readyPhoto = photos.length >= 1;
  const canPublish =
    readyName && readyBio && readyInterests && readyPhoto && acceptGuidelinesConsent;

  return (
    <div className="space-y-6">
      <div className="space-y-1.5">
        <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-[#8CE7FF]">
          Step 05 · Profile Composition
        </p>
        <h2 className="text-[22px] sm:text-[24px] font-display font-bold tracking-[-0.015em] text-[#F1F5FB]">
          Build your discovery profile
        </h2>
        <p className="text-[13px] leading-relaxed text-[#B6C3D6]">
          Save your draft anytime, even before uploading photos. Publishing opens Discover once your
          checklist and community guidelines consent are complete.
        </p>
      </div>

      {error ? <OnboardingAlert variant="danger">{error}</OnboardingAlert> : null}
      {statusMessage ? <OnboardingAlert variant="info">{statusMessage}</OnboardingAlert> : null}

      <div
        role="tablist"
        aria-label="Profile sections"
        className="flex flex-wrap items-center gap-1.5 pb-2.5 border-b border-[#2B4266]/80"
      >
        {PROFILE_SUBTABS.map((tab) => {
          const active = profileStep === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => onProfileStepChange(tab.key)}
              className={`shrink-0 min-h-[40px] px-3 py-1.5 rounded-[8px] text-[12px] font-medium transition-colors ps-focus-ring ${
                active
                  ? 'bg-[#1263CC] text-white'
                  : 'bg-[#070B16] text-[#B6C3D6] hover:text-[#F1F5FB] hover:bg-[#14213A]'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-7 space-y-4">
          {profileStep === 'basics' ? (
            <div className="space-y-4">
              <Input
                theme="pixel-signal"
                label="Display Name *"
                type="text"
                required
                placeholder="First name or pseudonym"
                helperText="Do not include your roll number, surname, or social handles."
                value={displayName}
                onChange={(e) => onDisplayNameChange(e.target.value)}
              />
              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="onboarding-term-level"
                  className="text-[13px] font-medium text-[#B6C3D6]"
                >
                  Current Term or Level
                </label>
                <PixelSelect
                  id="onboarding-term-level"
                  value={termOrYear}
                  placeholder="Select your current level"
                  options={levelOptions.map((lvl) => ({ value: lvl, label: lvl }))}
                  onChange={onTermOrYearChange}
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div className="relative">
                  <Input
                    theme="pixel-signal"
                    label="City"
                    type="text"
                    autoComplete="off"
                    placeholder="Start typing city (e.g., Bengaluru)"
                    value={locationCity}
                    onFocus={() => setCityOpen(true)}
                    onBlur={() => {
                      setCityOpen(false);
                      const matchedState = findStateForCity(locationCity);
                      if (matchedState && matchedState !== locationState) {
                        onLocationStateChange(matchedState);
                      }
                    }}
                    onChange={(e) => {
                      onLocationCityChange(e.target.value);
                      setCityOpen(true);
                    }}
                  />
                  {cityOpen && citySuggestions.length > 0 ? (
                    <ul
                      role="listbox"
                      aria-label="City suggestions"
                      className="absolute left-0 right-0 top-[calc(100%+4px)] z-30 rounded-[8px] border border-[#2C6EC4]/65 bg-[#0D172A] shadow-[0_14px_32px_rgba(3,7,18,0.75)] py-1 max-h-52 overflow-y-auto"
                    >
                      {citySuggestions.map((item) => (
                        <li key={`${item.city}-${item.state}`}>
                          <button
                            type="button"
                            role="option"
                            aria-selected={locationCity.toLowerCase() === item.city.toLowerCase()}
                            onMouseDown={(e) => {
                              e.preventDefault();
                              onLocationCityChange(item.city);
                              onLocationStateChange(item.state);
                              setCityOpen(false);
                            }}
                            className="w-full px-3.5 py-2 text-left flex items-center justify-between gap-2 text-[13px] hover:bg-[#1677F2]/20 transition-colors"
                          >
                            <span className="font-medium text-[#F1F5FB]">{item.city}</span>
                            <span className="text-[11px] text-[#8797B0] shrink-0">
                              {item.state}
                            </span>
                          </button>
                        </li>
                      ))}
                    </ul>
                  ) : null}
                </div>
                <div className="relative">
                  <Input
                    theme="pixel-signal"
                    label="State"
                    type="text"
                    autoComplete="off"
                    placeholder="Start typing state (e.g., Karnataka)"
                    value={locationState}
                    onFocus={() => setStateOpen(true)}
                    onBlur={() => setStateOpen(false)}
                    onChange={(e) => {
                      onLocationStateChange(e.target.value);
                      setStateOpen(true);
                    }}
                  />
                  {stateOpen && stateSuggestions.length > 0 ? (
                    <ul
                      role="listbox"
                      aria-label="State suggestions"
                      className="absolute left-0 right-0 top-[calc(100%+4px)] z-30 rounded-[8px] border border-[#2C6EC4]/65 bg-[#0D172A] shadow-[0_14px_32px_rgba(3,7,18,0.75)] py-1 max-h-52 overflow-y-auto"
                    >
                      {stateSuggestions.map((st) => (
                        <li key={st}>
                          <button
                            type="button"
                            role="option"
                            aria-selected={locationState.toLowerCase() === st.toLowerCase()}
                            onMouseDown={(e) => {
                              e.preventDefault();
                              onLocationStateChange(st);
                              setStateOpen(false);
                            }}
                            className="w-full px-3.5 py-2 text-left text-[13px] text-[#F1F5FB] hover:bg-[#1677F2]/20 transition-colors"
                          >
                            {st}
                          </button>
                        </li>
                      ))}
                    </ul>
                  ) : null}
                </div>
              </div>
              <Button
                theme="pixel-signal"
                type="button"
                variant="primary"
                size="md"
                isLoading={loading}
                onClick={() => onSaveDraft('intentions')}
                className="w-full"
              >
                Save &amp; Continue
              </Button>
            </div>
          ) : null}

          {profileStep === 'intentions' ? (
            <div className="space-y-4">
              <div className="flex flex-col gap-1.5">
                <label htmlFor="onboarding-bio" className="text-[13px] font-medium text-[#B6C3D6]">
                  Short Bio (minimum 20 characters to publish)
                </label>
                <textarea
                  id="onboarding-bio"
                  rows={4}
                  maxLength={500}
                  value={bio}
                  onChange={(e) => onBioChange(e.target.value)}
                  placeholder="Share what you study, what excites you, and what a good conversation with you feels like..."
                  className="w-full rounded-[8px] border border-[#6489C4] bg-[#070B16] p-3 text-[14px] text-[#F1F5FB] placeholder-[#8797B0] focus:border-[#5CB8FF] focus:ring-1 focus:ring-[#5CB8FF] outline-none"
                />
                <span className="text-[11px] font-mono text-[#8797B0] text-right">
                  {bio.length}/500
                </span>
              </div>

              <div className="space-y-2.5">
                <span className="block text-[13px] font-medium text-[#B6C3D6]">
                  I am
                </span>
                <div className="grid grid-cols-3 gap-2">
                  {GENDER_OPTIONS.map((opt) => {
                    const selected = gender === opt.value;
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => onGenderChange?.(opt.value)}
                        className={`min-h-[44px] rounded-[8px] border px-3 text-[13px] transition-colors ps-focus-ring ${
                          selected
                            ? 'bg-[#0A1430] border-[#1677F2] text-[#F1F5FB] font-medium'
                            : 'bg-[#070B16] border-[#2B4266] hover:border-[#48699B] text-[#B6C3D6]'
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
                <label className="inline-flex items-center gap-2 text-[12px] text-[#8797B0] cursor-pointer pt-0.5">
                  <input
                    type="checkbox"
                    checked={showGenderOnProfile}
                    onChange={(e) => onShowGenderOnProfileChange?.(e.target.checked)}
                    className="w-3.5 h-3.5 accent-[#1677F2]"
                  />
                  <span>Show my gender on my profile</span>
                </label>
              </div>

              <div className="space-y-2">
                <span className="block text-[13px] font-medium text-[#B6C3D6]">
                  Show me
                </span>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {INTERESTED_IN_OPTIONS.map((opt) => {
                    const selected = interestedIn.includes(opt.value);
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => onToggleInterestedIn?.(opt.value)}
                        className={`min-h-[44px] rounded-[8px] border px-3 text-[13px] transition-colors ps-focus-ring ${
                          selected
                            ? 'bg-[#0A1430] border-[#1677F2] text-[#F1F5FB] font-medium'
                            : 'bg-[#070B16] border-[#2B4266] hover:border-[#48699B] text-[#B6C3D6]'
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                  <button
                    type="button"
                    onClick={() => onSelectEveryone?.()}
                    className={`min-h-[44px] rounded-[8px] border px-3 text-[13px] transition-colors ps-focus-ring ${
                      interestedIn.includes('WOMAN') &&
                      interestedIn.includes('MAN') &&
                      interestedIn.includes('NON_BINARY')
                        ? 'bg-[#1677F2]/20 border-[#5CB8FF] text-[#F1F5FB] font-medium'
                        : 'bg-[#070B16] border-[#2B4266] hover:border-[#48699B] text-[#B6C3D6]'
                    }`}
                  >
                    Everyone
                  </button>
                </div>
                <p className="text-[11px] text-[#8797B0]">
                  Only people who also want to see you will appear.
                </p>
              </div>

              <div className="space-y-2">
                <span className="block text-[13px] font-medium text-[#B6C3D6]">
                  Looking for
                </span>
                <div className="grid grid-cols-1 gap-2">
                  {INTENTION_OPTIONS.map((opt) => {
                    const selected = intention === opt;
                    return (
                      <button
                        key={opt}
                        type="button"
                        onClick={() => onIntentionChange(opt)}
                        className={`min-h-[44px] text-left rounded-[8px] border px-3.5 py-2.5 text-[13px] transition-colors ps-focus-ring ${
                          selected
                            ? 'bg-[#0A1430] border-[#1677F2] text-[#F1F5FB] font-medium'
                            : 'bg-[#070B16] border-[#2B4266] hover:border-[#48699B] text-[#B6C3D6]'
                        }`}
                      >
                        {opt}
                      </button>
                    );
                  })}
                </div>
              </div>

              <Button
                theme="pixel-signal"
                type="button"
                variant="primary"
                size="md"
                isLoading={loading}
                onClick={() => onSaveDraft('interests')}
                className="w-full"
              >
                Save &amp; Continue
              </Button>
            </div>
          ) : null}

          {profileStep === 'interests' ? (
            <div className="space-y-4">
              <div className="space-y-1">
                <span className="block text-[13px] font-medium text-[#F1F5FB]">
                  Select 2 to 5 Interests ({selectedInterests.length}/5)
                </span>
                <p className="text-[12px] text-[#8797B0]">
                  Shared interests make thoughtful first messages easier.
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                {catalogInterests.map((item) => {
                  const selected = selectedInterests.includes(item.name);
                  return (
                    <button
                      key={item.id}
                      type="button"
                      aria-pressed={selected}
                      onClick={() => onToggleInterest(item.name)}
                      className={`min-h-[40px] px-3 py-1.5 rounded-[8px] border text-[12px] font-medium transition-colors ps-focus-ring ${
                        selected
                          ? 'bg-[#1263CC] border-[#5CB8FF] text-white'
                          : 'bg-[#070B16] border-[#2B4266] text-[#B6C3D6] hover:border-[#48699B]'
                      }`}
                    >
                      {item.name}
                    </button>
                  );
                })}
              </div>
              <Button
                theme="pixel-signal"
                type="button"
                variant="primary"
                size="md"
                isLoading={loading}
                onClick={() => onSaveDraft('prompts')}
                className="w-full"
              >
                Save &amp; Continue
              </Button>
            </div>
          ) : null}

          {profileStep === 'prompts' ? (
            <div className="space-y-4">
              <div className="space-y-2 rounded-[10px] border border-[#2B4266] bg-[#070B16] p-3.5">
                <label
                  htmlFor="prompt-primary-select"
                  className="block text-[12px] font-medium text-[#8CE7FF]"
                >
                  Featured Conversation Prompt
                </label>
                <PixelSelect
                  id="prompt-primary-select"
                  value={selectedPromptId}
                  placeholder="Choose a prompt..."
                  options={catalogPrompts.map((p) => ({ value: p.id, label: p.promptText }))}
                  onChange={onSelectedPromptIdChange}
                />
                <textarea
                  rows={3}
                  maxLength={240}
                  value={promptAnswer}
                  onChange={(e) => onPromptAnswerChange(e.target.value)}
                  placeholder="Write your reply..."
                  className="w-full rounded-[8px] border border-[#2B4266] bg-[#0D172A] p-2.5 text-[13px] text-[#F1F5FB] placeholder-[#8797B0] focus:border-[#5CB8FF] outline-none"
                />
              </div>

              <Button
                theme="pixel-signal"
                type="button"
                variant="primary"
                size="md"
                isLoading={loading}
                onClick={() => onSaveDraft('photos')}
                className="w-full"
              >
                Save &amp; Continue
              </Button>
            </div>
          ) : null}

          {profileStep === 'photos' ? (
            <div className="space-y-4">
              <div className="rounded-[10px] border border-[#2B4266] bg-[#070B16] p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="text-[13px] font-medium text-[#F1F5FB]">
                      Profile Photos ({photos.length}/6)
                    </p>
                    <p className="text-[11px] text-[#8797B0]">
                      At least 1 photo is required to publish; saving draft works without one.
                    </p>
                  </div>
                  <label className="relative inline-flex items-center justify-center min-h-[40px] px-3.5 rounded-[8px] border border-[#48699B] bg-[#14213A] hover:bg-[#1D2E50] text-[12px] font-medium text-[#F1F5FB] cursor-pointer focus-within:outline focus-within:outline-2 focus-within:outline-[#5CB8FF] focus-within:outline-offset-2">
                    <input
                      type="file"
                      accept={allowedMimes.join(',')}
                      disabled={uploadingPhoto || photos.length >= 6}
                      onChange={onPhotoUpload}
                      className="sr-only peer"
                    />
                    <span className="peer-disabled:opacity-45">
                      {uploadingPhoto ? 'Uploading...' : 'Add Photo'}
                    </span>
                  </label>
                </div>

                {photos.length > 0 ? (
                  <div className="grid grid-cols-3 gap-2.5">
                    {photos.map((photo, idx) => (
                      <div
                        key={photo.id}
                        className="relative aspect-[4/5] rounded-[8px] border border-[#2B4266] bg-[#0A1430] overflow-hidden"
                      >
                        {photo.photoUrl ? (
                          <img
                            src={photo.photoUrl}
                            alt={`Profile photo ${idx + 1}`}
                            className="w-full h-full object-cover object-[50%_20%]"
                          />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center text-[11px] text-[#8797B0]">
                            Stored
                          </div>
                        )}
                        <button
                          type="button"
                          onClick={() => onRemovePhoto(photo.id)}
                          aria-label={`Remove photo ${idx + 1}`}
                          className="absolute top-1.5 right-1.5 min-w-[28px] min-h-[28px] px-1.5 rounded-[6px] bg-[#070B16]/85 border border-[#2B4266] text-[11px] text-[#F1F5FB] hover:text-[#F07878]"
                        >
                          Remove
                        </button>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="rounded-[8px] border border-dashed border-[#2B4266] py-6 px-4 text-center text-[12px] text-[#8797B0]">
                    No photos uploaded yet. You can save your draft now and upload later.
                  </div>
                )}
              </div>

              <div className="rounded-[10px] border border-[#2B4266] bg-[#0A1430]/75 p-4 space-y-2 text-[12px]">
                <p className="font-mono uppercase tracking-[0.12em] text-[#8CE7FF] text-[11px]">
                  Publication Checklist
                </p>
                <ChecklistRow
                  ok={readyName}
                  label="Display name set"
                  onFix={() => onProfileStepChange('basics')}
                />
                <ChecklistRow
                  ok={readyBio}
                  label={`Bio is 20+ characters (${bio.trim().length}/20)`}
                  onFix={() => onProfileStepChange('intentions')}
                />
                <ChecklistRow
                  ok={readyInterests}
                  label={`At least 2 interests selected (${selectedInterests.length}/2)`}
                  onFix={() => onProfileStepChange('interests')}
                />
                <ChecklistRow
                  ok={readyPhoto}
                  label="At least 1 photo uploaded"
                  onFix={() => onProfileStepChange('photos')}
                />
              </div>

              <label className="flex items-start gap-2.5 rounded-[8px] border border-[#2B4266] bg-[#070B16] p-3 text-[12px] leading-relaxed text-[#B6C3D6] cursor-pointer">
                <input
                  type="checkbox"
                  checked={acceptGuidelinesConsent}
                  onChange={(e) => onAcceptGuidelinesChange(e.target.checked)}
                  className="mt-0.5 w-4 h-4 rounded border-[#48699B] bg-[#0D172A]"
                />
                <span>
                  I confirm I am 18+ and currently enrolled in an approved IITM BS track, and I
                  accept the{' '}
                  <Link href="/safety" className="text-[#8CE7FF] underline hover:text-[#F1F5FB] ps-focus-ring rounded-[4px]">
                    Safety Guidelines
                  </Link>
                  ,{' '}
                  <Link href="/terms" className="text-[#8CE7FF] underline hover:text-[#F1F5FB] ps-focus-ring rounded-[4px]">
                    Terms
                  </Link>
                  , and{' '}
                  <Link href="/privacy" className="text-[#8CE7FF] underline hover:text-[#F1F5FB] ps-focus-ring rounded-[4px]">
                    Privacy Policy
                  </Link>
                  .
                </span>
              </label>

              <div className="flex flex-col sm:flex-row gap-3">
                <Button
                  theme="pixel-signal"
                  type="button"
                  variant="secondary"
                  size="lg"
                  isLoading={loading}
                  onClick={() => onSaveDraft()}
                  className="w-full sm:w-auto"
                >
                  Save Draft
                </Button>
                <Button
                  theme="pixel-signal"
                  type="button"
                  variant="primary"
                  size="lg"
                  disabled={!canPublish}
                  isLoading={loading}
                  onClick={onPublish}
                  className="w-full sm:flex-1"
                >
                  Publish Profile
                </Button>
              </div>
            </div>
          ) : null}
        </div>

        <aside className="lg:col-span-5 rounded-[12px] border border-[#2B4266] bg-[#070B16] p-4 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#8797B0]">
              Live Card Preview
            </span>
            <PixelSignalMark variant="compact" size={18} centerTone="rose" decorative />
          </div>

          <div className="rounded-[10px] border border-[#2B4266] bg-[#0A1430] overflow-hidden">
            <div className="aspect-[4/5] bg-[#0D172A] flex items-center justify-center relative">
              {primaryPhoto?.photoUrl ? (
                <img
                  src={primaryPhoto.photoUrl}
                  alt="Primary profile preview"
                  className="w-full h-full object-cover object-[50%_20%]"
                />
              ) : (
                <div className="flex flex-col items-center gap-2 text-[#8797B0]">
                  <PixelSignalMark variant="color" size={32} centerTone="blue" decorative />
                  <span className="text-[11px] font-mono">Photo Preview</span>
                </div>
              )}
              <div className="absolute top-2.5 left-2.5">
                <Badge theme="pixel-signal" variant="programme" size="sm">
                  {programmeLabel}
                </Badge>
              </div>
            </div>

            <div className="p-3.5 space-y-2">
              <div className="flex items-baseline justify-between gap-2">
                <p className="text-[16px] font-display font-bold text-[#F1F5FB] truncate">
                  {displayName.trim() || 'Your Display Name'}
                </p>
                {termOrYear.trim() ? (
                  <span className="text-[11px] font-mono text-[#8CE7FF] shrink-0">
                    {termOrYear.trim()}
                  </span>
                ) : null}
              </div>
              {locationCity || locationState ? (
                <p className="text-[12px] text-[#8797B0] truncate">
                  {[locationCity.trim(), locationState.trim()].filter(Boolean).join(', ')}
                </p>
              ) : null}
              <p className="text-[12px] leading-relaxed text-[#B6C3D6] line-clamp-3">
                {bio.trim() || 'Your short introduction will appear here once written.'}
              </p>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
};

const ChecklistRow: React.FC<{ ok: boolean; label: string; onFix?: () => void }> = ({
  ok,
  label,
  onFix,
}) => (
  <div className="flex items-center justify-between gap-2">
    <span className={ok ? 'text-[#F1F5FB]' : 'text-[#E8C078]'}>{label}</span>
    {ok ? (
      <span className="font-mono text-[11px] text-[#77C5A1]">Ready</span>
    ) : onFix ? (
      <button
        type="button"
        onClick={onFix}
        className="font-mono text-[11px] text-[#8CE7FF] hover:text-[#F1F5FB] underline ps-focus-ring rounded-[4px]"
      >
        Complete
      </button>
    ) : (
      <span className="font-mono text-[11px] text-[#E8C078]">Pending</span>
    )}
  </div>
);
