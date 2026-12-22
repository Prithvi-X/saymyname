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

/**
 * Hardware-backed session storage (iOS Keychain / Android Keystore).
 * Never stores tokens in plain AsyncStorage or logs raw token values.
 */
export async function saveSessionTokens(tokens: StoredSessionTokens): Promise<void> {
  await Promise.all([
    SecureStore.setItemAsync(ACCESS_TOKEN_KEY, tokens.accessToken, SECURE_OPTIONS),
    SecureStore.setItemAsync(REFRESH_TOKEN_KEY, tokens.refreshToken, SECURE_OPTIONS),
  ]);
}

export async function getAccessToken(): Promise<string | null> {
  try {
    return await SecureStore.getItemAsync(ACCESS_TOKEN_KEY, SECURE_OPTIONS);
  } catch {
    return null;
  }
}

export async function getRefreshToken(): Promise<string | null> {
  try {
    return await SecureStore.getItemAsync(REFRESH_TOKEN_KEY, SECURE_OPTIONS);
  } catch {
    return null;
  }
}

export async function clearSessionTokens(): Promise<void> {
  await Promise.all([
    SecureStore.deleteItemAsync(ACCESS_TOKEN_KEY, SECURE_OPTIONS).catch(() => undefined),
    SecureStore.deleteItemAsync(REFRESH_TOKEN_KEY, SECURE_OPTIONS).catch(() => undefined),
  ]);
}
