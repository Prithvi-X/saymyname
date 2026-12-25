export interface PushNavigationTarget {
  pathname:
    | '/(tabs)/chats/[conversationId]'
    | '/(tabs)/chats'
    | '/(tabs)/likes'
    | '/together/[relationshipId]';
  params?: Record<string, string>;
}

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const MAX_PEER_NAME_LEN = 80;
const MAX_HANDLED_RESPONSES = 64;

let activeConversationId: string | null = null;
const handledResponseIds = new Set<string>();

export function setActiveConversationId(conversationId: string | null): void {
  activeConversationId = conversationId ? conversationId.trim() : null;
}

export function getActiveConversationId(): string | null {
  return activeConversationId;
}

/**
 * Suppresses redundant foreground banners when the user is already viewing
 * the exact conversation referenced by the incoming notification.
 */
export function shouldSuppressForegroundNotification(
  data: Record<string, unknown> | undefined | null,
): boolean {
  if (!activeConversationId || !data || typeof data !== 'object') return false;
  const incomingConvId =
    typeof data.conversationId === 'string' ? data.conversationId.trim() : '';
  return incomingConvId !== '' && incomingConvId === activeConversationId;
}

/**
 * Ensures cold-start or duplicate notification taps are processed at most once.
 */
export function markNotificationResponseHandled(responseId: string | undefined | null): boolean {
  if (!responseId || typeof responseId !== 'string') return true;
  if (handledResponseIds.has(responseId)) return false;
  if (handledResponseIds.size >= MAX_HANDLED_RESPONSES) {
    handledResponseIds.clear();
  }
  handledResponseIds.add(responseId);
  return true;
}

export function resetNotificationRoutingStateForTests(): void {
  activeConversationId = null;
  handledResponseIds.clear();
}

function isSafeHttpsUrl(value: unknown): value is string {
  if (typeof value !== 'string') return false;
  const trimmed = value.trim();
  if (!trimmed.startsWith('https://')) return false;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' && parsed.hostname.length > 0;
  } catch {
    return false;
  }
}

/**
 * Maps notification `data` payload into a strictly validated, allowlisted Expo Router target.
 * Rejects malformed IDs, non-HTTPS image URLs, and arbitrary redirect paths/schemes.
 */
export function resolveNotificationTarget(
  data: Record<string, unknown> | undefined | null,
): PushNavigationTarget | null {
  if (!data || typeof data !== 'object') return null;

  const conversationId =
    typeof data.conversationId === 'string' ? data.conversationId.trim() : '';
  if (conversationId && UUID_RE.test(conversationId)) {
    const params: Record<string, string> = { conversationId };
    if (typeof data.peerName === 'string') {
      const cleaned = data.peerName.trim().slice(0, MAX_PEER_NAME_LEN);
      if (cleaned) params.peerName = cleaned;
    }
    if (isSafeHttpsUrl(data.peerPhoto)) {
      params.peerPhoto = data.peerPhoto.trim();
    }
    if (typeof data.matchId === 'string' && UUID_RE.test(data.matchId.trim())) {
      params.matchId = data.matchId.trim();
    }
    if (typeof data.profileId === 'string' && UUID_RE.test(data.profileId.trim())) {
      params.profileId = data.profileId.trim();
    }
    return { pathname: '/(tabs)/chats/[conversationId]', params };
  }

  const relationshipId =
    typeof data.relationshipId === 'string' ? data.relationshipId.trim() : '';
  if (relationshipId && UUID_RE.test(relationshipId)) {
    return { pathname: '/together/[relationshipId]', params: { relationshipId } };
  }

  const type = typeof data.type === 'string' ? data.type.toLowerCase() : '';
  if (type === 'new_like' || type.includes('like')) {
    return { pathname: '/(tabs)/likes' };
  }
  if (
    type === 'new_match' ||
    type === 'new_message' ||
    type === 'call_invite' ||
    type === 'game_invite' ||
    type === 'virtual_date' ||
    type.includes('match') ||
    type.includes('message') ||
    type.includes('call')
  ) {
    return { pathname: '/(tabs)/chats' };
  }

  return null;
}
