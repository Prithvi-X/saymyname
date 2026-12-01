'use client';

import React, { useState, useEffect, useCallback, useRef } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { api, MatchProfile, ReportCategory } from '../../../lib/api';
import {
  getCachedQuery,
  invalidateQueryKey,
  setCachedQuery,
} from '../../../lib/query-cache';
import {
  formatCandidateHeading,
  formatCoarseLocation,
  formatIntentionLabel,
  formatProgrammeLabel,
  getInitials,
  REPORT_CATEGORY_OPTIONS,
} from '../../../lib/discover-state';
import {
  buildChatHrefForMatch,
  filterMatchesByQuery,
  formatMatchDate,
  getUnmatchDialogContent,
  MatchesEmptyKind,
  removeMatchById,
  selectActiveMatch,
} from '../../../lib/matches-state';
import {
  Badge,
  Button,
  Dialog,
  IntervalEmptyComposition,
  PageHeader,
  Skeleton,
  StructuredListRow,
} from '../../../components/ui';
import {
  ChatIcon,
  CompassIcon,
  FlagIcon,
  HeartIcon,
  ShieldIcon,
  UserIcon,
  XIcon,
} from '../../../components/icons';

function getErrorStatus(err: any): number | null {
  if (typeof err?.status === 'number') return err.status;
  return null;
}

