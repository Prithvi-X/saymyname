'use client';

import React from 'react';
import { Badge, Button, Input } from '../ui';
import { CheckIcon, XIcon } from '../icons';
import {
  INTENTION_OPTIONS,
  MAX_BIO_LENGTH,
  MAX_INTERESTS_SELECTED,
  MAX_PROMPTS_ANSWERED,
  PROGRAMME_LABELS,
  STUDY_LEVEL_OPTIONS,
  type InterestItem,
  type PromptAnswerEntry,
  type PromptItem,
} from './types';

export interface ProfileEditorSectionProps {
  displayName: string;
  programmeFamily: string;
  currentTerm: string;
  locationCity: string;
  locationState: string;
  ageDisplayMode: 'hidden' | 'show_calculated_age';
  intention: string;
  bio: string;
  selectedInterests: string[];
  catalogInterests: InterestItem[];
  promptAnswers: PromptAnswerEntry[];
  catalogPrompts: PromptItem[];
  isProfileDirty: boolean;
  isSaving: boolean;
  saveError: string | null;
  saveFeedback: string | null;
  saveActionBarRef?: React.RefObject<HTMLDivElement | null>;
  onChangeDisplayName: (value: string) => void;
  onChangeTerm: (value: string) => void;
  onChangeCity: (value: string) => void;
  onChangeState: (value: string) => void;
  onChangeAgeDisplayMode: (mode: 'hidden' | 'show_calculated_age') => void;
  onChangeIntention: (value: string) => void;
  onChangeBio: (value: string) => void;
  onToggleInterest: (name: string) => void;
  onAddPrompt: (prompt: PromptItem) => void;
  onChangePromptAnswer: (index: number, answerText: string) => void;
  onRemovePrompt: (index: number) => void;
  onSubmit: (e: React.FormEvent) => void;
  onOpenPreview: () => void;
}

/**
 * Pixel Signal Public Identity, Biography, Interests, and Prompts Form.
 * Retains entered data on validation or server failure and never fakes auto-save.
 */
