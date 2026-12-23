import React, { useState } from 'react';
import { Platform, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { apiRequest } from '@/lib/api-client';
import { useAuth } from '@/lib/auth-context';
import { pickCropAndUploadPhoto } from '@/lib/photo-upload';
import { useKeyboardHeight } from '@/lib/use-keyboard-height';
import { OnboardingStepBar, PixelSignalBackdrop } from '@/components/brand';
import { FormField, PortraitFrame, PrimaryButton, SegmentedControl, SurfaceCard } from '@/components/ui';
import { fonts, signalColors, spacing, typography } from '@/theme/tokens';

type Gender = 'WOMAN' | 'MAN' | 'NON_BINARY';

export default function ProfileSetupScreen() {
  const { account, refreshSession, signOut } = useAuth();
  const keyboardHeight = useKeyboardHeight();
  const [displayName, setDisplayName] = useState(account?.displayName || '');
  const [gender, setGender] = useState<Gender>('WOMAN');
  const [interestedIn, setInterestedIn] = useState<Gender[]>(['MAN']);
  const [city, setCity] = useState('');
  const [stateName, setStateName] = useState('');
  const [acceptedConsent, setAcceptedConsent] = useState(false);
  const [uploadedPhotoUrl, setUploadedPhotoUrl] = useState<string | null>(null);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [savedDraftNotice, setSavedDraftNotice] = useState<string | null>(null);

  const handleUploadPhoto = async () => {
    setError(null);
    setUploadingPhoto(true);
    try {
      const uploaded = await pickCropAndUploadPhoto({ displayOrder: 0, isPrimary: true });
      if (uploaded) {
        setUploadedPhotoUrl(uploaded.photoUrl);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to upload photo.');
    } finally {
      setUploadingPhoto(false);
    }
  };

  const handleSave = async () => {
    if (!displayName.trim()) {
      setError('Enter a display name to continue.');
      return;
    }
    if (interestedIn.length === 0) {
      setError('Select at least one group you would like to see.');
      return;
    }
    setError(null);
    setSavedDraftNotice(null);
    setLoading(true);
    try {
      await apiRequest('/profiles/me', {
        method: 'PUT',
        body: {
          displayName: displayName.trim(),
          gender,
          ...(city.trim() ? { locationCity: city.trim() } : {}),
          ...(stateName.trim() ? { locationState: stateName.trim() } : {}),
        },
      });
      await apiRequest('/profiles/me/preferences', {
        method: 'PUT',
        body: { interestedIn },
      });

      if (acceptedConsent) {
        await apiRequest('/profiles/me/publish', {
          method: 'POST',
          body: {
            isPublished: true,
            acceptGuidelinesConsent: true,
            consentVersion: 'v1.0',
          },
        });
      }

      await refreshSession();
      if (!acceptedConsent) {
        setSavedDraftNotice(
          'Profile saved! Upload at least 1 portrait photo and turn on Safety Commitments to publish into Discover.',
        );
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to save your profile.';
      setError(msg);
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
              ? { paddingBottom: keyboardHeight + spacing['2xl'], justifyContent: 'flex-start' }
              : null,
          ]}
          keyboardShouldPersistTaps="handled"
          automaticallyAdjustKeyboardInsets
        >
          <OnboardingStepBar currentStep={2} />

          <View style={styles.header}>
            <Text style={styles.title}>Set up your profile</Text>
            <Text style={styles.subtitle}>
              Share just the basics now — you can edit everything anytime in Profile.
            </Text>
          </View>

          <SurfaceCard surface="signal" padding="lg" style={styles.card}>
            <FormField
              surface="signal"
              label="Display Name"
              placeholder="First name or pseudonym"
              value={displayName}
              onChangeText={setDisplayName}
            />

            <View style={styles.group}>
              <Text style={styles.label}>I am</Text>
              <SegmentedControl<Gender>
                surface="signal"
                options={[
                  { value: 'WOMAN', label: 'Woman' },
                  { value: 'MAN', label: 'Man' },
                  { value: 'NON_BINARY', label: 'Non-binary' },
                ]}
                value={gender}
                onChange={setGender}
              />
            </View>

            <View style={styles.group}>
              <Text style={styles.label}>Show me</Text>
              <SegmentedControl<string>
                surface="signal"
                options={[
                  { value: 'MAN', label: 'Men' },
                  { value: 'WOMAN', label: 'Women' },
                  { value: 'ALL', label: 'Everyone' },
                ]}
                value={
                  interestedIn.length === 3
                    ? 'ALL'
                    : interestedIn[0] || 'MAN'
                }
                onChange={(val) => {
                  if (val === 'ALL') setInterestedIn(['WOMAN', 'MAN', 'NON_BINARY']);
                  else setInterestedIn([val as Gender]);
                }}
              />
            </View>

            <FormField
              surface="signal"
              label="City (optional)"
              placeholder="e.g., Bengaluru"
              value={city}
              onChangeText={setCity}
            />

            <FormField
              surface="signal"
              label="State (optional)"
              placeholder="e.g., Karnataka"
              value={stateName}
              onChangeText={setStateName}
            />

            <View style={styles.switchRow}>
              <Text style={styles.switchText}>
                I agree to the SayMyName Safety & Community Commitments.
              </Text>
              <Switch
                value={acceptedConsent}
                onValueChange={setAcceptedConsent}
                trackColor={{ false: signalColors.iron, true: signalColors.interactiveBlue }}
                thumbColor={signalColors.white}
              />
            </View>

            {savedDraftNotice ? <Text style={styles.notice}>{savedDraftNotice}</Text> : null}
            {error ? <Text style={styles.error}>{error}</Text> : null}

            {uploadedPhotoUrl ? (
              <PortraitFrame
                photos={[{ id: 'onboarding-primary', url: uploadedPhotoUrl }]}
                initials={displayName}
              />
            ) : null}

            <PrimaryButton
              surface="signal"
              label={uploadedPhotoUrl ? 'Change Portrait Photo (4:5)' : 'Add Portrait Photo (4:5)'}
              variant="secondary"
              loading={uploadingPhoto}
              onPress={() => void handleUploadPhoto()}
            />
            <PrimaryButton
              surface="signal"
              label={acceptedConsent ? 'Save & Publish Profile' : 'Save Draft'}
              onPress={() => void handleSave()}
              loading={loading}
            />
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
  group: { gap: spacing.xs + 2 },
  label: { fontFamily: fonts.medium, fontSize: typography.sizeSm, color: signalColors.silver },
  switchRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  switchText: { flex: 1, fontFamily: fonts.regular, fontSize: typography.sizeXs, color: signalColors.silver, lineHeight: 17 },
  notice: { fontFamily: fonts.regular, fontSize: typography.sizeXs, color: signalColors.success, lineHeight: 18 },
  error: { fontFamily: fonts.regular, fontSize: typography.sizeXs, color: signalColors.danger, lineHeight: 18 },
});
