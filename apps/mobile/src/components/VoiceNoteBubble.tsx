import React, { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { setAudioModeAsync, useAudioPlayer, useAudioPlayerStatus } from 'expo-audio';
import { Pause, Play } from 'lucide-react-native';
import { getCachedVoiceNoteUri } from '@/lib/voice-notes';
import { useToast } from '@/components/ui';
import { colors, fonts, radius, signalColors, spacing } from '@/theme/tokens';

export interface VoiceNoteBubbleProps {
  mediaId?: string | null;
  durationSeconds?: number | null;
  isMine: boolean;
}

function formatSeconds(totalSec: number): string {
  const safe = Math.max(0, Math.floor(totalSec));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${mins}:${String(secs).padStart(2, '0')}`;
}

/**
 * Inline voice-note player inside chat bubbles.
 * Initializes a single AudioPlayer instance (null source) and lazy-loads/replaces
 * only when the user taps Play so native players are never recreated mid-play.
 */
export function VoiceNoteBubble({
  mediaId,
  durationSeconds,
  isMine,
}: VoiceNoteBubbleProps) {
  const { showToast } = useToast();
  const [loading, setLoading] = useState(false);
  const loadedUriRef = useRef<string | null>(null);

  const player = useAudioPlayer(null);
  const status = useAudioPlayerStatus(player);

  useEffect(() => {
    if (status.didJustFinish) {
      void player.seekTo(0);
      player.pause();
    }
  }, [player, status.didJustFinish]);

  const totalSec =
    status.duration && status.duration > 0
      ? status.duration
      : Math.max(1, durationSeconds ?? 1);
  const progress = Math.min(1, Math.max(0, status.currentTime / totalSec));
  const isPlaying = Boolean(status.playing);

  const handleToggle = async () => {
    if (!mediaId) {
      showToast({ message: 'Voice note unavailable', tone: 'error' });
      return;
    }

    try {
      await setAudioModeAsync({
        allowsRecording: false,
        playsInSilentMode: true,
      });

      if (!loadedUriRef.current) {
        setLoading(true);
        const uri = await getCachedVoiceNoteUri(mediaId);
        loadedUriRef.current = uri;
        player.replace({ uri });
        player.play();
        return;
      }

      if (isPlaying) {
        player.pause();
      } else {
        if (status.duration > 0 && status.currentTime >= status.duration - 0.15) {
          await player.seekTo(0);
        }
        player.play();
      }
    } catch (err) {
      loadedUriRef.current = null;
      showToast({
        message: err instanceof Error ? err.message : 'Could not play voice note',
        tone: 'error',
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.row}>
      <Pressable
        onPress={() => void handleToggle()}
        disabled={loading}
        style={[styles.playBtn, isMine ? styles.playBtnMine : styles.playBtnTheirs]}
        accessibilityRole="button"
        accessibilityLabel={isPlaying ? 'Pause voice note' : 'Play voice note'}
      >
        {loading ? (
          <ActivityIndicator size="small" color={colors.white} />
        ) : isPlaying ? (
          <Pause size={14} color={colors.white} fill={colors.white} />
        ) : (
          <Play size={14} color={colors.white} fill={colors.white} style={styles.playNudge} />
        )}
      </Pressable>

      <View style={styles.trackWrap}>
        <View style={styles.track}>
          <View
            style={[
              styles.fill,
              {
                width: `${Math.max(4, Math.round(progress * 100))}%`,
                backgroundColor: isMine ? signalColors.signalCyan : signalColors.signalBlue,
              },
            ]}
          />
        </View>
        <Text style={styles.time}>
          {isPlaying || status.currentTime > 0.2
            ? `${formatSeconds(status.currentTime)} / ${formatSeconds(totalSec)}`
            : formatSeconds(totalSec)}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm + 2,
    minWidth: 196,
  },
  playBtn: {
    width: 34,
    height: 34,
    borderRadius: radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  playBtnMine: {
    backgroundColor: 'rgba(255, 255, 255, 0.16)',
  },
  playBtnTheirs: {
    backgroundColor: signalColors.interactiveBlue,
  },
  playNudge: {
    marginLeft: 1,
  },
  trackWrap: {
    flex: 1,
    gap: 5,
  },
  track: {
    height: 4,
    borderRadius: 2,
    backgroundColor: 'rgba(255, 255, 255, 0.18)',
    overflow: 'hidden',
  },
  fill: {
    height: 4,
    borderRadius: 2,
  },
  time: {
    fontFamily: fonts.medium,
    fontSize: 11,
    color: colors.textSecondary,
    fontVariant: ['tabular-nums'],
  },
});
