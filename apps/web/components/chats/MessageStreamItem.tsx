'use client';

import React, { useMemo } from 'react';
import type { ChatMessage } from '../../lib/api';
import {
  extractSafeUrlsAndSegments,
  getMessageDateSeparatorLabel,
} from '../../lib/chats-state';
import { VoiceNotePlayer } from '../VoiceNotePlayer';
import { FlagIcon, RefreshIcon } from '../icons';

function SafeMessageBody({ text }: { text: string }) {
  const segments = useMemo(() => extractSafeUrlsAndSegments(text), [text]);
  return (
    <span className="whitespace-pre-wrap break-words">
      {segments.map((seg, idx) =>
        seg.type === 'link' && seg.href ? (
          <a
            key={idx}
            href={seg.href}
            target="_blank"
            rel="noopener noreferrer"
            className="underline underline-offset-2 text-[#6BB5FF] hover:text-[#F1F5FB]"
          >
            {seg.content}
          </a>
        ) : (
          <React.Fragment key={idx}>{seg.content}</React.Fragment>
        ),
      )}
    </span>
  );
}

export interface MessageStreamItemProps {
  message: ChatMessage;
  showDateSeparator: boolean;
  showUnreadDivider: boolean;
  grouped: boolean;
  onReportMessage: (messageId: string) => void;
  onRetryFailed: (msg: ChatMessage) => void;
  onDiscardFailed: (clientUuid?: string | null) => void;
  onMediaAccessDenied: () => void;
}

/**
 * Renders one message bubble (text or VoiceNotePlayer) with optional date separator,
 * unread boundary, delivery status (`Sent` / `Delivered` / `Sending...` / `Failed · Retry`),
 * and per-message report affordance. Zero decorative sparkles or fake presence indicators.
 */
export const MessageStreamItem: React.FC<MessageStreamItemProps> = ({
  message: m,
  showDateSeparator,
  showUnreadDivider,
  grouped,
  onReportMessage,
  onRetryFailed,
  onDiscardFailed,
  onMediaAccessDenied,
}) => {
  const isVoice = m.messageType === 'voice_note';

  return (
    <React.Fragment>
      {showDateSeparator && (
        <div
          data-testid="date-separator"
          className="flex items-center justify-center my-2"
        >
          <span className="px-3 py-1 rounded-[6px] bg-[#0D172A] border border-[#2B4266] text-[11px] font-medium text-[#B6C3D6]">
            {getMessageDateSeparatorLabel(m.createdAtIso || m.createdAt)}
          </span>
        </div>
      )}

      {showUnreadDivider && (
        <div
          data-testid="unread-divider"
          className="flex items-center gap-3 my-2"
        >
          <div className="h-px flex-1 bg-[#48699B]/60" />
          <span className="text-[11px] font-mono uppercase tracking-[0.08em] text-[#6BB5FF] shrink-0">
            New messages
          </span>
          <div className="h-px flex-1 bg-[#48699B]/60" />
        </div>
      )}

      <div
        data-testid={`message-row-${m.id}`}
        className={`group flex flex-col max-w-[88%] sm:max-w-[74%] ${
          m.isOwn ? 'self-end items-end' : 'self-start items-start'
        } ${grouped ? '-mt-1.5' : ''}`}
      >
        <div className="flex items-end gap-1.5">
          {!m.isOwn && (
            <button
              type="button"
              onClick={() => onReportMessage(m.id)}
              aria-label={`Report ${isVoice ? 'voice note' : 'message'}`}
              title={`Report this ${isVoice ? 'voice note' : 'message'}`}
              className="order-2 opacity-60 sm:opacity-0 sm:group-hover:opacity-100 focus:opacity-100 p-2 rounded-[6px] text-[#8797B0] hover:text-[#E6BC69] transition-opacity ps-focus-ring"
            >
              <FlagIcon size={13} aria-hidden="true" />
            </button>
          )}

          <div
            className={`px-3.5 py-2.5 text-sm leading-relaxed break-words rounded-[12px] ${
              m.isOwn
                ? 'bg-[#1B2C49] border border-[#48699B]/80 text-[#F1F5FB] rounded-br-[4px]'
                : 'bg-[#14213A] border border-[#2B4266] text-[#F1F5FB] rounded-bl-[4px]'
            } ${m.localStatus === 'failed' ? 'border-[#F07878] ring-1 ring-[#F07878]/50' : ''}`}
          >
            {isVoice ? (
              <VoiceNotePlayer
                mediaId={m.mediaId}
                initialUrl={m.mediaUrl}
                durationSeconds={m.durationSeconds}
                isOwn={m.isOwn}
                onMediaAccessDenied={onMediaAccessDenied}
              />
            ) : (
              <SafeMessageBody text={m.text} />
            )}
          </div>
        </div>

        <div className="flex items-center gap-2 mt-1 px-1 text-[11px] text-[#8797B0] font-mono tabular-nums">
          <span>{m.createdAt}</span>
          {m.isOwn && (
            <span data-testid={`msg-status-${m.id}`}>
              {m.localStatus === 'sending'
                ? 'Sending...'
                : m.localStatus === 'failed'
                  ? 'Not sent'
                  : m.deliveryState === 'delivered'
                    ? '· Delivered'
                    : '· Sent'}
            </span>
          )}
          {m.localStatus === 'failed' && (
            <span className="inline-flex items-center gap-2 font-ui">
              <button
                type="button"
                onClick={() => onRetryFailed(m)}
                data-testid={`retry-msg-${m.id}`}
                className="text-[#F07878] hover:text-[#F1F5FB] hover:underline font-medium inline-flex items-center gap-1 ps-focus-ring rounded-[4px]"
              >
                <RefreshIcon size={11} aria-hidden="true" />
                Retry
              </button>
              <button
                type="button"
                onClick={() => onDiscardFailed(m.clientAssignedUuid)}
                className="text-[#B6C3D6] hover:text-[#F1F5FB] ps-focus-ring rounded-[4px]"
              >
                Discard
              </button>
            </span>
          )}
        </div>
      </div>
    </React.Fragment>
  );
};
