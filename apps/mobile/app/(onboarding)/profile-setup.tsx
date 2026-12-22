import React, { useState } from 'react';
import { ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { apiRequest } from '@/lib/api-client';
import { useAuth } from '@/lib/auth-context';
import { pickCropAndUploadPhoto } from '@/lib/photo-upload';
import { FormField, PortraitFrame, PrimaryButton, SegmentedControl, SurfaceCard } from '@/components/ui';
import { colors, spacing, typography } from '@/theme/tokens';

type Gender = 'WOMAN' | 'MAN' | 'NON_BINARY';

export default function ProfileSetupScreen() {
  const { account, refreshSession, signOut } = useAuth();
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
    <SafeAreaView style={styles.safe}>
      <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
        <View style={styles.header}>
          <Text style={styles.title}>Set up your profile</Text>
          <Text style={styles.subtitle}>
            Share just the basics now — you can edit everything anytime in Profile.
          </Text>
        </View>

        <SurfaceCard padding="lg" style={styles.card}>
          <FormField
            label="Display Name"
            placeholder="First name or pseudonym"
            value={displayName}
            onChangeText={setDisplayName}
          />

          <View style={styles.group}>
            <Text style={styles.label}>I am</Text>
            <SegmentedControl<Gender>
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
            label="City (optional)"
            placeholder="e.g., Bengaluru"
            value={city}
            onChangeText={setCity}
          />

          <FormField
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
              trackColor={{ false: colors.surfaceInput, true: colors.accentPrimary }}
              thumbColor={colors.white}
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
            label={uploadedPhotoUrl ? 'Change Portrait Photo (4:5)' : 'Add Portrait Photo (4:5)'}
            variant="secondary"
            loading={uploadingPhoto}
            onPress={() => void handleUploadPhoto()}
          />
          <PrimaryButton
            label={acceptedConsent ? 'Save & Publish Profile' : 'Save Draft'}
            onPress={() => void handleSave()}
            loading={loading}
          />
          <PrimaryButton label="Sign Out" onPress={() => void signOut()} variant="ghost" />
        </SurfaceCard>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.canvas },
  scroll: { flexGrow: 1, justifyContent: 'center', padding: spacing.xl, gap: spacing.xl },
  header: { gap: spacing.sm },
  title: { fontSize: typography.size2xl, fontWeight: '700', color: colors.textPrimary },
  subtitle: { fontSize: typography.sizeSm, color: colors.textSecondary, lineHeight: typography.lineHeightSm },
  card: { gap: spacing.lg },
  group: { gap: spacing.xs + 2 },
  label: { fontSize: typography.sizeSm, fontWeight: '500', color: colors.textSecondary },
  switchRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  switchText: { flex: 1, fontSize: typography.sizeXs, color: colors.textSecondary, lineHeight: 17 },
  notice: { fontSize: typography.sizeXs, color: colors.success, lineHeight: 18 },
  error: { fontSize: typography.sizeXs, color: colors.danger, lineHeight: 18 },
});
