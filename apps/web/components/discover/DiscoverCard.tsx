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
import {
  BookOpenIcon,
  HeartIcon,
  MoreVerticalIcon,
  PinIcon,
  XIcon,
} from '../icons';
import { Button, InterestIcon, PortraitFrame, VerifiedSeal } from '../ui';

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
  const secondaryThumbs = photos
    .map((p, idx) => ({ photo: p, idx }))
    .filter(({ photo }) => Boolean(photo.photoUrl) && !brokenPhotoIds[photo.id]);
  const showSideStrip = secondaryThumbs.length >= 2;

  return (
    <article
      aria-label="Current discovery candidate"
      data-testid="discover-candidate-card"
      className="relative w-full min-w-0 rounded-tl-none rounded-br-none rounded-tr-[14px] rounded-bl-[14px] border border-[#2A3546] bg-[#0F131A] overflow-hidden flex flex-col shadow-[0_24px_64px_rgba(0,0,0,0.48)]"
    >
      {/* Signature Pixel Signal Stepped Corner Accents — flush on 90° edges (zero curve clipping) */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute -top-px -left-px z-20 flex flex-col"
      >
        <span className="flex">
          <span className="w-[5px] h-[5px] bg-[#35C8F4]" />
          <span className="w-[5px] h-[5px] bg-[#1677F2]" />
          <span className="w-[5px] h-[5px] bg-[#1677F2]/55" />
        </span>
        <span className="flex">
          <span className="w-[5px] h-[5px] bg-[#1677F2]" />
          <span className="w-[5px] h-[5px] bg-[#F2789F]/90" />
        </span>
        <span className="flex">
          <span className="w-[5px] h-[5px] bg-[#1677F2]/55" />
        </span>
      </span>
      <span
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-px -right-px z-20 flex flex-col items-end"
      >
        <span className="flex">
          <span className="w-[5px] h-[5px] bg-[#1677F2]/55" />
        </span>
        <span className="flex">
          <span className="w-[5px] h-[5px] bg-[#35C8F4]/75" />
          <span className="w-[5px] h-[5px] bg-[#1677F2]" />
        </span>
        <span className="flex">
          <span className="w-[5px] h-[5px] bg-[#1677F2]/55" />
          <span className="w-[5px] h-[5px] bg-[#1677F2]" />
          <span className="w-[5px] h-[5px] bg-[#35C8F4]" />
        </span>
      </span>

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
        {/* Left Visual Gallery — Balanced 6/6 on single photo, 7/5 with side strip */}
        <div
          className={`${showSideStrip ? 'md:col-span-7' : 'md:col-span-6'} relative w-full bg-[#0B0D10] overflow-hidden border-b md:border-b-0 md:border-r border-white/[0.08] flex max-h-[460px] md:max-h-none md:h-[min(560px,calc(100dvh-185px))]`}
        >
          <div className="relative flex-1 min-w-0 h-full">
            <PortraitFrame
              photos={photos}
              altBase={candidate.displayName}
              activeIndex={photoIndex}
              onChangeIndex={onSelectPhoto}
              brokenPhotoIds={brokenPhotoIds}
              onPhotoError={onPhotoError}
              fallbackInitials={getInitials(candidate.displayName)}
              showCounter
              className="md:aspect-auto md:h-full"
            />
          </div>

          {showSideStrip && (
            <div className="hidden lg:flex w-[112px] shrink-0 flex-col gap-1.5 p-1.5 bg-[#0B0D10] border-l border-white/[0.06]">
              {secondaryThumbs.slice(0, 3).map(({ photo, idx }) => {
                const isActive = idx === photoIndex;
                return (
                  <button
                    key={photo.id}
                    type="button"
                    onClick={() => onSelectPhoto(idx)}
                    aria-label={`View photo ${idx + 1} of ${candidate.displayName}`}
                    className={`relative flex-1 min-h-0 overflow-hidden rounded-[6px] border transition-colors ps-focus-ring ${
                      isActive
                        ? 'border-[#35C8F4] ring-1 ring-[#35C8F4]/40'
                        : 'border-white/[0.08] opacity-65 hover:opacity-100 hover:border-[#48699B]'
                    }`}
                  >
                    <img
                      src={photo.photoUrl || ''}
                      alt=""
                      onError={() => onPhotoError(photo.id)}
                      className="w-full h-full object-cover object-top"
                    />
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Right Brand-Editorial Identity, Visual Stamps & Tactile Actions */}
        <div
          className={`${showSideStrip ? 'md:col-span-5' : 'md:col-span-6'} p-5 sm:p-6 lg:p-8 flex flex-col justify-between gap-6 min-w-0 bg-[radial-gradient(circle_at_top_right,rgba(22,119,242,0.07),transparent_55%)]`}
        >
          <div className="flex flex-col gap-5">
            {/* Identity Header + Compact Verified Badge + Overflow Menu */}
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2.5">
                  <h2
                    data-testid="candidate-heading"
                    className="text-[1.7rem] sm:text-[1.95rem] font-semibold text-[#F0F1EE] tracking-[-0.025em] leading-[1.08]"
                  >
                    {formatCandidateHeading(candidate.displayName, candidate.age)}
                  </h2>
                  {candidate.isVerified !== false && (
                    <VerifiedSeal size={22} className="translate-y-[1px]" />
                  )}
                </div>

                {/* Tight, Harmonized Metadata Strip */}
                <div className="mt-3.5 flex flex-wrap items-center gap-2 text-[12px] leading-none">
                  <span className="inline-flex items-center gap-1.5 rounded-[6px] border border-[#243042] bg-[#141A24] px-2.5 py-1.5 text-[#D1DAE6]">
                    <BookOpenIcon size={13} className="text-[#7FB5FF] shrink-0" aria-hidden="true" />
                    <span>{formatProgrammeLabel(candidate.programmeFamily)}</span>
                  </span>
                  {candidate.currentTerm && (
                    <span className="inline-flex items-center gap-1.5 rounded-[6px] border border-[#243042] bg-[#141A24] px-2.5 py-1.5 text-[#B6C3D6]">
                      <svg
                        width="13"
                        height="13"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.75"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        className="text-[#7FB5FF] shrink-0"
                        aria-hidden="true"
                      >
                        <path d="M22 10v6M2 10l10-5 10 5-10 5z" />
                        <path d="M6 12v5c3 3 9 3 12 0v-5" />
                      </svg>
                      <span>{candidate.currentTerm}</span>
                    </span>
                  )}
                  {coarseLocation && (
                    <span className="inline-flex items-center gap-1.5 rounded-[6px] border border-[#243042] bg-[#141A24] px-2.5 py-1.5 text-[#D1DAE6]">
                      <PinIcon size={13} className="text-[#7FB5FF] shrink-0" aria-hidden="true" />
                      <span>{coarseLocation}</span>
                    </span>
                  )}
                  {intentionLabel && (
                    <span className="inline-flex items-center gap-1.5 rounded-[6px] border border-[#F2789F]/30 bg-[#F2789F]/10 px-2.5 py-1.5 text-[#F9D5E1]">
                      <HeartIcon size={12} color="#F2789F" fill="#F2789F" aria-hidden="true" />
                      <span>{intentionLabel}</span>
                    </span>
                  )}
                  {(candidate.gender || candidate.pronouns || !candidate.ageVisible) && (
                    <span className="inline-flex items-center gap-1.5 rounded-[6px] border border-[#243042] bg-[#141A24] px-2.5 py-1.5 text-[#9AA8BC]">
                      {candidate.gender === 'WOMAN'
                        ? 'Woman'
                        : candidate.gender === 'MAN'
                          ? 'Man'
                          : candidate.gender === 'NON_BINARY'
                            ? 'Non-binary'
                            : null}
                      {candidate.gender && candidate.pronouns ? ' · ' : null}
                      {candidate.pronouns}
                      {!candidate.ageVisible && (
                        <>
                          {(candidate.gender || candidate.pronouns) ? ' · ' : null}
                          Age private
                        </>
                      )}
                    </span>
                  )}
                </div>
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
                  className="min-w-[40px] min-h-[40px] rounded-[6px] border border-[#2A3546] bg-[#141A24] text-[#9AA8BC] hover:text-[#F0F1EE] hover:border-[#35C8F4]/50 flex items-center justify-center ps-focus-ring transition-colors"
                >
                  <MoreVerticalIcon size={18} aria-hidden="true" />
                </button>

                {menuOpen && (
                  <div
                    role="menu"
                    aria-label="Profile actions"
                    className="absolute right-0 top-12 w-48 rounded-[8px] border border-[#3B4C66] bg-[#141A24] p-1.5 shadow-xl z-30 flex flex-col gap-0.5 text-xs"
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

            {/* Subtle Horizontal Hairline */}
            <div className="h-px w-full bg-white/[0.06]" aria-hidden="true" />

            {/* Bio — Clean left accent bar for visual anchor */}
            <p className="border-l-2 border-[#35C8F4]/70 pl-3.5 text-[15px] sm:text-[16px] text-[#E6ECF5] leading-[1.6] whitespace-pre-line break-words">
              {candidate.bio?.trim() || 'No written biography added yet.'}
            </p>

            {/* SayMyName [·] Bracketed Pull-Quote Prompt */}
            {primaryPrompt && (
              <div className="relative pl-3.5 py-0.5 border-l-2 border-[#1677F2]/70">
                <span
                  aria-hidden="true"
                  className="absolute -left-[4px] top-1.5 w-[6px] h-[6px] bg-[#F2789F]"
                />
                <p className="text-xs text-[#8B949E]">{primaryPrompt.promptText}</p>
                <p className="text-sm sm:text-[15px] text-[#F0F1EE] mt-1 leading-relaxed font-medium">
                  {primaryPrompt.answerText}
                </p>
              </div>
            )}

            {/* Auto-width Interest Chips (hug content tightly — zero stretched void) */}
            {candidate.interests.length > 0 && (
              <div className="flex flex-col gap-2.5">
                {candidate.sharedInterests && candidate.sharedInterests.length > 0 && (
                  <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#7FB5FF]">
                    <span className="w-1.5 h-1.5 bg-[#35C8F4]" aria-hidden="true" />
                    {candidate.sharedInterests.length} shared
                  </span>
                )}
                <div className="flex flex-wrap gap-2">
                  {candidate.interests.map((interest) => {
                    const isShared = sharedSet.has(interest);
                    return (
                      <div
                        key={interest}
                        className={`inline-flex items-center gap-1.5 rounded-[6px] border px-3 py-1.5 text-[12.5px] leading-none transition-colors ${
                          isShared
                            ? 'border-[#35C8F4]/55 bg-[#1677F2]/15 text-[#F0F1EE] font-medium'
                            : 'border-[#263244] bg-[#141A24] text-[#D1DAE6]'
                        }`}
                      >
                        <InterestIcon label={interest} />
                        <span className="whitespace-nowrap">{interest}</span>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* Anchored Tactile Pass / Like Footer with Subtle [·] Brand Interval */}
          <div className="hidden md:flex flex-col gap-3 pt-4 border-t border-white/[0.08]">
            <div className="grid grid-cols-12 gap-3">
              <Button
                theme="pixel-signal"
                variant="secondary"
                size="lg"
                onClick={onPass}
                disabled={Boolean(activeAction)}
                isLoading={activeAction === 'pass'}
                data-testid="pass-btn"
                leftIcon={<XIcon size={17} aria-hidden="true" />}
                className="col-span-5 w-full"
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
                  <HeartIcon size={17} color="#FDE7F0" fill="#F2789F" aria-hidden="true" />
                }
                className="col-span-7 w-full"
              >
                Like
              </Button>
            </div>
            <div className="flex items-center justify-between text-xs text-[#7F8CA0]">
              <span className="inline-flex items-center gap-2">
                <span aria-hidden="true" className="inline-flex items-center gap-[3px]">
                  <span className="w-[3px] h-[8px] bg-[#1677F2]/80" />
                  <span className="w-[3px] h-[3px] bg-[#F2789F]" />
                  <span className="w-[3px] h-[8px] bg-[#35C8F4]/80" />
                </span>
                Passes stay private
              </span>
              <button
                type="button"
                onClick={onOpenFullProfile}
                data-testid="view-profile-btn"
                className="font-medium text-[#7FB5FF] hover:text-[#F0F1EE] ps-focus-ring rounded-[4px] py-0.5 transition-colors"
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
