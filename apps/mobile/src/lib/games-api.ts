import { apiRequest } from './api-client';

export type PlayGameType = 'tic_tac_toe' | 'connect_four' | 'dots_and_boxes';

export interface PlayCatalogEntry {
  gameType: PlayGameType;
  title: string;
  description: string;
  playerCount: number;
  estimatedMinutes: number;
  available: boolean;
}

export interface PlayCatalogResponse {
  games: PlayCatalogEntry[];
  features: {
    directChallenge: boolean;
    quickMatch: boolean;
  };
}

export interface PlaySessionRecord {
  id: string;
  conversationId: string;
  originConversationId?: string | null;
  gameType: PlayGameType;
  sessionStatus: string;
  currentTurnAccountId?: string | null;
  stateVersion: number;
  currentState?: {
    gameType?: PlayGameType;
    board?: (string | null)[] | (1 | 2 | null)[][];
    marks?: Record<string, 'X' | 'O'>;
    discs?: Record<string, 1 | 2>;
    boxRows?: number;
    boxCols?: number;
    edges?: Record<string, string>;
    boxes?: Record<string, string>;
    scores?: Record<string, number>;
    players?: [string, string];
    status?: 'in_progress' | 'won' | 'draw';
    winnerAccountId?: string | null;
  } | null;
  result?: string | null;
  winnerAccountId?: string | null;
  startedAt?: string | null;
  completedAt?: string | null;
  createdAt?: string | null;
  members?: { accountId: string; score: number }[];
}

export interface PlayInvitationRecord {
  id: string;
  inviterAccountId: string;
  inviteeAccountId: string;
  gameType: PlayGameType;
  conversationId?: string | null;
  status: string;
  gameSessionId?: string | null;
  expiresAt: string;
  createdAt: string;
}

export interface PlaySessionsListResponse {
  activeSessions: PlaySessionRecord[];
  recentSessions: PlaySessionRecord[];
  pendingInvitations: PlayInvitationRecord[];
}

export function fetchPlayCatalog(): Promise<PlayCatalogResponse> {
  return apiRequest<PlayCatalogResponse>('/games/catalog');
}

export function fetchMyPlaySessions(): Promise<PlaySessionsListResponse> {
  return apiRequest<PlaySessionsListResponse>('/games/sessions');
}

export function createPlayInvitation(
  conversationId: string,
  gameType: PlayGameType,
): Promise<PlayInvitationRecord> {
  return apiRequest<PlayInvitationRecord>('/games/invitations', {
    method: 'POST',
    body: { conversationId, gameType },
  });
}

export function respondPlayInvitation(
  invitationId: string,
  action: 'accept' | 'decline' | 'cancel',
): Promise<{ invitation: PlayInvitationRecord; session: PlaySessionRecord | null }> {
  return apiRequest(`/games/invitations/${encodeURIComponent(invitationId)}/respond`, {
    method: 'POST',
    body: { action },
  });
}

export function fetchPlaySession(
  sessionId: string,
  afterSeq?: number,
): Promise<{ session: PlaySessionRecord; missedMoves: unknown[] }> {
  const q = typeof afterSeq === 'number' && afterSeq >= 0 ? `?afterSeq=${afterSeq}` : '';
  return apiRequest(`/games/sessions/${encodeURIComponent(sessionId)}${q}`);
}

export function submitPlayMove(params: {
  sessionId: string;
  clientMoveId: string;
  expectedStateVersion: number;
  move: Record<string, unknown>;
}): Promise<{ session: PlaySessionRecord; duplicate: boolean }> {
  return apiRequest(`/games/sessions/${encodeURIComponent(params.sessionId)}/move`, {
    method: 'POST',
    body: {
      clientMoveId: params.clientMoveId,
      expectedStateVersion: params.expectedStateVersion,
      move: params.move,
    },
  });
}

export function leavePlaySession(sessionId: string): Promise<{ session: PlaySessionRecord }> {
  return apiRequest(`/games/sessions/${encodeURIComponent(sessionId)}/leave`, {
    method: 'POST',
    body: {},
  });
}

export function requestPlayRematch(
  sessionId: string,
  gameType?: PlayGameType,
): Promise<PlayInvitationRecord> {
  return apiRequest(`/games/sessions/${encodeURIComponent(sessionId)}/rematch`, {
    method: 'POST',
    body: gameType ? { gameType } : {},
  });
}
