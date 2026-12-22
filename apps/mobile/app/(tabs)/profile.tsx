import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ShieldCheck } from 'lucide-react-native';
import { useAuth } from '@/lib/auth-context';
import {
  deleteMyAccount,
  fetchMyPreferences,
  fetchMyProfile,
  updateMyPreferences,
  updateMyProfile,
  type DatingIntention,
  type GenderIdentity,
} from '@/lib/member-api';
import {
  deleteProfilePhoto,
  pickCropAndUploadPhoto,
  setPrimaryProfilePhoto,
} from '@/lib/photo-upload';
import {
  FormField,
  PortraitFrame,
  PrimaryButton,
  SegmentedControl,
  SurfaceCard,
  type PortraitPhoto,
} from '@/components/ui';
import { colors, radius, spacing, typography } from '@/theme/tokens';

type ProfileTabKey = 'profile' | 'preferences' | 'account';

const INTENTION_OPTIONS: { value: DatingIntention; label: string }[] = [
  { value: 'LONG_TERM', label: 'Long-term' },
  { value: 'OPEN_TO_LONG_TERM', label: 'Open to long' },
  { value: 'SHORT_TERM', label: 'Short-term' },
  { value: 'FIGURING_IT_OUT', label: 'Figuring out' },
  { value: 'FRIENDS_FIRST', label: 'Friends first' },
];

