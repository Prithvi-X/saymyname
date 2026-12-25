import { apiRequest } from './api-client';
import type { PortraitPhoto } from '@/components/ui';

export interface ProfilePrompt {
  id?: string;
  question: string;
  answer: string;
}

export interface DiscoverCandidate {
  profileId: string;
  displayName: string;
  age?: number | null;
  programmeFamily?: string | null;
  termOrYear?: string | null;
  locationCity?: string | null;
  locationState?: string | null;
  intention?: string | null;
  bio?: string | null;
  gender?: string | null;
  pronouns?: string | null;
  interests: string[];
  sharedInterestsCount?: number;
  prompts: ProfilePrompt[];
  photos: PortraitPhoto[];
}

export interface CandidatesFeedResponse {
  candidates: DiscoverCandidate[];
  nextCursor?: string | null;
  state?: string | null;
}

export interface LikeResponse {
  isMutualMatch?: boolean;
  matchId?: string | null;
  conversationId?: string | null;
}

export interface ReceivedLikeItem {
  likeId: string;
  profileId: string;
  displayName: string;
  age?: number | null;
  programmeFamily?: string | null;
  primaryPhotoUrl?: string | null;
  createdAt?: string;
  profile: DiscoverCandidate;
}

export interface MatchSummary {
  matchId: string;
  conversationId?: string | null;
  matchedAt?: string;
  peer: DiscoverCandidate;
}

export interface ConversationSummary {
  conversationId: string;
  matchId: string;
  peerProfileId?: string | null;
  peerDisplayName: string;
  peerPrimaryPhotoUrl?: string | null;
  peerCity?: string | null;
  peerState?: string | null;
  peerProfile?: DiscoverCandidate;
  lastMessagePreview?: string | null;
  lastMessageAt?: string | null;
  unreadCount: number;
  latestSequenceNo?: number;
}

export interface ChatMessage {
  id: string;
  conversationId: string;
  senderAccountId: string;
  sequenceNo?: number;
  isOwn?: boolean;
  bodyText: string;
  createdAt: string;
  messageType?: string;
  mediaId?: string | null;
  durationSeconds?: number | null;
  clientAssignedUuid?: string | null;
  pending?: boolean;
  failed?: boolean;
}

function normalizeMessageRecord(
  rec: Record<string, unknown>,
  fallbackConversationId: string,
  fallbackIsOwn?: boolean,
  fallbackBodyText = '',
): ChatMessage {
  return {
    id: String(rec.id || rec.messageId || ''),
    conversationId: String(rec.conversationId || fallbackConversationId),
    senderAccountId: String(rec.senderAccountId || rec.senderId || ''),
    sequenceNo: typeof rec.sequenceNo === 'number' ? rec.sequenceNo : undefined,
    isOwn: typeof rec.isOwn === 'boolean' ? rec.isOwn : fallbackIsOwn,
    bodyText:
      typeof rec.bodyText === 'string'
        ? rec.bodyText
        : typeof rec.body === 'string'
          ? rec.body
          : fallbackBodyText,
    createdAt: String(rec.createdAt || new Date().toISOString()),
    messageType: typeof rec.messageType === 'string' ? rec.messageType : 'text',
    mediaId: typeof rec.mediaId === 'string' ? rec.mediaId : null,
    durationSeconds:
      typeof rec.durationSeconds === 'number' ? rec.durationSeconds : null,
    clientAssignedUuid:
      typeof rec.clientAssignedUuid === 'string' ? rec.clientAssignedUuid : null,
  };
}

function normalizePhotos(raw: Record<string, unknown>): PortraitPhoto[] {
  const photos = raw.photos;
  if (Array.isArray(photos)) {
    return photos
      .map((p, idx) => {
        if (typeof p === 'string') return { id: String(idx), url: p };
        const rec = (p ?? {}) as Record<string, unknown>;
        const url = String(rec.photoUrl || rec.signedUrl || rec.url || rec.previewUrl || '');
        if (!url) return null;
        return { id: String(rec.id || idx), url };
      })
      .filter((x): x is PortraitPhoto => Boolean(x));
  }
  const fallback = String(raw.primaryPhotoUrl || '');
  return fallback ? [{ id: 'primary', url: fallback }] : [];
}

