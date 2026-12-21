'use client';

import React, { useEffect, useRef, useState } from 'react';
import type { DiscoveryCandidate } from '../../lib/api';
import {
  formatCandidateHeading,
  formatCoarseLocation,
  formatIntentionLabel,
  formatProgrammeLabel,
  getInitials,
} from '../../lib/discover-state';
import { HeartIcon, MoreVerticalIcon, ShieldIcon, XIcon } from '../icons';
import { Button, PortraitFrame } from '../ui';

export interface DiscoverCardProps {
  candidate: DiscoveryCandidate;
  photoIndex: number;
  brokenPhotoIds: Record<string, boolean>;
  activeAction: 'like' | 'pass' | 'block' | null;
  actionError: { kind: 'like' | 'pass' | 'block'; message: string; profileId: string } | null;
  onSelectPhoto: (idx: number) => void;
  onPrevPhoto: () => void;
  onNextPhoto: () => void;
  onPhotoError: (photoId: string) => void;
  onPass: () => void;
  onLike: () => void;
  onRetryError: () => void;
  onOpenFullProfile: () => void;
  onOpenReport: () => void;
  onOpenBlock: () => void;
}

/**
 * Calm, person-first Pixel Signal Discover Candidate Card.
 * Puts portrait, name, bio, conversation prompt, and interests at center stage
 * with restrained metadata and accessible Pass / Like actions.
 */
