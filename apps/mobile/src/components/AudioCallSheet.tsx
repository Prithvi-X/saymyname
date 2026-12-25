import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Modal, Platform, Pressable, StyleSheet, Text, Vibration, View } from 'react-native';
import { Image } from 'expo-image';
import { requestRecordingPermissionsAsync } from 'expo-audio';
import * as Haptics from 'expo-haptics';
import { Mic, MicOff, Phone, PhoneOff, Volume2 } from 'lucide-react-native';
import {
  CallAudioManager,
  toLiveKitOutputName,
} from '@/lib/call-audio-manager';
import {
  endAudioCall,
  getCallSession,
  isJoinableCallStatus,
  isTerminalCallStatus,
  issueCallJoinToken,
  respondToAudioCall,
  transitionCallState,
} from '@/lib/calling-api';
import { PixelLoadingIdentity, PixelSignalMark } from '@/components/brand';
import { colors, fonts, radius, signalColors, spacing, typography } from '@/theme/tokens';

export type CallDirection = 'outgoing' | 'incoming';

export interface AudioCallSheetProps {
  visible: boolean;
  callId: string | null;
  direction: CallDirection;
  peerName: string;
  peerPhoto?: string | null;
  initialStatus?: string | null;
  initialToken?: string | null;
  initialLivekitUrl?: string | null;
  onClose: (reason?: string) => void;
}

type LiveKitNativeModule = {
  registerGlobals?: () => void;
  AndroidAudioTypePresets?: {
    communication?: unknown;
  };
  AudioSession?: {
    configureAudio?: (config: {
      android?: {
        audioTypeOptions?: unknown;
      };
    }) => Promise<void>;
    startAudioSession?: () => Promise<void>;
    stopAudioSession?: () => Promise<void>;
    selectAudioOutput?: (output: string) => Promise<void>;
  };
};

type LiveKitClientModule = typeof import('livekit-client');

let globalsRegistered = false;

function loadLiveKitNative(): LiveKitNativeModule | null {
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const mod = require('@livekit/react-native') as LiveKitNativeModule;
    if (!globalsRegistered && typeof mod?.registerGlobals === 'function') {
      mod.registerGlobals();
      globalsRegistered = true;
    }
    return mod;
  } catch {
    return null;
  }
}

/**
 * Loads livekit-client strictly AFTER @livekit/react-native registerGlobals()
 * so Room never captures undefined WebRTC globals.
 */
function loadLiveKitClient(): LiveKitClientModule | null {
  try {
    loadLiveKitNative();
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    return require('livekit-client') as LiveKitClientModule;
  } catch {
    return null;
  }
}

export function isLiveKitNativeAvailable(): boolean {
  return Boolean(loadLiveKitNative());
}

