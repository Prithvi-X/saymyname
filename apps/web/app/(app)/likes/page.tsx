'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  api,
  type DiscoveryCandidate,
  type LikeResponse,
  type ReceivedLikeItem,
  type ReceivedLikesResponse,
  type ReportCategory,
  type SentLikeItem,
  type SentLikesResponse,
} from '../../../lib/api';
import {
  getCachedQuery,
  invalidateQueryKey,
  setCachedQuery,
} from '../../../lib/query-cache';
import {
  formatLikesDateLabel,
  markSentLikeWithdrawn,
  mergePaginatedByLikeId,
  removeLikeById,
} from '../../../lib/likes-state';
import {
  BlockCandidateDialog,
  CandidateProfileModal,
  ReportCandidateDialog,
} from '../../../components/discover';
import {
  FlagIcon,
  HeartIcon,
  InboxIcon,
  SendIcon,
  ShieldIcon,
  XIcon,
} from '../../../components/icons';
import { ReceivedLikeRow, SentLikeRow } from '../../../components/likes';
import { PixelSignalField } from '../../../components/pixel-signal/PixelSignalField';
import { PixelLoadingIdentity } from '../../../components/pixel-signal/PixelSignalStudies';
import {
  Button,
  Dialog,
  EmptyState,
  IntervalEmptyComposition,
  MutualMatchDialog,
  PageHeader,
  Skeleton,
  Tabs,
} from '../../../components/ui';

type LikesTab = 'received' | 'sent';

type InspectContext =
  | { source: 'received'; item: ReceivedLikeItem }
  | { source: 'sent'; item: SentLikeItem };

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

