import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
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

const POLL_INTERVAL_MS = 15000;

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
        const unread = convs.reduce((sum, c) => sum + (c.unreadCount > 0 ? c.unreadCount : 0), 0);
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

  return (
    <BadgesContext.Provider value={{ likesCount, unreadChatsCount, refreshBadges }}>
      {children}
    </BadgesContext.Provider>
  );
}

export function useBadges(): BadgesContextValue {
  return useContext(BadgesContext);
}
