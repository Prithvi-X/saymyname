import React, { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';

// Register WebRTC globals for LiveKit BEFORE any module imports livekit-client.
// Safe try/catch so standard Expo Go (without WebRTC native binaries) never crashes on boot.
try {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const livekitRn = require('@livekit/react-native') as { registerGlobals?: () => void };
  if (typeof livekitRn?.registerGlobals === 'function') {
    livekitRn.registerGlobals();
  }
} catch {
  // Running in Expo Go or runtime without native WebRTC
}

import { useFonts } from 'expo-font';
import { Slot, useRouter, useSegments } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import {
  InstrumentSans_400Regular,
  InstrumentSans_500Medium,
  InstrumentSans_600SemiBold,
  InstrumentSans_700Bold,
} from '@expo-google-fonts/instrument-sans';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { PixelLoadingIdentity, PixelSignalMark } from '@/components/brand';
import {
  markNotificationResponseHandled,
  registerPushDeviceIfPossible,
  resolveNotificationTarget,
  shouldSuppressForegroundNotification,
  subscribePushTokenChanges,
} from '@/lib/push-notifications';
import * as Notifications from 'expo-notifications';
import { AuthProvider, useAuth } from '@/lib/auth-context';
import { BadgesProvider } from '@/lib/badges-context';
import { ToastProvider, useToast } from '@/components/ui';
import { signalColors, spacing } from '@/theme/tokens';

void SplashScreen.preventAutoHideAsync().catch(() => undefined);

const FONT_LOAD_TIMEOUT_MS = 2500;

function AuthGate({ children }: { children: React.ReactNode }) {
  const { stage } = useAuth();
  const { showToast } = useToast();
  const segments = useSegments();
  const router = useRouter();

  useEffect(() => {
    if (stage === 'loading') return;

    const top = segments[0];
    const sub = segments[1];
    if (stage === 'unauthenticated') {
      if (top !== '(auth)') {
        router.replace('/(auth)/login');
      }
      return;
    }

    if (stage === 'age_verification') {
      if (top !== '(onboarding)' || sub !== 'age-gate') {
        router.replace('/(onboarding)/age-gate');
      }
      return;
    }

    if (stage === 'student_verification') {
      if (top !== '(onboarding)' || sub !== 'student-verification') {
        router.replace('/(onboarding)/student-verification');
      }
      return;
    }

    if (stage === 'profile_setup') {
      if (top !== '(onboarding)' || sub !== 'profile-setup') {
        router.replace('/(onboarding)/profile-setup');
      }
      return;
    }

    if (stage === 'active' && (top === '(auth)' || top === '(onboarding)' || !top)) {
      router.replace('/(tabs)/discover');
    }
  }, [stage, segments, router]);

  useEffect(() => {
    if (stage !== 'active') return;
    void registerPushDeviceIfPossible();
    const unsubTokenRotation = subscribePushTokenChanges();

    // Handle cold-start notification tap (app launched directly from notification)
    void Notifications.getLastNotificationResponseAsync()
      .then((response) => {
        if (!response) return;
        const responseId = response.notification.request.identifier;
        if (!markNotificationResponseHandled(responseId)) return;
        const target = resolveNotificationTarget(
          response.notification.request.content.data as Record<string, unknown> | undefined,
        );
        if (target) {
          router.push(target as never);
        }
      })
      .catch(() => undefined);

    const receivedSub = Notifications.addNotificationReceivedListener((notification) => {
      const content = notification.request.content;
      const data = content.data as Record<string, unknown> | undefined;
      if (shouldSuppressForegroundNotification(data)) return;

      // Incoming calls already open the full-screen GlobalCallOverlay
      const type = String(data?.type ?? data?.kind ?? '').toLowerCase();
      if (type.includes('call')) return;

      const title = (content.title || '').trim();
      const body = (content.body || '').trim();
      const message = title && body ? `${title} · ${body}` : title || body || 'New notification';
      const target = resolveNotificationTarget(data);

      showToast({
        message,
        tone: type.includes('match') ? 'match' : 'info',
        durationMs: 3600,
        actionLabel: target ? 'View' : undefined,
        onAction: target ? () => router.push(target as never) : undefined,
      });
    });

    const responseSub = Notifications.addNotificationResponseReceivedListener((response) => {
      const responseId = response.notification.request.identifier;
      if (!markNotificationResponseHandled(responseId)) return;
      const target = resolveNotificationTarget(
        response.notification.request.content.data as Record<string, unknown> | undefined,
      );
      if (target) {
        router.push(target as never);
      }
    });

    return () => {
      unsubTokenRotation();
      receivedSub.remove();
      responseSub.remove();
    };
  }, [router, showToast, stage]);

  if (stage === 'loading') {
    return (
      <View style={styles.loadingScreen}>
        <PixelSignalMark variant="compact" size={44} centerTone="rose" />
        <PixelLoadingIdentity size="md" label="Loading SayMyName" />
      </View>
    );
  }

  return <>{children}</>;
}

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({
    InstrumentSans_400Regular,
    InstrumentSans_500Medium,
    InstrumentSans_600SemiBold,
    InstrumentSans_700Bold,
  });
  const [fontTimedOut, setFontTimedOut] = useState(false);

  const fontsReady = Boolean(fontsLoaded || fontError || fontTimedOut);

  useEffect(() => {
    if (fontsLoaded || fontError) return;
    const timer = setTimeout(() => {
      setFontTimedOut(true);
    }, FONT_LOAD_TIMEOUT_MS);
    return () => clearTimeout(timer);
  }, [fontsLoaded, fontError]);

  useEffect(() => {
    if (!fontsReady) return;
    void SplashScreen.hideAsync().catch(() => undefined);
  }, [fontsReady]);

  return (
    <SafeAreaProvider>
      <ToastProvider>
        <AuthProvider>
          <BadgesProvider>
            <StatusBar style="light" />
            <View style={styles.root}>
              {fontsReady ? (
                <AuthGate>
                  <Slot />
                </AuthGate>
              ) : (
                <View style={styles.loadingScreen} />
              )}
            </View>
          </BadgesProvider>
        </AuthProvider>
      </ToastProvider>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: signalColors.void,
  },
  loadingScreen: {
    flex: 1,
    backgroundColor: signalColors.void,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xl,
  },
});
