'use client';

import React, { useState } from 'react';
import { api } from '../../lib/api';
import {
  GENDER_OPTIONS,
  INTENTION_OPTIONS,
  INTERESTED_IN_OPTIONS,
  type GenderIdentity,
} from '../../lib/onboarding-helpers';
import { Button } from './Button';

export interface MatchingSetupGateProps {
  initialGender?: GenderIdentity | null;
  initialShowGenderOnProfile?: boolean;
  initialInterestedIn?: GenderIdentity[];
  initialIntention?: string | null;
  onComplete: () => void;
}

/**
 * Focused 1-screen Pixel Signal setup card shown on /discover for existing verified
 * accounts that have not yet set their gender or interested-in preferences.
 */
export const MatchingSetupGate: React.FC<MatchingSetupGateProps> = ({
  initialGender = null,
  initialShowGenderOnProfile = true,
  initialInterestedIn = [],
  initialIntention = INTENTION_OPTIONS[0],
  onComplete,
}) => {
  const [gender, setGender] = useState<GenderIdentity | null>(initialGender);
  const [showGenderOnProfile, setShowGenderOnProfile] = useState<boolean>(initialShowGenderOnProfile);
  const [interestedIn, setInterestedIn] = useState<GenderIdentity[]>(initialInterestedIn);
  const [intention, setIntention] = useState<string>(initialIntention || INTENTION_OPTIONS[0]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isEveryone =
    interestedIn.includes('WOMAN') &&
    interestedIn.includes('MAN') &&
    interestedIn.includes('NON_BINARY');

  const toggleInterested = (value: GenderIdentity) => {
    setInterestedIn((prev) =>
      prev.includes(value) ? prev.filter((g) => g !== value) : [...prev, value],
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!gender) {
      setError('Please select how you identify.');
      return;
    }
    if (interestedIn.length === 0) {
      setError('Please select at least one group you would like to see.');
      return;
    }
    setError(null);
    setSaving(true);
    try {
      await Promise.all([
        api.updateProfile({ gender, showGenderOnProfile, intention }),
        api.updatePreferences({ interestedIn }),
      ]);
      onComplete();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Unable to save your preferences. Please retry.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-[520px] mx-auto px-4 py-10 sm:py-16">
      <form
        onSubmit={handleSubmit}
        data-testid="matching-setup-gate"
        className="rounded-[14px] border border-[#2C6EC4]/45 bg-[#0D172A]/95 p-6 sm:p-7 space-y-6 shadow-[0_24px_60px_rgba(0,0,0,0.45)]"
      >
        <div className="space-y-1.5">
          <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#8CE7FF]">
            Quick Setup
          </p>
          <h1 className="text-[22px] font-semibold text-[#F1F5FB] tracking-[-0.02em]">
            Two quick details before Discover
          </h1>
          <p className="text-[13px] text-[#8797B0] leading-relaxed">
            SayMyName now uses strictly reciprocal matching. Share who you are and who you want to see to unlock your feed.
          </p>
        </div>

        <div className="space-y-2.5">
          <span className="block text-[13px] font-medium text-[#B6C3D6]">I am</span>
          <div className="grid grid-cols-3 gap-2">
            {GENDER_OPTIONS.map((opt) => {
              const selected = gender === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setGender(opt.value)}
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
              onChange={(e) => setShowGenderOnProfile(e.target.checked)}
              className="w-3.5 h-3.5 accent-[#1677F2]"
            />
            <span>Show my gender on my profile</span>
          </label>
        </div>

        <div className="space-y-2">
          <span className="block text-[13px] font-medium text-[#B6C3D6]">Show me</span>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {INTERESTED_IN_OPTIONS.map((opt) => {
              const selected = interestedIn.includes(opt.value);
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => toggleInterested(opt.value)}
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
              onClick={() => setInterestedIn(['WOMAN', 'MAN', 'NON_BINARY'])}
              className={`min-h-[44px] rounded-[8px] border px-3 text-[13px] transition-colors ps-focus-ring ${
                isEveryone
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
          <span className="block text-[13px] font-medium text-[#B6C3D6]">Looking for</span>
          <div className="grid grid-cols-1 gap-1.5">
            {INTENTION_OPTIONS.map((opt) => {
              const selected = intention === opt;
              return (
                <button
                  key={opt}
                  type="button"
                  onClick={() => setIntention(opt)}
                  className={`min-h-[42px] text-left rounded-[8px] border px-3.5 text-[13px] transition-colors ps-focus-ring ${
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

        {error ? (
          <p role="alert" className="text-[12.5px] text-[#F07878]">
            {error}
          </p>
        ) : null}

        <Button
          theme="pixel-signal"
          type="submit"
          variant="primary"
          size="md"
          isLoading={saving}
          className="w-full"
        >
          Unlock Discover
        </Button>
      </form>
    </div>
  );
};

export default MatchingSetupGate;
