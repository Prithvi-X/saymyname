import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Eye, ShieldCheck, Star, Trash2 } from 'lucide-react-native';
import { useAuth } from '@/lib/auth-context';
import type { DiscoverCandidate } from '@/lib/dating-api';
import { useKeyboardHeight } from '@/lib/use-keyboard-height';
import { formatProgramme } from '@/lib/formatters';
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
import { PixelLoadingIdentity, PixelSignalMark } from '@/components/brand';
import { ProfileDetailSheet } from '@/components/ProfileDetailSheet';
import {
  ActionSheet,
  AgeRangeSlider,
  FormField,
  PortraitFrame,
  PrimaryButton,
  SegmentedControl,
  SurfaceCard,
  useToast,
  type PortraitPhoto,
} from '@/components/ui';
import { colors, fonts, radius, spacing, typography } from '@/theme/tokens';

type ProfileTabKey = 'profile' | 'preferences' | 'account';

const INTENTION_OPTIONS: { value: DatingIntention; label: string }[] = [
  { value: 'LONG_TERM', label: 'Long-term' },
  { value: 'OPEN_TO_LONG_TERM', label: 'Open to long' },
  { value: 'SHORT_TERM', label: 'Short-term' },
  { value: 'FIGURING_IT_OUT', label: 'Figuring it out' },
  { value: 'FRIENDS_FIRST', label: 'Friends first' },
];

