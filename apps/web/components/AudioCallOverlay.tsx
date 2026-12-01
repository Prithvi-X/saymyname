'use client';

import React from 'react';
import {
  CallUiPhase,
  formatCallDuration,
  getCallingNoticeText,
  isLiveAudioPhase,
} from '../lib/calling-state';
import { Button } from './ui';
import { PixelConnectionIndicator } from './pixel-signal/PixelSignalStudies';
import { LockIcon, MicIcon, PhoneIcon } from './icons';

export interface AudioCallOverlayProps {
  phase: CallUiPhase;
  partnerName: string;
  partnerAvatarUrl?: string | null;
  partnerInitials: string;
  elapsedSeconds: number;
  isMuted: boolean;
  endedReason?: string | null;
  busy?: boolean;
  onAccept: () => void;
  onDecline: () => void;
  onCancelOutgoing: () => void;
  onToggleMute: () => void;
  onEndCall: () => void;
  onDismiss: () => void;
}

export function AudioCallOverlay({
  phase,
  partnerName,
  partnerAvatarUrl,
  partnerInitials,
  elapsedSeconds,
  isMuted,
  endedReason,
  busy = false,
  onAccept,
  onDecline,
  onCancelOutgoing,
  onToggleMute,
  onEndCall,
  onDismiss,
}: AudioCallOverlayProps) {
  if (phase === 'idle') return null;

  const copy = getCallingNoticeText(phase, partnerName, endedReason);
  const liveAudio = isLiveAudioPhase(phase);
  const isOutgoing = phase === 'inviting' || phase === 'ringing_outgoing';
  const isIncoming = phase === 'incoming_ringing';
  const isTerminal = !liveAudio && !isOutgoing && !isIncoming;

  const containerStyles =
    phase === 'connected'
      ? 'border-[#77C5A1]/45 bg-[#132B24]/65'
      : phase === 'muted' || phase === 'reconnecting' || phase === 'connecting' || phase === 'accepting'
        ? 'border-[#E6BC69]/45 bg-[#0D172A]'
        : phase === 'incoming_ringing' || phase === 'inviting' || phase === 'ringing_outgoing'
          ? 'border-[#6489C4] bg-[#0D172A]'
          : phase === 'ended'
            ? 'border-[#2B4266] bg-[#0D172A]'
            : 'border-[#F07878]/45 bg-[#34161D]/65';

  const badgeStyles =
    phase === 'connected'
      ? 'bg-[#132B24] text-[#77C5A1] border-[#77C5A1]/40'
      : phase === 'incoming_ringing' || phase === 'inviting' || phase === 'ringing_outgoing'
        ? 'bg-[#0A1430] text-[#6BB5FF] border-[#48699B]'
        : phase === 'reconnecting' || phase === 'muted' || phase === 'connecting' || phase === 'accepting'
          ? 'bg-[#2E2412] text-[#E6BC69] border-[#E6BC69]/40'
          : phase === 'ended'
            ? 'bg-[#14213A] text-[#B6C3D6] border-[#48699B]'
            : 'bg-[#34161D] text-[#F07878] border-[#F07878]/40';

  const indicatorStatus =
    phase === 'connected' || phase === 'muted'
      ? 'connected'
      : phase === 'reconnecting'
        ? 'reconnecting'
        : phase === 'connecting' || phase === 'accepting' || phase === 'inviting' || phase === 'ringing_outgoing'
          ? 'connecting'
          : null;

  return (
    <section
      role="region"
      aria-label="Audio call controls"
      data-ui-theme="pixel-signal"
      data-testid="audio-call-banner"
      data-call-phase={phase}
      className={`shrink-0 mx-3 sm:mx-5 mt-2.5 rounded-[10px] border px-3.5 sm:px-4 py-3 ${containerStyles}`}
    >
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        {/* Partner identity + audio status */}
        <div className="flex items-center gap-3 min-w-0">
          {partnerAvatarUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={partnerAvatarUrl}
              alt={partnerName}
              className="w-10 h-10 sm:w-11 sm:h-11 rounded-[8px] object-cover border border-[#48699B] shrink-0"
            />
          ) : (
            <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-[8px] bg-[#14213A] border border-[#48699B] flex items-center justify-center text-xs sm:text-sm font-semibold text-[#F1F5FB] shrink-0">
              {partnerInitials}
            </div>
          )}

          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-[6px] border text-xs font-medium ${badgeStyles}`}
              >
                <PhoneIcon size={12} aria-hidden="true" />
                {copy.badge}
              </span>
              {indicatorStatus && (
                <PixelConnectionIndicator status={indicatorStatus} />
              )}
              {(phase === 'connected' || phase === 'muted') && (
                <span
                  data-testid="call-timer"
                  className="text-xs font-mono text-[#F1F5FB] tabular-nums"
                >
                  {formatCallDuration(elapsedSeconds)}
                </span>
              )}
              <span className="inline-flex items-center gap-1 text-[11px] text-[#B6C3D6]">
                <LockIcon size={11} color="#6BB5FF" aria-hidden="true" />
                Audio-only · No recording
              </span>
            </div>

            <p className="text-sm font-semibold text-[#F1F5FB] truncate mt-1">
              {copy.title}
            </p>
            <p className="text-xs text-[#B6C3D6] leading-snug">{copy.subtitle}</p>
          </div>
        </div>

        {/* Action controls */}
        <div className="flex items-center gap-2 shrink-0 flex-wrap">
          {isIncoming && (
            <>
              <Button
                theme="pixel-signal"
                variant="secondary"
                size="sm"
                onClick={onDecline}
                disabled={busy}
                data-testid="call-decline-btn"
              >
                Decline
              </Button>
              <Button
                theme="pixel-signal"
                variant="primary"
                size="sm"
                onClick={onAccept}
                disabled={busy}
                leftIcon={<PhoneIcon size={14} />}
                data-testid="call-accept-btn"
              >
                Accept Audio
              </Button>
            </>
          )}

          {isOutgoing && (
            <Button
              theme="pixel-signal"
              variant="destructive"
              size="sm"
              onClick={onCancelOutgoing}
              disabled={busy}
              data-testid="call-cancel-btn"
            >
              Cancel Call
            </Button>
          )}

          {liveAudio && (
            <>
              <Button
                theme="pixel-signal"
                variant="secondary"
                size="sm"
                onClick={onToggleMute}
                aria-pressed={isMuted}
                leftIcon={<MicIcon size={14} />}
                data-testid="call-mute-btn"
              >
                {isMuted ? 'Unmute' : 'Mute'}
              </Button>
              <Button
                theme="pixel-signal"
                variant="destructive"
                size="sm"
                onClick={onEndCall}
                disabled={busy}
                data-testid="call-end-btn"
              >
                End Call
              </Button>
            </>
          )}

          {isTerminal && (
            <Button
              theme="pixel-signal"
              variant="secondary"
              size="sm"
              onClick={onDismiss}
              data-testid="call-dismiss-btn"
            >
              Dismiss
            </Button>
          )}
        </div>
      </div>
    </section>
  );
}
