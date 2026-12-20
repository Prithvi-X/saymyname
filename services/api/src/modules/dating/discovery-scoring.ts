import * as crypto from 'crypto';

export type GenderIdentity = 'WOMAN' | 'MAN' | 'NON_BINARY';

export type DatingIntention =
  | 'LONG_TERM'
  | 'OPEN_TO_LONG_TERM'
  | 'SHORT_TERM'
  | 'FIGURING_IT_OUT'
  | 'FRIENDS_FIRST';

export const ALL_GENDERS: readonly GenderIdentity[] = ['WOMAN', 'MAN', 'NON_BINARY'];
export const ALL_INTENTIONS: readonly DatingIntention[] = [
  'LONG_TERM',
  'OPEN_TO_LONG_TERM',
  'SHORT_TERM',
  'FIGURING_IT_OUT',
  'FRIENDS_FIRST',
];

export const GENDER_LABELS: Record<GenderIdentity, string> = {
  WOMAN: 'Woman',
  MAN: 'Man',
  NON_BINARY: 'Non-binary',
};

export const INTENTION_LABELS: Record<DatingIntention, string> = {
  LONG_TERM: 'Long-term relationship',
  OPEN_TO_LONG_TERM: 'Open to long-term',
  SHORT_TERM: 'Short-term dating',
  FIGURING_IT_OUT: 'Still figuring it out',
  FRIENDS_FIRST: 'Friends first',
};

export interface ScoringProfileInput {
  profileId: string;
  accountId: string;
  gender?: GenderIdentity | string | null;
  termOrYear?: string | null;
  locationCity?: string | null;
  locationState?: string | null;
  intention?: string | null;
  interests: string[];
  approvedPhotoCount: number;
  bioLength: number;
  promptAnswerCount: number;
  publishedAt?: Date | string | null;
  lastActiveAt?: Date | string | null;
  recentImpressionCount?: number | null;
}

const INTENTION_MATRIX: Record<DatingIntention, Record<DatingIntention, number>> = {
  LONG_TERM: {
    LONG_TERM: 20,
    OPEN_TO_LONG_TERM: 15,
    FRIENDS_FIRST: 12,
    FIGURING_IT_OUT: 8,
    SHORT_TERM: 2,
  },
  OPEN_TO_LONG_TERM: {
    LONG_TERM: 15,
    OPEN_TO_LONG_TERM: 20,
    FRIENDS_FIRST: 14,
    FIGURING_IT_OUT: 12,
    SHORT_TERM: 8,
  },
  FRIENDS_FIRST: {
    LONG_TERM: 12,
    OPEN_TO_LONG_TERM: 14,
    FRIENDS_FIRST: 20,
    FIGURING_IT_OUT: 12,
    SHORT_TERM: 8,
  },
  FIGURING_IT_OUT: {
    LONG_TERM: 8,
    OPEN_TO_LONG_TERM: 12,
    FRIENDS_FIRST: 12,
    FIGURING_IT_OUT: 20,
    SHORT_TERM: 12,
  },
  SHORT_TERM: {
    LONG_TERM: 2,
    OPEN_TO_LONG_TERM: 8,
    FRIENDS_FIRST: 8,
    FIGURING_IT_OUT: 12,
    SHORT_TERM: 20,
  },
};

const normalizeLoc = (v?: string | null): string => (v ?? '').trim().toLowerCase();

/**
 * Maps canonical enums and legacy free-text intention labels to a normalized DatingIntention.
 */
export function normalizeDatingIntention(raw?: string | null): DatingIntention | null {
  if (!raw) return null;
  const upper = raw.trim().toUpperCase();
  if ((ALL_INTENTIONS as readonly string[]).includes(upper)) {
    return upper as DatingIntention;
  }
  const lower = raw.trim().toLowerCase();
  if (lower.includes('long-term') || lower.includes('long term')) {
    return lower.includes('open') ? 'OPEN_TO_LONG_TERM' : 'LONG_TERM';
  }
  if (lower.includes('meaningful connection')) return 'OPEN_TO_LONG_TERM';
  if (lower.includes('short-term') || lower.includes('short term')) return 'SHORT_TERM';
  if (lower.includes('friend') || lower.includes('calmly first')) return 'FRIENDS_FIRST';
  if (lower.includes('figuring') || lower.includes('exploring')) return 'FIGURING_IT_OUT';
  return null;
}

export function parseAcademicLevelRank(termOrYear?: string | null): number {
  const lower = (termOrYear ?? '').trim().toLowerCase();
  if (lower.includes('foundation')) return 0;
  if (lower.includes('diploma')) return 1;
  if (lower.includes('bsc')) return 2;
  if (lower.includes('bs degree') || lower.includes('degree')) return 3;
  return 1; // Neutral Diploma midpoint when unspecified
}

export function getUtcDayStart(now: Date): Date {
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
}

