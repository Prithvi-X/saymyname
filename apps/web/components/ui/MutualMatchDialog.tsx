'use client';

import React from 'react';
import { LikeResponse } from '../../lib/api';
import { formatProgrammeLabel, getInitials } from '../../lib/discover-state';
import { ThresholdMark } from '../brand/ThresholdMark';
import { ConnectionSignalStudy } from '../pixel-signal/PixelSignalStudies';
import { Button } from './Button';
import { Dialog } from './Dialog';

export interface MutualMatchDialogProps {
  theme?: 'legacy' | 'pixel-signal';
  matchResult: LikeResponse | null;
  onClose: () => void;
  onOpenConversation: (matchResult: LikeResponse) => void;
  keepButtonLabel?: string;
  modalTestId?: string;
  openChatTestId?: string;
}

/**
 * Signature Moment: Mutual Match Confirmation
 * - Legacy theme: Mineral Night + ThresholdMark alignment.
 * - Pixel Signal theme: Void #070B16 convergence stage + rare #EB37A8 signal confirmation.
 */
export const MutualMatchDialog: React.FC<MutualMatchDialogProps> = ({
  theme = 'legacy',
  matchResult,
  onClose,
  onOpenConversation,
  keepButtonLabel = 'Keep Discovering',
  modalTestId = 'mutual-match-modal',
  openChatTestId = 'match-open-chat-btn',
}) => {
  const peer = matchResult?.matchedProfile;
  const isPixelSignal = theme === 'pixel-signal';

  return (
    <Dialog
      theme={theme}
      isOpen={Boolean(matchResult)}
      onClose={onClose}
      title="It is a mutual match"
      description="You both expressed interest independently. Private conversation is now open."
      maxWidth="sm"
      footer={
        <div className="w-full grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Button
            theme={theme}
            variant="secondary"
            size="md"
            onClick={onClose}
            className="w-full"
          >
            {keepButtonLabel}
          </Button>
          <Button
            theme={theme}
            variant="primary"
            size="md"
            onClick={() => matchResult && onOpenConversation(matchResult)}
            data-testid={openChatTestId}
            className="w-full"
          >
            Open Conversation
          </Button>
        </div>
      }
    >
      <div
        data-testid={modalTestId}
        className="flex flex-col items-center text-center gap-5 py-2"
      >
        <div
          className={`w-full rounded-[10px] border py-6 px-4 flex flex-col items-center justify-center gap-2 ${
            isPixelSignal ? 'border-[#2B4266] bg-[#070B16]' : 'border-edge bg-stage'
          }`}
        >
          {isPixelSignal ? (
            <ConnectionSignalStudy state="aligned" />
          ) : (
            <ThresholdMark variant="aligned" animate size="md" />
          )}
          <span
            className={`text-xs font-medium ${
              isPixelSignal ? 'text-[#FF7CC9]' : 'text-ember'
            }`}
          >
            Interval aligned · Mutual interest confirmed
          </span>
        </div>

        {peer && (
          <div
            className={`w-full p-4 rounded-[8px] border flex items-center gap-3.5 text-left ${
              isPixelSignal ? 'bg-[#14213A] border-[#48699B]' : 'bg-coal border-edge'
            }`}
          >
            <div
              className={`w-14 h-14 rounded-[8px] border overflow-hidden shrink-0 flex items-center justify-center text-base font-semibold ${
                isPixelSignal
                  ? 'bg-[#0D172A] border-[#48699B] text-[#F1F5FB]'
                  : 'bg-iron border-edge text-chalk'
              }`}
            >
              {peer.primaryPhotoUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={peer.primaryPhotoUrl}
                  alt={peer.displayName}
                  className="w-full h-full object-cover"
                />
              ) : (
                getInitials(peer.displayName)
              )}
            </div>
            <div className="min-w-0">
              <p
                className={`text-base font-semibold truncate ${
                  isPixelSignal ? 'text-[#F1F5FB]' : 'text-chalk'
                }`}
              >
                {peer.displayName}
              </p>
              <p
                className={`text-[13px] truncate ${
                  isPixelSignal ? 'text-[#B6C3D6]' : 'text-silver'
                }`}
              >
                {formatProgrammeLabel(peer.programmeFamily)}
              </p>
            </div>
          </div>
        )}

        <p
          className={`text-[13px] leading-relaxed max-w-sm ${
            isPixelSignal ? 'text-[#B6C3D6]' : 'text-silver/85'
          }`}
        >
          Say hello whenever both of you are ready. There are no timers or unread read-receipt pressure.
        </p>
      </div>
    </Dialog>
  );
};