export default function ProfileTab() {
  const { account, signOut, isBusy } = useAuth();
  const [tab, setTab] = useState<ProfileTabKey>('profile');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  // Profile fields
  const [displayName, setDisplayName] = useState('');
  const [bio, setBio] = useState('');
  const [city, setCity] = useState('');
  const [stateName, setStateName] = useState('');
  const [pronouns, setPronouns] = useState('');
  const [intention, setIntention] = useState<DatingIntention>('FIGURING_IT_OUT');
  const [photos, setPhotos] = useState<PortraitPhoto[]>([]);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);

  // Preference fields
  const [isPaused, setIsPaused] = useState(false);
  const [interestedIn, setInterestedIn] = useState<GenderIdentity[]>([]);
  const [minAge, setMinAge] = useState(18);
  const [maxAge, setMaxAge] = useState(35);
  const [strictIntention, setStrictIntention] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [profile, prefs] = await Promise.all([fetchMyProfile(), fetchMyPreferences()]);
      setDisplayName(profile.displayName);
      setBio(profile.bio);
      setCity(profile.locationCity);
      setStateName(profile.locationState);
      setPronouns(profile.pronouns);
      if (profile.intention) setIntention(profile.intention);
      setPhotos(profile.photos);
      setIsPaused(profile.isPaused);

      setInterestedIn(prefs.interestedIn);
      setMinAge(prefs.minAge);
      setMaxAge(prefs.maxAge);
      setStrictIntention(prefs.strictIntentionFilter);
    } catch {
      // Keep current values on transient error
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const handleAddPhoto = async () => {
    if (uploadingPhoto || photos.length >= 6) return;
    setUploadingPhoto(true);
    try {
      const uploaded = await pickCropAndUploadPhoto({
        displayOrder: photos.length,
        isPrimary: photos.length === 0,
      });
      if (uploaded) {
        setPhotos((prev) => [...prev, { id: uploaded.id, url: uploaded.photoUrl }]);
        Alert.alert('Uploaded', 'Your 4:5 portrait photo has been added.');
      }
    } catch (err) {
      Alert.alert('Upload failed', err instanceof Error ? err.message : 'Please try again.');
    } finally {
      setUploadingPhoto(false);
    }
  };

  const handlePhotoTap = (photo: PortraitPhoto, index: number) => {
    Alert.alert(index === 0 ? 'Primary Photo' : 'Photo Options', undefined, [
      ...(index !== 0
        ? [
            {
              text: 'Set as Primary',
              onPress: () => {
                void setPrimaryProfilePhoto(photo.id).then(
                  () => void loadData(),
                  () => Alert.alert('Error', 'Could not update primary photo.'),
                );
              },
            },
          ]
        : []),
      {
        text: 'Remove Photo',
        style: 'destructive' as const,
        onPress: () => {
          void deleteProfilePhoto(photo.id).then(
            () => setPhotos((prev) => prev.filter((p) => p.id !== photo.id)),
            () => Alert.alert('Error', 'Could not remove photo.'),
          );
        },
      },
      { text: 'Cancel', style: 'cancel' as const },
    ]);
  };

  const handleSaveProfile = async () => {
    setSaving(true);
    try {
      await updateMyProfile({
        displayName: displayName.trim(),
        bio: bio.trim(),
        locationCity: city.trim(),
        locationState: stateName.trim(),
        pronouns: pronouns.trim(),
        intention,
      });
      Alert.alert('Saved', 'Your profile changes are live.');
    } catch (err) {
      Alert.alert('Save failed', err instanceof Error ? err.message : 'Please try again.');
    } finally {
      setSaving(false);
    }
  };

  const handleSavePreferences = async () => {
    if (interestedIn.length === 0) {
      Alert.alert('Choose at least one', 'Select who you want to see in Discover.');
      return;
    }
    setSaving(true);
    try {
      await Promise.all([
        updateMyPreferences({
          interestedIn,
          minAge,
          maxAge,
          showInDiscovery: !isPaused,
          strictIntentionFilter: strictIntention,
        }),
      ]);
      Alert.alert('Saved', 'Your matching preferences have been updated.');
    } catch (err) {
      Alert.alert('Save failed', err instanceof Error ? err.message : 'Please try again.');
    } finally {
      setSaving(false);
    }
  };

  const toggleInterested = (g: GenderIdentity) => {
    setInterestedIn((prev) =>
      prev.includes(g) ? prev.filter((item) => item !== g) : [...prev, g],
    );
  };

  const handleDeleteAccount = () => {
    Alert.alert(
      'Delete Account',
      'This permanently removes your profile, matches, and sessions. This cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete Account',
          style: 'destructive',
          onPress: () => {
            void deleteMyAccount('DELETE MY ACCOUNT').then(
              () => void signOut(),
              (err: unknown) => {
                Alert.alert(
                  'Could not delete account',
                  err instanceof Error ? err.message : 'Please try again or contact support@saymyname.in.',
                );
              },
            );
          },
        },
      ],
    );
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.topBar}>
        <Text style={styles.heading}>{displayName || account?.displayName || 'Profile'}</Text>
        <View style={styles.verifiedRow}>
          <ShieldCheck size={14} color={colors.success} />
          <Text style={styles.verifiedText}>Verified</Text>
        </View>
      </View>

      <View style={styles.tabWrap}>
        <SegmentedControl<ProfileTabKey>
          options={[
            { value: 'profile', label: 'Profile' },
            { value: 'preferences', label: 'Preferences' },
            { value: 'account', label: 'Account' },
          ]}
          value={tab}
          onChange={setTab}
        />
      </View>

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={colors.accentPrimary} />
        </View>
      ) : (
        <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
          {tab === 'profile' && (
            <View style={styles.stack}>
              <SurfaceCard padding="md" style={styles.stack}>
                <Text style={styles.sectionTitle}>Photos (4:5)</Text>
                <View style={styles.photoGrid}>
                  {[0, 1, 2, 3, 4, 5].map((slot) => {
                    const photo = photos[slot];
                    return (
                      <Pressable
                        key={slot}
                        style={styles.photoSlot}
                        disabled={uploadingPhoto}
                        onPress={() =>
                          photo ? handlePhotoTap(photo, slot) : void handleAddPhoto()
                        }
                      >
                        <PortraitFrame
                          photos={photo ? [photo] : []}
                          initials={photo ? undefined : '+'}
                          borderRadius={radius.sm}
                        />
                      </Pressable>
                    );
                  })}
                </View>
                <PrimaryButton
                  label={uploadingPhoto ? 'Uploading…' : photos.length >= 6 ? 'All 6 Slots Used' : 'Add Portrait Photo (4:5)'}
                  variant="secondary"
                  disabled={photos.length >= 6}
                  loading={uploadingPhoto}
                  onPress={() => void handleAddPhoto()}
                />
              </SurfaceCard>

              <SurfaceCard padding="lg" style={styles.stack}>
                <FormField label="Display Name" value={displayName} onChangeText={setDisplayName} />
                <FormField
                  label="Bio"
                  value={bio}
                  onChangeText={setBio}
                  multiline
                  maxLength={400}
                  counter={`${bio.length}/400`}
                  placeholder="Share a little about what you're studying or enjoying..."
                />
                <FormField label="Pronouns (optional)" value={pronouns} onChangeText={setPronouns} placeholder="she/her, he/him, they/them" />
                <FormField label="City" value={city} onChangeText={setCity} />
                <FormField label="State" value={stateName} onChangeText={setStateName} />
                <View style={styles.fieldGroup}>
                  <Text style={styles.fieldLabel}>Looking for</Text>
                  <View style={styles.chipRow}>
                    {INTENTION_OPTIONS.map((opt) => {
                      const active = intention === opt.value;
                      return (
                        <Pressable
                          key={opt.value}
                          onPress={() => setIntention(opt.value)}
                          style={[styles.chip, active && styles.chipActive]}
                        >
                          <Text style={[styles.chipText, active && styles.chipTextActive]}>
                            {opt.label}
                          </Text>
                        </Pressable>
                      );
                    })}
                  </View>
                </View>
                <PrimaryButton label="Save Changes" onPress={() => void handleSaveProfile()} loading={saving} />
              </SurfaceCard>
            </View>
          )}

          {tab === 'preferences' && (
            <SurfaceCard padding="lg" style={styles.stack}>
              <View style={styles.switchRow}>
                <View style={styles.switchCopy}>
                  <Text style={styles.rowTitle}>Pause Discovery</Text>
                  <Text style={styles.rowSub}>Hide your profile temporarily without losing matches.</Text>
                </View>
                <Switch
                  value={isPaused}
                  onValueChange={setIsPaused}
                  trackColor={{ false: colors.surfaceInput, true: colors.accentPrimary }}
                  thumbColor={colors.white}
                />
              </View>

              <View style={styles.divider} />

              <View style={styles.fieldGroup}>
                <Text style={styles.fieldLabel}>Show me</Text>
                <View style={styles.chipRow}>
                  {(['WOMAN', 'MAN', 'NON_BINARY'] as GenderIdentity[]).map((g) => {
                    const active = interestedIn.includes(g);
                    const label = g === 'WOMAN' ? 'Women' : g === 'MAN' ? 'Men' : 'Non-binary';
                    return (
                      <Pressable
                        key={g}
                        onPress={() => toggleInterested(g)}
                        style={[styles.chip, active && styles.chipActive]}
                      >
                        <Text style={[styles.chipText, active && styles.chipTextActive]}>
                          {label}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              </View>

              <View style={styles.fieldGroup}>
                <Text style={styles.fieldLabel}>Age range: {minAge} – {maxAge}</Text>
                <View style={styles.stepperRow}>
                  <PrimaryButton label="Min −" variant="secondary" onPress={() => setMinAge((a) => Math.max(18, a - 1))} style={styles.flex} />
                  <PrimaryButton label="Min +" variant="secondary" onPress={() => setMinAge((a) => Math.min(maxAge, a + 1))} style={styles.flex} />
                  <PrimaryButton label="Max −" variant="secondary" onPress={() => setMaxAge((a) => Math.max(minAge, a - 1))} style={styles.flex} />
                  <PrimaryButton label="Max +" variant="secondary" onPress={() => setMaxAge((a) => Math.min(60, a + 1))} style={styles.flex} />
                </View>
              </View>

              <View style={styles.switchRow}>
                <View style={styles.switchCopy}>
                  <Text style={styles.rowTitle}>Strict Intention Filter</Text>
                  <Text style={styles.rowSub}>Only show members matching your selected intentions.</Text>
                </View>
                <Switch
                  value={strictIntention}
                  onValueChange={setStrictIntention}
                  trackColor={{ false: colors.surfaceInput, true: colors.accentPrimary }}
                  thumbColor={colors.white}
                />
              </View>

              <PrimaryButton label="Save Preferences" onPress={() => void handleSavePreferences()} loading={saving} />
              <Text style={styles.footnote}>
                Your preferences stay private and never appear on your profile.
              </Text>
            </SurfaceCard>
          )}

          {tab === 'account' && (
            <View style={styles.stack}>
              <SurfaceCard padding="lg" style={styles.accountCard}>
                <View style={styles.accountRow}>
                  <Text style={styles.rowTitle}>Age verification</Text>
                  <Text style={styles.rowValue}>18+ Verified</Text>
                </View>
                <View style={styles.divider} />
                <View style={styles.accountRow}>
                  <Text style={styles.rowTitle}>IITM BS enrolment</Text>
                  <Text style={styles.rowValue}>{account?.programmeFamily || 'Verified'}</Text>
                </View>
                <View style={styles.divider} />
                <View style={styles.accountRow}>
                  <Text style={styles.rowTitle}>Institutional email</Text>
                  <Text style={styles.rowValue} numberOfLines={1}>
                    {account?.email || '—'}
                  </Text>
                </View>
                <Text style={styles.footnote}>
                  Your email, roll number, and date of birth never appear on your public profile.
                </Text>
              </SurfaceCard>

              <SurfaceCard padding="lg" style={styles.stack}>
                <PrimaryButton
                  label="Sign Out"
                  onPress={() => void signOut()}
                  variant="secondary"
                  loading={isBusy}
                />
                <PrimaryButton
                  label="Delete Account"
                  onPress={handleDeleteAccount}
                  variant="danger"
                />
              </SurfaceCard>
            </View>
          )}
        </ScrollView>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.canvas },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.md,
  },
  heading: { fontSize: typography.sizeXl, fontWeight: '700', color: colors.textPrimary },
  verifiedRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  verifiedText: { fontSize: typography.sizeXs, color: colors.success, fontWeight: '600' },
  tabWrap: { paddingHorizontal: spacing.xl, paddingBottom: spacing.md },
  center: { flex: 1, justifyContent: 'center' },
  scroll: { padding: spacing.lg, paddingBottom: spacing['3xl'] },
  stack: { gap: spacing.lg },
  sectionTitle: { fontSize: typography.sizeSm, fontWeight: '600', color: colors.textSecondary },
  photoGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  photoSlot: { width: '31.5%' },
  fieldGroup: { gap: spacing.sm },
  fieldLabel: { fontSize: typography.sizeSm, fontWeight: '500', color: colors.textSecondary },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  chip: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radius.sm,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
    backgroundColor: colors.surfaceInput,
  },
  chipActive: { borderColor: colors.borderStrong, backgroundColor: colors.surfaceElevated },
  chipText: { fontSize: typography.sizeXs, color: colors.textSecondary },
  chipTextActive: { color: colors.textPrimary, fontWeight: '600' },
  switchRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.md },
  switchCopy: { flex: 1, gap: 2 },
  rowTitle: { fontSize: typography.sizeBase, fontWeight: '500', color: colors.textPrimary },
  rowSub: { fontSize: typography.sizeXs, color: colors.textMuted, lineHeight: 17 },
  rowValue: { fontSize: typography.sizeSm, color: colors.textSecondary, maxWidth: '58%' },
  divider: { height: 1, backgroundColor: colors.borderSubtle },
  stepperRow: { flexDirection: 'row', gap: spacing.xs },
  flex: { flex: 1, paddingHorizontal: spacing.xs },
  accountCard: { gap: spacing.md },
  accountRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.md },
  footnote: { fontSize: typography.sizeXs, color: colors.textMuted, lineHeight: 17, marginTop: spacing.xs },
});
