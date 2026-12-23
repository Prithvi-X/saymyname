import React, { useEffect, useRef, useState } from 'react';
import { Animated, Pressable, StyleSheet, Text, View } from 'react-native';
import {
  RecordingPresets,
  requestRecordingPermissionsAsync,
  setAudioModeAsync,
  useAudioRecorder,
  useAudioRecorderState,
} from 'expo-audio';
import * as Haptics from 'expo-haptics';
import { Send, Trash2 } from 'lucide-react-native';
import { VOICE_NOTE_MAX_DURATION_SEC } from '@/lib/voice-notes';
import { colors, fonts, radius, signalColors, spacing, typography } from '@/theme/tokens';

export interface VoiceRecorderBarProps {
  onSend: (uri: string, durationSeconds: number) => void;
  onCancel: () => void;
  onError: (message: string) => void;
}

function formatTimer(seconds: number): string {
  const safe = Math.max(0, Math.floor(seconds));
  const m = Math.floor(safe / 60);
  const s = safe % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}

/**
 * Compact inline recorder bar replacing the text composer while recording a voice note.
 * Records M4A/AAC (audio/mp4) matching backend MIME validation rules (1–120s).
 */
export function VoiceRecorderBar({ onSend, onCancel, onError }: VoiceRecorderBarProps) {
  const recorder = useAudioRecorder(RecordingPresets.HIGH_QUALITY);
  const state = useAudioRecorderState(recorder, 200);
  const [finishing, setFinishing] = useState(false);
  const pulse = useRef(new Animated.Value(1)).current;
  const startedRef = useRef(false);

  const elapsedSec = Math.floor((state.durationMillis ?? 0) / 1000);

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, { toValue: 0.35, duration: 550, useNativeDriver: true }),
        Animated.timing(pulse, { toValue: 1, duration: 550, useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [pulse]);

  useEffect(() => {
    let cancelled = false;
    const start = async () => {
      try {
        const perm = await requestRecordingPermissionsAsync();
        if (!perm.granted) {
          onError('Allow microphone access to record voice notes.');
          onCancel();
          return;
        }
        await setAudioModeAsync({
          allowsRecording: true,
          playsInSilentMode: true,
        });
        await recorder.prepareToRecordAsync();
        if (cancelled) return;
        recorder.record();
        startedRef.current = true;
        void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      } catch {
        if (!cancelled) {
          onError('Could not start microphone recording.');
          onCancel();
        }
      }
    };
    void start();
    return () => {
      cancelled = true;
      if (startedRef.current) {
        void recorder.stop().catch(() => undefined);
        void setAudioModeAsync({ allowsRecording: false, playsInSilentMode: true }).catch(
          () => undefined,
        );
      }
    };
  }, [onCancel, onError, recorder]);

  const finishAndSend = async () => {
    if (finishing || !startedRef.current) return;
    setFinishing(true);
    try {
      const durationSec = Math.max(1, Math.round((state.durationMillis ?? 0) / 1000));
      startedRef.current = false;
      await recorder.stop();
      await setAudioModeAsync({ allowsRecording: false, playsInSilentMode: true });
      const uri = recorder.uri;
      if (!uri) {
        onError('Recording could not be saved. Please try again.');
        onCancel();
        return;
      }
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      onSend(uri, durationSec);
    } catch {
      onError('Could not finalize voice note.');
      onCancel();
    } finally {
      setFinishing(false);
    }
  };

  useEffect(() => {
    if (elapsedSec >= VOICE_NOTE_MAX_DURATION_SEC && startedRef.current && !finishing) {
      void finishAndSend();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [elapsedSec]);

  const handleCancel = async () => {
    if (finishing) return;
    setFinishing(true);
    try {
      if (startedRef.current) {
        startedRef.current = false;
        await recorder.stop().catch(() => undefined);
        await setAudioModeAsync({ allowsRecording: false, playsInSilentMode: true }).catch(
          () => undefined,
        );
      }
    } finally {
      void Haptics.selectionAsync();
      onCancel();
    }
  };

  return (
    <View style={styles.bar}>
      <Pressable
        onPress={() => void handleCancel()}
        disabled={finishing}
        style={styles.cancelBtn}
        accessibilityRole="button"
        accessibilityLabel="Cancel recording"
      >
        <Trash2 size={18} color={colors.danger} />
      </Pressable>

      <View style={styles.status}>
        <Animated.View style={[styles.dot, { opacity: pulse }]} />
        <Text style={styles.timer}>
          {formatTimer(elapsedSec)} / {formatTimer(VOICE_NOTE_MAX_DURATION_SEC)}
        </Text>
      </View>

      <Pressable
        onPress={() => void finishAndSend()}
        disabled={finishing || (state.durationMillis ?? 0) < 400}
        style={[styles.sendBtn, (finishing || (state.durationMillis ?? 0) < 400) && styles.disabled]}
        accessibilityRole="button"
        accessibilityLabel="Send voice note"
      >
        <Send size={17} color={colors.white} />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
    minHeight: 42,
  },
  cancelBtn: {
    width: 42,
    height: 42,
    borderRadius: radius.md,
    backgroundColor: 'rgba(232, 113, 113, 0.14)',
    borderWidth: 1,
    borderColor: 'rgba(232, 113, 113, 0.35)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  status: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    backgroundColor: colors.surfaceElevated,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
    height: 42,
    paddingHorizontal: spacing.md,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 2,
    backgroundColor: signalColors.signalRose,
  },
  timer: {
    fontFamily: fonts.semiBold,
    fontSize: typography.sizeSm,
    color: colors.textPrimary,
    fontVariant: ['tabular-nums'],
  },
  sendBtn: {
    width: 42,
    height: 42,
    borderRadius: radius.md,
    backgroundColor: signalColors.interactiveBlue,
    alignItems: 'center',
    justifyContent: 'center',
  },
  disabled: {
    opacity: 0.4,
  },
});
