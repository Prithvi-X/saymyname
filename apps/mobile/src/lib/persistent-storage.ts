export interface PersistentStorageAdapter {
  getItem(key: string): Promise<string | null>;
  setItem(key: string, value: string): Promise<void>;
  removeItem(key: string): Promise<void>;
  listKeysByPrefix(prefix: string): Promise<string[]>;
}

/**
 * In-memory adapter used in unit tests and non-filesystem runtimes.
 */
export class MemoryStorageAdapter implements PersistentStorageAdapter {
  private store = new Map<string, string>();

  async getItem(key: string): Promise<string | null> {
    return this.store.has(key) ? (this.store.get(key) ?? null) : null;
  }

  async setItem(key: string, value: string): Promise<void> {
    this.store.set(key, value);
  }

  async removeItem(key: string): Promise<void> {
    this.store.delete(key);
  }

  async listKeysByPrefix(prefix: string): Promise<string[]> {
    const out: string[] = [];
    for (const key of this.store.keys()) {
      if (key.startsWith(prefix)) out.push(key);
    }
    return out;
  }
}

const INDEX_FILE = 'smn_offline_index_v1.json';

function sanitizeFileName(key: string): string {
  // Deterministic safe filename for app-private document directory
  let hash = 2166136261;
  for (let i = 0; i < key.length; i += 1) {
    hash ^= key.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  const safePrefix = key.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 48);
  return `smn_kv_${safePrefix}_${(hash >>> 0).toString(16)}.json`;
}

/**
 * App-private persistent key-value storage backed by `expo-file-system` (Paths.document).
 *
 * Security note:
 * - Auth tokens are NEVER stored here (only in `expo-secure-store`).
 * - Protected by Android/iOS OS File-Based Encryption (FBE) inside the app sandbox.
 * - Application-layer SQLCipher (`PRAGMA cipher_version`) is NOT active because
 *   `expo-sqlite` is not yet installed/rebuilt in this project.
 */
export function createExpoFileSystemStorageAdapter(): PersistentStorageAdapter {
  const getFs = () => {
    // Lazy require so Node-based unit tests never fail resolving native modules.
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    return require('expo-file-system') as typeof import('expo-file-system');
  };

  let indexCache: Record<string, string> | null = null;
  let writeQueue: Promise<void> = Promise.resolve();

  const enqueue = <T>(fn: () => Promise<T>): Promise<T> => {
    const next = writeQueue.then(fn, fn);
    writeQueue = next.then(
      () => undefined,
      () => undefined,
    );
    return next;
  };

  const loadIndex = async (): Promise<Record<string, string>> => {
    if (indexCache) return indexCache;
    try {
      const { File, Paths } = getFs();
      const idx = new File(Paths.document, INDEX_FILE);
      if (idx.exists) {
        const raw = await idx.text();
        const parsed = JSON.parse(raw) as Record<string, string>;
        if (parsed && typeof parsed === 'object') {
          indexCache = parsed;
          return indexCache;
        }
      }
    } catch {
      // Corrupt or missing index recovers cleanly
    }
    indexCache = {};
    return indexCache;
  };

  const saveIndex = async (index: Record<string, string>): Promise<void> => {
    const { File, Paths } = getFs();
    const target = new File(Paths.document, INDEX_FILE);
    target.write(JSON.stringify(index));
  };

  return {
    async getItem(key: string): Promise<string | null> {
      try {
        const index = await loadIndex();
        const fileName = index[key];
        if (!fileName) return null;
        const { File, Paths } = getFs();
        const file = new File(Paths.document, fileName);
        if (!file.exists) return null;
        return await file.text();
      } catch {
        return null;
      }
    },

    async setItem(key: string, value: string): Promise<void> {
      return enqueue(async () => {
        try {
          const { File, Paths } = getFs();
          const index = await loadIndex();
          const fileName = index[key] || sanitizeFileName(key);
          const file = new File(Paths.document, fileName);
          // Write payload first, then update index so readers never see partial index entries
          file.write(value);
          index[key] = fileName;
          await saveIndex(index);
        } catch {
          // Graceful no-op on full disk or unavailable FS
        }
      });
    },

    async removeItem(key: string): Promise<void> {
      return enqueue(async () => {
        try {
          const index = await loadIndex();
          const fileName = index[key];
          if (fileName) {
            const { File, Paths } = getFs();
            const file = new File(Paths.document, fileName);
            if (file.exists) file.delete();
            delete index[key];
            await saveIndex(index);
          }
        } catch {
          // Ignore missing file on cleanup
        }
      });
    },

    async listKeysByPrefix(prefix: string): Promise<string[]> {
      try {
        const index = await loadIndex();
        return Object.keys(index).filter((k) => k.startsWith(prefix));
      } catch {
        return [];
      }
    },
  };
}
