import { Platform } from 'react-native';
import Constants from 'expo-constants';
import * as Device from 'expo-device';
import * as Notifications from 'expo-notifications';
import { apiRequest } from './api-client';
import { signalColors } from '@/theme/tokens';

// Configure calm foreground banner presentation without interrupting active screens
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: true,
  }),
});

let cachedDeviceToken: string | null = null;

function resolveProjectId(): string | undefined {
  const fromEas = Constants.easConfig?.projectId;
  const fromExtra = (Constants.expoConfig?.extra as { eas?: { projectId?: string } } | undefined)
    ?.eas?.projectId;
  return fromEas || fromExtra;
}

/**
 * Requests OS notification permission (physical devices only), retrieves an Expo Push Token,
 * configures the Android heads-up channel, and registers the device on the SayMyName backend.
 * Safe no-op on emulators or when permissions are denied / unsupported in Expo Go.
 */
export async function registerPushDeviceIfPossible(): Promise<string | null> {
  if (!Device.isDevice) {
    return null;
  }

  try {
    if (Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync('default', {
        name: 'Messages & Matches',
        importance: Notifications.AndroidImportance.HIGH,
        vibrationPattern: [0, 180, 120, 180],
        lightColor: signalColors.signalBlue,
      });
    }

    const existing = await Notifications.getPermissionsAsync();
    let finalStatus = existing.status;
    if (finalStatus !== 'granted') {
      const requested = await Notifications.requestPermissionsAsync();
      finalStatus = requested.status;
    }
    if (finalStatus !== 'granted') {
      return null;
    }

    const projectId = resolveProjectId();
    if (!projectId) {
      return null;
    }

    const tokenRes = await Notifications.getExpoPushTokenAsync({ projectId });
    const deviceToken = tokenRes.data?.trim();
    if (!deviceToken) {
      return null;
    }

    const appVersion = Constants.expoConfig?.version || '1.0.0';
    await apiRequest('/notifications/devices', {
      method: 'POST',
      auth: true,
      body: {
        deviceToken,
        deviceOs: Platform.OS === 'ios' ? 'ios' : 'android',
        appVersion,
      },
    });

    cachedDeviceToken = deviceToken;
    return deviceToken;
  } catch {
    // Gracefully skip on unsupported runtimes (e.g., Expo Go SDK 53+ Android remote push limits)
    return null;
  }
}

/**
 * Deactivates the registered push token on sign-out so this device stops receiving
 * notifications for the signed-out account.
 */
export async function unregisterPushDevice(): Promise<void> {
  const token = cachedDeviceToken;
  if (!token) return;
  cachedDeviceToken = null;
  await apiRequest('/notifications/devices', {
    method: 'DELETE',
    auth: true,
    body: { deviceToken: token },
  }).catch(() => undefined);
}

export interface PushNavigationTarget {
  pathname:
    | '/(tabs)/chats/[conversationId]'
    | '/(tabs)/chats'
    | '/(tabs)/likes'
    | '/together/[relationshipId]';
  params?: Record<string, string>;
}

/**
 * Maps notification `data` payload into a safe typed Expo Router target.
 */
export function resolveNotificationTarget(
  data: Record<string, unknown> | undefined | null,
): PushNavigationTarget | null {
  if (!data || typeof data !== 'object') return null;

  const conversationId = typeof data.conversationId === 'string' ? data.conversationId : null;
  if (conversationId) {
    const params: Record<string, string> = { conversationId };
    if (typeof data.peerName === 'string') params.peerName = data.peerName;
    if (typeof data.peerPhoto === 'string') params.peerPhoto = data.peerPhoto;
    if (typeof data.matchId === 'string') params.matchId = data.matchId;
    if (typeof data.profileId === 'string') params.profileId = data.profileId;
    return { pathname: '/(tabs)/chats/[conversationId]', params };
  }

  const relationshipId = typeof data.relationshipId === 'string' ? data.relationshipId : null;
  if (relationshipId) {
    return { pathname: '/together/[relationshipId]', params: { relationshipId } };
  }

  const type = typeof data.type === 'string' ? data.type.toLowerCase() : '';
  if (type.includes('like')) {
    return { pathname: '/(tabs)/likes' };
  }
  if (type.includes('match') || type.includes('message') || type.includes('call')) {
    return { pathname: '/(tabs)/chats' };
  }

  return null;
}
