import {
  createExpoFileSystemStorageAdapter,
  MemoryStorageAdapter,
  type PersistentStorageAdapter,
} from './persistent-storage';

export type OutboxMessageState =
  | 'draft'
  | 'queued'
  | 'sending'
  | 'accepted'
  | 'delivered'
  | 'read'
  | 'failed'
  | 'cancelled';

export interface OutboxOperation {
  operationId: string;
  accountId: string;
  conversationId: string;
  clientAssignedUuid: string;
  bodyText: string;
  state: OutboxMessageState;
  retryCount: number;
  nextRetryAt: number;
  createdAt: number;
  lastError: string | null;
}

export interface RetryDecision {
  retryable: boolean;
  retryAfterMs?: number;
  reason: string;
}

const MAX_BACKOFF_MS = 60_000;
const BASE_BACKOFF_MS = 1_500;
const MAX_RETRIES = 6;

/**
 * Classifies an error from sending a message.
 * - Retries transient network errors, timeouts, 429 (honoring Retry-After), and 5xx.
 * - Never retries permanent 4xx validation, authorization, policy, or conflict errors.
 */
export function classifySendError(err: unknown): RetryDecision {
  const status =
    err && typeof err === 'object' && 'status' in err && typeof (err as { status: unknown }).status === 'number'
      ? (err as { status: number }).status
      : undefined;

  if (status === undefined) {
    return { retryable: true, reason: 'network_error' };
  }
  if (status === 429) {
    const retryAfterSec =
      err && typeof err === 'object' && 'retryAfterSeconds' in err
        ? Number((err as { retryAfterSeconds?: unknown }).retryAfterSeconds)
        : NaN;
    return {
      retryable: true,
      ...(Number.isFinite(retryAfterSec) && retryAfterSec > 0
        ? { retryAfterMs: Math.min(MAX_BACKOFF_MS, retryAfterSec * 1000) }
        : {}),
      reason: 'rate_limited',
    };
  }
  if (status >= 500 || status === 408) {
    return { retryable: true, reason: `http_${status}` };
  }
  return { retryable: false, reason: `permanent_http_${status}` };
}

/**
 * Exponential backoff with +/-25% jitter for retryable outbox operations.
 */
export function computeBackoffMs(
  retryCount: number,
  randomFn: () => number = Math.random,
  overrideMinMs?: number,
): number {
  const exp = Math.min(MAX_BACKOFF_MS, BASE_BACKOFF_MS * Math.pow(2, Math.max(0, retryCount)));
  const jitterFactor = 0.75 + Math.max(0, Math.min(1, randomFn())) * 0.5;
  const jittered = Math.round(exp * jitterFactor);
  const clamped = Math.min(MAX_BACKOFF_MS, Math.max(500, jittered));
  if (typeof overrideMinMs === 'number' && overrideMinMs > 0) {
    return Math.min(MAX_BACKOFF_MS, Math.max(clamped, overrideMinMs));
  }
  return clamped;
}

export type OutboxSendFn = (op: OutboxOperation) => Promise<void>;

/**
 * Account-isolated in-memory outgoing message queue, draft store, and sync-cursor tracker.
 *
 * NOTE: expo-sqlite with SQLCipher is not yet installed/rebuilt in this repo.
 * Auth tokens are NEVER stored here (only in expo-secure-store).
 * Every record is strictly scoped by accountId so switching accounts or logging out
 * can never expose or send another account's pending messages or drafts.
 */
export class OfflineOutboxManager {
  private activeAccountId: string | null = null;
  private accountGeneration = 0;
  private operations = new Map<string, OutboxOperation>();
  private drafts = new Map<string, string>();
  private syncCursors = new Map<string, number>();
  private inFlightConversations = new Set<string>();
  private readonly nowFn: () => number;
  private readonly randomFn: () => number;
  private readonly storage: PersistentStorageAdapter;
  private readonly persistPrefix = 'smn:outbox:';

  constructor(options?: {
    nowFn?: () => number;
    randomFn?: () => number;
    storage?: PersistentStorageAdapter;
  }) {
    this.nowFn = options?.nowFn ?? Date.now;
    this.randomFn = options?.randomFn ?? Math.random;
    this.storage = options?.storage ?? new MemoryStorageAdapter();
  }

  private persistKey(accountId: string): string {
    return `${this.persistPrefix}${accountId}`;
  }

