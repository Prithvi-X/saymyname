'use client';

import React, { useEffect, useRef, useState } from 'react';
import type { DiscoveryCandidate } from '../../lib/api';
import type {
  GameSessionDto,
  RelationshipStatusDto,
  VirtualDateDto,
} from '@saymyname/contracts';
import { GameSessionStatus, VirtualDateStatus } from '@saymyname/contracts';
import { formatCandidateHeading, formatProgrammeLabel, getInitials } from '../../lib/discover-state';
import { Badge } from '../ui';
import { PixelConnectionIndicator } from '../pixel-signal/PixelSignalStudies';
import {
  CalendarIcon,
  FlagIcon,
  GameIcon,
  HeartHandshakeIcon,
  LockIcon,
  MoreVerticalIcon,
  PhoneIcon,
  ShieldIcon,
  UserIcon,
} from '../icons';

export type ChatModalKind =
  | 'profile'
  | 'call'
  | 'game'
  | 'date'
  | 'relationship'
  | 'unmatch'
  | 'report'
  | 'block'
  | null;

export interface ThreadHeaderProps {
  partner: DiscoveryCandidate;
  callDisabled: boolean;
  realtimeStatus: 'connecting' | 'connected' | 'reconnecting' | 'offline';
  togetherRelationshipStatus: RelationshipStatusDto | null;
  togetherGameSessions: GameSessionDto[];
  togetherVirtualDates: VirtualDateDto[];
  onBackToList: () => void;
  onOpenModal: (modal: Exclude<ChatModalKind, null>) => void;
  onReportConversation: () => void;
}

/**
 * Single-row compact Pixel Signal thread header matching Phase 3 prototype hierarchy:
 * Partner identity + Call + Together dropdown + compact overflow menu (Profile, Unmatch, Report, Block).
 */
