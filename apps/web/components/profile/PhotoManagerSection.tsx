'use client';

import React from 'react';
import { Button } from '../ui';
import { UserIcon } from '../icons';
import { MAX_PROFILE_PHOTOS, type PhotoItem } from './types';

export interface PhotoManagerSectionProps {
  photos: PhotoItem[];
  supportedImageMimes: string[];
  isUploadingPhoto: boolean;
  uploadProgress: number | null;
  failedUploadFile: { file: File; error: string } | null;
  onUploadFileChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onRetryFailedUpload: () => void;
  onDismissFailedUpload: () => void;
  onSetPrimaryPhoto: (photoId: string) => void;
  onMovePhoto: (index: number, direction: 'left' | 'right') => void;
  onRequestRemovePhoto: (photo: PhotoItem) => void;
}

/**
 * Pixel Signal Portrait Media Manager (up to 6 portraits, private R2 signed upload):
 * Distinguishes Primary portrait, offers touch-friendly SVG chevron reorder buttons,
 * preserves failed upload files for 1-click retry, and delegates deletion via confirmation modal.
 */
export const PhotoManagerSection: React.FC<PhotoManagerSectionProps> = ({
  photos,
  supportedImageMimes,
  isUploadingPhoto,
  uploadProgress,
  failedUploadFile,
  onUploadFileChange,
  onRetryFailedUpload,
  onDismissFailedUpload,
  onSetPrimaryPhoto,
  onMovePhoto,
  onRequestRemovePhoto,
}) => {
  return (
    <div
      data-testid="photo-manager-section"
      className="rounded-[12px] border border-[#2B4266] bg-[#0D172A] p-5 sm:p-6 flex flex-col gap-6"
    >
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-5 border-b border-[#2B4266]">
        <div className="space-y-1">
          <h2 className="text-lg font-semibold text-[#F1F5FB]">
            Portrait Media ({photos.length}/{MAX_PROFILE_PHOTOS})
          </h2>
          <p className="text-[13px] text-[#B6C3D6] leading-relaxed max-w-xl">
            Upload genuine portraits (JPEG, PNG, WebP, HEIC · max 10 MB). Photos are stored privately with EXIF metadata removed before delivery. At least 1 portrait is required to publish.
          </p>
        </div>

        {photos.length < MAX_PROFILE_PHOTOS && (
          <label className="relative inline-flex cursor-pointer shrink-0">
            <input
              data-testid="photo-upload-input"
              type="file"
              accept={supportedImageMimes.join(',')}
              onChange={onUploadFileChange}
              disabled={isUploadingPhoto}
              className="sr-only peer"
            />
            <span className="min-h-[44px] px-5 rounded-[8px] bg-[#1263CC] hover:bg-[#0F56B5] active:bg-[#0D4A9E] text-white text-sm font-semibold transition-colors inline-flex items-center gap-2 peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-[#5CB8FF] peer-focus-visible:outline-offset-2 peer-disabled:opacity-45 peer-disabled:cursor-not-allowed">
              {isUploadingPhoto ? 'Uploading...' : '+ Upload Portrait'}
            </span>
          </label>
        )}
      </div>

      {uploadProgress !== null && (
        <div className="p-4 rounded-[8px] bg-[#14213A] border border-[#48699B] space-y-2">
          <div className="flex justify-between text-xs font-mono text-[#6BB5FF]">
            <span>Uploading to private media storage...</span>
            <span className="tabular-nums">{uploadProgress}%</span>
          </div>
          <div className="w-full h-1.5 rounded-[4px] bg-[#070B16] overflow-hidden">
            <div
              className="h-full bg-[#1263CC] transition-all duration-300"
              style={{ width: `${uploadProgress}%` }}
            />
          </div>
        </div>
      )}

      {failedUploadFile && (
        <div
          role="alert"
          data-testid="photo-upload-retry-banner"
          className="p-4 rounded-[8px] bg-[#34161D] border border-[#F07878]/45 flex flex-wrap items-center justify-between gap-3"
        >
          <div className="text-xs text-[#F07878] min-w-0">
            <strong className="text-[#F1F5FB] block">
              Upload interrupted ({failedUploadFile.file.name})
            </strong>
            <span>{failedUploadFile.error}</span>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <Button
              theme="pixel-signal"
              variant="secondary"
              size="sm"
              onClick={onDismissFailedUpload}
              disabled={isUploadingPhoto}
            >
              Dismiss
            </Button>
            <Button
              theme="pixel-signal"
              variant="primary"
              size="sm"
              onClick={onRetryFailedUpload}
              disabled={isUploadingPhoto}
              data-testid="retry-photo-upload-btn"
            >
              Retry Upload
            </Button>
          </div>
        </div>
      )}

      {/* Responsive Portrait Slot Grid */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3.5 auto-rows-fr">
        {photos.map((photo, index) => {
          const isHeroSlot = index === 0;
          return (
            <div
              key={photo.id}
              data-testid={`photo-slot-${photo.id}`}
              className={`rounded-[10px] overflow-hidden bg-[#14213A] border flex flex-col ${
                photo.isPrimary ? 'border-[#6489C4]' : 'border-[#2B4266]'
              } ${isHeroSlot ? 'col-span-2 row-span-2' : ''}`}
            >
              <div
                className={`relative flex-1 bg-[#070B16] overflow-hidden ${
                  isHeroSlot ? 'min-h-[260px] sm:min-h-[340px]' : 'aspect-[3/4]'
                }`}
              >
                {photo.photoUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={photo.photoUrl}
                    alt={`Portrait ${index + 1}`}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex flex-col items-center justify-center text-[#8797B0] p-4 text-center">
                    <UserIcon size={28} />
                    <span className="text-xs mt-2">Private media slot</span>
                  </div>
                )}

                {photo.isPrimary && (
                  <div
                    data-testid={`primary-badge-${photo.id}`}
                    className="absolute top-3 left-3 px-2.5 py-1 rounded-[6px] bg-[#1263CC] text-white text-xs font-semibold"
                  >
                    Primary
                  </div>
                )}
              </div>

              <div className="p-2.5 bg-[#14213A] border-t border-[#2B4266] flex flex-wrap items-center justify-between gap-2 text-xs">
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => onMovePhoto(index, 'left')}
                    disabled={index === 0}
                    aria-label="Move photo earlier"
                    title="Move earlier"
                    data-testid={`move-photo-left-${photo.id}`}
                    className="w-9 h-9 rounded-[6px] bg-[#070B16] border border-[#2B4266] text-[#B6C3D6] hover:text-[#F1F5FB] hover:border-[#48699B] disabled:opacity-35 disabled:cursor-not-allowed flex items-center justify-center ps-focus-ring"
                  >
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                      <path d="m15 18-6-6 6-6" />
                    </svg>
                  </button>
                  <button
                    type="button"
                    onClick={() => onMovePhoto(index, 'right')}
                    disabled={index === photos.length - 1}
                    aria-label="Move photo later"
                    title="Move later"
                    data-testid={`move-photo-right-${photo.id}`}
                    className="w-9 h-9 rounded-[6px] bg-[#070B16] border border-[#2B4266] text-[#B6C3D6] hover:text-[#F1F5FB] hover:border-[#48699B] disabled:opacity-35 disabled:cursor-not-allowed flex items-center justify-center ps-focus-ring"
                  >
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                      <path d="m9 18 6-6-6-6" />
                    </svg>
                  </button>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {!photo.isPrimary && (
                    <button
                      type="button"
                      onClick={() => onSetPrimaryPhoto(photo.id)}
                      data-testid={`set-primary-photo-${photo.id}`}
                      className="text-[#6BB5FF] hover:text-[#F1F5FB] hover:underline font-medium py-1 px-1 rounded-[4px] whitespace-nowrap ps-focus-ring"
                    >
                      Make primary
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => onRequestRemovePhoto(photo)}
                    data-testid={`delete-photo-${photo.id}`}
                    className="text-[#F07878] hover:underline font-medium py-1 px-1 rounded-[4px] ps-focus-ring"
                  >
                    Delete
                  </button>
                </div>
              </div>
            </div>
          );
        })}

        {Array.from({ length: Math.max(0, MAX_PROFILE_PHOTOS - photos.length) }).map((_, i) => (
          <label
            key={`empty-${i}`}
            className={`relative rounded-[10px] border border-dashed border-[#48699B] hover:border-[#6BB5FF] focus-within:outline focus-within:outline-2 focus-within:outline-[#5CB8FF] focus-within:outline-offset-2 flex flex-col items-center justify-center text-center p-4 cursor-pointer bg-[#070B16]/75 transition-colors group ${
              photos.length === 0 && i === 0
                ? 'col-span-2 row-span-2 min-h-[260px]'
                : 'aspect-[3/4]'
            }`}
          >
            <input
              type="file"
              accept={supportedImageMimes.join(',')}
              onChange={onUploadFileChange}
              disabled={isUploadingPhoto}
              className="sr-only peer"
            />
            <span className="w-10 h-10 rounded-[8px] bg-[#14213A] border border-[#2B4266] flex items-center justify-center text-[#B6C3D6] group-hover:text-[#6BB5FF] mb-2 transition-colors peer-disabled:opacity-45">
              +
            </span>
            <span className="text-[13px] text-[#B6C3D6] group-hover:text-[#F1F5FB] font-medium">
              Add Portrait {photos.length + i + 1}
            </span>
            <span className="text-xs text-[#8797B0] mt-1">JPEG, PNG, WebP · max 10 MB</span>
          </label>
        ))}
      </div>
    </div>
  );
};
