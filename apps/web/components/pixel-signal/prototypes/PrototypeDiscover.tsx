'use client';

import React, { useState } from 'react';
import { HeartIcon, MoreVerticalIcon, ShieldIcon } from '../../icons';
import { PixelSignalField } from '../PixelSignalField';
import { PixelEmptyStateStudy } from '../PixelSignalStudies';
import { usePrototypeChrome } from './PrototypeChromeContext';
import {
  PixelSignalMemberHeader,
  PixelSignalMemberMobileNav,
} from './PixelSignalMemberHeader';
import { PortraitArtwork } from './PortraitArtwork';
import { APPROVED_MOCK_TRACKS, MOCK_DISCOVER_CANDIDATES } from './mock-data';

/**
 * Prototype 4: Discover (Phase 3.1 Refined)
 * Mobile (360/390px): Dominant portrait + readable identity + sticky Pass/Like bar
 * directly above docked Mobile BottomNav so primary actions never drop below fold.
 * Desktop/Tablet: Balanced 12-col profile card with natural hierarchy.
 */
export const PrototypeDiscover: React.FC = () => {
  const { isPresentation } = usePrototypeChrome();
  const [candidateIdx, setCandidateIdx] = useState(0);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [showEmpty, setShowEmpty] = useState(false);
  const [trackFilter, setTrackFilter] = useState('all');
  const [actionFeedback, setActionFeedback] = useState<string | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);

  const candidates = MOCK_DISCOVER_CANDIDATES;
  const candidate = candidates[candidateIdx % candidates.length];

  const advance = (label: string) => {
    setActionFeedback(`${label} recorded for ${candidate.displayName} (preview only)`);
    setMenuOpen(false);
    if (candidateIdx + 1 >= candidates.length) {
      setShowEmpty(true);
    } else {
      setCandidateIdx((prev) => prev + 1);
    }
  };

  const resetQueue = () => {
    setShowEmpty(false);
    setCandidateIdx(0);
    setActionFeedback(null);
  };

  return (
    <div className="flex-1 min-h-0 bg-[#070B16] text-[#F1F5FB] font-ui flex flex-col overflow-hidden md:overflow-x-clip">
      <PixelSignalMemberHeader activeTab="discover" className="shrink-0" />

      <main className="relative flex-1 min-h-0 overflow-y-auto md:overflow-visible pt-3 pb-6 sm:py-6 md:py-8">
        <PixelSignalField
          variant="member"
          intensity="low"
          pixelScale="medium"
          pinkAccent="none"
          className="absolute inset-0"
        />

        <div className="relative z-10 ps-container-shell max-w-[960px] flex flex-col gap-3.5 sm:gap-5">
          {/* Top Bar: Clean Header + Filters (+ Dev Empty Toggle in Review Mode Only) */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h1 className="text-xl sm:text-2xl font-semibold text-[#F1F5FB] tracking-tight">
                Discover
              </h1>
              <p className="text-xs text-[#8797B0]">
                Curated verified peers · One profile at a time
              </p>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setFiltersOpen((prev) => !prev)}
                aria-expanded={filtersOpen}
                className={`min-h-[40px] px-3.5 rounded-[8px] border text-xs font-medium transition-colors ps-focus-ring ${
                  filtersOpen
                    ? 'bg-[#14213A] border-[#6489C4] text-[#F1F5FB]'
                    : 'bg-[#0D172A] border-[#2B4266] text-[#B6C3D6] hover:border-[#48699B]'
                }`}
              >
                Filters {trackFilter !== 'all' ? '(1)' : ''}
              </button>
              {!isPresentation && (
                <button
                  type="button"
                  onClick={() => {
                    setShowEmpty((prev) => !prev);
                    setActionFeedback(null);
                  }}
                  className="min-h-[40px] px-3 rounded-[8px] border border-[#2B4266] bg-[#0D172A] text-xs font-mono text-[#6BB5FF] hover:border-[#48699B] ps-focus-ring"
                >
                  {showEmpty ? 'Show Profile' : 'Preview Empty'}
                </button>
              )}
            </div>
          </div>

          {/* Collapsible Filter Drawer */}
          {filtersOpen && (
            <div className="rounded-[10px] border border-[#2B4266] bg-[#0D172A] p-4 grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
              <label className="flex flex-col gap-1 text-[#B6C3D6]">
                <span>BS Programme Track</span>
                <select
                  value={trackFilter}
                  onChange={(e) => setTrackFilter(e.target.value)}
                  className="h-10 rounded-[6px] border border-[#48699B] bg-[#070B16] px-2.5 text-[#F1F5FB]"
                >
                  <option value="all">All 4 Approved Tracks</option>
                  {APPROVED_MOCK_TRACKS.map((t) => (
                    <option key={t.id} value={t.id}>{t.name}</option>
                  ))}
                </select>
              </label>
              <label className="flex flex-col gap-1 text-[#B6C3D6]">
                <span>Study Level</span>
                <select className="h-10 rounded-[6px] border border-[#48699B] bg-[#070B16] px-2.5 text-[#F1F5FB]">
                  <option>Any Level</option>
                  <option>Foundation Level</option>
                  <option>Diploma Level</option>
                  <option>Degree Level</option>
                </select>
              </label>
              <div className="flex items-end">
                <button
                  type="button"
                  onClick={() => {
                    setTrackFilter('all');
                    setFiltersOpen(false);
                  }}
                  className="w-full h-10 rounded-[6px] bg-[#14213A] border border-[#48699B] text-[#F1F5FB] font-medium"
                >
                  Apply Preferences
                </button>
              </div>
            </div>
          )}

          {actionFeedback && (
            <div
              role="status"
              className="rounded-[8px] border border-[#2B4266] bg-[#0D172A] px-3.5 py-2 text-xs text-[#B6C3D6] flex items-center justify-between gap-2"
            >
              <span>{actionFeedback}</span>
              <button
                type="button"
                onClick={resetQueue}
                className="text-[#6BB5FF] font-medium whitespace-nowrap"
              >
                Reset deck
              </button>
            </div>
          )}

          {showEmpty ? (
            <div
              data-testid="ps-discover-empty"
              className="py-12 sm:py-16 px-4 flex flex-col items-center text-center gap-4"
            >
              <PixelEmptyStateStudy preset="no-discover-profiles" />
              <div className="max-w-sm flex flex-col gap-1.5">
                <h2 className="text-lg font-semibold text-[#F1F5FB]">
                  No new profiles in queue right now
                </h2>
                <p className="text-sm text-[#B6C3D6] leading-relaxed">
                  You have reviewed the currently available peers matching your track preferences.
                </p>
              </div>
              <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
                <button
                  type="button"
                  onClick={resetQueue}
                  className="min-h-[44px] px-5 rounded-[8px] bg-[#1263CC] hover:bg-[#0F56B5] text-white text-sm font-semibold ps-focus-ring"
                >
                  Review Queue Again
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowEmpty(false);
                    setFiltersOpen(true);
                  }}
                  className="min-h-[44px] px-4 rounded-[8px] border border-[#48699B] bg-[#0D172A] text-sm font-medium text-[#B6C3D6] hover:text-[#F1F5FB] ps-focus-ring"
                >
                  Adjust Filters
                </button>
              </div>
            </div>
          ) : (
            <article
              data-testid="ps-discover-card"
              className="rounded-[12px] border border-[#2B4266] bg-[#0D172A] overflow-visible md:overflow-hidden grid grid-cols-1 md:grid-cols-12"
            >
              {/* Dominant Portrait Column — proportioned cleanly so Name + Bio + Sticky Pass/Like fit mobile fold */}
              <div className="md:col-span-5 bg-[#070B16] relative overflow-hidden rounded-t-[12px] md:rounded-t-none md:rounded-l-[12px]">
                <PortraitArtwork
                  initials={candidate.initials}
                  tone={candidate.portraitTone}
                  altLabel={`Synthetic portrait placeholder for ${candidate.displayName}`}
                  className="w-full h-[220px] sm:h-[270px] md:h-full md:min-h-[430px]"
                />
              </div>

              {/* Editorial Profile Content + Desktop Actions */}
              <div className="md:col-span-7 p-4 sm:p-6 lg:p-7 flex flex-col justify-between gap-4 min-w-0">
                <div className="flex flex-col gap-3.5 sm:gap-4">
                  {/* Top Identity Row */}
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h2 className="text-[1.375rem] sm:text-[1.65rem] font-semibold text-[#F1F5FB] tracking-[-0.015em] leading-tight">
                        {candidate.displayName}, {candidate.age}
                      </h2>
                      <p className="text-xs sm:text-sm text-[#B6C3D6] mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5">
                        <span className="inline-flex items-center gap-1 text-[#77C5A1] font-medium">
                          <ShieldIcon size={13} color="#77C5A1" aria-hidden="true" />
                          Verified
                        </span>
                        <span aria-hidden="true" className="text-[#48699B]">·</span>
                        <span>{candidate.programme}</span>
                        <span aria-hidden="true" className="text-[#48699B]">·</span>
                        <span className="text-[#8797B0]">{candidate.studyLevel}</span>
                      </p>
                      <p className="text-xs text-[#8797B0] mt-0.5">{candidate.location}</p>
                    </div>

                    <div className="relative shrink-0">
                      <button
                        type="button"
                        onClick={() => setMenuOpen((prev) => !prev)}
                        aria-expanded={menuOpen}
                        aria-label="Safety and profile options"
                        className="min-w-[40px] min-h-[40px] rounded-[8px] border border-[#2B4266] bg-[#14213A] text-[#B6C3D6] hover:text-[#F1F5FB] flex items-center justify-center ps-focus-ring"
                      >
                        <MoreVerticalIcon size={18} aria-hidden="true" />
                      </button>
                      {menuOpen && (
                        <div className="absolute right-0 top-11 w-40 rounded-[8px] border border-[#48699B] bg-[#14213A] p-1.5 shadow-lg z-30 flex flex-col text-xs">
                          <button type="button" onClick={() => setMenuOpen(false)} className="px-3 py-2 text-left rounded text-[#B6C3D6] hover:bg-[#1B2C49]">
                            Report profile
                          </button>
                          <button type="button" onClick={() => setMenuOpen(false)} className="px-3 py-2 text-left rounded text-[#F07878] hover:bg-[#34161D]">
                            Block peer
                          </button>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Bio */}
                  <p className="text-sm sm:text-[15px] text-[#B6C3D6] leading-relaxed">
                    {candidate.bio}
                  </p>

                  {/* Single Highlighted Prompt */}
                  <div className="rounded-[8px] border border-[#2B4266] bg-[#070B16]/80 p-3.5 sm:p-4">
                    <p className="text-xs font-medium text-[#6BB5FF]">
                      {candidate.promptQuestion}
                    </p>
                    <p className="text-sm text-[#F1F5FB] mt-1.5 leading-relaxed">
                      {candidate.promptAnswer}
                    </p>
                  </div>

                  {/* Typography-led Interests */}
                  <div>
                    <p className="text-xs font-medium text-[#8797B0] mb-1">
                      Interests
                    </p>
                    <p className="text-xs sm:text-sm text-[#B6C3D6]">
                      {candidate.interests.join(' · ')}
                    </p>
                  </div>
                </div>

                {/* Desktop / Tablet Static Action Row */}
                <div className="hidden md:grid pt-3 border-t border-[#2B4266] grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => advance('Pass')}
                    className="min-h-[48px] rounded-[8px] border border-[#6489C4] bg-[#14213A] hover:bg-[#1B2C49] text-[#F1F5FB] text-sm font-medium transition-colors ps-focus-ring"
                  >
                    Pass
                  </button>
                  <button
                    type="button"
                    onClick={() => advance('Like')}
                    className="min-h-[48px] rounded-[8px] bg-[#1263CC] hover:bg-[#0F56B5] active:bg-[#0D4A9E] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors ps-focus-ring border border-[#EB37A8]/60"
                  >
                    <HeartIcon size={16} color="#EB37A8" fill="#EB37A8" aria-hidden="true" />
                    <span>Like</span>
                  </button>
                </div>
              </div>
            </article>
          )}
        </div>
      </main>

      {/* Mobile Persistent Action Row anchored below scroll container & above BottomNav */}
      {!showEmpty && (
        <div
          data-testid="ps-discover-mobile-actions"
          className="md:hidden shrink-0 z-20 border-t border-[#2B4266] bg-[#0D172A] px-4 py-2.5 grid grid-cols-2 gap-3"
        >
          <button
            type="button"
            onClick={() => advance('Pass')}
            className="min-h-[46px] rounded-[8px] border border-[#6489C4] bg-[#14213A] hover:bg-[#1B2C49] text-[#F1F5FB] text-sm font-medium transition-colors ps-focus-ring"
          >
            Pass
          </button>
          <button
            type="button"
            onClick={() => advance('Like')}
            className="min-h-[46px] rounded-[8px] bg-[#1263CC] hover:bg-[#0F56B5] active:bg-[#0D4A9E] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors ps-focus-ring border border-[#EB37A8]/60"
          >
            <HeartIcon size={16} color="#EB37A8" fill="#EB37A8" aria-hidden="true" />
            <span>Like</span>
          </button>
        </div>
      )}

      <PixelSignalMemberMobileNav activeTab="discover" className="shrink-0" />
    </div>
  );
};
