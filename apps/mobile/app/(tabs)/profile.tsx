import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as Haptics from 'expo-haptics';
import {
  ArrowLeft,
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Eye,
  Plus,
  Search,
  Star,
  Trash2,
  X,
} from 'lucide-react-native';
import { validateCustomInterest } from '@saymyname/validation';
import { useAuth } from '@/lib/auth-context';
import type { DiscoverCandidate } from '@/lib/dating-api';
import { useKeyboardHeight } from '@/lib/use-keyboard-height';
import { formatProgramme } from '@/lib/formatters';
import {
  deleteMyAccount,
  fetchMyPreferences,
  fetchMyProfile,
  fetchNotificationPreferences,
  fetchProfileCatalog,
  updateMyPreferences,
  updateMyProfile,
  updateNotificationPreferences,
  type DatingIntention,
  type GenderIdentity,
  type ProfileCatalog,
  type ProfilePromptItem,
} from '@/lib/member-api';
import {
  deleteProfilePhoto,
  pickCropAndUploadPhoto,
  reorderProfilePhotos,
  setPrimaryProfilePhoto,
} from '@/lib/photo-upload';
import { PixelLoadingIdentity, PixelSignalMark } from '@/components/brand';
import { ProfileDetailSheet } from '@/components/ProfileDetailSheet';
import {
  ActionSheet,
  AgeRangeSlider,
  BottomSheetModal,
  FormField,
  InterestIcon,
  PortraitFrame,
  PrimaryButton,
  SegmentedControl,
  SurfaceCard,
  VerifiedSeal,
  useToast,
  type PortraitPhoto,
} from '@/components/ui';
import { colors, fonts, radius, spacing, typography } from '@/theme/tokens';

type ProfileTabKey = 'profile' | 'preferences' | 'account';

const MAX_INTERESTS = 10;
const INITIAL_VISIBLE_CATEGORIES = 2;

const INTEREST_CATEGORY_GROUPS = [
  { id: 'academic', label: 'Tech & BS' },
  { id: 'culture', label: 'Arts & Media' },
  { id: 'lifestyle', label: 'Food & Life' },
  { id: 'sports', label: 'Sports' },
  { id: 'hobbies', label: 'Hobbies' },
];

