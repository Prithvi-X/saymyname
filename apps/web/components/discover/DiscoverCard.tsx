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
import { Button } from '../ui';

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
  onPrevPhoto,
  onNextPhoto,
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
  const currentPhoto = photos[photoIndex] ?? photos[0] ?? null;
  const coarseLocation = formatCoarseLocation(candidate.locationCity, candidate.locationState);
  const intentionLabel = formatIntentionLabel(candidate.intention);
  const sharedSet = new Set(candidate.sharedInterests || []);
  const primaryPrompt = candidate.promptAnswers[0] ?? null;

  return (
    <article
      aria-label="Current discovery candidate"
      data-testid="discover-candidate-card"
      className="rounded-[12px] border border-[#2B4266] bg-[#0D172A] overflow-hidden flex flex-col"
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
        {/* Left Portrait Column (Unified 4:5 Portrait Ratio, Zero Stretching or Letterboxing) */}
        <div
          className="md:col-span-5 relative aspect-[4/5] md:max-h-[min(600px,calc(100vh-190px))] w-full bg-[#070B16] overflow-hidden select-none border-b md:border-b-0 md:border-r border-[#2B4266]"
          tabIndex={photos.length > 1 ? 0 : undefined}
          aria-label={photos.length > 1 ? 'Candidate photos, use left and right keys to switch' : undefined}
          onKeyDown={(e) => {
            if (e.key === 'ArrowLeft') onPrevPhoto();
            if (e.key === 'ArrowRight') onNextPhoto();
          }}
        >
          {photos.length > 1 && (
            <div
              className="absolute top-3 left-3 right-3 z-20 flex gap-1.5"
              role="tablist"
              aria-label="Candidate photos"
            >
              {photos.map((p, idx) => (
                <button
                  key={p.id}
                  type="button"
                  role="tab"
                  aria-selected={idx === photoIndex}
                  aria-label={`View photo ${idx + 1} of ${photos.length}`}
                  onClick={() => onSelectPhoto(idx)}
                  className={`h-[3px] flex-1 rounded-full transition-colors ps-focus-ring ${
                    idx === photoIndex ? 'bg-[#F1F5FB]' : 'bg-[#48699B]/70 hover:bg-[#B6C3D6]'
                  }`}
                />
              ))}
            </div>
          )}

          {currentPhoto?.photoUrl && !brokenPhotoIds[currentPhoto.id] ? (
            <img
              src={currentPhoto.photoUrl}
              alt={`${candidate.displayName} portrait ${photoIndex + 1}`}
              onError={() => onPhotoError(currentPhoto.id)}
              className="w-full h-full object-cover object-[50%_20%] block"
            />
          ) : (
            <div className="w-full h-full min-h-[260px] flex flex-col items-center justify-center bg-[#0A1430] text-[#B6C3D6] gap-3 p-6">
              <div className="w-20 h-20 rounded-[10px] bg-[#14213A] border border-[#48699B] flex items-center justify-center text-2xl font-semibold text-[#F1F5FB] tracking-wider">
                {getInitials(candidate.displayName)}
              </div>
              <p className="text-xs text-[#8797B0]">Portrait unavailable</p>
            </div>
          )}

          {photos.length > 1 && (
            <>
              <button
                type="button"
                onClick={onPrevPhoto}
                aria-label="Previous photo"
                data-testid="photo-prev-btn"
                className="absolute left-3 top-1/2 -translate-y-1/2 z-20 w-11 h-11 rounded-[8px] bg-[#070B16]/85 border border-[#48699B] text-[#F1F5FB] flex items-center justify-center hover:bg-[#14213A] transition-colors ps-focus-ring"
              >
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="m15 18-6-6 6-6" />
                </svg>
              </button>
              <button
                type="button"
                onClick={onNextPhoto}
                aria-label="Next photo"
                data-testid="photo-next-btn"
                className="absolute right-3 top-1/2 -translate-y-1/2 z-20 w-11 h-11 rounded-[8px] bg-[#070B16]/85 border border-[#48699B] text-[#F1F5FB] flex items-center justify-center hover:bg-[#14213A] transition-colors ps-focus-ring"
              >
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="m9 18 6-6-6-6" />
                </svg>
              </button>
              <span className="absolute bottom-3 right-3 z-20 px-2.5 py-1 rounded-[6px] bg-[#070B16]/90 border border-[#2B4266] text-xs font-medium text-[#B6C3D6] tabular-nums">
                {photoIndex + 1} / {photos.length}
              </span>
            </>
          )}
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
            <p className="text-sm sm:text-[15px] text-[#B6C3D6] leading-[1.65] whitespace-pre-line break-words">
              {candidate.bio?.trim() || 'No written biography added yet.'}
            </p>

            {/* Primary Conversation Prompt */}
            {primaryPrompt && (
              <div className="rounded-[8px] border border-[#2B4266] bg-[#070B16]/85 p-3.5 sm:p-4">
                <p className="text-xs font-medium text-[#6BB5FF]">{primaryPrompt.promptText}</p>
                <p className="text-sm text-[#F1F5FB] mt-1.5 leading-relaxed">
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
          <div className="hidden md:flex flex-col gap-3 pt-4 border-t border-[#2B4266]">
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
                  <HeartIcon size={18} color="#FFE5F4" fill="#FFB3DE" aria-hidden="true" />
                }
                className="w-full"
              >
                Like
              </Button>
            </div>
            <div className="flex items-center justify-between text-xs text-[#8797B0]">
              <span>Passes remain strictly private.</span>
              <button
                type="button"
                onClick={onOpenFullProfile}
                data-testid="view-profile-btn"
                className="font-medium text-[#6BB5FF] hover:text-[#F1F5FB] ps-focus-ring rounded-[4px] py-0.5 transition-colors"
              >
                View Profile
              </button>
            </div>
          </div>
        </div>
      </div>
    </article>
  );
};
