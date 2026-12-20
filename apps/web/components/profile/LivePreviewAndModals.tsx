'use client';

import React from 'react';
import { Badge, Button, Dialog, Input, PasswordInput } from '../ui';
import { GoogleSignInButton } from '../auth';
import { PinIcon, UserIcon } from '../icons';
import {
  PROGRAMME_LABELS,
  type PhotoItem,
  type PublicPreviewData,
} from './types';

export interface LiveDiscoverPreviewCardProps {
  displayName: string;
  programmeFamily: string;
  currentTerm: string;
  coarseLocationPreview: string;
  ageDisplayMode: 'hidden' | 'show_calculated_age';
  bio: string;
  selectedInterests: string[];
  primaryPhoto?: PhotoItem;
}

/**
 * Sticky desktop public card summary shown alongside public tabs (Overview, Edit, Photos, Visibility).
 * Omitted alongside private/confidential tabs to enforce clear Public vs Private separation.
 */
export const LiveDiscoverPreviewCard: React.FC<LiveDiscoverPreviewCardProps> = ({
  displayName,
  programmeFamily,
  currentTerm,
  coarseLocationPreview,
  ageDisplayMode,
  bio,
  selectedInterests,
  primaryPhoto,
}) => {
  return (
    <div
      data-testid="live-discover-preview-card"
      className="rounded-[12px] border border-[#2B4266] bg-[#0D172A] overflow-hidden"
    >
      <div className="px-4 py-3 border-b border-[#2B4266] flex items-center justify-between bg-[#0A1430]/75">
        <span className="text-[11px] font-mono uppercase tracking-[0.1em] text-[#6BB5FF]">
          Live Discover Preview
        </span>
        <Badge theme="pixel-signal" variant="verified" size="sm">
          Public View
        </Badge>
      </div>

      <div className="relative aspect-[4/5] bg-[#070B16] overflow-hidden">
        {primaryPhoto?.photoUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={primaryPhoto.photoUrl}
            alt={displayName}
            className="w-full h-full object-cover object-[50%_20%]"
          />
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center bg-[#14213A]/60 text-[#8797B0] gap-2 p-4 text-center">
            <UserIcon size={28} />
            <span className="text-xs">Upload a primary portrait to preview</span>
          </div>
        )}
        <div className="px-3 py-1.5 bg-[#070B16]/90 border-t border-[#2B4266] absolute bottom-0 inset-x-0">
          <span className="text-xs text-[#F1F5FB] font-medium truncate block">
            {PROGRAMME_LABELS[programmeFamily] || programmeFamily}
          </span>
        </div>
      </div>

      <div className="p-4 flex flex-col gap-3">
        <div>
          <h3 className="text-lg font-semibold text-[#F1F5FB] truncate">
            {displayName || 'Your Display Name'}
          </h3>
          <p className="text-[13px] text-[#B6C3D6] mt-0.5">
            {currentTerm}
            {coarseLocationPreview ? ` · ${coarseLocationPreview}` : ''}
            {ageDisplayMode === 'hidden' ? ' · Age hidden' : ''}
          </p>
        </div>

        {bio.trim() && (
          <p className="text-[13px] text-[#B6C3D6] line-clamp-3 leading-relaxed">
            {bio.trim()}
          </p>
        )}

        {selectedInterests.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {selectedInterests.slice(0, 5).map((item) => (
              <span
                key={item}
                className="px-2.5 py-1 rounded-[6px] bg-[#14213A] border border-[#2B4266] text-xs text-[#B6C3D6]"
              >
                {item}
              </span>
            ))}
          </div>
        )}

        <div className="pt-2.5 border-t border-[#2B4266] text-xs text-[#8797B0]">
          Private filters, email, exact DOB, and student ID numbers never appear here.
        </div>
      </div>
    </div>
  );
};

/**
 * Full Peer Preview Dialog rendering `GET /profiles/me/preview`.
 */