export const DiscoverCard: React.FC<DiscoverCardProps> = ({
  candidate,
  photoIndex,
  brokenPhotoIds,
  activeAction,
  actionError,
  onSelectPhoto,
  onPhotoError,
  onPass,
  onLike,
  onRetryError,
  onOpenFullProfile,
  onOpenReport,
  onOpenBlock,
}) => {
  const [menuOpen, setMenuOpen] = useState(false);
  const menuContainerRef = useRef<HTMLDivElement | null>(null);
  const menuToggleRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    setMenuOpen(false);
  }, [candidate.profileId]);

  useEffect(() => {
    if (!menuOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setMenuOpen(false);
        menuToggleRef.current?.focus();
      }
    };
    const handlePointer = (e: MouseEvent) => {
      if (menuContainerRef.current && !menuContainerRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    window.addEventListener('keydown', handleKey);
    document.addEventListener('mousedown', handlePointer);
    return () => {
      window.removeEventListener('keydown', handleKey);
      document.removeEventListener('mousedown', handlePointer);
    };
  }, [menuOpen]);

  const photos = candidate.photos || [];
  const coarseLocation = formatCoarseLocation(candidate.locationCity, candidate.locationState);
  const intentionLabel = formatIntentionLabel(candidate.intention);
  const sharedSet = new Set(candidate.sharedInterests || []);
  const primaryPrompt = candidate.promptAnswers[0] ?? null;

  return (
    <article
      aria-label="Current discovery candidate"
      data-testid="discover-candidate-card"
      className="rounded-[16px] border border-white/[0.07] bg-[#12151B] overflow-hidden flex flex-col"
    >
      {/* Inline Action Error Preserve & Retry Banner */}
      {actionError && actionError.profileId === candidate.profileId && (
        <div
          role="alert"
          className="px-5 py-3 bg-[#34161D] border-b border-[#F07878]/40 flex flex-wrap items-center justify-between gap-3 text-sm text-[#F07878]"
        >
          <span>{actionError.message}</span>
          <Button
            theme="pixel-signal"
            variant="secondary"
            size="sm"
            onClick={onRetryError}
          >
            Retry
          </Button>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-12">
        {/* Left Portrait Column — Unified 4:5 PortraitFrame primitive */}
        <div className="md:col-span-5 relative w-full bg-[#0E1116] overflow-hidden border-b md:border-b-0 md:border-r border-white/[0.07]">
          <PortraitFrame
            photos={photos}
            altBase={candidate.displayName}
            activeIndex={photoIndex}
            onChangeIndex={onSelectPhoto}
            brokenPhotoIds={brokenPhotoIds}
            onPhotoError={onPhotoError}
            fallbackInitials={getInitials(candidate.displayName)}
            showCounter
          />
        </div>

        {/* Right Editorial Identity, Story & Desktop Action Column */}
        <div className="md:col-span-7 p-5 sm:p-6 lg:p-8 flex flex-col justify-between gap-5 min-w-0">
          <div className="flex flex-col gap-4">
            {/* Identity + Subtle Safety/Detail Menu */}
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <h2
                  data-testid="candidate-heading"
                  className="text-[1.5rem] sm:text-[1.75rem] font-semibold text-[#F1F5FB] tracking-[-0.02em] leading-[1.15]"
                >
                  {formatCandidateHeading(candidate.displayName, candidate.age)}
                </h2>

                <p className="text-xs sm:text-[13px] text-[#B6C3D6] mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-0.5">
                  {candidate.isVerified !== false && (
                    <>
                      <span className="inline-flex items-center gap-1 text-[#77C5A1] font-medium">
                        <ShieldIcon size={13} color="#77C5A1" aria-hidden="true" />
                        Verified
                      </span>
                      <span aria-hidden="true" className="text-[#48699B]">·</span>
                    </>
                  )}
                  <span>{formatProgrammeLabel(candidate.programmeFamily)}</span>
                  {candidate.gender && (
                    <>
                      <span aria-hidden="true" className="text-[#48699B]">·</span>
                      <span className="text-[#B6C3D6]">
                        {candidate.gender === 'WOMAN'
                          ? 'Woman'
                          : candidate.gender === 'MAN'
                            ? 'Man'
                            : 'Non-binary'}
                      </span>
                    </>
                  )}
                  {candidate.pronouns && (
                    <>
                      <span aria-hidden="true" className="text-[#48699B]">·</span>
                      <span className="text-[#8797B0]">{candidate.pronouns}</span>
                    </>
                  )}
                  {candidate.currentTerm && (
                    <>
                      <span aria-hidden="true" className="text-[#48699B]">·</span>
                      <span className="text-[#8797B0]">{candidate.currentTerm}</span>
                    </>
                  )}
                </p>

                {(coarseLocation || !candidate.ageVisible || intentionLabel) && (
                  <p className="text-xs text-[#8797B0] mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5">
                    {coarseLocation && <span>{coarseLocation}</span>}
                    {!candidate.ageVisible && (
                      <>
                        {coarseLocation && <span aria-hidden="true">·</span>}
                        <span>Age private</span>
                      </>
                    )}
                    {intentionLabel && (
                      <>
                        {(coarseLocation || !candidate.ageVisible) && <span aria-hidden="true">·</span>}
                        <span className="text-[#B6C3D6]">{intentionLabel}</span>
                      </>
                    )}
                  </p>
                )}
              </div>

              <div className="relative shrink-0" ref={menuContainerRef}>
                <button
                  ref={menuToggleRef}
                  type="button"
                  onClick={() => setMenuOpen((prev) => !prev)}
                  aria-expanded={menuOpen}
                  aria-haspopup="menu"
                  aria-label="Profile and safety options"
                  data-testid="candidate-options-btn"
                  className="min-w-[44px] min-h-[44px] rounded-[8px] border border-[#2B4266] bg-[#14213A] text-[#B6C3D6] hover:text-[#F1F5FB] hover:border-[#48699B] flex items-center justify-center ps-focus-ring transition-colors"
                >
                  <MoreVerticalIcon size={18} aria-hidden="true" />
                </button>

                {menuOpen && (
                  <div
                    role="menu"
                    aria-label="Profile actions"
                    className="absolute right-0 top-12 w-48 rounded-[8px] border border-[#48699B] bg-[#14213A] p-1.5 shadow-xl z-30 flex flex-col gap-0.5 text-xs"
                  >
                    <button
                      type="button"
                      role="menuitem"
                      data-testid="open-full-profile-btn"
                      onClick={() => {
                        setMenuOpen(false);
                        onOpenFullProfile();
                      }}
                      className="min-h-[40px] px-3 text-left rounded-[6px] text-[#F1F5FB] hover:bg-[#1B2C49] ps-focus-ring"
                    >
                      View Profile
                    </button>
                    <button
                      type="button"
                      role="menuitem"
                      data-testid="report-open-btn"
                      onClick={() => {
                        setMenuOpen(false);
                        onOpenReport();
                      }}
                      className="min-h-[40px] px-3 text-left rounded-[6px] text-[#B6C3D6] hover:bg-[#1B2C49] hover:text-[#E6BC69] ps-focus-ring"
                    >
                      Report
                    </button>
                    <button
                      type="button"
                      role="menuitem"
                      data-testid="block-open-btn"
                      onClick={() => {
                        setMenuOpen(false);
                        onOpenBlock();
                      }}
                      className="min-h-[40px] px-3 text-left rounded-[6px] text-[#F07878] hover:bg-[#34161D] ps-focus-ring"
                    >
                      Block
                    </button>
                  </div>
                )}
              </div>
            </div>

            {/* Bio */}
            <p className="text-sm sm:text-[15px] text-[#A6B0BC] leading-[1.65] whitespace-pre-line break-words">
              {candidate.bio?.trim() || 'No written biography added yet.'}
            </p>

            {/* Primary Conversation Prompt (soft tonal surface, zero loud blue box) */}
            {primaryPrompt && (
              <div className="rounded-[12px] bg-[#181C24] p-4">
                <p className="text-xs font-medium text-[#A6B0BC]">{primaryPrompt.promptText}</p>
                <p className="text-sm text-[#F0F1EE] mt-1.5 leading-relaxed">
                  {primaryPrompt.answerText}
                </p>
              </div>
            )}

            {/* Typography-Led Interests */}
            {candidate.interests.length > 0 && (
              <div>
                <div className="flex items-baseline justify-between gap-2 mb-1">
                  <h3 className="text-xs font-medium text-[#8797B0]">Interests</h3>
                  <div className="flex items-center gap-3">
                    {candidate.sharedInterests && candidate.sharedInterests.length > 0 && (
                      <span className="text-xs text-[#6BB5FF]">
                        {candidate.sharedInterests.length} shared
                      </span>
                    )}
                    {candidate.promptAnswers.length > 1 && (
                      <button
                        type="button"
                        onClick={onOpenFullProfile}
                        className="text-xs font-medium text-[#6BB5FF] hover:text-[#F1F5FB] ps-focus-ring rounded-[4px]"
                      >
                        View Profile
                      </button>
                    )}
                  </div>
                </div>
                <p className="text-xs sm:text-sm text-[#B6C3D6] leading-relaxed">
                  {candidate.interests.map((interest, idx) => (
                    <React.Fragment key={interest}>
                      {idx > 0 && (
                        <span aria-hidden="true" className="text-[#48699B] mx-1.5">
                          ·
                        </span>
                      )}
                      <span className={sharedSet.has(interest) ? 'text-[#F1F5FB] font-medium' : undefined}>
                        {interest}
                      </span>
                    </React.Fragment>
                  ))}
                </p>
              </div>
            )}
          </div>

          {/* Desktop & Tablet Primary Actions + Quiet Privacy Footer */}
          <div className="hidden md:flex flex-col gap-3 pt-4 border-t border-white/[0.07]">
            <div className="grid grid-cols-2 gap-3">
              <Button
                theme="pixel-signal"
                variant="secondary"
                size="lg"
                onClick={onPass}
                disabled={Boolean(activeAction)}
                isLoading={activeAction === 'pass'}
                data-testid="pass-btn"
                leftIcon={<XIcon size={18} aria-hidden="true" />}
                className="w-full"
              >
                Pass
              </Button>
              <Button
                theme="pixel-signal"
                variant="warm"
                size="lg"
                onClick={onLike}
                disabled={Boolean(activeAction)}
                isLoading={activeAction === 'like'}
                data-testid="like-btn"
                leftIcon={
                  <HeartIcon size={18} color="#FDE7F0" fill="#E87A9F" aria-hidden="true" />
                }
                className="w-full"
              >
                Like
              </Button>
            </div>
            <div className="flex items-center justify-between text-xs text-[#6F7A87]">
              <span>Passes stay private</span>
              <button
                type="button"
                onClick={onOpenFullProfile}
                data-testid="view-profile-btn"
                className="font-medium text-[#A6B0BC] hover:text-[#F0F1EE] ps-focus-ring rounded-[4px] py-0.5 transition-colors"
              >
                View Full Profile
              </button>
            </div>
          </div>
        </div>
      </div>
    </article>
  );
};