const INTEREST_FILTER_CHIPS = [
  { id: 'all', label: 'All' },
  ...INTEREST_CATEGORY_GROUPS,
];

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
  const [showGenderOnProfile, setShowGenderOnProfile] = useState(true);
  const [showPronounsOnProfile, setShowPronounsOnProfile] = useState(false);
  const [intention, setIntention] = useState<DatingIntention>('FIGURING_IT_OUT');
  const [interests, setInterests] = useState<string[]>([]);
  const [interestSearch, setInterestSearch] = useState('');
  const [interestError, setInterestError] = useState<string | null>(null);
  const [activeInterestCategory, setActiveInterestCategory] = useState<string>('all');
  const [showAllCategories, setShowAllCategories] = useState(false);
  const [prompts, setPrompts] = useState<ProfilePromptItem[]>([]);
  const [catalog, setCatalog] = useState<ProfileCatalog>({ interests: [], prompts: [] });
  const [promptPickerOpen, setPromptPickerOpen] = useState(false);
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
  const [pushEnabled, setPushEnabled] = useState(true);
  const [soundEnabled, setSoundEnabled] = useState(true);

  const [deleteSheetOpen, setDeleteSheetOpen] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [profileMeta, setProfileMeta] = useState<{
    age: number | null;
    programmeFamily: string | null;
    termOrYear: string | null;
  }>({
    age: null,
    programmeFamily: null,
    termOrYear: null,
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
      const [profile, prefs, cat, notifPrefs] = await Promise.all([
        fetchMyProfile(),
        fetchMyPreferences(),
        fetchProfileCatalog().catch(() => ({ interests: [], prompts: [] })),
        fetchNotificationPreferences().catch(() => ({ pushEnabled: true, soundEnabled: true })),
      ]);
      setDisplayName(profile.displayName);
      setBio(profile.bio);
      setCity(profile.locationCity);
      setStateName(profile.locationState);
      setPronouns(profile.pronouns);
      setShowGenderOnProfile(profile.showGenderOnProfile);
      setShowPronounsOnProfile(profile.showPronounsOnProfile);
      if (profile.intention) setIntention(profile.intention);
      setInterests(profile.interests);
      setPrompts(profile.prompts);
      setCatalog(cat);
      setPushEnabled(notifPrefs.pushEnabled);
      setSoundEnabled(notifPrefs.soundEnabled);
      setPhotos(profile.photos);
      setProfileMeta({
        age: profile.age,
        programmeFamily: profile.programmeFamily,
        termOrYear: profile.termOrYear,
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
        showGenderOnProfile,
        showPronounsOnProfile,
        intention,
        interests,
        prompts,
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

  const persistNotifPrefs = useCallback(
    async (patch: { pushEnabled?: boolean; soundEnabled?: boolean }) => {
      const prevPush = pushEnabled;
      const prevSound = soundEnabled;
      if (patch.pushEnabled !== undefined) setPushEnabled(patch.pushEnabled);
      if (patch.soundEnabled !== undefined) setSoundEnabled(patch.soundEnabled);
      try {
        await updateNotificationPreferences(patch);
        showToast({ message: 'Saved', tone: 'success', durationMs: 1200 });
      } catch {
        setPushEnabled(prevPush);
        setSoundEnabled(prevSound);
        showToast({ message: 'Could not update notifications', tone: 'error' });
      }
    },
    [pushEnabled, showToast, soundEnabled],
  );

  const toggleInterest = (name: string) => {
    setInterests((prev) => {
      if (prev.includes(name)) {
        setDirty(true);
        return prev.filter((item) => item !== name);
      }
      if (prev.length >= MAX_INTERESTS) {
        showToast({ message: `Up to ${MAX_INTERESTS} interests allowed`, tone: 'info', durationMs: 1800 });
        return prev;
      }
      setDirty(true);
      return [...prev, name];
    });
  };

  const moveInterest = (index: number, delta: -1 | 1) => {
    const target = index + delta;
    if (target < 0 || target >= interests.length) return;
    void Haptics.selectionAsync().catch(() => undefined);
    setInterests((prev) => {
      const next = [...prev];
      const [moved] = next.splice(index, 1);
      next.splice(target, 0, moved);
      return next;
    });
    setDirty(true);
  };

  const normalizedQuery = interestSearch.trim().replace(/\s+/g, ' ');

  const canAddCustomInterest = useMemo(() => {
    if (normalizedQuery.length < 2 || normalizedQuery.length > 24) return false;
    if (interests.length >= MAX_INTERESTS) return false;
    const lower = normalizedQuery.toLowerCase();
    const inSelected = interests.some((n) => n.toLowerCase() === lower);
    const inCatalog = catalog.interests.some((i) => i.name.toLowerCase() === lower);
    return !inSelected && !inCatalog;
  }, [normalizedQuery, interests, catalog.interests]);

  const groupedInterests = useMemo(() => {
    const q = normalizedQuery.toLowerCase();
    return INTEREST_CATEGORY_GROUPS.map((group) => ({
      ...group,
      items: catalog.interests.filter((item) => {
        const rawCat = (item.category || 'hobbies').toLowerCase();
        if (rawCat === 'member') return false;
        const normalizedCat = INTEREST_CATEGORY_GROUPS.some((g) => g.id === rawCat)
          ? rawCat
          : 'hobbies';
        if (normalizedCat !== group.id) return false;
        if (q && !item.name.toLowerCase().includes(q)) return false;
        return true;
      }),
    })).filter((g) => g.items.length > 0);
  }, [catalog.interests, normalizedQuery]);

  const visibleInterestGroups = useMemo(() => {
    if (normalizedQuery) return groupedInterests;
    if (activeInterestCategory !== 'all') {
      return groupedInterests.filter((g) => g.id === activeInterestCategory);
    }
    return showAllCategories
      ? groupedInterests
      : groupedInterests.slice(0, INITIAL_VISIBLE_CATEGORIES);
  }, [groupedInterests, normalizedQuery, activeInterestCategory, showAllCategories]);

  const hiddenCategoryCount =
    !normalizedQuery && activeInterestCategory === 'all' && !showAllCategories
      ? Math.max(0, groupedInterests.length - INITIAL_VISIBLE_CATEGORIES)
      : 0;

  const handleAddCustomInterest = () => {
    if (!canAddCustomInterest) return;
    const checked = validateCustomInterest(normalizedQuery);
    if (!checked.ok) {
      setInterestError(checked.reason);
      return;
    }
    setInterestError(null);
    toggleInterest(checked.value);
    setInterestSearch('');
  };

  const handleMovePhoto = async (fromIndex: number, toIndex: number) => {
    if (toIndex < 0 || toIndex >= photos.length || fromIndex === toIndex) return;
    const previous = photos;
    const next = [...photos];
    const [moved] = next.splice(fromIndex, 1);
    next.splice(toIndex, 0, moved);
    setPhotos(next);
    void Haptics.selectionAsync().catch(() => undefined);
    try {
      await reorderProfilePhotos(next.map((p) => p.id));
      showToast({
        message: toIndex === 0 ? 'Set as primary photo' : 'Photo order updated',
        tone: 'success',
        durationMs: 1400,
      });
    } catch {
      setPhotos(previous);
      showToast({ message: 'Could not reorder photos', tone: 'error' });
    }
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
    pronouns: showPronounsOnProfile ? pronouns.trim() || null : null,
    photos,
    interests,
    prompts: prompts.filter((p) => p.answer.trim().length > 0),
    sharedInterestsCount: 0,
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.topBar}>
        <View style={styles.titleRow}>
          <Text style={styles.heading} numberOfLines={1}>
            {displayName || account?.displayName || 'Profile'}
          </Text>
          <VerifiedSeal size={20} />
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
                  <Text style={styles.sectionTitle}>Photos ({photos.length}/6)</Text>
                  <Text style={styles.photoHint}>
                    {uploadingPhoto ? 'Uploading…' : 'Tap to reorder or edit'}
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
                        {photo && slot === 0 ? (
                          <View style={styles.primaryBadge} pointerEvents="none">
                            <Text style={styles.primaryBadgeText}>Primary</Text>
                          </View>
                        ) : null}
                        {photo ? (
                          <Pressable
                            hitSlop={6}
                            style={styles.slotDeleteBtn}
                            accessibilityRole="button"
                            accessibilityLabel="Remove photo"
                            onPress={(e) => {
                              e.stopPropagation();
                              const removeId = photo.id;
                              void deleteProfilePhoto(removeId).then(
                                () => {
                                  setPhotos((prev) => prev.filter((p) => p.id !== removeId));
                                  showToast({ message: 'Photo removed', tone: 'default' });
                                },
                                () => showToast({ message: 'Could not remove photo', tone: 'error' }),
                              );
                            }}
                          >
                            <Trash2 size={13} color={colors.textPrimary} />
                          </Pressable>
                        ) : null}
                      </Pressable>
                    );
                  })}
                </View>
              </SurfaceCard>

              <SurfaceCard padding="lg" style={styles.accountCard}>
                <Text style={styles.sectionTitle}>Notifications</Text>
                <View style={styles.switchRow}>
                  <View style={styles.switchCopy}>
                    <Text style={styles.rowTitle}>Push notifications</Text>
                    <Text style={styles.rowSub}>Alerts for likes, matches, messages, and calls.</Text>
                  </View>
                  <Switch
                    value={pushEnabled}
                    onValueChange={(next) => void persistNotifPrefs({ pushEnabled: next })}
                    trackColor={{ false: colors.surfaceInput, true: colors.accentPrimary }}
                    thumbColor={colors.white}
                  />
                </View>
                <View style={styles.divider} />
                <View style={styles.switchRow}>
                  <View style={styles.switchCopy}>
                    <Text style={styles.rowTitle}>Sound</Text>
                    <Text style={styles.rowSub}>Play alert sound for incoming notifications.</Text>
                  </View>
                  <Switch
                    value={soundEnabled}
                    onValueChange={(next) => void persistNotifPrefs({ soundEnabled: next })}
                    trackColor={{ false: colors.surfaceInput, true: colors.accentPrimary }}
                    thumbColor={colors.white}
                  />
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
                <View style={styles.switchRow}>
                  <View style={styles.switchCopy}>
                    <Text style={styles.rowTitle}>Show gender on profile</Text>
                    <Text style={styles.rowSub}>Matching filters still apply privately.</Text>
                  </View>
                  <Switch
                    value={showGenderOnProfile}
                    onValueChange={(next) => {
                      setShowGenderOnProfile(next);
                      setDirty(true);
                    }}
                    trackColor={{ false: colors.surfaceInput, true: colors.accentPrimary }}
                    thumbColor={colors.white}
                  />
                </View>
                <View style={styles.switchRow}>
                  <View style={styles.switchCopy}>
                    <Text style={styles.rowTitle}>Show pronouns on profile</Text>
                    <Text style={styles.rowSub}>Visible only when you add pronouns.</Text>
                  </View>
                  <Switch
                    value={showPronounsOnProfile}
                    onValueChange={(next) => {
                      setShowPronounsOnProfile(next);
                      setDirty(true);
                    }}
                    trackColor={{ false: colors.surfaceInput, true: colors.accentPrimary }}
                    thumbColor={colors.white}
                  />
                </View>
                <View style={styles.divider} />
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

                <View style={styles.fieldGroup}>
                  <View style={styles.photoHeader}>
                    <Text style={styles.fieldLabel}>Interests</Text>
                    <Text style={styles.photoHint}>
                      {interests.length}/{MAX_INTERESTS} selected
                    </Text>
                  </View>

                  {/* Pinned selected tray with reorder + remove */}
                  {interests.length > 0 ? (
                    <View style={styles.selectedTray}>
                      <View style={styles.chipRow}>
                        {interests.map((name, idx) => (
                          <View key={name} style={styles.selectedChip}>
                            <InterestIcon label={name} size={13} />
                            <Text style={styles.selectedChipText}>{name}</Text>
                            {interests.length > 1 ? (
                              <View style={styles.reorderGroup}>
                                {idx > 0 ? (
                                  <Pressable
                                    hitSlop={6}
                                    onPress={() => moveInterest(idx, -1)}
                                    accessibilityRole="button"
                                    accessibilityLabel={`Move ${name} left`}
                                  >
                                    <ChevronLeft size={13} color={colors.textMuted} />
                                  </Pressable>
                                ) : null}
                                {idx < interests.length - 1 ? (
                                  <Pressable
                                    hitSlop={6}
                                    onPress={() => moveInterest(idx, 1)}
                                    accessibilityRole="button"
                                    accessibilityLabel={`Move ${name} right`}
                                  >
                                    <ChevronRight size={13} color={colors.textMuted} />
                                  </Pressable>
                                ) : null}
                              </View>
                            ) : null}
                            <Pressable
                              hitSlop={6}
                              onPress={() => toggleInterest(name)}
                              accessibilityRole="button"
                              accessibilityLabel={`Remove ${name}`}
                            >
                              <X size={13} color={colors.textMuted} />
                            </Pressable>
                          </View>
                        ))}
                      </View>
                    </View>
                  ) : null}

                  {/* Search & custom interest input */}
                  <View style={styles.searchRow}>
                    <View style={styles.searchInputWrap}>
                      <Search size={15} color={colors.textMuted} />
                      <TextInput
                        value={interestSearch}
                        onChangeText={(text) => {
                          setInterestSearch(text);
                          if (interestError) setInterestError(null);
                        }}
                        onSubmitEditing={handleAddCustomInterest}
                        placeholder="Search or type your own (e.g. Formula 1)…"
                        placeholderTextColor={colors.textMuted}
                        style={styles.searchInput}
                        returnKeyType="done"
                        maxLength={28}
                      />
                      {interestSearch.length > 0 ? (
                        <Pressable
                          hitSlop={6}
                          onPress={() => {
                            setInterestSearch('');
                            setInterestError(null);
                          }}
                        >
                          <X size={14} color={colors.textMuted} />
                        </Pressable>
                      ) : null}
                    </View>
                    {canAddCustomInterest ? (
                      <Pressable
                        onPress={handleAddCustomInterest}
                        style={styles.addCustomBtn}
                        accessibilityRole="button"
                      >
                        <Plus size={14} color="#35C8F4" />
                        <Text style={styles.addCustomText} numberOfLines={1}>
                          Add
                        </Text>
                      </Pressable>
                    ) : null}
                  </View>
                  {interestError ? (
                    <Text style={styles.interestErrorText}>{interestError}</Text>
                  ) : null}

                  {/* Category filter chips */}
                  {!normalizedQuery && groupedInterests.length > 0 ? (
                    <ScrollView
                      horizontal
                      showsHorizontalScrollIndicator={false}
                      contentContainerStyle={styles.filterScroll}
                    >
                      {INTEREST_FILTER_CHIPS.map((cat) => {
                        const active = activeInterestCategory === cat.id;
                        return (
                          <Pressable
                            key={cat.id}
                            onPress={() => setActiveInterestCategory(cat.id)}
                            style={[styles.filterChip, active && styles.filterChipActive]}
                          >
                            <Text
                              style={[
                                styles.filterChipText,
                                active && styles.filterChipTextActive,
                              ]}
                            >
                              {cat.label}
                            </Text>
                          </Pressable>
                        );
                      })}
                    </ScrollView>
                  ) : null}

                  {/* Categorized sections */}
                  {visibleInterestGroups.length > 0 ? (
                    <View style={styles.categoryList}>
                      {visibleInterestGroups.map((group) => (
                        <View key={group.id} style={styles.categoryBlock}>
                          <Text style={styles.categoryHeading}>{group.label}</Text>
                          <View style={styles.chipRow}>
                            {group.items.map((item) => {
                              const active = interests.includes(item.name);
                              return (
                                <Pressable
                                  key={item.id || item.name}
                                  onPress={() => toggleInterest(item.name)}
                                  style={[styles.chip, styles.iconChip, active && styles.chipActive]}
                                >
                                  <InterestIcon
                                    label={item.name}
                                    size={14}
                                    color={active ? '#35C8F4' : colors.textMuted}
                                  />
                                  <Text style={[styles.chipText, active && styles.chipTextActive]}>
                                    {item.name}
                                  </Text>
                                </Pressable>
                              );
                            })}
                          </View>
                        </View>
                      ))}

                      {hiddenCategoryCount > 0 ? (
                        <Pressable
                          onPress={() => setShowAllCategories(true)}
                          style={styles.showMoreBtn}
                          accessibilityRole="button"
                        >
                          <Text style={styles.showMoreText}>
                            Show {hiddenCategoryCount} more{' '}
                            {hiddenCategoryCount === 1 ? 'category' : 'categories'}
                          </Text>
                        </Pressable>
                      ) : !normalizedQuery &&
                        activeInterestCategory === 'all' &&
                        showAllCategories &&
                        groupedInterests.length > INITIAL_VISIBLE_CATEGORIES ? (
                        <Pressable
                          onPress={() => setShowAllCategories(false)}
                          style={styles.showMoreBtn}
                          accessibilityRole="button"
                        >
                          <Text style={styles.showMoreText}>Show fewer categories</Text>
                        </Pressable>
                      ) : null}
                    </View>
                  ) : catalog.interests.length === 0 && interests.length === 0 ? (
                    <Text style={styles.photoHint}>
                      Type an interest above to add your own.
                    </Text>
                  ) : null}
                </View>

                <View style={styles.divider} />

                <View style={styles.fieldGroup}>
                  <View style={styles.photoHeader}>
                    <Text style={styles.fieldLabel}>Prompts</Text>
                    <Text style={styles.photoHint}>{prompts.length}/3 added</Text>
                  </View>
                  {prompts.map((item, idx) => (
                    <View key={item.id || String(idx)} style={styles.promptEditBlock}>
                      <View style={styles.promptEditHeader}>
                        <Text style={styles.promptEditQ} numberOfLines={2}>
                          {item.question || 'Prompt'}
                        </Text>
                        <Pressable
                          onPress={() => {
                            setPrompts((prev) => prev.filter((_, i) => i !== idx));
                            setDirty(true);
                          }}
                          accessibilityRole="button"
                          accessibilityLabel="Remove prompt"
                          hitSlop={8}
                        >
                          <X size={16} color={colors.textMuted} />
                        </Pressable>
                      </View>
                      <FormField
                        label=""
                        value={item.answer}
                        onChangeText={(t) => {
                          setPrompts((prev) =>
                            prev.map((p, i) => (i === idx ? { ...p, answer: t } : p)),
                          );
                          setDirty(true);
                        }}
                        multiline
                        maxLength={250}
                        counter={`${item.answer.length}/250`}
                        placeholder="Write your answer…"
                      />
                    </View>
                  ))}
                  {prompts.length < 3 ? (
                    <Pressable
                      onPress={() => setPromptPickerOpen(true)}
                      style={styles.addPromptBtn}
                      accessibilityRole="button"
                    >
                      <Plus size={15} color={colors.textSecondary} />
                      <Text style={styles.addPromptText}>Add a prompt</Text>
                    </Pressable>
                  ) : null}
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

              <SurfaceCard padding="lg" style={styles.accountCard}>
                <Text style={styles.sectionTitle}>Notifications</Text>
                <View style={styles.switchRow}>
                  <View style={styles.switchCopy}>
                    <Text style={styles.rowTitle}>Push notifications</Text>
                    <Text style={styles.rowSub}>Alerts for likes, matches, messages, and calls.</Text>
                  </View>
                  <Switch
                    value={pushEnabled}
                    onValueChange={(next) => void persistNotifPrefs({ pushEnabled: next })}
                    trackColor={{ false: colors.surfaceInput, true: colors.accentPrimary }}
                    thumbColor={colors.white}
                  />
                </View>
                <View style={styles.divider} />
                <View style={styles.switchRow}>
                  <View style={styles.switchCopy}>
                    <Text style={styles.rowTitle}>Sound</Text>
                    <Text style={styles.rowSub}>Play alert sound for incoming notifications.</Text>
                  </View>
                  <Switch
                    value={soundEnabled}
                    onValueChange={(next) => void persistNotifPrefs({ soundEnabled: next })}
                    trackColor={{ false: colors.surfaceInput, true: colors.accentPrimary }}
                    thumbColor={colors.white}
                  />
                </View>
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

      <BottomSheetModal
        visible={promptPickerOpen}
        onClose={() => setPromptPickerOpen(false)}
        title="Choose a prompt"
        subtitle="Pick up to 3 prompts to spark conversation."
      >
        <View style={styles.stack}>
          {catalog.prompts
            .filter((cp) => !prompts.some((p) => p.question === cp.promptText))
            .map((cp) => (
              <Pressable
                key={cp.id}
                onPress={() => {
                  setPrompts((prev) => [
                    ...prev,
                    { id: cp.id, promptId: cp.id, question: cp.promptText, answer: '' },
                  ]);
                  setDirty(true);
                  setPromptPickerOpen(false);
                }}
                style={styles.promptOption}
              >
                <Text style={styles.promptOptionText}>{cp.promptText}</Text>
              </Pressable>
            ))}
        </View>
      </BottomSheetModal>

      <ProfileDetailSheet
        visible={previewOpen}
        onClose={() => setPreviewOpen(false)}
        profile={previewProfile}
      />

      <ActionSheet
        visible={Boolean(activePhoto)}
        onClose={() => setActivePhoto(null)}
        title={activePhoto?.index === 0 ? 'Primary Photo' : `Photo ${(activePhoto?.index ?? 0) + 1}`}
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
          ...(activePhoto && activePhoto.index > 0
            ? [
                {
                  label: 'Move earlier',
                  icon: <ArrowLeft size={18} color={colors.textSecondary} />,
                  onPress: () => {
                    if (!activePhoto) return;
                    void handleMovePhoto(activePhoto.index, activePhoto.index - 1);
                  },
                },
              ]
            : []),
          ...(activePhoto && activePhoto.index < photos.length - 1
            ? [
                {
                  label: 'Move later',
                  icon: <ArrowRight size={18} color={colors.textSecondary} />,
                  onPress: () => {
                    if (!activePhoto) return;
                    void handleMovePhoto(activePhoto.index, activePhoto.index + 1);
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
  photoSlot: { width: '31.5%', position: 'relative' },
  primaryBadge: {
    position: 'absolute',
    top: 6,
    left: 6,
    backgroundColor: 'rgba(22, 119, 242, 0.92)',
    borderRadius: 6,
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  primaryBadgeText: {
    fontFamily: fonts.semiBold,
    fontSize: 10,
    color: colors.white,
    letterSpacing: 0.2,
  },
  slotDeleteBtn: {
    position: 'absolute',
    top: 6,
    right: 6,
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: 'rgba(11, 13, 16, 0.72)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.18)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  selectedTray: {
    borderRadius: radius.sm,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
    backgroundColor: colors.surfaceInput,
    padding: spacing.sm,
  },
  selectedChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: spacing.sm + 2,
    paddingVertical: 6,
    borderRadius: radius.sm,
    borderWidth: 1,
    borderColor: 'rgba(53, 200, 244, 0.35)',
    backgroundColor: 'rgba(22, 119, 242, 0.12)',
  },
  selectedChipText: {
    fontFamily: fonts.medium,
    fontSize: typography.sizeXs,
    color: colors.textPrimary,
  },
  reorderGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    marginLeft: 2,
  },
  searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  searchInputWrap: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    height: 42,
    paddingHorizontal: spacing.md,
    borderRadius: radius.sm,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
    backgroundColor: colors.surfaceInput,
  },
  searchInput: {
    flex: 1,
    fontFamily: fonts.regular,
    fontSize: typography.sizeSm,
    color: colors.textPrimary,
    paddingVertical: 0,
  },
  addCustomBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    height: 42,
    paddingHorizontal: spacing.md,
    borderRadius: radius.sm,
    borderWidth: 1,
    borderColor: 'rgba(53, 200, 244, 0.45)',
    backgroundColor: 'rgba(53, 200, 244, 0.12)',
  },
  addCustomText: {
    fontFamily: fonts.semiBold,
    fontSize: typography.sizeXs,
    color: '#35C8F4',
  },
  interestErrorText: {
    fontFamily: fonts.regular,
    fontSize: typography.sizeXs,
    color: colors.danger,
  },
  filterScroll: {
    gap: spacing.xs + 2,
    paddingVertical: 2,
  },
  filterChip: {
    paddingHorizontal: spacing.md,
    paddingVertical: 6,
    borderRadius: radius.sm,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
    backgroundColor: colors.surfaceInput,
  },
  filterChipActive: {
    borderColor: '#1677F2',
    backgroundColor: 'rgba(22, 119, 242, 0.18)',
  },
  filterChipText: {
    fontFamily: fonts.medium,
    fontSize: typography.sizeXs,
    color: colors.textSecondary,
  },
  filterChipTextActive: {
    fontFamily: fonts.semiBold,
    color: colors.textPrimary,
  },
  categoryList: {
    gap: spacing.md,
  },
  categoryBlock: {
    gap: spacing.xs + 2,
  },
  categoryHeading: {
    fontFamily: fonts.semiBold,
    fontSize: 11,
    color: colors.textMuted,
    textTransform: 'uppercase',
    letterSpacing: 0.7,
  },
  iconChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  showMoreBtn: {
    alignItems: 'center',
    justifyContent: 'center',
    height: 38,
    borderRadius: radius.sm,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
    backgroundColor: colors.surfaceInput,
  },
  showMoreText: {
    fontFamily: fonts.medium,
    fontSize: typography.sizeXs,
    color: '#7FB5FF',
  },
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
  promptEditBlock: { gap: spacing.xs, paddingTop: spacing.xs },
  promptEditHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.sm },
  promptEditQ: { fontFamily: fonts.medium, fontSize: typography.sizeSm, color: colors.textSecondary, flex: 1 },
  addPromptBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    height: 42,
    borderRadius: radius.sm,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
    backgroundColor: colors.surfaceInput,
  },
  addPromptText: { fontFamily: fonts.medium, fontSize: typography.sizeSm, color: colors.textSecondary },
  promptOption: {
    paddingVertical: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.borderSubtle,
  },
  promptOptionText: { fontFamily: fonts.medium, fontSize: typography.sizeBase, color: colors.textPrimary },
  footnote: { fontFamily: fonts.regular, fontSize: typography.sizeXs, color: colors.textMuted, lineHeight: 17, marginTop: spacing.xs },
});
