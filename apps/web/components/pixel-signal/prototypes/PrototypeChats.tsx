'use client';

import React, { useState } from 'react';
import {
  MicIcon,
  MoreVerticalIcon,
  PhoneIcon,
  PlayIcon,
  ShieldIcon,
} from '../../icons';
import { PixelConnectionIndicator, PixelEmptyStateStudy } from '../PixelSignalStudies';
import { usePrototypeChrome } from './PrototypeChromeContext';
import {
  PixelSignalMemberHeader,
  PixelSignalMemberMobileNav,
} from './PixelSignalMemberHeader';
import { MOCK_CHAT_THREADS, type MockChatMessage } from './mock-data';

type ChatPreviewState =
  | 'active'
  | 'incoming-message'
  | 'delivered-message'
  | 'failed-message'
  | 'voice-note'
  | 'incoming-call'
  | 'active-call'
  | 'together-invite'
  | 'empty';

const CHAT_STATES: readonly { id: ChatPreviewState; label: string }[] = [
  { id: 'active', label: 'Active Thread' },
  { id: 'incoming-message', label: 'New Incoming Message' },
  { id: 'delivered-message', label: 'Delivered Message' },
  { id: 'failed-message', label: 'Failed Send + Retry' },
  { id: 'voice-note', label: 'Voice Note Playback' },
  { id: 'incoming-call', label: 'Incoming Call Invite' },
  { id: 'active-call', label: 'Active Audio Call' },
  { id: 'together-invite', label: 'Together Invitation' },
  { id: 'empty', label: 'Empty Chat List' },
];

/**
 * Prototype 5: Chats and Conversation (Phase 3.1 Refined)
 * Viewport-locked shell: Conversation Header + Independently Scrollable Message Stream +
 * Fixed Bottom Composer anchored cleanly above docked mobile BottomNav.
 */
