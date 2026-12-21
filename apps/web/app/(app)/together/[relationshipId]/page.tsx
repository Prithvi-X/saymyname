'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import {
  Button,
  EmptyState,
  FormField,
  MemberShell,
  SegmentedControl,
  SurfaceCard,
  memberInputClassName,
  memberTextareaClassName,
} from '../../../../components/ui';

type SpaceTab = 'memories' | 'bucket' | 'letters';

interface SpaceOverview {
  relationshipId: string;
  countdown: { title: string; targetDate: string } | null;
  dailyPrompt: {
    utcDayKey: string;
    promptText: string;
    myAnswer: string | null;
    partnerAnswered: boolean;
    partnerAnswer: string | null;
    unlocked: boolean;
  };
  memories: Array<{ id: string; title: string; caption: string | null; memoryDate: string; isMine: boolean }>;
  bucketItems: Array<{ id: string; title: string; isCompleted: boolean }>;
  notes: Array<{
    id: string;
    title: string;
    authorIsMe: boolean;
    unlockAt: string;
    isUnlocked: boolean;
    body: string | null;
  }>;
}

export default function RelationshipSpacePage() {
  const params = useParams<{ relationshipId: string }>();
  const relationshipId = params?.relationshipId;

  const [space, setSpace] = useState<SpaceOverview | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [tab, setTab] = useState<SpaceTab>('memories');
  const [promptDraft, setPromptDraft] = useState('');
  const [bucketDraft, setBucketDraft] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const loadSpace = useCallback(async () => {
    if (!relationshipId) return;
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/bff/v1/together/relationships/${encodeURIComponent(relationshipId)}/space`, {
        cache: 'no-store',
      });
      if (!res.ok) {
        throw new Error('This Relationship Mode space is unavailable.');
      }
      const data = (await res.json()) as SpaceOverview;
      setSpace(data);
      setPromptDraft(data.dailyPrompt.myAnswer || '');
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Unable to load Relationship Mode space.');
    } finally {
      setLoading(false);
    }
  }, [relationshipId]);

  useEffect(() => {
    void loadSpace();
  }, [loadSpace]);

  const handlePromptSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!relationshipId || !promptDraft.trim()) return;
    setSubmitting(true);
    try {
      await fetch(`/api/bff/v1/together/relationships/${encodeURIComponent(relationshipId)}/daily-prompt`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ answerText: promptDraft.trim() }),
      });
      await loadSpace();
    } finally {
      setSubmitting(false);
    }
  };

  const handleAddBucket = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!relationshipId || !bucketDraft.trim()) return;
    setSubmitting(true);
    try {
      await fetch(`/api/bff/v1/together/relationships/${encodeURIComponent(relationshipId)}/bucket-list`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title: bucketDraft.trim() }),
      });
      setBucketDraft('');
      await loadSpace();
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleBucket = async (itemId: string) => {
    if (!relationshipId) return;
    await fetch(
      `/api/bff/v1/together/relationships/${encodeURIComponent(relationshipId)}/bucket-list/${encodeURIComponent(itemId)}`,
      { method: 'PATCH' },
    );
    await loadSpace();
  };

  if (loading) {
    return (
      <MemberShell maxWidth="md">
        <p className="text-sm text-[#6F7A87] py-12 text-center">Loading Together Space...</p>
      </MemberShell>
    );
  }

  if (error || !space) {
    return (
      <MemberShell maxWidth="sm">
        <EmptyState
          theme="pixel-signal"
          title="Space unavailable"
          description={error || 'Relationship Mode must be mutually active to view this space.'}
          actionLabel="Back to Chats"
          onAction={() => {
            window.location.href = '/chats';
          }}
        />
      </MemberShell>
    );
  }

  const daysUntil = space.countdown
    ? Math.max(0, Math.ceil((new Date(space.countdown.targetDate).getTime() - Date.now()) / 86_400_000))
    : null;

  return (
    <MemberShell maxWidth="md" className="max-w-[760px] flex flex-col gap-6">
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.07] pb-4">
        <div>
          <p className="text-[12px] text-[#6DBE98] font-medium">Relationship Mode</p>
          <h1 className="text-2xl font-semibold text-[#F0F1EE] tracking-tight">Together Space</h1>
        </div>
        <Link
          href="/chats"
          className="text-[13px] font-medium text-[#A6B0BC] hover:text-[#F0F1EE] transition-colors"
        >
          Back to Chat
        </Link>
      </header>

      {/* Next-Meeting Countdown */}
      {space.countdown && daysUntil !== null && (
        <SurfaceCard padding="md" className="flex items-center justify-between gap-4">
          <div>
            <p className="text-[12px] text-[#6F7A87]">Next meeting</p>
            <p className="text-[16px] font-semibold text-[#F0F1EE] mt-0.5">{space.countdown.title}</p>
          </div>
          <div className="text-right shrink-0">
            <span className="text-2xl font-semibold text-[#F0F1EE] tabular-nums">{daysUntil}</span>
            <p className="text-[11.5px] text-[#6F7A87]">{daysUntil === 1 ? 'day' : 'days'}</p>
          </div>
        </SurfaceCard>
      )}

      {/* Today's Question (Reciprocity Locked) */}
      <SurfaceCard padding="md" className="flex flex-col gap-4">
        <div>
          <p className="text-[12px] text-[#6F7A87]">Today&apos;s question</p>
          <h2 className="text-[16px] font-semibold text-[#F0F1EE] mt-1">
            {space.dailyPrompt.promptText}
          </h2>
        </div>

        {space.dailyPrompt.unlocked ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-white/[0.07]">
            <div>
              <p className="text-[11.5px] text-[#6F7A87] mb-1">Your answer</p>
              <p className="text-[14px] text-[#F0F1EE] leading-relaxed">{space.dailyPrompt.myAnswer}</p>
            </div>
            <div>
              <p className="text-[11.5px] text-[#6F7A87] mb-1">Partner&apos;s answer</p>
              <p className="text-[14px] text-[#F0F1EE] leading-relaxed">{space.dailyPrompt.partnerAnswer}</p>
            </div>
          </div>
        ) : (
          <form onSubmit={handlePromptSubmit} className="flex flex-col gap-3">
            <FormField
              label={
                space.dailyPrompt.myAnswer
                  ? 'Waiting for your partner to answer so both unlock together.'
                  : 'Both answers unlock together once you both reply.'
              }
              htmlFor="daily-prompt-answer"
            >
              <textarea
                id="daily-prompt-answer"
                rows={2}
                maxLength={400}
                value={promptDraft}
                onChange={(e) => setPromptDraft(e.target.value)}
                placeholder="Write a short note..."
                className={memberTextareaClassName}
              />
            </FormField>
            <div className="flex justify-end">
              <Button theme="pixel-signal" type="submit" variant="primary" size="sm" isLoading={submitting}>
                {space.dailyPrompt.myAnswer ? 'Update Answer' : 'Share Answer'}
              </Button>
            </div>
          </form>
        )}
      </SurfaceCard>

      {/* Tabs: Memories | Bucket List | Letters */}
      <SegmentedControl
        ariaLabel="Together space sections"
        value={tab}
        onChange={setTab}
        options={[
          { value: 'memories', label: 'Memories' },
          { value: 'bucket', label: 'Bucket List' },
          { value: 'letters', label: 'Letters' },
        ]}
      />

      {tab === 'memories' && (
        space.memories.length === 0 ? (
          <EmptyState
            theme="pixel-signal"
            title="No memories saved yet"
            description="Save small milestones and shared moments from your time together."
          />
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {space.memories.map((m) => (
              <SurfaceCard key={m.id} padding="sm" className="flex flex-col gap-1">
                <p className="text-[11.5px] text-[#6F7A87] tabular-nums">{m.memoryDate}</p>
                <p className="text-[14.5px] font-semibold text-[#F0F1EE]">{m.title}</p>
                {m.caption && <p className="text-[13px] text-[#A6B0BC]">{m.caption}</p>}
              </SurfaceCard>
            ))}
          </div>
        )
      )}

      {tab === 'bucket' && (
        <SurfaceCard padding="md" className="flex flex-col gap-4">
          <form onSubmit={handleAddBucket} className="flex gap-2">
            <input
              type="text"
              value={bucketDraft}
              onChange={(e) => setBucketDraft(e.target.value)}
              placeholder="Add something to do together..."
              maxLength={120}
              className={memberInputClassName}
            />
            <Button theme="pixel-signal" type="submit" variant="primary" size="sm" isLoading={submitting}>
              Add
            </Button>
          </form>
          {space.bucketItems.length === 0 ? (
            <p className="text-[13px] text-[#6F7A87]">No items yet.</p>
          ) : (
            <ul className="divide-y divide-white/[0.07]">
              {space.bucketItems.map((item) => (
                <li key={item.id} className="py-2.5 flex items-center gap-3">
                  <input
                    type="checkbox"
                    checked={item.isCompleted}
                    onChange={() => void handleToggleBucket(item.id)}
                    className="w-4 h-4 accent-[#2F7CF6] shrink-0"
                  />
                  <span
                    className={`text-[13.5px] ${
                      item.isCompleted ? 'line-through text-[#6F7A87]' : 'text-[#F0F1EE]'
                    }`}
                  >
                    {item.title}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </SurfaceCard>
      )}

      {tab === 'letters' && (
        space.notes.length === 0 ? (
          <EmptyState
            theme="pixel-signal"
            title="No scheduled letters yet"
            description="Write a note to unlock on a future date like an exam finish or anniversary."
          />
        ) : (
          <div className="flex flex-col gap-3">
            {space.notes.map((n) => (
              <SurfaceCard key={n.id} padding="md" className="flex flex-col gap-1.5">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-[14.5px] font-semibold text-[#F0F1EE]">{n.title}</p>
                  <span className="text-[11.5px] text-[#6F7A87] tabular-nums">
                    {n.isUnlocked ? 'Unlocked' : `Opens ${new Date(n.unlockAt).toLocaleDateString()}`}
                  </span>
                </div>
                {n.body ? (
                  <p className="text-[13.5px] text-[#A6B0BC] leading-relaxed whitespace-pre-wrap">{n.body}</p>
                ) : (
                  <p className="text-[12.5px] text-[#6F7A87]">Sealed until the unlock date.</p>
                )}
              </SurfaceCard>
            ))}
          </div>
        )
      )}
    </MemberShell>
  );
}
