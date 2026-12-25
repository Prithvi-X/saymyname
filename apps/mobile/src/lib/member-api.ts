import { apiRequest } from './api-client';
import type { PortraitPhoto } from '@/components/ui';

export type GenderIdentity = 'WOMAN' | 'MAN' | 'NON_BINARY';
export type DatingIntention =
  | 'LONG_TERM'
  | 'OPEN_TO_LONG_TERM'
  | 'SHORT_TERM'
  | 'FIGURING_IT_OUT'
  | 'FRIENDS_FIRST';

export interface ProfilePromptItem {
  id: string;
  promptId?: string;
  question: string;
  answer: string;
}

export interface ProfileCatalog {
  interests: { id: string; name: string; category?: string }[];
  prompts: { id: string; promptText: string }[];
}

export interface NotificationPreferences {
  pushEnabled: boolean;
  soundEnabled: boolean;
}

export interface MyProfileData {
  displayName: string;
  bio: string;
  locationCity: string;
  locationState: string;
  pronouns: string;
  showGenderOnProfile: boolean;
  showPronounsOnProfile: boolean;
  gender: GenderIdentity | null;
  intention: DatingIntention | null;
  programmeFamily: string | null;
  termOrYear: string | null;
  age: number | null;
  interests: string[];
  prompts: ProfilePromptItem[];
  isPaused: boolean;
  photos: PortraitPhoto[];
}

export interface MyPreferencesData {
  interestedIn: GenderIdentity[];
  minAge: number;
  maxAge: number;
  showInDiscovery: boolean;
  strictIntentionFilter: boolean;
  allowedIntentions: DatingIntention[];
}

export interface TogetherSpaceOverview {
  relationshipId: string;
  partnerDisplayName: string;
  countdown?: { title: string; targetDate: string } | null;
  dailyPrompt?: {
    utcDayKey: string;
    promptText: string;
    myAnswer: string | null;
    partnerAnswered: boolean;
    partnerAnswer: string | null;
  } | null;
  bucketList: { id: string; title: string; isCompleted: boolean }[];
  notes: {
    id: string;
    title: string;
    unlockAt: string;
    isLocked: boolean;
    body?: string | null;
    isAuthor?: boolean;
  }[];
}

export async function fetchMyProfile(): Promise<MyProfileData> {
  const res = await apiRequest<Record<string, unknown>>('/profiles/me');
  const rawPhotos = Array.isArray(res.photos) ? res.photos : [];
  const photos: PortraitPhoto[] = [];
  for (let i = 0; i < rawPhotos.length; i += 1) {
    const rec = (rawPhotos[i] ?? {}) as Record<string, unknown>;
    const url = String(rec.photoUrl || rec.signedUrl || rec.url || rec.previewUrl || '');
    if (url) photos.push({ id: String(rec.id || i), url });
  }
  const rawInterests = Array.isArray(res.interests) ? res.interests : [];
  const interests: string[] = [];
  for (const item of rawInterests) {
    if (typeof item === 'string' && item.trim()) {
      interests.push(item.trim());
    } else if (item && typeof item === 'object') {
      const rec = item as Record<string, unknown>;
      const nested = (rec.interest ?? rec) as Record<string, unknown>;
      const label = String(nested.name || nested.label || '').trim();
      if (label) interests.push(label);
    }
  }

  const rawPrompts = Array.isArray(res.promptAnswers)
    ? res.promptAnswers
    : Array.isArray(res.prompts)
      ? res.prompts
      : [];
  const prompts: ProfilePromptItem[] = [];
  for (let i = 0; i < rawPrompts.length; i += 1) {
    const rec = (rawPrompts[i] ?? {}) as Record<string, unknown>;
    const promptObj = (rec.prompt ?? {}) as Record<string, unknown>;
    const answer = String(rec.answerText || rec.answer || '').trim();
    if (!answer) continue;
    const promptIdRaw =
      typeof rec.promptId === 'string'
        ? rec.promptId
        : typeof promptObj.id === 'string'
          ? promptObj.id
          : undefined;
    prompts.push({
      id: String(rec.id || promptIdRaw || i),
      ...(promptIdRaw ? { promptId: promptIdRaw } : {}),
      question: String(promptObj.promptText || promptObj.question || rec.promptText || rec.question || '').trim(),
      answer,
    });
  }

  const ageRaw = typeof res.age === 'number'
    ? res.age
    : typeof res.calculatedAge === 'number'
      ? res.calculatedAge
      : null;

  return {
    displayName: String(res.displayName || ''),
    bio: String(res.bio || ''),
    locationCity: String(res.locationCity || ''),
    locationState: String(res.locationState || ''),
    pronouns: String(res.pronouns || ''),
    showGenderOnProfile: res.showGenderOnProfile !== false,
    showPronounsOnProfile: Boolean(res.showPronounsOnProfile),
    gender: (typeof res.gender === 'string' ? res.gender : null) as GenderIdentity | null,
    intention: (typeof res.intention === 'string' ? res.intention : null) as DatingIntention | null,
    programmeFamily: typeof res.programmeFamily === 'string' ? res.programmeFamily : null,
    termOrYear: typeof res.termOrYear === 'string' ? res.termOrYear : null,
    age: ageRaw,
    interests,
    prompts,
    isPaused: Boolean(res.isPaused),
    photos,
  };
}