function normalizePrompts(raw: Record<string, unknown>): ProfilePrompt[] {
  const list = raw.prompts ?? raw.promptAnswers;
  if (!Array.isArray(list)) return [];
  const results: ProfilePrompt[] = [];
  for (const item of list) {
    const rec = (item ?? {}) as Record<string, unknown>;
    const question = String(rec.question || rec.promptText || rec.promptKey || '');
    const answer = String(rec.answer || rec.answerText || '');
    if (!answer) continue;
    results.push({ id: rec.id ? String(rec.id) : undefined, question, answer });
  }
  return results;
}

function normalizeCandidate(raw: Record<string, unknown>): DiscoverCandidate {
  const interestsRaw = raw.interests;
  const interests = Array.isArray(interestsRaw)
    ? interestsRaw
        .map((i) => {
          if (typeof i === 'string') return i;
          const rec = (i ?? {}) as Record<string, unknown>;
          return String(rec.label || rec.name || rec.interest || '');
        })
        .filter(Boolean)
    : [];

  return {
    profileId: String(raw.profileId || raw.id || ''),
    displayName: String(raw.displayName || 'Student'),
    age: typeof raw.age === 'number' ? raw.age : typeof raw.calculatedAge === 'number' ? raw.calculatedAge : null,
    programmeFamily: typeof raw.programmeFamily === 'string' ? raw.programmeFamily : null,
    termOrYear: typeof raw.termOrYear === 'string' ? raw.termOrYear : null,
    locationCity: typeof raw.locationCity === 'string' ? raw.locationCity : null,
    locationState: typeof raw.locationState === 'string' ? raw.locationState : null,
    intention: typeof raw.intention === 'string' ? raw.intention : null,
    bio: typeof raw.bio === 'string' ? raw.bio : null,
    gender: typeof raw.gender === 'string' ? raw.gender : null,
    pronouns: typeof raw.pronouns === 'string' ? raw.pronouns : null,
    interests,
    sharedInterestsCount: typeof raw.sharedInterestsCount === 'number' ? raw.sharedInterestsCount : undefined,
    prompts: normalizePrompts(raw),
    photos: normalizePhotos(raw),
  };
}

export async function fetchDiscoverCandidates(cursor?: string | null): Promise<CandidatesFeedResponse> {
  const query = cursor ? `?cursor=${encodeURIComponent(cursor)}` : '';
  const res = await apiRequest<Record<string, unknown>>(`/dating/candidates${query}`);
  const rawList = Array.isArray(res)
    ? res
    : Array.isArray(res?.candidates)
      ? res.candidates
      : [];
  const viewerState = typeof res?.viewerState === 'string' ? res.viewerState : null;
  const reason = typeof res?.reason === 'string' ? res.reason : null;
  return {
    candidates: rawList.map((item) => normalizeCandidate((item ?? {}) as Record<string, unknown>)),
    nextCursor: typeof res?.nextCursor === 'string' ? res.nextCursor : null,
    state:
      reason === 'DISCOVERY_PROFILE_INCOMPLETE' || viewerState === 'profile_incomplete'
        ? 'DISCOVERY_PROFILE_INCOMPLETE'
        : viewerState,
  };
}

export function sendLike(targetProfileId: string): Promise<LikeResponse> {
  return apiRequest<LikeResponse>('/dating/likes', {
    method: 'POST',
    body: { targetProfileId },
  });
}

export function sendPass(targetProfileId: string): Promise<{ success: boolean }> {
  return apiRequest<{ success: boolean }>('/dating/passes', {
    method: 'POST',
    body: { targetProfileId },
  });
}

export async function fetchReceivedLikes(): Promise<ReceivedLikeItem[]> {
  const res = await apiRequest<Record<string, unknown> | Record<string, unknown>[]>(
    '/dating/likes/received',
  );
  const items = Array.isArray(res)
    ? res
    : Array.isArray(res?.items)
      ? (res.items as Record<string, unknown>[])
      : [];
  return items.map((item) => {
    const profileRaw = (item.profile ?? item.senderProfile ?? item) as Record<string, unknown>;
    const normalizedProfile = normalizeCandidate(profileRaw);
    const photos = normalizedProfile.photos;
    return {
      likeId: String(item.likeId || item.id || ''),
      profileId: normalizedProfile.profileId || String(item.fromProfileId || ''),
      displayName: normalizedProfile.displayName || 'Verified Student',
      age: normalizedProfile.age ?? null,
      programmeFamily: normalizedProfile.programmeFamily ?? null,
      primaryPhotoUrl:
        photos[0]?.url ||
        (typeof profileRaw.primaryPhotoUrl === 'string' ? profileRaw.primaryPhotoUrl : null),
      createdAt:
        typeof item.likedAt === 'string'
          ? item.likedAt
          : typeof item.createdAt === 'string'
            ? item.createdAt
            : undefined,
      profile: normalizedProfile,
    };
  });
}

