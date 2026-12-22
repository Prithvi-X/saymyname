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
import { useRouter } from 'expo-router';
import { apiRequest, ApiError } from '@/lib/api-client';
import { useAuth } from '@/lib/auth-context';
import { FormField, PrimaryButton, SegmentedControl, SurfaceCard } from '@/components/ui';
import { colors, spacing, typography } from '@/theme/tokens';

type AuthMode = 'login' | 'register';

export default function LoginScreen() {
  const router = useRouter();
  const { completeSignIn } = useAuth();

  const [mode, setMode] = useState<AuthMode>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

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
              onPress={handleSubmit}
              loading={loading}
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
  disclaimer: {
    fontSize: typography.sizeXs,
    color: colors.textMuted,
    textAlign: 'center',
    lineHeight: 18,
    paddingHorizontal: spacing.md,
  },
});
