'use client';

import React, { useEffect, useState } from 'react';
import { PROGRAMME_LABELS } from '../../lib/discover-state';
import { Button } from '../ui';

export interface DiscoverFilterPrefs {
  minAge: number;
  maxAge: number;
  allowedProgrammes: string[];
}

export const DEFAULT_DISCOVER_PREFS: DiscoverFilterPrefs = {
  minAge: 18,
  maxAge: 35,
  allowedProgrammes: Object.keys(PROGRAMME_LABELS),
};

export interface DiscoverFilterDrawerProps {
  isOpen: boolean;
  appliedPrefs: DiscoverFilterPrefs | null;
  isSaving: boolean;
  error: string | null;
  onApply: (next: DiscoverFilterPrefs) => void;
  onCancel: () => void;
}

/**
 * Private reciprocal preference filter drawer for Discover.
 * Edits strictly the backend-supported age range (18+) and 4 approved IITM BS tracks.
 */
export const DiscoverFilterDrawer: React.FC<DiscoverFilterDrawerProps> = ({
  isOpen,
  appliedPrefs,
  isSaving,
  error,
  onApply,
  onCancel,
}) => {
  const [minAge, setMinAge] = useState<number>(appliedPrefs?.minAge ?? DEFAULT_DISCOVER_PREFS.minAge);
  const [maxAge, setMaxAge] = useState<number>(appliedPrefs?.maxAge ?? DEFAULT_DISCOVER_PREFS.maxAge);
  const [selectedProgrammes, setSelectedProgrammes] = useState<string[]>(
    appliedPrefs?.allowedProgrammes?.length
      ? appliedPrefs.allowedProgrammes
      : DEFAULT_DISCOVER_PREFS.allowedProgrammes,
  );
  const [validationError, setValidationError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setMinAge(appliedPrefs?.minAge ?? DEFAULT_DISCOVER_PREFS.minAge);
    setMaxAge(appliedPrefs?.maxAge ?? DEFAULT_DISCOVER_PREFS.maxAge);
    setSelectedProgrammes(
      appliedPrefs?.allowedProgrammes?.length
        ? appliedPrefs.allowedProgrammes
        : DEFAULT_DISCOVER_PREFS.allowedProgrammes,
    );
    setValidationError(null);
  }, [isOpen, appliedPrefs]);

  if (!isOpen) return null;

  const toggleProgramme = (code: string) => {
    setValidationError(null);
    setSelectedProgrammes((prev) => {
      if (prev.includes(code)) {
        if (prev.length <= 1) {
          setValidationError('Keep at least one approved IITM BS programme selected.');
          return prev;
        }
        return prev.filter((item) => item !== code);
      }
      return [...prev, code];
    });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setValidationError(null);

    if (!Number.isFinite(minAge) || minAge < 18) {
      setValidationError('Minimum age preference cannot be below 18.');
      return;
    }
    if (!Number.isFinite(maxAge) || maxAge < minAge) {
      setValidationError('Minimum age cannot exceed maximum age.');
      return;
    }
    if (selectedProgrammes.length === 0) {
      setValidationError('Select at least one approved IITM BS programme track.');
      return;
    }

    onApply({
      minAge: Math.floor(minAge),
      maxAge: Math.floor(maxAge),
      allowedProgrammes: selectedProgrammes,
    });
  };

  const handleReset = () => {
    setValidationError(null);
    setMinAge(DEFAULT_DISCOVER_PREFS.minAge);
    setMaxAge(DEFAULT_DISCOVER_PREFS.maxAge);
    setSelectedProgrammes(DEFAULT_DISCOVER_PREFS.allowedProgrammes);
  };

  const activeError = validationError || error;

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      data-testid="discover-filter-drawer"
      aria-label="Discovery filter preferences"
      className="rounded-[12px] border border-[#2B4266] bg-[#0D172A] p-4 sm:p-5 flex flex-col gap-4"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-[#2B4266] pb-3">
        <div>
          <h2 className="text-sm font-semibold text-[#F1F5FB]">Discovery Filters</h2>
          <p className="text-xs text-[#8797B0] mt-0.5">
            Applied privately with reciprocal matching across 18+ verified peers.
          </p>
        </div>
        <button
          type="button"
          onClick={handleReset}
          disabled={isSaving}
          className="text-xs font-medium text-[#6BB5FF] hover:text-[#F1F5FB] px-2 py-1 rounded-[6px] ps-focus-ring transition-colors"
        >
          Reset to all
        </button>
      </div>

      {activeError && (
        <div
          role="alert"
          className="rounded-[8px] border border-[#F07878]/45 bg-[#34161D] px-3.5 py-2.5 text-xs text-[#F07878]"
        >
          {activeError}
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-start">
        {/* Age Bounds */}
        <div className="md:col-span-4 grid grid-cols-2 gap-3">
          <label className="flex flex-col gap-1.5 text-xs font-medium text-[#B6C3D6]">
            <span>Min Age (18+)</span>
            <input
              type="number"
              min={18}
              max={99}
              value={Number.isFinite(minAge) ? minAge : 18}
              onChange={(e) => {
                setValidationError(null);
                setMinAge(parseInt(e.target.value, 10) || 18);
              }}
              data-testid="filter-min-age"
              className="h-11 px-3 rounded-[8px] border border-[#6489C4] bg-[#070B16] text-sm text-[#F1F5FB] tabular-nums focus:border-[#5CB8FF] focus:outline-none ps-focus-ring"
            />
          </label>
          <label className="flex flex-col gap-1.5 text-xs font-medium text-[#B6C3D6]">
            <span>Max Age</span>
            <input
              type="number"
              min={18}
              max={99}
              value={Number.isFinite(maxAge) ? maxAge : 35}
              onChange={(e) => {
                setValidationError(null);
                setMaxAge(parseInt(e.target.value, 10) || 35);
              }}
              data-testid="filter-max-age"
              className="h-11 px-3 rounded-[8px] border border-[#6489C4] bg-[#070B16] text-sm text-[#F1F5FB] tabular-nums focus:border-[#5CB8FF] focus:outline-none ps-focus-ring"
            />
          </label>
        </div>

        {/* 4 Approved IITM BS Programmes */}
        <fieldset className="md:col-span-8 flex flex-col gap-2">
          <legend className="text-xs font-medium text-[#B6C3D6] mb-1">
            Approved IITM BS Programmes
          </legend>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {Object.entries(PROGRAMME_LABELS).map(([code, label]) => {
              const checked = selectedProgrammes.includes(code);
              return (
                <label
                  key={code}
                  className={`flex items-center gap-2.5 min-h-[44px] px-3 py-2 rounded-[8px] border text-xs cursor-pointer transition-colors ${
                    checked
                      ? 'bg-[#14213A] border-[#6489C4] text-[#F1F5FB]'
                      : 'bg-[#070B16] border-[#2B4266] text-[#8797B0] hover:border-[#48699B]'
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={checked}
                    disabled={isSaving}
                    onChange={() => toggleProgramme(code)}
                    className="w-4 h-4 accent-[#1263CC] shrink-0"
                  />
                  <span className="leading-snug">{label}</span>
                </label>
              );
            })}
          </div>
        </fieldset>
      </div>

      <div className="flex flex-wrap items-center justify-end gap-2.5 pt-2 border-t border-[#2B4266]">
        <Button
          theme="pixel-signal"
          type="button"
          variant="secondary"
          size="sm"
          disabled={isSaving}
          onClick={onCancel}
          data-testid="filter-cancel-btn"
        >
          Cancel
        </Button>
        <Button
          theme="pixel-signal"
          type="submit"
          variant="primary"
          size="sm"
          isLoading={isSaving}
          data-testid="filter-apply-btn"
        >
          Apply Filters
        </Button>
      </div>
    </form>
  );
};