function makeActionKey(prefix: string): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}-${crypto.randomUUID()}`;
  }
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

export default function MatchesPage() {
  const router = useRouter();
  const initialCachedMatches = getCachedQuery<MatchProfile[]>('matches:list', 90_000);

  const [matches, setMatches] = useState<MatchProfile[]>(() => initialCachedMatches ?? []);
  const [selectedMatchId, setSelectedMatchId] = useState<string | null>(
    () => (initialCachedMatches ? selectActiveMatch(initialCachedMatches, null)?.id ?? null : null),
  );
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(() => !initialCachedMatches);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [emptyKind, setEmptyKind] = useState<MatchesEmptyKind>('initial');

  // Detail & Gallery State
  const [workbenchPhotoIndex, setWorkbenchPhotoIndex] = useState(0);
  const [mobileDetailMatch, setMobileDetailMatch] = useState<MatchProfile | null>(null);
  const [mobilePhotoIndex, setMobilePhotoIndex] = useState(0);
  const [refreshingMatchId, setRefreshingMatchId] = useState<string | null>(null);
  const [brokenPhotoIds, setBrokenPhotoIds] = useState<Record<string, boolean>>({});

  // Notices
  const [notice, setNotice] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  // Separate Unmatch Confirmation State
  const [unmatchTarget, setUnmatchTarget] = useState<MatchProfile | null>(null);
  const [unmatchReason, setUnmatchReason] = useState('');
  const [isUnmatching, setIsUnmatching] = useState(false);

  // Separate Block Confirmation State
  const [blockTarget, setBlockTarget] = useState<MatchProfile | null>(null);
  const [blockReason, setBlockReason] = useState('');
  const [isBlocking, setIsBlocking] = useState(false);

  // Separate Safety Report State
  const [reportTarget, setReportTarget] = useState<MatchProfile | null>(null);
  const [reportCategory, setReportCategory] = useState<ReportCategory>('harassment');
  const [reportDescription, setReportDescription] = useState('');
  const [reportAlsoBlock, setReportAlsoBlock] = useState(false);
  const [isReporting, setIsReporting] = useState(false);
  const [reportError, setReportError] = useState<string | null>(null);

  const actionKeysRef = useRef<Record<string, string>>({});

  const getOrCreateActionKey = (prefix: string, id: string) => {
    const slot = `${prefix}:${id}`;
    if (!actionKeysRef.current[slot]) {
      actionKeysRef.current[slot] = makeActionKey(prefix);
    }
    return actionKeysRef.current[slot];
  };

  const clearActionKey = (prefix: string, id: string) => {
    delete actionKeysRef.current[`${prefix}:${id}`];
  };

  const loadMatches = useCallback(async () => {
    const hasWarm = Boolean(getCachedQuery<MatchProfile[]>('matches:list', 90_000));
    if (!hasWarm) setLoading(true);
    setLoadError(null);
    try {
      const list = await api.getMatches();
      setCachedQuery('matches:list', list);
      setMatches(list);
      setEmptyKind('initial');
      setSelectedMatchId((prev) => selectActiveMatch(list, prev)?.id ?? null);
    } catch (err: any) {
      if (!hasWarm) {
        setLoadError(err?.message || 'Unable to load mutual matches right now.');
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadMatches();
  }, [loadMatches]);

  const selectedMatch = selectActiveMatch(matches, selectedMatchId);
  const filteredMatches = filterMatchesByQuery(matches, searchQuery);

  // Sync live match detail when user selects a match (evicts stale ended/blocked/ineligible rows immediately)
  const verifyAndSelectMatch = async (match: MatchProfile, openModal = false) => {
    setSelectedMatchId(match.id);
    setWorkbenchPhotoIndex(0);
    setActionError(null);
    if (openModal) {
      setMobilePhotoIndex(0);
      setMobileDetailMatch(match);
    }
    setRefreshingMatchId(match.id);
    try {
      const fresh = await api.getMatchDetail(match.id);
      setMatches((prev) => prev.map((row) => (row.id === fresh.id ? fresh : row)));
      if (openModal) {
        setMobileDetailMatch(fresh);
      }
    } catch (err: any) {
      const status = getErrorStatus(err);
      if (status === 403 || status === 404) {
        setMatches((prev) => {
          const remaining = removeMatchById(prev, match.id);
          setSelectedMatchId(selectActiveMatch(remaining, null)?.id ?? null);
          if (remaining.length === 0) {
            setEmptyKind('unavailable');
          }
          return remaining;
        });
        setMobileDetailMatch((cur) => (cur?.id === match.id ? null : cur));
        setNotice('This connection is no longer active and has been removed from your active matches.');
      }
    } finally {
      setRefreshingMatchId(null);
    }
  };

  const handleConfirmUnmatch = async () => {
    if (!unmatchTarget || isUnmatching) return;
    const target = unmatchTarget;
    const key = getOrCreateActionKey('unmatch', target.id);

    setIsUnmatching(true);
    setActionError(null);
    setNotice(null);

    try {
      const res = await api.unmatch(
        target.id,
        unmatchReason.trim() || 'Ended by member from Matches',
        key,
      );
      clearActionKey('unmatch', target.id);
      setUnmatchTarget(null);
      setUnmatchReason('');
      setMobileDetailMatch((cur) => (cur?.id === target.id ? null : cur));

      setMatches((prev) => {
        const remaining = removeMatchById(prev, target.id);
        setCachedQuery('matches:list', remaining);
        invalidateQueryKey('chats:');
        invalidateQueryKey('discover:');
        setSelectedMatchId(selectActiveMatch(remaining, null)?.id ?? null);
        if (remaining.length === 0) {
          setEmptyKind('just_ended');
        }
        return remaining;
      });

      setNotice(
        res.alreadyEnded
          ? `Your connection with ${target.candidate.displayName} had already ended.`
          : `Unmatched ${target.candidate.displayName}. Private conversation is now closed; no safety block was applied.`,
      );
    } catch (err: any) {
      const status = getErrorStatus(err);
      if (status === 403 || status === 404) {
        clearActionKey('unmatch', target.id);
        setUnmatchTarget(null);
        setMobileDetailMatch((cur) => (cur?.id === target.id ? null : cur));
        setMatches((prev) => {
          const remaining = removeMatchById(prev, target.id);
          setSelectedMatchId(selectActiveMatch(remaining, null)?.id ?? null);
          if (remaining.length === 0) {
            setEmptyKind('unavailable');
          }
          return remaining;
        });
        setNotice('This connection had already ended.');
      } else {
        setActionError(err?.message || 'Unable to complete unmatch right now. Please retry safely.');
      }
    } finally {
      setIsUnmatching(false);
    }
  };

  const handleConfirmBlock = async () => {
    if (!blockTarget || isBlocking) return;
    const target = blockTarget;
    setIsBlocking(true);
    setActionError(null);
    setNotice(null);

    try {
      await api.blockCandidate(
        target.candidate.profileId,
        blockReason.trim() || 'Safety block applied from Matches',
      );
      setBlockTarget(null);
      setBlockReason('');
      setMobileDetailMatch((cur) => (cur?.id === target.id ? null : cur));

      setMatches((prev) => {
        const remaining = removeMatchById(prev, target.id);
        setCachedQuery('matches:list', remaining);
        invalidateQueryKey('chats:');
        invalidateQueryKey('discover:');
        setSelectedMatchId(selectActiveMatch(remaining, null)?.id ?? null);
        if (remaining.length === 0) {
          setEmptyKind('just_ended');
        }
        return remaining;
      });

      setNotice(
        `${target.candidate.displayName} has been permanently blocked. Mutual visibility, match access, and messaging are disabled.`,
      );
    } catch (err: any) {
      setBlockTarget(null);
      setActionError(err?.message || 'Could not apply safety block right now. Please retry.');
    } finally {
      setIsBlocking(false);
    }
  };

  const handleSubmitReport = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reportTarget || isReporting) return;
    const target = reportTarget;
    const key = getOrCreateActionKey('report', target.id);

    setIsReporting(true);
    setReportError(null);

    try {
      const reportRes = await api.reportCandidate(
        target.candidate.profileId,
        reportCategory,
        reportDescription.trim() || undefined,
        key,
      );

      let alsoBlocked = false;
      if (reportAlsoBlock) {
        try {
          await api.blockCandidate(
            target.candidate.profileId,
            `Reported (${reportCategory}) from Matches`,
          );
          alsoBlocked = true;
          setMobileDetailMatch((cur) => (cur?.id === target.id ? null : cur));
          setMatches((prev) => {
            const remaining = removeMatchById(prev, target.id);
            setSelectedMatchId(selectActiveMatch(remaining, null)?.id ?? null);
            if (remaining.length === 0) {
              setEmptyKind('just_ended');
            }
            return remaining;
          });
        } catch {
          alsoBlocked = false;
        }
      }

      clearActionKey('report', target.id);
      setReportTarget(null);
      setReportDescription('');
      setReportAlsoBlock(false);
      setNotice(
        alsoBlocked
          ? `Report submitted to Trust & Safety and ${target.candidate.displayName} blocked immediately.`
          : reportRes.alreadyReported
            ? 'Your safety report was already recorded and remains queued for Trust & Safety review.'
            : 'Safety report submitted confidentially for Trust & Safety review. Your active connection state was left unchanged.',
      );
    } catch (err: any) {
      setReportError(err?.message || 'Unable to submit safety report right now. Please retry.');
    } finally {
      setIsReporting(false);
    }
  };

  const renderWorkbenchProfile = (
    match: MatchProfile,
    photoIndex: number,
    setPhotoIndex: (idx: number) => void,
    inModal = false,
  ) => {
    const c = match.candidate;
    const photos = c.photos || [];
    const activePhoto = photos[photoIndex] || photos[0] || null;
    const photoBroken = activePhoto ? Boolean(brokenPhotoIds[activePhoto.id]) : true;
    const coarseLocation = formatCoarseLocation(c.locationCity, c.locationState);
    const intentionLabel = formatIntentionLabel(c.intention);

    return (
      <div className="flex flex-col gap-5">
        {/* Photo Stage (Zero pixel distraction behind photos) */}
        <div className="rounded-[10px] border border-[#2B4266] bg-[#070B16] overflow-hidden">
          <div className={`relative ${inModal ? 'aspect-[4/3.6] max-h-[340px]' : 'aspect-[4/3.2] max-h-[360px]'} bg-[#070B16] overflow-hidden`}>
            {activePhoto?.photoUrl && !photoBroken ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={activePhoto.photoUrl}
                alt={`${c.displayName} portrait ${photoIndex + 1}`}
                onError={() =>
                  setBrokenPhotoIds((prev) => ({ ...prev, [activePhoto.id]: true }))
                }
                className="w-full h-full object-cover bg-[#070B16]"
              />
            ) : (
              <div className="w-full h-full flex flex-col items-center justify-center bg-[#14213A]/70 text-[#8797B0] gap-2">
                <div className="w-16 h-16 rounded-[8px] bg-[#0D172A] border border-[#48699B] flex items-center justify-center text-xl font-semibold text-[#F1F5FB]">
                  {getInitials(c.displayName)}
                </div>
                <span className="text-xs">Portrait unavailable</span>
              </div>
            )}
          </div>

          {photos.length > 1 && (
            <div className="flex items-center gap-1.5 p-2 bg-[#0D172A] border-t border-[#2B4266] overflow-x-auto">
              {photos.map((ph, idx) => (
                <button
                  key={ph.id}
                  type="button"
                  onClick={() => setPhotoIndex(idx)}
                  className={`px-2.5 py-1 rounded-[6px] text-xs border transition-colors ps-focus-ring ${
                    idx === photoIndex
                      ? 'bg-[#1263CC] text-white border-[#1263CC] font-semibold'
                      : 'bg-[#14213A] text-[#B6C3D6] border-[#2B4266] hover:bg-[#1B2C49]'
                  }`}
                >
                  Photo {idx + 1}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Identity & Metadata */}
        <div className="flex flex-col gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <Badge theme="pixel-signal" variant="verified" size="sm">
              Verified
            </Badge>
            <Badge theme="pixel-signal" variant="programme" size="sm">
              {formatProgrammeLabel(c.programmeFamily)}
            </Badge>
            {c.currentTerm && (
              <Badge theme="pixel-signal" variant="neutral" size="sm">
                {c.currentTerm}
              </Badge>
            )}
            {coarseLocation && (
              <Badge theme="pixel-signal" variant="neutral" size="sm">
                {coarseLocation}
              </Badge>
            )}
          </div>

          <div className="flex flex-wrap items-baseline justify-between gap-2 pt-1">
            <h2
              data-testid={inModal ? 'modal-match-heading' : 'workbench-match-heading'}
              className="text-2xl font-semibold text-[#F1F5FB] tracking-tight"
            >
              {formatCandidateHeading(c.displayName, c.age)}
            </h2>
            <span className="text-xs text-[#8797B0] tabular-nums">
              Matched {formatMatchDate(match.matchedAtIso)}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#B6C3D6]">
            {c.ageVisible === false && (
              <span className="text-[#8797B0]">Age set to private</span>
            )}
            {intentionLabel && (
              <span>
                Looking for: <strong className="text-[#F1F5FB] font-medium">{intentionLabel}</strong>
              </span>
            )}
          </div>
        </div>

        {/* Primary & Deliberate Connection Actions */}
        <div className="flex flex-wrap items-center justify-between gap-3 py-3.5 border-y border-[#2B4266]">
          <div className="flex flex-wrap items-center gap-2.5">
            <Link href={buildChatHrefForMatch(match)}>
              <Button
                theme="pixel-signal"
                variant="primary"
                size="md"
                leftIcon={<ChatIcon size={16} />}
                data-testid={inModal ? 'modal-open-conversation-btn' : 'workbench-open-conversation-btn'}
              >
                Open Conversation
              </Button>
            </Link>

            <Button
              theme="pixel-signal"
              variant="secondary"
              size="md"
              onClick={() => {
                setUnmatchReason('');
                setUnmatchTarget(match);
              }}
              leftIcon={<XIcon size={15} />}
              data-testid={inModal ? 'modal-unmatch-btn' : 'workbench-unmatch-btn'}
            >
              Unmatch
            </Button>
          </div>

          {/* Separated Safety Actions */}
          <div className="flex items-center gap-2 text-xs">
            <button
              type="button"
              onClick={() => {
                setReportError(null);
                setReportCategory('harassment');
                setReportDescription('');
                setReportAlsoBlock(false);
                setReportTarget(match);
              }}
              data-testid={inModal ? 'modal-report-btn' : 'workbench-report-btn'}
              className="inline-flex items-center gap-1.5 min-h-[40px] px-3 py-2 rounded-[8px] text-[#B6C3D6] hover:text-[#E6BC69] hover:bg-[#14213A] transition-colors ps-focus-ring"
            >
              <FlagIcon size={14} aria-hidden="true" />
              <span>Report</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setBlockReason('');
                setBlockTarget(match);
              }}
              data-testid={inModal ? 'modal-block-btn' : 'workbench-block-btn'}
              className="inline-flex items-center gap-1.5 min-h-[40px] px-3 py-2 rounded-[8px] text-[#B6C3D6] hover:text-[#F07878] hover:bg-[#34161D] transition-colors ps-focus-ring"
            >
              <ShieldIcon size={14} aria-hidden="true" />
              <span>Block</span>
            </button>
          </div>
        </div>

        {/* Biography */}
        <div>
          <h3 className="text-xs font-mono uppercase tracking-[0.1em] text-[#8797B0] mb-1.5">
            About
          </h3>
          <p className="text-[15px] text-[#F1F5FB] leading-relaxed whitespace-pre-line">
            {c.bio?.trim() || 'No written biography shared yet.'}
          </p>
        </div>

        {/* Prompts */}
        {c.promptAnswers && c.promptAnswers.length > 0 && (
          <div className="flex flex-col gap-3">
            <h3 className="text-xs font-mono uppercase tracking-[0.1em] text-[#8797B0]">
              Conversation prompts
            </h3>
            {c.promptAnswers.map((pa, idx) => (
              <div
                key={pa.id || `${c.profileId}-prompt-${idx}`}
                className="p-4 rounded-[8px] bg-[#14213A] border border-[#2B4266] flex flex-col gap-1"
              >
                <p className="text-xs font-medium text-[#6BB5FF]">{pa.promptText}</p>
                <p className="text-[15px] text-[#F1F5FB] leading-relaxed">&ldquo;{pa.answerText}&rdquo;</p>
              </div>
            ))}
          </div>
        )}

        {/* Interests */}
        {c.interests && c.interests.length > 0 && (
          <div>
            <div className="flex items-center justify-between gap-2 mb-2.5">
              <h3 className="text-xs font-mono uppercase tracking-[0.1em] text-[#8797B0]">
                Interests
              </h3>
              {c.sharedInterests && c.sharedInterests.length > 0 && (
                <span className="text-xs text-[#6BB5FF] font-medium">
                  {c.sharedInterests.length} shared with you
                </span>
              )}
            </div>
            <div className="flex flex-wrap gap-2">
              {c.interests.map((tag) => {
                const isShared = c.sharedInterests?.includes(tag);
                return (
                  <span
                    key={tag}
                    className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-[6px] text-xs border ${
                      isShared
                        ? 'bg-[#0A1430] border-[#6489C4] text-[#F1F5FB] font-medium'
                        : 'bg-[#14213A] border-[#2B4266] text-[#B6C3D6]'
                    }`}
                  >
                    {isShared && (
                      <span className="w-1.5 h-1.5 bg-[#6BB5FF] shrink-0" aria-hidden="true" />
                    )}
                    {tag}
                  </span>
                );
              })}
            </div>
          </div>
        )}
      </div>
    );
  };

  return (
    <div
      data-ui-theme="pixel-signal"
      className="flex-1 min-h-[calc(100vh-68px)] bg-[#070B16] text-[#F1F5FB] font-ui"
    >
      <div className="ps-container-shell pt-5 sm:pt-7 pb-24 md:pb-12 flex flex-col gap-6">
        <PageHeader
          theme="pixel-signal"
          accent="blue"
          contextLabel={`Bilateral connections · ${matches.length} active`}
          title="Mutual Matches"
          description="Verified IIT Madras BS peers where both of you expressed interest independently. Unmatching ends the connection cleanly."
          actions={
            <>
              <Link href="/likes">
                <Button theme="pixel-signal" variant="secondary" size="sm" leftIcon={<HeartIcon size={15} />}>
                  Likes
                </Button>
              </Link>
              <Link href="/discover">
                <Button theme="pixel-signal" variant="primary" size="sm" leftIcon={<CompassIcon size={15} />}>
                  Explore Discover
                </Button>
              </Link>
            </>
          }
        />

        {/* Hidden compatibility testId preserved */}
        <span data-testid="matches-active-count" className="sr-only">
          {matches.length} Active
        </span>

        {/* Feedback Banners */}
        {notice && (
          <div
            role="status"
            data-testid="matches-status-notice"
            className="px-4 py-3 rounded-[8px] bg-[#0D172A] border border-[#48699B] text-sm text-[#B6C3D6] flex items-center justify-between gap-3"
          >
            <span>{notice}</span>
            <button
              type="button"
              onClick={() => setNotice(null)}
              className="text-xs font-medium text-[#6BB5FF] hover:text-[#F1F5FB] px-2.5 py-1.5 rounded-[6px] shrink-0 ps-focus-ring"
            >
              Dismiss
            </button>
          </div>
        )}

        {actionError && (
          <div
            role="alert"
            data-testid="matches-action-error"
            className="px-4 py-3 rounded-[8px] bg-[#34161D] border border-[#F07878]/45 text-sm text-[#F07878] flex items-center justify-between gap-3"
          >
            <span>{actionError}</span>
            <button
              type="button"
              onClick={() => setActionError(null)}
              className="text-xs font-medium text-[#F07878] hover:underline px-2.5 py-1.5 shrink-0 ps-focus-ring"
            >
              Dismiss
            </button>
          </div>
        )}

        {/* Main Content Switch */}
        {loading ? (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-5 rounded-[12px] border border-[#2B4266] bg-[#0D172A] divide-y divide-[#2B4266]">
              {[1, 2, 3].map((slot) => (
                <div key={slot} className="p-4 flex items-center gap-4">
                  <Skeleton theme="pixel-signal" width="72px" height="84px" rounded="control" className="shrink-0" />
                  <div className="flex-1 flex flex-col gap-2">
                    <Skeleton theme="pixel-signal" width="55%" height="18px" />
                    <Skeleton theme="pixel-signal" width="75%" height="14px" />
                    <Skeleton theme="pixel-signal" width="65%" height="14px" />
                  </div>
                </div>
              ))}
            </div>
            <div className="hidden lg:block lg:col-span-7 rounded-[12px] border border-[#2B4266] bg-[#0D172A] p-6">
              <Skeleton theme="pixel-signal" width="100%" height="280px" rounded="control" className="mb-5" />
              <Skeleton theme="pixel-signal" width="45%" height="24px" className="mb-3" />
              <Skeleton theme="pixel-signal" width="85%" height="16px" className="mb-2" />
              <Skeleton theme="pixel-signal" width="70%" height="16px" />
            </div>
          </div>
        ) : loadError ? (
          <IntervalEmptyComposition
            theme="pixel-signal"
            testId="matches-error-state"
            variant="matches"
            eyebrow="Service interrupted"
            title="Unable to load your mutual matches"
            description={loadError}
            primaryAction={{ label: 'Retry', onClick: loadMatches, variant: 'primary' }}
            secondaryAction={{
              label: 'Explore Discover',
              onClick: () => router.push('/discover'),
              variant: 'secondary',
            }}
          />
        ) : matches.length === 0 ? (
          emptyKind === 'just_ended' ? (
            <IntervalEmptyComposition
              theme="pixel-signal"
              testId="matches-ended-empty-state"
              variant="matches"
              eyebrow="Connection closed"
              title="That connection has ended"
              description="Unmatching ends private messaging cleanly without applying a block unless you choose Block separately."
              primaryAction={{
                label: 'Explore Discover',
                onClick: () => router.push('/discover'),
                variant: 'primary',
              }}
              secondaryAction={{
                label: 'Review Likes',
                onClick: () => router.push('/likes'),
                variant: 'secondary',
              }}
              facts={[
                { label: 'Private channel', value: 'Closed cleanly for both people' },
                { label: 'Separation rule', value: 'Unmatch does not create a safety block' },
              ]}
            />
          ) : emptyKind === 'unavailable' ? (
            <IntervalEmptyComposition
              theme="pixel-signal"
              testId="matches-unavailable-empty-state"
              variant="matches"
              eyebrow="Connection unavailable"
              title="This connection is no longer active"
              description="No active mutual matches remain. When both verified learners express interest independently again, active conversations will appear here."
              primaryAction={{
                label: 'Refresh Matches',
                onClick: loadMatches,
                variant: 'secondary',
              }}
              secondaryAction={{
                label: 'Explore Discover',
                onClick: () => router.push('/discover'),
                variant: 'primary',
              }}
            />
          ) : (
            <IntervalEmptyComposition
              theme="pixel-signal"
              testId="matches-empty-state"
              variant="matches"
              eyebrow="Two-way recognition"
              title="No active mutual matches yet"
              description="SayMyName unlocks private messaging only when two verified learners like each other independently. Incoming likes await your review in Likes without paywalls."
              primaryAction={{
                label: 'Explore Discover',
                onClick: () => router.push('/discover'),
                variant: 'primary',
              }}
              secondaryAction={{
                label: 'Review Received Likes',
                onClick: () => router.push('/likes'),
                variant: 'secondary',
              }}
              facts={[
                { label: 'Messaging rule', value: 'Requires active bilateral match' },
                { label: 'Discovery choices', value: 'Unilateral likes & passes stay private' },
              ]}
            />
          )
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Left Structured Match Roster (5 Cols Desktop) */}
            <section aria-label="Active matches list" className="lg:col-span-5 flex flex-col gap-3 min-w-0">
              {matches.length >= 4 && (
                <div>
                  <label htmlFor="matches-filter-input" className="sr-only">
                    Filter active matches
                  </label>
                  <input
                    id="matches-filter-input"
                    type="search"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Filter by name, programme, or city..."
                    className="w-full h-11 px-4 rounded-[8px] bg-[#0D172A] border border-[#6489C4] text-sm text-[#F1F5FB] placeholder:text-[#8797B0] focus-visible:outline-none focus:border-[#5CB8FF]"
                  />
                </div>
              )}

              {filteredMatches.length === 0 ? (
                <div className="p-6 rounded-[12px] border border-[#2B4266] bg-[#0D172A] text-center flex flex-col items-center gap-3">
                  <p className="text-sm font-medium text-[#F1F5FB]">
                    No matches filter to &ldquo;{searchQuery}&rdquo;
                  </p>
                  <Button
                    theme="pixel-signal"
                    variant="secondary"
                    size="sm"
                    onClick={() => setSearchQuery('')}
                  >
                    Clear Filter
                  </Button>
                </div>
              ) : (
                <div className="rounded-[12px] border border-[#2B4266] bg-[#0D172A] overflow-hidden divide-y divide-[#2B4266]/70">
                  {filteredMatches.map((m) => {
                    const isSelected = selectedMatch?.id === m.id;
                    const primaryPhoto =
                      m.candidate.photos?.find((p) => p.isPrimary) || m.candidate.photos?.[0] || null;
                    const photoBroken = primaryPhoto ? Boolean(brokenPhotoIds[primaryPhoto.id]) : true;
                    const location = formatCoarseLocation(
                      m.candidate.locationCity,
                      m.candidate.locationState,
                    );

                    return (
                      <StructuredListRow
                        key={m.id}
                        theme="pixel-signal"
                        selected={isSelected}
                        testId={`match-card-${m.id}`}
                        media={
                          <button
                            type="button"
                            onClick={() => verifyAndSelectMatch(m, false)}
                            aria-label={`Select ${m.candidate.displayName}`}
                            className="w-16 h-20 rounded-[8px] border border-[#48699B] bg-[#14213A] overflow-hidden block ps-focus-ring"
                          >
                            {primaryPhoto?.photoUrl && !photoBroken ? (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img
                                src={primaryPhoto.photoUrl}
                                alt={`${m.candidate.displayName} portrait`}
                                onError={() =>
                                  setBrokenPhotoIds((prev) => ({
                                    ...prev,
                                    [primaryPhoto.id]: true,
                                  }))
                                }
                                className="w-full h-full object-cover"
                              />
                            ) : (
                              <span className="w-full h-full flex items-center justify-center bg-[#14213A] text-base font-semibold text-[#F1F5FB]">
                                {getInitials(m.candidate.displayName)}
                              </span>
                            )}
                          </button>
                        }
                        actions={
                          <div className="flex flex-wrap items-center gap-2">
                            <Button
                              theme="pixel-signal"
                              variant="secondary"
                              size="sm"
                              onClick={() => verifyAndSelectMatch(m, true)}
                              leftIcon={<UserIcon size={14} />}
                              data-testid={`match-details-btn-${m.id}`}
                              className="lg:hidden"
                            >
                              Profile
                            </Button>

                            <Button
                              theme="pixel-signal"
                              variant="ghost"
                              size="sm"
                              onClick={() => {
                                setUnmatchReason('');
                                setUnmatchTarget(m);
                              }}
                              data-testid={`match-unmatch-btn-${m.id}`}
                              className="lg:hidden"
                            >
                              Unmatch
                            </Button>

                            <Link href={buildChatHrefForMatch(m)}>
                              <Button
                                theme="pixel-signal"
                                variant="primary"
                                size="sm"
                                leftIcon={<ChatIcon size={14} />}
                                data-testid={`match-open-chat-btn-${m.id}`}
                              >
                                Chat
                              </Button>
                            </Link>
                          </div>
                        }
                      >
                        <div className="flex flex-col gap-0.5 min-w-0">
                          <div className="flex items-baseline justify-between gap-2">
                            <button
                              type="button"
                              onClick={() => verifyAndSelectMatch(m, false)}
                              className="text-left text-base font-semibold text-[#F1F5FB] truncate hover:text-[#6BB5FF] transition-colors rounded-[4px] ps-focus-ring"
                            >
                              {formatCandidateHeading(m.candidate.displayName, m.candidate.age)}
                            </button>
                            <span className="text-xs text-[#8797B0] shrink-0 tabular-nums">
                              {formatMatchDate(m.lastMessageAt || m.matchedAtIso)}
                            </span>
                          </div>

                          <p className="text-xs text-[#B6C3D6] truncate">
                            {formatProgrammeLabel(m.candidate.programmeFamily)}
                            {location ? ` · ${location}` : ''}
                          </p>

                          <p className="text-xs text-[#8797B0] line-clamp-1 mt-0.5">
                            {m.lastMessage
                              ? `${m.lastMessageIsOwn ? 'You: ' : ''}${m.lastMessage}`
                              : 'Private 1-on-1 chat unlocked'}
                          </p>
                        </div>
                      </StructuredListRow>
                    );
                  })}
                </div>
              )}
            </section>

            {/* Right Active Match Detail Workbench (7 Cols Desktop) */}
            <aside
              aria-label="Selected match details"
              data-testid="match-workbench-panel"
              className="hidden lg:flex lg:col-span-7 flex-col rounded-[12px] border border-[#2B4266] bg-[#0D172A] p-6 xl:p-7 lg:sticky lg:top-[84px]"
            >
              {selectedMatch ? (
                <>
                  {refreshingMatchId === selectedMatch.id && (
                    <p className="text-xs text-[#8797B0] mb-3 font-mono">
                      Verifying active connection state...
                    </p>
                  )}
                  {renderWorkbenchProfile(
                    selectedMatch,
                    workbenchPhotoIndex,
                    setWorkbenchPhotoIndex,
                    false,
                  )}
                </>
              ) : (
                <div className="py-12 text-center text-sm text-[#B6C3D6]">
                  Select a match on the left to inspect profile details or manage your connection.
                </div>
              )}
            </aside>
          </div>
        )}
      </div>

      {/* Responsive Profile & Connection Inspection Modal */}
      {mobileDetailMatch && (
        <Dialog
          theme="pixel-signal"
          isOpen={Boolean(mobileDetailMatch)}
          onClose={() => setMobileDetailMatch(null)}
          title={formatCandidateHeading(
            mobileDetailMatch.candidate.displayName,
            mobileDetailMatch.candidate.age,
          )}
          description={formatProgrammeLabel(mobileDetailMatch.candidate.programmeFamily)}
          maxWidth="lg"
        >
          <div
            data-testid="match-profile-modal"
            className="max-h-[70vh] overflow-y-auto pr-1"
          >
            {renderWorkbenchProfile(
              mobileDetailMatch,
              mobilePhotoIndex,
              setMobilePhotoIndex,
              true,
            )}
          </div>
        </Dialog>
      )}

      {/* Unmatch Confirmation Dialog (Separate from Block & Report) */}
      {unmatchTarget && (
        <Dialog
          theme="pixel-signal"
          isOpen={Boolean(unmatchTarget)}
          onClose={() => {
            if (!isUnmatching) setUnmatchTarget(null);
          }}
          title={getUnmatchDialogContent(unmatchTarget.candidate.displayName).title}
          description={
            getUnmatchDialogContent(unmatchTarget.candidate.displayName).description
          }
          maxWidth="sm"
          footer={
            <>
              <Button
                theme="pixel-signal"
                variant="secondary"
                size="sm"
                onClick={() => setUnmatchTarget(null)}
                disabled={isUnmatching}
                data-testid="cancel-unmatch-btn"
              >
                Keep Match
              </Button>
              <Button
                theme="pixel-signal"
                variant="destructive"
                size="sm"
                onClick={handleConfirmUnmatch}
                isLoading={isUnmatching}
                disabled={isUnmatching}
                data-testid="confirm-unmatch-btn"
              >
                Unmatch
              </Button>
            </>
          }
        >
          <div data-testid="unmatch-confirm-dialog" className="flex flex-col gap-3">
            <p className="text-sm text-[#B6C3D6] leading-relaxed">
              {getUnmatchDialogContent(unmatchTarget.candidate.displayName).explanation}
            </p>
            <textarea
              value={unmatchReason}
              onChange={(e) => setUnmatchReason(e.target.value)}
              placeholder="Optional personal note (not shown publicly)..."
              rows={2}
              maxLength={200}
              className="w-full p-2.5 rounded-[8px] bg-[#070B16] border border-[#6489C4] text-sm text-[#F1F5FB] placeholder:text-[#8797B0] focus:outline-none focus:border-[#5CB8FF]"
            />
          </div>
        </Dialog>
      )}

      {/* Safety Block Confirmation Dialog */}
      {blockTarget && (
        <Dialog
          theme="pixel-signal"
          isOpen={Boolean(blockTarget)}
          onClose={() => {
            if (!isBlocking) setBlockTarget(null);
          }}
          title={`Block ${blockTarget.candidate.displayName}?`}
          description="Safety block prevents all future contact and mutual visibility."
          maxWidth="sm"
          footer={
            <>
              <Button
                theme="pixel-signal"
                variant="secondary"
                size="sm"
                onClick={() => setBlockTarget(null)}
                disabled={isBlocking}
              >
                Cancel
              </Button>
              <Button
                theme="pixel-signal"
                variant="destructive"
                size="sm"
                onClick={handleConfirmBlock}
                isLoading={isBlocking}
                disabled={isBlocking}
                data-testid="confirm-block-btn"
              >
                Block Permanently
              </Button>
            </>
          }
        >
          <div data-testid="block-confirm-dialog" className="flex flex-col gap-3">
            <p className="text-sm text-[#B6C3D6] leading-relaxed">
              Blocking ends this connection immediately, closes your private conversation, and permanently prevents mutual discovery or future messaging in either direction.
            </p>
            <textarea
              value={blockReason}
              onChange={(e) => setBlockReason(e.target.value)}
              placeholder="Optional safety reason..."
              rows={2}
              maxLength={300}
              className="w-full p-2.5 rounded-[8px] bg-[#070B16] border border-[#6489C4] text-sm text-[#F1F5FB] placeholder:text-[#8797B0] focus:outline-none focus:border-[#5CB8FF]"
            />
          </div>
        </Dialog>
      )}

      {/* Safety Report Dialog */}
      {reportTarget && (
        <Dialog
          theme="pixel-signal"
          isOpen={Boolean(reportTarget)}
          onClose={() => {
            if (!isReporting) setReportTarget(null);
          }}
          title={`Report ${reportTarget.candidate.displayName}`}
          description="Submitted confidentially to Trust & Safety. Internal moderation notes are never exposed publicly."
          maxWidth="md"
        >
          <form
            onSubmit={handleSubmitReport}
            data-testid="report-modal-dialog"
            className="flex flex-col gap-4"
          >
            <div className="flex flex-col gap-2">
              <label className="text-xs font-mono uppercase tracking-wider text-[#8797B0]">
                Report category
              </label>
              <div className="grid grid-cols-1 gap-2 max-h-48 overflow-y-auto pr-1">
                {REPORT_CATEGORY_OPTIONS.map((opt) => (
                  <label
                    key={opt.value}
                    className={`flex items-start gap-2.5 p-2.5 rounded-[8px] border cursor-pointer transition-colors ${
                      reportCategory === opt.value
                        ? 'bg-[#1B2C49] border-[#6489C4] text-[#F1F5FB]'
                        : 'bg-[#14213A] border-[#2B4266] text-[#B6C3D6] hover:border-[#48699B]'
                    }`}
                  >
                    <input
                      type="radio"
                      name="matchesReportCategory"
                      value={opt.value}
                      checked={reportCategory === opt.value}
                      onChange={() => setReportCategory(opt.value)}
                      className="mt-0.5 accent-[#1263CC]"
                    />
                    <span className="text-xs">
                      <strong className="block font-medium text-[#F1F5FB]">{opt.label}</strong>
                      <span className="text-[#8797B0]">{opt.description}</span>
                    </span>
                  </label>
                ))}
              </div>
            </div>

            <textarea
              value={reportDescription}
              onChange={(e) => setReportDescription(e.target.value)}
              placeholder="Share what happened (optional)..."
              rows={3}
              maxLength={800}
              className="w-full p-2.5 rounded-[8px] bg-[#070B16] border border-[#6489C4] text-sm text-[#F1F5FB] placeholder:text-[#8797B0] focus:outline-none focus:border-[#5CB8FF]"
            />

            <label className="flex items-center gap-2 text-xs text-[#B6C3D6] cursor-pointer">
              <input
                type="checkbox"
                checked={reportAlsoBlock}
                onChange={(e) => setReportAlsoBlock(e.target.checked)}
                className="accent-[#1263CC]"
              />
              <span>Also block {reportTarget.candidate.displayName} immediately</span>
            </label>

            {reportError && <p className="text-xs text-[#F07878]">{reportError}</p>}

            <div className="flex justify-end gap-2.5 pt-2 border-t border-[#2B4266]">
              <Button
                theme="pixel-signal"
                type="button"
                variant="secondary"
                size="sm"
                onClick={() => setReportTarget(null)}
                disabled={isReporting}
              >
                Cancel
              </Button>
              <Button
                theme="pixel-signal"
                type="submit"
                variant="destructive"
                size="sm"
                isLoading={isReporting}
                disabled={isReporting}
                data-testid="confirm-report-btn"
              >
                Submit Report
              </Button>
            </div>
          </form>
        </Dialog>
      )}
    </div>
  );
}
