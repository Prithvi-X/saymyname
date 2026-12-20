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
import { ShieldIcon } from '../icons';
import { Dialog } from '../ui';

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
 * Shared Pixel Signal Full Candidate Inspection Modal reused across Discover and Likes.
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
  const activePhoto = photos[photoIndex] ?? photos[0] ?? null;
  const coarseLocation = formatCoarseLocation(candidate.locationCity, candidate.locationState);
  const intentionLabel = formatIntentionLabel(candidate.intention);
  const programmeLabel = formatProgrammeLabel(candidate.programmeFamily);

  return (
    <Dialog
      theme="pixel-signal"
      isOpen={isOpen}
      onClose={onClose}
      title={formatCandidateHeading(candidate.displayName, candidate.age)}
      description={description || programmeLabel}
      maxWidth="lg"
      footer={footer}
    >
      <div data-testid={testId} className="flex flex-col gap-5">
        {refreshing && (
          <p className="text-xs text-[#8797B0]">Refreshing live profile availability...</p>
        )}

        <div className="border border-[#2B4266] bg-[#070B16] rounded-[10px] overflow-hidden flex flex-col">
          <div className="relative aspect-[4/5] max-h-[60vh] w-full max-w-[420px] mx-auto bg-[#070B16] overflow-hidden">
            {activePhoto?.photoUrl && !brokenPhotoIds[activePhoto.id] ? (
              <img
                src={activePhoto.photoUrl}
                alt={`${candidate.displayName} photo ${photoIndex + 1}`}
                onError={() => onPhotoError(activePhoto.id)}
                className="w-full h-full object-cover object-[50%_20%] bg-[#070B16]"
              />
            ) : (
              <div className="w-full h-full flex flex-col items-center justify-center bg-[#0A1430] text-[#F1F5FB] gap-2">
                <span className="text-2xl font-semibold">{getInitials(candidate.displayName)}</span>
                <span className="text-xs text-[#8797B0]">Portrait unavailable</span>
              </div>
            )}
          </div>

          {photos.length > 1 && (
            <div className="flex flex-wrap gap-1.5 p-2 bg-[#0D172A] border-t border-[#2B4266]">
              {photos.map((p, idx) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => onSelectPhoto(idx)}
                  className={`min-h-[36px] px-3 py-1 rounded-[6px] text-xs border transition-colors ps-focus-ring ${
                    idx === photoIndex
                      ? 'bg-[#1263CC] text-white border-[#5CB8FF] font-semibold'
                      : 'bg-[#070B16] text-[#B6C3D6] border-[#2B4266] hover:border-[#48699B]'
                  }`}
                >
                  Photo {idx + 1}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Clean editorial metadata line rather than stacked badges */}
        <div className="flex flex-col gap-1 text-xs sm:text-sm text-[#B6C3D6]">
          <p className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
            {candidate.isVerified !== false && (
              <>
                <span className="inline-flex items-center gap-1 text-[#77C5A1] font-medium">
                  <ShieldIcon size={13} color="#77C5A1" aria-hidden="true" />
                  Verified
                </span>
                <span aria-hidden="true" className="text-[#48699B]">·</span>
              </>
            )}
            <span>{programmeLabel}</span>
            {candidate.currentTerm && (
              <>
                <span aria-hidden="true" className="text-[#48699B]">·</span>
                <span className="text-[#8797B0]">{candidate.currentTerm}</span>
              </>
            )}
          </p>
          {(coarseLocation || !candidate.ageVisible) && (
            <p className="text-xs text-[#8797B0]">
              {[coarseLocation, !candidate.ageVisible ? 'Age private' : null]
                .filter(Boolean)
                .join(' · ')}
            </p>
          )}
          {intentionLabel && (
            <p className="text-xs text-[#B6C3D6] mt-0.5">
              Looking for: <span className="text-[#F1F5FB] font-medium">{intentionLabel}</span>
            </p>
          )}
        </div>

        <div>
          <h3 className="text-xs font-medium text-[#8797B0] mb-1.5">About</h3>
          <p className="text-sm text-[#F1F5FB] leading-relaxed whitespace-pre-line">
            {candidate.bio?.trim() || 'No written biography provided.'}
          </p>
        </div>

        {candidate.promptAnswers.length > 0 && (
          <div className="flex flex-col gap-2.5">
            <h3 className="text-xs font-medium text-[#8797B0]">Prompts</h3>
            {candidate.promptAnswers.map((pa, idx) => (
              <div
                key={pa.id || idx}
                className="p-3.5 rounded-[8px] bg-[#070B16]/85 border border-[#2B4266]"
              >
                <p className="text-xs text-[#6BB5FF] font-medium mb-1">{pa.promptText}</p>
                <p className="text-sm text-[#F1F5FB] leading-relaxed">{pa.answerText}</p>
              </div>
            ))}
          </div>
        )}

        {candidate.interests.length > 0 && (
          <div>
            <h3 className="text-xs font-medium text-[#8797B0] mb-1.5">Interests</h3>
            <p className="text-sm text-[#B6C3D6] leading-relaxed">
              {candidate.interests.join(' · ')}
            </p>
          </div>
        )}
      </div>
    </Dialog>
  );
};
