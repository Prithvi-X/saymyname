import React, { useMemo, useState } from 'react';
import { Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { apiRequest } from '@/lib/api-client';
import { useAuth } from '@/lib/auth-context';
import { useKeyboardHeight } from '@/lib/use-keyboard-height';
import { OnboardingStepBar, PixelSignalBackdrop } from '@/components/brand';
import { PrimaryButton, SegmentedControl, SurfaceCard } from '@/components/ui';
import { fonts, radius, signalColors, spacing, typography } from '@/theme/tokens';

type PathwayCode = 'foundation' | 'diploma' | 'degree';

function deriveProgrammeFromEmail(email: string): {
  code: string;
  label: string;
  locked: boolean;
} {
  const lower = email.toLowerCase();
  if (lower.endsWith('@es.study.iitm.ac.in')) {
    return { code: 'electronic_systems', label: 'BS in Electronic Systems', locked: true };
  }
  if (lower.endsWith('@ae.study.iitm.ac.in')) {
    return { code: 'aeronautics_space', label: 'BS in Aeronautics and Space Technology', locked: true };
  }
  if (lower.endsWith('@mg.study.iitm.ac.in')) {
    return { code: 'management_data_science', label: 'BS in Management and Data Science', locked: true };
  }
  return { code: 'data_science_applications', label: 'BS in Data Science and Applications', locked: lower.endsWith('@ds.study.iitm.ac.in') };
}

export default function StudentVerificationScreen() {
  const { account, refreshSession, signOut } = useAuth();
  const keyboardHeight = useKeyboardHeight();
  const inferred = useMemo(
    () => deriveProgrammeFromEmail(account?.email || ''),
    [account?.email],
  );
  const [pathwayCode, setPathwayCode] = useState<PathwayCode>('foundation');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async () => {
    setError(null);
    setLoading(true);
    try {
      await apiRequest('/identity/verify-student', {
        method: 'POST',
        body: {
          programmeFamily: account?.programmeFamily || inferred.code,
          pathwayCode,
        },
      });
      await refreshSession();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to confirm enrolment right now.');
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
          <OnboardingStepBar currentStep={1} />

          <View style={styles.header}>
            <Text style={styles.title}>Confirm your BS level</Text>
            <Text style={styles.subtitle}>
              Your programme is matched directly from your verified IIT Madras student email.
            </Text>
          </View>

          <SurfaceCard surface="signal" padding="lg" style={styles.card}>
            <View style={styles.infoRow}>
              <Text style={styles.label}>Programme</Text>
              <Text style={styles.value}>{inferred.label}</Text>
            </View>

            <View style={styles.group}>
              <Text style={styles.label}>Current Level</Text>
              <SegmentedControl<PathwayCode>
                surface="signal"
                options={[
                  { value: 'foundation', label: 'Foundation' },
                  { value: 'diploma', label: 'Diploma' },
                  { value: 'degree', label: 'Degree' },
                ]}
                value={pathwayCode}
                onChange={setPathwayCode}
              />
            </View>

            {error ? <Text style={styles.error}>{error}</Text> : null}

            <PrimaryButton surface="signal" label="Confirm & Continue" onPress={() => void handleSubmit()} loading={loading} />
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
  infoRow: {
    gap: 4,
    backgroundColor: signalColors.iron,
    borderWidth: 1,
    borderColor: signalColors.edge,
    borderRadius: radius.sm,
    padding: spacing.md,
  },
  group: { gap: spacing.sm },
  label: { fontFamily: fonts.medium, fontSize: typography.sizeSm, color: signalColors.silver },
  value: { fontFamily: fonts.semiBold, fontSize: typography.sizeBase, color: signalColors.chalk },
  error: { fontFamily: fonts.regular, fontSize: typography.sizeXs, color: signalColors.danger },
});
