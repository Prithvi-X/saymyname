import { MemoryStorageAdapter, type PersistentStorageAdapter } from './persistent-storage';

/**
 * Approved public profile fields safe to cache per authenticated account.
 * NEVER includes email, phone, tokens, DOB, or verification evidence/URLs.
 */
export interface CachedPublicProfile {
  profileId: string;
  displayName: string;
  age?: number | null;
  programmeFamily?: string | null;
  termOrYear?: string | null;
  locationCity?: string | null;
  locationState?: string | null;
  intention?: string | null;
  bio?: string | null;
  interests: string[];
  photos: { id: string; url: string }[];
}

interface StoredProfileEntry {
  profile: CachedPublicProfile;
  cachedAt: number;
  expiresAt: number;
}

const DEFAULT_TTL_MS = 15 * 60 * 1000; // 15 minutes
const DEFAULT_MAX_PER_ACCOUNT = 60;
const STORAGE_PREFIX = 'smn:pcache:';

function pickApprovedFields(raw: CachedPublicProfile): CachedPublicProfile {
  return {
    profileId: String(raw.profileId),
    displayName: String(raw.displayName || 'Verified Member').slice(0, 80),
    age: typeof raw.age === 'number' ? raw.age : null,
    programmeFamily: typeof raw.programmeFamily === 'string' ? raw.programmeFamily : null,
    termOrYear: typeof raw.termOrYear === 'string' ? raw.termOrYear : null,
    locationCity: typeof raw.locationCity === 'string' ? raw.locationCity : null,
    locationState: typeof raw.locationState === 'string' ? raw.locationState : null,
    intention: typeof raw.intention === 'string' ? raw.intention : null,
    bio: typeof raw.bio === 'string' ? raw.bio.slice(0, 500) : null,
    interests: Array.isArray(raw.interests) ? raw.interests.slice(0, 20).map(String) : [],
    photos: Array.isArray(raw.photos)
      ? raw.photos
          .filter((p) => p && typeof p.url === 'string' && p.url.startsWith('https://'))
          .slice(0, 8)
          .map((p) => ({ id: String(p.id), url: p.url }))
      : [],
  };
}

export class PersistentProfileCache {
  private readonly storage: PersistentStorageAdapter;
  private readonly ttlMs: number;
  private readonly maxPerAccount: number;
  private readonly nowFn: () => number;
  private memory = new Map<string, Record<string, StoredProfileEntry>>();

  constructor(options?: {
    storage?: PersistentStorageAdapter;
    ttlMs?: number;
    maxPerAccount?: number;
    nowFn?: () => number;
  }) {
    this.storage = options?.storage ?? new MemoryStorageAdapter();
    this.ttlMs = options?.ttlMs ?? DEFAULT_TTL_MS;
    this.maxPerAccount = options?.maxPerAccount ?? DEFAULT_MAX_PER_ACCOUNT;
    this.nowFn = options?.nowFn ?? Date.now;
  }

  private key(accountId: string): string {
    return `${STORAGE_PREFIX}${accountId}`;
  }

  async hydrateAccount(accountId: string): Promise<void> {
    if (!accountId) return;
    try {
      const raw = await this.storage.getItem(this.key(accountId));
      if (!raw) return;
      const parsed = JSON.parse(raw) as Record<string, StoredProfileEntry>;
      if (!parsed || typeof parsed !== 'object') return;
      this.memory.set(accountId, parsed);
    } catch {
      this.memory.delete(accountId);
    }
  }

  async put(accountId: string, profile: CachedPublicProfile): Promise<void> {
    if (!accountId || !profile?.profileId) return;
    const now = this.nowFn();
    const bucket = { ...(this.memory.get(accountId) ?? {}) };
    bucket[profile.profileId] = {
      profile: pickApprovedFields(profile),
      cachedAt: now,
      expiresAt: now + this.ttlMs,
    };

    // Enforce bounded LRU-by-cachedAt size
    const entries = Object.entries(bucket);
    if (entries.length > this.maxPerAccount) {
      entries.sort((a, b) => a[1].cachedAt - b[1].cachedAt);
      const dropCount = entries.length - this.maxPerAccount;
      for (let i = 0; i < dropCount; i += 1) {
        delete bucket[entries[i][0]];
      }
    }

    this.memory.set(accountId, bucket);
    await this.storage.setItem(this.key(accountId), JSON.stringify(bucket));
  }

  get(
    accountId: string,
    profileId: string,
  ): { profile: CachedPublicProfile; isStale: boolean; cachedAt: number } | null {
    if (!accountId || !profileId) return null;
    const entry = this.memory.get(accountId)?.[profileId];
    if (!entry) return null;
    return {
      profile: entry.profile,
      isStale: this.nowFn() >= entry.expiresAt,
      cachedAt: entry.cachedAt,
    };
  }

  async clearAccount(accountId: string): Promise<void> {
    if (!accountId) return;
    this.memory.delete(accountId);
    await this.storage.removeItem(this.key(accountId));
  }
}
