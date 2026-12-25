'use client';

import React, { useMemo, useRef, useState } from 'react';
import { validateCustomInterest } from '@saymyname/validation';
import { Badge, Button, Input, InterestIcon } from '../ui';
import { CheckIcon, XIcon } from '../icons';
import {
  INTENTION_OPTIONS,
  MAX_BIO_LENGTH,
  MAX_INTERESTS_SELECTED,
  MAX_PROMPTS_ANSWERED,
  PROGRAMME_LABELS,
  STUDY_LEVEL_OPTIONS,
  type InterestItem,
  type PromptAnswerEntry,
  type PromptItem,
} from './types';

export interface ProfileEditorSectionProps {
  displayName: string;
  programmeFamily: string;
  currentTerm: string;
  locationCity: string;
  locationState: string;
  ageDisplayMode: 'hidden' | 'show_calculated_age';
  intention: string;
  bio: string;
  selectedInterests: string[];
  catalogInterests: InterestItem[];
  promptAnswers: PromptAnswerEntry[];
  catalogPrompts: PromptItem[];
  isProfileDirty: boolean;
  isSaving: boolean;
  saveError: string | null;
  saveFeedback: string | null;
  saveActionBarRef?: React.RefObject<HTMLDivElement | null>;
  onChangeDisplayName: (value: string) => void;
  onChangeTerm: (value: string) => void;
  onChangeCity: (value: string) => void;
  onChangeState: (value: string) => void;
  onChangeAgeDisplayMode: (mode: 'hidden' | 'show_calculated_age') => void;
  onChangeIntention: (value: string) => void;
  onChangeBio: (value: string) => void;
  onToggleInterest: (name: string) => void;
  onReorderInterests?: (ordered: string[]) => void;
  onAddPrompt: (prompt: PromptItem) => void;
  onChangePromptAnswer: (index: number, answerText: string) => void;
  onRemovePrompt: (index: number) => void;
  onSubmit: (e: React.FormEvent) => void;
  onOpenPreview: () => void;
}

/**
 * Pixel Signal Public Identity, Biography, Interests, and Prompts Form.
 * Retains entered data on validation or server failure and never fakes auto-save.
 */
