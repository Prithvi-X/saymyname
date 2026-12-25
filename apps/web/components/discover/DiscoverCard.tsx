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
  CalendarIcon,
  CompassIcon,
  GameIcon,
  HeartIcon,
  MicIcon,
  MoreVerticalIcon,
  PinIcon,
  ShieldIcon,
  SparklesIcon,
  XIcon,
} from '../icons';
import { Button, PortraitFrame } from '../ui';

function renderInterestGlyph(label: string) {
  const k = label.toLowerCase();
  const cls = 'w-4 h-4 shrink-0 text-[#35C8F4]';
  if (k.includes('book') || k.includes('read') || k.includes('learn') || k.includes('stat') || k.includes('ml')) {
    return <BookOpenIcon size={15} className={cls} aria-hidden="true" />;
  }
  if (k.includes('game') || k.includes('chess') || k.includes('esport')) {
    return <GameIcon size={15} className={cls} aria-hidden="true" />;
  }
  if (k.includes('music') || k.includes('sing') || k.includes('pod') || k.includes('audio')) {
    return <MicIcon size={15} className={cls} aria-hidden="true" />;
  }
  if (k.includes('travel') || k.includes('hik') || k.includes('cycl') || k.includes('run') || k.includes('outdoor')) {
    return <CompassIcon size={15} className={cls} aria-hidden="true" />;
  }
  if (k.includes('event') || k.includes('fest') || k.includes('plan')) {
    return <CalendarIcon size={15} className={cls} aria-hidden="true" />;
  }
  return <SparklesIcon size={15} className={cls} aria-hidden="true" />;
}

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
      className="relative rounded-[14px] border border-[#2A3546] bg-[#0F131A] overflow-hidden flex flex-col shadow-[0_24px_64px_rgba(0,0,0,0.48)]"
    >
      {/* Signature Pixel Signal Stepped Corner Accents (mirrors header [·] & LoginCanvas) */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute top-0 left-0 z-20 flex flex-col"
      >
        <span className="flex">
          <span className="w-[5px] h-[5px] bg-[#35C8F4]" />
          <span className="w-[5px] h-[5px] bg-[#1677F2]" />
          <span className="w-[5px] h-[5px] bg-[#1677F2]/40" />
        </span>
        <span className="flex">
          <span className="w-[5px] h-[5px] bg-[#1677F2]" />
          <span className="w-[5px] h-[5px] bg-[#F2789F]/85" />
        </span>
      </span>
      <span
        aria-hidden="true"
        className="pointer-events-none absolute bottom-0 right-0 z-20 flex flex-col items-end"
      >
        <span className="flex">
          <span className="w-[5px] h-[5px] bg-[#35C8F4]/70" />
          <span className="w-[5px] h-[5px] bg-[#1677F2]" />
        </span>
        <span className="flex">
          <span className="w-[5px] h-[5px] bg-[#1677F2]/40" />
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
        {/* Left Visual Gallery — Hero Portrait + Optional Stacked Secondary Strip */}
        <div
          className={`${showSideStrip ? 'md:col-span-7' : 'md:col-span-5'} relative w-full bg-[#0B0D10] overflow-hidden border-b md:border-b-0 md:border-r border-white/[0.08] flex`}
        >
          <div className="relative flex-1 min-w-0">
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
          className={`${showSideStrip ? 'md:col-span-5' : 'md:col-span-7'} p-5 sm:p-6 lg:p-7 flex flex-col justify-between gap-5 min-w-0 bg-[radial-gradient(circle_at_top_right,rgba(22,119,242,0.08),transparent_58%)]`}
        >
          <div className="flex flex-col gap-5">
            {/* Identity Header + Compact Verified Badge + Overflow Menu */}
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2.5">
                  <h2
                    data-testid="candidate-heading"
                    className="text-[1.6rem] sm:text-[1.85rem] font-semibold text-[#F0F1EE] tracking-[-0.025em] leading-[1.1]"
                  >
                    {formatCandidateHeading(candidate.displayName, candidate.age)}
                  </h2>
                  {candidate.isVerified !== false && (
                    <span className="inline-flex items-center gap-1 rounded-[4px] border border-[#77C5A1]/30 bg-[#77C5A1]/10 px-2 py-0.5 text-[11px] font-medium text-[#77C5A1]">
                      <ShieldIcon size={12} color="#77C5A1" aria-hidden="true" />
                      Verified
                    </span>
                  )}
                </div>

                {/* Compact Icon-Led Visual Stamp Row (replaces dot-separated prose) */}
                <div className="mt-3 flex flex-wrap gap-1.5 text-xs">
                  <span className="inline-flex items-center gap-1.5 rounded-[4px] border border-[#283344] bg-[#141A24] px-2.5 py-1 text-[#CBD5E1]">
                    <BookOpenIcon size={13} className="text-[#6BB5FF] shrink-0" aria-hidden="true" />
                    <span>{formatProgrammeLabel(candidate.programmeFamily)}</span>
                  </span>
                  {candidate.currentTerm && (
                    <span className="inline-flex items-center gap-1.5 rounded-[4px] border border-[#283344] bg-[#141A24] px-2.5 py-1 text-[#A6B4C8]">
                      {candidate.currentTerm}
                    </span>
                  )}
                  {coarseLocation && (
                    <span className="inline-flex items-center gap-1 rounded-[4px] border border-[#283344] bg-[#141A24] px-2.5 py-1 text-[#CBD5E1]">
                      <PinIcon size={13} className="text-[#35C8F4] shrink-0" aria-hidden="true" />
                      {coarseLocation}
                    </span>
                  )}
                  {intentionLabel && (
                    <span className="inline-flex items-center gap-1.5 rounded-[4px] border border-[#F2789F]/25 bg-[#F2789F]/10 px-2.5 py-1 text-[#F8D0DE]">
                      <HeartIcon size={12} color="#F2789F" fill="#F2789F" aria-hidden="true" />
                      {intentionLabel}
                    </span>
                  )}
                  {(candidate.gender || candidate.pronouns || !candidate.ageVisible) && (
                    <span className="inline-flex items-center gap-1.5 rounded-[4px] border border-[#283344] bg-[#141A24] px-2.5 py-1 text-[#8B949E]">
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

            {/* Editorial Bio (floating, zero redundant "About" heading) */}
            <p className="text-[15px] sm:text-[16px] text-[#DDE3EC] leading-[1.6] whitespace-pre-line break-words">
              {candidate.bio?.trim() || 'No written biography added yet.'}
            </p>

            {/* SayMyName [·] Bracketed Pull-Quote Prompt (replaces generic SaaS box) */}
            {primaryPrompt && (
              <div className="relative pl-4 py-1 border-l-2 border-[#35C8F4]">
                <span
                  aria-hidden="true"
                  className="absolute -left-[4px] top-1 w-[6px] h-[6px] bg-[#F2789F]"
                />
                <p className="text-xs text-[#8B949E]">{primaryPrompt.promptText}</p>
                <p className="text-sm sm:text-[15px] text-[#F0F1EE] mt-1 leading-relaxed font-medium">
                  {primaryPrompt.answerText}
                </p>
              </div>
            )}

            {/* Icon-Led Interest Tiles (visual scan, zero heading clutter) */}
            {candidate.interests.length > 0 && (
              <div className="flex flex-col gap-2">
                {candidate.sharedInterests && candidate.sharedInterests.length > 0 && (
                  <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#6BB5FF]">
                    <span className="w-1.5 h-1.5 bg-[#35C8F4]" aria-hidden="true" />
                    {candidate.sharedInterests.length} shared
                  </span>
                )}
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {candidate.interests.map((interest) => {
                    const isShared = sharedSet.has(interest);
                    return (
                      <div
                        key={interest}
                        className={`flex items-center gap-2 rounded-[6px] border px-2.5 py-2 text-xs transition-colors ${
                          isShared
                            ? 'border-[#35C8F4]/50 bg-[#1677F2]/12 text-[#F0F1EE] font-medium'
                            : 'border-[#252E3C] bg-[#141922] text-[#C8D1DD]'
                        }`}
                      >
                        {renderInterestGlyph(interest)}
                        <span className="truncate">{interest}</span>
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
                leftIcon={<XIcon size={18} aria-hidden="true" />}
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
                  <HeartIcon size={18} color="#FDE7F0" fill="#F2789F" aria-hidden="true" />
                }
                className="col-span-7 w-full"
              >
                Like
              </Button>
            </div>
            <div className="flex items-center justify-between text-xs text-[#6F7A87]">
              <span className="inline-flex items-center gap-2">
                <span aria-hidden="true" className="inline-flex items-center gap-[3px]">
                  <span className="w-[3px] h-[8px] bg-[#1677F2]/70" />
                  <span className="w-[3px] h-[3px] bg-[#F2789F]" />
                  <span className="w-[3px] h-[8px] bg-[#35C8F4]/70" />
                </span>
                Passes stay private
              </span>
              <button
                type="button"
                onClick={onOpenFullProfile}
                data-testid="view-profile-btn"
                className="font-medium text-[#A6B0BC] hover:text-[#35C8F4] ps-focus-ring rounded-[4px] py-0.5 transition-colors"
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