export function likeBackReceived(likeId: string): Promise<LikeResponse> {
  return apiRequest<LikeResponse>(`/dating/likes/received/${encodeURIComponent(likeId)}/like-back`, {
    method: 'POST',
    body: {},
  });
}

export function passReceived(likeId: string): Promise<void> {
  return apiRequest<void>(`/dating/likes/received/${encodeURIComponent(likeId)}/pass`, {
    method: 'POST',
    body: {},
  });
}

export async function fetchMatches(): Promise<MatchSummary[]> {
  const res = await apiRequest<Record<string, unknown>[] | { items?: Record<string, unknown>[] }>(
    '/dating/matches',
  );
  const rawList = Array.isArray(res)
    ? res
    : Array.isArray(res?.items)
      ? res.items
      : [];
  return rawList.map((m) => {
    const peerRaw = (m.peer ?? m.otherProfile ?? m.profile ?? m) as Record<string, unknown>;
    return {
      matchId: String(m.matchId || m.id || ''),
      conversationId: typeof m.conversationId === 'string' ? m.conversationId : null,
      matchedAt: typeof m.matchedAt === 'string' ? m.matchedAt : typeof m.createdAt === 'string' ? m.createdAt : undefined,
      peer: normalizeCandidate(peerRaw),
    };
  });
}

export function unmatchPeer(matchId: string): Promise<void> {
  return apiRequest<void>(`/dating/matches/${encodeURIComponent(matchId)}/unmatch`, {
    method: 'POST',
    body: {},
  });
}

export function blockProfile(targetProfileId: string, reason = 'Member safety action'): Promise<void> {
  return apiRequest<void>('/safety/block', {
    method: 'POST',
    body: { targetProfileId, reason },
  });
}

export function reportProfile(
  targetProfileId: string,
  reportCategory:
    | 'harassment'
    | 'inappropriate_content'
    | 'underage_suspected'
    | 'fake_profile'
    | 'spam'
    | 'offline_safety',
  description?: string,
): Promise<void> {
  return apiRequest<void>('/safety/report', {
    method: 'POST',
    body: { targetProfileId, reportCategory, description },
  });
}

export async function fetchMatchDetail(matchId: string): Promise<DiscoverCandidate | null> {
  try {
    const res = await apiRequest<Record<string, unknown>>(
      `/dating/matches/${encodeURIComponent(matchId)}`,
    );
    const peerRaw = (res?.peer ?? res?.otherProfile ?? res?.profile ?? res) as Record<
      string,
      unknown
    >;
    if (!peerRaw || typeof peerRaw !== 'object') return null;
    return normalizeCandidate(peerRaw);
  } catch {
    return null;
  }
}

export async function fetchConversations(): Promise<ConversationSummary[]> {
  const res = await apiRequest<Record<string, unknown>[]>('/messaging/conversations');
  if (!Array.isArray(res)) return [];
  return res.map((c) => {
    const peer = (c.profile ?? c.peer ?? c.otherProfile ?? {}) as Record<string, unknown>;
    const lastMsg = (c.lastMessage ?? null) as Record<string, unknown> | null;
    const normalizedPeer = normalizeCandidate(peer);
    const photos = normalizedPeer.photos;
    return {
      conversationId: String(c.conversationId || c.id || ''),
      matchId: String(c.matchId || ''),
      peerProfileId:
        normalizedPeer.profileId ||
        (typeof peer.profileId === 'string' ? peer.profileId : null) ||
        (typeof peer.id === 'string' ? peer.id : null),
      peerDisplayName: String(c.peerDisplayName || normalizedPeer.displayName || 'Match'),
      peerPrimaryPhotoUrl:
        (typeof c.peerPrimaryPhotoUrl === 'string' ? c.peerPrimaryPhotoUrl : null) ||
        (typeof peer.photoUrl === 'string' ? peer.photoUrl : null) ||
        photos[0]?.url ||
        null,
      peerCity: normalizedPeer.locationCity ?? null,
      peerState: normalizedPeer.locationState ?? null,
      peerProfile: normalizedPeer,
      lastMessagePreview: (() => {
        const raw =
          (typeof lastMsg?.previewText === 'string' ? lastMsg.previewText : null) ||
          (typeof lastMsg?.bodyText === 'string' ? lastMsg.bodyText : null) ||
          (typeof c.lastMessagePreview === 'string' ? c.lastMessagePreview : null) ||
          (lastMsg?.messageType === 'voice_note' ? 'Voice note' : null);
        if (!raw) return null;
        return lastMsg?.isOwn === true ? `You: ${raw}` : raw;
      })(),
      lastMessageAt: typeof c.lastMessageAt === 'string' ? c.lastMessageAt : null,
      unreadCount: typeof c.unreadCount === 'number' ? c.unreadCount : 0,
      latestSequenceNo: typeof c.latestSequenceNo === 'number' ? c.latestSequenceNo : undefined,
    };
  });
}

