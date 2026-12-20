export type ProfileTab = 'overview' | 'edit' | 'photos' | 'preferences' | 'visibility' | 'account';

export interface PhotoItem {
  id: string;
  photoUrl: string | null;
  displayOrder: number;
  isPrimary: boolean;
  mimeType?: string | null;
}

export interface InterestItem {
  id: string;
  name: string;
  category?: string;
}

export interface PromptItem {
  id: string;
  promptText: string;
  category?: string;
}

export interface PromptAnswerEntry {
  id?: string;
  promptId: string;
  promptText?: string;
  answerText: string;
}

export type GenderIdentity = 'WOMAN' | 'MAN' | 'NON_BINARY';

export interface DatingPreferencesState {
  minAge: number;
  maxAge: number;
  allowedProgrammes: string[];
  interestedIn?: GenderIdentity[];
  strictIntentionFilter?: boolean;
  allowedIntentions?: string[];
  maxDistanceKm: number | null;
  showInDiscovery: boolean;
}

export interface PublicPreviewData {
  id: string;
  displayName: string;
  age?: number | null;
  programmeFamily: string;
  termOrYear?: string | null;
  locationCity?: string | null;
  locationState?: string | null;
  intention?: string | null;
  bio?: string | null;
  photos: { id: string; photoUrl: string | null; displayOrder: number; isPrimary: boolean }[];
  interests: string[];
  promptAnswers: { id: string; promptId: string; promptText: string; answerText: string }[];
  isVerified: boolean;
}

export interface CompletionCheckItem {
  key: string;
  label: string;
  done: boolean;
}

export interface CompletionReport {
  checks: CompletionCheckItem[];
  completedCount: number;
  total: number;
  percentage: number;
}

export const PROGRAMME_LABELS: Record<string, string> = {
  data_science_applications: 'BS in Data Science and Applications',
  electronic_systems: 'BS in Electronic Systems',
  aeronautics_space: 'BS in Aeronautics and Space Technology',
  management_data_science: 'BS in Management and Data Science',
};

export const STUDY_LEVEL_OPTIONS = [
  'Foundation Level',
  'Diploma in Programming',
  'Diploma in Data Science',
  'BSc Degree Level',
  'BS Degree Level',
  'Final Term / Capstone',
] as const;

export const INTENTION_OPTIONS = [
  'Long-term relationship',
  'Open to long-term',
  'Short-term dating',
  'Still figuring it out',
  'Friends first',
] as const;

export const SUPPORTED_IMAGE_MIMES_FALLBACK = [
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/heic',
];

export const MAX_PROFILE_PHOTOS = 6;
export const MAX_PHOTO_BYTES = 10 * 1024 * 1024;
export const MAX_BIO_LENGTH = 500;
export const MAX_INTERESTS_SELECTED = 10;
export const MAX_PROMPTS_ANSWERED = 3;
export const MIN_PUBLISH_COMPLETION_PCT = 70;
