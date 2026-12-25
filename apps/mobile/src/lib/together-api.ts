import { apiRequest } from './api-client';

export type TogetherGameKey = 'word_scramble' | 'iitm_trivia' | 'twenty_questions';

export type VirtualDateActivity =
  | 'coffee_chat'
  | 'study_session'
  | 'music_share'
  | 'game_night'
  | 'campus_walk';

export interface TogetherGameSession {
  id: string;
  gameKey: string;
  status: string;
  invitedByAccountId?: string;
  createdAt?: string;
}

export interface TogetherVirtualDate {
  id: string;
  activityType: string;
  scheduledFor: string;
  timezone: string;
  proposalNotes?: string | null;
  status: string;
  proposedByAccountId?: string;
}

export interface RelationshipStatusData {
  status: string;
  relationshipId?: string | null;
  proposedByAccountId?: string | null;
}

export async function listGameSessions(conversationId: string): Promise<TogetherGameSession[]> {
  try {
    const res = await apiRequest<{ sessions?: TogetherGameSession[] } | TogetherGameSession[]>(
      `/together/games/sessions?conversationId=${encodeURIComponent(conversationId)}`,
    );
    if (Array.isArray(res)) return res;
    return Array.isArray(res?.sessions) ? res.sessions : [];
  } catch {
    return [];
  }
}

export function inviteGame(conversationId: string, gameKey: TogetherGameKey): Promise<unknown> {
  return apiRequest('/together/games/invite', {
    method: 'POST',
    body: { conversationId, gameKey },
  });
}

export function respondGame(sessionId: string, action: 'accept' | 'decline'): Promise<unknown> {
  return apiRequest(`/together/games/${encodeURIComponent(sessionId)}/respond`, {
    method: 'POST',
    body: { action },
  });
}

export function endGameSession(sessionId: string): Promise<unknown> {
  return apiRequest(`/together/games/${encodeURIComponent(sessionId)}/end`, {
    method: 'POST',
    body: {},
  });
}

export async function listVirtualDates(conversationId: string): Promise<TogetherVirtualDate[]> {
  try {
    const res = await apiRequest<{ dates?: TogetherVirtualDate[] } | TogetherVirtualDate[]>(
      `/together/virtual-dates?conversationId=${encodeURIComponent(conversationId)}`,
    );
    if (Array.isArray(res)) return res;
    return Array.isArray(res?.dates) ? res.dates : [];
  } catch {
    return [];
  }
}

export function proposeVirtualDate(params: {
  conversationId: string;
  activityType: VirtualDateActivity;
  scheduledFor: string;
  timezone?: string;
  proposalNotes?: string;
}): Promise<unknown> {
  return apiRequest('/together/virtual-dates/propose', {
    method: 'POST',
    body: {
      conversationId: params.conversationId,
      activityType: params.activityType,
      scheduledFor: params.scheduledFor,
      timezone: params.timezone || 'Asia/Kolkata',
      ...(params.proposalNotes?.trim() ? { proposalNotes: params.proposalNotes.trim() } : {}),
    },
  });
}

export function respondVirtualDate(dateId: string, action: 'accept' | 'cancel'): Promise<unknown> {
  return apiRequest(`/together/virtual-dates/${encodeURIComponent(dateId)}/respond`, {
    method: 'POST',
    body: { action },
  });
}

export async function getRelationshipStatus(matchId: string): Promise<RelationshipStatusData> {
  try {
    const res = await apiRequest<Record<string, unknown>>(
      `/together/relationship/${encodeURIComponent(matchId)}/status`,
    );
    return {
      status: String(res.status || res.relationshipStatus || 'none').toLowerCase(),
      relationshipId:
        typeof res.relationshipId === 'string'
          ? res.relationshipId
          : typeof res.id === 'string'
            ? res.id
            : null,
      proposedByAccountId:
        typeof res.proposedByAccountId === 'string' ? res.proposedByAccountId : null,
    };
  } catch {
    return { status: 'none', relationshipId: null, proposedByAccountId: null };
  }
}

export function proposeRelationship(matchId: string): Promise<unknown> {
  return apiRequest('/together/relationship/propose', {
    method: 'POST',
    body: { matchId },
  });
}

export function respondRelationship(
  matchId: string,
  action: 'accept' | 'decline',
): Promise<unknown> {
  return apiRequest('/together/relationship/respond', {
    method: 'POST',
    body: { matchId, action },
  });
}
