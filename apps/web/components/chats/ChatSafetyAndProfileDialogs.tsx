'use client';

import React from 'react';
import type { DiscoveryCandidate, ReportCategory } from '../../lib/api';
import {
  formatCandidateHeading,
  formatCoarseLocation,
  formatProgrammeLabel,
  REPORT_CATEGORY_OPTIONS,
} from '../../lib/discover-state';
import { getUnmatchDialogContent } from '../../lib/matches-state';
import { isNonTerminalCallUiPhase, type CallUiPhase } from '../../lib/calling-state';
import { Button, Dialog } from '../ui';
import { LockIcon, PhoneIcon, UserIcon } from '../icons';
import type { ChatModalKind } from './ThreadHeader';

export interface ChatSafetyAndProfileDialogsProps {
  activeModal: ChatModalKind;
  activePartner: DiscoveryCandidate | null;
  callUiPhase: CallUiPhase;
  callActionBusy: boolean;
  reportMessageId: string | null;
  reportCategory: ReportCategory;
  reportNotes: string;
  reportSubmitting: boolean;
  unmatchReason: string;
  unmatchSubmitting: boolean;
  blockSubmitting: boolean;
  onCloseModal: () => void;
  onGoToMatches: () => void;
  onInitiateCall: () => void;
  onChangeReportCategory: (category: ReportCategory) => void;
  onChangeReportNotes: (notes: string) => void;
  onSubmitReport: (e?: { preventDefault?: () => void }) => void;
  onChangeUnmatchReason: (reason: string) => void;
  onConfirmUnmatch: () => void;
  onConfirmBlock: () => void;
}

/**
 * Pixel Signal secondary modals for active chat conversations:
 * Match quick profile, audio call consent prompt, report, unmatch, and block.
 */