export const PeerPreviewDialog: React.FC<{
  isOpen: boolean;
  previewData: PublicPreviewData | null;
  onClose: () => void;
}> = ({ isOpen, previewData, onClose }) => {
  return (
    <Dialog
      theme="pixel-signal"
      isOpen={Boolean(isOpen && previewData)}
      onClose={onClose}
      title="Peer Discover Preview"
      description="Read-only preview of what eligible IITM BS members see in Discover."
      maxWidth="md"
      footer={
        <Button theme="pixel-signal" variant="secondary" size="md" onClick={onClose}>
          Back to Profile
        </Button>
      }
    >
      {previewData && (
        <div data-testid="peer-preview-dialog" className="flex flex-col gap-5">
          <div className="relative aspect-[4/5] max-h-[58vh] mx-auto rounded-[8px] overflow-hidden bg-[#070B16] border border-[#2B4266]">
            {previewData.photos?.[0]?.photoUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={previewData.photos[0].photoUrl}
                alt={previewData.displayName}
                className="w-full h-full object-cover object-[50%_20%]"
              />
            ) : (
              <div className="w-full h-full flex flex-col items-center justify-center text-[#8797B0]">
                <UserIcon size={40} />
                <span className="text-xs mt-2">No portrait uploaded</span>
              </div>
            )}
            {(previewData.photos || []).length > 1 && (
              <div className="absolute bottom-3 right-3 px-2.5 py-1 rounded-[6px] bg-[#070B16]/90 border border-[#2B4266] text-xs font-mono text-[#F1F5FB] tabular-nums">
                1 / {previewData.photos.length}
              </div>
            )}
          </div>

          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-2xl font-semibold text-[#F1F5FB]">
                {previewData.displayName}
                {previewData.age !== null && previewData.age !== undefined
                  ? `, ${previewData.age}`
                  : ''}
              </h3>
              {previewData.isVerified && (
                <Badge theme="pixel-signal" variant="verified" size="sm">
                  Verified
                </Badge>
              )}
            </div>
            <p className="text-[13px] text-[#6BB5FF] mt-1">
              {PROGRAMME_LABELS[previewData.programmeFamily] || previewData.programmeFamily}
              {previewData.termOrYear && ` · ${previewData.termOrYear}`}
            </p>
            {(previewData.locationCity || previewData.locationState) && (
              <p className="text-[13px] text-[#B6C3D6] flex items-center gap-1 mt-1">
                <PinIcon size={13} aria-hidden="true" />
                <span>
                  {[previewData.locationCity, previewData.locationState]
                    .filter(Boolean)
                    .join(', ')}
                </span>
              </p>
            )}
          </div>

          {previewData.bio && (
            <p className="text-sm text-[#B6C3D6] leading-relaxed bg-[#070B16] border border-[#2B4266] rounded-[8px] p-4">
              {previewData.bio}
            </p>
          )}

          {Array.isArray(previewData.interests) && previewData.interests.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {previewData.interests.map((intName, i) => (
                <span
                  key={i}
                  className="px-2.5 py-1 rounded-[6px] bg-[#14213A] border border-[#2B4266] text-xs text-[#B6C3D6]"
                >
                  {intName}
                </span>
              ))}
            </div>
          )}

          {Array.isArray(previewData.promptAnswers) && previewData.promptAnswers.length > 0 && (
            <div className="flex flex-col gap-3">
              {previewData.promptAnswers.map((pa) => (
                <div key={pa.id} className="p-3.5 rounded-[8px] bg-[#070B16] border border-[#2B4266]">
                  <div className="text-xs text-[#6BB5FF] font-medium">{pa.promptText}</div>
                  <div className="text-sm text-[#F1F5FB] mt-1">{pa.answerText}</div>
                </div>
              ))}
            </div>
          )}

          <p className="pt-2 border-t border-[#2B4266] text-xs text-[#8797B0] text-center">
            Private preferences, roll numbers, and contact details are strictly omitted from this card.
          </p>
        </div>
      )}
    </Dialog>
  );
};

/**
 * Confirmation modal before deleting a portrait photograph.
 */
