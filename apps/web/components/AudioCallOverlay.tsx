'use client';

import React from 'react';
import {
  CallUiPhase,
  formatCallDuration,
  getCallingNoticeText,
  isLiveAudioPhase,
} from '../lib/calling-state';
import { Button } from './ui';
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

  const badgeStyles =
    phase === 'connected'
      ? 'bg-sage/15 text-sage border-sage/35'
      : phase === 'incoming_ringing' || phase === 'inviting' || phase === 'ringing_outgoing'
        ? 'bg-iris/15 text-iris border-iris/35'
        : phase === 'reconnecting' || phase === 'muted' || phase === 'connecting' || phase === 'accepting'
          ? 'bg-warning/15 text-warning border-warning/35'
          : 'bg-danger/15 text-danger border-danger/35';

  return (
    <section
      role="region"
      aria-label="Audio call controls"
      data-testid="audio-call-banner"
      data-call-phase={phase}
      className="mx-3 sm:mx-6 mt-3 rounded-[10px] border border-edge bg-iron px-4 py-3.5"
    >
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        {/* Partner identity + audio status */}
        <div className="flex items-center gap-3 min-w-0">
          {partnerAvatarUrl ? (
            <img
              src={partnerAvatarUrl}
              alt={partnerName}
              className="w-11 h-11 rounded-[8px] object-cover border border-edge shrink-0"
            />
          ) : (
            <div className="w-11 h-11 rounded-[8px] bg-slate border border-edge flex items-center justify-center text-sm font-semibold text-chalk shrink-0">
              {partnerInitials}
            </div>
          )}

          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-[5px] border text-xs font-medium ${badgeStyles}`}
              >
                <PhoneIcon size={12} />
                {copy.badge}
              </span>
              {(phase === 'connected' || phase === 'muted') && (
                <span
                  data-testid="call-timer"
                  className="text-xs font-mono text-chalk tabular-nums"
                >
                  {formatCallDuration(elapsedSeconds)}
                </span>
              )}
              <span className="inline-flex items-center gap-1 text-xs text-silver">
                <LockIcon size={12} color="#8580C4" />
                Audio-only · No recording
              </span>
            </div>

            <p className="text-sm font-semibold text-chalk truncate mt-1">
              {copy.title}
            </p>
            <p className="text-xs text-silver leading-snug">{copy.subtitle}</p>
          </div>
        </div>

        {/* Action controls */}
        <div className="flex items-center gap-2 shrink-0 flex-wrap">
          {isIncoming && (
            <>
              <Button
                variant="secondary"
                size="sm"
                onClick={onDecline}
                disabled={busy}
                data-testid="call-decline-btn"
              >
                Decline
              </Button>
              <Button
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