export const ProfileEditorSection: React.FC<ProfileEditorSectionProps> = ({
  displayName,
  programmeFamily,
  currentTerm,
  locationCity,
  locationState,
  ageDisplayMode,
  intention,
  bio,
  selectedInterests,
  catalogInterests,
  promptAnswers,
  catalogPrompts,
  isProfileDirty,
  isSaving,
  saveError,
  saveFeedback,
  saveActionBarRef,
  onChangeDisplayName,
  onChangeTerm,
  onChangeCity,
  onChangeState,
  onChangeAgeDisplayMode,
  onChangeIntention,
  onChangeBio,
  onToggleInterest,
  onAddPrompt,
  onChangePromptAnswer,
  onRemovePrompt,
  onSubmit,
  onOpenPreview,
}) => {
  return (
    <form
      onSubmit={onSubmit}
      noValidate
      data-testid="profile-edit-form"
      className="rounded-[12px] border border-[#2B4266] bg-[#0D172A] divide-y divide-[#2B4266] overflow-hidden"
    >
      {/* Section 1: Public Identity & Academics */}
      <div className="p-5 sm:p-6 flex flex-col gap-5">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#2B4266]">
          <h2 className="text-lg font-semibold text-[#F1F5FB]">
            Public Identity &amp; Academics
          </h2>
          <Badge theme="pixel-signal" variant="neutral" size="sm">
            Visible in Discover
          </Badge>
        </div>

        <Input
          theme="pixel-signal"
          id="profile-display-name"
          label="Preferred Display Name"
          type="text"
          value={displayName}
          onChange={(e) => onChangeDisplayName(e.target.value)}
          placeholder="e.g. Ananya"
          maxLength={50}
          required
          helperText="How peers address you. Roll numbers, account IDs, or email addresses are prohibited."
        />

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Input
            theme="pixel-signal"
            id="profile-track-locked"
            label="Verified Academic Programme"
            type="text"
            value={PROGRAMME_LABELS[programmeFamily] || programmeFamily}
            disabled
            helperText="Locked to verified institutional record."
          />

          <div className="flex flex-col gap-1.5">
            <label htmlFor="profile-term-select" className="text-[13px] font-medium text-[#B6C3D6]">
              Current Study Level / Term
            </label>
            <select
              id="profile-term-select"
              value={currentTerm}
              onChange={(e) => onChangeTerm(e.target.value)}
              className="w-full px-3.5 h-12 rounded-[8px] bg-[#070B16] border border-[#6489C4] hover:border-[#85A6DA] text-sm text-[#F1F5FB] focus-visible:outline-none focus:border-[#5CB8FF] focus:ring-1 focus:ring-[#5CB8FF] transition-colors"
            >
              {STUDY_LEVEL_OPTIONS.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <Input
            theme="pixel-signal"
            id="profile-city"
            label="City (Coarse)"
            type="text"
            value={locationCity}
            onChange={(e) => onChangeCity(e.target.value)}
            placeholder="e.g. Bengaluru"
            maxLength={60}
          />
          <Input
            theme="pixel-signal"
            id="profile-state"
            label="State"
            type="text"
            value={locationState}
            onChange={(e) => onChangeState(e.target.value)}
            placeholder="e.g. Karnataka"
            maxLength={60}
          />
          <div className="flex flex-col gap-1.5">
            <label htmlFor="profile-age-mode" className="text-[13px] font-medium text-[#B6C3D6]">
              Age Display
            </label>
            <select
              id="profile-age-mode"
              value={ageDisplayMode}
              onChange={(e) =>
                onChangeAgeDisplayMode(e.target.value as 'hidden' | 'show_calculated_age')
              }
              className="w-full px-3.5 h-12 rounded-[8px] bg-[#070B16] border border-[#6489C4] hover:border-[#85A6DA] text-sm text-[#F1F5FB] focus-visible:outline-none focus:border-[#5CB8FF] focus:ring-1 focus:ring-[#5CB8FF] transition-colors"
            >
              <option value="show_calculated_age">Display verified age</option>
              <option value="hidden">Hide age on profile</option>
            </select>
          </div>
        </div>

        <div className="flex flex-col gap-1.5">
          <label htmlFor="profile-intention" className="text-[13px] font-medium text-[#B6C3D6]">
            Looking For / Intention
          </label>
          <select
            id="profile-intention"
            value={intention}
            onChange={(e) => onChangeIntention(e.target.value)}
            className="w-full px-3.5 h-12 rounded-[8px] bg-[#070B16] border border-[#6489C4] hover:border-[#85A6DA] text-sm text-[#F1F5FB] focus-visible:outline-none focus:border-[#5CB8FF] focus:ring-1 focus:ring-[#5CB8FF] transition-colors"
          >
            {INTENTION_OPTIONS.map((opt) => (
              <option key={opt} value={opt}>
                {opt}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Section 2: Biography */}
      <div className="p-5 sm:p-6 flex flex-col gap-3">
        <div className="flex items-center justify-between">
          <label htmlFor="profile-bio-textarea" className="text-base font-semibold text-[#F1F5FB]">
            About You
          </label>
          <span
            className={`text-xs font-mono tabular-nums ${
              bio.length > 480 ? 'text-[#E6BC69]' : 'text-[#8797B0]'
            }`}
          >
            {bio.length}/{MAX_BIO_LENGTH}
          </span>
        </div>
        <textarea
          id="profile-bio-textarea"
          value={bio}
          onChange={(e) => onChangeBio(e.target.value)}
          maxLength={MAX_BIO_LENGTH}
          rows={5}
          placeholder="Share your interests, ideas that excite you, and the kind of connection you are looking for..."
          className="w-full p-4 rounded-[8px] bg-[#070B16] border border-[#6489C4] hover:border-[#85A6DA] text-sm text-[#F1F5FB] placeholder:text-[#8797B0] leading-relaxed focus-visible:outline-none focus:border-[#5CB8FF] focus:ring-1 focus:ring-[#5CB8FF] resize-none transition-colors"
        />
        <p className="text-xs text-[#8797B0]">
          Minimum 20 characters recommended for Discovery readiness.
        </p>
      </div>

      {/* Section 3: Personal Interests */}
      <div className="p-5 sm:p-6 flex flex-col gap-4">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-semibold text-[#F1F5FB]">
              Personal Passions &amp; Interests
            </h2>
            <p className="text-[13px] text-[#B6C3D6] mt-0.5">
              Select 3 to {MAX_INTERESTS_SELECTED} interests that reflect your pursuits.
            </p>
          </div>
          <span className="text-xs font-mono text-[#6BB5FF] font-medium tabular-nums shrink-0">
            {selectedInterests.length}/{MAX_INTERESTS_SELECTED} selected
          </span>
        </div>

        <div className="flex flex-wrap gap-2">
          {catalogInterests.map((interest) => {
            const isSelected = selectedInterests.includes(interest.name);
            return (
              <button
                key={interest.id}
                type="button"
                aria-pressed={isSelected}
                onClick={() => onToggleInterest(interest.name)}
                className={`min-h-[38px] px-3.5 py-1.5 rounded-[8px] text-[13px] font-medium border transition-colors ps-focus-ring ${
                  isSelected
                    ? 'bg-[#1B2C49] border-[#6489C4] text-[#F1F5FB]'
                    : 'bg-[#14213A] border-[#2B4266] text-[#B6C3D6] hover:border-[#48699B] hover:text-[#F1F5FB]'
                }`}
              >
                {isSelected ? '✓ ' : '+ '}
                {interest.name}
              </button>
            );
          })}
        </div>
      </div>

      {/* Section 4: Conversation Prompts */}
      <div className="p-5 sm:p-6 flex flex-col gap-4">
        <div>
          <h2 className="text-base font-semibold text-[#F1F5FB]">Conversation Prompts</h2>
          <p className="text-[13px] text-[#B6C3D6] mt-0.5">
            Answer up to {MAX_PROMPTS_ANSWERED} prompts to spark genuine conversations.
          </p>
        </div>

        <div className="flex flex-col gap-4">
          {promptAnswers.map((item, idx) => (
            <div
              key={item.promptId || idx}
              className="p-4 rounded-[8px] bg-[#14213A] border border-[#2B4266] flex flex-col gap-2.5"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-[13px] text-[#6BB5FF] font-medium">
                  {item.promptText || 'Conversation Prompt'}
                </span>
                <button
                  type="button"
                  onClick={() => onRemovePrompt(idx)}
                  className="text-xs font-medium text-[#F07878] hover:underline py-1 px-2 rounded-[4px] ps-focus-ring"
                >
                  Remove
                </button>
              </div>
              <textarea
                value={item.answerText}
                onChange={(e) => onChangePromptAnswer(idx, e.target.value)}
                maxLength={250}
                rows={3}
                aria-label={`Response for ${item.promptText || 'Conversation prompt'}`}
                placeholder="Your thoughtful response..."
                className="w-full p-3.5 rounded-[8px] bg-[#070B16] border border-[#6489C4] text-sm text-[#F1F5FB] placeholder:text-[#8797B0] focus-visible:outline-none focus:border-[#5CB8FF] focus:ring-1 focus:ring-[#5CB8FF] resize-none"
              />
              <div className="text-right text-xs font-mono text-[#8797B0] tabular-nums">
                {item.answerText.length}/250
              </div>
            </div>
          ))}

          {promptAnswers.length < MAX_PROMPTS_ANSWERED && (
            <div className="flex flex-col gap-1.5">
              <label htmlFor="add-prompt-select" className="text-[13px] font-medium text-[#B6C3D6]">
                Add a prompt ({promptAnswers.length}/{MAX_PROMPTS_ANSWERED})
              </label>
              <select
                id="add-prompt-select"
                value=""
                onChange={(e) => {
                  const targetId = e.target.value;
                  if (!targetId) return;
                  const pObj = catalogPrompts.find((p) => p.id === targetId);
                  if (pObj) onAddPrompt(pObj);
                }}
                className="w-full px-3.5 h-12 rounded-[8px] bg-[#070B16] border border-[#6489C4] text-sm text-[#F1F5FB] focus-visible:outline-none focus:border-[#5CB8FF] focus:ring-1 focus:ring-[#5CB8FF]"
              >
                <option value="">Select a prompt to answer...</option>
                {catalogPrompts
                  .filter((cp) => !promptAnswers.some((pa) => pa.promptId === cp.id))
                  .map((cp) => (
                    <option key={cp.id} value={cp.id}>
                      {cp.promptText}
                    </option>
                  ))}
              </select>
            </div>
          )}
        </div>
      </div>

      {/* Save Action Bar */}
      <div ref={saveActionBarRef} className="px-5 sm:px-6 py-4 bg-[#0A1430]/75 flex flex-col gap-3">
        {saveError && (
          <div
            role="alert"
            data-testid="edit-save-error"
            className="px-4 py-3 rounded-[8px] bg-[#34161D] border border-[#F07878]/45 text-[#F07878] text-xs flex items-center gap-2"
          >
            <XIcon size={15} className="shrink-0" aria-hidden="true" />
            <span>{saveError}</span>
          </div>
        )}
        {saveFeedback && (
          <div
            role="status"
            data-testid="edit-save-feedback"
            className="px-4 py-3 rounded-[8px] bg-[#132B24] border border-[#77C5A1]/45 text-[#77C5A1] text-xs flex items-center gap-2"
          >
            <CheckIcon size={15} className="shrink-0" aria-hidden="true" />
            <span>{saveFeedback}</span>
          </div>
        )}
        {isProfileDirty && !saveError && (
          <p data-testid="profile-unsaved-notice" className="text-xs text-[#E6BC69]">
            You have unsaved profile or interest edits — click Save Profile Changes below to persist them.
          </p>
        )}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Button
            theme="pixel-signal"
            type="submit"
            variant="primary"
            size="md"
            disabled={isSaving}
            isLoading={isSaving}
            data-testid="save-profile-btn"
          >
            {isSaving ? 'Saving Changes...' : 'Save Profile Changes'}
          </Button>
          <Button
            theme="pixel-signal"
            type="button"
            variant="secondary"
            size="md"
            onClick={onOpenPreview}
          >
            Open Peer Preview
          </Button>
        </div>
      </div>
    </form>
  );
};