export default function LikesPage() {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<LikesTab>('received');
  const cachedReceived = getCachedQuery<ReceivedLikesResponse>('likes:received', 90_000);
  const cachedSent = getCachedQuery<SentLikesResponse>('likes:sent', 90_000);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const tab = new URLSearchParams(window.location.search).get('tab');
      if (tab === 'sent') {
        setActiveTab('sent');
      }
    }
  }, []);

  // Received Likes State
  const [receivedItems, setReceivedItems] = useState<ReceivedLikeItem[]>(
    () => cachedReceived?.items ?? [],
  );
  const [receivedCursor, setReceivedCursor] = useState<string | null>(
    () => cachedReceived?.nextCursor ?? null,
  );
  const [receivedHasMore, setReceivedHasMore] = useState(() => cachedReceived?.hasMore ?? false);
  const [receivedTotalActive, setReceivedTotalActive] = useState(
    () => cachedReceived?.totalActiveCount ?? 0,
  );
  const [receivedViewerState, setReceivedViewerState] = useState<
    'ready' | 'paused' | 'profile_incomplete'
  >(() => cachedReceived?.viewerState ?? 'ready');
  const [receivedLoading, setReceivedLoading] = useState(() => !cachedReceived);
  const [receivedLoadingMore, setReceivedLoadingMore] = useState(false);
  const [receivedError, setReceivedError] = useState<string | null>(null);

  // Sent Likes State
  const [sentItems, setSentItems] = useState<SentLikeItem[]>(() => cachedSent?.items ?? []);
  const [sentCursor, setSentCursor] = useState<string | null>(() => cachedSent?.nextCursor ?? null);
  const [sentHasMore, setSentHasMore] = useState(() => cachedSent?.hasMore ?? false);
  const [sentTotalActive, setSentTotalActive] = useState(() => cachedSent?.totalActiveCount ?? 0);
  const [sentViewerState, setSentViewerState] = useState<
    'ready' | 'paused' | 'profile_incomplete'
  >(() => cachedSent?.viewerState ?? 'ready');
  const [sentLoading, setSentLoading] = useState(() => !cachedSent);
  const [sentLoadingMore, setSentLoadingMore] = useState(false);
  const [sentError, setSentError] = useState<string | null>(null);
  const sentLoadedOnceRef = useRef(Boolean(cachedSent));

  // Action & Feedback State
  const [inFlightByLikeId, setInFlightByLikeId] = useState<
    Record<string, 'like_back' | 'pass' | 'withdraw' | undefined>
  >({});
  const [isResuming, setIsResuming] = useState(false);
  const [actionNotice, setActionNotice] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [brokenPhotoIds, setBrokenPhotoIds] = useState<Record<string, boolean>>({});

  // Inspect Full Profile Modal State
  const [inspectTarget, setInspectTarget] = useState<InspectContext | null>(null);
  const [inspectPhotoIndex, setInspectPhotoIndex] = useState(0);
  const [inspectRefreshing, setInspectRefreshing] = useState(false);

  // Mutual Match Modal State
  const [matchResult, setMatchResult] = useState<LikeResponse | null>(null);

  // Withdraw Confirmation Dialog State
  const [withdrawTarget, setWithdrawTarget] = useState<SentLikeItem | null>(null);

  // Safety Block / Report State (for received active likes)
  const [safetyTarget, setSafetyTarget] = useState<{
    likeId: string;
    profileId: string;
    displayName: string;
  } | null>(null);
  const [blockModalOpen, setBlockModalOpen] = useState(false);
  const [blockReason, setBlockReason] = useState('');
  const [isSubmittingBlock, setIsSubmittingBlock] = useState(false);

  const [reportModalOpen, setReportModalOpen] = useState(false);
  const [reportCategory, setReportCategory] = useState<ReportCategory>('harassment');
  const [reportDescription, setReportDescription] = useState('');
  const [reportAlsoBlock, setReportAlsoBlock] = useState(true);
  const [isSubmittingReport, setIsSubmittingReport] = useState(false);
  const [reportError, setReportError] = useState<string | null>(null);

  const actionKeysRef = useRef<Record<string, string>>({});

  const getOrCreateKey = (action: string, likeId: string) => {
    const slot = `${action}:${likeId}`;
    if (!actionKeysRef.current[slot]) {
      actionKeysRef.current[slot] = makeActionKey(action);
    }
    return actionKeysRef.current[slot];
  };

  const clearActionKeysForLike = (likeId: string) => {
    delete actionKeysRef.current[`like_back:${likeId}`];
    delete actionKeysRef.current[`pass:${likeId}`];
    delete actionKeysRef.current[`withdraw:${likeId}`];
  };

  const loadReceivedLikes = useCallback(
    async (forceFresh = false) => {
      const hasWarm = !forceFresh && Boolean(getCachedQuery<ReceivedLikesResponse>('likes:received', 90_000));
      if (!hasWarm) setReceivedLoading(true);
      setReceivedError(null);
      try {
        const res = await api.getReceivedLikes({ limit: 12 });
        setCachedQuery('likes:received', res);
        setReceivedItems(res.items);
        setReceivedCursor(res.nextCursor);
        setReceivedHasMore(res.hasMore);
        setReceivedTotalActive(res.totalActiveCount);
        setReceivedViewerState(res.viewerState);
      } catch (err: any) {
        if (getErrorStatus(err) === 401) {
          router.push('/login');
          return;
        }
        if (!hasWarm) {
          setReceivedError(err?.message || 'Unable to load received likes right now.');
        }
      } finally {
        setReceivedLoading(false);
      }
    },
    [router],
  );

  const loadMoreReceivedLikes = useCallback(async () => {
    if (!receivedHasMore || !receivedCursor || receivedLoadingMore) return;
    setReceivedLoadingMore(true);
    setActionError(null);
    try {
      const res = await api.getReceivedLikes({ cursor: receivedCursor, limit: 12 });
      setReceivedItems((prev) => mergePaginatedByLikeId(prev, res.items));
      setReceivedCursor(res.nextCursor);
      setReceivedHasMore(res.hasMore);
      setReceivedTotalActive(res.totalActiveCount);
    } catch (err: any) {
      if (getErrorStatus(err) === 401) {
        router.push('/login');
        return;
      }
      if (
        String(err?.code || '').includes('CURSOR') ||
        String(err?.message || '').toLowerCase().includes('cursor')
      ) {
        await loadReceivedLikes(true);
        return;
      }
      setActionError(err?.message || 'Unable to load additional received likes.');
    } finally {
      setReceivedLoadingMore(false);
    }
  }, [receivedHasMore, receivedCursor, receivedLoadingMore, loadReceivedLikes, router]);

  const loadSentLikes = useCallback(
    async (forceFresh = false) => {
      const hasWarm = !forceFresh && Boolean(getCachedQuery<SentLikesResponse>('likes:sent', 90_000));
      if (!hasWarm) setSentLoading(true);
      setSentError(null);
      try {
        const res = await api.getSentLikes({ limit: 12, includeWithdrawn: true });
        sentLoadedOnceRef.current = true;
        setCachedQuery('likes:sent', res);
        setSentItems(res.items);
        setSentCursor(res.nextCursor);
        setSentHasMore(res.hasMore);
        setSentTotalActive(res.totalActiveCount);
        setSentViewerState(res.viewerState);
      } catch (err: any) {
        if (getErrorStatus(err) === 401) {
          router.push('/login');
          return;
        }
        if (!hasWarm) {
          setSentError(err?.message || 'Unable to load sent likes right now.');
        }
      } finally {
        setSentLoading(false);
      }
    },
    [router],
  );

  const loadMoreSentLikes = useCallback(async () => {
    if (!sentHasMore || !sentCursor || sentLoadingMore) return;
    setSentLoadingMore(true);
    setActionError(null);
    try {
      const res = await api.getSentLikes({
        cursor: sentCursor,
        limit: 12,
        includeWithdrawn: true,
      });
      setSentItems((prev) => mergePaginatedByLikeId(prev, res.items));
      setSentCursor(res.nextCursor);
      setSentHasMore(res.hasMore);
      setSentTotalActive(res.totalActiveCount);
    } catch (err: any) {
      if (getErrorStatus(err) === 401) {
        router.push('/login');
        return;
      }
      if (
        String(err?.code || '').includes('CURSOR') ||
        String(err?.message || '').toLowerCase().includes('cursor')
      ) {
        await loadSentLikes(true);
        return;
      }
      setActionError(err?.message || 'Unable to load additional sent likes.');
    } finally {
      setSentLoadingMore(false);
    }
  }, [sentHasMore, sentCursor, sentLoadingMore, loadSentLikes, router]);

  useEffect(() => {
    loadReceivedLikes();
    if (
      typeof window !== 'undefined' &&
      new URLSearchParams(window.location.search).get('tab') === 'sent'
    ) {
      loadSentLikes();
    }
  }, [loadReceivedLikes, loadSentLikes]);

  const handleTabChange = (nextTab: string) => {
    const resolved: LikesTab = nextTab === 'sent' ? 'sent' : 'received';
    setActiveTab(resolved);
    setActionNotice(null);
    setActionError(null);
    if (resolved === 'sent' && !sentLoadedOnceRef.current) {
      void loadSentLikes();
    }
  };

  const handleResumeDiscovery = async () => {
    setIsResuming(true);
    setActionError(null);
    setActionNotice(null);
    try {
      await api.publishProfile({ isPublished: true, acceptGuidelinesConsent: true });
      await api.updatePreferences({ showInDiscovery: true });
      await Promise.all([loadReceivedLikes(true), loadSentLikes(true)]);
      setActionNotice('Your discovery visibility is now active.');
    } catch (err: any) {
      if (getErrorStatus(err) === 401) {
        router.push('/login');
        return;
      }
      setActionError(
        err?.message || 'Could not resume discovery visibility. Review your profile first.',
      );
    } finally {
      setIsResuming(false);
    }
  };

  const handleOpenReceivedProfile = async (item: ReceivedLikeItem) => {
    setInspectPhotoIndex(0);
    setInspectTarget({ source: 'received', item });
    setInspectRefreshing(true);
    try {
      const fresh = await api.getReceivedLikeDetail(item.likeId);
      setReceivedItems((prev) =>
        prev.map((row) => (row.likeId === fresh.likeId ? fresh : row)),
      );
      setInspectTarget({ source: 'received', item: fresh });
    } catch (err: any) {
      const status = getErrorStatus(err);
      if (status === 401) {
        router.push('/login');
        return;
      }
      if (status === 404 || status === 403 || status === 409) {
        setInspectTarget(null);
        setReceivedItems((prev) => removeLikeById(prev, item.likeId));
        setReceivedTotalActive((prev) => Math.max(0, prev - 1));
        setActionNotice('This incoming like is no longer available.');
      }
    } finally {
      setInspectRefreshing(false);
    }
  };

  const handleOpenSentProfile = (item: SentLikeItem) => {
    if (item.availability !== 'pending' && item.availability !== 'withdrawn') {
      return;
    }
    if (!item.profile.profileId) return;
    setInspectPhotoIndex(0);
    setInspectTarget({ source: 'sent', item });
  };

  const handleLikeBack = async (item: ReceivedLikeItem) => {
    if (inFlightByLikeId[item.likeId]) return;
    const key = getOrCreateKey('like_back', item.likeId);
    setInFlightByLikeId((prev) => ({ ...prev, [item.likeId]: 'like_back' }));
    setActionError(null);
    setActionNotice(null);

    try {
      const res = await api.likeBackReceived(item.likeId, key);
      clearActionKeysForLike(item.likeId);
      invalidateQueryKey('likes:');
      invalidateQueryKey('matches:');
      invalidateQueryKey('chats:');
      invalidateQueryKey('discover:');
      setInspectTarget((cur) =>
        cur?.source === 'received' && cur.item.likeId === item.likeId ? null : cur,
      );
      setReceivedItems((prev) => removeLikeById(prev, item.likeId));
      setReceivedTotalActive((prev) => Math.max(0, prev - 1));

      if (res.isMutualMatch) {
        setMatchResult(res);
      } else {
        setActionNotice(`Interest confirmed for ${item.profile.displayName}.`);
      }
    } catch (err: any) {
      const status = getErrorStatus(err);
      if (status === 401) {
        router.push('/login');
        return;
      }
      if (status === 404 || status === 409) {
        clearActionKeysForLike(item.likeId);
        setInspectTarget((cur) =>
          cur?.source === 'received' && cur.item.likeId === item.likeId ? null : cur,
        );
        setReceivedItems((prev) => removeLikeById(prev, item.likeId));
        setReceivedTotalActive((prev) => Math.max(0, prev - 1));
        setActionNotice('This incoming like is no longer available.');
      } else {
        setActionError(
          err?.message || 'Unable to confirm mutual interest right now. Please retry.',
        );
      }
    } finally {
      setInFlightByLikeId((prev) => {
        const next = { ...prev };
        delete next[item.likeId];
        return next;
      });
    }
  };

  const handlePassReceived = async (item: ReceivedLikeItem) => {
    if (inFlightByLikeId[item.likeId]) return;
    const key = getOrCreateKey('pass', item.likeId);
    setInFlightByLikeId((prev) => ({ ...prev, [item.likeId]: 'pass' }));
    setActionError(null);
    setActionNotice(null);

    try {
      await api.passReceivedLike(item.likeId, key);
      clearActionKeysForLike(item.likeId);
      invalidateQueryKey('likes:');
      setInspectTarget((cur) =>
        cur?.source === 'received' && cur.item.likeId === item.likeId ? null : cur,
      );
      setReceivedItems((prev) => removeLikeById(prev, item.likeId));
      setReceivedTotalActive((prev) => Math.max(0, prev - 1));
      setActionNotice(`Passed quietly on ${item.profile.displayName}.`);
    } catch (err: any) {
      const status = getErrorStatus(err);
      if (status === 401) {
        router.push('/login');
        return;
      }
      if (status === 404 || status === 409) {
        clearActionKeysForLike(item.likeId);
        setInspectTarget((cur) =>
          cur?.source === 'received' && cur.item.likeId === item.likeId ? null : cur,
        );
        setReceivedItems((prev) => removeLikeById(prev, item.likeId));
        setReceivedTotalActive((prev) => Math.max(0, prev - 1));
        setActionNotice('This incoming like is no longer available.');
      } else {
        setActionError(err?.message || 'Unable to record pass right now. Please retry.');
      }
    } finally {
      setInFlightByLikeId((prev) => {
        const next = { ...prev };
        delete next[item.likeId];
        return next;
      });
    }
  };

  const handleConfirmWithdraw = async () => {
    if (!withdrawTarget || inFlightByLikeId[withdrawTarget.likeId]) return;
    const target = withdrawTarget;
    const key = getOrCreateKey('withdraw', target.likeId);

    setInFlightByLikeId((prev) => ({ ...prev, [target.likeId]: 'withdraw' }));
    setActionError(null);
    setActionNotice(null);

    try {
      const res = await api.withdrawLike(target.likeId, key);
      clearActionKeysForLike(target.likeId);
      invalidateQueryKey('likes:');
      setWithdrawTarget(null);
      setInspectTarget((cur) =>
        cur?.source === 'sent' && cur.item.likeId === target.likeId ? null : cur,
      );
      setSentItems((prev) => markSentLikeWithdrawn(prev, target.likeId));
      if (!res.alreadyWithdrawn) {
        setSentTotalActive((prev) => Math.max(0, prev - 1));
      }
      setActionNotice(
        target.availability === 'pending'
          ? `Like to ${target.profile.displayName} withdrawn quietly.`
          : 'Pending like withdrawn quietly.',
      );
    } catch (err: any) {
      const status = getErrorStatus(err);
      setWithdrawTarget(null);
      if (status === 401) {
        router.push('/login');
        return;
      }
      if (status === 409 || status === 404) {
        setActionError(
          err?.message || 'This like can no longer be withdrawn. Refreshing your sent likes.',
        );
        await loadSentLikes(true);
      } else {
        setActionError(err?.message || 'Unable to withdraw this like right now. Please retry.');
      }
    } finally {
      setInFlightByLikeId((prev) => {
        const next = { ...prev };
        delete next[target.likeId];
        return next;
      });
    }
  };

  const handleConfirmBlock = async () => {
    if (!safetyTarget || isSubmittingBlock) return;
    const target = safetyTarget;
    setIsSubmittingBlock(true);
    setActionError(null);
    try {
      await api.blockCandidate(
        target.profileId,
        blockReason.trim() || 'Blocked from Likes inbox',
      );
      setBlockModalOpen(false);
      setBlockReason('');
      setInspectTarget(null);
      setSafetyTarget(null);
      setReceivedItems((prev) => removeLikeById(prev, target.likeId));
      setReceivedTotalActive((prev) => Math.max(0, prev - 1));
      setActionNotice(
        `${target.displayName} has been blocked. Neither of you will see each other in discovery or messages.`,
      );
    } catch (err: any) {
      if (getErrorStatus(err) === 401) {
        router.push('/login');
        return;
      }
      setBlockModalOpen(false);
      setActionError(err?.message || 'Unable to complete block right now. Please retry.');
    } finally {
      setIsSubmittingBlock(false);
    }
  };

  const handleSubmitReport = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!safetyTarget || isSubmittingReport) return;
    const target = safetyTarget;
    setIsSubmittingReport(true);
    setReportError(null);

    try {
      await api.reportCandidate(
        target.profileId,
        reportCategory,
        reportDescription.trim() || undefined,
      );

      let blockedToo = false;
      if (reportAlsoBlock) {
        try {
          await api.blockCandidate(target.profileId, `Reported: ${reportCategory}`);
          blockedToo = true;
        } catch {
          blockedToo = false;
        }
      }

      setReportModalOpen(false);
      setReportDescription('');
      setReportAlsoBlock(true);
      setInspectTarget(null);
      setSafetyTarget(null);
      setReceivedItems((prev) => removeLikeById(prev, target.likeId));
      setReceivedTotalActive((prev) => Math.max(0, prev - 1));
      setActionNotice(
        blockedToo
          ? 'Safety report submitted and member blocked immediately.'
          : 'Safety report submitted confidentially for moderation review.',
      );
    } catch (err: any) {
      if (getErrorStatus(err) === 401) {
        router.push('/login');
        return;
      }
      setReportError(err?.message || 'Unable to submit report right now. Please retry.');
    } finally {
      setIsSubmittingReport(false);
    }
  };

  const inspectCandidateProfile: DiscoveryCandidate | null =
    inspectTarget?.source === 'received'
      ? inspectTarget.item.profile
      : inspectTarget?.source === 'sent' && inspectTarget.item.profile.profileId
        ? ({
            profileId: inspectTarget.item.profile.profileId,
            displayName: inspectTarget.item.profile.displayName,
            age: inspectTarget.item.profile.age,
            ageVisible: inspectTarget.item.profile.ageVisible,
            programmeFamily: inspectTarget.item.profile.programmeFamily as any,
            currentTerm: inspectTarget.item.profile.currentTerm ?? undefined,
            locationCity: inspectTarget.item.profile.locationCity ?? undefined,
            locationState: inspectTarget.item.profile.locationState ?? undefined,
            intention: inspectTarget.item.profile.intention ?? undefined,
            bio: inspectTarget.item.profile.bio ?? '',
            photos: inspectTarget.item.profile.photos,
            interests: inspectTarget.item.profile.interests,
            promptAnswers: inspectTarget.item.profile.promptAnswers,
            isVerified: inspectTarget.item.profile.isVerified,
          } satisfies DiscoveryCandidate)
        : null;

  return (
    <div className="relative min-h-[calc(100vh-68px)] bg-[#070B16] text-[#F1F5FB] overflow-x-clip font-ui">
      {/* Restrained Pixel Signal Ambient Backdrop Over Header Only */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-[220px] overflow-hidden"
      >
        <PixelSignalField
          variant="member"
          intensity="low"
          pixelScale="medium"
          pinkAccent="none"
          motion="static"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-transparent via-[#070B16]/50 to-[#070B16]" />
      </div>

      <div className="relative z-10 ps-container-shell max-w-[920px] pt-5 pb-28 sm:pt-7 md:pb-12 flex flex-col gap-5">
        <PageHeader
          theme="pixel-signal"
          contextLabel="Private mutual consent"
          accent="rose"
          title="Likes"
          description="Incoming interest stays clear and unblurred. Decisions only become visible when both of you match."
        />

        {/* Accessible Tabs (Counts shown only when > 0 to avoid noisy zero repetition) */}
        <Tabs
          theme="pixel-signal"
          idPrefix="likes"
          ariaLabel="Likes views"
          activeTab={activeTab}
          onChange={handleTabChange}
          tabs={[
            {
              id: 'received',
              label: 'Received Likes',
              badge: receivedTotalActive > 0 ? receivedTotalActive : undefined,
              icon: <InboxIcon size={15} aria-hidden="true" />,
              panelId: 'likes-panel-received',
            },
            {
              id: 'sent',
              label: 'Sent Likes',
              badge: sentTotalActive > 0 ? sentTotalActive : undefined,
              icon: <SendIcon size={15} aria-hidden="true" />,
              panelId: 'likes-panel-sent',
            },
          ]}
        />

        {/* Polite Global Status Notice */}
        {actionNotice && (
          <div
            role="status"
            aria-live="polite"
            data-testid="likes-status-notice"
            className="px-4 py-3 rounded-[8px] bg-[#0D172A] border border-[#2B4266] text-sm text-[#B6C3D6] flex items-center justify-between gap-3"
          >
            <span>{actionNotice}</span>
            <button
              type="button"
              onClick={() => setActionNotice(null)}
              className="text-xs font-medium text-[#8797B0] hover:text-[#F1F5FB] px-2.5 py-1.5 rounded-[4px] ps-focus-ring"
            >
              Dismiss
            </button>
          </div>
        )}

        {actionError && (
          <div
            role="alert"
            data-testid="likes-action-error"
            className="px-4 py-3 rounded-[8px] bg-[#34161D] border border-[#F07878]/45 text-sm text-[#F07878] flex items-center justify-between gap-3"
          >
            <span>{actionError}</span>
            <button
              type="button"
              onClick={() => setActionError(null)}
              className="text-xs font-medium text-[#F07878] hover:underline px-2.5 py-1.5 ps-focus-ring rounded-[4px]"
            >
              Dismiss
            </button>
          </div>
        )}

        {/* PANEL 1: RECEIVED LIKES */}
        {activeTab === 'received' && (
          <section
            id="likes-panel-received"
            role="tabpanel"
            aria-labelledby="likes-tab-received"
            data-testid="received-likes-panel"
            className="flex flex-col gap-4"
          >
            {receivedLoading ? (
              <div
                data-testid="received-likes-loading"
                className="rounded-[12px] border border-[#2B4266] bg-[#0D172A] divide-y divide-[#2B4266]"
              >
                <div className="px-5 py-3 flex items-center justify-between">
                  <PixelLoadingIdentity motion="subtle" label="Loading incoming likes" />
                  <span className="text-xs text-[#8797B0]">Loading received likes...</span>
                </div>
                {[1, 2, 3].map((slot) => (
                  <div key={slot} className="p-5 flex items-center gap-4">
                    <Skeleton theme="pixel-signal" width="80px" height="96px" rounded="control" className="shrink-0" />
                    <div className="flex-1 flex flex-col gap-2">
                      <Skeleton theme="pixel-signal" width="38%" height="20px" />
                      <Skeleton theme="pixel-signal" width="68%" height="14px" />
                      <Skeleton theme="pixel-signal" width="52%" height="14px" />
                    </div>
                  </div>
                ))}
              </div>
            ) : receivedError ? (
              <EmptyState
                theme="pixel-signal"
                title="Unable to load received likes"
                description={receivedError}
                actionLabel="Retry"
                onAction={() => loadReceivedLikes(true)}
                icon={<InboxIcon size={22} />}
              />
            ) : receivedViewerState === 'paused' ? (
              <IntervalEmptyComposition
                theme="pixel-signal"
                variant="paused"
                eyebrow="Visibility paused"
                title="Your discovery visibility is paused."
                description="While paused, incoming interest waits quietly. You can still review or withdraw outgoing likes in Sent Likes."
                primaryAction={{
                  label: isResuming ? 'Resuming...' : 'Resume Discovery',
                  onClick: handleResumeDiscovery,
                  isLoading: isResuming,
                  variant: 'primary',
                }}
                secondaryAction={{
                  label: 'View Sent Likes',
                  onClick: () => handleTabChange('sent'),
                  variant: 'secondary',
                }}
                facts={[
                  { label: 'Incoming feed', value: 'Paused until resumed' },
                  { label: 'Decisions', value: 'Always private' },
                ]}
              />
            ) : receivedItems.length === 0 ? (
              <IntervalEmptyComposition
                theme="pixel-signal"
                variant="likes"
                studyPreset="no-incoming-likes"
                testId="received-likes-empty"
                eyebrow="Incoming queue"
                title="No incoming likes yet."
                description="Your private interest queue will appear here. Verified profiles are always shown clearly without blurring."
                primaryAction={{
                  label: 'Browse Discover',
                  onClick: () => router.push('/discover'),
                  variant: 'primary',
                }}
              />
            ) : (
              <>
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#8797B0] px-0.5">
                  <span>
                    Showing {receivedItems.length} of {receivedTotalActive} incoming{' '}
                    {receivedTotalActive === 1 ? 'like' : 'likes'}
                  </span>
                  <span>Passes remain strictly private</span>
                </div>

                <div className="rounded-[12px] border border-[#2B4266] bg-[#0D172A] overflow-hidden">
                  {receivedItems.map((item) => (
                    <ReceivedLikeRow
                      key={item.likeId}
                      item={item}
                      busyAction={inFlightByLikeId[item.likeId]}
                      brokenPhotoIds={brokenPhotoIds}
                      onPhotoError={(photoId) =>
                        setBrokenPhotoIds((prev) => ({ ...prev, [photoId]: true }))
                      }
                      onInspect={handleOpenReceivedProfile}
                      onPass={handlePassReceived}
                      onLikeBack={handleLikeBack}
                      onReport={(targetItem) => {
                        setSafetyTarget({
                          likeId: targetItem.likeId,
                          profileId: targetItem.profileId,
                          displayName: targetItem.profile.displayName,
                        });
                        setReportError(null);
                        setReportModalOpen(true);
                      }}
                      onBlock={(targetItem) => {
                        setSafetyTarget({
                          likeId: targetItem.likeId,
                          profileId: targetItem.profileId,
                          displayName: targetItem.profile.displayName,
                        });
                        setBlockModalOpen(true);
                      }}
                    />
                  ))}
                </div>

                {receivedHasMore && (
                  <div className="flex justify-center pt-1">
                    <Button
                      theme="pixel-signal"
                      variant="secondary"
                      size="md"
                      onClick={loadMoreReceivedLikes}
                      isLoading={receivedLoadingMore}
                      data-testid="load-more-received-btn"
                    >
                      Load More Received Likes
                    </Button>
                  </div>
                )}
              </>
            )}
          </section>
        )}

        {/* PANEL 2: SENT LIKES */}
        {activeTab === 'sent' && (
          <section
            id="likes-panel-sent"
            role="tabpanel"
            aria-labelledby="likes-tab-sent"
            data-testid="sent-likes-panel"
            className="flex flex-col gap-4"
          >
            {sentViewerState === 'paused' && !sentLoading && (
              <div className="px-4 py-3 rounded-[8px] border border-[#2B4266] bg-[#0D172A] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <p className="text-sm text-[#B6C3D6]">
                  <span className="font-medium text-[#F1F5FB]">Discovery is paused.</span> You can
                  still review or withdraw pending outgoing likes below.
                </p>
                <Button
                  theme="pixel-signal"
                  variant="secondary"
                  size="sm"
                  onClick={handleResumeDiscovery}
                  isLoading={isResuming}
                >
                  Resume Discovery
                </Button>
              </div>
            )}

            {sentLoading ? (
              <div
                data-testid="sent-likes-loading"
                className="rounded-[12px] border border-[#2B4266] bg-[#0D172A] divide-y divide-[#2B4266]"
              >
                <div className="px-5 py-3 flex items-center justify-between">
                  <PixelLoadingIdentity motion="subtle" label="Loading sent likes" />
                  <span className="text-xs text-[#8797B0]">Loading sent likes...</span>
                </div>
                {[1, 2, 3].map((slot) => (
                  <div key={slot} className="p-5 flex items-center gap-4">
                    <Skeleton theme="pixel-signal" width="72px" height="84px" rounded="control" className="shrink-0" />
                    <div className="flex-1 flex flex-col gap-2">
                      <Skeleton theme="pixel-signal" width="40%" height="18px" />
                      <Skeleton theme="pixel-signal" width="66%" height="14px" />
                    </div>
                  </div>
                ))}
              </div>
            ) : sentError ? (
              <EmptyState
                theme="pixel-signal"
                title="Unable to load sent likes"
                description={sentError}
                actionLabel="Retry"
                onAction={() => loadSentLikes(true)}
                icon={<SendIcon size={22} />}
              />
            ) : sentItems.length === 0 ? (
              <IntervalEmptyComposition
                theme="pixel-signal"
                variant="likes"
                studyPreset="no-sent-likes"
                testId="sent-likes-empty"
                eyebrow="Sent interest"
                title="No pending likes."
                description="Profiles you like will appear here while awaiting a response. Withdrawing cancels pending interest quietly without alerting anyone."
                primaryAction={{
                  label: 'Browse Discover',
                  onClick: () => router.push('/discover'),
                  variant: 'primary',
                }}
              />
            ) : (
              <>
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#8797B0] px-0.5">
                  <span>
                    {sentTotalActive} active pending {sentTotalActive === 1 ? 'like' : 'likes'}
                  </span>
                  <span>Withdrawing cancels pending interest quietly</span>
                </div>

                <div className="rounded-[12px] border border-[#2B4266] bg-[#0D172A] overflow-hidden">
                  {sentItems.map((item) => (
                    <SentLikeRow
                      key={item.likeId}
                      item={item}
                      busyAction={inFlightByLikeId[item.likeId]}
                      brokenPhotoIds={brokenPhotoIds}
                      onPhotoError={(photoId) =>
                        setBrokenPhotoIds((prev) => ({ ...prev, [photoId]: true }))
                      }
                      onInspect={handleOpenSentProfile}
                      onRequestWithdraw={setWithdrawTarget}
                    />
                  ))}
                </div>

                {sentHasMore && (
                  <div className="flex justify-center pt-1">
                    <Button
                      theme="pixel-signal"
                      variant="secondary"
                      size="md"
                      onClick={loadMoreSentLikes}
                      isLoading={sentLoadingMore}
                      data-testid="load-more-sent-btn"
                    >
                      Load More Sent Likes
                    </Button>
                  </div>
                )}
              </>
            )}
          </section>
        )}
      </div>

      {/* Shared Full Profile Inspection Modal */}
      {inspectTarget && inspectCandidateProfile && (
        <CandidateProfileModal
          isOpen={Boolean(inspectTarget)}
          candidate={inspectCandidateProfile}
          description={
            inspectTarget.source === 'received'
              ? `Liked your profile ${formatLikesDateLabel(inspectTarget.item.likedAt)}`
              : `Interest sent ${formatLikesDateLabel(inspectTarget.item.sentAt)}`
          }
          photoIndex={inspectPhotoIndex}
          brokenPhotoIds={brokenPhotoIds}
          refreshing={inspectRefreshing}
          testId="likes-full-profile-modal"
          onClose={() => setInspectTarget(null)}
          onSelectPhoto={setInspectPhotoIndex}
          onPhotoError={(photoId) => setBrokenPhotoIds((prev) => ({ ...prev, [photoId]: true }))}
          footer={
            inspectTarget.source === 'received' ? (
              <div className="w-full flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3 text-xs">
                  <button
                    type="button"
                    onClick={() => {
                      const target = inspectTarget.item;
                      setInspectTarget(null);
                      setSafetyTarget({
                        likeId: target.likeId,
                        profileId: target.profileId,
                        displayName: target.profile.displayName,
                      });
                      setReportError(null);
                      setReportModalOpen(true);
                    }}
                    className="min-h-[36px] px-2 inline-flex items-center gap-1.5 text-[#8797B0] hover:text-[#E6BC69] ps-focus-ring rounded-[6px]"
                  >
                    <FlagIcon size={13} aria-hidden="true" />
                    <span>Report</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const target = inspectTarget.item;
                      setInspectTarget(null);
                      setSafetyTarget({
                        likeId: target.likeId,
                        profileId: target.profileId,
                        displayName: target.profile.displayName,
                      });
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
                    onClick={() => handlePassReceived(inspectTarget.item)}
                    isLoading={inFlightByLikeId[inspectTarget.item.likeId] === 'pass'}
                    disabled={Boolean(inFlightByLikeId[inspectTarget.item.likeId])}
                    leftIcon={<XIcon size={15} aria-hidden="true" />}
                  >
                    Pass
                  </Button>
                  <Button
                    theme="pixel-signal"
                    variant="warm"
                    size="sm"
                    onClick={() => handleLikeBack(inspectTarget.item)}
                    isLoading={inFlightByLikeId[inspectTarget.item.likeId] === 'like_back'}
                    disabled={Boolean(inFlightByLikeId[inspectTarget.item.likeId])}
                    leftIcon={<HeartIcon size={15} color="#EB37A8" fill="#EB37A8" aria-hidden="true" />}
                  >
                    Like Back
                  </Button>
                </div>
              </div>
            ) : (
              <div className="w-full flex items-center justify-end gap-2.5">
                {inspectTarget.item.canWithdraw && (
                  <Button
                    theme="pixel-signal"
                    variant="secondary"
                    size="sm"
                    onClick={() => {
                      const item = inspectTarget.item;
                      setInspectTarget(null);
                      setWithdrawTarget(item);
                    }}
                    className="hover:!border-[#E6BC69]/60 hover:!text-[#E6BC69]"
                  >
                    Withdraw Like
                  </Button>
                )}
                <Button
                  theme="pixel-signal"
                  variant="primary"
                  size="sm"
                  onClick={() => setInspectTarget(null)}
                >
                  Close
                </Button>
              </div>
            )
          }
        />
      )}

      {/* Withdraw Confirmation Dialog */}
      {withdrawTarget && (
        <Dialog
          theme="pixel-signal"
          isOpen={Boolean(withdrawTarget)}
          onClose={() => setWithdrawTarget(null)}
          title={
            withdrawTarget.availability === 'unavailable'
              ? 'Withdraw pending like?'
              : `Withdraw like to ${withdrawTarget.profile.displayName}?`
          }
          description="Only pending outgoing likes can be withdrawn before a mutual match forms."
          maxWidth="sm"
          footer={
            <>
              <Button
                theme="pixel-signal"
                variant="secondary"
                size="sm"
                onClick={() => setWithdrawTarget(null)}
                disabled={Boolean(inFlightByLikeId[withdrawTarget.likeId])}
              >
                Keep Like
              </Button>
              <Button
                theme="pixel-signal"
                variant="destructive"
                size="sm"
                onClick={handleConfirmWithdraw}
                isLoading={inFlightByLikeId[withdrawTarget.likeId] === 'withdraw'}
                data-testid="confirm-withdraw-btn"
              >
                Withdraw Like
              </Button>
            </>
          }
        >
          <p className="text-sm text-[#B6C3D6] leading-relaxed">
            No notification will be sent. Retracting prevents an unexpected match if they have not
            responded yet.
          </p>
        </Dialog>
      )}

      {/* Mutual Match Signature Moment */}
      <MutualMatchDialog
        theme="pixel-signal"
        matchResult={matchResult}
        modalTestId="likes-mutual-match-modal"
        openChatTestId="likes-match-open-chat-btn"
        keepButtonLabel="Keep Reviewing"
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
      {safetyTarget && (
        <BlockCandidateDialog
          isOpen={blockModalOpen}
          displayName={safetyTarget.displayName}
          blockReason={blockReason}
          isSubmitting={isSubmittingBlock}
          confirmTestId="likes-confirm-block-btn"
          onReasonChange={setBlockReason}
          onClose={() => setBlockModalOpen(false)}
          onConfirm={handleConfirmBlock}
        />
      )}

      {safetyTarget && (
        <ReportCandidateDialog
          isOpen={reportModalOpen}
          displayName={safetyTarget.displayName}
          category={reportCategory}
          description={reportDescription}
          alsoBlock={reportAlsoBlock}
          isSubmitting={isSubmittingReport}
          error={reportError}
          radioGroupName="likesReportCategory"
          onCategoryChange={setReportCategory}
          onDescriptionChange={setReportDescription}
          onAlsoBlockChange={setReportAlsoBlock}
          onClose={() => setReportModalOpen(false)}
          onSubmit={handleSubmitReport}
        />
      )}
    </div>
  );
}
