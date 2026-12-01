'use client';

import React from 'react';
import type { ReportCategory } from '../../lib/api';
import { REPORT_CATEGORY_OPTIONS } from '../../lib/discover-state';
import { Button, Dialog } from '../ui';

export interface BlockCandidateDialogProps {
  isOpen: boolean;
  displayName: string;
  blockReason: string;
  isSubmitting: boolean;
  onReasonChange: (value: string) => void;
  onClose: () => void;
  onConfirm: () => void;
  confirmTestId?: string;
}

/**
 * Shared Pixel Signal Block Confirmation Modal reused across Discover and Likes.
 */
export const BlockCandidateDialog: React.FC<BlockCandidateDialogProps> = ({
  isOpen,
  displayName,
  blockReason,
  isSubmitting,
  onReasonChange,
  onClose,
  onConfirm,
  confirmTestId = 'confirm-block-btn',
}) => (
  <Dialog
    theme="pixel-signal"
    isOpen={isOpen}
    onClose={onClose}
    title={`Block ${displayName}?`}
    description="Blocking acts immediately in both directions."
    maxWidth="sm"
    footer={
      <>
        <Button
          theme="pixel-signal"
          type="button"
          variant="secondary"
          size="sm"
          onClick={onClose}
          disabled={isSubmitting}
        >
          Cancel
        </Button>
        <Button
          theme="pixel-signal"
          type="button"
          variant="destructive"
          size="sm"
          onClick={onConfirm}
          isLoading={isSubmitting}
          data-testid={confirmTestId}
        >
          Confirm Block
        </Button>
      </>
    }
  >
    <div data-testid="block-modal" className="flex flex-col gap-3">
      <p className="text-sm text-[#B6C3D6] leading-relaxed">
        This immediately hides your profiles from each other across Discover, revokes any pending
        interest or match, and prevents future messaging or invitations.
      </p>
      <label className="flex flex-col gap-1.5 text-xs text-[#8797B0]">
        <span>Optional private note (Trust &amp; Safety record only)</span>
        <input
          type="text"
          maxLength={250}
          value={blockReason}
          onChange={(e) => onReasonChange(e.target.value)}
          placeholder="Reason (optional)"
          className="w-full h-11 px-3 rounded-[8px] bg-[#070B16] border border-[#6489C4] text-sm text-[#F1F5FB] placeholder:text-[#8797B0] focus:border-[#5CB8FF] focus:outline-none ps-focus-ring"
        />
      </label>
    </div>
  </Dialog>
);

export interface ReportCandidateDialogProps {
  isOpen: boolean;
  displayName: string;
  category: ReportCategory;
  description: string;
  alsoBlock: boolean;
  isSubmitting: boolean;
  error: string | null;
  radioGroupName?: string;
  onCategoryChange: (cat: ReportCategory) => void;
  onDescriptionChange: (value: string) => void;
  onAlsoBlockChange: (checked: boolean) => void;
  onClose: () => void;
  onSubmit: (e: React.FormEvent) => void;
  submitTestId?: string;
}

/**
 * Shared Pixel Signal Confidential Safety Report Modal reused across Discover and Likes.
 */
export const ReportCandidateDialog: React.FC<ReportCandidateDialogProps> = ({
  isOpen,
  displayName,
  category,
  description,
  alsoBlock,
  isSubmitting,
  error,
  radioGroupName = 'reportCategory',
  onCategoryChange,
  onDescriptionChange,
  onAlsoBlockChange,
  onClose,
  onSubmit,
  submitTestId = 'submit-report-btn',
}) => (
  <Dialog
    theme="pixel-signal"
    isOpen={isOpen}
    onClose={onClose}
    title={`Report ${displayName}`}
    description="Reports are reviewed confidentially by Trust & Safety moderators."
    maxWidth="md"
  >
    <form
      onSubmit={onSubmit}
      data-testid="report-modal"
      className="flex flex-col gap-3.5 max-h-[70vh] overflow-y-auto pr-1"
    >
      <fieldset className="flex flex-col gap-2">
        <legend className="text-xs font-medium text-[#B6C3D6] mb-1">
          Select safety concern
        </legend>
        {REPORT_CATEGORY_OPTIONS.map((opt) => (
          <label
            key={opt.value}
            className={`flex items-start gap-3 p-3 rounded-[8px] border cursor-pointer transition-colors ${
              category === opt.value
                ? 'bg-[#14213A] border-[#6489C4] text-[#F1F5FB]'
                : 'bg-[#070B16] border-[#2B4266] text-[#B6C3D6] hover:border-[#48699B]'
            }`}
          >
            <input
              type="radio"
              name={radioGroupName}
              value={opt.value}
              checked={category === opt.value}
              onChange={() => onCategoryChange(opt.value)}
              className="mt-1 accent-[#1263CC]"
            />
            <span className="flex flex-col">
              <span className="text-xs font-semibold text-[#F1F5FB]">{opt.label}</span>
              <span className="text-xs text-[#8797B0] mt-0.5">{opt.description}</span>
            </span>
          </label>
        ))}
      </fieldset>

      <label className="flex flex-col gap-1.5 text-xs text-[#B6C3D6]">
        <span>Context (optional, max 1000 chars)</span>
        <textarea
          rows={3}
          maxLength={1000}
          value={description}
          onChange={(e) => onDescriptionChange(e.target.value)}
          placeholder="Describe what happened without guessing private facts..."
          className="w-full p-3 rounded-[8px] bg-[#070B16] border border-[#6489C4] text-sm text-[#F1F5FB] placeholder:text-[#8797B0] focus:border-[#5CB8FF] focus:outline-none ps-focus-ring"
        />
      </label>

      <label className="flex items-center gap-2.5 text-xs text-[#B6C3D6] cursor-pointer">
        <input
          type="checkbox"
          checked={alsoBlock}
          onChange={(e) => onAlsoBlockChange(e.target.checked)}
          className="w-4 h-4 accent-[#1263CC]"
        />
        <span>Also block {displayName} immediately</span>
      </label>

      {error && (
        <p role="alert" className="text-xs text-[#F07878]">
          {error}
        </p>
      )}

      <div className="flex items-center justify-end gap-3 pt-3 border-t border-[#2B4266]">
        <Button
          theme="pixel-signal"
          type="button"
          variant="secondary"
          size="sm"
          onClick={onClose}
          disabled={isSubmitting}
        >
          Cancel
        </Button>
        <Button
          theme="pixel-signal"
          type="submit"
          variant="destructive"
          size="sm"
          isLoading={isSubmitting}
          data-testid={submitTestId}
        >
          Submit Report
        </Button>
      </div>
    </form>
  </Dialog>
);