export async function fetchProfileCatalog(): Promise<ProfileCatalog> {
  const res = await apiRequest<Record<string, unknown>>('/profiles/catalog');
  const rawInterests = Array.isArray(res.interests) ? res.interests : [];
  const rawPrompts = Array.isArray(res.prompts) ? res.prompts : [];

  const interests: ProfileCatalog['interests'] = [];
  for (const item of rawInterests) {
    if (!item || typeof item !== 'object') continue;
    const rec = item as Record<string, unknown>;
    const name = String(rec.name || '').trim();
    if (!name) continue;
    interests.push({
      id: String(rec.id || name),
      name,
      category: typeof rec.category === 'string' ? rec.category : undefined,
    });
  }

  const prompts: ProfileCatalog['prompts'] = [];
  for (const item of rawPrompts) {
    if (!item || typeof item !== 'object') continue;
    const rec = item as Record<string, unknown>;
    const promptText = String(rec.promptText || rec.question || '').trim();
    if (!promptText) continue;
    prompts.push({
      id: String(rec.id || promptText),
      promptText,
    });
  }

  return { interests, prompts };
}

export function updateMyProfile(payload: Partial<MyProfileData>): Promise<unknown> {
  return apiRequest('/profiles/me', {
    method: 'PUT',
    body: {
      ...(payload.displayName !== undefined ? { displayName: payload.displayName } : {}),
      ...(payload.bio !== undefined ? { bio: payload.bio } : {}),
      ...(payload.locationCity !== undefined ? { locationCity: payload.locationCity } : {}),
      ...(payload.locationState !== undefined ? { locationState: payload.locationState } : {}),
      ...(payload.pronouns !== undefined ? { pronouns: payload.pronouns } : {}),
      ...(payload.showGenderOnProfile !== undefined
        ? { showGenderOnProfile: payload.showGenderOnProfile }
        : {}),
      ...(payload.showPronounsOnProfile !== undefined
        ? { showPronounsOnProfile: payload.showPronounsOnProfile }
        : {}),
      ...(payload.intention ? { intention: payload.intention } : {}),
      ...(payload.interests !== undefined ? { interests: payload.interests } : {}),
      ...(payload.prompts !== undefined
        ? {
            promptAnswers: payload.prompts
              .filter((p) => p.answer.trim().length > 0)
              .slice(0, 3)
              .map((p) => ({
                ...(p.promptId ? { promptId: p.promptId } : {}),
                promptText: p.question,
                answerText: p.answer.trim(),
              })),
          }
        : {}),
    },
  });
}

export async function fetchNotificationPreferences(): Promise<NotificationPreferences> {
  const res = await apiRequest<Record<string, unknown>>('/notifications/preferences');
  return {
    pushEnabled: res.pushEnabled !== false,
    soundEnabled: res.soundEnabled !== false,
  };
}

export function updateNotificationPreferences(
  payload: Partial<NotificationPreferences>,
): Promise<unknown> {
  return apiRequest('/notifications/preferences', {
    method: 'PUT',
    body: payload,
  });
}