export const DeletePhotoDialog: React.FC<{
  photo: PhotoItem | null;
  totalPhotos: number;
  isPublished: boolean;
  isDeleting: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}> = ({ photo, totalPhotos, isPublished, isDeleting, onCancel, onConfirm }) => {
  const removingLastPublishedPhoto = Boolean(isPublished && totalPhotos <= 1);
  return (
    <Dialog
      theme="pixel-signal"
      isOpen={Boolean(photo)}
      onClose={() => {
        if (!isDeleting) onCancel();
      }}
      title="Remove portrait photograph?"
      description="This permanently deletes the selected photo from your private R2 storage slot."
      maxWidth="sm"
      footer={
        <>
          <Button
            theme="pixel-signal"
            variant="secondary"
            size="sm"
            onClick={onCancel}
            disabled={isDeleting}
          >
            Cancel
          </Button>
          <Button
            theme="pixel-signal"
            variant="destructive"
            size="sm"
            onClick={onConfirm}
            isLoading={isDeleting}
            disabled={isDeleting}
            data-testid="confirm-delete-photo-btn"
          >
            Remove Photo
          </Button>
        </>
      }
    >
      <div data-testid="delete-photo-dialog" className="text-xs text-[#B6C3D6] leading-relaxed space-y-2">
        <p>
          {photo?.isPrimary
            ? 'This is currently your Primary portrait. If other photos remain, one will automatically become primary.'
            : 'Removing this slot will reorder your remaining profile portraits cleanly.'}
        </p>
        {removingLastPublishedPhoto && (
          <p className="p-3 rounded-[8px] bg-[#2E2412] border border-[#E6BC69]/40 text-[#E6BC69]">
            At least 1 genuine portrait is required to stay published in Discover. Upload another portrait before re-publishing.
          </p>
        )}
      </div>
    </Dialog>
  );
};

/**
 * Permanent DPDP Account Deletion Confirmation Modal.
 */
export const DeleteAccountDialog: React.FC<{
  isOpen: boolean;
  hasPassword: boolean;
  deletePassword: string;
  deleteConfirmPhrase: string;
  deleteError: string | null;
  isDeletingAccount: boolean;
  onClose: () => void;
  onChangePassword: (value: string) => void;
  onChangePhrase: (value: string) => void;
  onSubmit: (e: React.FormEvent) => void;
}> = ({
  isOpen,
  hasPassword,
  deletePassword,
  deleteConfirmPhrase,
  deleteError,
  isDeletingAccount,
  onClose,
  onChangePassword,
  onChangePhrase,
  onSubmit,
}) => {
  return (
    <Dialog
      theme="pixel-signal"
      isOpen={isOpen}
      onClose={() => {
        if (!isDeletingAccount) onClose();
      }}
      title="Confirm Account Deletion"
      description="Immediate session and match revocation with permanent purge scheduled after 30 days."
      maxWidth="md"
    >
      <form
        onSubmit={onSubmit}
        data-testid="delete-account-dialog"
        className="flex flex-col gap-4"
      >
        <div className="p-3.5 rounded-[8px] bg-[#34161D] border border-[#F07878]/40 text-xs text-[#F1F5FB] leading-relaxed">
          All active matches, chats, voice-note access, audio calls, and Relationship Mode spaces end immediately. Data under active safety reports remains preserved only under legal hold.
        </div>

        {deleteError && (
          <div role="alert" className="px-3 py-2.5 rounded-[8px] bg-[#34161D] border border-[#F07878]/45 text-xs text-[#F07878]">
            {deleteError}
          </div>
        )}

        {hasPassword && (
          <PasswordInput
            theme="pixel-signal"
            data-testid="delete-account-password"
            label="Current Password"
            value={deletePassword}
            onChange={(e) => onChangePassword(e.target.value)}
            placeholder="Enter your account password"
            required
          />
        )}

        <Input
          theme="pixel-signal"
          data-testid="delete-account-phrase"
          label='Type "DELETE MY ACCOUNT" to confirm'
          value={deleteConfirmPhrase}
          onChange={(e) => onChangePhrase(e.target.value)}
          placeholder="DELETE MY ACCOUNT"
          required
        />

        <div className="flex flex-wrap items-center justify-end gap-2 pt-3 border-t border-[#2B4266]">
          <Button
            theme="pixel-signal"
            type="button"
            variant="secondary"
            size="sm"
            disabled={isDeletingAccount}
            onClick={onClose}
          >
            Keep Account
          </Button>
          <Button
            theme="pixel-signal"
            data-testid="confirm-delete-account-btn"
            type="submit"
            variant="destructive"
            size="sm"
            isLoading={isDeletingAccount}
            disabled={isDeletingAccount}
          >
            {isDeletingAccount ? 'Deleting Account...' : 'Delete Account Forever'}
          </Button>
        </div>
      </form>
    </Dialog>
  );
};

