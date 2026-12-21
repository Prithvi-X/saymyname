'use client';

import React from 'react';
import type { DiscoveryCandidate } from '../../lib/api';
import {
  formatCandidateHeading,
  formatCoarseLocation,
  formatIntentionLabel,
  formatProgrammeLabel,
  getInitials,
} from '../../lib/discover-state';
import { ModalSheet, PortraitFrame } from '../ui';

export interface CandidateProfileModalProps {
  isOpen: boolean;
  candidate: DiscoveryCandidate | null;
  description?: string;
  photoIndex: number;
  brokenPhotoIds: Record<string, boolean>;
  refreshing?: boolean;
  testId?: string;
  onClose: () => void;
  onSelectPhoto: (idx: number) => void;
  onPhotoError: (photoId: string) => void;
  footer?: React.ReactNode;
}

/**
 * Shared Full Candidate Inspection Modal built on ModalSheet + PortraitFrame.
 * Zero black letterboxing, zero "Photo 1" / "Photo 2" text buttons, single top-right ×.
 */
export const CandidateProfileModal: React.FC<CandidateProfileModalProps> = ({
  isOpen,
  candidate,
  description,
  photoIndex,
  brokenPhotoIds,
  refreshing = false,
  testId = 'full-profile-modal',
  onClose,
  onSelectPhoto,
  onPhotoError,
  footer,
}) => {
  if (!candidate) return null;

  const photos = candidate.photos || [];
  const coarseLocation = formatCoarseLocation(candidate.locationCity, candidate.locationState);
  const intentionLabel = formatIntentionLabel(candidate.intention);
  const programmeLabel = formatProgrammeLabel(candidate.programmeFamily);

  return (
    <ModalSheet
      isOpen={isOpen}
      onClose={onClose}
      title={formatCandidateHeading(candidate.displayName, candidate.age)}
      description={description || programmeLabel}
      maxWidth="md"
      footer={footer}
    >
      <div data-testid={testId} className="flex flex-col gap-5">
        {refreshing && (
          <p className="text-xs text-[#6F7A87]">Refreshing profile...</p>
        )}

        <div className="rounded-[12px] overflow-hidden max-w-[380px] w-full mx-auto">
          <PortraitFrame
            photos={photos}
            altBase={candidate.displayName}
            activeIndex={photoIndex}
            onChangeIndex={onSelectPhoto}
            brokenPhotoIds={brokenPhotoIds}
            onPhotoError={onPhotoError}
            fallbackInitials={getInitials(candidate.displayName)}
            showCounter
          />
        </div>

        <div className="flex flex-col gap-1.5 text-[13px] text-[#A6B0BC]">
          <p className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[#F0F1EE]/90">
            <span>{programmeLabel}</span>
            {candidate.currentTerm && (
              <>
                <span aria-hidden="true" className="text-[#6F7A87]">·</span>
                <span className="text-[#A6B0BC]">{candidate.currentTerm}</span>
              </>
            )}
          </p>
          {(coarseLocation || !candidate.ageVisible || intentionLabel) && (
            <p className="text-[12.5px] text-[#6F7A87]">
              {[coarseLocation, !candidate.ageVisible ? 'Age private' : null, intentionLabel]
                .filter(Boolean)
                .join(' · ')}
            </p>
          )}
        </div>

        {candidate.bio && (
          <p className="text-[14px] text-[#F0F1EE]/90 leading-relaxed whitespace-pre-wrap">
            {candidate.bio}
          </p>
        )}

        {candidate.promptAnswers && candidate.promptAnswers.length > 0 && (
          <div className="space-y-3 pt-2 border-t border-white/[0.07]">
            {candidate.promptAnswers.map((pa, idx) => (
              <div key={pa.id || idx} className="space-y-1">
                <p className="text-[12px] text-[#6F7A87]">{pa.promptText}</p>
                <p className="text-[14px] text-[#F0F1EE] leading-relaxed">{pa.answerText}</p>
              </div>
            ))}
          </div>
        )}

        {candidate.interests && candidate.interests.length > 0 && (
          <div className="space-y-2 pt-2 border-t border-white/[0.07]">
            <p className="text-[12px] text-[#6F7A87]">Interests</p>
            <p className="text-[13px] text-[#A6B0BC] leading-relaxed">
              {candidate.interests.join(' · ')}
            </p>
          </div>
        )}
      </div>
    </ModalSheet>
  );
};

export default CandidateProfileModal;