export async function fetchMyPreferences(): Promise<MyPreferencesData> {
  const res = await apiRequest<Record<string, unknown>>('/profiles/me/preferences');
  return {
    interestedIn: Array.isArray(res.interestedIn)
      ? (res.interestedIn as GenderIdentity[])
      : [],
    minAge: typeof res.minAge === 'number' ? res.minAge : 18,
    maxAge: typeof res.maxAge === 'number' ? res.maxAge : 35,
    showInDiscovery: res.showInDiscovery !== false,
    strictIntentionFilter: Boolean(res.strictIntentionFilter),
    allowedIntentions: Array.isArray(res.allowedIntentions)
      ? (res.allowedIntentions as DatingIntention[])
      : [],
  };
}

export function updateMyPreferences(payload: Partial<MyPreferencesData>): Promise<unknown> {
  return apiRequest('/profiles/me/preferences', {
    method: 'PUT',
    body: payload,
  });
}

export function deleteMyAccount(confirmPhrase = 'DELETE MY ACCOUNT'): Promise<void> {
  return apiRequest<void>('/identity/me', {
    method: 'DELETE',
    body: { confirmPhrase },
  });
}

export async function fetchTogetherSpace(relationshipId: string): Promise<TogetherSpaceOverview> {
  const res = await apiRequest<Record<string, unknown>>(
    `/together/relationships/${encodeURIComponent(relationshipId)}/space`,
  );
  const partner = (res.partner ?? {}) as Record<string, unknown>;
  const countdown = (res.countdown ?? null) as Record<string, unknown> | null;
  const dailyPrompt = (res.dailyPrompt ?? null) as Record<string, unknown> | null;
  const bucketRaw = Array.isArray(res.bucketItems)
    ? res.bucketItems
    : Array.isArray(res.bucketList)
      ? res.bucketList
      : [];
  const notesRaw = Array.isArray(res.notes) ? res.notes : [];

  return {
    relationshipId,
    partnerDisplayName: String(partner.displayName || res.partnerDisplayName || 'Partner'),
    countdown: countdown?.title
      ? { title: String(countdown.title), targetDate: String(countdown.targetDate || '') }
      : null,
    dailyPrompt: dailyPrompt
      ? {
          utcDayKey: String(dailyPrompt.utcDayKey || ''),
          promptText: String(dailyPrompt.promptText || dailyPrompt.prompt || ''),
          myAnswer: typeof dailyPrompt.myAnswer === 'string' ? dailyPrompt.myAnswer : null,
          partnerAnswered: Boolean(dailyPrompt.partnerAnswered),
          partnerAnswer:
            typeof dailyPrompt.partnerAnswer === 'string' ? dailyPrompt.partnerAnswer : null,
        }
      : null,
    bucketList: bucketRaw.map((b) => {
      const rec = (b ?? {}) as Record<string, unknown>;
      return {
        id: String(rec.id || ''),
        title: String(rec.title || ''),
        isCompleted: Boolean(rec.isCompleted),
      };
    }),
    notes: notesRaw.map((n) => {
      const rec = (n ?? {}) as Record<string, unknown>;
      const isUnlocked =
        typeof rec.isUnlocked === 'boolean'
          ? rec.isUnlocked
          : !Boolean(rec.isLocked);
      return {
        id: String(rec.id || ''),
        title: String(rec.title || ''),
        unlockAt: String(rec.unlockAt || ''),
        isLocked: !isUnlocked,
        body: typeof rec.body === 'string' ? rec.body : null,
        isAuthor: Boolean(rec.authorIsMe ?? rec.isAuthor),
      };
    }),
  };
}

export function submitDailyPromptAnswer(relationshipId: string, answerText: string): Promise<unknown> {
  return apiRequest(`/together/relationships/${encodeURIComponent(relationshipId)}/daily-prompt`, {
    method: 'POST',
    body: { answerText },
  });
}

export function addTogetherBucketItem(relationshipId: string, title: string): Promise<unknown> {
  return apiRequest(`/together/relationships/${encodeURIComponent(relationshipId)}/bucket-list`, {
    method: 'POST',
    body: { title },
  });
}

export function toggleTogetherBucketItem(relationshipId: string, itemId: string): Promise<unknown> {
  return apiRequest(
    `/together/relationships/${encodeURIComponent(relationshipId)}/bucket-list/${encodeURIComponent(itemId)}`,
    { method: 'PATCH', body: {} },
  );
}

export function leaveTogetherRelationship(matchId: string): Promise<unknown> {
  return apiRequest('/together/relationship/leave', {
    method: 'POST',
    body: { matchId },
  });
}
