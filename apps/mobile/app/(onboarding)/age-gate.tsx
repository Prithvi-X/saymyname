import React, { useState } from 'react';
import { Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { apiRequest } from '@/lib/api-client';
import { useAuth } from '@/lib/auth-context';
import { useKeyboardHeight } from '@/lib/use-keyboard-height';
import { OnboardingStepBar, PixelSignalBackdrop } from '@/components/brand';
import { FormField, PrimaryButton, SurfaceCard } from '@/components/ui';
import { fonts, signalColors, spacing, typography } from '@/theme/tokens';

/**
 * Normalizes user input into strict YYYY-MM-DD:
 * - Accepts YYYY-MM-DD or YYYY/MM/DD
 * - Accepts DD-MM-YYYY or DD/MM/YYYY
 */
function normalizeDateOfBirth(input: string): string | null {
  const cleaned = input.trim();
  const isoMatch = cleaned.match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})$/);
  if (isoMatch) {
    const [, y, m, d] = isoMatch;
    const mm = m.padStart(2, '0');
    const dd = d.padStart(2, '0');
    if (Number(m) >= 1 && Number(m) <= 12 && Number(d) >= 1 && Number(d) <= 31) {
      return `${y}-${mm}-${dd}`;
    }
    return null;
  }

  const dmyMatch = cleaned.match(/^(\d{1,2})[-/](\d{1,2})[-/](\d{4})$/);
  if (dmyMatch) {
    const [, d, m, y] = dmyMatch;
    const mm = m.padStart(2, '0');
    const dd = d.padStart(2, '0');
    if (Number(m) >= 1 && Number(m) <= 12 && Number(d) >= 1 && Number(d) <= 31) {
      return `${y}-${mm}-${dd}`;
    }
    return null;
  }

  return null;
}

export default function AgeGateScreen() {
  const { refreshSession, signOut } = useAuth();
  const keyboardHeight = useKeyboardHeight();
  const [dob, setDob] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async () => {
    const normalized = normalizeDateOfBirth(dob);
    if (!normalized) {
      setError('Enter a valid date (for example, 15/05/2004 or 2004-05-15).');
      return;
    }

    setError(null);
    setLoading(true);
    try {
      await apiRequest('/identity/age-check', {
        method: 'POST',
        body: { dateOfBirth: normalized },
      });
      await refreshSession();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to confirm age right now.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.root}>
      <PixelSignalBackdrop variant="onboarding" />
      <SafeAreaView style={styles.safe}>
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
          <OnboardingStepBar currentStep={0} />

          <View style={styles.header}>
            <Text style={styles.title}>Confirm your age</Text>
            <Text style={styles.subtitle}>
              SayMyName is strictly for verified adults (18+). Your exact birth date stays private
              and is never shown on your profile.
            </Text>
          </View>

          <SurfaceCard surface="signal" padding="lg" style={styles.card}>
            <FormField
              surface="signal"
              label="Date of Birth"
              placeholder="DD/MM/YYYY or YYYY-MM-DD"
              value={dob}
              onChangeText={(text) => {
                setDob(text);
                if (error) setError(null);
              }}
              keyboardType="numbers-and-punctuation"
              helperText="Example: 15/05/2004"
              error={error}
            />
            <PrimaryButton surface="signal" label="Continue" onPress={() => void handleSubmit()} loading={loading} />
            <PrimaryButton surface="signal" label="Sign Out" onPress={() => void signOut()} variant="ghost" />
          </SurfaceCard>
        </ScrollView>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: signalColors.void },
  safe: { flex: 1, backgroundColor: 'transparent' },
  scroll: { flexGrow: 1, justifyContent: 'center', padding: spacing.xl, gap: spacing.xl },
  header: { gap: spacing.sm },
  title: { fontFamily: fonts.bold, fontSize: typography.size2xl, color: signalColors.chalk, letterSpacing: -0.4 },
  subtitle: { fontFamily: fonts.regular, fontSize: typography.sizeSm, color: signalColors.silver, lineHeight: typography.lineHeightSm },
  card: { gap: spacing.lg },
});
