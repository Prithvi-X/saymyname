'use client';

import React from 'react';
import { Button, Input } from '../ui';
import { LockIcon } from '../icons';
import { PROGRAMME_LABELS, type DatingPreferencesState, type GenderIdentity } from './types';

const SHOW_ME_OPTIONS: readonly { value: GenderIdentity; label: string }[] = [
  { value: 'WOMAN', label: 'Women' },
  { value: 'MAN', label: 'Men' },
  { value: 'NON_BINARY', label: 'Non-binary' },
];

export interface PreferencesSectionProps {
  preferences: DatingPreferencesState;
  isSaving: boolean;
  onChangeMinAge: (minAge: number) => void;
  onChangeMaxAge: (maxAge: number) => void;
  onToggleProgramme: (code: string) => void;
  onToggleInterestedIn?: (gender: GenderIdentity) => void;
  onSelectEveryone?: () => void;
  onToggleShowInDiscovery?: (checked: boolean) => void;
  onSubmit: (e: React.FormEvent) => void;
}

/**
 * Pixel Signal Confidential Discovery Preferences:
 * Strictly separated from public profile content. Saved explicitly via PUT /profiles/me/preferences.
 */
export const PreferencesSection: React.FC<PreferencesSectionProps> = ({
  preferences,
  isSaving,
  onChangeMinAge,
  onChangeMaxAge,
  onToggleProgramme,
  onToggleInterestedIn,
  onSelectEveryone,
  onSubmit,
}) => {
  const selectedGenders = preferences.interestedIn || [];
  const isEveryone =
    selectedGenders.includes('WOMAN') &&
    selectedGenders.includes('MAN') &&
    selectedGenders.includes('NON_BINARY');
  return (
    <form
      onSubmit={onSubmit}
      data-testid="profile-preferences-form"
      className="rounded-[12px] border border-[#2B4266] bg-[#0D172A] divide-y divide-[#2B4266] overflow-hidden"
    >
      <div className="p-5 bg-[#14213A]/80 flex items-start gap-3">
        <LockIcon size={17} color="#6BB5FF" className="shrink-0 mt-0.5" aria-hidden="true" />
        <div className="text-[13px] text-[#B6C3D6] leading-relaxed">
          <strong className="text-[#F1F5FB]">Confidential discovery criteria:</strong>{' '}
          These filters guide reciprocal matching in Discover and never appear on your public profile card or Peer Preview.
        </div>
      </div>

      <div className="p-5 sm:p-6 flex flex-col gap-4">
        <div>
          <h2 className="text-lg font-semibold text-[#F1F5FB]">Show me</h2>
          <p className="text-[13px] text-[#B6C3D6] mt-1">
            Only people who also want to see you will appear in Discover.
          </p>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {SHOW_ME_OPTIONS.map((opt) => {
            const isChecked = selectedGenders.includes(opt.value);
            return (
              <button
                key={opt.value}
                type="button"
                onClick={() => onToggleInterestedIn?.(opt.value)}
                disabled={!onToggleInterestedIn}
                className={`min-h-[48px] px-3 rounded-[8px] border text-[13px] font-medium transition-colors ps-focus-ring ${
                  isChecked
                    ? 'bg-[#1B2C49] border-[#6489C4] text-[#F1F5FB]'
                    : 'bg-[#070B16] border-[#2B4266] text-[#B6C3D6] hover:bg-[#14213A]'
                } disabled:opacity-60`}
              >
                {opt.label}
              </button>
            );
          })}
          <button
            type="button"
            onClick={() => onSelectEveryone?.()}
            disabled={!onSelectEveryone}
            className={`min-h-[48px] px-3 rounded-[8px] border text-[13px] font-medium transition-colors ps-focus-ring ${
              isEveryone
                ? 'bg-[#1677F2]/20 border-[#5CB8FF] text-[#F1F5FB]'
                : 'bg-[#070B16] border-[#2B4266] text-[#B6C3D6] hover:bg-[#14213A]'
            } disabled:opacity-60`}
          >
            Everyone
          </button>
        </div>
      </div>

      <div className="p-5 sm:p-6 flex flex-col gap-4">
        <div>
          <h2 className="text-lg font-semibold text-[#F1F5FB]">Target Age Range</h2>
          <p className="text-[13px] text-[#B6C3D6] mt-1">
            Phase 1 is strictly restricted to verified adults aged 18 and above.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Input
            theme="pixel-signal"
            id="pref-min-age"
            label="Minimum Age (18+)"
            type="number"
            min={18}
            max={preferences.maxAge}
            value={preferences.minAge}
            onChange={(e) => onChangeMinAge(parseInt(e.target.value, 10) || 18)}
          />
          <Input
            theme="pixel-signal"
            id="pref-max-age"
            label="Maximum Age"
            type="number"
            min={preferences.minAge}
            max={65}
            value={preferences.maxAge}
            onChange={(e) => onChangeMaxAge(parseInt(e.target.value, 10) || 35)}
          />
        </div>
      </div>

      <div className="p-5 sm:p-6 flex flex-col gap-4">
        <div>
          <h2 className="text-lg font-semibold text-[#F1F5FB]">
            Approved IITM BS Programme Tracks
          </h2>
          <p className="text-[13px] text-[#B6C3D6] mt-1">
            Choose which of the four approved non-campus BS tracks you are open to discovering:
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {Object.entries(PROGRAMME_LABELS).map(([code, label]) => {
            const isChecked = preferences.allowedProgrammes.includes(code);
            return (
              <label
                key={code}
                className={`flex items-center gap-3 p-4 min-h-[52px] rounded-[8px] border cursor-pointer transition-colors ${
                  isChecked
                    ? 'bg-[#1B2C49] border-[#6489C4] text-[#F1F5FB]'
                    : 'bg-[#070B16] border-[#2B4266] text-[#B6C3D6] hover:bg-[#14213A]'
                }`}
              >
                <input
                  type="checkbox"
                  checked={isChecked}
                  onChange={() => onToggleProgramme(code)}
                  className="w-4 h-4 accent-[#1263CC] shrink-0"
                />
                <span className="text-[13px] font-medium">{label}</span>
              </label>
            );
          })}
        </div>
      </div>

      <div className="p-5 sm:p-6 bg-[#070B16]/60 text-[13px] text-[#B6C3D6] leading-relaxed">
        <strong className="text-[#F1F5FB]">Discovery queue status:</strong> Pause or resume
        your visibility in Discover from the <strong className="text-[#F1F5FB]">Visibility</strong>{' '}
        tab or header control so your Discover status stays consistent in one place.
      </div>

      <div className="px-5 sm:px-6 py-4 bg-[#0A1430]/75">
        <Button
          theme="pixel-signal"
          type="submit"
          variant="primary"
          size="md"
          disabled={isSaving}
          isLoading={isSaving}
          data-testid="save-preferences-btn"
        >
          {isSaving ? 'Saving...' : 'Save Private Preferences'}
        </Button>
      </div>
    </form>
  );
};
