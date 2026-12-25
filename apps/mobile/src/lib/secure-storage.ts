import * as SecureStore from 'expo-secure-store';

const ACCESS_TOKEN_KEY = 'smn_access_token';
const REFRESH_TOKEN_KEY = 'smn_refresh_token';

const SECURE_OPTIONS: SecureStore.SecureStoreOptions = {
  keychainAccessible: SecureStore.AFTER_FIRST_UNLOCK_THIS_DEVICE_ONLY,
};

export interface StoredSessionTokens {
  accessToken: string;
  refreshToken: string;
}

let cachedAccessToken: string | null | undefined;
let cachedRefreshToken: string | null | undefined;

/**
 * Hardware-backed session storage (iOS Keychain / Android Keystore) with an in-memory cache.
 * Avoids redundant native Keystore IPC on every API request while never storing tokens in plain AsyncStorage.
 */
export async function saveSessionTokens(tokens: StoredSessionTokens): Promise<void> {
  cachedAccessToken = tokens.accessToken;
  cachedRefreshToken = tokens.refreshToken;
  await Promise.all([
    SecureStore.setItemAsync(ACCESS_TOKEN_KEY, tokens.accessToken, SECURE_OPTIONS),
    SecureStore.setItemAsync(REFRESH_TOKEN_KEY, tokens.refreshToken, SECURE_OPTIONS),
  ]);
}

export async function getAccessToken(): Promise<string | null> {
  if (cachedAccessToken !== undefined) {
    return cachedAccessToken;
  }
  try {
    const token = await SecureStore.getItemAsync(ACCESS_TOKEN_KEY, SECURE_OPTIONS);
    cachedAccessToken = token;
    return token;
  } catch {
    return null;
  }
}

export async function getRefreshToken(): Promise<string | null> {
  if (cachedRefreshToken !== undefined) {
    return cachedRefreshToken;
  }
  try {
    const token = await SecureStore.getItemAsync(REFRESH_TOKEN_KEY, SECURE_OPTIONS);
    cachedRefreshToken = token;
    return token;
  } catch {
    return null;
  }
}

export async function clearSessionTokens(): Promise<void> {
  cachedAccessToken = null;
  cachedRefreshToken = null;
  await Promise.all([
    SecureStore.deleteItemAsync(ACCESS_TOKEN_KEY, SECURE_OPTIONS).catch(() => undefined),
    SecureStore.deleteItemAsync(REFRESH_TOKEN_KEY, SECURE_OPTIONS).catch(() => undefined),
  ]);
}