export const ChatSafetyAndProfileDialogs: React.FC<ChatSafetyAndProfileDialogsProps> = ({
  activeModal,
  activePartner,
  callUiPhase,
  callActionBusy,
  reportMessageId,
  reportCategory,
  reportNotes,
  reportSubmitting,
  unmatchReason,
  unmatchSubmitting,
  blockSubmitting,
  onCloseModal,
  onGoToMatches,
  onInitiateCall,
  onChangeReportCategory,
  onChangeReportNotes,
  onSubmitReport,
  onChangeUnmatchReason,
  onConfirmUnmatch,
  onConfirmBlock,
}) => {
  return (
    <>
      {/* MATCH PROFILE QUICK VIEW DIALOG */}
      <Dialog
        theme="pixel-signal"
        isOpen={Boolean(activeModal === 'profile' && activePartner)}
        onClose={onCloseModal}
        title={
          activePartner
            ? formatCandidateHeading(activePartner.displayName, activePartner.age)
            : 'Match Profile'
        }
        description={
          activePartner
            ? formatProgrammeLabel(activePartner.programmeFamily)
            : undefined
        }
        maxWidth="sm"
        footer={
          <div className="flex items-center justify-between w-full gap-2">
            <Button theme="pixel-signal" variant="secondary" size="sm" onClick={onGoToMatches}>
              Manage in Matches
            </Button>
            <Button theme="pixel-signal" variant="primary" size="sm" onClick={onCloseModal}>
              Close
            </Button>
          </div>
        }
      >
        {activePartner && (
          <div className="flex flex-col gap-3 text-xs text-[#B6C3D6]">
            <div className="flex items-center gap-3">
              {activePartner.photos?.[0]?.photoUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={activePartner.photos[0].photoUrl}
                  alt={activePartner.displayName}
                  className="w-16 h-16 rounded-[8px] object-cover border border-[#48699B] shrink-0"
                />
              ) : (
                <div className="w-16 h-16 rounded-[8px] bg-[#14213A] border border-[#48699B] flex items-center justify-center text-[#F1F5FB] font-semibold">
                  <UserIcon size={20} />
                </div>
              )}
              <div className="flex flex-col gap-1">
                <span className="text-[#F1F5FB] font-medium">
                  {activePartner.ageVisible && activePartner.age !== null
                    ? `Age ${activePartner.age}`
                    : 'Age set to private'}
                </span>
                {formatCoarseLocation(
                  activePartner.locationCity,
                  activePartner.locationState,
                ) && (
                  <span>
                    {formatCoarseLocation(
                      activePartner.locationCity,
                      activePartner.locationState,
                    )}
                  </span>
                )}
              </div>
            </div>
            {activePartner.bio && (
              <p className="leading-relaxed border-l-2 border-[#48699B] pl-3 text-[#F1F5FB]">
                {activePartner.bio}
              </p>
            )}
          </div>
        )}
      </Dialog>

      {/* AUDIO CALL CONSENT INVITATION DIALOG */}
      <Dialog
        theme="pixel-signal"
        isOpen={Boolean(activeModal === 'call' && activePartner)}
        onClose={onCloseModal}
        title={activePartner ? `Audio call with ${activePartner.displayName}` : 'Audio Call'}
        description="Calls are audio-only and require explicit acceptance before any microphone audio connects."
        maxWidth="sm"
        footer={
          <>
            <Button theme="pixel-signal" variant="secondary" onClick={onCloseModal}>
              Cancel
            </Button>
            <Button
              theme="pixel-signal"
              variant="primary"
              isLoading={callActionBusy}
              disabled={callActionBusy || isNonTerminalCallUiPhase(callUiPhase)}
              onClick={onInitiateCall}
              leftIcon={<PhoneIcon size={14} />}
              data-testid="confirm-request-call-btn"
            >
              Request Audio Call
            </Button>
          </>
        }
      >
        <div className="flex flex-col gap-3">
          <div className="rounded-[8px] bg-[#14213A] border border-[#2B4266] p-3.5 text-xs text-[#B6C3D6] flex items-start gap-2.5">
            <LockIcon size={15} color="#6BB5FF" className="shrink-0 mt-0.5" aria-hidden="true" />
            <span>
              <strong className="text-[#F1F5FB]">Privacy &amp; safety:</strong> Microphone stays off until {activePartner?.displayName || 'your match'} accepts. Video, screen sharing, and default call recording are disabled.
            </span>
          </div>
        </div>
      </Dialog>

      {/* REPORT CONVERSATION OR MESSAGE/VOICE NOTE MODAL */}
      <Dialog
        theme="pixel-signal"
        isOpen={Boolean(activeModal === 'report' && activePartner)}
        onClose={() => {
          if (!reportSubmitting) onCloseModal();
        }}
        title={
          reportMessageId
            ? 'Report Message or Voice Note'
            : 'Report Conversation'
        }
        description="Confidential report reviewed by Trust & Safety operators under strict protocols."
        maxWidth="md"
        footer={
          <>
            <Button
              theme="pixel-signal"
              variant="secondary"
              disabled={reportSubmitting}
              onClick={onCloseModal}
            >
              Cancel
            </Button>
            <Button
              theme="pixel-signal"
              variant="destructive"
              isLoading={reportSubmitting}
              disabled={reportSubmitting}
              onClick={onSubmitReport}
              data-testid="confirm-chat-report-btn"
            >
              Submit Report
            </Button>
          </>
        }
      >
        <div className="flex flex-col gap-2.5">
          {REPORT_CATEGORY_OPTIONS.map((opt) => (
            <label
              key={opt.value}
              className={`flex items-start gap-3 px-4 py-3 min-h-[44px] rounded-[8px] border cursor-pointer text-sm transition-colors ${
                reportCategory === opt.value
                  ? 'border-[#6489C4] bg-[#1B2C49] text-[#F1F5FB]'
                  : 'border-[#2B4266] bg-[#14213A] text-[#B6C3D6] hover:border-[#48699B]'
              }`}
            >
              <input
                type="radio"
                name="chatReportCategory"
                checked={reportCategory === opt.value}
                onChange={() => onChangeReportCategory(opt.value)}
                className="accent-[#1263CC] mt-1"
              />
              <div>
                <div className="font-medium text-[#F1F5FB]">{opt.label}</div>
                <div className="text-xs text-[#B6C3D6]">{opt.description}</div>
              </div>
            </label>
          ))}

          <textarea
            rows={3}
            value={reportNotes}
            onChange={(e) => onChangeReportNotes(e.target.value)}
            maxLength={1000}
            placeholder="Additional context (optional)..."
            className="w-full p-3.5 rounded-[8px] bg-[#070B16] border border-[#6489C4] text-sm text-[#F1F5FB] placeholder:text-[#8797B0] focus-visible:outline-none focus:border-[#5CB8FF] resize-none mt-1"
          />
        </div>
      </Dialog>

      {/* DIRECT UNMATCH MODAL (Distinct from Block/Report — closes bilateral channel cleanly) */}
      <Dialog
        theme="pixel-signal"
        isOpen={Boolean(activeModal === 'unmatch' && activePartner)}
        onClose={() => {
          if (!unmatchSubmitting) onCloseModal();
        }}
        title={
          activePartner
            ? getUnmatchDialogContent(activePartner.displayName).title
            : 'End connection?'
        }
        description={
          activePartner
            ? getUnmatchDialogContent(activePartner.displayName).description
            : undefined
        }
        maxWidth="sm"
        footer={
          <>
            <Button
              theme="pixel-signal"
              variant="secondary"
              disabled={unmatchSubmitting}
              onClick={onCloseModal}
              data-testid="cancel-chat-unmatch-btn"
            >
              Keep Match
            </Button>
            <Button
              theme="pixel-signal"
              variant="destructive"
              isLoading={unmatchSubmitting}
              disabled={unmatchSubmitting}
              onClick={onConfirmUnmatch}
              data-testid="confirm-chat-unmatch-btn"
            >
              Unmatch
            </Button>
          </>
        }
      >
        <div
          data-testid="chat-unmatch-dialog"
          className="flex flex-col gap-3 text-xs text-[#B6C3D6] leading-relaxed"
        >
          {activePartner && (
            <p>{getUnmatchDialogContent(activePartner.displayName).explanation}</p>
          )}
          <input
            type="text"
            value={unmatchReason}
            onChange={(e) => onChangeUnmatchReason(e.target.value)}
            maxLength={300}
            placeholder="Optional note (private, never shared with partner)"
            aria-label="Optional private unmatch note"
            className="w-full h-10 px-3 rounded-[8px] bg-[#070B16] border border-[#6489C4] text-xs text-[#F1F5FB] placeholder:text-[#8797B0] focus:outline-none focus:border-[#5CB8FF]"
          />
        </div>
      </Dialog>

      {/* BLOCK MODAL */}
      <Dialog
        theme="pixel-signal"
        isOpen={Boolean(activeModal === 'block' && activePartner)}
        onClose={() => {
          if (!blockSubmitting) onCloseModal();
        }}
        title={activePartner ? `Block ${activePartner.displayName}?` : 'Block user?'}
        description="Blocking ends this match and closes the conversation immediately across both accounts."
        maxWidth="sm"
        footer={
          <>
            <Button
              theme="pixel-signal"
              variant="secondary"
              disabled={blockSubmitting}
              onClick={onCloseModal}
            >
              Cancel
            </Button>
            <Button
              theme="pixel-signal"
              variant="destructive"
              isLoading={blockSubmitting}
              disabled={blockSubmitting}
              onClick={onConfirmBlock}
              data-testid="confirm-chat-block-btn"
            >
              Block Permanently
            </Button>
          </>
        }
      >
        <p className="text-xs text-[#B6C3D6] leading-relaxed">
          To end a connection without applying a safety block, use Unmatch instead.
        </p>
      </Dialog>
    </>
  );
};
