'use client';

import React from 'react';
import type { SentLikeItem } from '../../lib/api';
import {
  formatCandidateHeading,
  formatProgrammeLabel,
  getInitials,
} from '../../lib/discover-state';
import { formatLikesDateLabel, getSentLikeStatusMeta } from '../../lib/likes-state';
import { Badge, Button, StructuredListRow } from '../ui';

export interface SentLikeRowProps {
  item: SentLikeItem;
  busyAction?: 'like_back' | 'pass' | 'withdraw';
  brokenPhotoIds: Record<string, boolean>;
  onPhotoError: (photoId: string) => void;
  onInspect: (item: SentLikeItem) => void;
  onRequestWithdraw: (item: SentLikeItem) => void;
}

/**
 * Quiet, private outgoing interest row for Sent Likes on `/likes`.
 * Shows permitted recipient summary, current pending/withdrawn/unavailable state,
 * and quiet withdrawal action without urgency or pressure copy.
 */
export const SentLikeRow: React.FC<SentLikeRowProps> = ({
  item,
  busyAction,
  brokenPhotoIds,
  onPhotoError,
  onInspect,
  onRequestWithdraw,
}) => {
  const meta = getSentLikeStatusMeta(item);
  const isUnavailable = item.availability === 'unavailable';
  const isWithdrawn = item.availability === 'withdrawn';
  const p = item.profile;
  const primaryPhoto = p.photos.find((ph) => ph.isPrimary) || p.photos[0] || null;
  const photoBroken = primaryPhoto ? Boolean(brokenPhotoIds[primaryPhoto.id]) : true;

  return (
    <StructuredListRow
      theme="pixel-signal"
      muted={isWithdrawn}
      testId={`sent-like-row-${item.likeId}`}
      media={
        <div className="w-16 h-20 sm:w-20 sm:h-24 rounded-[8px] border border-[#2B4266] bg-[#070B16] overflow-hidden flex items-center justify-center">
          {!isUnavailable && primaryPhoto?.photoUrl && !photoBroken ? (
            <img
              src={primaryPhoto.photoUrl}
              alt={`${p.displayName}'s portrait`}
              onError={() => onPhotoError(primaryPhoto.id)}
              className="w-full h-full object-cover"
            />
          ) : (
            <span className="text-sm font-semibold text-[#8797B0]">
              {isUnavailable ? '—' : getInitials(p.displayName)}
            </span>
          )}
        </div>
      }
      actions={
        <div className="flex flex-wrap items-center gap-2">
          {!isUnavailable && p.profileId && (
            <Button
              theme="pixel-signal"
              variant="secondary"
              size="sm"
              onClick={() => onInspect(item)}
              data-testid={`view-sent-profile-btn-${item.likeId}`}
            >
              View Profile
            </Button>
          )}

          {item.canWithdraw && (
            <Button
              theme="pixel-signal"
              variant="quiet"
              size="sm"
              onClick={() => onRequestWithdraw(item)}
              disabled={Boolean(busyAction)}
              isLoading={busyAction === 'withdraw'}
              data-testid={`withdraw-like-btn-${item.likeId}`}
              className="border border-[#2B4266] hover:!border-[#E6BC69]/60 hover:!text-[#E6BC69]"
            >
              Withdraw Like
            </Button>
          )}
        </div>
      }
    >
      <div className="flex flex-col gap-1">
        <div className="flex flex-wrap items-center gap-2">
          <h2 className="text-base sm:text-lg font-semibold text-[#F1F5FB] truncate">
            {isUnavailable
              ? 'Member unavailable'
              : formatCandidateHeading(p.displayName, p.age)}
          </h2>
          <Badge theme="pixel-signal" variant={meta.badgeVariant} size="sm">
            {meta.label}
          </Badge>
        </div>

        {!isUnavailable && p.programmeFamily && (
          <p className="text-xs sm:text-[13px] text-[#B6C3D6]">
            {formatProgrammeLabel(p.programmeFamily)}
          </p>
        )}

        <p className="text-xs sm:text-[13px] text-[#8797B0] leading-relaxed">
          {meta.helperCopy} · <span className="tabular-nums">Sent {formatLikesDateLabel(item.sentAt)}</span>
        </p>
      </div>
    </StructuredListRow>
  );
};
