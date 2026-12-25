import { getApiBaseUrl } from './env';
import {
  clearSessionTokens,
  getAccessToken,
  getRefreshToken,
  saveSessionTokens,
} from './secure-storage';

export class ApiError extends Error {
  status: number;
  code?: string;
  retryAfterSeconds?: number;

  constructor(message: string, status: number, code?: string, retryAfterSeconds?: number) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.retryAfterSeconds = retryAfterSeconds;
  }
}

export interface ApiRequestOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  body?: unknown;
  auth?: boolean;
  timeoutMs?: number;
  headers?: Record<string, string>;
}

let inFlightRefresh: Promise<{ accessToken: string; refreshToken: string } | null> | null = null;
let onSessionExpiredCallback: (() => void) | null = null;
let sessionGeneration = 0;
const inFlightGets = new Map<string, Promise<unknown>>();

export function clearInFlightGetRequests(): void {
  sessionGeneration += 1;
  inFlightGets.clear();
  inFlightRefresh = null;
}

export function getSessionGeneration(): number {
  return sessionGeneration;
}

export function setOnSessionExpired(handler: (() => void) | null): void {
  onSessionExpiredCallback = handler;
}

/**
 * Single-flight refresh mutex prevents parallel 401 calls from racing
 * and revoking a freshly rotated refresh token.
 */
async function refreshTokensSingleFlight(): Promise<{
  accessToken: string;
  refreshToken: string;
} | null> {
  if (inFlightRefresh) {
    return inFlightRefresh;
  }

  inFlightRefresh = (async () => {
    const refreshToken = await getRefreshToken();
    if (!refreshToken) return null;

    try {
      const res = await fetch(`${getApiBaseUrl()}/identity/refresh`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ refreshToken }),
      });

      if (res.status === 401 || res.status === 403) {
        inFlightGets.clear();
        await clearSessionTokens();
        onSessionExpiredCallback?.();
        return null;
      }

      if (!res.ok) return null;
      const data = await res.json();
      if (data?.accessToken) {
        const nextPair = {
          accessToken: String(data.accessToken),
          refreshToken: String(data.refreshToken || refreshToken),
        };
        await saveSessionTokens(nextPair);
        return nextPair;
      }
      return null;
    } catch {
      return null;
    } finally {
      setTimeout(() => {
        inFlightRefresh = null;
      }, 3000);
    }
  })();

  return inFlightRefresh;
}

function parseErrorPayload(payload: unknown, fallbackStatus: number): {
  message: string;
  code?: string;
} {
  if (payload && typeof payload === 'object') {
    const rec = payload as Record<string, unknown>;
    const rawMsg = rec.message;
    const message = Array.isArray(rawMsg)
      ? rawMsg.map(String).join(', ')
      : typeof rawMsg === 'string' && rawMsg.trim()
        ? rawMsg
        : `Request failed (${fallbackStatus})`;
    const code = typeof rec.code === 'string' ? rec.code : undefined;
    return { message, code };
  }
  return { message: `Request failed (${fallbackStatus})` };
}

export async function apiRequest<T = unknown>(
  path: string,
  options: ApiRequestOptions = {},
): Promise<T> {
  const { method = 'GET', body, auth = true, timeoutMs = 15000, headers: extraHeaders } = options;
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  const requestGeneration = sessionGeneration;
  const dedupeKey =
    method === 'GET' && !extraHeaders
      ? `${auth ? 'auth' : 'pub'}:g${requestGeneration}:${normalizedPath}`
      : null;

  if (dedupeKey) {
    const existing = inFlightGets.get(dedupeKey);
    if (existing) {
      return existing as Promise<T>;
    }
  }

  const runRequest = async (): Promise<T> => {
    const execute = async (token: string | null): Promise<Response> => {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), timeoutMs);

      try {
        const headers: Record<string, string> = {
          Accept: 'application/json',
          ...extraHeaders,
        };
        if (body !== undefined) {
          headers['Content-Type'] = 'application/json';
        }
        if (auth && token) {
          headers.Authorization = `Bearer ${token}`;
        }

        return await fetch(`${getApiBaseUrl()}${normalizedPath}`, {
          method,
          headers,
          body: body !== undefined ? JSON.stringify(body) : undefined,
          signal: controller.signal,
        });
      } finally {
        clearTimeout(timer);
      }
    };

    let accessToken = auth ? await getAccessToken() : null;
    let response: Response;

    try {
      response = await execute(accessToken);
    } catch (err: unknown) {
      const isAbort = err instanceof Error && err.name === 'AbortError';
      throw new ApiError(
        isAbort ? 'Request timed out. Check your connection and try again.' : 'Unable to reach SayMyName right now.',
        0,
        isAbort ? 'TIMEOUT' : 'NETWORK_ERROR',
      );
    }

    if (auth && requestGeneration !== sessionGeneration) {
      throw new ApiError('Session changed while request was in flight.', 0, 'SESSION_CHANGED');
    }

    if (auth && response.status === 401) {
      const rotated = await refreshTokensSingleFlight();
      if (requestGeneration !== sessionGeneration) {
        throw new ApiError('Session changed while refreshing token.', 0, 'SESSION_CHANGED');
      }
      if (rotated?.accessToken) {
        accessToken = rotated.accessToken;
        response = await execute(accessToken);
      }
    }

    const retryAfterRaw = response.headers.get('retry-after');
    const retryAfterSeconds = retryAfterRaw ? Number(retryAfterRaw) : undefined;

    if (response.status === 204) {
      return undefined as T;
    }

    const text = await response.text();
    let parsed: unknown = null;
    if (text) {
      try {
        parsed = JSON.parse(text);
      } catch {
        parsed = { message: text };
      }
    }

    if (!response.ok) {
      const { message, code } = parseErrorPayload(parsed, response.status);
      throw new ApiError(
        message,
        response.status,
        code,
        Number.isFinite(retryAfterSeconds) ? retryAfterSeconds : undefined,
      );
    }

    if (auth && requestGeneration !== sessionGeneration) {
      throw new ApiError('Session changed while request was in flight.', 0, 'SESSION_CHANGED');
    }

    return parsed as T;
  };

  if (!dedupeKey) {
    return runRequest();
  }

  const promise = runRequest().finally(() => {
    if (inFlightGets.get(dedupeKey) === promise) {
      inFlightGets.delete(dedupeKey);
    }
  });
  inFlightGets.set(dedupeKey, promise);
  return promise;
}
