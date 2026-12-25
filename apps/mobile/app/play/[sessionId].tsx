import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  AppState,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { ArrowLeft, MessageCircle, RotateCcw } from 'lucide-react-native';
import { useAuth } from '@/lib/auth-context';
import {
  fetchPlaySession,
  leavePlaySession,
  requestPlayRematch,
  submitPlayMove,
  type PlayGameType,
  type PlaySessionRecord,
} from '@/lib/games-api';
import { RealtimeClient } from '@/lib/realtime-client';
import { ConnectFourBoard } from '@/components/play/ConnectFourBoard';
import { DotsAndBoxesBoard } from '@/components/play/DotsAndBoxesBoard';
import { useToast } from '@/components/ui';
import { colors, fonts, radius, signalColors, spacing } from '@/theme/tokens';

function makeMoveId(): string {
  return `mv-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

function gameDisplayTitle(type?: PlayGameType): string {
  switch (type) {
    case 'connect_four':
      return 'Connect Four';
    case 'dots_and_boxes':
      return 'Dots & Boxes';
    default:
      return 'Tic Tac Toe';
  }
}

export default function PlaySessionScreen() {
  const { sessionId } = useLocalSearchParams<{ sessionId: string }>();
  const router = useRouter();
  const { account } = useAuth();
  const { showToast } = useToast();

  const [session, setSession] = useState<PlaySessionRecord | null>(null);
  const [loading, setLoading] = useState(true);
  const [moving, setMoving] = useState(false);
  const [reconnecting, setReconnecting] = useState(false);
  const lastVersionRef = useRef(0);

  const syncSession = useCallback(async () => {
    if (!sessionId) return;
    try {
      const res = await fetchPlaySession(sessionId, lastVersionRef.current);
      setSession(res.session);
      lastVersionRef.current = res.session.stateVersion ?? 0;
    } catch {
      // Keep current snapshot on transient failure
    } finally {
      setLoading(false);
      setReconnecting(false);
    }
  }, [sessionId]);

  useEffect(() => {
    void syncSession();
  }, [syncSession]);

  useEffect(() => {
    if (!sessionId) return;
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') void syncSession();
    });
    return () => sub.remove();
  }, [sessionId, syncSession]);

  useEffect(() => {
    if (!session?.conversationId) return;
    const client = new RealtimeClient();
    client.subscribeConversation(session.conversationId);
    const unsub = client.subscribe((env) => {
      const name = env.event || env.eventType || '';
      const payload = (env.data || env.payload || {}) as Record<string, unknown>;
      if (
        (name === 'game.state.updated' || name === 'game.session.completed') &&
        payload.sessionId === sessionId
      ) {
        void syncSession();
      }
    });
    const unsubReconnect = client.onReconnect(() => {
      setReconnecting(true);
      void syncSession();
    });
    client.start();
    return () => {
      unsub();
      unsubReconnect();
      client.stop();
    };
  }, [session?.conversationId, sessionId, syncSession]);

  const sendMove = async (move: Record<string, unknown>) => {
    if (!session || moving || session.sessionStatus !== 'active') return;
    if (session.currentTurnAccountId !== account?.id) return;

    setMoving(true);
    try {
      const res = await submitPlayMove({
        sessionId: session.id,
        clientMoveId: makeMoveId(),
        expectedStateVersion: session.stateVersion,
        move,
      });
      setSession(res.session);
      lastVersionRef.current = res.session.stateVersion ?? 0;
    } catch (err) {
      showToast({
        message: err instanceof Error ? err.message : 'Move rejected. Syncing…',
        tone: 'error',
      });
      await syncSession();
    } finally {
      setMoving(false);
    }
  };

  const handleLeave = async () => {
    if (!session) return;
    try {
      const res = await leavePlaySession(session.id);
      setSession(res.session);
      showToast({ message: 'You left the game.', tone: 'default' });
    } catch {
      router.back();
    }
  };

  const handleRematch = async () => {
    if (!session) return;
    try {
      await requestPlayRematch(session.id, session.gameType);
      showToast({ message: 'Rematch invite sent!', tone: 'success' });
    } catch (err) {
      showToast({
        message: err instanceof Error ? err.message : 'Could not request rematch.',
        tone: 'error',
      });
    }
  };

  const gameType: PlayGameType =
    session?.gameType || session?.currentState?.gameType || 'tic_tac_toe';
  const isCompleted = session?.sessionStatus === 'completed';
  const isMyTurn = Boolean(session && !isCompleted && session.currentTurnAccountId === account?.id);

  let statusLabel = 'Loading…';
  if (session) {
    if (reconnecting) {
      statusLabel = 'Reconnecting…';
    } else if (isCompleted) {
      if (session.result === 'draw') statusLabel = 'Draw!';
      else if (session.winnerAccountId === account?.id) statusLabel = 'You won!';
      else if (session.result === 'forfeited') statusLabel = 'Game ended';
      else statusLabel = 'You lost';
    } else {
      statusLabel = isMyTurn ? 'Your turn' : 'Opponent’s turn';
    }
  }

  const renderBoard = () => {
    if (!session) return null;
    if (gameType === 'connect_four') {
      const c4Board = (session.currentState?.board ?? []) as (1 | 2 | null)[][];
      const myDisc: 1 | 2 = (account?.id && session.currentState?.discs?.[account.id]) || 1;
      return (
        <ConnectFourBoard
          board={c4Board}
          myDisc={myDisc}
          disabled={moving || !isMyTurn || isCompleted}
          onDropColumn={(column) => void sendMove({ column })}
        />
      );
    }
    if (gameType === 'dots_and_boxes') {
      return (
        <DotsAndBoxesBoard
          boxRows={session.currentState?.boxRows ?? 3}
          boxCols={session.currentState?.boxCols ?? 3}
          edges={session.currentState?.edges ?? {}}
          boxes={session.currentState?.boxes ?? {}}
          scores={session.currentState?.scores ?? {}}
          myAccountId={account?.id}
          disabled={moving || !isMyTurn || isCompleted}
          onSelectEdge={(edge) => void sendMove(edge)}
        />
      );
    }
    const board = (session.currentState?.board ?? Array(9).fill(null)) as (string | null)[];
    return (
      <View style={styles.board}>
        {board.map((cell, idx) => (
          <Pressable
            key={idx}
            disabled={moving || !isMyTurn || Boolean(cell) || isCompleted}
            onPress={() => void sendMove({ index: idx })}
            style={styles.cell}
          >
            <Text
              style={[
                styles.mark,
                cell === 'X' ? styles.markX : cell === 'O' ? styles.markO : null,
              ]}
            >
              {cell || ''}
            </Text>
          </Pressable>
        ))}
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.root} edges={['top', 'bottom']}>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} style={styles.iconBtn}>
          <ArrowLeft size={20} color={colors.textPrimary} />
        </Pressable>
        <View style={styles.headerCenter}>
          <Text style={styles.title}>{gameDisplayTitle(gameType)}</Text>
          <Text style={styles.status}>{statusLabel}</Text>
        </View>
        {session?.originConversationId || session?.conversationId ? (
          <Pressable
            onPress={() =>
              router.push(
                `/(tabs)/chats/${session.originConversationId || session.conversationId}` as never,
              )
            }
            style={styles.iconBtn}
          >
            <MessageCircle size={20} color={colors.textPrimary} />
          </Pressable>
        ) : (
          <View style={styles.iconBtn} />
        )}
      </View>

      <View style={styles.body}>
        {loading || !session ? (
          <ActivityIndicator color={signalColors.accentBlueText} size="large" />
        ) : (
          renderBoard()
        )}

        <View style={styles.footerActions}>
          {isCompleted ? (
            <Pressable onPress={() => void handleRematch()} style={[styles.btn, styles.btnPrimary]}>
              <RotateCcw size={16} color={colors.white} />
              <Text style={styles.btnPrimaryText}>Rematch</Text>
            </Pressable>
          ) : session ? (
            <Pressable onPress={() => void handleLeave()} style={styles.btn}>
              <Text style={styles.btnText}>Leave game</Text>
            </Pressable>
          ) : null}
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.canvas },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.borderSubtle,
  },
  iconBtn: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
  headerCenter: { alignItems: 'center' },
  title: { fontFamily: fonts.bold, fontSize: 17, color: colors.textPrimary },
  status: { fontFamily: fonts.medium, fontSize: 13, color: signalColors.accentBlueText },
  body: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.lg,
    gap: spacing.xl,
  },
  board: {
    width: 300,
    height: 300,
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  cell: {
    width: 94,
    height: 94,
    borderRadius: radius.md,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
    alignItems: 'center',
    justifyContent: 'center',
  },
  mark: { fontFamily: fonts.bold, fontSize: 42 },
  markX: { color: signalColors.accentBlueText },
  markO: { color: signalColors.signalRose },
  footerActions: { flexDirection: 'row', gap: spacing.md },
  btn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm + 2,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
    backgroundColor: colors.surface,
  },
  btnPrimary: {
    backgroundColor: signalColors.signalBlue,
    borderColor: signalColors.signalBlue,
  },
  btnText: { fontFamily: fonts.semiBold, fontSize: 14, color: colors.textPrimary },
  btnPrimaryText: { fontFamily: fonts.semiBold, fontSize: 14, color: colors.white },
});
