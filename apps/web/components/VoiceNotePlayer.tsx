'use client';

import React, { useState, useRef, useEffect, useMemo } from 'react';
import { formatVoiceDuration } from '../lib/chats-state';
import { PlayIcon, PauseIcon, MicIcon } from './icons';

export interface VoiceNotePlayerProps {
  mediaId?: string | null;
  initialUrl?: string | null;
  durationSeconds?: number | null;
  isOwn: boolean;
  onMediaAccessDenied?: () => void;
}

const DEFAULT_WAVEFORM_HEIGHTS = [35, 62, 48, 84, 56, 92, 68, 44, 76, 58, 80, 46, 66, 38];

function deriveDeterministicBars(seed?: string | null): number[] {
  if (!seed) return DEFAULT_WAVEFORM_HEIGHTS;
  let hash = 0;
  for (let i = 0; i < seed.length; i += 1) {
    hash = (hash * 31 + seed.charCodeAt(i)) | 0;
  }
  return DEFAULT_WAVEFORM_HEIGHTS.map((base, idx) => {
    const delta = ((Math.abs(hash + idx * 17) % 24) - 12);
    return Math.max(24, Math.min(96, base + delta));
  });
}

export const VoiceNotePlayer: React.FC<VoiceNotePlayerProps> = ({
  mediaId,
  initialUrl,
  durationSeconds,
  isOwn,
  onMediaAccessDenied,
}) => {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [srcUrl, setSrcUrl] = useState<string | null>(initialUrl ?? null);
  const [playing, setPlaying] = useState(false);
  const [loadingUrl, setLoadingUrl] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [resolvedDuration, setResolvedDuration] = useState<number>(
    Math.max(1, Number(durationSeconds || 1)),
  );
  const [unavailable, setUnavailable] = useState(false);
  const [errorText, setErrorText] = useState<string | null>(null);

  const waveformBars = useMemo(() => deriveDeterministicBars(mediaId), [mediaId]);

  useEffect(() => {
    if (initialUrl) {
      setSrcUrl(initialUrl);
    }
  }, [initialUrl]);

  useEffect(() => {
    if (typeof durationSeconds === 'number' && durationSeconds > 0) {
      setResolvedDuration(durationSeconds);
    }
  }, [durationSeconds]);

  useEffect(() => {
    const audio = audioRef.current;
    return () => {
      if (audio) {
        audio.pause();
        audio.removeAttribute('src');
        audio.load();
      }
    };
  }, [mediaId]);

  const resolveStreamUrl = (): string | null => {
    if (mediaId) {
      return `/api/bff/v1/messaging/media/${encodeURIComponent(mediaId)}/stream`;
    }
    return srcUrl;
  };

  const probeMediaAccessOnError = async (urlToCheck: string) => {
    try {
      const probe = await fetch(urlToCheck, {
        method: 'HEAD',
        credentials: 'same-origin',
        cache: 'no-store',
      });
      if (probe.status === 401) {
        setErrorText('Please sign in again to play voice notes.');
        return;
      }
      if (probe.status === 403 || probe.status === 404) {
        setUnavailable(true);
        setErrorText('Voice note no longer available.');
        onMediaAccessDenied?.();
        return;
      }
      setErrorText('Unable to load audio stream.');
    } catch {
      setErrorText('Unable to reach voice-note stream.');
    }
  };

  const togglePlay = async () => {
    if (unavailable || loadingUrl) return;
    const audio = audioRef.current;
    if (!audio) return;

    if (playing) {
      audio.pause();
      setPlaying(false);
      return;
    }

    const activeUrl = resolveStreamUrl();
    if (!activeUrl) {
      setErrorText('Audio playback unavailable.');
      return;
    }

    setErrorText(null);
    setLoadingUrl(true);
    if (!audio.src || !audio.src.includes(activeUrl)) {
      audio.src = activeUrl;
    }
    try {
      await audio.play();
      setPlaying(true);
    } catch {
      setPlaying(false);
      await probeMediaAccessOnError(activeUrl);
    } finally {
      setLoadingUrl(false);
    }
  };

  const progressPct =
    resolvedDuration > 0
      ? Math.min(100, Math.round((currentTime / resolvedDuration) * 100))
      : 0;

  return (
    <div
      data-ui-theme="pixel-signal"
      data-testid="voice-note-player"
      className="flex flex-col gap-1.5 min-w-[196px] sm:min-w-[244px] max-w-full text-[#F1F5FB]"
    >
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={togglePlay}
          disabled={unavailable || loadingUrl}
          aria-label={playing ? 'Pause voice note' : 'Play voice note'}
          className={`w-10 h-10 rounded-[8px] flex items-center justify-center shrink-0 transition-colors ps-focus-ring ${
            isOwn
              ? 'bg-[#1263CC] hover:bg-[#0F56B5] active:bg-[#0D4A9E] text-white'
              : 'bg-[#1263CC] hover:bg-[#0F56B5] active:bg-[#0D4A9E] text-white'
          } disabled:opacity-45 disabled:cursor-not-allowed`}
        >
          {loadingUrl ? (
            <span className="w-3.5 h-3.5 rounded-full border-2 border-current border-t-transparent animate-spin motion-reduce:animate-none" />
          ) : playing ? (
            <PauseIcon size={14} color="#FFFFFF" />
          ) : (
            <PlayIcon size={14} color="#FFFFFF" fill="#FFFFFF" />
          )}
        </button>

        <div className="flex-1 min-w-0 flex flex-col gap-1.5">
          <div className="flex items-center justify-between gap-2 text-xs font-medium">
            <span className="inline-flex items-center gap-1 text-[#B6C3D6]">
              <MicIcon size={12} color="#6BB5FF" aria-hidden="true" />
              <span>Voice note</span>
            </span>
            <span className="font-mono text-[11px] text-[#B6C3D6] tabular-nums">
              {playing || currentTime > 0
                ? `${formatVoiceDuration(currentTime)} / ${formatVoiceDuration(resolvedDuration)}`
                : formatVoiceDuration(resolvedDuration)}
            </span>
          </div>

          <div className="relative h-5 flex items-center">
            <div className="flex items-center justify-between gap-1 w-full pointer-events-none" aria-hidden="true">
              {waveformBars.map((h, i) => {
                const barPct = ((i + 1) / waveformBars.length) * 100;
                const played = currentTime > 0 && barPct <= progressPct + 4;
                return (
                  <span
                    key={i}
                    className={`w-1 transition-colors ${
                      played ? 'bg-[#35C8F4]' : isOwn ? 'bg-[#6BB5FF]' : 'bg-[#6489C4]'
                    }`}
                    style={{ height: `${Math.max(4, Math.round((h / 100) * 18))}px` }}
                  />
                );
              })}
            </div>

            <input
              type="range"
              min={0}
              max={resolvedDuration}
              step={0.25}
              value={Math.min(currentTime, resolvedDuration)}
              aria-label="Voice note playback progress"
              aria-valuemin={0}
              aria-valuemax={resolvedDuration}
              aria-valuenow={Math.round(currentTime)}
              onChange={(e) => {
                const nextSec = Number(e.target.value);
                setCurrentTime(nextSec);
                if (audioRef.current && Number.isFinite(audioRef.current.duration)) {
                  audioRef.current.currentTime = nextSec;
                }
              }}
              className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
            />
          </div>
          <div className="sr-only">{progressPct}% played</div>
        </div>
      </div>

      {errorText && (
        <span
          role="status"
          className="text-xs text-[#F07878]"
        >
          {errorText}
        </span>
      )}

      <audio
        ref={audioRef}
        preload="none"
        onLoadedMetadata={() => {
          const d = audioRef.current?.duration;
          if (d && Number.isFinite(d) && d > 0) {
            setResolvedDuration(Math.max(1, Math.round(d)));
          }
        }}
        onTimeUpdate={() => {
          setCurrentTime(audioRef.current?.currentTime || 0);
        }}
        onEnded={() => {
          setPlaying(false);
          setCurrentTime(0);
        }}
        onError={() => {
          setPlaying(false);
          const urlToCheck = resolveStreamUrl();
          if (urlToCheck && !unavailable) {
            void probeMediaAccessOnError(urlToCheck);
          }
        }}
      />
    </div>
  );
};
