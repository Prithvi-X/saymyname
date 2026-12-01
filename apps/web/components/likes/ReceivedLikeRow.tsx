'use client';

import React, { useEffect, useRef, useState } from 'react';
import type { ReceivedLikeItem } from '../../lib/api';
import {
  formatCandidateHeading,
  formatCoarseLocation,
  formatProgrammeLabel,
  getInitials,
} from '../../lib/discover-state';
import { formatLikesDateLabel } from '../../lib/likes-state';
import { HeartIcon, MoreVerticalIcon, ShieldIcon, XIcon } from '../icons';
import { Button, StructuredListRow } from '../ui';

export interface ReceivedLikeRowProps {
  item: ReceivedLikeItem;
  busyAction?: 'like_back' | 'pass' | 'withdraw';
  brokenPhotoIds: Record<string, boolean>;
  onPhotoError: (photoId: string) => void;
  onInspect: (item: ReceivedLikeItem) => void;
  onPass: (item: ReceivedLikeItem) => void;
  onLikeBack: (item: ReceivedLikeItem) => void;
  onReport: (item: ReceivedLikeItem) => void;
  onBlock: (item: ReceivedLikeItem) => void;
}

/**
 * Calm, scannable row for an incoming received Like on `/likes`.
 * Emphasizes person, permitted public details, and private Pass / Like Back decision.
 */