  /**
   * Restores pending outbox operations, retry state, drafts, and sync cursors
   * for the given account after app restart or Android process death.
   */
  async hydrateAccount(accountId: string): Promise<void> {
    if (!accountId) return;
    try {
      const raw = await this.storage.getItem(this.persistKey(accountId));
      if (!raw) return;
      const snap = JSON.parse(raw) as {
        v?: number;
        operations?: OutboxOperation[];
        drafts?: Record<string, string>;
        syncCursors?: Record<string, number>;
      };
      if (!snap || typeof snap !== 'object') return;
      if (snap.v !== undefined && snap.v !== 1) return;
      if (Array.isArray(snap?.operations)) {
        for (const op of snap.operations) {
          if (op && op.accountId === accountId && op.operationId) {
            // Recover any operation left in 'sending' during process death back to 'queued'
            this.operations.set(op.operationId, {
              ...op,
              state: op.state === 'sending' ? 'queued' : op.state,
            });
          }
        }
      }
      if (snap?.drafts && typeof snap.drafts === 'object') {
        for (const [convId, text] of Object.entries(snap.drafts)) {
          if (typeof text === 'string' && text.length > 0) {
            this.drafts.set(this.scopeKey(accountId, convId), text);
          }
        }
      }
      if (snap?.syncCursors && typeof snap.syncCursors === 'object') {
        for (const [convId, seq] of Object.entries(snap.syncCursors)) {
          if (typeof seq === 'number' && Number.isFinite(seq) && seq >= 0) {
            this.setLastSyncedSeq(accountId, convId, seq);
          }
        }
      }
    } catch {
      // Corrupt snapshot never crashes startup
    }
  }

  /**
   * Atomically snapshots all account-scoped operations, drafts, and cursors
   * to persistent storage. Never stores authentication tokens.
   */
  async persistAccount(accountId: string): Promise<void> {
    if (!accountId) return;
    const prefix = `${accountId}::`;
    const operations: OutboxOperation[] = [];
    for (const op of this.operations.values()) {
      if (op.accountId === accountId && op.state !== 'cancelled' && op.state !== 'accepted') {
        operations.push(op);
      }
    }
    const drafts: Record<string, string> = {};
    for (const [k, v] of this.drafts.entries()) {
      if (k.startsWith(prefix)) drafts[k.slice(prefix.length)] = v;
    }
    const syncCursors: Record<string, number> = {};
    for (const [k, v] of this.syncCursors.entries()) {
      if (k.startsWith(prefix)) syncCursors[k.slice(prefix.length)] = v;
    }
    await this.storage.setItem(
      this.persistKey(accountId),
      JSON.stringify({ v: 1, operations, drafts, syncCursors }),
    );
  }

  private scopeKey(accountId: string, conversationId: string): string {
    return `${accountId}::${conversationId}`;
  }

  setActiveAccount(accountId: string | null): void {
    if (this.activeAccountId === accountId) return;
    this.accountGeneration += 1;
    this.activeAccountId = accountId;
  }

  /**
   * Called on sign-out: bumps generation to abort in-flight callbacks and purges
   * all account-scoped drafts, cursors, and queued operations from memory.
   */
  clearAccount(accountId: string): void {
    if (this.activeAccountId === accountId) {
      this.accountGeneration += 1;
      this.activeAccountId = null;
    }
    const prefix = `${accountId}::`;
    for (const [id, op] of this.operations.entries()) {
      if (op.accountId === accountId) {
        this.operations.delete(id);
      }
    }
    for (const key of this.drafts.keys()) {
      if (key.startsWith(prefix)) this.drafts.delete(key);
    }
    for (const key of this.syncCursors.keys()) {
      if (key.startsWith(prefix)) this.syncCursors.delete(key);
    }
    void this.storage.removeItem(this.persistKey(accountId));
  }

  saveDraft(accountId: string, conversationId: string, text: string): void {
    if (!accountId || !conversationId) return;
    const key = this.scopeKey(accountId, conversationId);
    if (!text) {
      this.drafts.delete(key);
      return;
    }
    this.drafts.set(key, text);
    void this.persistAccount(accountId);
  }

  getDraft(accountId: string, conversationId: string): string {
    if (!accountId || !conversationId) return '';
    return this.drafts.get(this.scopeKey(accountId, conversationId)) ?? '';
  }

  setLastSyncedSeq(accountId: string, conversationId: string, seq: number): void {
    if (!accountId || !conversationId || !Number.isFinite(seq) || seq < 0) return;
    const key = this.scopeKey(accountId, conversationId);
    const prev = this.syncCursors.get(key) ?? 0;
    if (seq > prev) {
      this.syncCursors.set(key, Math.floor(seq));
      void this.persistAccount(accountId);
    }
  }