/**
 * Confirmation + step-up password dialog for explicitly connecting a Google identity.
 */
export const ConnectGoogleDialog: React.FC<{
  isOpen: boolean;
  hasPassword: boolean;
  currentPassword: string;
  error: string | null;
  isSubmitting: boolean;
  onClose: () => void;
  onChangePassword: (value: string) => void;
  onSubmit: (e: React.FormEvent) => void;
}> = ({
  isOpen,
  hasPassword,
  currentPassword,
  error,
  isSubmitting,
  onClose,
  onChangePassword,
  onSubmit,
}) => {
  return (
    <Dialog
      theme="pixel-signal"
      isOpen={isOpen}
      onClose={() => {
        if (!isSubmitting) onClose();
      }}
      title="Connect Google Account"
      description="Explicit step-up confirmation is required before linking an external Google sign-in identity."
      maxWidth="md"
    >
      <form
        onSubmit={onSubmit}
        data-testid="connect-google-dialog"
        className="flex flex-col gap-4"
      >
        <div className="p-3.5 rounded-[8px] bg-[#070B16] border border-[#2B4266] text-xs text-[#B6C3D6] leading-relaxed">
          Connect your official IIT Madras BS Google Workspace account matching your registered institutional email. Personal Gmail accounts are rejected; your age verification and public profile remain unchanged.
        </div>

        {error && (
          <div role="alert" className="px-3 py-2.5 rounded-[8px] bg-[#34161D] border border-[#F07878]/45 text-xs text-[#F07878]">
            {error}
          </div>
        )}

        {hasPassword && (
          <PasswordInput
            theme="pixel-signal"
            data-testid="connect-google-password"
            label="Confirm Current Password"
            value={currentPassword}
            onChange={(e) => onChangePassword(e.target.value)}
            placeholder="Enter your account password"
            required
          />
        )}

        <div className="flex flex-col gap-2 pt-2 border-t border-[#2B4266]">
          <GoogleSignInButton
            type="submit"
            label="Connect Google Account"
            isLoading={isSubmitting}
            disabled={isSubmitting || (hasPassword && !currentPassword)}
            testId="confirm-connect-google-btn"
          />
          <div className="flex justify-end pt-1">
            <Button
              theme="pixel-signal"
              type="button"
              variant="secondary"
              size="sm"
              disabled={isSubmitting}
              onClick={onClose}
            >
              Cancel
            </Button>
          </div>
        </div>
      </form>
    </Dialog>
  );
};

/**
 * Confirmation dialog for disconnecting Google when a local password exists.
 */
