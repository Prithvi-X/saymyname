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
  GameIcon,
  HeartIcon,
  MicIcon,
  MoreVerticalIcon,
  PinIcon,
  SparklesIcon,
  XIcon,
} from '../icons';
import { Button, PortraitFrame } from '../ui';

function renderInterestGlyph(label: string) {
  const k = label.toLowerCase();
  const base = {
    width: 15,
    height: 15,
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 1.75,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
    className: 'w-[15px] h-[15px] shrink-0 text-[#35C8F4]',
    'aria-hidden': true as const,
  };

  // Aerospace & Space Tech — Rocket
  if (k.includes('aero') || k.includes('space') || k.includes('astro') || k.includes('rocket')) {
    return (
      <svg {...base}>
        <path d="M4.5 16.5c-1.5 1.26-2 5-2 5s3.74-.5 5-2c.71-.84.7-2.13-.09-2.91a2.18 2.18 0 0 0-2.91-.09Z" />
        <path d="m12 15-3-3a22 22 0 0 1 2-3.95A12.88 12.88 0 0 1 22 2c0 2.72-.78 7.5-6 11a22.35 22.35 0 0 1-4 2Z" />
        <path d="M9 12H4s.55-3.03 2-4c1.62-1.08 5 0 5 0" />
        <path d="M12 15v5s3.03-.55 4-2c1.08-1.62 0-5 0-5" />
      </svg>
    );
  }
  // Travel — Airplane
  if (k.includes('travel') || k.includes('trip') || k.includes('flight') || k.includes('wander')) {
    return (
      <svg {...base}>
        <path d="M17.8 19.2 16 11l3.5-3.5C21 6 21.5 4 21 3c-1-.5-3 0-4.5 1.5L13 8 4.8 6.2c-.5-.1-.9.1-1.1.5l-.3.5c-.2.5-.1 1 .3 1.3L9 12l-2 3H4l-1 1 3 2 2 3 1-1v-3l3-2 3.5 5.3c.3.4.8.5 1.3.3l.5-.2c.4-.3.6-.7.5-1.2Z" />
      </svg>
    );
  }
  // Cooking / Baking / Food — Cloche / Flame Pan
  if (k.includes('cook') || k.includes('bak') || k.includes('food') || k.includes('culin') || k.includes('chef')) {
    return (
      <svg {...base}>
        <path d="M6 13.87A4 4 0 0 1 7.41 6a5.11 5.11 0 0 1 1.05-1.54 5 5 0 0 1 7.08 0A5.11 5.11 0 0 1 16.59 6 4 4 0 0 1 18 13.87V21H6Z" />
        <line x1="6" x2="18" y1="17" y2="17" />
      </svg>
    );
  }
  // Cycling / Bike
  if (k.includes('cycl') || k.includes('bike') || k.includes('bicycle')) {
    return (
      <svg {...base}>
        <circle cx="18.5" cy="17.5" r="3.5" />
        <circle cx="5.5" cy="17.5" r="3.5" />
        <circle cx="15" cy="5" r="1" />
        <path d="M12 17.5V14l-3-3 4-3 2 3h2" />
      </svg>
    );
  }
  // Cinema / Film / Movies — Clapperboard
  if (k.includes('cinema') || k.includes('movie') || k.includes('film') || k.includes('series')) {
    return (
      <svg {...base}>
        <path d="M20.2 6 3 11l-.9-2.4c-.3-1.1.3-2.2 1.3-2.5l13.5-4c1.1-.3 2.2.3 2.5 1.3Z" />
        <path d="m6.2 5.3 3.1 3.9" />
        <path d="m12.4 3.4 3.1 4" />
        <path d="M3 11h18v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2Z" />
      </svg>
    );
  }
  // Coffee / Tea / Cafes — Steaming cup
  if (k.includes('coffee') || k.includes('tea') || k.includes('chai') || k.includes('cafe')) {
    return (
      <svg {...base}>
        <path d="M10 2v2" />
        <path d="M14 2v2" />
        <path d="M16 8a1 1 0 0 1 1 1v8a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4V9a1 1 0 0 1 1-1h14a4 4 0 1 1 0 8h-1" />
        <path d="M6 2v2" />
      </svg>
    );
  }
  // Photography — Camera
  if (k.includes('photo') || k.includes('camera')) {
    return (
      <svg {...base}>
        <path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3l-2.5-3Z" />
        <circle cx="12" cy="13" r="3" />
      </svg>
    );
  }
  // Machine Learning / AI — Connected Neural Nodes
  if (k.includes('machine') || k.includes('ml') || k.includes('ai') || k.includes('deep')) {
    return (
      <svg {...base}>
        <circle cx="6" cy="6" r="2.5" />
        <circle cx="18" cy="6" r="2.5" />
        <circle cx="12" cy="18" r="2.5" />
        <path d="M8.5 6h7" />
        <path d="m7.2 8.2 3.6 7.6" />
        <path d="m16.8 8.2-3.6 7.6" />
      </svg>
    );
  }
  // Statistics & Math — Bell Curve / Chart
  if (k.includes('stat') || k.includes('math') || k.includes('data') || k.includes('quant')) {
    return (
      <svg {...base}>
        <path d="M3 3v18h18" />
        <path d="M7 16c1.5 0 2.5-8 5-8s3.5 8 5 8 2.5-2 3-3" />
      </svg>
    );
  }
  // Embedded Systems / Arduino / Hardware — Microchip
  if (k.includes('embed') || k.includes('arduino') || k.includes('circuit') || k.includes('electron') || k.includes('hard')) {
    return (
      <svg {...base}>
        <rect x="6" y="6" width="12" height="12" rx="2" />
        <rect x="10" y="10" width="4" height="4" />
        <path d="M9 2v4M15 2v4M9 18v4M15 18v4M2 9h4M2 15h4M18 9h4M18 15h4" />
      </svg>
    );
  }
  // Open Source / Coding — Git Branch
  if (k.includes('open') || k.includes('code') || k.includes('dev') || k.includes('prog') || k.includes('soft')) {
    return (
      <svg {...base}>
        <line x1="6" x2="6" y1="3" y2="15" />
        <circle cx="18" cy="6" r="3" />
        <circle cx="6" cy="18" r="3" />
        <path d="M18 9a9 9 0 0 1-9 9" />
      </svg>
    );
  }
  // Chess & Strategy — Knight/Rook crown
  if (k.includes('chess') || k.includes('strat')) {
    return (
      <svg {...base}>
        <path d="M5 20h14" />
        <path d="M7 20v-4l1-5h8l1 5v4" />
        <path d="M6 7h12v4H6Z" />
        <path d="M7 7V4h2.5v2h1V4h3v2h1V4H17v3" />
      </svg>
    );
  }
  // Late-Night Study Calls — Moon
  if (k.includes('night') || k.includes('study call') || k.includes('moon')) {
    return (
      <svg {...base}>
        <path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z" />
      </svg>
    );
  }
  // Classical Music / Music — Eighth Notes
  if (k.includes('music') || k.includes('sing') || k.includes('guitar') || k.includes('piano')) {
    return (
      <svg {...base}>
        <path d="M9 18V5l12-2v13" />
        <circle cx="6" cy="18" r="3" />
        <circle cx="18" cy="16" r="3" />
      </svg>
    );
  }
  // Literature / Philosophy / Reading / Books
  if (k.includes('lit') || k.includes('phil') || k.includes('book') || k.includes('read') || k.includes('writ')) {
    return <BookOpenIcon size={15} className={base.className} aria-hidden="true" />;
  }
  // Hiking / Mountains / Trekking
  if (k.includes('hik') || k.includes('trek') || k.includes('mount') || k.includes('nature') || k.includes('camp')) {
    return (
      <svg {...base}>
        <path d="m8 3 4 8 5-5 5 15H2L8 3z" />
      </svg>
    );
  }
  // Running / Fitness / Gym
  if (k.includes('run') || k.includes('gym') || k.includes('fit') || k.includes('work')) {
    return (
      <svg {...base}>
        <path d="m6.5 6.5 11 11" />
        <path d="m21 21-1-1" />
        <path d="m3 3 1 1" />
        <path d="m18 22 4-4" />
        <path d="m2 6 4-4" />
        <path d="m3 10 7-7" />
        <path d="m14 21 7-7" />
      </svg>
    );
  }
  // Sketching / Art / Design
  if (k.includes('art') || k.includes('sketch') || k.includes('draw') || k.includes('design') || k.includes('paint')) {
    return (
      <svg {...base}>
        <path d="M12 19l7-7 3 3-7 7-3-3z" />
        <path d="M18 13l-1.5-7.5L2 2l3.5 14.5L13 18l5-5z" />
        <path d="M2 2l7.586 7.586" />
        <circle cx="11" cy="11" r="2" />
      </svg>
    );
  }
  // Gaming / Esports
  if (k.includes('game') || k.includes('gaming') || k.includes('esport')) {
    return <GameIcon size={15} className={base.className} aria-hidden="true" />;
  }
  // Podcasts / Stand-up Comedy / Audio
  if (k.includes('pod') || k.includes('comedy') || k.includes('stand') || k.includes('audio')) {
    return <MicIcon size={15} className={base.className} aria-hidden="true" />;
  }
  // Events / Badminton / Sports
  if (k.includes('event') || k.includes('fest') || k.includes('plan')) {
    return <CalendarIcon size={15} className={base.className} aria-hidden="true" />;
  }
  if (k.includes('badminton') || k.includes('sport') || k.includes('cricket') || k.includes('foot')) {
    return (
      <svg {...base}>
        <circle cx="12" cy="12" r="9" />
        <path d="M3.6 9h16.8" />
        <path d="M3.6 15h16.8" />
        <path d="M11.5 3a17 17 0 0 0 0 18" />
        <path d="M12.5 3a17 17 0 0 1 0 18" />
      </svg>
    );
  }

  return <SparklesIcon size={15} className={base.className} aria-hidden="true" />;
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
                    <span
                      title="Verified 18+ IIT Madras BS member"
                      aria-label="Verified"
                      className="inline-flex items-center justify-center shrink-0 translate-y-[1px]"
                    >
                      <svg
                        width="20"
                        height="20"
                        viewBox="0 0 24 24"
                        fill="none"
                        aria-hidden="true"
                        className="drop-shadow-[0_0_8px_rgba(53,200,244,0.35)]"
                      >
                        <defs>
                          <linearGradient id="smn-verified-grad" x1="0" y1="0" x2="24" y2="24" gradientUnits="userSpaceOnUse">
                            <stop offset="0%" stopColor="#35C8F4" />
                            <stop offset="100%" stopColor="#1677F2" />
                          </linearGradient>
                        </defs>
                        <path
                          d="M12 2.2l2.35 1.86 2.98-.17 1.11 2.77 2.52 1.62-.64 2.92L21.9 13.7l-1.58 2.5.64 2.92-2.52 1.62-1.11 2.77-2.98-.17L12 25.2l-2.35-1.86-2.98.17-1.11-2.77-2.52-1.62.64-2.92L2.1 13.7l1.58-2.5-.64-2.92 2.52-1.62 1.11-2.77 2.98.17L12 2.2Z"
                          transform="translate(12 12) scale(0.86) translate(-12 -13.7)"
                          fill="url(#smn-verified-grad)"
                        />
                        <path
                          d="M8.7 12.1l2.15 2.15 4.45-4.5"
                          stroke="#0B0D10"
                          strokeWidth="2.4"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                      </svg>
                      <span className="sr-only">Verified</span>
                    </span>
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
                        {renderInterestGlyph(interest)}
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