export const PrototypeChats: React.FC = () => {
  const { isPresentation } = usePrototypeChrome();
  const [selectedThreadId, setSelectedThreadId] = useState(MOCK_CHAT_THREADS[0].id);
  const [mobileView, setMobileView] = useState<'list' | 'thread'>('thread');
  const [chatState, setChatState] = useState<ChatPreviewState>('active');
  const [draft, setDraft] = useState('');
  const [safetyMenuOpen, setSafetyMenuOpen] = useState(false);

  const activeThread =
    MOCK_CHAT_THREADS.find((t) => t.id === selectedThreadId) ?? MOCK_CHAT_THREADS[0];

  const baseMessages: MockChatMessage[] = [...activeThread.messages];
  if (chatState === 'incoming-message') {
    baseMessages.push({
      id: 'state-inc',
      sender: 'partner',
      text: 'Just finished uploading the term assignment — free for a 10-minute audio call around 9?',
      timestamp: 'Now',
    });
  } else if (chatState === 'delivered-message') {
    baseMessages.push({
      id: 'state-del',
      sender: 'me',
      text: 'Yes, 9 PM works well. Sending the call invite right before then.',
      timestamp: '21:16',
      deliveryState: 'delivered',
    });
  } else if (chatState === 'failed-message') {
    baseMessages.push({
      id: 'state-fail',
      sender: 'me',
      text: 'Did my note about the quiz review session go through?',
      timestamp: '21:17',
      deliveryState: 'failed',
    });
  }

  const displayedMessages =
    chatState === 'voice-note' ? MOCK_CHAT_THREADS[1].messages : baseMessages;

  return (
    <div className="flex-1 min-h-0 bg-[#070B16] text-[#F1F5FB] font-ui flex flex-col overflow-hidden">
      <PixelSignalMemberHeader activeTab="chats" className="shrink-0" />

      <main className="flex-1 min-h-0 flex flex-col md:ps-container-shell md:py-4 gap-3 overflow-hidden">
        {/* Compact Dev State Switcher — Hidden completely in Presentation Mode */}
        {!isPresentation && (
          <div className="shrink-0 mx-3 md:mx-0 mt-2 md:mt-0 rounded-[10px] border border-[#2B4266] bg-[#0D172A] px-3 py-2 flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-2">
              <span className="font-mono text-[#6BB5FF] uppercase tracking-wider">Chat State</span>
              <span className="hidden sm:inline text-[#8797B0]">· Pixel field intentionally quiet</span>
            </div>
            <select
              aria-label="Chat prototype state preset"
              value={chatState}
              onChange={(e) => setChatState(e.target.value as ChatPreviewState)}
              className="h-9 py-1 rounded-[6px] border border-[#48699B] bg-[#070B16] px-2.5 text-xs leading-normal text-[#F1F5FB]"
            >
              {CHAT_STATES.map((st) => (
                <option key={st.id} value={st.id}>
                  {st.label}
                </option>
              ))}
            </select>
          </div>
        )}

        {chatState === 'empty' ? (
          <div className="flex-1 min-h-0 md:rounded-[12px] md:border border-[#2B4266] bg-[#0D172A] py-12 px-4 flex flex-col items-center justify-center text-center gap-4">
            <PixelEmptyStateStudy preset="no-conversations" />
            <div className="max-w-sm">
              <h1 className="text-lg font-semibold text-[#F1F5FB]">No active conversations yet</h1>
              <p className="text-sm text-[#B6C3D6] mt-1 leading-relaxed">
                Conversations unlock automatically after two peers mutually match. Visit Discover or Matches to begin.
              </p>
            </div>
          </div>
        ) : (
          /* Desktop Split Container / Mobile Clean Single View Switch inside bounded height */
          <div className="flex-1 min-h-0 md:rounded-[12px] border-t md:border border-[#2B4266] bg-[#0D172A] overflow-hidden grid grid-cols-1 md:grid-cols-12">
            {/* Conversation List Pane */}
            <aside
              aria-label="Conversation Threads"
              className={`md:col-span-4 min-h-0 border-b md:border-b-0 md:border-r border-[#2B4266] flex-col bg-[#0A1430]/50 overflow-y-auto ${
                mobileView === 'list' ? 'flex' : 'hidden md:flex'
              }`}
            >
              <div className="px-4 py-3.5 border-b border-[#2B4266] flex items-center justify-between shrink-0">
                <h1 className="text-base font-semibold text-[#F1F5FB]">Chats</h1>
                <span className="text-[11px] font-mono text-[#8797B0]">Mutual matches</span>
              </div>
              <ul className="divide-y divide-[#2B4266]/60">
                {MOCK_CHAT_THREADS.map((thread) => {
                  const selected = thread.id === activeThread.id;
                  return (
                    <li key={thread.id}>
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedThreadId(thread.id);
                          setMobileView('thread');
                        }}
                        className={`w-full text-left px-4 py-3.5 flex items-start gap-3 transition-colors ps-focus-ring ${
                          selected ? 'bg-[#1B2C49]' : 'hover:bg-[#14213A]'
                        }`}
                      >
                        <div className="w-10 h-10 rounded-[8px] bg-[#14213A] border border-[#48699B] flex items-center justify-center text-xs font-semibold text-[#F1F5FB] shrink-0">
                          {thread.partnerInitials}
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-sm font-semibold text-[#F1F5FB] truncate">
                              {thread.partnerName}
                            </span>
                            <span className="text-[11px] text-[#8797B0] shrink-0">
                              {thread.lastTimestamp}
                            </span>
                          </div>
                          <p className="text-xs text-[#B6C3D6] truncate mt-0.5">
                            {thread.lastPreview}
                          </p>
                        </div>
                        {thread.unread && (
                          <span className="w-2 h-2 rounded-full mt-2 bg-[#1677F2] shrink-0" aria-label="Unread message" />
                        )}
                      </button>
                    </li>
                  );
                })}
              </ul>
            </aside>

            {/* Active Conversation Pane — Strictly bounded height so History scrolls & Composer stays anchored */}
            <section
              aria-label="Active Conversation"
              className={`md:col-span-8 min-h-0 h-full flex-col min-w-0 ${
                mobileView === 'thread' ? 'flex' : 'hidden md:flex'
              }`}
            >
              {/* Fixed Conversation Header */}
              <header className="shrink-0 px-3 sm:px-5 h-16 border-b border-[#2B4266] bg-[#0D172A] flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <button
                    type="button"
                    onClick={() => setMobileView('list')}
                    aria-label="Back to chat list"
                    className="md:hidden min-w-[40px] min-h-[40px] rounded-[8px] border border-[#2B4266] bg-[#14213A] text-xs font-medium text-[#F1F5FB] flex items-center justify-center shrink-0 ps-focus-ring"
                  >
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                      <path d="m15 18-6-6 6-6" />
                    </svg>
                  </button>
                  <div className="hidden sm:flex w-9 h-9 rounded-[8px] bg-[#14213A] border border-[#48699B] items-center justify-center text-xs font-semibold text-[#F1F5FB] shrink-0">
                    {activeThread.partnerInitials}
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="text-sm sm:text-base font-semibold text-[#F1F5FB] truncate">
                        {activeThread.partnerName}
                      </span>
                      <ShieldIcon size={13} color="#77C5A1" aria-label="Verified member" />
                    </div>
                    <p className="text-[11px] text-[#8797B0] truncate">
                      {activeThread.partnerProgramme}
                    </p>
                  </div>
                </div>

                {/* Primary Thread Actions + Secondary Overflow Menu */}
                <div className="flex items-center gap-1 sm:gap-2 shrink-0 relative">
                  <button
                    type="button"
                    onClick={() => setChatState('incoming-call')}
                    className="min-h-[38px] px-2.5 sm:px-3 rounded-[8px] border border-[#48699B] bg-[#14213A] hover:bg-[#1B2C49] text-xs font-medium text-[#F1F5FB] inline-flex items-center gap-1.5 ps-focus-ring"
                  >
                    <PhoneIcon size={13} aria-hidden="true" />
                    <span>Call</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setChatState('together-invite')}
                    className="min-h-[38px] px-2.5 sm:px-3 rounded-[8px] border border-[#48699B] bg-[#14213A] hover:bg-[#1B2C49] text-xs font-medium text-[#F1F5FB] ps-focus-ring"
                  >
                    Together
                  </button>
                  <button
                    type="button"
                    onClick={() => setSafetyMenuOpen((prev) => !prev)}
                    aria-expanded={safetyMenuOpen}
                    aria-label="Conversation safety and unmatch actions"
                    className="min-w-[38px] min-h-[38px] rounded-[8px] border border-[#2B4266] bg-[#070B16] text-sm text-[#B6C3D6] hover:text-[#F1F5FB] flex items-center justify-center ps-focus-ring"
                  >
                    <MoreVerticalIcon size={17} aria-hidden="true" />
                  </button>
                  {safetyMenuOpen && (
                    <div className="absolute right-0 top-12 w-40 rounded-[8px] border border-[#48699B] bg-[#14213A] p-1.5 shadow-lg z-30 flex flex-col text-xs">
                      <button type="button" onClick={() => setSafetyMenuOpen(false)} className="px-3 py-2 text-left rounded text-[#B6C3D6] hover:bg-[#1B2C49]">
                        Unmatch
                      </button>
                      <button type="button" onClick={() => setSafetyMenuOpen(false)} className="px-3 py-2 text-left rounded text-[#B6C3D6] hover:bg-[#1B2C49]">
                        Report
                      </button>
                      <button type="button" onClick={() => setSafetyMenuOpen(false)} className="px-3 py-2 text-left rounded text-[#F07878] hover:bg-[#34161D]">
                        Block
                      </button>
                    </div>
                  )}
                </div>
              </header>

              {/* Contextual Consent Banners */}
              {chatState === 'incoming-call' && (
                <div className="shrink-0 mx-3 sm:mx-4 mt-2.5 p-3 rounded-[10px] border border-[#48699B] bg-[#14213A] flex flex-wrap items-center justify-between gap-2.5">
                  <div>
                    <p className="text-xs font-semibold text-[#F1F5FB]">
                      Incoming audio call invitation from {activeThread.partnerName}
                    </p>
                    <p className="text-[11px] text-[#B6C3D6]">Audio-only · Consent required · No default recording</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button type="button" onClick={() => setChatState('active')} className="min-h-[36px] px-3 rounded-[6px] border border-[#48699B] text-xs text-[#F1F5FB]">
                      Decline
                    </button>
                    <button type="button" onClick={() => setChatState('active-call')} className="min-h-[36px] px-3.5 rounded-[6px] bg-[#1263CC] text-xs font-semibold text-white">
                      Accept Audio
                    </button>
                  </div>
                </div>
              )}

              {chatState === 'active-call' && (
                <div className="shrink-0 mx-3 sm:mx-4 mt-2.5 p-3 rounded-[10px] border border-[#77C5A1]/40 bg-[#132B24]/60 flex flex-wrap items-center justify-between gap-2.5">
                  <div className="flex items-center gap-3 flex-wrap">
                    <PixelConnectionIndicator status="connected" />
                    <span className="text-xs font-mono text-[#F1F5FB]">04:18 · Audio-only · No recording</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <button type="button" className="min-h-[36px] px-3 rounded-[6px] border border-[#48699B] bg-[#14213A] text-xs text-[#F1F5FB]">
                      Mute
                    </button>
                    <button type="button" onClick={() => setChatState('active')} className="min-h-[36px] px-3 rounded-[6px] bg-[#34161D] border border-[#F07878]/50 text-xs font-medium text-[#F07878]">
                      End Call
                    </button>
                  </div>
                </div>
              )}

              {chatState === 'together-invite' && (
                <div className="shrink-0 mx-3 sm:mx-4 mt-2.5 p-3 rounded-[10px] border border-[#6489C4] bg-[#14213A] flex flex-wrap items-center justify-between gap-2.5">
                  <div>
                    <p className="text-xs font-semibold text-[#F1F5FB]">Together Invitation · Prompt Deck</p>
                    <p className="text-[11px] text-[#B6C3D6]">Explicit acceptance required before entering shared space.</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button type="button" onClick={() => setChatState('active')} className="min-h-[36px] px-3 rounded-[6px] border border-[#48699B] text-xs text-[#B6C3D6]">
                      Not Now
                    </button>
                    <button type="button" onClick={() => setChatState('active')} className="min-h-[36px] px-3.5 rounded-[6px] bg-[#1263CC] text-xs font-semibold text-white">
                      Accept Together
                    </button>
                  </div>
                </div>
              )}

              {/* Independently Scrollable Message History */}
              <div
                data-testid="ps-chats-message-stream"
                className="flex-1 min-h-0 p-3.5 sm:p-5 flex flex-col gap-3 overflow-y-auto bg-[#070B16]/60"
              >
                {displayedMessages.map((msg) => {
                  const isMe = msg.sender === 'me';
                  return (
                    <div
                      key={msg.id}
                      className={`flex flex-col gap-1 max-w-[85%] sm:max-w-[70%] ${
                        isMe ? 'self-end items-end' : 'self-start items-start'
                      }`}
                    >
                      <div
                        className={`px-3.5 py-2.5 rounded-[12px] text-sm leading-relaxed break-words ${
                          isMe
                            ? 'bg-[#1B2C49] border border-[#48699B]/70 text-[#F1F5FB] rounded-br-[4px]'
                            : 'bg-[#14213A] border border-[#2B4266] text-[#F1F5FB] rounded-bl-[4px]'
                        }`}
                      >
                        {msg.voiceNote ? (
                          <div className="flex items-center gap-3 min-w-[200px]">
                            <button
                              type="button"
                              aria-label="Play voice note preview"
                              className="w-8 h-8 rounded-[6px] bg-[#1263CC] text-white text-xs flex items-center justify-center shrink-0"
                            >
                              <PlayIcon size={13} color="#FFFFFF" fill="#FFFFFF" aria-hidden="true" />
                            </button>
                            <div className="flex items-center gap-1 flex-1" aria-hidden="true">
                              {msg.voiceNote.bars.map((h, i) => (
                                <span
                                  key={i}
                                  className="w-1 bg-[#6BB5FF]"
                                  style={{ height: `${Math.max(4, Math.round((h / 100) * 18))}px` }}
                                />
                              ))}
                            </div>
                            <span className="text-[11px] font-mono text-[#B6C3D6] shrink-0">
                              {msg.voiceNote.durationLabel}
                            </span>
                          </div>
                        ) : (
                          <span>{msg.text}</span>
                        )}
                      </div>

                      <div className="flex items-center gap-2 text-[11px] text-[#8797B0] px-1">
                        <span>{msg.timestamp}</span>
                        {msg.deliveryState === 'delivered' && <span>· Delivered</span>}
                        {msg.deliveryState === 'failed' && (
                          <button type="button" className="text-[#F07878] hover:underline font-medium">
                            Not sent · Retry
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Anchored Composer Bar — Always visible directly above BottomNav / viewport base */}
              <form
                data-testid="ps-chats-composer"
                onSubmit={(e) => {
                  e.preventDefault();
                  setDraft('');
                }}
                className="shrink-0 p-2.5 sm:p-3.5 border-t border-[#2B4266] bg-[#0D172A] flex items-end gap-2"
              >
                <button
                  type="button"
                  onClick={() => setChatState('voice-note')}
                  aria-label="Voice note entry point"
                  title="Voice note entry (max 60s)"
                  className="min-w-[44px] min-h-[44px] rounded-[8px] border border-[#48699B] bg-[#14213A] text-xs font-medium text-[#B6C3D6] hover:text-[#F1F5FB] flex items-center justify-center shrink-0 ps-focus-ring"
                >
                  <MicIcon size={17} aria-hidden="true" />
                </button>
                <textarea
                  rows={1}
                  aria-label="Write a private message"
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  placeholder="Write a message..."
                  className="flex-1 min-w-0 min-h-[44px] max-h-28 resize-none rounded-[8px] border border-[#48699B] bg-[#070B16] px-3.5 py-2.5 text-sm leading-snug text-[#F1F5FB] placeholder-[#8797B0] focus:outline-none focus:border-[#5CB8FF]"
                />
                <button
                  type="submit"
                  disabled={draft.trim().length === 0}
                  className="min-h-[44px] px-4 rounded-[8px] bg-[#1263CC] hover:bg-[#0F56B5] disabled:bg-[#14213A] disabled:text-[#8797B0] disabled:cursor-not-allowed text-white text-sm font-semibold transition-colors shrink-0 ps-focus-ring"
                >
                  Send
                </button>
              </form>
            </section>
          </div>
        )}
      </main>

      <PixelSignalMemberMobileNav activeTab="chats" className="shrink-0" />
    </div>
  );
};