export const UnlinkGoogleDialog: React.FC<{
  isOpen: boolean;
  googleEmailMasked?: string | null;
  currentPassword: string;
  error: string | null;
  isSubmitting: boolean;
  onClose: () => void;
  onChangePassword: (value: string) => void;
  onSubmit: (e: React.FormEvent) => void;
}> = ({
  isOpen,
  googleEmailMasked,
  currentPassword,
  error,
  isSubmitting,
  onClose,
  onChangePassword,
  onSubmit,
}) => {
  return (
    <Dialog
      theme="pixel-signal"
      isOpen={isOpen}
      onClose={() => {
        if (!isSubmitting) onClose();
      }}
      title="Disconnect Google Sign-In"
      description="Confirm with your account password before removing Google sign-in."
      maxWidth="md"
    >
      <form
        onSubmit={onSubmit}
        data-testid="unlink-google-dialog"
        className="flex flex-col gap-4"
      >
        <p className="text-xs text-[#B6C3D6] leading-relaxed">
          {googleEmailMasked
            ? `Disconnecting ${googleEmailMasked} removes one-click Google login. You will continue signing in with your institutional email and password.`
            : 'You will continue signing in with your institutional email and password.'}
        </p>

        {error && (
          <div role="alert" className="px-3 py-2.5 rounded-[8px] bg-[#34161D] border border-[#F07878]/45 text-xs text-[#F07878]">
            {error}
          </div>
        )}

        <PasswordInput
          theme="pixel-signal"
          data-testid="unlink-google-password"
          label="Current Password"
          value={currentPassword}
          onChange={(e) => onChangePassword(e.target.value)}
          placeholder="Enter your account password"
          required
        />

        <div className="flex flex-wrap items-center justify-end gap-2 pt-3 border-t border-[#2B4266]">
          <Button
            theme="pixel-signal"
            type="button"
            variant="secondary"
            size="sm"
            disabled={isSubmitting}
            onClick={onClose}
          >
            Cancel
          </Button>
          <Button
            theme="pixel-signal"
            data-testid="confirm-unlink-google-btn"
            type="submit"
            variant="destructive"
            size="sm"
            isLoading={isSubmitting}
            disabled={isSubmitting}
          >
            Disconnect Google
          </Button>
        </div>
      </form>
    </Dialog>
  );
};

/**
 * Dialog enabling Google-only users to establish a local password for institutional login recovery & unlinking.
 */
export const SetAccountPasswordDialog: React.FC<{
  isOpen: boolean;
  newPassword: string;
  confirmPassword: string;
  error: string | null;
  isSubmitting: boolean;
  onClose: () => void;
  onChangeNewPassword: (value: string) => void;
  onChangeConfirmPassword: (value: string) => void;
  onSubmit: (e: React.FormEvent) => void;
}> = ({
  isOpen,
  newPassword,
  confirmPassword,
  error,
  isSubmitting,
  onClose,
  onChangeNewPassword,
  onChangeConfirmPassword,
  onSubmit,
}) => {
  return (
    <Dialog
      theme="pixel-signal"
      isOpen={isOpen}
      onClose={() => {
        if (!isSubmitting) onClose();
      }}
      title="Set Account Password"
      description="Create a local password alongside Google sign-in for recovery and disconnecting Google later."
      maxWidth="md"
    >
      <form
        onSubmit={onSubmit}
        data-testid="set-password-dialog"
        className="flex flex-col gap-4"
      >
        {error && (
          <div role="alert" className="px-3 py-2.5 rounded-[8px] bg-[#34161D] border border-[#F07878]/45 text-xs text-[#F07878]">
            {error}
          </div>
        )}

        <PasswordInput
          theme="pixel-signal"
          data-testid="set-password-input"
          label="New Password"
          value={newPassword}
          onChange={(e) => onChangeNewPassword(e.target.value)}
          placeholder="Minimum 8 characters"
          minLength={8}
          required
        />

        <PasswordInput
          theme="pixel-signal"
          data-testid="set-password-confirm"
          label="Confirm Password"
          value={confirmPassword}
          onChange={(e) => onChangeConfirmPassword(e.target.value)}
          placeholder="Re-enter password"
          minLength={8}
          required
        />

        <div className="flex flex-wrap items-center justify-end gap-2 pt-3 border-t border-[#2B4266]">
          <Button
            theme="pixel-signal"
            type="button"
            variant="secondary"
            size="sm"
            disabled={isSubmitting}
            onClick={onClose}
          >
            Cancel
          </Button>
          <Button
            theme="pixel-signal"
            data-testid="confirm-set-password-btn"
            type="submit"
            variant="primary"
            size="sm"
            isLoading={isSubmitting}
            disabled={isSubmitting}
          >
            Save Password
          </Button>
        </div>
      </form>
    </Dialog>
  );
};
