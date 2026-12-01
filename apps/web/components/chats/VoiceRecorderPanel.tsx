'use client';

import React from 'react';
import { VOICE_NOTE_MAX_DURATION_SEC } from '@saymyname/validation';
import { formatVoiceDuration } from '../../lib/chats-state';
import { Button } from '../ui';
import { TrashIcon } from '../icons';

export type VoiceRecorderStage =
  | 'idle'
  | 'permission_prompt'
  | 'recording'
  | 'preview'
  | 'uploading'
  | 'failed';

export interface VoiceRecorderPanelProps {
  voiceStage: VoiceRecorderStage;
  recordingSeconds: number;
  recordedBlob: Blob | null;
  recordedPreviewUrl: string | null;
  voiceError: string | null;
  onDiscard: () => void;
  onStartRecording: () => void;
  onStopForPreview: () => void;
  onUploadAndSend: () => void;
}

/**
 * Explicit user-controlled voice note capture / preview / discard / retry panel.
 * Never auto-records or auto-sends.
 */
export const VoiceRecorderPanel: React.FC<VoiceRecorderPanelProps> = ({
  voiceStage,
  recordingSeconds,
  recordedBlob,
  recordedPreviewUrl,
  voiceError,
  onDiscard,
  onStartRecording,
  onStopForPreview,
  onUploadAndSend,
}) => {
  if (voiceStage === 'idle') return null;

  return (
    <div
      data-testid="voice-recorder-panel"
      className="shrink-0 px-3.5 sm:px-5 py-3 border-t border-[#2B4266] bg-[#0D172A] flex flex-col gap-2.5"
    >
      {voiceStage === 'permission_prompt' && (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="text-xs text-[#B6C3D6]">
            <strong className="text-[#F1F5FB]">Voice note (max {VOICE_NOTE_MAX_DURATION_SEC}s):</strong>{' '}
            Recording begins only after you grant microphone permission and lets you listen or discard before sending.
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <Button theme="pixel-signal" variant="secondary" size="sm" onClick={onDiscard}>
              Cancel
            </Button>
            <Button
              theme="pixel-signal"
              variant="primary"
              size="sm"
              onClick={onStartRecording}
              data-testid="voice-allow-record-btn"
            >
              Allow Mic &amp; Record
            </Button>
          </div>
        </div>
      )}

      {voiceStage === 'recording' && (
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 text-xs text-[#F1F5FB]">
            <span className="w-2.5 h-2.5 bg-[#F07878]" aria-hidden="true" />
            <span className="font-mono font-semibold tabular-nums">
              Recording {formatVoiceDuration(recordingSeconds)} /{' '}
              {formatVoiceDuration(VOICE_NOTE_MAX_DURATION_SEC)}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <Button theme="pixel-signal" variant="secondary" size="sm" onClick={onDiscard}>
              Cancel
            </Button>
            <Button
              theme="pixel-signal"
              variant="primary"
              size="sm"
              onClick={onStopForPreview}
              data-testid="voice-stop-btn"
            >
              Stop &amp; Preview
            </Button>
          </div>
        </div>
      )}

      {(voiceStage === 'preview' || voiceStage === 'uploading' || voiceStage === 'failed') && (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 flex-1 min-w-[200px]">
            {recordedPreviewUrl ? (
              <audio
                controls
                src={recordedPreviewUrl}
                className="h-9 max-w-[240px]"
              />
            ) : null}
            <span className="text-xs text-[#8797B0] font-mono tabular-nums">
              {recordedBlob
                ? `${formatVoiceDuration(recordingSeconds)} · ${Math.max(1, Math.round(recordedBlob.size / 1024))} KB`
                : ''}
            </span>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <Button
              theme="pixel-signal"
              variant="secondary"
              size="sm"
              leftIcon={<TrashIcon size={13} />}
              disabled={voiceStage === 'uploading'}
              onClick={onDiscard}
              data-testid="voice-discard-btn"
            >
              Discard
            </Button>
            {recordedBlob && (
              <Button
                theme="pixel-signal"
                variant="primary"
                size="sm"
                isLoading={voiceStage === 'uploading'}
                disabled={voiceStage === 'uploading'}
                onClick={onUploadAndSend}
                data-testid="voice-send-btn"
              >
                {voiceStage === 'failed' ? 'Retry Voice Note' : 'Send Voice Note'}
              </Button>
            )}
          </div>
        </div>
      )}

      {voiceError && (
        <p role="alert" className="text-xs text-[#F07878]">
          {voiceError}
        </p>
      )}
    </div>
  );
};
