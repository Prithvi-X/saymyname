import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Modal, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { Image } from 'expo-image';
import { requestRecordingPermissionsAsync } from 'expo-audio';
import * as Haptics from 'expo-haptics';
import { Mic, MicOff, Phone, PhoneOff, Volume2 } from 'lucide-react-native';
import { Room, RoomEvent } from 'livekit-client';
import {
  endAudioCall,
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
  initialToken?: string | null;
  initialLivekitUrl?: string | null;
  onClose: (reason?: string) => void;
}

type LiveKitNativeModule = {
  registerGlobals?: () => void;
  AudioSession?: {
    startAudioSession?: () => Promise<void>;
    stopAudioSession?: () => Promise<void>;
    selectAudioOutput?: (output: string) => Promise<void>;
  };
};

let globalsRegistered = false;

function loadLiveKitNative(): LiveKitNativeModule | null {
  try {
    // Dynamic require prevents Expo Go from crashing at module import time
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
 * Strictly consent-first (explicit accept/decline), never recorded, and Expo-Go safe.
 */
export function AudioCallSheet({
  visible,
  callId,
  direction,
  peerName,
  peerPhoto,
  initialToken,
  initialLivekitUrl,
  onClose,
}: AudioCallSheetProps) {
  const [phase, setPhase] = useState<'ringing' | 'connecting' | 'active' | 'ended'>(
    direction === 'incoming' ? 'ringing' : 'connecting',
  );
  const [muted, setMuted] = useState(false);
  const [speaker, setSpeaker] = useState(false);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const roomRef = useRef<Room | null>(null);
  const livekitModRef = useRef<LiveKitNativeModule | null>(null);
  const closedRef = useRef(false);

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
    try {
      await livekitModRef.current?.AudioSession?.stopAudioSession?.();
    } catch {
      // Ignore cleanup race
    }
  }, []);

  const connectToRoom = useCallback(
    async (activeCallId: string, providedToken?: string | null, providedUrl?: string | null) => {
      setError(null);
      setPhase('connecting');

      const lk = loadLiveKitNative();
      livekitModRef.current = lk;
      if (!lk) {
        setError('Audio calls require the installed SayMyName app build.');
        setPhase('ended');
        return;
      }

      const perm = await requestRecordingPermissionsAsync();
      if (!perm.granted) {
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
        setError('Audio call room is unavailable right now.');
        setPhase('ended');
        return;
      }

      try {
        await lk.AudioSession?.startAudioSession?.();
        const room = new Room();
        roomRef.current = room;

        room.on(RoomEvent.Disconnected, () => {
          if (!closedRef.current) {
            setPhase('ended');
            onClose('Call ended');
          }
        });

        await room.connect(url, token);
        await room.localParticipant.setMicrophoneEnabled(true);
        void transitionCallState(activeCallId, 'active');
        setPhase('active');
        void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Could not connect audio call.');
        setPhase('ended');
      }
    },
    [onClose],
  );

  useEffect(() => {
    if (!visible || !callId) return;
    closedRef.current = false;
    setElapsedSec(0);
    setMuted(false);
    setSpeaker(false);
    setError(null);

    if (direction === 'outgoing') {
      void connectToRoom(callId, initialToken, initialLivekitUrl);
    } else {
      setPhase('ringing');
    }

    return () => {
      closedRef.current = true;
      void teardown();
    };
  }, [callId, connectToRoom, direction, initialLivekitUrl, initialToken, teardown, visible]);

  useEffect(() => {
    if (phase !== 'active') return;
    const timer = setInterval(() => {
      setElapsedSec((prev) => prev + 1);
    }, 1000);
    return () => clearInterval(timer);
  }, [phase]);

  const handleAccept = async () => {
    if (!callId) return;
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    try {
      const res = await respondToAudioCall(callId, 'accept');
      await connectToRoom(callId, res.token, res.livekitUrl);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not accept call.');
      setPhase('ended');
    }
  };

  const handleDecline = async () => {
    closedRef.current = true;
    void Haptics.selectionAsync();
    if (callId) {
      await respondToAudioCall(callId, 'decline').catch(() => undefined);
    }
    await teardown();
    onClose('Call declined');
  };

  const handleHangUp = async () => {
    closedRef.current = true;
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    if (callId) {
      await endAudioCall(callId);
    }
    await teardown();
    onClose('Call ended');
  };

  const toggleMute = async () => {
    const next = !muted;
    setMuted(next);
    void Haptics.selectionAsync();
    try {
      await roomRef.current?.localParticipant.setMicrophoneEnabled(!next);
    } catch {
      // Ignore toggle errors
    }
  };

  const toggleSpeaker = async () => {
    const next = !speaker;
    setSpeaker(next);
    void Haptics.selectionAsync();
    try {
      await livekitModRef.current?.AudioSession?.selectAudioOutput?.(
        Platform.OS === 'android'
          ? next
            ? 'speaker'
            : 'earpiece'
          : next
            ? 'force_speaker'
            : 'default',
      );
    } catch {
      // Ignore unsupported output toggle
    }
  };

  const statusText = error
    ? error
    : phase === 'ringing'
      ? 'Incoming audio call'
      : phase === 'connecting'
        ? direction === 'outgoing'
          ? 'Calling…'
          : 'Connecting…'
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

          {phase === 'connecting' && !error ? (
            <View style={styles.loaderWrap}>
              <PixelLoadingIdentity size="sm" label="Connecting audio" />
            </View>
          ) : null}
        </View>

        <View style={styles.controls}>
          {phase === 'ringing' ? (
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
              onPress={() => onClose()}
              style={styles.closeBtn}
              accessibilityLabel="Close call screen"
            >
              <Text style={styles.closeText}>Back to chat</Text>
            </Pressable>
          ) : (
            <View style={styles.row}>
              <Pressable
                onPress={() => void toggleMute()}
                style={[styles.circleBtn, muted && styles.activeToggle]}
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
                style={[styles.circleBtn, speaker && styles.activeToggle]}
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
