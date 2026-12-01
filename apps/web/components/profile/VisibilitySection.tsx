'use client';

import React from 'react';
import { Button } from '../ui';

export interface VisibilitySectionProps {
  isPublished: boolean;
  isPaused: boolean;
  photosCount: number;
  canPublish?: boolean;
  isTogglingDiscovery: boolean;
  onTogglePublish: (nextState: boolean) => void;
  onOpenPreview: () => void;
}

/**
 * Pixel Signal Profile Visibility & Privacy Commitments:
 * Controls live Discover visibility cleanly without implying deletion of matches, chats, or safety records.
 */
export const VisibilitySection: React.FC<VisibilitySectionProps> = ({
  isPublished,
  isPaused,
  photosCount,
  canPublish,
  isTogglingDiscovery,
  onTogglePublish,
  onOpenPreview,
}) => {
  const publishAllowed = canPublish ?? photosCount > 0;
  return (
    <div
      data-testid="profile-visibility-section"
      className="rounded-[12px] border border-[#2B4266] bg-[#0D172A] divide-y divide-[#2B4266] overflow-hidden"
    >
      <div className="p-5 sm:p-6 flex flex-col gap-5">
        <h2 className="text-lg font-semibold text-[#F1F5FB]">Discoverability Controls</h2>

        <div className="p-4 rounded-[8px] bg-[#070B16] border border-[#2B4266]">
          <div className="text-sm font-semibold text-[#F1F5FB]">
            Current Status:{' '}
            <span
              className={
                isPublished && !isPaused
                  ? 'text-[#77C5A1]'
                  : isPaused
                    ? 'text-[#E6BC69]'
                    : 'text-[#B6C3D6]'
              }
            >
              {isPublished && !isPaused
                ? 'Published (Live)'
                : isPaused
                  ? 'Paused (Hidden from new peers)'
                  : 'Draft (Not published)'}
            </span>
          </div>
          <p className="text-[13px] text-[#B6C3D6] mt-1 leading-relaxed">
            {isPublished && !isPaused
              ? 'Your profile card is actively visible to eligible peers in Discover.'
              : isPaused
                ? 'You are temporarily hidden from new Discover batches. Existing matches, conversations, and safety records stay intact.'
                : 'Your draft is private. Complete your card with at least 1 portrait photo to publish to Discover.'}
          </p>
        </div>

        <div className="flex flex-wrap gap-3">
          {isPublished && !isPaused ? (
            <Button
              theme="pixel-signal"
              variant="secondary"
              size="md"
              onClick={() => onTogglePublish(false)}
              disabled={isTogglingDiscovery}
              data-testid="visibility-pause-btn"
              className="!border-[#E6BC69]/55 !text-[#E6BC69] hover:!bg-[#2E2412]"
            >
              {isTogglingDiscovery ? 'Pausing...' : 'Pause Discovery Visibility'}
            </Button>
          ) : (
            <Button
              theme="pixel-signal"
              variant="primary"
              size="md"
              onClick={() => onTogglePublish(true)}
              disabled={isTogglingDiscovery || !publishAllowed}
              data-testid="visibility-publish-btn"
            >
              {isTogglingDiscovery ? 'Publishing...' : 'Publish Profile to Discover'}
            </Button>
          )}

          <Button theme="pixel-signal" variant="secondary" size="md" onClick={onOpenPreview}>
            View Peer Preview
          </Button>
        </div>
      </div>

      <div className="p-5 sm:p-6 space-y-3">
        <h3 className="text-sm font-semibold text-[#F1F5FB]">SayMyName Privacy Commitments</h3>
        <ul className="space-y-2 text-[13px] text-[#B6C3D6] list-disc list-inside leading-relaxed">
          <li>No unsolicited stranger DMs: messaging requires an active mutual match.</li>
          <li>Exact GPS or live location is never gathered or exposed.</li>
          <li>Discovery preferences stay confidential and are omitted from public cards.</li>
          <li>Signed photo URLs expire automatically and omit device EXIF tags.</li>
          <li>Passes remain private and unmatching closes channels cleanly without applying a block.</li>
        </ul>
      </div>
    </div>
  );
};
