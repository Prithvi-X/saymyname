import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { AppState } from 'react-native';
import { useAuth } from './auth-context';
import { fetchConversations, fetchReceivedLikes } from './dating-api';

interface BadgesContextValue {
  likesCount: number;
  unreadChatsCount: number;
  refreshBadges: () => Promise<void>;
}

const BadgesContext = createContext<BadgesContextValue>({
  likesCount: 0,
  unreadChatsCount: 0,
  refreshBadges: async () => undefined,
});

const POLL_INTERVAL_MS = 30000;

/**
 * Keeps bottom-nav badge counts (incoming Likes + unread Chats) fresh while active.
 * Never throws or flashes spinners; pauses automatically in the background.
 */
export function BadgesProvider({ children }: { children: React.ReactNode }) {
  const { stage } = useAuth();
  const [likesCount, setLikesCount] = useState(0);
  const [unreadChatsCount, setUnreadChatsCount] = useState(0);
  const inFlightRef = useRef(false);

  const refreshBadges = useCallback(async () => {
    if (stage !== 'active' || inFlightRef.current) return;
    inFlightRef.current = true;
    try {
      const [likes, convs] = await Promise.all([
        fetchReceivedLikes().catch(() => null),
        fetchConversations().catch(() => null),
      ]);
      if (likes) {
        setLikesCount(likes.length);
      }
      if (convs) {
        const unread = convs.filter((c) => c.unreadCount > 0).length;
        setUnreadChatsCount(unread);
      }
    } finally {
      inFlightRef.current = false;
    }
  }, [stage]);

  useEffect(() => {
    if (stage !== 'active') {
      setLikesCount(0);
      setUnreadChatsCount(0);
      return;
    }

    void refreshBadges();
    const timer = setInterval(() => {
      if (AppState.currentState === 'active') {
        void refreshBadges();
      }
    }, POLL_INTERVAL_MS);
    const appSub = AppState.addEventListener('change', (state) => {
      if (state === 'active') {
        void refreshBadges();
      }
    });

    return () => {
      clearInterval(timer);
      appSub.remove();
    };
  }, [refreshBadges, stage]);

  const value = useMemo<BadgesContextValue>(
    () => ({ likesCount, unreadChatsCount, refreshBadges }),
    [likesCount, unreadChatsCount, refreshBadges],
  );

  return (
    <BadgesContext.Provider value={value}>
      {children}
    </BadgesContext.Provider>
  );
}

export function useBadges(): BadgesContextValue {
  return useContext(BadgesContext);
}