export const ReceivedLikeRow: React.FC<ReceivedLikeRowProps> = ({
  item,
  busyAction,
  brokenPhotoIds,
  onPhotoError,
  onInspect,
  onPass,
  onLikeBack,
  onReport,
  onBlock,
}) => {
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!menuOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMenuOpen(false);
    };
    const onPointer = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    window.addEventListener('keydown', onKey);
    document.addEventListener('mousedown', onPointer);
    return () => {
      window.removeEventListener('keydown', onKey);
      document.removeEventListener('mousedown', onPointer);
    };
  }, [menuOpen]);

  const p = item.profile;
  const primaryPhoto = p.photos.find((ph) => ph.isPrimary) || p.photos[0] || null;
  const photoBroken = primaryPhoto ? Boolean(brokenPhotoIds[primaryPhoto.id]) : true;
  const coarseLocation = formatCoarseLocation(p.locationCity, p.locationState);
  const firstPrompt = p.promptAnswers[0] || null;

  return (
    <StructuredListRow
      theme="pixel-signal"
      testId={`received-like-card-${item.likeId}`}
      media={
        <button
          type="button"
          onClick={() => onInspect(item)}
          aria-label={`View ${p.displayName}'s profile`}
          className="w-20 h-24 rounded-[8px] border border-[#2B4266] hover:border-[#6489C4] bg-[#070B16] overflow-hidden block ps-focus-ring transition-colors"
        >
          {primaryPhoto?.photoUrl && !photoBroken ? (
            <img
              src={primaryPhoto.photoUrl}
              alt={`${p.displayName}'s portrait`}
              onError={() => onPhotoError(primaryPhoto.id)}
              className="w-full h-full object-cover"
            />
          ) : (
            <span className="w-full h-full flex items-center justify-center bg-[#0A1430] text-[#F1F5FB] font-semibold text-base">
              {getInitials(p.displayName)}
            </span>
          )}
        </button>
      }
      actions={
        <div className="flex items-center gap-2">
          <Button
            theme="pixel-signal"
            variant="secondary"
            size="sm"
            onClick={() => onPass(item)}
            disabled={Boolean(busyAction)}
            isLoading={busyAction === 'pass'}
            leftIcon={<XIcon size={15} aria-hidden="true" />}
            data-testid={`pass-received-btn-${item.likeId}`}
          >
            Pass
          </Button>

          <Button
            theme="pixel-signal"
            variant="warm"
            size="sm"
            onClick={() => onLikeBack(item)}
            disabled={Boolean(busyAction)}
            isLoading={busyAction === 'like_back'}
            leftIcon={<HeartIcon size={15} color="#FFE5F4" fill="#FFB3DE" aria-hidden="true" />}
            data-testid={`like-back-btn-${item.likeId}`}
          >
            Like Back
          </Button>

          <div className="relative" ref={menuRef}>
            <button
              type="button"
              disabled={Boolean(busyAction)}
              onClick={() => setMenuOpen((prev) => !prev)}
              aria-expanded={menuOpen}
              aria-haspopup="menu"
              aria-label={`More options for ${p.displayName}`}
              data-testid={`received-more-btn-${item.likeId}`}
              className="min-w-[40px] min-h-[40px] inline-flex items-center justify-center rounded-[8px] border border-[#2B4266] bg-[#14213A] text-[#B6C3D6] hover:text-[#F1F5FB] hover:border-[#48699B] transition-colors ps-focus-ring disabled:opacity-45"
            >
              <MoreVerticalIcon size={16} aria-hidden="true" />
            </button>

            {menuOpen && (
              <div
                role="menu"
                aria-label="Member actions"
                className="absolute right-0 bottom-11 sm:bottom-auto sm:top-11 w-44 rounded-[8px] border border-[#48699B] bg-[#14213A] p-1.5 shadow-xl z-30 flex flex-col gap-0.5 text-xs"
              >
                <button
                  type="button"
                  role="menuitem"
                  data-testid={`inspect-received-btn-${item.likeId}`}
                  onClick={() => {
                    setMenuOpen(false);
                    onInspect(item);
                  }}
                  className="min-h-[38px] px-3 text-left rounded-[6px] text-[#F1F5FB] hover:bg-[#1B2C49] ps-focus-ring"
                >
                  View Profile
                </button>
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setMenuOpen(false);
                    onReport(item);
                  }}
                  className="min-h-[38px] px-3 text-left rounded-[6px] text-[#B6C3D6] hover:bg-[#1B2C49] hover:text-[#E6BC69] ps-focus-ring"
                >
                  Report
                </button>
                <button
                  type="button"
                  role="menuitem"
                  data-testid={`block-received-btn-${item.likeId}`}
                  onClick={() => {
                    setMenuOpen(false);
                    onBlock(item);
                  }}
                  className="min-h-[38px] px-3 text-left rounded-[6px] text-[#F07878] hover:bg-[#34161D] ps-focus-ring"
                >
                  Block
                </button>
              </div>
            )}
          </div>
        </div>
      }
    >
      <div className="flex flex-col gap-1">
        <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5">
          <div className="flex flex-wrap items-center gap-2 min-w-0">
            <button
              type="button"
              onClick={() => onInspect(item)}
              className="text-left text-base sm:text-lg font-semibold text-[#F1F5FB] hover:text-[#6BB5FF] transition-colors truncate ps-focus-ring rounded-[4px]"
            >
              {formatCandidateHeading(p.displayName, p.age)}
            </button>
            <span className="inline-flex items-center gap-1 text-xs text-[#77C5A1] font-medium">
              <ShieldIcon size={12} color="#77C5A1" aria-hidden="true" />
              Verified
            </span>
          </div>
          <span className="text-xs text-[#8797B0] shrink-0 tabular-nums">
            {formatLikesDateLabel(item.likedAt)}
          </span>
        </div>

        <p className="text-xs sm:text-[13px] text-[#B6C3D6] flex flex-wrap items-center gap-x-2 gap-y-0.5">
          <span>{formatProgrammeLabel(p.programmeFamily)}</span>
          {p.currentTerm && (
            <>
              <span aria-hidden="true" className="text-[#48699B]">·</span>
              <span className="text-[#8797B0]">{p.currentTerm}</span>
            </>
          )}
          {coarseLocation && (
            <>
              <span aria-hidden="true" className="text-[#48699B]">·</span>
              <span className="text-[#8797B0]">{coarseLocation}</span>
            </>
          )}
          {p.sharedInterests && p.sharedInterests.length > 0 && (
            <>
              <span aria-hidden="true" className="text-[#48699B]">·</span>
              <span className="text-[#6BB5FF] font-medium">
                {p.sharedInterests.length} shared
              </span>
            </>
          )}
        </p>

        <p className="text-sm text-[#B6C3D6] line-clamp-2 leading-relaxed mt-0.5">
          {p.bio?.trim()
            ? p.bio
            : firstPrompt
              ? `${firstPrompt.promptText}: ${firstPrompt.answerText}`
              : 'No written biography added yet.'}
        </p>
      </div>
    </StructuredListRow>
  );
};
