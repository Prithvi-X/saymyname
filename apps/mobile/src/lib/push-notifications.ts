import { AppState, Platform } from 'react-native';
import Constants from 'expo-constants';
import * as Device from 'expo-device';
import * as Notifications from 'expo-notifications';
import { apiRequest } from './api-client';
import { signalColors } from '@/theme/tokens';
import {
  markNotificationResponseHandled,
  resolveNotificationTarget,
  setActiveConversationId,
  shouldSuppressForegroundNotification,
  type PushNavigationTarget,
} from './notification-routing';

export {
  markNotificationResponseHandled,
  resolveNotificationTarget,
  setActiveConversationId,
  shouldSuppressForegroundNotification,
  type PushNavigationTarget,
};

// When the app is in the foreground, suppress OS system notification banners/sounds
// and let our in-app floating toast handle presentation (like Instagram / Hinge).
Notifications.setNotificationHandler({
  handleNotification: async (notification) => {
    const isForeground = AppState.currentState === 'active';
    if (isForeground) {
      return {
        shouldShowBanner: false,
        shouldShowList: false,
        shouldPlaySound: false,
        shouldSetBadge: true,
      };
    }
    const data = notification.request.content.data as Record<string, unknown> | undefined;
    const suppress = shouldSuppressForegroundNotification(data);
    return {
      shouldShowBanner: !suppress,
      shouldShowList: !suppress,
      shouldPlaySound: !suppress,
      shouldSetBadge: true,
    };
  },
});

let cachedDeviceToken: string | null = null;

function resolveProjectId(): string | undefined {
  const fromEas = Constants.easConfig?.projectId;
  const fromExtra = (Constants.expoConfig?.extra as { eas?: { projectId?: string } } | undefined)
    ?.eas?.projectId;
  return fromEas || fromExtra;
}

async function ensureAndroidChannels(): Promise<void> {
  if (Platform.OS !== 'android') return;
  await Promise.all([
    Notifications.setNotificationChannelAsync('messages', {
      name: 'Messages',
      importance: Notifications.AndroidImportance.HIGH,
      vibrationPattern: [0, 160, 100, 160],
      lightColor: signalColors.signalBlue,
    }),
    Notifications.setNotificationChannelAsync('matches_likes', {
      name: 'Matches & Likes',
      importance: Notifications.AndroidImportance.DEFAULT,
      lightColor: signalColors.signalBlue,
    }),
    Notifications.setNotificationChannelAsync('calls', {
      name: 'Incoming Audio Calls',
      importance: Notifications.AndroidImportance.MAX,
      vibrationPattern: [0, 250, 200, 250],
      lightColor: signalColors.signalBlue,
    }),
    Notifications.setNotificationChannelAsync('account', {
      name: 'Account & Safety',
      importance: Notifications.AndroidImportance.HIGH,
      lightColor: signalColors.signalBlue,
    }),
    Notifications.setNotificationChannelAsync('default', {
      name: 'General',
      importance: Notifications.AndroidImportance.DEFAULT,
      lightColor: signalColors.signalBlue,
    }),
  ]);
}

async function postDeviceTokenToBackend(deviceToken: string): Promise<void> {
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
}

/**
 * Requests OS notification permission (physical devices only), retrieves an Expo Push Token,
 * configures dedicated Android notification channels, and registers the device on the backend.
 * Safe no-op on emulators or when permissions are denied / unsupported in Expo Go.
 */
export async function registerPushDeviceIfPossible(): Promise<string | null> {
  if (!Device.isDevice) {
    return null;
  }

  try {
    await ensureAndroidChannels();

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

    await postDeviceTokenToBackend(deviceToken);
    return deviceToken;
  } catch {
    // Gracefully skip on unsupported runtimes (e.g., Expo Go SDK 53+ Android remote push limits)
    return null;
  }
}

/**
 * Listens for OS push token rotations while signed in and re-registers the refreshed
 * Expo Push Token with the backend. Returns an unsubscribe cleanup function.
 */
export function subscribePushTokenChanges(): () => void {
  if (!Device.isDevice) return () => undefined;
  const sub = Notifications.addPushTokenListener(() => {
    void (async () => {
      try {
        const projectId = resolveProjectId();
        if (!projectId) return;
        const tokenRes = await Notifications.getExpoPushTokenAsync({ projectId });
        const refreshed = tokenRes.data?.trim();
        if (!refreshed || refreshed === cachedDeviceToken) return;
        await postDeviceTokenToBackend(refreshed);
      } catch {
        // Ignore transient rotation sync errors; next cold start retries
      }
    })();
  });
  return () => sub.remove();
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
