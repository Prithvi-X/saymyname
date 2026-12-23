import { apiRequest } from './api-client';

export type CallSessionStatus =
  | 'invited'
  | 'ringing'
  | 'accepted'
  | 'connecting'
  | 'active'
  | 'reconnecting'
  | 'declined'
  | 'cancelled'
  | 'busy'
  | 'missed'
  | 'ended'
  | 'failed';

export interface CallSessionRecord {
  id: string;
  conversationId: string;
  callerUserId?: string;
  calleeUserId?: string;
  status: CallSessionStatus;
  roomName?: string | null;
  startedAt?: string | null;
  endedAt?: string | null;
}

export interface CallTokenDescriptor {
  callId: string;
  token: string;
  livekitUrl: string;
  roomName?: string;
}

export function inviteAudioCall(conversationId: string): Promise<{
  callId: string;
  session?: CallSessionRecord;
  status?: CallSessionStatus;
  token?: string;
  livekitUrl?: string;
}> {
  return apiRequest('/calling/invite', {
    method: 'POST',
    body: { conversationId },
  });
}

export function getActiveConversationCall(
  conversationId: string,
): Promise<CallSessionRecord | null> {
  return apiRequest<CallSessionRecord | null>(
    `/calling/conversations/${encodeURIComponent(conversationId)}/active`,
  ).catch(() => null);
}

export function respondToAudioCall(
  callId: string,
  action: 'accept' | 'decline' | 'busy' | 'cancel',
): Promise<{
  callId?: string;
  status?: CallSessionStatus;
  token?: string;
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
