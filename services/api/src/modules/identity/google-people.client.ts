import { getLocalCalendarDate, isValidCalendarYmd } from '@saymyname/validation';

export const GOOGLE_BIRTHDAY_SCOPE = 'https://www.googleapis.com/auth/user.birthday.read';
export const GOOGLE_PEOPLE_ME_BIRTHDAYS_URL =
  'https://people.googleapis.com/v1/people/me?personFields=birthdays';

export type BirthdayFetchPermissionStatus =
  | 'granted'
  | 'denied'
  | 'partial'
  | 'unavailable'
  | 'invalid'
  | 'conflicting'
  | 'wrong_source'
  | 'not_requested';

export interface GoogleBirthdayResult {
  permissionStatus: BirthdayFetchPermissionStatus;
  dateOfBirth: string | null;
}

interface PeopleBirthdayEntry {
  metadata?: {
    primary?: boolean;
    source?: {
      type?: string;
    };
  };
  date?: {
    year?: number;
    month?: number;
    day?: number;
  };
  text?: string;
}

const PREFERRED_PROFILE_SOURCES = new Set(['PROFILE', 'READ_SOURCE_TYPE_PROFILE']);
const ACCEPTABLE_ACCOUNT_SOURCES = new Set(['ACCOUNT', 'READ_SOURCE_TYPE_ACCOUNT']);

export function hasBirthdayReadScope(grantedScope?: string | null): boolean {
  if (!grantedScope || typeof grantedScope !== 'string') return false;
  const tokens = grantedScope
    .split(/\s+/)
    .map((s) => s.trim())
    .filter(Boolean);
  return tokens.includes(GOOGLE_BIRTHDAY_SCOPE);
}

function formatYmd(year: number, month: number, day: number): string {
  return `${String(year).padStart(4, '0')}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

export function parseGooglePeopleBirthdaysResponse(
  payload: unknown,
  referenceDate: Date = new Date(),
): GoogleBirthdayResult {
  if (!payload || typeof payload !== 'object') {
    return { permissionStatus: 'unavailable', dateOfBirth: null };
  }

  const rawBirthdays = (payload as { birthdays?: unknown }).birthdays;
  if (!Array.isArray(rawBirthdays) || rawBirthdays.length === 0) {
    return { permissionStatus: 'unavailable', dateOfBirth: null };
  }

  const entries = rawBirthdays as PeopleBirthdayEntry[];
  const profileEntries = entries.filter((entry) =>
    PREFERRED_PROFILE_SOURCES.has(String(entry?.metadata?.source?.type || '').toUpperCase()),
  );
  const eligibleEntries =
    profileEntries.length > 0
      ? profileEntries
      : entries.filter((entry) =>
          ACCEPTABLE_ACCOUNT_SOURCES.has(
            String(entry?.metadata?.source?.type || '').toUpperCase(),
          ),
        );

  if (eligibleEntries.length === 0) {
    return { permissionStatus: 'wrong_source', dateOfBirth: null };
  }

  const istToday = getLocalCalendarDate(referenceDate, 'Asia/Kolkata');
  const validCompleteDates = new Set<string>();
  let sawPartial = false;
  let sawInvalid = false;

  for (const entry of eligibleEntries) {
    const dateObj = entry?.date;
    if (!dateObj || typeof dateObj !== 'object') {
      sawPartial = true;
      continue;
    }

    const year = typeof dateObj.year === 'number' ? dateObj.year : 0;
    const month = typeof dateObj.month === 'number' ? dateObj.month : 0;
    const day = typeof dateObj.day === 'number' ? dateObj.day : 0;

    if (year <= 0 || month <= 0 || day <= 0) {
      sawPartial = true;
      continue;
    }

    if (!isValidCalendarYmd(year, month, day)) {
      sawInvalid = true;
      continue;
    }

    const isFutureInIst =
      year > istToday.year ||
      (year === istToday.year &&
        (month > istToday.month || (month === istToday.month && day > istToday.day)));
    if (isFutureInIst) {
      sawInvalid = true;
      continue;
    }

    validCompleteDates.add(formatYmd(year, month, day));
  }

  if (validCompleteDates.size > 1) {
    return { permissionStatus: 'conflicting', dateOfBirth: null };
  }

  if (validCompleteDates.size === 1) {
    return {
      permissionStatus: 'granted',
      dateOfBirth: Array.from(validCompleteDates)[0],
    };
  }

  if (sawInvalid) {
    return { permissionStatus: 'invalid', dateOfBirth: null };
  }

  if (sawPartial) {
    return { permissionStatus: 'partial', dateOfBirth: null };
  }

  return { permissionStatus: 'unavailable', dateOfBirth: null };
}

export async function fetchGoogleProfileBirthday(params: {
  accessToken: string | null;
  grantedScope?: string | null;
  referenceDate?: Date;
  fetchImpl?: typeof fetch;
}): Promise<GoogleBirthdayResult> {
  if (!hasBirthdayReadScope(params.grantedScope)) {
    return { permissionStatus: 'denied', dateOfBirth: null };
  }
  if (!params.accessToken) {
    return { permissionStatus: 'unavailable', dateOfBirth: null };
  }

  const fetchFn = params.fetchImpl ?? fetch;
  let res: Response;
  try {
    res = await fetchFn(GOOGLE_PEOPLE_ME_BIRTHDAYS_URL, {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${params.accessToken}`,
      },
      signal: AbortSignal.timeout(5000),
    });
  } catch {
    return { permissionStatus: 'unavailable', dateOfBirth: null };
  }

  if (res.status === 401 || res.status === 403) {
    return { permissionStatus: 'denied', dateOfBirth: null };
  }
  if (!res.ok) {
    return { permissionStatus: 'unavailable', dateOfBirth: null };
  }

  const data = await res.json().catch(() => null);
  return parseGooglePeopleBirthdaysResponse(data, params.referenceDate);
}