  getLastSyncedSeq(accountId: string, conversationId: string): number {
    if (!accountId || !conversationId) return 0;
    return this.syncCursors.get(this.scopeKey(accountId, conversationId)) ?? 0;
  }

  enqueueMessage(params: {
    accountId: string;
    conversationId: string;
    clientAssignedUuid: string;
    bodyText: string;
  }): OutboxOperation {
    const existing = this.operations.get(params.clientAssignedUuid);
    if (existing) {
      if (
        existing.accountId !== params.accountId ||
        existing.conversationId !== params.conversationId
      ) {
        throw new Error('Outbox idempotency key collision across account or conversation.');
      }
      return existing;
    }

    const op: OutboxOperation = {
      operationId: params.clientAssignedUuid,
      accountId: params.accountId,
      conversationId: params.conversationId,
      clientAssignedUuid: params.clientAssignedUuid,
      bodyText: params.bodyText,
      state: 'queued',
      retryCount: 0,
      nextRetryAt: this.nowFn(),
      createdAt: this.nowFn(),
      lastError: null,
    };
    this.operations.set(op.operationId, op);
    void this.persistAccount(params.accountId);
    return op;
  }

  getPendingForConversation(accountId: string, conversationId: string): OutboxOperation[] {
    const result: OutboxOperation[] = [];
    for (const op of this.operations.values()) {
      if (
        op.accountId === accountId &&
        op.conversationId === conversationId &&
        (op.state === 'queued' || op.state === 'sending' || op.state === 'failed')
      ) {
        result.push(op);
      }
    }
    return result.sort((a, b) => a.createdAt - b.createdAt);
  }

  /**
   * Processes queued operations for the active account in FIFO order per conversation.
   * Stops immediately if active account changes mid-flight.
   */
  async flushConversation(
    accountId: string,
    conversationId: string,
    sendFn: OutboxSendFn,
  ): Promise<{ sent: number; failed: number; deferred: number }> {
    const stats = { sent: 0, failed: 0, deferred: 0 };
    if (!accountId || this.activeAccountId !== accountId) return stats;

    const convKey = this.scopeKey(accountId, conversationId);
    if (this.inFlightConversations.has(convKey)) return stats;

    const startGen = this.accountGeneration;
    this.inFlightConversations.add(convKey);
    try {
      const candidates = this.getPendingForConversation(accountId, conversationId);
      for (const op of candidates) {
        if (this.accountGeneration !== startGen || this.activeAccountId !== accountId) {
          break;
        }
        if (op.state !== 'queued') continue;
        if (op.nextRetryAt > this.nowFn()) {
          stats.deferred += 1;
          break;
        }

        op.state = 'sending';
        try {
          await sendFn({ ...op });
          if (this.accountGeneration !== startGen || this.activeAccountId !== accountId) {
            break;
          }
          op.state = 'accepted';
          op.lastError = null;
          this.operations.delete(op.operationId);
          stats.sent += 1;
        } catch (err) {
          if (this.accountGeneration !== startGen || this.activeAccountId !== accountId) {
            break;
          }
          const decision = classifySendError(err);
          op.lastError = decision.reason;
          if (!decision.retryable || op.retryCount >= MAX_RETRIES) {
            op.state = 'failed';
            stats.failed += 1;
          } else {
            op.retryCount += 1;
            op.state = 'queued';
            op.nextRetryAt =
              this.nowFn() + computeBackoffMs(op.retryCount, this.randomFn, decision.retryAfterMs);
            stats.deferred += 1;
            // Preserve per-conversation ordering: do not send later messages past a deferred one.
            break;
          }
        }
      }
    } finally {
      this.inFlightConversations.delete(convKey);
      void this.persistAccount(accountId);
    }
    return stats;
  }

  /**
   * Explicitly retries a permanently failed operation while preserving its clientAssignedUuid.
   */
  requeueFailed(accountId: string, operationId: string): boolean {
    const op = this.operations.get(operationId);
    if (!op || op.accountId !== accountId || op.state !== 'failed') return false;
    op.state = 'queued';
    op.retryCount = 0;
    op.nextRetryAt = this.nowFn();
    op.lastError = null;
    return true;
  }

  cancelOperation(accountId: string, operationId: string): boolean {
    const op = this.operations.get(operationId);
    if (!op || op.accountId !== accountId) return false;
    op.state = 'cancelled';
    this.operations.delete(operationId);
    return true;
  }
}

export const offlineOutbox = new OfflineOutboxManager({
  storage: createExpoFileSystemStorageAdapter(),
});
