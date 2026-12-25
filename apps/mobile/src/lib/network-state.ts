export type NetworkStatus =
  | 'offline'
  | 'connecting'
  | 'limited'
  | 'online'
  | 'reconnecting';

export interface NetworkStateSnapshot {
  status: NetworkStatus;
  lastReachableAt: number | null;
  lastTransitionAt: number;
  consecutiveFailures: number;
}

type NetworkListener = (snapshot: NetworkStateSnapshot) => void;

export interface NetworkManagerOptions {
  /** URL for lightweight unauthenticated reachability probe (no auth tokens sent). */
  healthUrl: string;
  /** Optional custom fetch implementation for unit tests. */
  fetchFn?: typeof fetch;
  /** Debounce window (ms) before emitting a status change. */
  debounceMs?: number;
  /** Timeout (ms) for each reachability probe. */
  probeTimeoutMs?: number;
  /** Optional clock for deterministic tests. */
  nowFn?: () => number;
}

/**
 * Centralized network reachability state manager.
 * Distinguishes offline / connecting / limited (API unreachable) / online / reconnecting
 * without sending authentication tokens on health probes.
 */
export class NetworkStateManager {
  private readonly healthUrl: string;
  private readonly fetchFn: typeof fetch;
  private readonly debounceMs: number;
  private readonly probeTimeoutMs: number;
  private readonly nowFn: () => number;

  private status: NetworkStatus = 'online';
  private lastReachableAt: number | null = null;
  private lastTransitionAt: number;
  private consecutiveFailures = 0;
  private listeners = new Set<NetworkListener>();
  private debounceTimer: ReturnType<typeof setTimeout> | null = null;
  private probeInFlight: Promise<NetworkStatus> | null = null;
  private disposed = false;

  constructor(options: NetworkManagerOptions) {
    this.healthUrl = options.healthUrl;
    this.fetchFn = options.fetchFn ?? fetch;
    this.debounceMs = options.debounceMs ?? 120;
    this.probeTimeoutMs = options.probeTimeoutMs ?? 4000;
    this.nowFn = options.nowFn ?? Date.now;
    this.lastTransitionAt = this.nowFn();
  }

  getSnapshot(): NetworkStateSnapshot {
    return {
      status: this.status,
      lastReachableAt: this.lastReachableAt,
      lastTransitionAt: this.lastTransitionAt,
      consecutiveFailures: this.consecutiveFailures,
    };
  }

  subscribe(listener: NetworkListener): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  /**
   * Call when OS reports device lost/gained transport connectivity.
   */
  reportTransportConnected(connected: boolean): void {
    if (this.disposed) return;
    if (!connected) {
      this.transitionTo('offline');
      return;
    }
    if (this.status === 'offline' || this.status === 'limited') {
      this.transitionTo('reconnecting');
      void this.probeApiReachability();
    }
  }

  /**
   * Lightweight probe against the API health endpoint (no auth header attached).
   * Single-flight guarded so concurrent callers share one in-flight probe.
   */
  async probeApiReachability(): Promise<NetworkStatus> {
    if (this.disposed) return this.status;
    if (this.probeInFlight) return this.probeInFlight;

    let promise: Promise<NetworkStatus> | null = null;
    promise = (async () => {
      const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
      const timeout = controller
        ? setTimeout(() => controller.abort(), this.probeTimeoutMs)
        : null;
      try {
        const res = await this.fetchFn(this.healthUrl, {
          method: 'GET',
          headers: { Accept: 'application/json' },
          ...(controller ? { signal: controller.signal } : {}),
        });
        if (res.ok || res.status < 500) {
          this.consecutiveFailures = 0;
          this.lastReachableAt = this.nowFn();
          this.transitionTo('online');
          return 'online' as const;
        }
        this.consecutiveFailures += 1;
        this.transitionTo('limited');
        return 'limited' as const;
      } catch {
        this.consecutiveFailures += 1;
        const next: NetworkStatus = this.consecutiveFailures >= 2 ? 'offline' : 'limited';
        this.transitionTo(next);
        return next;
      } finally {
        if (timeout) clearTimeout(timeout);
        if (this.probeInFlight === promise) {
          this.probeInFlight = null;
        }
      }
    })();

    this.probeInFlight = promise;
    return promise;
  }

  /**
   * Report an observed request outcome so we avoid unnecessary background polling.
   */
  reportRequestOutcome(ok: boolean, statusCode?: number): void {
    if (this.disposed) return;
    if (ok || (typeof statusCode === 'number' && statusCode >= 200 && statusCode < 500)) {
      this.consecutiveFailures = 0;
      this.lastReachableAt = this.nowFn();
      if (this.status !== 'online') {
        this.transitionTo('online');
      }
      return;
    }
    if (typeof statusCode === 'number' && statusCode >= 500) {
      this.consecutiveFailures += 1;
      this.transitionTo('limited');
      return;
    }
    // Network error with no HTTP status
    this.consecutiveFailures += 1;
    this.transitionTo(this.consecutiveFailures >= 2 ? 'offline' : 'limited');
  }

  dispose(): void {
    this.disposed = true;
    if (this.debounceTimer) {
      clearTimeout(this.debounceTimer);
      this.debounceTimer = null;
    }
    this.listeners.clear();
  }

  private transitionTo(next: NetworkStatus): void {
    if (this.status === next) return;
    this.status = next;
    this.lastTransitionAt = this.nowFn();
    if (this.debounceTimer) {
      clearTimeout(this.debounceTimer);
      this.debounceTimer = null;
    }
    if (this.debounceMs <= 0) {
      this.emit();
      return;
    }
    this.debounceTimer = setTimeout(() => {
      this.debounceTimer = null;
      this.emit();
    }, this.debounceMs);
  }

  private emit(): void {
    const snap = this.getSnapshot();
    this.listeners.forEach((listener) => listener(snap));
  }
}
