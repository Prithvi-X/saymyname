import React, { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { apiRequest } from '@/lib/api-client';
import { useAuth } from '@/lib/auth-context';
import { useKeyboardHeight } from '@/lib/use-keyboard-height';
import { PixelSignalBackdrop, PixelSignalMark } from '@/components/brand';
import { FormField, PrimaryButton, SurfaceCard } from '@/components/ui';
import { fonts, signalColors, spacing, typography } from '@/theme/tokens';

export default function VerifyOtpScreen() {
  const { email } = useLocalSearchParams<{ email?: string }>();
  const router = useRouter();
  const { completeSignIn } = useAuth();
  const keyboardHeight = useKeyboardHeight();

  const [otp, setOtp] = useState('');
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const handleVerify = async () => {
    const cleanOtp = otp.replace(/\D/g, '').trim();
    if (!/^\d{6}$/.test(cleanOtp)) {
      setError('Enter the 6-digit verification code sent to your inbox.');
      return;
    }
    setError(null);
    setLoading(true);
    try {
      const res = await apiRequest<{ accessToken: string; refreshToken: string }>(
        '/identity/verify-otp',
        {
          method: 'POST',
          auth: false,
          body: { email: String(email || '').trim().toLowerCase(), otp: cleanOtp },
        },
      );
      await completeSignIn({
        accessToken: res.accessToken,
        refreshToken: res.refreshToken,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Invalid or expired code.');
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async () => {
    setError(null);
    setNotice(null);
    setResending(true);
    try {
      await apiRequest('/identity/resend-otp', {
        method: 'POST',
        auth: false,
        body: { email },
      });
      setNotice('A fresh verification code has been sent.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to resend code right now.');
    } finally {
      setResending(false);
    }
  };

  return (
    <View style={styles.root}>
      <PixelSignalBackdrop variant="auth" />
      <SafeAreaView style={styles.safe}>
        <KeyboardAvoidingView
          style={styles.flex}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          <ScrollView
            contentContainerStyle={[
              styles.scroll,
              Platform.OS === 'android' && keyboardHeight > 0
                ? { paddingBottom: keyboardHeight + spacing.xl, justifyContent: 'flex-start' }
                : null,
            ]}
            keyboardShouldPersistTaps="handled"
            automaticallyAdjustKeyboardInsets
          >
            <View style={styles.header}>
              <PixelSignalMark variant="compact" size={34} centerTone="rose" />
              <Text style={styles.title}>Check your IITM inbox</Text>
              <Text style={styles.subtitle}>
                Enter the verification code sent to {email || 'your student email'}.
              </Text>
            </View>

            <SurfaceCard surface="signal" padding="lg" style={styles.card}>
              <FormField
                surface="signal"
                label="Verification Code"
                placeholder="123456"
                value={otp}
                onChangeText={(text) => setOtp(text.replace(/\D/g, '').slice(0, 6))}
                keyboardType="number-pad"
                textContentType="oneTimeCode"
                maxLength={6}
                error={error}
                helperText={notice ?? undefined}
                style={styles.otpInput}
              />

              <PrimaryButton surface="signal" label="Verify Email" onPress={handleVerify} loading={loading} />
              <PrimaryButton
                surface="signal"
                label="Resend Code"
                onPress={handleResend}
                variant="secondary"
                loading={resending}
              />
              <PrimaryButton
                surface="signal"
                label="Back to Sign In"
                onPress={() => router.back()}
                variant="ghost"
              />
            </SurfaceCard>
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: signalColors.void },
  safe: { flex: 1, backgroundColor: 'transparent' },
  flex: { flex: 1 },
  scroll: { flexGrow: 1, justifyContent: 'center', padding: spacing.xl, gap: spacing.xl },
  header: { gap: spacing.sm },
  title: { fontFamily: fonts.bold, fontSize: typography.size2xl, color: signalColors.chalk, letterSpacing: -0.4 },
  subtitle: { fontFamily: fonts.regular, fontSize: typography.sizeSm, color: signalColors.silver, lineHeight: typography.lineHeightSm },
  card: { gap: spacing.md },
  otpInput: {
    fontFamily: fonts.semiBold,
    fontSize: 22,
    letterSpacing: 6,
    textAlign: 'center',
    fontVariant: ['tabular-nums'],
  },
});
