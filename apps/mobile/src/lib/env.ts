const DEFAULT_PROD_API = 'https://api.saymyname.in/api/v1';

/**
 * Resolved API base URL for native mobile requests.
 * Override locally with EXPO_PUBLIC_API_URL in apps/mobile/.env.local.
 */
export function getApiBaseUrl(): string {
  const raw = (process.env.EXPO_PUBLIC_API_URL || DEFAULT_PROD_API).trim();
  return raw.replace(/\/+$/, '');
}

export function getWebSocketUrl(): string {
  const explicit = (process.env.EXPO_PUBLIC_WS_URL || '').trim();
  if (explicit) return explicit.replace(/\/+$/, '');

  const apiBase = getApiBaseUrl();
  const wsBase = apiBase
    .replace(/^https:\/\//i, 'wss://')
    .replace(/^http:\/\//i, 'ws://')
    .replace(/\/api\/v1$/i, '');
  return wsBase;
}