export const ProfileEditorSection: React.FC<ProfileEditorSectionProps> = ({
  displayName,
  programmeFamily,
  currentTerm,
  locationCity,
  locationState,
  ageDisplayMode,
  intention,
  bio,
  selectedInterests,
  catalogInterests,
  promptAnswers,
  catalogPrompts,
  isProfileDirty,
  isSaving,
  saveError,
  saveFeedback,
  saveActionBarRef,
  onChangeDisplayName,
  onChangeTerm,
  onChangeCity,
  onChangeState,
  onChangeAgeDisplayMode,
  onChangeIntention,
  onChangeBio,
  onToggleInterest,
  onReorderInterests,
  onAddPrompt,
  onChangePromptAnswer,
  onRemovePrompt,
  onSubmit,
  onOpenPreview,
}) => {
  const [interestSearch, setInterestSearch] = useState('');
  const [interestError, setInterestError] = useState<string | null>(null);
  const [activeInterestCategory, setActiveInterestCategory] = useState<string>('all');
  const [showAllCategories, setShowAllCategories] = useState(false);
  const [draggingIntIdx, setDraggingIntIdx] = useState<number | null>(null);
  const [dragOverIntIdx, setDragOverIntIdx] = useState<number | null>(null);
  const [dragIntOffset, setDragIntOffset] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const dragIntStartRef = useRef<{ x: number; y: number; index: number } | null>(null);
  const dragOverIntRef = useRef<number | null>(null);
  const interestChipRefs = useRef<(HTMLDivElement | null)[]>([]);

  const canDragInterests = Boolean(onReorderInterests) && selectedInterests.length > 1;

  const handleInterestPointerDown = (e: React.PointerEvent<HTMLDivElement>, index: number) => {
    if (!canDragInterests) return;
    if ((e.target as HTMLElement)?.closest('button')) return;
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    e.currentTarget.setPointerCapture(e.pointerId);
    dragIntStartRef.current = { x: e.clientX, y: e.clientY, index };
    dragOverIntRef.current = index;
    setDraggingIntIdx(index);
    setDragOverIntIdx(index);
    setDragIntOffset({ x: 0, y: 0 });
  };

  const handleInterestPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const start = dragIntStartRef.current;
    if (!start) return;
    setDragIntOffset({ x: e.clientX - start.x, y: e.clientY - start.y });

    for (let i = 0; i < selectedInterests.length; i++) {
      if (i === start.index) continue;
      const el = interestChipRefs.current[i];
      if (!el) continue;
      const rect = el.getBoundingClientRect();
      if (
        e.clientX >= rect.left &&
        e.clientX <= rect.right &&
        e.clientY >= rect.top &&
        e.clientY <= rect.bottom
      ) {
        dragOverIntRef.current = i;
        setDragOverIntIdx(i);
        return;
      }
    }
  };

  const finishInterestDrag = () => {
    const start = dragIntStartRef.current;
    const targetIdx = dragOverIntRef.current;
    if (start && onReorderInterests && targetIdx !== null && targetIdx !== start.index) {
      const next = [...selectedInterests];
      const [moved] = next.splice(start.index, 1);
      next.splice(targetIdx, 0, moved);
      onReorderInterests(next);
    }
    dragIntStartRef.current = null;
    dragOverIntRef.current = null;
    setDraggingIntIdx(null);
    setDragOverIntIdx(null);
    setDragIntOffset({ x: 0, y: 0 });
  };

  const INTEREST_CATEGORIES = [
    { id: 'all', label: 'All' },
    { id: 'academic', label: 'Tech & BS' },
    { id: 'culture', label: 'Arts & Media' },
    { id: 'lifestyle', label: 'Food & Life' },
    { id: 'sports', label: 'Sports' },
    { id: 'hobbies', label: 'Hobbies' },
  ];

  const normalizedQuery = interestSearch.trim().replace(/\s+/g, ' ');
  const canAddCustom = useMemo(() => {
    if (normalizedQuery.length < 2 || normalizedQuery.length > 24) return false;
    if (selectedInterests.length >= MAX_INTERESTS_SELECTED) return false;
    const lower = normalizedQuery.toLowerCase();
    const inSelected = selectedInterests.some((n) => n.toLowerCase() === lower);
    const inCatalog = catalogInterests.some((i) => i.name.toLowerCase() === lower);
    return !inSelected && !inCatalog;
  }, [normalizedQuery, selectedInterests, catalogInterests]);

  const CATEGORY_GROUPS = [
    { id: 'academic', label: 'Tech & BS' },
    { id: 'culture', label: 'Arts & Media' },
    { id: 'lifestyle', label: 'Food & Life' },
    { id: 'sports', label: 'Sports' },
    { id: 'hobbies', label: 'Hobbies' },
  ];
  const INITIAL_VISIBLE_CATEGORIES = 2;

  const groupedCatalog = useMemo(() => {
    const q = normalizedQuery.toLowerCase();
    return CATEGORY_GROUPS.map((group) => ({
      ...group,
      items: catalogInterests.filter((item) => {
        const rawCat = (item.category || 'hobbies').toLowerCase();
        if (rawCat === 'member') return false;
        const normalizedCat = CATEGORY_GROUPS.some((g) => g.id === rawCat) ? rawCat : 'hobbies';
        if (normalizedCat !== group.id) return false;
        if (q && !item.name.toLowerCase().includes(q)) return false;
        return true;
      }),
    })).filter((g) => g.items.length > 0);
  }, [catalogInterests, normalizedQuery]);

  const visibleGroups = useMemo(() => {
    if (normalizedQuery) return groupedCatalog;
    if (activeInterestCategory !== 'all') {
      return groupedCatalog.filter((g) => g.id === activeInterestCategory);
    }
    return showAllCategories
      ? groupedCatalog
      : groupedCatalog.slice(0, INITIAL_VISIBLE_CATEGORIES);
  }, [groupedCatalog, normalizedQuery, activeInterestCategory, showAllCategories]);

  const hiddenCategoryCount =
    !normalizedQuery && activeInterestCategory === 'all' && !showAllCategories
      ? Math.max(0, groupedCatalog.length - INITIAL_VISIBLE_CATEGORIES)
      : 0;

  const handleAddCustomInterest = () => {
    if (!canAddCustom) return;
    const checked = validateCustomInterest(normalizedQuery);
    if (!checked.ok) {
      setInterestError(checked.reason);
      return;
    }
    setInterestError(null);
    onToggleInterest(checked.value);
    setInterestSearch('');
  };

  return (
    <form
      onSubmit={onSubmit}
      noValidate
      data-testid="profile-edit-form"
      className="rounded-[12px] border border-[#2B4266] bg-[#0D172A] divide-y divide-[#2B4266] overflow-hidden"
    >
      {/* Section 1: Public Identity & Academics */}
      <div id="profile-section-identity" className="scroll-mt-28 lg:scroll-mt-24 p-5 sm:p-6 flex flex-col gap-5">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#2B4266]">
          <h2 className="text-lg font-semibold text-[#F1F5FB]">
            Public Identity &amp; Academics
          </h2>
          <Badge theme="pixel-signal" variant="neutral" size="sm">
            Visible in Discover
          </Badge>
        </div>

        <Input
          theme="pixel-signal"
          id="profile-display-name"
          label="Preferred Display Name"
          type="text"
          value={displayName}
          onChange={(e) => onChangeDisplayName(e.target.value)}
          placeholder="e.g. Ananya"
          maxLength={50}
          required
          helperText="How peers address you. Roll numbers, account IDs, or email addresses are prohibited."
        />

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Input
            theme="pixel-signal"
            id="profile-track-locked"
            label="Verified Academic Programme"
            type="text"
            value={PROGRAMME_LABELS[programmeFamily] || programmeFamily}
            disabled
            helperText="Locked to verified institutional record."
          />

          <div className="flex flex-col gap-1.5">
            <label htmlFor="profile-term-select" className="text-[13px] font-medium text-[#B6C3D6]">
              Current Study Level / Term
            </label>
            <select
              id="profile-term-select"
              value={currentTerm}
              onChange={(e) => onChangeTerm(e.target.value)}
              className="w-full px-3.5 h-12 rounded-[8px] bg-[#070B16] border border-[#6489C4] hover:border-[#85A6DA] text-sm text-[#F1F5FB] focus-visible:outline-none focus:border-[#5CB8FF] focus:ring-1 focus:ring-[#5CB8FF] transition-colors"
            >
              {STUDY_LEVEL_OPTIONS.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <Input
            theme="pixel-signal"
            id="profile-city"
            label="City (Coarse)"
            type="text"
            value={locationCity}
            onChange={(e) => onChangeCity(e.target.value)}
            placeholder="e.g. Bengaluru"
            maxLength={60}
          />
          <Input
            theme="pixel-signal"
            id="profile-state"
            label="State"
            type="text"
            value={locationState}
            onChange={(e) => onChangeState(e.target.value)}
            placeholder="e.g. Karnataka"
            maxLength={60}
          />
          <div className="flex flex-col gap-1.5">
            <label htmlFor="profile-age-mode" className="text-[13px] font-medium text-[#B6C3D6]">
              Age Display
            </label>
            <select
              id="profile-age-mode"
              value={ageDisplayMode}
              onChange={(e) =>
                onChangeAgeDisplayMode(e.target.value as 'hidden' | 'show_calculated_age')
              }
              className="w-full px-3.5 h-12 rounded-[8px] bg-[#070B16] border border-[#6489C4] hover:border-[#85A6DA] text-sm text-[#F1F5FB] focus-visible:outline-none focus:border-[#5CB8FF] focus:ring-1 focus:ring-[#5CB8FF] transition-colors"
            >
              <option value="show_calculated_age">Display verified age</option>
              <option value="hidden">Hide age on profile</option>
            </select>
          </div>
        </div>

        <div className="flex flex-col gap-1.5">
          <label htmlFor="profile-intention" className="text-[13px] font-medium text-[#B6C3D6]">
            Looking For / Intention
          </label>
          <select
            id="profile-intention"
            value={intention}
            onChange={(e) => onChangeIntention(e.target.value)}
            className="w-full px-3.5 h-12 rounded-[8px] bg-[#070B16] border border-[#6489C4] hover:border-[#85A6DA] text-sm text-[#F1F5FB] focus-visible:outline-none focus:border-[#5CB8FF] focus:ring-1 focus:ring-[#5CB8FF] transition-colors"
          >
            {INTENTION_OPTIONS.map((opt) => (
              <option key={opt} value={opt}>
                {opt}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Section 2: Biography */}
      <div id="profile-section-bio" className="scroll-mt-28 lg:scroll-mt-24 p-5 sm:p-6 flex flex-col gap-3">
        <div className="flex items-center justify-between">
          <label htmlFor="profile-bio-textarea" className="text-base font-semibold text-[#F1F5FB]">
            About You
          </label>
          <span
            className={`text-xs font-mono tabular-nums ${
              bio.length > 480 ? 'text-[#E6BC69]' : 'text-[#8797B0]'
            }`}
          >
            {bio.length}/{MAX_BIO_LENGTH}
          </span>
        </div>
        <textarea
          id="profile-bio-textarea"
          value={bio}
          onChange={(e) => onChangeBio(e.target.value)}
          maxLength={MAX_BIO_LENGTH}
          rows={5}
          placeholder="Share your interests, ideas that excite you, and the kind of connection you are looking for..."
          className="w-full p-4 rounded-[8px] bg-[#070B16] border border-[#6489C4] hover:border-[#85A6DA] text-sm text-[#F1F5FB] placeholder:text-[#8797B0] leading-relaxed focus-visible:outline-none focus:border-[#5CB8FF] focus:ring-1 focus:ring-[#5CB8FF] resize-none transition-colors"
        />
        <p className="text-xs text-[#8797B0]">
          Minimum 20 characters recommended for Discovery readiness.
        </p>
      </div>

      {/* Section 3: Personal Interests (Categorized + Search + Custom + Matching Icons) */}
      <div id="profile-section-interests" className="scroll-mt-28 lg:scroll-mt-24 p-5 sm:p-6 flex flex-col gap-4">
        <div className="flex items-start justify-between gap-2">
          <div>
            <h2 className="text-base font-semibold text-[#F1F5FB]">
              Personal Passions &amp; Interests
            </h2>
            <p className="text-[13px] text-[#B6C3D6] mt-0.5">
              Pick 3 to {MAX_INTERESTS_SELECTED} interests — or add your own custom tag.
            </p>
          </div>
          <span className="text-xs font-mono text-[#7FB5FF] font-medium tabular-nums shrink-0 mt-0.5">
            {selectedInterests.length}/{MAX_INTERESTS_SELECTED} selected
          </span>
        </div>

        {/* Pinned Selected Tray (drag chips smoothly on web & mobile to reorder) */}
        {selectedInterests.length > 0 && (
          <div className="flex flex-col gap-1.5">
            {canDragInterests && (
              <span className="text-[11px] text-[#7F8CA0]">Drag chips to reorder</span>
            )}
            <div className="flex flex-wrap gap-2 rounded-[10px] border border-[#243042] bg-[#0B1220] p-3">
              {selectedInterests.map((name, index) => {
                const isDragging = draggingIntIdx === index;
                const isTarget =
                  dragOverIntIdx === index && draggingIntIdx !== null && draggingIntIdx !== index;
                return (
                  <div
                    key={name}
                    ref={(el) => {
                      interestChipRefs.current[index] = el;
                    }}
                    data-interest-drag-index={index}
                    onPointerDown={(e) => handleInterestPointerDown(e, index)}
                    onPointerMove={handleInterestPointerMove}
                    onPointerUp={finishInterestDrag}
                    onPointerCancel={finishInterestDrag}
                    style={
                      isDragging
                        ? {
                            transform: `translate3d(${dragIntOffset.x}px, ${dragIntOffset.y}px, 0) scale(1.06)`,
                            zIndex: 30,
                          }
                        : undefined
                    }
                    className={`inline-flex items-center gap-1.5 rounded-[6px] border px-2.5 py-1.5 text-[12.5px] font-medium text-[#F0F1EE] select-none transition-[border-color,background-color,box-shadow] duration-150 ${
                      canDragInterests ? 'touch-none cursor-grab active:cursor-grabbing' : ''
                    } ${
                      isDragging
                        ? 'relative bg-[#1677F2]/30 border-[#35C8F4] shadow-[0_10px_28px_rgba(0,0,0,0.55)] ring-2 ring-[#35C8F4]/45'
                        : isTarget
                          ? 'bg-[#1677F2]/25 border-[#35C8F4] ring-2 ring-[#35C8F4]/55'
                          : 'bg-[#1677F2]/15 border-[#35C8F4]/50 hover:bg-[#1677F2]/25'
                    }`}
                  >
                    <InterestIcon label={name} size={14} className="shrink-0 text-[#35C8F4] pointer-events-none" />
                    <span className="pointer-events-none">{name}</span>
                    <button
                      type="button"
                      onClick={() => onToggleInterest(name)}
                      aria-label={`Remove ${name}`}
                      className="ml-0.5 p-0.5 rounded-[4px] text-[#9AA8BC] hover:text-[#F0F1EE] hover:bg-white/10 ps-focus-ring"
                    >
                      <XIcon size={13} aria-hidden="true" />
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Search + Custom Add Row */}
        <div className="flex flex-col sm:flex-row gap-2">
          <div className="flex-1 min-w-0">
            <Input
              theme="pixel-signal"
              id="interest-search"
              aria-label="Search or add custom interest"
              placeholder="Search interests or type your own (e.g. Formula 1, Anime)..."
              maxLength={24}
              value={interestSearch}
              onChange={(e) => {
                setInterestSearch(e.target.value);
                if (interestError) setInterestError(null);
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  handleAddCustomInterest();
                }
              }}
            />
          </div>
          {canAddCustom && (
            <Button
              type="button"
              theme="pixel-signal"
              variant="secondary"
              size="md"
              onClick={handleAddCustomInterest}
              className="shrink-0 whitespace-nowrap"
            >
              + Add &ldquo;{normalizedQuery}&rdquo;
            </Button>
          )}
        </div>
        {interestError && (
          <p role="alert" className="text-xs text-[#F07878] -mt-2">
            {interestError}
          </p>
        )}

        {/* Category Filter Tabs */}
        <div className="flex flex-wrap gap-1.5" role="tablist" aria-label="Interest categories">
          {INTEREST_CATEGORIES.map((cat) => {
            const active = activeInterestCategory === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveInterestCategory(cat.id)}
                className={`px-3 py-1.5 rounded-[6px] text-xs font-medium !border !border-solid transition-colors ps-focus-ring ${
                  active
                    ? '!bg-[#1677F2]/25 !border-[#35C8F4]/70 text-[#F0F1EE]'
                    : '!bg-[#0E1525] !border-[#2A384E] text-[#9AA8BC] hover:text-[#F0F1EE] hover:!border-[#48699B]'
                }`}
              >
                {cat.label}
              </button>
            );
          })}
        </div>

        {/* Grouped Category Sections (shows 2 initially with Show More toggle) */}
        <div className="flex flex-col gap-5">
          {visibleGroups.map((group) => (
            <div key={group.id} className="flex flex-col gap-2.5">
              <div className="flex items-center justify-between gap-2 pb-1.5 border-b border-white/[0.07]">
                <h3 className="text-xs font-semibold tracking-wide uppercase text-[#9AA8BC]">
                  {group.label}
                </h3>
                <span className="text-[11px] font-mono text-[#6F7A87] tabular-nums">
                  {group.items.length}
                </span>
              </div>
              <div className="flex flex-wrap gap-2">
                {group.items.map((interest) => {
                  const isSelected = selectedInterests.some(
                    (n) => n.toLowerCase() === interest.name.toLowerCase(),
                  );
                  const disabled = !isSelected && selectedInterests.length >= MAX_INTERESTS_SELECTED;
                  return (
                    <button
                      key={interest.id}
                      type="button"
                      aria-pressed={isSelected}
                      disabled={disabled}
                      onClick={() => onToggleInterest(interest.name)}
                      className={`inline-flex items-center gap-1.5 min-h-[36px] px-3 py-1.5 rounded-[6px] text-[12.5px] font-medium !border !border-solid transition-colors ps-focus-ring disabled:opacity-45 disabled:cursor-not-allowed ${
                        isSelected
                          ? '!bg-[#1677F2]/25 !border-[#35C8F4]/75 text-[#F0F1EE]'
                          : '!bg-[#121926] !border-[#2A384E] text-[#C8D1DD] hover:!border-[#35C8F4]/55 hover:!bg-[#162033] hover:text-[#F0F1EE]'
                      }`}
                    >
                      <InterestIcon label={interest.name} size={14} className="shrink-0 text-[#35C8F4]" />
                      <span>{interest.name}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          ))}

          {visibleGroups.length === 0 && !canAddCustom && (
            <p className="text-xs text-[#8797B0] py-2">
              No matching interests found. Try a shorter keyword (2–24 characters) to add it as a custom tag.
            </p>
          )}

          {!normalizedQuery && activeInterestCategory === 'all' && groupedCatalog.length > INITIAL_VISIBLE_CATEGORIES && (
            <button
              type="button"
              onClick={() => setShowAllCategories((prev) => !prev)}
              className="self-start inline-flex items-center gap-2 min-h-[38px] px-4 py-1.5 rounded-[7px] text-xs font-medium !border !border-solid !border-[#2E405C] !bg-[#111928] text-[#7FB5FF] hover:!border-[#35C8F4]/60 hover:text-[#F0F1EE] transition-colors ps-focus-ring"
            >
              {showAllCategories
                ? 'Show fewer categories'
                : `Show ${hiddenCategoryCount} more categories`}
            </button>
          )}
        </div>
      </div>

      {/* Section 4: Conversation Prompts */}
      <div id="profile-section-prompts" className="scroll-mt-28 lg:scroll-mt-24 p-5 sm:p-6 flex flex-col gap-4">
        <div>
          <h2 className="text-base font-semibold text-[#F1F5FB]">Conversation Prompts</h2>
          <p className="text-[13px] text-[#B6C3D6] mt-0.5">
            Answer up to {MAX_PROMPTS_ANSWERED} prompts to spark genuine conversations.
          </p>
        </div>

        <div className="flex flex-col gap-4">
          {promptAnswers.map((item, idx) => (
            <div
              key={item.promptId || idx}
              className="p-4 rounded-[8px] bg-[#14213A] border border-[#2B4266] flex flex-col gap-2.5"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-[13px] text-[#6BB5FF] font-medium">
                  {item.promptText || 'Conversation Prompt'}
                </span>
                <button
                  type="button"
                  onClick={() => onRemovePrompt(idx)}
                  className="text-xs font-medium text-[#F07878] hover:underline py-1 px-2 rounded-[4px] ps-focus-ring"
                >
                  Remove
                </button>
              </div>
              <textarea
                value={item.answerText}
                onChange={(e) => onChangePromptAnswer(idx, e.target.value)}
                maxLength={250}
                rows={3}
                aria-label={`Response for ${item.promptText || 'Conversation prompt'}`}
                placeholder="Your thoughtful response..."
                className="w-full p-3.5 rounded-[8px] bg-[#070B16] border border-[#6489C4] text-sm text-[#F1F5FB] placeholder:text-[#8797B0] focus-visible:outline-none focus:border-[#5CB8FF] focus:ring-1 focus:ring-[#5CB8FF] resize-none"
              />
              <div className="text-right text-xs font-mono text-[#8797B0] tabular-nums">
                {item.answerText.length}/250
              </div>
            </div>
          ))}

          {promptAnswers.length < MAX_PROMPTS_ANSWERED && (
            <div className="flex flex-col gap-1.5">
              <label htmlFor="add-prompt-select" className="text-[13px] font-medium text-[#B6C3D6]">
                Add a prompt ({promptAnswers.length}/{MAX_PROMPTS_ANSWERED})
              </label>
              <select
                id="add-prompt-select"
                value=""
                onChange={(e) => {
                  const targetId = e.target.value;
                  if (!targetId) return;
                  const pObj = catalogPrompts.find((p) => p.id === targetId);
                  if (pObj) onAddPrompt(pObj);
                }}
                className="w-full px-3.5 h-12 rounded-[8px] bg-[#070B16] border border-[#6489C4] text-sm text-[#F1F5FB] focus-visible:outline-none focus:border-[#5CB8FF] focus:ring-1 focus:ring-[#5CB8FF]"
              >
                <option value="">Select a prompt to answer...</option>
                {catalogPrompts
                  .filter((cp) => !promptAnswers.some((pa) => pa.promptId === cp.id))
                  .map((cp) => (
                    <option key={cp.id} value={cp.id}>
                      {cp.promptText}
                    </option>
                  ))}
              </select>
            </div>
          )}
        </div>
      </div>

      {/* Save Action Bar */}
      <div ref={saveActionBarRef} className="px-5 sm:px-6 py-4 bg-[#0A1430]/75 flex flex-col gap-3">
        {saveError && (
          <div
            role="alert"
            data-testid="edit-save-error"
            className="px-4 py-3 rounded-[8px] bg-[#34161D] border border-[#F07878]/45 text-[#F07878] text-xs flex items-center gap-2"
          >
            <XIcon size={15} className="shrink-0" aria-hidden="true" />
            <span>{saveError}</span>
          </div>
        )}
        {saveFeedback && (
          <div
            role="status"
            data-testid="edit-save-feedback"
            className="px-4 py-3 rounded-[8px] bg-[#132B24] border border-[#77C5A1]/45 text-[#77C5A1] text-xs flex items-center gap-2"
          >
            <CheckIcon size={15} className="shrink-0" aria-hidden="true" />
            <span>{saveFeedback}</span>
          </div>
        )}
        {isProfileDirty && !saveError && (
          <p data-testid="profile-unsaved-notice" className="text-xs text-[#E6BC69]">
            You have unsaved profile or interest edits — click Save Profile Changes below to persist them.
          </p>
        )}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Button
            theme="pixel-signal"
            type="submit"
            variant="primary"
            size="md"
            disabled={isSaving}
            isLoading={isSaving}
            data-testid="save-profile-btn"
          >
            {isSaving ? 'Saving Changes...' : 'Save Profile Changes'}
          </Button>
          <Button
            theme="pixel-signal"
            type="button"
            variant="secondary"
            size="md"
            onClick={onOpenPreview}
          >
            Open Peer Preview
          </Button>
        </div>
      </div>
    </form>
  );
};
