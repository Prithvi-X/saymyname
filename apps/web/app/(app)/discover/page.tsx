'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  api,
  type DiscoveryCandidate,
  type DiscoveryFeedResponse,
  type LikeResponse,
  type ReportCategory,
} from '../../../lib/api';
import {
  invalidateQueryKey,
  getCachedQuery,
  setCachedQuery,
} from '../../../lib/query-cache';
import {
  formatProgrammeLabel,
  mergeFeedBatch,
  removeCandidateById,
} from '../../../lib/discover-state';
import {
  BlockCandidateDialog,
  CandidateProfileModal,
  DEFAULT_DISCOVER_PREFS,
  DiscoverCard,
  DiscoverFilterDrawer,
  type DiscoverFilterPrefs,
  ReportCandidateDialog,
} from '../../../components/discover';
import { CompassIcon, HeartIcon, ShieldIcon, UserIcon, XIcon } from '../../../components/icons';
import { PixelSignalField } from '../../../components/pixel-signal/PixelSignalField';
import { PixelLoadingIdentity } from '../../../components/pixel-signal/PixelSignalStudies';
import {
  Button,
  EmptyState,
  IntervalEmptyComposition,
  MutualMatchDialog,
  Skeleton,
} from '../../../components/ui';
import { MatchingSetupGate } from '../../../components/ui/MatchingSetupGate';
import type { GenderIdentity } from '../../../lib/onboarding-helpers';

type ActionKind = 'like' | 'pass' | 'block';

function getErrorStatus(err: unknown): number | null {
  if (err && typeof err === 'object' && 'status' in err && typeof (err as any).status === 'number') {
    return (err as any).status;
  }
  return null;
}