function formatDuration(totalSec: number): string {
  const safe = Math.max(0, Math.floor(totalSec));
  const m = Math.floor(safe / 60);
  const s = safe % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

/**
 * Full-screen 1:1 audio-only LiveKit call experience.
 *
 * Uses callback refs and keys lifecycle strictly to (visible, callId, direction)
 * so parent re-renders NEVER tear down an active ringing/connected call.
 */
export function AudioCallSheet({
  visible,
  callId,
  direction,
  peerName,
  peerPhoto,
  initialStatus,
  initialToken,
  initialLivekitUrl,
  onClose,
}: AudioCallSheetProps) {
  const [phase, setPhase] = useState<'incoming' | 'calling' | 'connecting' | 'active' | 'reconnecting' | 'ended'>(
    direction === 'incoming' ? 'incoming' : 'calling',
  );
  const [muted, setMuted] = useState(false);
  const [speaker, setSpeaker] = useState(false);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [error, setError] = useState<string | null>(null);

  const roomRef = useRef<{ disconnect: () => Promise<void>; localParticipant: { setMicrophoneEnabled: (enabled: boolean) => Promise<unknown> } } | null>(null);
  const livekitModRef = useRef<LiveKitNativeModule | null>(null);
  const audioManagerRef = useRef<CallAudioManager | null>(null);
  const mutedRef = useRef(false);
  mutedRef.current = muted;
  const closedRef = useRef(false);
  const connectingRef = useRef(false);

  const onCloseRef = useRef(onClose);
  const initialStatusRef = useRef(initialStatus);
  const initialTokenRef = useRef(initialToken);
  const initialUrlRef = useRef(initialLivekitUrl);
  onCloseRef.current = onClose;
  initialStatusRef.current = initialStatus;
  initialTokenRef.current = initialToken;
  initialUrlRef.current = initialLivekitUrl;

  const teardown = useCallback(async () => {
    const room = roomRef.current;
    roomRef.current = null;
    if (room) {
      try {
        await room.disconnect();
      } catch {
        // Ignore disconnect race
      }
    }
    if (audioManagerRef.current) {
      await audioManagerRef.current.stopSession();
      audioManagerRef.current = null;
    } else {
      try {
        await livekitModRef.current?.AudioSession?.stopAudioSession?.();
      } catch {
        // Ignore cleanup race
      }
    }
  }, []);

  const connectToRoom = useCallback(
    async (activeCallId: string, providedToken?: string | null, providedUrl?: string | null) => {
      if (connectingRef.current || roomRef.current || closedRef.current) return;
      connectingRef.current = true;
      setError(null);
      setPhase('connecting');

      const lk = loadLiveKitNative();
      const lkClient = loadLiveKitClient();
      livekitModRef.current = lk;
      if (!lk || !lkClient) {
        connectingRef.current = false;
        setError('Audio calls require the installed SayMyName app build.');
        setPhase('ended');
        return;
      }

      try {
        const perm = await requestRecordingPermissionsAsync();
        if (!perm.granted) {
          void endAudioCall(activeCallId);
          setError('Allow microphone access to join audio calls.');
          setPhase('ended');
          return;
        }

        let token = providedToken || '';
        let url = providedUrl || '';
        if (!token || !url) {
          const issued = await issueCallJoinToken(activeCallId);
          token = issued.token;
          url = issued.livekitUrl;
        }

        if (!token || !url || closedRef.current) {
          if (!closedRef.current) {
            void endAudioCall(activeCallId);
            setError('Audio call room is unavailable right now.');
            setPhase('ended');
          }
          return;
        }

        const audioManager = new CallAudioManager({
          configureCommunication: async () => {
            if (lk.AndroidAudioTypePresets?.communication) {
              await lk.AudioSession?.configureAudio?.({
                android: {
                  audioTypeOptions: lk.AndroidAudioTypePresets.communication,
                },
              }).catch(() => undefined);
            }
          },
          start: async () => {
            await lk.AudioSession?.startAudioSession?.();
          },
          stop: async () => {
            await lk.AudioSession?.stopAudioSession?.();
          },
          selectOutput: async (route) => {
            await lk.AudioSession?.selectAudioOutput?.(
              toLiveKitOutputName(route, Platform.OS === 'ios' ? 'ios' : 'android'),
            );
          },
        });
        audioManagerRef.current = audioManager;
        await audioManager.startSession();
        const room = new lkClient.Room();
        roomRef.current = room;

        room.on(lkClient.RoomEvent.Reconnecting, () => {
          if (!closedRef.current) {
            setPhase('reconnecting');
            void transitionCallState(activeCallId, 'reconnecting');
          }
        });

        room.on(lkClient.RoomEvent.Reconnected, () => {
          if (!closedRef.current) {
            setPhase('active');
            void transitionCallState(activeCallId, 'active');
            // Preserve user's explicit mute state — never auto-unmute on reconnect
            void room.localParticipant.setMicrophoneEnabled(!mutedRef.current).catch(() => undefined);
          }
        });

        room.on(lkClient.RoomEvent.Disconnected, () => {
          if (!closedRef.current) {
            closedRef.current = true;
            void endAudioCall(activeCallId);
            setPhase('ended');
            onCloseRef.current('Call ended');
          }
        });

        await Promise.race([
          room.connect(url, token),
          new Promise<never>((_, reject) =>
            setTimeout(() => reject(new Error('Connection timed out. Check your network and try again.')), 20_000),
          ),
        ]);
        if (closedRef.current) {
          await room.disconnect().catch(() => undefined);
          return;
        }
        await room.localParticipant.setMicrophoneEnabled(true);
        void transitionCallState(activeCallId, 'active');
        setPhase('active');
        void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      } catch (err) {
        void endAudioCall(activeCallId);
        if (!closedRef.current) {
          setError(err instanceof Error ? err.message : 'Could not connect audio call.');
          setPhase('ended');
        }
      } finally {
        connectingRef.current = false;
      }
    },
    [],
  );

  // Initialize & tear down STRICTLY when (visible, callId, direction) changes — NEVER on parent re-renders!
  useEffect(() => {
    if (!visible || !callId) return;
    closedRef.current = false;
    connectingRef.current = false;
    setElapsedSec(0);
    setMuted(false);
    setSpeaker(false);
    setError(null);

    if (
      isJoinableCallStatus(initialStatusRef.current) ||
      (initialTokenRef.current && initialUrlRef.current)
    ) {
      void connectToRoom(callId, initialTokenRef.current, initialUrlRef.current);
    } else if (direction === 'incoming') {
      setPhase('incoming');
    } else {
      setPhase('calling');
    }

    return () => {
      closedRef.current = true;
      connectingRef.current = false;
      void teardown();
    };
  }, [callId, connectToRoom, direction, teardown, visible]);

  // Also react if WebSocket pushes initialStatus='accepted' while waiting in 'calling'
  useEffect(() => {
    if (
      visible &&
      callId &&
      direction === 'outgoing' &&
      phase === 'calling' &&
      isJoinableCallStatus(initialStatus)
    ) {
      void connectToRoom(callId);
    }
  }, [callId, connectToRoom, direction, initialStatus, phase, visible]);

  // Poll call status while waiting for recipient to accept (fallback alongside WebSocket events)
  useEffect(() => {
    if (!visible || !callId || (phase !== 'calling' && phase !== 'incoming')) return;
    const poll = setInterval(() => {
      if (closedRef.current) return;
      void getCallSession(callId)
        .then((session) => {
          if (closedRef.current) return;
          if (isTerminalCallStatus(session.callStatus)) {
            closedRef.current = true;
            setPhase('ended');
            const label =
              session.callStatus === 'rejected' || session.callStatus === 'declined'
                ? 'Call declined'
                : session.callStatus === 'missed'
                  ? 'No answer'
                  : session.callStatus === 'busy'
                    ? 'User is busy'
                    : 'Call ended';
            onCloseRef.current(label);
            return;
          }
          if (direction === 'outgoing' && isJoinableCallStatus(session.callStatus)) {
            void connectToRoom(callId);
          }
        })
        .catch(() => undefined);
    }, 2000);
    return () => clearInterval(poll);
  }, [callId, connectToRoom, direction, phase, visible]);

const RING_TIMEOUT_SEC = 45;

  // Auto-cut timer if unanswered (45s matching backend invite TTL)
  useEffect(() => {
    if (!visible || !callId || (phase !== 'calling' && phase !== 'incoming')) return;
    const timeout = setTimeout(() => {
      if (closedRef.current) return;
      closedRef.current = true;
      Vibration.cancel();
      void endAudioCall(callId);
      setPhase('ended');
      onCloseRef.current(direction === 'incoming' ? 'Missed audio call' : 'No answer');
    }, RING_TIMEOUT_SEC * 1000);
    return () => clearTimeout(timeout);
  }, [callId, direction, phase, visible]);

  // Repeating gentle vibration pulse while incoming call is ringing
  useEffect(() => {
    if (!visible || phase !== 'incoming') {
      Vibration.cancel();
      return;
    }
    try {
      Vibration.vibrate([0, 700, 1200], true);
    } catch {
      // Ignore unsupported vibration hardware
    }
    return () => {
      try {
        Vibration.cancel();
      } catch {
        // Ignore cleanup errors
      }
    };
  }, [phase, visible]);

  // Active call timer
  useEffect(() => {
    if (phase !== 'active') return;
    const timer = setInterval(() => {
      setElapsedSec((prev) => prev + 1);
    }, 1000);
    return () => clearInterval(timer);
  }, [phase]);

  const handleAccept = async () => {
    if (!callId) return;
    try {
      const res = await respondToAudioCall(callId, 'accept');
      await connectToRoom(callId, res.token, res.livekitUrl);
    } catch (err) {
      void endAudioCall(callId);
      setError(err instanceof Error ? err.message : 'Could not accept call.');
      setPhase('ended');
    }
  };

  const handleDecline = async () => {
    closedRef.current = true;
    if (callId) {
      await respondToAudioCall(callId, 'decline').catch(() => undefined);
    }
    await teardown();
    onCloseRef.current('Call declined');
  };

  const handleHangUp = async () => {
    closedRef.current = true;
    if (callId) {
      if (phase === 'calling') {
        await respondToAudioCall(callId, 'cancel').catch(() => endAudioCall(callId));
      } else {
        await endAudioCall(callId);
      }
    }
    await teardown();
    onCloseRef.current('Call ended');
  };

  const toggleMute = async () => {
    const next = !muted;
    setMuted(next);
    audioManagerRef.current?.setMuted(next);
    try {
      await roomRef.current?.localParticipant.setMicrophoneEnabled(!next);
    } catch {
      // Ignore toggle errors
    }
  };

  const toggleSpeaker = async () => {
    const next = !speaker;
    const targetRoute = next ? 'speaker' : 'earpiece';
    if (audioManagerRef.current) {
      const res = await audioManagerRef.current.selectRoute(targetRoute);
      if (res.applied) setSpeaker(res.route === 'speaker');
      return;
    }
    setSpeaker(next);
    try {
      await livekitModRef.current?.AudioSession?.selectAudioOutput?.(
        toLiveKitOutputName(targetRoute, Platform.OS === 'ios' ? 'ios' : 'android'),
      );
    } catch {
      // Ignore unsupported output toggle
    }
  };

  const statusText = error
    ? error
    : phase === 'incoming'
      ? 'Incoming audio call'
      : phase === 'calling'
        ? 'Ringing…'
        : phase === 'connecting'
          ? 'Connecting audio…'
          : phase === 'reconnecting'
            ? 'Reconnecting audio…'
            : phase === 'active'
              ? formatDuration(elapsedSec)
              : 'Call ended';

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="fullScreen" statusBarTranslucent>
      <View style={styles.root}>
        <View style={styles.topMark}>
          <PixelSignalMark variant="compact" size={24} centerTone="cyan" />
          <Text style={styles.privacyText}>Audio only · Never recorded</Text>
        </View>

        <View style={styles.center}>
          <View style={styles.avatarRing}>
            <View style={styles.avatar}>
              {peerPhoto ? (
                <Image
                  source={{ uri: peerPhoto }}
                  style={StyleSheet.absoluteFill}
                  contentFit="cover"
                  contentPosition="top"
                />
              ) : (
                <Text style={styles.initials}>
                  {(peerName || 'M').slice(0, 2).toUpperCase()}
                </Text>
              )}
            </View>
          </View>

          <Text style={styles.name}>{peerName || 'Match'}</Text>
          <Text style={[styles.status, error ? styles.statusError : null]}>{statusText}</Text>

          {(phase === 'calling' || phase === 'connecting') && !error ? (
            <View style={styles.loaderWrap}>
              <PixelLoadingIdentity size="sm" label={statusText} />
            </View>
          ) : null}
        </View>

        <View style={styles.controls}>
          {phase === 'incoming' ? (
            <View style={styles.row}>
              <Pressable
                onPress={() => void handleDecline()}
                style={[styles.circleBtn, styles.endBtn]}
                accessibilityLabel="Decline call"
              >
                <PhoneOff size={26} color={colors.white} />
              </Pressable>
              <Pressable
                onPress={() => void handleAccept()}
                style={[styles.circleBtn, styles.acceptBtn]}
                accessibilityLabel="Accept call"
              >
                <Phone size={26} color={colors.white} />
              </Pressable>
            </View>
          ) : phase === 'ended' ? (
            <Pressable
              onPress={() => {
                closedRef.current = true;
                void teardown();
                onCloseRef.current();
              }}
              style={styles.closeBtn}
              accessibilityLabel="Close call screen"
            >
              <Text style={styles.closeText}>Back to chat</Text>
            </Pressable>
          ) : (
            <View style={styles.row}>
              <Pressable
                onPress={() => void toggleMute()}
                disabled={phase !== 'active'}
                style={[
                  styles.circleBtn,
                  muted && styles.activeToggle,
                  phase !== 'active' && styles.dimBtn,
                ]}
                accessibilityLabel={muted ? 'Unmute microphone' : 'Mute microphone'}
              >
                {muted ? (
                  <MicOff size={22} color={signalColors.chalk} />
                ) : (
                  <Mic size={22} color={signalColors.chalk} />
                )}
              </Pressable>

              <Pressable
                onPress={() => void handleHangUp()}
                style={[styles.circleBtn, styles.endBtn]}
                accessibilityLabel="End call"
              >
                <PhoneOff size={26} color={colors.white} />
              </Pressable>

              <Pressable
                onPress={() => void toggleSpeaker()}
                disabled={phase !== 'active'}
                style={[
                  styles.circleBtn,
                  speaker && styles.activeToggle,
                  phase !== 'active' && styles.dimBtn,
                ]}
                accessibilityLabel={speaker ? 'Switch to earpiece' : 'Turn on speaker'}
              >
                <Volume2 size={22} color={signalColors.chalk} />
              </Pressable>
            </View>
          )}
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: signalColors.void,
    justifyContent: 'space-between',
    paddingVertical: 64,
    paddingHorizontal: spacing.xl,
  },
  topMark: {
    alignItems: 'center',
    gap: spacing.sm,
  },
  privacyText: {
    fontFamily: fonts.medium,
    fontSize: typography.sizeXs,
    color: signalColors.ash,
  },
  center: {
    alignItems: 'center',
    gap: spacing.md,
  },
  avatarRing: {
    width: 132,
    height: 132,
    borderRadius: radius.full,
    padding: 4,
    borderWidth: 2,
    borderColor: signalColors.edgeDefault,
    marginBottom: spacing.sm,
  },
  avatar: {
    flex: 1,
    borderRadius: radius.full,
    backgroundColor: signalColors.iron,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  initials: {
    fontFamily: fonts.bold,
    fontSize: 34,
    color: signalColors.silver,
  },
  name: {
    fontFamily: fonts.bold,
    fontSize: typography.size2xl,
    color: signalColors.chalk,
    letterSpacing: -0.4,
  },
  status: {
    fontFamily: fonts.medium,
    fontSize: typography.sizeBase,
    color: signalColors.silver,
    textAlign: 'center',
    fontVariant: ['tabular-nums'],
  },
  statusError: {
    color: signalColors.danger,
    fontSize: typography.sizeSm,
  },
  loaderWrap: {
    marginTop: spacing.md,
  },
  controls: {
    alignItems: 'center',
    paddingBottom: spacing.xl,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing['2xl'],
  },
  circleBtn: {
    width: 64,
    height: 64,
    borderRadius: radius.full,
    backgroundColor: signalColors.iron,
    borderWidth: 1,
    borderColor: signalColors.edge,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dimBtn: {
    opacity: 0.4,
  },
  activeToggle: {
    backgroundColor: signalColors.interactiveBlue,
    borderColor: signalColors.accentBlueText,
  },
  endBtn: {
    backgroundColor: '#C23B3B',
    borderColor: '#E87171',
  },
  acceptBtn: {
    backgroundColor: '#2A7F5E',
    borderColor: signalColors.success,
  },
  closeBtn: {
    minHeight: 48,
    paddingHorizontal: spacing['2xl'],
    borderRadius: radius.sm,
    backgroundColor: signalColors.iron,
    borderWidth: 1,
    borderColor: signalColors.edgeDefault,
    alignItems: 'center',
    justifyContent: 'center',
  },
  closeText: {
    fontFamily: fonts.semiBold,
    fontSize: typography.sizeBase,
    color: signalColors.chalk,
  },
});