export default function ProfileTab() {
  const { account, signOut, isBusy } = useAuth();
  const { showToast } = useToast();
  const keyboardHeight = useKeyboardHeight();

  const [tab, setTab] = useState<ProfileTabKey>('profile');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [dirty, setDirty] = useState(false);

  const [displayName, setDisplayName] = useState('');
  const [bio, setBio] = useState('');
  const [city, setCity] = useState('');
  const [stateName, setStateName] = useState('');
  const [pronouns, setPronouns] = useState('');
  const [intention, setIntention] = useState<DatingIntention>('FIGURING_IT_OUT');
  const [photos, setPhotos] = useState<PortraitPhoto[]>([]);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [activePhoto, setActivePhoto] = useState<{ photo: PortraitPhoto; index: number } | null>(
    null,
  );

  // Auto-saved preferences
  const [isPaused, setIsPaused] = useState(false);
  const [interestedIn, setInterestedIn] = useState<GenderIdentity[]>([]);
  const [minAge, setMinAge] = useState(18);
  const [maxAge, setMaxAge] = useState(35);
  const [strictIntention, setStrictIntention] = useState(false);

  const [deleteSheetOpen, setDeleteSheetOpen] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [profileMeta, setProfileMeta] = useState<{
    age: number | null;
    programmeFamily: string | null;
    termOrYear: string | null;
    interests: string[];
    prompts: { id: string; question: string; answer: string }[];
  }>({
    age: null,
    programmeFamily: null,
    termOrYear: null,
    interests: [],
    prompts: [],
  });
  const latestPrefsRef = useRef({
    isPaused: false,
    interestedIn: [] as GenderIdentity[],
    minAge: 18,
    maxAge: 35,
    strictIntention: false,
  });
  latestPrefsRef.current = { isPaused, interestedIn, minAge, maxAge, strictIntention };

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
      setProfileMeta({
        age: profile.age,
        programmeFamily: profile.programmeFamily,
        termOrYear: profile.termOrYear,
        interests: profile.interests,
        prompts: profile.prompts,
      });
      setIsPaused(!prefs.showInDiscovery || profile.isPaused);
      setInterestedIn(prefs.interestedIn);
      setMinAge(prefs.minAge);
      setMaxAge(prefs.maxAge);
      setStrictIntention(prefs.strictIntentionFilter);
      setDirty(false);
    } catch {
      showToast({ message: 'Could not load profile', tone: 'error' });
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const persistPrefs = useCallback(
    async (patch: Partial<typeof latestPrefsRef.current>) => {
      const merged = { ...latestPrefsRef.current, ...patch };
      if (merged.interestedIn.length === 0) {
        showToast({ message: 'Keep at least one group selected', tone: 'error' });
        return;
      }
      try {
        await updateMyPreferences({
          interestedIn: merged.interestedIn,
          minAge: merged.minAge,
          maxAge: merged.maxAge,
          showInDiscovery: !merged.isPaused,
          strictIntentionFilter: merged.strictIntention,
        });
        showToast({ message: 'Saved', tone: 'success', durationMs: 1300 });
      } catch {
        showToast({ message: 'Could not save', tone: 'error' });
      }
    },
    [showToast],
  );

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
        showToast({ message: 'Photo added', tone: 'success' });
      }
    } catch (err) {
      showToast({
        message: err instanceof Error ? err.message : 'Upload failed',
        tone: 'error',
      });
    } finally {
      setUploadingPhoto(false);
    }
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
      setDirty(false);
      showToast({ message: 'Profile saved', tone: 'success' });
    } catch (err) {
      showToast({
        message: err instanceof Error ? err.message : 'Save failed',
        tone: 'error',
      });
    } finally {
      setSaving(false);
    }
  };

  const toggleInterested = (g: GenderIdentity) => {
    const next = interestedIn.includes(g)
      ? interestedIn.filter((item) => item !== g)
      : [...interestedIn, g];
    if (next.length === 0) {
      showToast({ message: 'Keep at least one selected', tone: 'error' });
      return;
    }
    setInterestedIn(next);
    void persistPrefs({ interestedIn: next });
  };

  const previewProfile: DiscoverCandidate = {
    profileId: 'self-preview',
    displayName: displayName || account?.displayName || 'You',
    age: profileMeta.age,
    bio: bio.trim() || null,
    programmeFamily: profileMeta.programmeFamily || account?.programmeFamily || null,
    termOrYear: profileMeta.termOrYear,
    locationCity: city.trim() || null,
    locationState: stateName.trim() || null,
    intention,
    pronouns: pronouns.trim() || null,
    photos,
    interests: profileMeta.interests,
    prompts: profileMeta.prompts,
    sharedInterestsCount: 0,
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.topBar}>
        <View style={styles.titleRow}>
          <Text style={styles.heading} numberOfLines={1}>
            {displayName || account?.displayName || 'Profile'}
          </Text>
          <ShieldCheck size={17} color={colors.success} />
        </View>
        <Pressable
          onPress={() => setPreviewOpen(true)}
          style={styles.previewBtn}
          accessibilityRole="button"
          accessibilityLabel="Preview profile"
        >
          <Eye size={15} color={colors.textSecondary} />
          <Text style={styles.previewText}>Preview</Text>
        </Pressable>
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
          <PixelLoadingIdentity size="md" label="Loading profile" />
        </View>
      ) : (
        <ScrollView
          contentContainerStyle={[
            styles.scroll,
            Platform.OS === 'android' && keyboardHeight > 0
              ? { paddingBottom: keyboardHeight + spacing['2xl'] }
              : null,
          ]}
          keyboardShouldPersistTaps="handled"
          automaticallyAdjustKeyboardInsets
        >
          {tab === 'profile' && (
            <View style={styles.stack}>
              <SurfaceCard padding="md" style={styles.stack}>
                <View style={styles.photoHeader}>
                  <Text style={styles.sectionTitle}>Photos</Text>
                  <Text style={styles.photoHint}>
                    {uploadingPhoto ? 'Uploading…' : 'Tap a slot'}
                  </Text>
                </View>
                <View style={styles.photoGrid}>
                  {[0, 1, 2, 3, 4, 5].map((slot) => {
                    const photo = photos[slot];
                    return (
                      <Pressable
                        key={slot}
                        style={styles.photoSlot}
                        disabled={uploadingPhoto}
                        onPress={() =>
                          photo
                            ? setActivePhoto({ photo, index: slot })
                            : void handleAddPhoto()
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
              </SurfaceCard>

              <SurfaceCard padding="lg" style={styles.stack}>
                <FormField
                  label="Display Name"
                  value={displayName}
                  onChangeText={(t) => {
                    setDisplayName(t);
                    setDirty(true);
                  }}
                />
                <FormField
                  label="Bio"
                  value={bio}
                  onChangeText={(t) => {
                    setBio(t);
                    setDirty(true);
                  }}
                  multiline
                  maxLength={400}
                  counter={`${bio.length}/400`}
                  placeholder="A line about you…"
                />
                <FormField
                  label="Pronouns"
                  value={pronouns}
                  onChangeText={(t) => {
                    setPronouns(t);
                    setDirty(true);
                  }}
                  placeholder="she/her · he/him · they/them"
                />
                <FormField
                  label="City"
                  value={city}
                  onChangeText={(t) => {
                    setCity(t);
                    setDirty(true);
                  }}
                />
                <FormField
                  label="State"
                  value={stateName}
                  onChangeText={(t) => {
                    setStateName(t);
                    setDirty(true);
                  }}
                />
                <View style={styles.fieldGroup}>
                  <Text style={styles.fieldLabel}>Looking for</Text>
                  <View style={styles.chipRow}>
                    {INTENTION_OPTIONS.map((opt) => {
                      const active = intention === opt.value;
                      return (
                        <Pressable
                          key={opt.value}
                          onPress={() => {
                            setIntention(opt.value);
                            setDirty(true);
                          }}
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

                {dirty ? (
                  <PrimaryButton
                    label="Save Changes"
                    onPress={() => void handleSaveProfile()}
                    loading={saving}
                  />
                ) : null}
              </SurfaceCard>
            </View>
          )}

          {tab === 'preferences' && (
            <SurfaceCard padding="lg" style={styles.stack}>
              <View style={styles.switchRow}>
                <View style={styles.switchCopy}>
                  <Text style={styles.rowTitle}>Pause Discovery</Text>
                  <Text style={styles.rowSub}>Hide temporarily without losing matches.</Text>
                </View>
                <Switch
                  value={isPaused}
                  onValueChange={(next) => {
                    setIsPaused(next);
                    void persistPrefs({ isPaused: next });
                  }}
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

              <View style={styles.divider} />

              <AgeRangeSlider
                min={18}
                max={60}
                minValue={minAge}
                maxValue={maxAge}
                onChange={(lo, hi) => {
                  setMinAge(lo);
                  setMaxAge(hi);
                }}
                onChangeEnd={(lo, hi) => {
                  void persistPrefs({ minAge: lo, maxAge: hi });
                }}
              />

              <View style={styles.divider} />

              <View style={styles.switchRow}>
                <View style={styles.switchCopy}>
                  <Text style={styles.rowTitle}>Strict Intention</Text>
                  <Text style={styles.rowSub}>Only show matching dating intentions.</Text>
                </View>
                <Switch
                  value={strictIntention}
                  onValueChange={(next) => {
                    setStrictIntention(next);
                    void persistPrefs({ strictIntention: next });
                  }}
                  trackColor={{ false: colors.surfaceInput, true: colors.accentPrimary }}
                  thumbColor={colors.white}
                />
              </View>

              <Text style={styles.footnote}>
                Changes save automatically and never appear on your profile.
              </Text>
            </SurfaceCard>
          )}

          {tab === 'account' && (
            <View style={styles.stack}>
              <SurfaceCard padding="lg" style={styles.accountCard}>
                <View style={styles.verifiedBrandRow}>
                  <PixelSignalMark variant="compact" size={18} centerTone="cyan" />
                  <Text style={styles.verifiedBrandText}>Verified IITM BS Cohort</Text>
                </View>
                <View style={styles.divider} />
                <View style={styles.accountRow}>
                  <Text style={styles.rowTitle}>Age</Text>
                  <Text style={styles.rowValue}>18+ Confirmed</Text>
                </View>
                <View style={styles.divider} />
                <View style={styles.accountRow}>
                  <Text style={styles.rowTitle}>Programme</Text>
                  <Text style={styles.rowValue}>
                    {formatProgramme(account?.programmeFamily) || 'Verified'}
                  </Text>
                </View>
                <View style={styles.divider} />
                <View style={styles.accountRow}>
                  <Text style={styles.rowTitle}>Email</Text>
                  <Text style={styles.rowValue} numberOfLines={1}>
                    {account?.email || '—'}
                  </Text>
                </View>
                <Text style={styles.footnote}>
                  Your email, roll number, and birth date stay strictly private.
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
                  onPress={() => setDeleteSheetOpen(true)}
                  variant="danger"
                />
              </SurfaceCard>
            </View>
          )}
        </ScrollView>
      )}

      <ProfileDetailSheet
        visible={previewOpen}
        onClose={() => setPreviewOpen(false)}
        profile={previewProfile}
      />

      <ActionSheet
        visible={Boolean(activePhoto)}
        onClose={() => setActivePhoto(null)}
        title={activePhoto?.index === 0 ? 'Primary Photo' : 'Photo'}
        actions={[
          ...(activePhoto && activePhoto.index !== 0
            ? [
                {
                  label: 'Set as Primary',
                  icon: <Star size={18} color={colors.textSecondary} />,
                  onPress: () => {
                    if (!activePhoto) return;
                    void setPrimaryProfilePhoto(activePhoto.photo.id).then(
                      () => {
                        showToast({ message: 'Primary photo updated', tone: 'success' });
                        void loadData();
                      },
                      () => showToast({ message: 'Could not update photo', tone: 'error' }),
                    );
                  },
                },
              ]
            : []),
          {
            label: 'Remove Photo',
            destructive: true,
            icon: <Trash2 size={18} color={colors.danger} />,
            onPress: () => {
              if (!activePhoto) return;
              const removeId = activePhoto.photo.id;
              void deleteProfilePhoto(removeId).then(
                () => {
                  setPhotos((prev) => prev.filter((p) => p.id !== removeId));
                  showToast({ message: 'Photo removed', tone: 'default' });
                },
                () => showToast({ message: 'Could not remove photo', tone: 'error' }),
              );
            },
          },
        ]}
      />

      <ActionSheet
        visible={deleteSheetOpen}
        onClose={() => setDeleteSheetOpen(false)}
        title="Delete account?"
        subtitle="This permanently removes your profile, matches, and active sessions."
        actions={[
          {
            label: 'Delete permanently',
            destructive: true,
            icon: <Trash2 size={18} color={colors.danger} />,
            onPress: () => {
              void deleteMyAccount('DELETE MY ACCOUNT').then(
                () => void signOut(),
                (err: unknown) =>
                  showToast({
                    message: err instanceof Error ? err.message : 'Could not delete account',
                    tone: 'error',
                  }),
              );
            },
          },
        ]}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.canvas },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.md,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    flex: 1,
    minWidth: 0,
  },
  previewBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    height: 36,
    borderRadius: radius.sm,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
  },
  previewText: {
    fontFamily: fonts.medium,
    fontSize: typography.sizeXs,
    color: colors.textSecondary,
  },
  heading: { fontFamily: fonts.bold, fontSize: typography.size2xl, color: colors.textPrimary, letterSpacing: -0.4 },
  tabWrap: { paddingHorizontal: spacing.xl, paddingBottom: spacing.md },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  scroll: { padding: spacing.lg, paddingBottom: spacing['3xl'] },
  stack: { gap: spacing.lg },
  photoHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  sectionTitle: { fontFamily: fonts.semiBold, fontSize: typography.sizeSm, color: colors.textSecondary },
  photoHint: { fontFamily: fonts.regular, fontSize: typography.sizeXs, color: colors.textMuted },
  photoGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  photoSlot: { width: '31.5%' },
  fieldGroup: { gap: spacing.sm },
  fieldLabel: { fontFamily: fonts.medium, fontSize: typography.sizeSm, color: colors.textSecondary },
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
  chipText: { fontFamily: fonts.medium, fontSize: typography.sizeXs, color: colors.textSecondary },
  chipTextActive: { fontFamily: fonts.semiBold, color: colors.textPrimary },
  switchRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.md },
  switchCopy: { flex: 1, gap: 2 },
  rowTitle: { fontFamily: fonts.medium, fontSize: typography.sizeBase, color: colors.textPrimary },
  rowSub: { fontFamily: fonts.regular, fontSize: typography.sizeXs, color: colors.textMuted, lineHeight: 17 },
  rowValue: { fontFamily: fonts.regular, fontSize: typography.sizeSm, color: colors.textSecondary, maxWidth: '62%' },
  divider: { height: 1, backgroundColor: colors.borderSubtle },
  accountCard: { gap: spacing.md },
  verifiedBrandRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  verifiedBrandText: { fontFamily: fonts.semiBold, fontSize: typography.sizeSm, color: colors.textPrimary },
  accountRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.md },
  footnote: { fontFamily: fonts.regular, fontSize: typography.sizeXs, color: colors.textMuted, lineHeight: 17, marginTop: spacing.xs },
});
