const PROGRAMME_SHORT: Record<string, string> = {
  data_science_applications: 'BS Data Science',
  electronic_systems: 'BS Electronic Systems',
  aeronautics_space: 'BS Aeronautics & Space',
  management_data_science: 'BS Management & DS',
};

const PROGRAMME_FULL: Record<string, string> = {
  data_science_applications: 'BS in Data Science and Applications',
  electronic_systems: 'BS in Electronic Systems',
  aeronautics_space: 'BS in Aeronautics and Space Technology',
  management_data_science: 'BS in Management and Data Science',
};

const INTENTION_LABELS: Record<string, string> = {
  LONG_TERM: 'Long-term',
  OPEN_TO_LONG_TERM: 'Open to long-term',
  SHORT_TERM: 'Short-term',
  FIGURING_IT_OUT: 'Figuring it out',
  FRIENDS_FIRST: 'Friends first',
};

export function formatProgramme(raw?: string | null, full = false): string {
  if (!raw) return '';
  const map = full ? PROGRAMME_FULL : PROGRAMME_SHORT;
  const key = raw.trim().toLowerCase();
  return map[key] || raw.replace(/_/g, ' ');
}

export function formatLevel(raw?: string | null): string {
  if (!raw) return '';
  const cleaned = raw.replace(/\s*level\s*/i, '').trim();
  if (/^bsc/i.test(cleaned)) return 'BSc';
  if (/^bs$/i.test(cleaned)) return 'BS';
  if (/^diploma/i.test(cleaned)) return 'Diploma';
  if (/^foundation/i.test(cleaned)) return 'Foundation';
  return cleaned;
}

export function formatIntention(raw?: string | null): string {
  if (!raw) return '';
  const key = raw.trim().toUpperCase();
  return INTENTION_LABELS[key] || raw.replace(/_/g, ' ').toLowerCase();
}

export function formatShortLocation(city?: string | null, state?: string | null): string {
  if (city && city.trim()) return city.trim();
  if (state && state.trim()) return state.trim();
  return '';
}

export function formatFullLocation(city?: string | null, state?: string | null): string {
  return [city?.trim(), state?.trim()].filter(Boolean).join(', ');
}

export function formatRelativeTime(iso?: string | null): string {
  if (!iso) return '';
  const ts = new Date(iso).getTime();
  if (!Number.isFinite(ts)) return '';
  const diffMin = Math.max(0, Math.floor((Date.now() - ts) / 60000));
  if (diffMin < 1) return 'Now';
  if (diffMin < 60) return `${diffMin}m`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h`;
  const diffDay = Math.floor(diffHr / 24);
  if (diffDay === 1) return 'Yesterday';
  if (diffDay < 7) return `${diffDay}d`;
  return new Date(ts).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}
