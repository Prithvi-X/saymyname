'use client';

import React from 'react';
import type { ConversationListItem } from '../../lib/api';
import { getInitials } from '../../lib/discover-state';
import { formatMatchDate } from '../../lib/matches-state';
import { Badge } from '../ui';

export interface ConversationListPaneProps {
  conversationsCount: number;
  filteredConversations: ConversationListItem[];
  activeConversationId: string | null;
  connectionEndedNotice: boolean;
  mobileShowThread: boolean;
  searchQuery: string;
  onSearchChange: (value: string) => void;
  onSelectConversation: (conv: ConversationListItem) => void;
}

/**
 * Pixel Signal left-rail conversation inbox.
 * Collapses cleanly via mobileShowThread on screens below 768px.
 */
export const ConversationListPane: React.FC<ConversationListPaneProps> = ({
  conversationsCount,
  filteredConversations,
  activeConversationId,
  connectionEndedNotice,
  mobileShowThread,
  searchQuery,
  onSearchChange,
  onSelectConversation,
}) => {
  return (
    <aside
      aria-label="Conversation channels"
      className={`${
        mobileShowThread ? 'hidden md:flex' : 'flex'
      } md:col-span-4 border-b md:border-b-0 md:border-r border-[#2B4266] bg-[#0A1430]/55 flex-col min-h-0`}
    >
      <div className="px-4 sm:px-5 py-3.5 border-b border-[#2B4266] flex flex-col gap-3 shrink-0">
        <div className="flex items-center justify-between gap-2">
          <div>
            <span className="inline-flex items-center gap-1.5 text-[11px] font-mono uppercase tracking-[0.12em] text-[#6BB5FF]">
              <span className="w-1.5 h-1.5 bg-[#1263CC] shrink-0" aria-hidden="true" />
              Mutual matches
            </span>
            <h1 className="text-lg font-semibold text-[#F1F5FB] tracking-tight mt-0.5">
              Chats
            </h1>
          </div>
          <Badge theme="pixel-signal" variant="neutral" size="sm">
            {conversationsCount} active
          </Badge>
        </div>

        {conversationsCount > 2 && (
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Filter conversations..."
            aria-label="Filter conversations"
            className="w-full h-10 px-3 rounded-[8px] bg-[#070B16] border border-[#6489C4] text-sm text-[#F1F5FB] placeholder:text-[#8797B0] focus-visible:outline-none focus:border-[#5CB8FF] transition-colors"
          />
        )}
      </div>

      <ul className="flex-1 min-h-0 overflow-y-auto divide-y divide-[#2B4266]/60">
        {filteredConversations.length === 0 ? (
          <li className="p-6 text-sm text-[#8797B0] text-center">
            No conversations match &ldquo;{searchQuery}&rdquo;.
          </li>
        ) : (
          filteredConversations.map((c) => {
            const isSelected =
              !connectionEndedNotice && activeConversationId === c.conversationId;
            const photo = c.profile.photos?.[0]?.photoUrl;

            return (
              <li key={c.conversationId}>
                <button
                  type="button"
                  data-testid={`conversation-item-${c.conversationId}`}
                  onClick={() => onSelectConversation(c)}
                  className={`w-full text-left px-4 py-3.5 min-h-[68px] flex items-center gap-3 transition-colors ps-focus-ring ${
                    isSelected
                      ? 'bg-[#1B2C49]'
                      : 'bg-transparent hover:bg-[#14213A]'
                  }`}
                >
                  {photo ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={photo}
                      alt={c.profile.displayName}
                      className="w-10 h-10 rounded-[8px] object-cover shrink-0 border border-[#48699B]"
                    />
                  ) : (
                    <div className="w-10 h-10 rounded-[8px] bg-[#14213A] border border-[#48699B] text-[#F1F5FB] flex items-center justify-center font-semibold text-xs shrink-0">
                      {getInitials(c.profile.displayName)}
                    </div>
                  )}

                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-semibold text-[#F1F5FB] truncate">
                        {c.profile.displayName}
                      </span>
                      <span className="text-[11px] text-[#8797B0] shrink-0 tabular-nums">
                        {formatMatchDate(c.lastMessageAt || c.matchedAt)}
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-2 mt-0.5">
                      <p className="text-xs text-[#B6C3D6] truncate">
                        {c.lastMessage
                          ? `${c.lastMessage.isOwn ? 'You: ' : ''}${c.lastMessage.previewText}`
                          : 'Mutual match unlocked'}
                      </p>
                      {c.unreadCount > 0 && (
                        <span
                          data-testid={`unread-badge-${c.conversationId}`}
                          aria-label={`${c.unreadCount} unread message${c.unreadCount === 1 ? '' : 's'}`}
                          className="inline-flex items-center gap-1 shrink-0"
                        >
                          <span className="w-[7px] h-[7px] rounded-[1.5px] bg-[#E87A9F]" />
                          {c.unreadCount >= 2 && (
                            <span className="w-[7px] h-[7px] rounded-[1.5px] bg-[#E87A9F]" />
                          )}
                          {c.unreadCount >= 3 && (
                            <span className="w-[7px] h-[7px] rounded-[1.5px] bg-[#38D8E6]" />
                          )}
                        </span>
                      )}
                    </div>
                  </div>
                </button>
              </li>
            );
          })
        )}
      </ul>
    </aside>
  );
};
