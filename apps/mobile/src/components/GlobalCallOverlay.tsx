import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';
import { usePathname } from 'expo-router';
import { useAuth } from '@/lib/auth-context';
import { getPendingIncomingCalls, type CallSessionRecord } from '@/lib/calling-api';
import { fetchConversations } from '@/lib/dating-api';
import { RealtimeClient } from '@/lib/realtime-client';
import { AudioCallSheet } from '@/components/AudioCallSheet';
import { useToast } from '@/components/ui';

function isFreshIncoming(call: CallSessionRecord | null | undefined, myId?: string | null): boolean {
  if (!call?.id || !myId || call.receiverId !== myId) return false;
  const status = (call.callStatus || '').toLowerCase();
  if (status !== 'inviting' && status !== 'invited' && status !== 'ringing') return false;
  if (call.expiresAt && new Date(call.expiresAt).getTime() <= Date.now()) return false;
  return true;
}

/**
 * Watches for incoming 1:1 audio calls across all authenticated tabs (Discover, Likes, Chats, Profile)
 * so calls ring even when the user is not currently inside that conversation screen.
 */
export function GlobalCallOverlay() {
  const { account, stage } = useAuth();
  const pathname = usePathname();
  const { showToast } = useToast();

  const [incoming, setIncoming] = useState<{
    callId: string;
    conversationId: string;
    status: string;
    peerName: string;
    peerPhoto: string | null;
  } | null>(null);

  const dismissedIdsRef = useRef<Set<string>>(new Set());
  const peerCacheRef = useRef<Map<string, { name: string; photo: string | null }>>(new Map());
  const pathnameRef = useRef(pathname);
  pathnameRef.current = pathname;

  const resolvePeer = useCallback(async (conversationId: string) => {
    const cached = peerCacheRef.current.get(conversationId);
    if (cached) return cached;
    try {
      const list = await fetchConversations();
      for (const c of list) {
        peerCacheRef.current.set(c.conversationId, {
          name: c.peerDisplayName || 'Match',
          photo: c.peerPrimaryPhotoUrl || null,
        });
      }
      return peerCacheRef.current.get(conversationId) || { name: 'Match', photo: null };
    } catch {
      return { name: 'Match', photo: null };
    }
  }, []);

  const checkIncoming = useCallback(async () => {
    if (stage !== 'active' || !account?.id) return;
    const calls = await getPendingIncomingCalls();
    const fresh = calls.find(
      (c) => isFreshIncoming(c, account.id) && !dismissedIdsRef.current.has(c.id),
    );
    if (!fresh) return;

    // Yield to [conversationId].tsx if the user is already inside that exact chat screen
    if (pathnameRef.current.includes(`/chats/${fresh.conversationId}`)) {
      return;
    }

    const peer = await resolvePeer(fresh.conversationId);
    setIncoming((prev) => {
      if (prev?.callId === fresh.id) return prev;
      return {
        callId: fresh.id,
        conversationId: fresh.conversationId,
        status: fresh.callStatus,
        peerName: peer.name,
        peerPhoto: peer.photo,
      };
    });
  }, [account?.id, resolvePeer, stage]);

  useEffect(() => {
    if (stage !== 'active' || !account?.id) return;

    void checkIncoming();
    const interval = setInterval(() => {
      if (AppState.currentState === 'active') {
        void checkIncoming();
      }
    }, 7000);

    const appSub = AppState.addEventListener('change', (nextState) => {
      if (nextState === 'active') {
        void checkIncoming();
      }
    });

    const client = new RealtimeClient();
    const unsub = client.subscribe((msg) => {
      const eventName = msg.event || msg.eventType || '';
      const payload = (msg.data || msg.payload || {}) as Record<string, unknown>;
      if (eventName === 'call.invited') {
        void checkIncoming();
      } else if (
        eventName === 'call.ended' &&
        typeof payload.callSessionId === 'string'
      ) {
        const endedId = payload.callSessionId;
        dismissedIdsRef.current.add(endedId);
        setIncoming((prev) => (prev?.callId === endedId ? null : prev));
      }
    });
    client.start();

    return () => {
      clearInterval(interval);
      appSub.remove();
      unsub();
      client.stop();
    };
  }, [account?.id, checkIncoming, stage]);

  const handleClose = useCallback(
    (reason?: string) => {
      setIncoming((prev) => {
        if (prev?.callId) {
          dismissedIdsRef.current.add(prev.callId);
        }
        return null;
      });
      if (reason) {
        showToast({ message: reason, tone: 'default', durationMs: 1800 });
      }
    },
    [showToast],
  );

  if (!incoming) return null;

  return (
    <AudioCallSheet
      visible
      callId={incoming.callId}
      direction="incoming"
      peerName={incoming.peerName}
      peerPhoto={incoming.peerPhoto}
      initialStatus={incoming.status}
      onClose={handleClose}
    />
  );
}
