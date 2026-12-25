import React, { useCallback, useEffect, useRef, useState } from 'react';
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
 *
 * Uses callback refs and a wall-clock fallback timer so parent re-renders NEVER
 * cancel recording mid-clip and Android OEMs with lagging durationMillis still work cleanly.
 */
export function VoiceRecorderBar({ onSend, onCancel, onError }: VoiceRecorderBarProps) {
  const recorder = useAudioRecorder(RecordingPresets.HIGH_QUALITY);
  const recState = useAudioRecorderState(recorder, 250);
  const [finishing, setFinishing] = useState(false);
  const [ready, setReady] = useState(false);
  const [wallElapsedSec, setWallElapsedSec] = useState(0);

  const pulse = useRef(new Animated.Value(1)).current;
  const startedRef = useRef(false);
  const startedAtMsRef = useRef<number>(0);
  const stoppingRef = useRef(false);

  const onSendRef = useRef(onSend);
  const onCancelRef = useRef(onCancel);
  const onErrorRef = useRef(onError);
  onSendRef.current = onSend;
  onCancelRef.current = onCancel;
  onErrorRef.current = onError;

  const reportedSec = Math.floor((recState.durationMillis ?? 0) / 1000);
  const elapsedSec = Math.max(reportedSec, wallElapsedSec);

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

  // Wall-clock elapsed timer so OEM Android devices (Realme/MIUI/OnePlus) always tick smoothly
  useEffect(() => {
    if (!ready) return;
    const timer = setInterval(() => {
      const secs = Math.floor((Date.now() - startedAtMsRef.current) / 1000);
      setWallElapsedSec(secs);
    }, 250);
    return () => clearInterval(timer);
  }, [ready]);

  // Start recording ONCE on mount (never re-trigger on parent callback identity changes!)
  useEffect(() => {
    let cancelled = false;
    const start = async () => {
      try {
        const perm = await requestRecordingPermissionsAsync();
        if (cancelled) return;
        if (!perm.granted) {
          onErrorRef.current('Allow microphone access in Settings to record voice notes.');
          onCancelRef.current();
          return;
        }
        await setAudioModeAsync({
          allowsRecording: true,
          playsInSilentMode: true,
        });
        if (cancelled) return;
        await recorder.prepareToRecordAsync(RecordingPresets.HIGH_QUALITY);
        if (cancelled) return;
        recorder.record();
        startedRef.current = true;
        startedAtMsRef.current = Date.now();
        setReady(true);
        void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      } catch (err) {
        if (!cancelled) {
          const detail = err instanceof Error ? err.message : 'Microphone unavailable';
          onErrorRef.current(`Could not record: ${detail}`);
          onCancelRef.current();
        }
      }
    };
    void start();
    return () => {
      cancelled = true;
      if (startedRef.current && !stoppingRef.current) {
        startedRef.current = false;
        void recorder.stop().catch(() => undefined);
        void setAudioModeAsync({ allowsRecording: false, playsInSilentMode: true }).catch(
          () => undefined,
        );
      }
    };
  }, [recorder]);

  const finishAndSend = useCallback(async () => {
    if (stoppingRef.current || !startedRef.current) return;
    stoppingRef.current = true;
    setFinishing(true);
    try {
      const wallMs = startedAtMsRef.current > 0 ? Date.now() - startedAtMsRef.current : 0;
      const bestMs = Math.max(recState.durationMillis ?? 0, wallMs);
      const durationSec = Math.max(
        1,
        Math.min(VOICE_NOTE_MAX_DURATION_SEC, Math.round(bestMs / 1000)),
      );
      startedRef.current = false;
      await recorder.stop();
      // Give Android MediaRecorder a brief window to flush the .m4a trailer before upload
      await new Promise((resolve) => setTimeout(resolve, 180));
      await setAudioModeAsync({ allowsRecording: false, playsInSilentMode: true });
      const uri = recorder.uri;
      if (!uri) {
        onErrorRef.current('Recording could not be saved. Please try again.');
        onCancelRef.current();
        return;
      }
      onSendRef.current(uri, durationSec);
    } catch (err) {
      const detail = err instanceof Error ? err.message : 'Unknown error';
      onErrorRef.current(`Could not finalize voice note: ${detail}`);
      onCancelRef.current();
    } finally {
      setFinishing(false);
    }
  }, [recState.durationMillis, recorder]);

  useEffect(() => {
    if (elapsedSec >= VOICE_NOTE_MAX_DURATION_SEC && startedRef.current && !stoppingRef.current) {
      void finishAndSend();
    }
  }, [elapsedSec, finishAndSend]);

  const handleCancel = useCallback(async () => {
    if (stoppingRef.current) return;
    stoppingRef.current = true;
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
      onCancelRef.current();
    }
  }, [recorder]);

  const canSend = ready && !finishing && elapsedSec >= 1;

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
          {ready ? `${formatTimer(elapsedSec)} / ${formatTimer(VOICE_NOTE_MAX_DURATION_SEC)}` : 'Starting mic…'}
        </Text>
      </View>

      <Pressable
        onPress={() => void finishAndSend()}
        disabled={!canSend}
        style={[styles.sendBtn, !canSend && styles.disabled]}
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