export interface ConversationHistoryResponse {
  messages: ChatMessage[];
  nextCursor: string | null;
  hasOlder: boolean;
  latestSequenceNo: number;
  ownLastReadSeq: number;
}

export async function fetchConversationHistory(
  conversationId: string,
  options?: { afterSeq?: number; beforeSeq?: number; limit?: number },
): Promise<ConversationHistoryResponse> {
  const params: string[] = [];
  if (typeof options?.afterSeq === 'number' && options.afterSeq >= 0) {
    params.push(`afterSeq=${encodeURIComponent(String(Math.floor(options.afterSeq)))}`);
  }
  if (typeof options?.beforeSeq === 'number' && options.beforeSeq >= 1) {
    params.push(`beforeSeq=${encodeURIComponent(String(Math.floor(options.beforeSeq)))}`);
  }
  if (typeof options?.limit === 'number' && options.limit >= 1) {
    params.push(`limit=${encodeURIComponent(String(Math.min(50, Math.floor(options.limit))))}`);
  }
  const query = params.length > 0 ? `?${params.join('&')}` : '';
  const res = await apiRequest<Record<string, unknown>>(
    `/messaging/conversations/${encodeURIComponent(conversationId)}/history${query}`,
  );
  const rawList = Array.isArray(res)
    ? res
    : Array.isArray(res?.messages)
      ? res.messages
      : [];
  const messages = rawList.map((m) =>
    normalizeMessageRecord((m ?? {}) as Record<string, unknown>, conversationId),
  );
  return {
    messages,
    nextCursor: typeof res?.nextCursor === 'string' ? res.nextCursor : null,
    hasOlder: Boolean(res?.hasOlder),
    latestSequenceNo: typeof res?.latestSequenceNo === 'number' ? res.latestSequenceNo : 0,
    ownLastReadSeq: typeof res?.ownLastReadSeq === 'number' ? res.ownLastReadSeq : 0,
  };
}

export async function fetchConversationMessages(conversationId: string): Promise<ChatMessage[]> {
  const history = await fetchConversationHistory(conversationId);
  return history.messages;
}

export function markConversationSeen(
  conversationId: string,
  upToSequenceNo: number,
): Promise<unknown> {
  return apiRequest(
    `/messaging/conversations/${encodeURIComponent(conversationId)}/inbox-seen`,
    {
      method: 'POST',
      body: { upToSequenceNo: Math.max(0, upToSequenceNo) },
    },
  );
}

export { normalizeMessageRecord };

export async function sendChatMessage(
  conversationId: string,
  bodyText: string,
  clientAssignedUuid?: string,
): Promise<ChatMessage> {
  const rec = await apiRequest<Record<string, unknown>>(
    `/messaging/conversations/${encodeURIComponent(conversationId)}/messages`,
    {
      method: 'POST',
      ...(clientAssignedUuid ? { headers: { 'Idempotency-Key': clientAssignedUuid } } : {}),
      body: {
        bodyText,
        ...(clientAssignedUuid ? { clientAssignedUuid } : {}),
      },
    },
  );
  // Backend intentionally omits senderAccountId and returns isOwn: true for the sender.
  // Default fallbackIsOwn to true for our own POST /messages response so sent bubbles never flip left.
  return normalizeMessageRecord(rec, conversationId, true, bodyText);
}

export function saveDiscoverySetup(payload: {
  gender: 'WOMAN' | 'MAN' | 'NON_BINARY';
  interestedIn: ('WOMAN' | 'MAN' | 'NON_BINARY')[];
}): Promise<unknown> {
  return Promise.all([
    apiRequest('/profiles/me', {
      method: 'PUT',
      body: { gender: payload.gender },
    }),
    apiRequest('/profiles/me/preferences', {
      method: 'PUT',
      body: { interestedIn: payload.interestedIn },
    }),
  ]);
}
