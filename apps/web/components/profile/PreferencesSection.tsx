'use client';

import React from 'react';
import { Button, RangeSlider } from '../ui';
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
 * Softened PreferencesSection (member-ui-contract.md §3 & §4).
 * - Uses custom dual-handle RangeSlider (zero native white number spinners).
 * - Clean Pause Discovery toggle at the top.
 * - Single calm privacy footnote at the bottom.
 */
export const PreferencesSection: React.FC<PreferencesSectionProps> = ({
  preferences,
  isSaving,
  onChangeMinAge,
  onChangeMaxAge,
  onToggleProgramme,
  onToggleInterestedIn,
  onSelectEveryone,
  onToggleShowInDiscovery,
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
      className="rounded-[16px] border border-white/[0.07] bg-[#12151B] divide-y divide-white/[0.07] overflow-hidden"
    >
      {/* Pause Discovery toggle at the top */}
      {onToggleShowInDiscovery && (
        <div className="p-5 sm:p-6 flex items-center justify-between gap-4">
          <div className="min-w-0">
            <h2 className="text-[15px] font-semibold text-[#F0F1EE]">Show me in Discover</h2>
            <p className="text-[12.5px] text-[#6F7A87] mt-0.5">
              Turn off to pause appearing to new people without losing your matches.
            </p>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={preferences.showInDiscovery}
            aria-label="Show me in Discover"
            onClick={() => onToggleShowInDiscovery(!preferences.showInDiscovery)}
            className={`relative w-11 h-6 rounded-full shrink-0 transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#2F7CF6] ${
              preferences.showInDiscovery ? 'bg-[#2F7CF6]' : 'bg-white/15'
            }`}
          >
            <span
              className={`absolute top-0.5 left-0.5 w-5 h-5 rounded-full bg-[#F0F1EE] transition-transform ${
                preferences.showInDiscovery ? 'translate-x-5' : 'translate-x-0'
              }`}
            />
          </button>
        </div>
      )}

      {/* Show me */}
      <div className="p-5 sm:p-6 flex flex-col gap-3.5">
        <div>
          <h2 className="text-[15px] font-semibold text-[#F0F1EE]">Show me</h2>
          <p className="text-[12.5px] text-[#6F7A87] mt-0.5">
            Only people who also want to see you will appear.
          </p>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {SHOW_ME_OPTIONS.map((opt) => {
            const isChecked = selectedGenders.includes(opt.value);
            return (
              <button
                key={opt.value}
                type="button"
                onClick={() => onToggleInterestedIn?.(opt.value)}
                disabled={!onToggleInterestedIn}
                className={`min-h-[42px] px-3 rounded-[10px] text-[13px] font-medium transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#2F7CF6] ${
                  isChecked
                    ? 'bg-[#2F7CF6]/18 text-[#F0F1EE] border border-[#2F7CF6]/55'
                    : 'bg-[#0E1116] text-[#A6B0BC] border border-white/[0.07] hover:text-[#F0F1EE]'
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
            className={`min-h-[42px] px-3 rounded-[10px] text-[13px] font-medium transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#2F7CF6] ${
              isEveryone
                ? 'bg-[#2F7CF6]/22 text-[#F0F1EE] border border-[#2F7CF6]/70'
                : 'bg-[#0E1116] text-[#A6B0BC] border border-white/[0.07] hover:text-[#F0F1EE]'
            } disabled:opacity-60`}
          >
            Everyone
          </button>
        </div>
      </div>

      {/* Age Range (custom dual-handle RangeSlider, zero white spinners) */}
      <div className="p-5 sm:p-6">
        <RangeSlider
          min={18}
          max={65}
          valueMin={preferences.minAge}
          valueMax={preferences.maxAge}
          label="Age range"
          formatValue={(v) => String(v)}
          onChange={(nextMin, nextMax) => {
            onChangeMinAge(nextMin);
            onChangeMaxAge(nextMax);
          }}
        />
      </div>

      {/* Programmes */}
      <div className="p-5 sm:p-6 flex flex-col gap-3.5">
        <h2 className="text-[15px] font-semibold text-[#F0F1EE]">IITM BS programmes</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {Object.entries(PROGRAMME_LABELS).map(([code, label]) => {
            const isChecked = preferences.allowedProgrammes.includes(code);
            return (
              <label
                key={code}
                className={`flex items-center gap-3 px-3.5 min-h-[48px] rounded-[10px] border cursor-pointer transition-colors ${
                  isChecked
                    ? 'bg-[#181C24] border-[#2F7CF6]/45 text-[#F0F1EE]'
                    : 'bg-[#0E1116] border-white/[0.07] text-[#A6B0BC] hover:text-[#F0F1EE]'
                }`}
              >
                <input
                  type="checkbox"
                  checked={isChecked}
                  onChange={() => onToggleProgramme(code)}
                  className="w-4 h-4 accent-[#2F7CF6] shrink-0"
                />
                <span className="text-[13px] font-medium">{label}</span>
              </label>
            );
          })}
        </div>
      </div>

      <div className="px-5 sm:px-6 py-4 bg-[#0E1116]/60 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <p className="text-[12px] text-[#6F7A87]">
          Your preferences stay private and never appear on your profile.
        </p>
        <Button
          theme="pixel-signal"
          type="submit"
          variant="primary"
          size="md"
          isLoading={isSaving}
          data-testid="save-preferences-btn"
          className="sm:w-auto w-full shrink-0"
        >
          Save Preferences
        </Button>
      </div>
    </form>
  );
};