/**
 * Lightweight 0–100 compatibility score (runs cleanly in Node, Render 512MB RAM safe).
 * Uses utcDayStart rather than Date.now() so scores stay frozen for the entire UTC day.
 */
export function scoreCandidate(
  viewer: ScoringProfileInput,
  candidate: ScoringProfileInput,
  utcDayStart: Date,
): number {
  // 1. Shared Interests (0–25): overlap + Jaccard blend (anti interest-stuffing)
  const vSet = new Set(viewer.interests);
  const cSet = new Set(candidate.interests);
  let shared = 0;
  for (const item of vSet) {
    if (cSet.has(item)) shared++;
  }
  const union = vSet.size + cSet.size - shared;
  const jaccard = union > 0 ? shared / union : 0;
  const interestScore = Math.min(shared, 5) * 3.5 + jaccard * 7.5;

  // 2. Dating Intention Alignment (0–20)
  const vInt = normalizeDatingIntention(viewer.intention);
  const cInt = normalizeDatingIntention(candidate.intention);
  const intentionScore = vInt && cInt ? (INTENTION_MATRIX[vInt]?.[cInt] ?? 8) : 8;

  // 3. Coarse Location Proximity — City/State soft boost only (0–15, zero GPS)
  const vState = normalizeLoc(viewer.locationState);
  const cState = normalizeLoc(candidate.locationState);
  const sameState = vState !== '' && vState === cState;
  const vCity = normalizeLoc(viewer.locationCity);
  const cCity = normalizeLoc(candidate.locationCity);
  const sameCity = sameState && vCity !== '' && vCity === cCity;
  const locationScore = sameCity ? 15 : sameState ? 8 : 3;

  // 4. Academic Term/Level Proximity (0–10)
  const levelDiff = Math.abs(
    parseAcademicLevelRank(viewer.termOrYear) - parseAcademicLevelRank(candidate.termOrYear),
  );
  const levelScore = levelDiff === 0 ? 10 : levelDiff === 1 ? 7 : levelDiff === 2 ? 4 : 2;

  // 5. Profile Completeness (0–12)
  const photoPts =
    candidate.approvedPhotoCount >= 4
      ? 5
      : candidate.approvedPhotoCount >= 2
        ? 4
        : candidate.approvedPhotoCount === 1
          ? 2
          : 0;
  const bioPts = candidate.bioLength >= 60 ? 3 : candidate.bioLength >= 20 ? 1 : 0;
  const promptPts = Math.min(Math.max(0, candidate.promptAnswerCount), 3);
  const interestPts = candidate.interests.length >= 3 ? 1 : 0;
  const completenessScore = photoPts + bioPts + promptPts + interestPts;

  // 6. Active Recency relative to utcDayStart (0–10)
  let recencyScore = 0;
  if (candidate.lastActiveAt) {
    const activeMs = new Date(candidate.lastActiveAt).getTime();
    if (!Number.isNaN(activeMs)) {
      const daysAgo = Math.max(0, Math.floor((utcDayStart.getTime() - activeMs) / 86_400_000));
      recencyScore = daysAgo <= 2 ? 10 : daysAgo <= 7 ? 7 : daysAgo <= 14 ? 4 : daysAgo <= 30 ? 2 : 0;
    }
  }

  // 7. Cold-Start & Low-Exposure Fairness (0–8)
  let fairnessScore = 0;
  if (candidate.publishedAt) {
    const pubMs = new Date(candidate.publishedAt).getTime();
    if (!Number.isNaN(pubMs)) {
      const daysPublished = Math.max(0, Math.floor((utcDayStart.getTime() - pubMs) / 86_400_000));
      if (daysPublished <= 7) fairnessScore = 8;
      else if (daysPublished <= 14) fairnessScore = 4;
    }
  }
  if (fairnessScore === 0 && (candidate.recentImpressionCount ?? 0) < 10) {
    fairnessScore = 4;
  }

  return Math.min(
    100,
    Math.round(
      interestScore +
        intentionScore +
        locationScore +
        levelScore +
        completenessScore +
        recencyScore +
        fairnessScore,
    ),
  );
}

/**
 * Quantizes the 0–100 score into 5-point bands and appends a daily HMAC tie-breaker.
 * Sort DESC by sortKey so higher bands rank first while within-band order rotates daily.
 */
export function buildDailyBandSortKey(
  viewerAccountId: string,
  candidateProfileId: string,
  score: number,
  utcDayKey: string,
  hmacSecret: string,
): string {
  const clamped = Math.max(0, Math.min(100, score));
  const band = Math.floor(clamped / 5) * 5;
  const tie = crypto
    .createHmac('sha256', hmacSecret)
    .update(`${viewerAccountId}:${candidateProfileId}:${utcDayKey}`)
    .digest('hex')
    .slice(0, 12);

  return `${String(band).padStart(3, '0')}:${tie}`;
}
