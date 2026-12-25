import { apiRequest } from './api-client';

export type CallSessionStatus =
  | 'inviting'
  | 'invited'
  | 'ringing'
  | 'accepted'
  | 'connecting'
  | 'active'
  | 'reconnecting'
  | 'rejected'
  | 'declined'
  | 'cancelled'
  | 'busy'
  | 'missed'
  | 'ended'
  | 'failed';

export interface CallSessionRecord {
  id: string;
  conversationId: string;
  callerId: string;
  receiverId: string;
  callStatus: CallSessionStatus;
  livekitRoomId?: string | null;
  startedAt?: string | null;
  expiresAt?: string | null;
  endedAt?: string | null;
  endedReason?: string | null;
  durationSeconds?: number;
}

export interface CallTokenDescriptor {
  callSessionId: string;
  livekitRoomId: string;
  token: string;
  callStatus: CallSessionStatus;
  livekitUrl: string;
  expiresAt?: string;
  participantIdentity?: string;
}

export function isNonTerminalCallStatus(status?: string | null): boolean {
  const s = (status || '').toLowerCase();
  return (
    s === 'inviting' ||
    s === 'invited' ||
    s === 'ringing' ||
    s === 'accepted' ||
    s === 'connecting' ||
    s === 'active' ||
    s === 'reconnecting'
  );
}

export function isJoinableCallStatus(status?: string | null): boolean {
  const s = (status || '').toLowerCase();
  return s === 'accepted' || s === 'connecting' || s === 'active' || s === 'reconnecting';
}

export function isTerminalCallStatus(status?: string | null): boolean {
  const s = (status || '').toLowerCase();
  return (
    s === 'rejected' ||
    s === 'declined' ||
    s === 'cancelled' ||
    s === 'busy' ||
    s === 'missed' ||
    s === 'ended' ||
    s === 'failed'
  );
}

export async function inviteAudioCall(conversationId: string): Promise<{
  callSession: CallSessionRecord;
  expiresAt: string;
}> {
  const res = await apiRequest<{
    callSession?: CallSessionRecord;
    expiresAt?: string;
    callId?: string;
    session?: CallSessionRecord;
  }>('/calling/invite', {
    method: 'POST',
    body: { conversationId },
  });

  const session = res.callSession ?? res.session;
  if (!session?.id) {
    throw new Error('Could not start call session.');
  }

  return {
    callSession: session,
    expiresAt: res.expiresAt || session.expiresAt || '',
  };
}

export async function getActiveConversationCall(
  conversationId: string,
): Promise<CallSessionRecord | null> {
  try {
    const res = await apiRequest<{ activeCall?: CallSessionRecord | null } | CallSessionRecord | null>(
      `/calling/conversations/${encodeURIComponent(conversationId)}/active`,
    );
    if (!res) return null;
    if ('activeCall' in res) {
      return res.activeCall ?? null;
    }
    if ('id' in res && typeof res.id === 'string') {
      return res as CallSessionRecord;
    }
    return null;
  } catch {
    return null;
  }
}

export async function getPendingIncomingCalls(): Promise<CallSessionRecord[]> {
  try {
    const res = await apiRequest<{ calls?: CallSessionRecord[] }>('/calling/incoming');
    return Array.isArray(res?.calls) ? res.calls : [];
  } catch {
    return [];
  }
}

export async function getConversationCallHistory(
  conversationId: string,
): Promise<CallSessionRecord[]> {
  try {
    const res = await apiRequest<{ calls?: CallSessionRecord[] }>(
      `/calling/conversations/${encodeURIComponent(conversationId)}/history`,
    );
    return Array.isArray(res?.calls) ? res.calls : [];
  } catch {
    return [];
  }
}

export function getCallSession(callId: string): Promise<CallSessionRecord> {
  return apiRequest<CallSessionRecord>(`/calling/${encodeURIComponent(callId)}`);
}

export function respondToAudioCall(
  callId: string,
  action: 'accept' | 'decline' | 'busy' | 'cancel',
): Promise<{
  callSessionId: string;
  livekitRoomId?: string;
  token: string;
  callStatus: CallSessionStatus;
  livekitUrl?: string;
}> {
  return apiRequest(`/calling/${encodeURIComponent(callId)}/respond`, {
    method: 'POST',
    body: { action },
  });
}

export function issueCallJoinToken(callId: string): Promise<CallTokenDescriptor> {
  return apiRequest<CallTokenDescriptor>(
    `/calling/${encodeURIComponent(callId)}/token`,
    {
      method: 'POST',
      body: {},
    },
  );
}

export function transitionCallState(
  callId: string,
  state: 'ringing' | 'connecting' | 'active' | 'reconnecting',
): Promise<unknown> {
  return apiRequest(`/calling/${encodeURIComponent(callId)}/state`, {
    method: 'POST',
    body: { state },
  }).catch(() => undefined);
}

export function endAudioCall(callId: string): Promise<unknown> {
  return apiRequest(`/calling/${encodeURIComponent(callId)}/end`, {
    method: 'POST',
    body: {},
  }).catch(() => undefined);
}