function generateActionKey(prefix: string, profileId: string): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}-${profileId}-${crypto.randomUUID()}`;
  }
  return `${prefix}-${profileId}-${Date.now()}`;
}

export default function DiscoverPage() {
  const router = useRouter();
  const initialCachedFeed = getCachedQuery<DiscoveryFeedResponse>('discover:feed', 90_000);

  // Feed & Pagination State
  const [queue, setQueue] = useState<DiscoveryCandidate[]>(() => initialCachedFeed?.candidates ?? []);
  const [nextCursor, setNextCursor] = useState<string | null>(
    () => initialCachedFeed?.nextCursor ?? null,
  );
  const [hasMore, setHasMore] = useState<boolean>(() => initialCachedFeed?.hasMore ?? false);
  const [viewerState, setViewerState] = useState<'ready' | 'paused' | 'profile_incomplete'>(
    () => initialCachedFeed?.viewerState ?? 'ready',
  );
  const [appliedPrefs, setAppliedPrefs] = useState<DiscoverFilterPrefs | null>(() =>
    initialCachedFeed?.preferencesApplied
      ? {
          minAge: initialCachedFeed.preferencesApplied.minAge,
          maxAge: initialCachedFeed.preferencesApplied.maxAge,
          allowedProgrammes: initialCachedFeed.preferencesApplied.allowedProgrammes,
        }
      : null,
  );

  const [isLoading, setIsLoading] = useState<boolean>(() => !initialCachedFeed);
  const [matchingGate, setMatchingGate] = useState<{
    open: boolean;
    gender: GenderIdentity | null;
    showGenderOnProfile: boolean;
    interestedIn: GenderIdentity[];
    intention: string | null;
  } | null>(null);
  const [isLoadingMore, setIsLoadingMore] = useState<boolean>(false);
  const [isResuming, setIsResuming] = useState<boolean>(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<{
    kind: ActionKind;
    message: string;
    profileId: string;
  } | null>(null);
  const [statusNotice, setStatusNotice] = useState<string | null>(null);

  // Inline Filters State (Reciprocal age & 4 approved programmes only)
  const [filtersOpen, setFiltersOpen] = useState<boolean>(false);
  const [isSavingFilters, setIsSavingFilters] = useState<boolean>(false);
  const [filterError, setFilterError] = useState<string | null>(null);

  // Per-candidate photo gallery + failed image fallback state
  const [photoIndex, setPhotoIndex] = useState<number>(0);
  const [brokenPhotoIds, setBrokenPhotoIds] = useState<Record<string, boolean>>({});
  const [activeAction, setActiveAction] = useState<ActionKind | null>(null);

  // Modals: Full Profile, Mutual Match, Report, Block
  const [fullProfileOpen, setFullProfileOpen] = useState<boolean>(false);
  const [fullProfileLoading, setFullProfileLoading] = useState<boolean>(false);
  const [fullProfilePhotoIndex, setFullProfilePhotoIndex] = useState<number>(0);
  const [matchResult, setMatchResult] = useState<LikeResponse | null>(null);

  const [reportModalOpen, setReportModalOpen] = useState<boolean>(false);
  const [reportCategory, setReportCategory] = useState<ReportCategory>('harassment');
  const [reportDescription, setReportDescription] = useState<string>('');
  const [reportAlsoBlock, setReportAlsoBlock] = useState<boolean>(true);
  const [isSubmittingReport, setIsSubmittingReport] = useState<boolean>(false);
  const [reportError, setReportError] = useState<string | null>(null);

  const [blockModalOpen, setBlockModalOpen] = useState<boolean>(false);
  const [blockReason, setBlockReason] = useState<string>('');
  const [isSubmittingBlock, setIsSubmittingBlock] = useState<boolean>(false);

  const idempotencyKeysRef = useRef<Record<string, string>>({});
  const currentCandidate = queue[0] ?? null;

  const getOrCreateActionKey = (kind: 'like' | 'pass', profileId: string): string => {
    const slot = `${kind}:${profileId}`;
    if (!idempotencyKeysRef.current[slot]) {
      idempotencyKeysRef.current[slot] = generateActionKey(kind, profileId);
    }
    return idempotencyKeysRef.current[slot];
  };

  const clearActionKeys = (profileId: string) => {
    delete idempotencyKeysRef.current[`like:${profileId}`];
    delete idempotencyKeysRef.current[`pass:${profileId}`];
  };

  const loadInitialFeed = useCallback(
    async (opts?: { background?: boolean; forceFresh?: boolean }) => {
      const hasWarmCache =
        !opts?.forceFresh && Boolean(getCachedQuery<DiscoveryFeedResponse>('discover:feed', 90_000));
      if (!opts?.background && !hasWarmCache) {
        setIsLoading(true);
      }
      setLoadError(null);
      setActionError(null);
      try {
        const feed = await api.getDiscoverFeed({ limit: 10 });
        setCachedQuery('discover:feed', feed);
        setQueue(feed.candidates);
        setNextCursor(feed.nextCursor);
        setHasMore(feed.hasMore);
        setViewerState(feed.viewerState);
        if (feed.preferencesApplied) {
          setAppliedPrefs({
            minAge: feed.preferencesApplied.minAge,
            maxAge: feed.preferencesApplied.maxAge,
            allowedProgrammes: feed.preferencesApplied.allowedProgrammes,
          });
        }
        setPhotoIndex(0);
      } catch (err: any) {
        if (getErrorStatus(err) === 401) {
          router.push('/login');
          return;
        }
        if (!hasWarmCache) {
          setLoadError(err?.message || 'Unable to load verified peer recommendations right now.');
        }
      } finally {
        setIsLoading(false);
      }
    },
    [router],
  );

  const loadNextBatch = useCallback(async () => {
    if (!hasMore || !nextCursor || isLoadingMore) return;
    setIsLoadingMore(true);
    try {
      const feed = await api.getDiscoverFeed({ cursor: nextCursor, limit: 10 });
      setQueue((prev) => mergeFeedBatch(prev, feed));
      setNextCursor(feed.nextCursor);
      setHasMore(feed.hasMore);
      setViewerState(feed.viewerState);
    } catch (err: any) {
      const status = getErrorStatus(err);
      if (status === 401) {
        router.push('/login');
        return;
      }
      if (status === 400 && String(err?.message || '').toLowerCase().includes('cursor')) {
        setNextCursor(null);
        await loadInitialFeed({ forceFresh: true });
        return;
      }
      setStatusNotice(err?.message || 'Could not load additional recommendations.');
    } finally {
      setIsLoadingMore(false);
    }
  }, [hasMore, nextCursor, isLoadingMore, loadInitialFeed, router]);

  useEffect(() => {
    loadInitialFeed();
    // Check if existing verified member still needs gender / interestedIn setup
    let cancelled = false;
    Promise.all([
      api.getProfile().catch(() => null),
      api.getPreferences().catch(() => null),
    ]).then(([profile, prefs]) => {
      if (cancelled || !profile || !prefs) return;
      const hasGender = Boolean(profile.gender);
      const hasInterestedIn = Array.isArray(prefs.interestedIn) && prefs.interestedIn.length > 0;
      if (!hasGender || !hasInterestedIn) {
        setMatchingGate({
          open: true,
          gender: (profile.gender as GenderIdentity | null) ?? null,
          showGenderOnProfile: profile.showGenderOnProfile !== false,
          interestedIn: Array.isArray(prefs.interestedIn)
            ? (prefs.interestedIn as GenderIdentity[])
            : [],
          intention: profile.intention ?? null,
        });
      }
    });
    return () => {
      cancelled = true;
    };
  }, [loadInitialFeed]);

  useEffect(() => {
    setPhotoIndex(0);
    setFullProfilePhotoIndex(0);
  }, [currentCandidate?.profileId]);

  useEffect(() => {
    if (
      !isLoading &&
      queue.length > 0 &&
      queue.length <= 2 &&
      hasMore &&
      nextCursor &&
      !isLoadingMore
    ) {
      loadNextBatch();
    }
  }, [queue.length, hasMore, nextCursor, isLoading, isLoadingMore, loadNextBatch]);

  const handleApplyFilters = async (nextPrefs: DiscoverFilterPrefs) => {
    setIsSavingFilters(true);
    setFilterError(null);
    setStatusNotice(null);
    try {
      await api.updatePreferences({
        minAge: nextPrefs.minAge,
        maxAge: nextPrefs.maxAge,
        allowedProgrammes: nextPrefs.allowedProgrammes,
      });
      invalidateQueryKey('discover:');
      setAppliedPrefs(nextPrefs);
      setFiltersOpen(false);
      await loadInitialFeed({ forceFresh: true });
      setStatusNotice('Discovery filters updated.');
    } catch (err: any) {
      if (getErrorStatus(err) === 401) {
        router.push('/login');
        return;
      }
      setFilterError(err?.message || 'Unable to update filters right now.');
    } finally {
      setIsSavingFilters(false);
    }
  };

  const handleResumeDiscovery = async () => {
    setIsResuming(true);
    setLoadError(null);
    setStatusNotice(null);
    try {
      await api.publishProfile({ isPublished: true, acceptGuidelinesConsent: true });
      await api.updatePreferences({ showInDiscovery: true });
      invalidateQueryKey('discover:');
      await loadInitialFeed({ forceFresh: true });
      setStatusNotice('Your discovery visibility is active.');
    } catch (err: any) {
      if (getErrorStatus(err) === 401) {
        router.push('/login');
        return;
      }
      setLoadError(
        err?.message || 'Could not resume discovery visibility. Review your profile first.',
      );
    } finally {
      setIsResuming(false);
    }
  };

  const removeCurrentCandidateAndAdvance = (profileId: string, notice?: string) => {
    clearActionKeys(profileId);
    setActionError(null);
    setFullProfileOpen(false);
    setQueue((prev) => {
      const nextQueue = removeCandidateById(prev, profileId);
      const cached = getCachedQuery<DiscoveryFeedResponse>('discover:feed', 90_000);
      if (cached) {
        setCachedQuery('discover:feed', { ...cached, candidates: nextQueue });
      }
      return nextQueue;
    });
    if (notice) {
      setStatusNotice(notice);
    }
  };

  const handleOpenFullProfile = async () => {
    if (!currentCandidate) return;
    setFullProfilePhotoIndex(photoIndex);
    setFullProfileOpen(true);
    setFullProfileLoading(true);
    try {
      const fresh = await api.getCandidateDetail(currentCandidate.profileId);
      setQueue((prev) => prev.map((c) => (c.profileId === fresh.profileId ? fresh : c)));
    } catch (err: any) {
      const status = getErrorStatus(err);
      if (status === 401) {
        router.push('/login');
        return;
      }
      if (status === 404 || status === 403) {
        removeCurrentCandidateAndAdvance(
          currentCandidate.profileId,
          'This profile is no longer available in Discover.',
        );
      }
    } finally {
      setFullProfileLoading(false);
    }
  };

  const handlePass = async () => {
    if (!currentCandidate || activeAction) return;
    const target = currentCandidate;
    const key = getOrCreateActionKey('pass', target.profileId);

    setActiveAction('pass');
    setActionError(null);
    setStatusNotice(null);

    try {
      await api.passCandidate(target.profileId, key);
      removeCurrentCandidateAndAdvance(target.profileId);
    } catch (err: any) {
      const status = getErrorStatus(err);
      if (status === 401) {
        router.push('/login');
        return;
      }
      if (status === 404 || status === 403 || status === 409) {
        removeCurrentCandidateAndAdvance(
          target.profileId,
          'This profile became unavailable and was removed from your queue.',
        );
      } else {
        setActionError({
          kind: 'pass',
          profileId: target.profileId,
          message: err?.message || 'Unable to record pass right now. Your queue has been preserved.',
        });
      }
    } finally {
      setActiveAction(null);
    }
  };

  const handleLike = async () => {
    if (!currentCandidate || activeAction) return;
    const target = currentCandidate;
    const key = getOrCreateActionKey('like', target.profileId);

    setActiveAction('like');
    setActionError(null);
    setStatusNotice(null);

    try {
      const res = await api.likeCandidate(target.profileId, key);
      removeCurrentCandidateAndAdvance(target.profileId);
      invalidateQueryKey('likes:');

      if (res.isMutualMatch) {
        invalidateQueryKey('matches:');
        invalidateQueryKey('chats:');
        setMatchResult(res);
      } else {
        setStatusNotice(`Interest sent privately to ${target.displayName}.`);
      }
    } catch (err: any) {
      const status = getErrorStatus(err);
      if (status === 401) {
        router.push('/login');
        return;
      }
      if (status === 404 || status === 403) {
        removeCurrentCandidateAndAdvance(
          target.profileId,
          'This profile is paused or unavailable and could not receive a Like.',
        );
      } else {
        setActionError({
          kind: 'like',
          profileId: target.profileId,
          message: err?.message || 'Unable to send Like right now. Please retry.',
        });
      }
    } finally {
      setActiveAction(null);
    }
  };

  const handleConfirmBlock = async () => {
    if (!currentCandidate || isSubmittingBlock) return;
    const target = currentCandidate;
    setIsSubmittingBlock(true);
    setActionError(null);

    try {
      await api.blockCandidate(target.profileId, blockReason.trim() || 'Blocked from Discover');
      setBlockModalOpen(false);
      setBlockReason('');
      removeCurrentCandidateAndAdvance(
        target.profileId,
        `${target.displayName} has been blocked. Neither of you will appear to each other.`,
      );
    } catch (err: any) {
      if (getErrorStatus(err) === 401) {
        router.push('/login');
        return;
      }
      setActionError({
        kind: 'block',
        profileId: target.profileId,
        message: err?.message || 'Unable to complete block right now. Please retry.',
      });
      setBlockModalOpen(false);
    } finally {
      setIsSubmittingBlock(false);
    }
  };

  const handleSubmitReport = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentCandidate || isSubmittingReport) return;
    const target = currentCandidate;

    setIsSubmittingReport(true);
    setReportError(null);

    try {
      await api.reportCandidate(
        target.profileId,
        reportCategory,
        reportDescription.trim() || undefined,
      );

      let blockedSucceeded = false;
      if (reportAlsoBlock) {
        try {
          await api.blockCandidate(target.profileId, `Reported: ${reportCategory}`);
          blockedSucceeded = true;
        } catch {
          blockedSucceeded = false;
        }
      }

      setReportModalOpen(false);
      setReportDescription('');
      removeCurrentCandidateAndAdvance(
        target.profileId,
        reportAlsoBlock
          ? blockedSucceeded
            ? `Report submitted confidentially and ${target.displayName} has been blocked.`
            : `Report submitted for ${target.displayName}. Automatic blocking failed; you can block separately.`
          : `Report submitted confidentially for ${target.displayName}.`,
      );
    } catch (err: any) {
      if (getErrorStatus(err) === 401) {
        router.push('/login');
        return;
      }
      setReportError(err?.message || 'Could not submit report right now. Please retry.');
    } finally {
      setIsSubmittingReport(false);
    }
  };

  const candidatePhotos = currentCandidate?.photos || [];
  const handlePrevPhoto = () => {
    if (candidatePhotos.length <= 1) return;
    setPhotoIndex((i) => (i > 0 ? i - 1 : candidatePhotos.length - 1));
  };
  const handleNextPhoto = () => {
    if (candidatePhotos.length <= 1) return;
    setPhotoIndex((i) => (i < candidatePhotos.length - 1 ? i + 1 : 0));
  };

  const isNarrowFilters = Boolean(
    appliedPrefs &&
      (appliedPrefs.allowedProgrammes.length < DEFAULT_DISCOVER_PREFS.allowedProgrammes.length ||
        appliedPrefs.minAge > DEFAULT_DISCOVER_PREFS.minAge ||
        appliedPrefs.maxAge < DEFAULT_DISCOVER_PREFS.maxAge),
  );

  const showMobileStickyDock =
    !isLoading && !loadError && viewerState === 'ready' && Boolean(currentCandidate);

  return (
    <div className="relative flex-1 bg-[#070B16] text-[#F1F5FB] overflow-x-clip font-ui">
      {/* Subtle Pixel Signal Header Backdrop (Fades cleanly before profile copy) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-[240px] overflow-hidden"
      >
        <PixelSignalField
          variant="member"
          intensity="low"
          pixelScale="medium"
          pinkAccent="none"
          motion="static"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-transparent via-[#070B16]/45 to-[#070B16]" />
      </div>

      {matchingGate?.open ? (
        <div className="relative z-10">
          <MatchingSetupGate
            initialGender={matchingGate.gender}
            initialShowGenderOnProfile={matchingGate.showGenderOnProfile}
            initialInterestedIn={matchingGate.interestedIn}
            initialIntention={matchingGate.intention}
            onComplete={() => {
              setMatchingGate(null);
              invalidateQueryKey('discover:feed');
              void loadInitialFeed({ forceFresh: true });
            }}
          />
        </div>
      ) : (
      <>
      <div
        className={`relative z-10 ps-container-shell max-w-[1040px] pt-4 sm:pt-5 ${
          showMobileStickyDock ? 'pb-40 md:pb-5' : 'pb-24 md:pb-5'
        } flex flex-col gap-3 sm:gap-4`}
      >
        {/* Clean Minimal Header + Filters Toggle */}
        <header className="flex flex-wrap items-center justify-between gap-3">
          <div className="min-w-0">
            <h1 className="text-[1.6rem] sm:text-[1.85rem] font-semibold text-[#F1F5FB] tracking-[-0.02em]">
              Discover
            </h1>
            <p className="text-xs sm:text-[13px] text-[#8797B0] mt-0.5">
              Verified IIT Madras BS peers · One profile at a time
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => {
                setFilterError(null);
                setFiltersOpen((prev) => !prev);
              }}
              aria-expanded={filtersOpen}
              data-testid="discover-filters-toggle"
              className={`min-h-[42px] px-4 rounded-[8px] border text-xs sm:text-[13px] font-medium transition-colors ps-focus-ring ${
                filtersOpen
                  ? 'bg-[#14213A] border-[#6489C4] text-[#F1F5FB]'
                  : isNarrowFilters
                    ? 'bg-[#0D172A] border-[#6489C4] text-[#6BB5FF] hover:bg-[#14213A]'
                    : 'bg-[#0D172A] border-[#2B4266] text-[#B6C3D6] hover:border-[#48699B] hover:text-[#F1F5FB]'
              }`}
            >
              {isNarrowFilters ? 'Filters · Active' : 'Filters'}
            </button>
          </div>
        </header>

        {/* Collapsible Preference Filters */}
        <DiscoverFilterDrawer
          isOpen={filtersOpen}
          appliedPrefs={appliedPrefs}
          isSaving={isSavingFilters}
          error={filterError}
          onApply={handleApplyFilters}
          onCancel={() => {
            setFilterError(null);
            setFiltersOpen(false);
          }}
        />

        {/* Accessible Polite Status Notice */}
        {statusNotice && (
          <div
            role="status"
            aria-live="polite"
            className="flex items-center justify-between gap-4 px-4 py-3 bg-[#0D172A] border border-[#2B4266] rounded-[8px] text-[13px] text-[#B6C3D6]"
          >
            <span>{statusNotice}</span>
            <button
              type="button"
              onClick={() => setStatusNotice(null)}
              className="text-xs font-medium text-[#8797B0] hover:text-[#F1F5FB] px-2.5 py-1.5 rounded-[4px] ps-focus-ring"
              aria-label="Dismiss notice"
            >
              Dismiss
            </button>
          </div>
        )}

        {/* Loading State — Exact 1:1 mirror of brand-faithful DiscoverCard (zero layout shift) */}
        {isLoading ? (
          <div
            data-testid="discover-loading"
            aria-busy="true"
            aria-label="Loading verified profiles"
            className="relative w-full min-w-0 rounded-tl-none rounded-br-none rounded-tr-[14px] rounded-bl-[14px] border border-[#2A3546] bg-[#0F131A] overflow-hidden shadow-[0_24px_64px_rgba(0,0,0,0.48)]"
          >
            {/* Signature Pixel Signal Stepped Corner Accents — flush on 90° edges */}
            <span
              aria-hidden="true"
              className="pointer-events-none absolute -top-px -left-px z-20 flex flex-col"
            >
              <span className="flex">
                <span className="w-[5px] h-[5px] bg-[#35C8F4]/75" />
                <span className="w-[5px] h-[5px] bg-[#1677F2]/75" />
                <span className="w-[5px] h-[5px] bg-[#1677F2]/40" />
              </span>
              <span className="flex">
                <span className="w-[5px] h-[5px] bg-[#1677F2]/75" />
                <span className="w-[5px] h-[5px] bg-[#F2789F]/65" />
              </span>
              <span className="flex">
                <span className="w-[5px] h-[5px] bg-[#1677F2]/40" />
              </span>
            </span>
            <span
              aria-hidden="true"
              className="pointer-events-none absolute -bottom-px -right-px z-20 flex flex-col items-end"
            >
              <span className="flex">
                <span className="w-[5px] h-[5px] bg-[#1677F2]/40" />
              </span>
              <span className="flex">
                <span className="w-[5px] h-[5px] bg-[#35C8F4]/55" />
                <span className="w-[5px] h-[5px] bg-[#1677F2]/75" />
              </span>
              <span className="flex">
                <span className="w-[5px] h-[5px] bg-[#1677F2]/40" />
                <span className="w-[5px] h-[5px] bg-[#1677F2]/75" />
                <span className="w-[5px] h-[5px] bg-[#35C8F4]/75" />
              </span>
            </span>

            <div className="grid grid-cols-1 md:grid-cols-12">
              {/* Left Portrait Skeleton */}
              <div className="md:col-span-5 relative aspect-[4/5] md:aspect-auto md:h-[min(560px,calc(100dvh-185px))] bg-[#0B0D10] border-b md:border-b-0 md:border-r border-white/[0.08] overflow-hidden">
                <div className="w-full h-full bg-[#131822] animate-pulse motion-reduce:animate-none" />
                <div className="absolute bottom-4 left-4 right-4 flex items-center justify-between">
                  <PixelLoadingIdentity motion="subtle" label="Loading verified profiles" />
                  <Skeleton theme="pixel-signal" width="44px" height="22px" rounded="tight" />
                </div>
              </div>

              {/* Right Content Skeleton */}
              <div className="md:col-span-7 p-5 sm:p-6 lg:p-7 flex flex-col justify-between gap-5 min-w-0">
                <div className="flex flex-col gap-5">
                  {/* Heading + Verified Badge + Options */}
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2.5">
                        <Skeleton theme="pixel-signal" width="46%" height="30px" rounded="tight" />
                        <Skeleton theme="pixel-signal" width="68px" height="22px" rounded="tight" />
                      </div>
                      {/* Stamp row */}
                      <div className="mt-3 flex flex-wrap gap-1.5">
                        <Skeleton theme="pixel-signal" width="168px" height="26px" rounded="tight" />
                        <Skeleton theme="pixel-signal" width="98px" height="26px" rounded="tight" />
                        <Skeleton theme="pixel-signal" width="118px" height="26px" rounded="tight" />
                        <Skeleton theme="pixel-signal" width="132px" height="26px" rounded="tight" />
                      </div>
                    </div>
                    <Skeleton theme="pixel-signal" width="40px" height="40px" rounded="control" />
                  </div>

                  {/* Bio lines */}
                  <div className="flex flex-col gap-2">
                    <Skeleton theme="pixel-signal" width="92%" height="16px" rounded="tight" />
                    <Skeleton theme="pixel-signal" width="68%" height="16px" rounded="tight" />
                  </div>

                  {/* Bracketed [·] Prompt Pull-Quote Skeleton */}
                  <div className="relative pl-4 py-1 border-l-2 border-[#35C8F4]/40 flex flex-col gap-2">
                    <span
                      aria-hidden="true"
                      className="absolute -left-[4px] top-1 w-[6px] h-[6px] bg-[#F2789F]/50"
                    />
                    <Skeleton theme="pixel-signal" width="48%" height="12px" rounded="tight" />
                    <Skeleton theme="pixel-signal" width="84%" height="16px" rounded="tight" />
                  </div>

                  {/* 2x3 Icon-Led Interest Tiles Skeleton */}
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                    <Skeleton theme="pixel-signal" width="100%" height="34px" rounded="control" />
                    <Skeleton theme="pixel-signal" width="100%" height="34px" rounded="control" />
                    <Skeleton theme="pixel-signal" width="100%" height="34px" rounded="control" />
                    <Skeleton theme="pixel-signal" width="100%" height="34px" rounded="control" />
                    <Skeleton theme="pixel-signal" width="100%" height="34px" rounded="control" />
                  </div>
                </div>

                {/* Desktop 5/7 Pass / Like Footer Skeleton */}
                <div className="hidden md:flex flex-col gap-3 pt-4 border-t border-white/[0.08]">
                  <div className="grid grid-cols-12 gap-3">
                    <div className="col-span-5">
                      <Skeleton theme="pixel-signal" width="100%" height="48px" rounded="control" />
                    </div>
                    <div className="col-span-7">
                      <Skeleton theme="pixel-signal" width="100%" height="48px" rounded="control" />
                    </div>
                  </div>
                  <div className="flex items-center justify-between">
                    <Skeleton theme="pixel-signal" width="128px" height="14px" rounded="tight" />
                    <Skeleton theme="pixel-signal" width="96px" height="14px" rounded="tight" />
                  </div>
                </div>
              </div>
            </div>
          </div>
        ) : loadError ? (
          <EmptyState
            theme="pixel-signal"
            title="Could not load discovery"
            description={loadError}
            actionLabel="Retry"
            onAction={() => loadInitialFeed({ forceFresh: true })}
            icon={<CompassIcon size={22} />}
          />
        ) : viewerState === 'paused' ? (
          <IntervalEmptyComposition
            theme="pixel-signal"
            variant="paused"
            testId="discover-paused-state"
            eyebrow="Visibility paused"
            title="Your profile visibility is paused."
            description="You are hidden from Discover and cannot send new Likes while paused. Existing matches and chats remain active."
            primaryAction={{
              label: 'Resume Discovery',
              onClick: handleResumeDiscovery,
              isLoading: isResuming,
              variant: 'primary',
              testId: 'resume-discovery-btn',
            }}
            secondaryAction={{
              label: 'Profile Settings',
              onClick: () => router.push('/profile'),
              variant: 'secondary',
            }}
            facts={[
              { label: 'Feed visibility', value: 'Hidden from peers' },
              { label: 'Existing chats', value: 'Active matches preserved' },
            ]}
          />
        ) : viewerState === 'profile_incomplete' ? (
          <EmptyState
            theme="pixel-signal"
            title="Complete your profile before browsing"
            description="Publish your display name, at least one portrait photo, and community consent on your Profile before viewing peers."
            actionLabel="Open Profile"
            onAction={() => router.push('/profile')}
            icon={<UserIcon size={22} />}
          />
        ) : !currentCandidate ? (
          <IntervalEmptyComposition
            theme="pixel-signal"
            variant="discover"
            testId="discover-empty-state"
            eyebrow={isNarrowFilters ? 'Filters active' : 'Quiet interval'}
            title={
              isNarrowFilters
                ? 'No profiles match your current filters.'
                : 'No more profiles right now.'
            }
            description={
              isNarrowFilters
                ? 'Your reciprocal preferences narrowed the current queue. Adjust filters to broaden age range or IIT Madras BS tracks.'
                : 'New verified members join regularly.'
            }
            primaryAction={{
              label: 'Adjust Filters',
              onClick: () => setFiltersOpen(true),
              variant: 'secondary',
              testId: 'empty-adjust-filters-btn',
            }}
            secondaryAction={{
              label: 'Refresh',
              onClick: () => loadInitialFeed({ forceFresh: true }),
              variant: 'tertiary',
              testId: 'empty-refresh-btn',
            }}
            facts={
              appliedPrefs
                ? [
                    {
                      label: 'Active age range',
                      value: `${appliedPrefs.minAge}–${appliedPrefs.maxAge}`,
                    },
                    {
                      label: 'Selected tracks',
                      value: `${appliedPrefs.allowedProgrammes.length} of 4 programmes`,
                    },
                  ]
                : [
                    {
                      label: 'Matching rule',
                      value: 'Reciprocal 18+ IITM BS',
                    },
                  ]
            }
          />
        ) : (
          <div className="flex flex-col gap-3">
            <DiscoverCard
              candidate={currentCandidate}
              photoIndex={photoIndex}
              brokenPhotoIds={brokenPhotoIds}
              activeAction={activeAction}
              actionError={actionError}
              onSelectPhoto={setPhotoIndex}
              onPrevPhoto={handlePrevPhoto}
              onNextPhoto={handleNextPhoto}
              onPhotoError={(photoId) =>
                setBrokenPhotoIds((prev) => ({ ...prev, [photoId]: true }))
              }
              onPass={handlePass}
              onLike={handleLike}
              onRetryError={() => {
                if (!actionError) return;
                if (actionError.kind === 'like') void handleLike();
                else if (actionError.kind === 'pass') void handlePass();
                else setBlockModalOpen(true);
              }}
              onOpenFullProfile={handleOpenFullProfile}
              onOpenReport={() => {
                setReportError(null);
                setReportModalOpen(true);
              }}
              onOpenBlock={() => setBlockModalOpen(true)}
            />

            {hasMore && nextCursor && (
              <div className="flex justify-center pt-1">
                <Button
                  theme="pixel-signal"
                  variant="quiet"
                  size="sm"
                  onClick={loadNextBatch}
                  isLoading={isLoadingMore}
                  data-testid="load-more-btn"
                >
                  Load more profiles
                </Button>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Mobile Persistent Pass / Like Dock Above BottomNav */}
      {showMobileStickyDock && (
        <div
          data-testid="discover-mobile-actions"
          className="md:hidden fixed bottom-[calc(62px+env(safe-area-inset-bottom,0px))] left-0 right-0 z-30 border-t border-[#2B4266] bg-[#0D172A]/95 px-4 py-2.5 grid grid-cols-2 gap-3"
        >
          <Button
            theme="pixel-signal"
            variant="secondary"
            size="md"
            onClick={handlePass}
            disabled={Boolean(activeAction)}
            isLoading={activeAction === 'pass'}
            data-testid="mobile-pass-btn"
            leftIcon={<XIcon size={17} aria-hidden="true" />}
            className="w-full"
          >
            Pass
          </Button>
          <Button
            theme="pixel-signal"
            variant="warm"
            size="md"
            onClick={handleLike}
            disabled={Boolean(activeAction)}
            isLoading={activeAction === 'like'}
            data-testid="mobile-like-btn"
            leftIcon={<HeartIcon size={17} color="#FFE5F4" fill="#FFB3DE" aria-hidden="true" />}
            className="w-full"
          >
            Like
          </Button>
        </div>
      )}

      {/* Full Candidate Profile Modal */}
      {currentCandidate && (
        <CandidateProfileModal
          isOpen={fullProfileOpen}
          candidate={currentCandidate}
          description={formatProgrammeLabel(currentCandidate.programmeFamily)}
          photoIndex={fullProfilePhotoIndex}
          brokenPhotoIds={brokenPhotoIds}
          refreshing={fullProfileLoading}
          onClose={() => setFullProfileOpen(false)}
          onSelectPhoto={setFullProfilePhotoIndex}
          onPhotoError={(photoId) => setBrokenPhotoIds((prev) => ({ ...prev, [photoId]: true }))}
          footer={
            <div className="w-full flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3 text-xs">
                <button
                  type="button"
                  onClick={() => {
                    setFullProfileOpen(false);
                    setReportError(null);
                    setReportModalOpen(true);
                  }}
                  className="min-h-[36px] px-2 inline-flex items-center gap-1.5 text-[#8797B0] hover:text-[#E6BC69] ps-focus-ring rounded-[6px]"
                >
                  Report
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setFullProfileOpen(false);
                    setBlockModalOpen(true);
                  }}
                  className="min-h-[36px] px-2 inline-flex items-center gap-1.5 text-[#8797B0] hover:text-[#F07878] ps-focus-ring rounded-[6px]"
                >
                  <ShieldIcon size={13} aria-hidden="true" />
                  <span>Block</span>
                </button>
              </div>

              <div className="flex items-center gap-2.5">
                <Button
                  theme="pixel-signal"
                  variant="secondary"
                  size="sm"
                  onClick={handlePass}
                  isLoading={activeAction === 'pass'}
                  disabled={Boolean(activeAction)}
                  leftIcon={<XIcon size={15} aria-hidden="true" />}
                >
                  Pass
                </Button>
                <Button
                  theme="pixel-signal"
                  variant="warm"
                  size="sm"
                  onClick={handleLike}
                  isLoading={activeAction === 'like'}
                  disabled={Boolean(activeAction)}
                  leftIcon={<HeartIcon size={15} color="#FFE5F4" fill="#FFB3DE" aria-hidden="true" />}
                >
                  Like
                </Button>
              </div>
            </div>
          }
        />
      )}

      {/* Mutual Match Interval Confirmation Modal */}
      <MutualMatchDialog
        theme="pixel-signal"
        matchResult={matchResult}
        onClose={() => setMatchResult(null)}
        onOpenConversation={(res) => {
          setMatchResult(null);
          if (res.matchId) {
            const conv = res.conversationId
              ? `&conversationId=${encodeURIComponent(res.conversationId)}`
              : '';
            router.push(`/chats?matchId=${encodeURIComponent(res.matchId)}${conv}`);
          } else {
            router.push('/chats');
          }
        }}
      />

      {/* Shared Block & Report Modals */}
      {currentCandidate && (
        <BlockCandidateDialog
          isOpen={blockModalOpen}
          displayName={currentCandidate.displayName}
          blockReason={blockReason}
          isSubmitting={isSubmittingBlock}
          onReasonChange={setBlockReason}
          onClose={() => setBlockModalOpen(false)}
          onConfirm={handleConfirmBlock}
        />
      )}

      {currentCandidate && (
        <ReportCandidateDialog
          isOpen={reportModalOpen}
          displayName={currentCandidate.displayName}
          category={reportCategory}
          description={reportDescription}
          alsoBlock={reportAlsoBlock}
          isSubmitting={isSubmittingReport}
          error={reportError}
          onCategoryChange={setReportCategory}
          onDescriptionChange={setReportDescription}
          onAlsoBlockChange={setReportAlsoBlock}
          onClose={() => setReportModalOpen(false)}
          onSubmit={handleSubmitReport}
        />
      )}
      </>
      )}
    </div>
  );
}