export const ThreadHeader: React.FC<ThreadHeaderProps> = ({
  partner,
  callDisabled,
  realtimeStatus,
  togetherRelationshipStatus,
  togetherGameSessions,
  togetherVirtualDates,
  onBackToList,
  onOpenModal,
  onReportConversation,
}) => {
  const [togetherHubOpen, setTogetherHubOpen] = useState(false);
  const [safetyMenuOpen, setSafetyMenuOpen] = useState(false);
  const togetherDropdownRef = useRef<HTMLDivElement | null>(null);
  const safetyDropdownRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!togetherHubOpen && !safetyMenuOpen) return;
    const onPointerDown = (e: MouseEvent) => {
      const target = e.target as Node;
      if (togetherDropdownRef.current && !togetherDropdownRef.current.contains(target)) {
        setTogetherHubOpen(false);
      }
      if (safetyDropdownRef.current && !safetyDropdownRef.current.contains(target)) {
        setSafetyMenuOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setTogetherHubOpen(false);
        setSafetyMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [togetherHubOpen, safetyMenuOpen]);

  const hasActiveGame =
    Array.isArray(togetherGameSessions) &&
    togetherGameSessions.some(
      (g) =>
        g.sessionStatus === GameSessionStatus.INVITED ||
        g.sessionStatus === GameSessionStatus.ACTIVE,
    );
  const hasPlannedDate =
    Array.isArray(togetherVirtualDates) &&
    togetherVirtualDates.some(
      (d) =>
        d.status === VirtualDateStatus.PROPOSED || d.status === VirtualDateStatus.ACCEPTED,
    );
  const partnerPhoto = partner.photos?.[0]?.photoUrl;

  return (
    <>
      <header className="shrink-0 h-16 px-3 sm:px-5 border-b border-[#2B4266] bg-[#0D172A] flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <button
            type="button"
            onClick={onBackToList}
            aria-label="Back to conversations list"
            className="md:hidden min-w-[40px] min-h-[40px] rounded-[8px] border border-[#2B4266] bg-[#14213A] hover:bg-[#1B2C49] text-[#F1F5FB] flex items-center justify-center shrink-0 ps-focus-ring"
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
              <path d="m15 18-6-6 6-6" />
            </svg>
          </button>

          <button
            type="button"
            onClick={() => onOpenModal('profile')}
            aria-label={`Inspect ${partner.displayName} profile`}
            className="hidden sm:flex w-9 h-9 rounded-[8px] bg-[#14213A] border border-[#48699B] items-center justify-center overflow-hidden text-xs font-semibold text-[#F1F5FB] shrink-0 ps-focus-ring"
          >
            {partnerPhoto ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={partnerPhoto} alt={partner.displayName} className="w-full h-full object-cover" />
            ) : (
              <span>{getInitials(partner.displayName)}</span>
            )}
          </button>

          <div className="min-w-0">
            <div className="flex items-center gap-1.5 min-w-0">
              <button
                type="button"
                onClick={() => onOpenModal('profile')}
                className="text-left text-sm sm:text-base font-semibold text-[#F1F5FB] hover:text-[#6BB5FF] truncate transition-colors rounded-[4px] ps-focus-ring"
              >
                {formatCandidateHeading(partner.displayName, partner.age)}
              </button>
              <ShieldIcon size={13} color="#77C5A1" className="shrink-0" aria-label="Verified member" />
              {togetherRelationshipStatus?.isActive && (
                <Badge theme="pixel-signal" variant="verified" size="sm" className="hidden lg:inline-flex">
                  Partner Space
                </Badge>
              )}
              {hasActiveGame && (
                <Badge theme="pixel-signal" variant="accent" size="sm" className="hidden xl:inline-flex">
                  Game Ready
                </Badge>
              )}
              {hasPlannedDate && (
                <Badge theme="pixel-signal" variant="accent" size="sm" className="hidden xl:inline-flex">
                  Date Planned
                </Badge>
              )}
            </div>
            <p className="text-[11px] text-[#8797B0] truncate">
              {formatProgrammeLabel(partner.programmeFamily)}
            </p>
          </div>
        </div>

        {/* Primary Thread Actions + Overflow Safety Menu */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          <button
            type="button"
            onClick={() => onOpenModal('call')}
            disabled={callDisabled}
            title="Audio Call (Requires Mutual Acceptance)"
            data-testid="open-chat-call-btn"
            className="min-h-[38px] px-2.5 sm:px-3 rounded-[8px] border border-[#48699B] bg-[#14213A] hover:bg-[#1B2C49] disabled:opacity-50 disabled:cursor-not-allowed text-xs font-medium text-[#F1F5FB] inline-flex items-center gap-1.5 ps-focus-ring transition-colors"
          >
            <PhoneIcon size={13} aria-hidden="true" />
            <span>Call</span>
          </button>

          <div ref={togetherDropdownRef} className="relative">
            <button
              type="button"
              onClick={() => {
                setSafetyMenuOpen(false);
                setTogetherHubOpen((prev) => !prev);
              }}
              aria-expanded={togetherHubOpen}
              aria-haspopup="menu"
              title="Together Space"
              data-testid="open-together-hub-btn"
              className="min-h-[38px] px-2.5 sm:px-3 rounded-[8px] border border-[#48699B] bg-[#14213A] hover:bg-[#1B2C49] text-xs font-medium text-[#F1F5FB] inline-flex items-center gap-1.5 ps-focus-ring transition-colors"
            >
              <GameIcon size={13} className="hidden sm:inline shrink-0" aria-hidden="true" />
              <span>Together</span>
            </button>

            {togetherHubOpen && (
              <div
                role="menu"
                aria-label="Together Space options"
                className="absolute right-0 mt-2 w-64 rounded-[10px] border border-[#48699B] bg-[#0D172A] shadow-xl z-40 overflow-hidden divide-y divide-[#2B4266]"
              >
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setTogetherHubOpen(false);
                    onOpenModal('game');
                  }}
                  className="w-full px-4 py-3 min-h-[44px] text-left hover:bg-[#14213A] transition-colors flex items-center gap-3 ps-focus-ring"
                >
                  <GameIcon size={16} color="#6BB5FF" aria-hidden="true" />
                  <div>
                    <div className="text-[13px] font-semibold text-[#F1F5FB]">
                      Word Games &amp; Trivia
                    </div>
                    <div className="text-xs text-[#B6C3D6]">Cooperative mini-games</div>
                  </div>
                </button>

                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setTogetherHubOpen(false);
                    onOpenModal('date');
                  }}
                  className="w-full px-4 py-3 min-h-[44px] text-left hover:bg-[#14213A] transition-colors flex items-center gap-3 ps-focus-ring"
                >
                  <CalendarIcon size={16} color="#6BB5FF" aria-hidden="true" />
                  <div>
                    <div className="text-[13px] font-semibold text-[#F1F5FB]">Virtual Date</div>
                    <div className="text-xs text-[#B6C3D6]">Scheduled session proposal</div>
                  </div>
                </button>

                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setTogetherHubOpen(false);
                    onOpenModal('relationship');
                  }}
                  className="w-full px-4 py-3 min-h-[44px] text-left hover:bg-[#14213A] transition-colors flex items-center gap-3 ps-focus-ring"
                >
                  <HeartHandshakeIcon size={16} color="#77C5A1" aria-hidden="true" />
                  <div>
                    <div className="text-[13px] font-semibold text-[#6BB5FF]">
                      Relationship Mode
                    </div>
                    <div className="text-xs text-[#B6C3D6]">Mutual opt-in shared space</div>
                  </div>
                </button>
              </div>
            )}
          </div>

          <div ref={safetyDropdownRef} className="relative">
            <button
              type="button"
              onClick={() => {
                setTogetherHubOpen(false);
                setSafetyMenuOpen((prev) => !prev);
              }}
              aria-expanded={safetyMenuOpen}
              aria-haspopup="menu"
              aria-label="Conversation safety and unmatch actions"
              data-testid="open-chat-safety-menu-btn"
              className="min-w-[38px] min-h-[38px] rounded-[8px] border border-[#2B4266] bg-[#070B16] hover:bg-[#14213A] hover:border-[#48699B] text-[#B6C3D6] hover:text-[#F1F5FB] flex items-center justify-center ps-focus-ring transition-colors"
            >
              <MoreVerticalIcon size={16} aria-hidden="true" />
            </button>

            {safetyMenuOpen && (
              <div
                role="menu"
                aria-label="Safety and profile menu"
                className="absolute right-0 mt-2 w-48 rounded-[10px] border border-[#48699B] bg-[#0D172A] p-1.5 shadow-xl z-40 flex flex-col gap-0.5 text-xs"
              >
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setSafetyMenuOpen(false);
                    onOpenModal('profile');
                  }}
                  className="w-full px-3 py-2.5 min-h-[40px] text-left rounded-[6px] text-[#F1F5FB] hover:bg-[#14213A] flex items-center gap-2.5 ps-focus-ring"
                >
                  <UserIcon size={14} color="#6BB5FF" aria-hidden="true" />
                  <span>View profile</span>
                </button>
                <button
                  type="button"
                  role="menuitem"
                  data-testid="open-chat-unmatch-btn"
                  onClick={() => {
                    setSafetyMenuOpen(false);
                    onOpenModal('unmatch');
                  }}
                  className="w-full px-3 py-2.5 min-h-[40px] text-left rounded-[6px] text-[#B6C3D6] hover:bg-[#14213A] hover:text-[#F1F5FB] flex items-center gap-2.5 ps-focus-ring"
                >
                  <span className="w-3.5 text-center font-mono text-[#8797B0]" aria-hidden="true">×</span>
                  <span>Unmatch</span>
                </button>
                <button
                  type="button"
                  role="menuitem"
                  data-testid="open-chat-report-btn"
                  onClick={() => {
                    setSafetyMenuOpen(false);
                    onReportConversation();
                  }}
                  className="w-full px-3 py-2.5 min-h-[40px] text-left rounded-[6px] text-[#E6BC69] hover:bg-[#2E2412] flex items-center gap-2.5 ps-focus-ring"
                >
                  <FlagIcon size={14} aria-hidden="true" />
                  <span>Report</span>
                </button>
                <button
                  type="button"
                  role="menuitem"
                  data-testid="open-chat-block-btn"
                  onClick={() => {
                    setSafetyMenuOpen(false);
                    onOpenModal('block');
                  }}
                  className="w-full px-3 py-2.5 min-h-[40px] text-left rounded-[6px] text-[#F07878] hover:bg-[#34161D] flex items-center gap-2.5 ps-focus-ring"
                >
                  <ShieldIcon size={14} aria-hidden="true" />
                  <span>Block</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Quiet Single-Line Privacy & Realtime Strip */}
      <div className="shrink-0 px-3 sm:px-5 py-1.5 bg-[#0A1430]/75 border-b border-[#2B4266]/70 text-[11px] text-[#8797B0] flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 min-w-0">
          <LockIcon size={11} color="#6BB5FF" className="shrink-0" aria-hidden="true" />
          <span className="truncate">
            Mutual match active · No default call recording or forced read receipts
          </span>
        </div>
        {realtimeStatus !== 'connected' && (
          <span data-testid="realtime-status-pill" role="status" className="shrink-0">
            {realtimeStatus === 'offline' ? (
              <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-[4px] bg-[#34161D] border border-[#F07878]/45 text-[11px] font-medium text-[#F07878]">
                Offline · Drafts saved
              </span>
            ) : (
              <PixelConnectionIndicator
                status={realtimeStatus === 'reconnecting' ? 'reconnecting' : 'connecting'}
              />
            )}
          </span>
        )}
      </div>
    </>
  );
};
