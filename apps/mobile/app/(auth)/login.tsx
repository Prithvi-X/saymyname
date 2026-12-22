import React, { useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as Linking from 'expo-linking';
import * as WebBrowser from 'expo-web-browser';
import { useRouter } from 'expo-router';
import { apiRequest, ApiError } from '@/lib/api-client';
import { useAuth } from '@/lib/auth-context';
import { FormField, PrimaryButton, SegmentedControl, SurfaceCard } from '@/components/ui';
import { colors, spacing, typography } from '@/theme/tokens';

WebBrowser.maybeCompleteAuthSession();

type AuthMode = 'login' | 'register';

const MOBILE_GOOGLE_START = 'https://saymyname.in/api/auth/google/mobile-start';

function parseCallbackUrl(url: string): {
  accessToken?: string;
  refreshToken?: string;
  error?: string;
  status?: string;
  email?: string;
} {
  const [baseAndQuery, hash = ''] = url.split('#');
  const query = baseAndQuery.includes('?') ? baseAndQuery.split('?')[1] : '';
  const queryParams = new URLSearchParams(query);
  const hashParams = new URLSearchParams(hash);

  return {
    accessToken: hashParams.get('at') || undefined,
    refreshToken: hashParams.get('rt') || undefined,
    error: queryParams.get('error') || undefined,
    status: queryParams.get('status') || undefined,
    email: queryParams.get('email') || undefined,
  };
}

function formatOAuthError(code?: string): string {
  switch (code) {
    case 'cancelled':
      return 'Google sign-in was cancelled.';
    case 'institutional_required':
      return 'Use your official IIT Madras BS Google Workspace account.';
    case 'suspended':
      return 'This account is suspended or closed.';
    case 'complete_signup_on_web':
      return 'Finish creating your account on saymyname.in/onboarding or with email below.';
    case 'rate_limited':
      return 'Too many attempts. Please wait a minute and try again.';
    default:
      return 'Google sign-in could not be completed. Please try again.';
  }
}

export default function LoginScreen() {
  const router = useRouter();
  const { completeSignIn } = useAuth();

  const [mode, setMode] = useState<AuthMode>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleGoogleSignIn = async () => {
    setError(null);
    setGoogleLoading(true);
    try {
      const redirectUri = Linking.createURL('auth/callback');
      const startUrl = `${MOBILE_GOOGLE_START}?intent=${mode === 'register' ? 'signup' : 'signin'}&redirect=${encodeURIComponent(redirectUri)}`;
      const result = await WebBrowser.openAuthSessionAsync(startUrl, redirectUri);

      if (result.type !== 'success' || !result.url) {
        return;
      }

      const parsed = parseCallbackUrl(result.url);
      if (parsed.status === 'otp_required' && parsed.email) {
        router.push({
          pathname: '/(auth)/verify-otp',
          params: { email: parsed.email },
        });
        return;
      }

      if (parsed.error) {
        setError(formatOAuthError(parsed.error));
        return;
      }

      if (parsed.accessToken) {
        await completeSignIn({
          accessToken: parsed.accessToken,
          refreshToken: parsed.refreshToken || '',
        });
        return;
      }

      setError('Google sign-in returned an incomplete session. Please try again.');
    } catch {
      setError('Unable to open Google sign-in right now.');
    } finally {
      setGoogleLoading(false);
    }
  };

  const handleSubmit = async () => {
    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail || !cleanEmail.includes('@')) {
      setError('Enter your official IIT Madras BS email.');
      return;
    }
    if (password.length < 8) {
      setError('Password must be at least 8 characters.');
      return;
    }

    setError(null);
    setLoading(true);
    try {
      if (mode === 'login') {
        const res = await apiRequest<{
          accessToken: string;
          refreshToken: string;
        }>('/identity/login', {
          method: 'POST',
          auth: false,
          body: { email: cleanEmail, password },
        });
        await completeSignIn({
          accessToken: res.accessToken,
          refreshToken: res.refreshToken,
        });
      } else {
        await apiRequest('/identity/register', {
          method: 'POST',
          auth: false,
          body: {
            email: cleanEmail,
            password,
            ...(displayName.trim() ? { displayName: displayName.trim() } : {}),
          },
        });
        router.push({
          pathname: '/(auth)/verify-otp',
          params: { email: cleanEmail },
        });
      }
    } catch (err) {
      if (err instanceof ApiError && err.code === 'EMAIL_NOT_VERIFIED') {
        router.push({
          pathname: '/(auth)/verify-otp',
          params: { email: cleanEmail },
        });
        return;
      }
      setError(err instanceof Error ? err.message : 'Something went wrong. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.safe}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.scroll}
          keyboardShouldPersistTaps="handled"
        >
          <View style={styles.brandBlock}>
            <Text style={styles.brand}>SayMyName</Text>
            <Text style={styles.tagline}>
              Private, intentional dating for verified 18+ IIT Madras non-campus BS students.
            </Text>
          </View>

          <SurfaceCard padding="lg" style={styles.card}>
            <PrimaryButton
              label="Continue with IITM Google"
              onPress={() => void handleGoogleSignIn()}
              loading={googleLoading}
              disabled={loading}
            />

            <View style={styles.orRow}>
              <View style={styles.orLine} />
              <Text style={styles.orText}>or use email</Text>
              <View style={styles.orLine} />
            </View>

            <SegmentedControl<AuthMode>
              options={[
                { value: 'login', label: 'Sign In' },
                { value: 'register', label: 'Create Account' },
              ]}
              value={mode}
              onChange={(next) => {
                setMode(next);
                setError(null);
              }}
            />

            <FormField
              label="IITM BS Email"
              placeholder="rollnumber@ds.study.iitm.ac.in"
              value={email}
              onChangeText={setEmail}
              autoCapitalize="none"
              autoCorrect={false}
              keyboardType="email-address"
              textContentType="emailAddress"
            />

            {mode === 'register' && (
              <FormField
                label="Display Name (optional)"
                placeholder="First name or pseudonym"
                value={displayName}
                onChangeText={setDisplayName}
                helperText="Your roll number and email prefix never appear on your profile."
              />
            )}

            <FormField
              label="Password"
              placeholder="Minimum 8 characters"
              value={password}
              onChangeText={setPassword}
              secureTextEntry
              textContentType={mode === 'login' ? 'password' : 'newPassword'}
              error={error}
            />

            <PrimaryButton
              label={mode === 'login' ? 'Sign In' : 'Continue with Email'}
              variant="secondary"
              onPress={handleSubmit}
              loading={loading}
              disabled={googleLoading}
            />
          </SurfaceCard>

          <Text style={styles.disclaimer}>
            Independent platform for eligible IIT Madras non-campus BS students. Not owned,
            endorsed, or operated by IIT Madras.
          </Text>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: colors.canvas,
  },
  flex: {
    flex: 1,
  },
  scroll: {
    flexGrow: 1,
    justifyContent: 'center',
    padding: spacing.xl,
    gap: spacing.xl,
  },
  brandBlock: {
    gap: spacing.sm,
  },
  brand: {
    fontSize: 32,
    fontWeight: '700',
    color: colors.textPrimary,
    letterSpacing: -0.5,
  },
  tagline: {
    fontSize: typography.sizeSm,
    color: colors.textSecondary,
    lineHeight: typography.lineHeightSm,
  },
  card: {
    gap: spacing.lg,
  },
  orRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  orLine: {
    flex: 1,
    height: 1,
    backgroundColor: colors.borderSubtle,
  },
  orText: {
    fontSize: typography.sizeXs,
    color: colors.textMuted,
  },
  disclaimer: {
    fontSize: typography.sizeXs,
    color: colors.textMuted,
    textAlign: 'center',
    lineHeight: 18,
    paddingHorizontal: spacing.md,
  },
});
