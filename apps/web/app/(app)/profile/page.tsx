'use client';

import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { isPrivateIdentifierLike } from '@saymyname/validation';
import { useAuth } from '../../../lib/auth-context';
import { api, sanitizeDisplayName } from '../../../lib/api';
import { resolveGoogleOAuthErrorMessage } from '../../../lib/google-auth-helpers';
import {
  clearAllQueryCache,
  getCachedQuery,
  invalidateQueryKey,
  setCachedQuery,
} from '../../../lib/query-cache';
import {
  Badge,
  Button,
  IntervalEmptyComposition,
  Skeleton,
  Tabs,
} from '../../../components/ui';
import { CheckIcon, CompassIcon, LockIcon, XIcon } from '../../../components/icons';
import {
  MAX_BIO_LENGTH,
  MAX_INTERESTS_SELECTED,
  MAX_PHOTO_BYTES,
  MAX_PROFILE_PHOTOS,
  PROGRAMME_LABELS,
  SUPPORTED_IMAGE_MIMES_FALLBACK,
  type DatingPreferencesState,
  type InterestItem,
  type PhotoItem,
  type ProfileTab,
  type PromptAnswerEntry,
  type PromptItem,
  type PublicPreviewData,
} from '../../../components/profile/types';
import { ProfileOverviewSection } from '../../../components/profile/ProfileOverviewSection';
import { ProfileEditorSection } from '../../../components/profile/ProfileEditorSection';
import { PhotoManagerSection } from '../../../components/profile/PhotoManagerSection';
import { PhotoCropModal } from '../../../components/ui/PhotoCropModal';
import { PreferencesSection } from '../../../components/profile/PreferencesSection';
import { VisibilitySection } from '../../../components/profile/VisibilitySection';
import { AccountSecuritySection } from '../../../components/profile/AccountSecuritySection';
import {
  ConnectGoogleDialog,
  DeleteAccountDialog,
  DeletePhotoDialog,
  LiveDiscoverPreviewCard,
  PeerPreviewDialog,
  SetAccountPasswordDialog,
  UnlinkGoogleDialog,
} from '../../../components/profile/LivePreviewAndModals';

export default function ProfilePage() {
  const { user, logout, refreshUser } = useAuth();
  const cachedProfile = getCachedQuery<any>('profile:me', 120_000);
  const cachedCatalog = getCachedQuery<any>('profile:catalog', 300_000);

  const [activeTab, setActiveTab] = useState<ProfileTab>('overview');
  const [isHydratingProfile, setIsHydratingProfile] = useState<boolean>(() => !cachedProfile);
  const [hydrateError, setHydrateError] = useState<string | null>(null);
  const [isProfileDirty, setIsProfileDirty] = useState<boolean>(false);
  const saveActionBarRef = useRef<HTMLDivElement | null>(null);

  // Public Profile Fields
  const initialCleanName = sanitizeDisplayName(cachedProfile?.displayName || user?.displayName);
  const [displayName, setDisplayName] = useState(initialCleanName);
  const [programmeFamily, setProgrammeFamily] = useState(
    cachedProfile?.programmeFamily || user?.eligibility?.programmeFamily || 'data_science_applications',
  );
  const [currentTerm, setCurrentTerm] = useState(cachedProfile?.termOrYear || 'Foundation Level');
  const [locationCity, setLocationCity] = useState(cachedProfile?.locationCity || '');
  const [locationState, setLocationState] = useState(cachedProfile?.locationState || '');
  const [intention, setIntention] = useState(
    cachedProfile?.intention || 'Long-term intentional relationship',
  );
  const [bio, setBio] = useState(cachedProfile?.bio || '');
  const [ageDisplayMode, setAgeDisplayMode] = useState<'hidden' | 'show_calculated_age'>(
    cachedProfile?.ageDisplayMode === 'hidden' ? 'hidden' : 'show_calculated_age',
  );

  // Photos State
  const [photos, setPhotos] = useState<PhotoItem[]>(() => cachedProfile?.photos || []);
  const [isUploadingPhoto, setIsUploadingPhoto] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<number | null>(null);
  const [failedUploadFile, setFailedUploadFile] = useState<{ file: File; error: string } | null>(
    null,
  );
  const [photoToDelete, setPhotoToDelete] = useState<PhotoItem | null>(null);
  const [isDeletingPhoto, setIsDeletingPhoto] = useState(false);
  const [pendingCropFile, setPendingCropFile] = useState<File | null>(null);
  const [supportedImageMimes, setSupportedImageMimes] = useState<string[]>(
    () =>
      (Array.isArray(cachedCatalog?.supportedImageMimes) &&
      cachedCatalog.supportedImageMimes.length > 0
        ? cachedCatalog.supportedImageMimes
        : null) || SUPPORTED_IMAGE_MIMES_FALLBACK,
  );

  // Interests & Prompts Catalogs
  const [catalogInterests, setCatalogInterests] = useState<InterestItem[]>(
    () => cachedCatalog?.interests || [],
  );
  const [selectedInterests, setSelectedInterests] = useState<string[]>(() =>
    Array.isArray(cachedProfile?.interests)
      ? cachedProfile.interests.map((i: any) =>
          typeof i === 'string' ? i : i.interest?.name || i.name,
        )
      : [],
  );
  const [catalogPrompts, setCatalogPrompts] = useState<PromptItem[]>(
    () => cachedCatalog?.prompts || [],
  );
  const [promptAnswers, setPromptAnswers] = useState<PromptAnswerEntry[]>(() =>
    Array.isArray(cachedProfile?.promptAnswers)
      ? cachedProfile.promptAnswers.map((pa: any) => ({
          id: pa.id,
          promptId: pa.promptId,
          promptText: pa.prompt?.promptText || pa.promptText || '',
          answerText: pa.answerText,
        }))
      : [],
  );

  // Dating Preferences (Private)
  const [preferences, setPreferences] = useState<DatingPreferencesState>(() => {
    const prefs = cachedProfile?.preferences;
    return {
      minAge: typeof prefs?.minAge === 'number' ? prefs.minAge : 18,
      maxAge: typeof prefs?.maxAge === 'number' ? prefs.maxAge : 35,
      allowedProgrammes: Array.isArray(prefs?.allowedProgrammes)
        ? prefs.allowedProgrammes
        : Object.keys(PROGRAMME_LABELS),
      maxDistanceKm: prefs?.maxDistanceKm ?? null,
      showInDiscovery: prefs?.showInDiscovery !== false,
    };
  });

  // Publication State
  const [isPublished, setIsPublished] = useState(() => Boolean(cachedProfile?.isPublished));
  const [isPaused, setIsPaused] = useState(() => Boolean(cachedProfile?.isPaused));

  // Public Preview Modal
  const [isPreviewOpen, setIsPreviewOpen] = useState(false);
  const [previewData, setPreviewData] = useState<PublicPreviewData | null>(null);
  const [isLoadingPreview, setIsLoadingPreview] = useState(false);

  // Status & Security Actions
  const [isSaving, setIsSaving] = useState(false);
  const [saveFeedback, setSaveFeedback] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [isTogglingDiscovery, setIsTogglingDiscovery] = useState(false);
  const [isRevokingOthers, setIsRevokingOthers] = useState(false);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [deletePassword, setDeletePassword] = useState('');
  const [deleteConfirmPhrase, setDeleteConfirmPhrase] = useState('');
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [isDeletingAccount, setIsDeletingAccount] = useState(false);

  // Google OAuth Linking & Password Setup
  const [googleEnabled, setGoogleEnabled] = useState(false);
  const [isConnectGoogleOpen, setIsConnectGoogleOpen] = useState(false);
  const [connectGooglePassword, setConnectGooglePassword] = useState('');
  const [connectGoogleError, setConnectGoogleError] = useState<string | null>(null);
  const [isConnectingGoogle, setIsConnectingGoogle] = useState(false);
  const [isUnlinkGoogleOpen, setIsUnlinkGoogleOpen] = useState(false);
  const [unlinkGooglePassword, setUnlinkGooglePassword] = useState('');
  const [unlinkGoogleError, setUnlinkGoogleError] = useState<string | null>(null);
  const [isUnlinkingGoogle, setIsUnlinkingGoogle] = useState(false);
  const [isSetPasswordOpen, setIsSetPasswordOpen] = useState(false);
  const [newAccountPassword, setNewAccountPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [setPasswordError, setSetPasswordError] = useState<string | null>(null);
  const [isSettingPassword, setIsSettingPassword] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    if (
      window.location.hash === '#account-security' ||
      window.location.hash === '#account' ||
      params.get('tab') === 'account'
    ) {
      setActiveTab('account');
    }
    if (params.get('google_linked') === '1') {
      setActiveTab('account');
      setSaveFeedback('Google identity connected to your SayMyName account cleanly.');
      void refreshUser();
    }
    const oauthErr = params.get('oauth_error');
    if (oauthErr) {
      setActiveTab('account');
      setSaveError(resolveGoogleOAuthErrorMessage(oauthErr));
    }
  }, [refreshUser]);

  useEffect(() => {
    let cancelled = false;
    if (typeof api.getGoogleAuthStatus === 'function') {
      api
        .getGoogleAuthStatus()
        .then((res) => {
          if (!cancelled && res?.enabled) setGoogleEnabled(true);
        })
        .catch(() => null);
    }
    return () => {
      cancelled = true;
    };
  }, []);

  const hydrateProfile = useCallback(async (opts?: { forceCatalog?: boolean }) => {
    const hasWarmProfile = Boolean(getCachedQuery<any>('profile:me', 120_000));
    if (!hasWarmProfile) {
      setIsHydratingProfile(true);
    }
    setHydrateError(null);

    try {
      const cachedCat = opts?.forceCatalog
        ? null
        : getCachedQuery<any>('profile:catalog', 300_000);
      const [profile, catalog] = await Promise.all([
        api.getProfile(),
        cachedCat
          ? Promise.resolve(cachedCat)
          : api
              .getProfileCatalog()
              .catch(() => ({ interests: [], prompts: [], supportedImageMimes: undefined })),
      ]);

      const prefs = profile?.preferences ?? (await api.getPreferences().catch(() => null));
      setCachedQuery('profile:me', profile);
      if (Array.isArray(catalog?.interests) && catalog.interests.length > 0) {
        setCachedQuery('profile:catalog', catalog);
      }

      setCatalogInterests(catalog.interests || []);
      setCatalogPrompts(catalog.prompts || []);
      if (Array.isArray(catalog.supportedImageMimes) && catalog.supportedImageMimes.length > 0) {
        setSupportedImageMimes(catalog.supportedImageMimes);
      }

      const clean = sanitizeDisplayName(profile.displayName);
      if (clean && clean !== 'Member') setDisplayName(clean);
      if (profile.programmeFamily) setProgrammeFamily(profile.programmeFamily);
      if (profile.termOrYear) setCurrentTerm(profile.termOrYear);
      setLocationCity(profile.locationCity || '');
      setLocationState(profile.locationState || '');
      if (profile.intention) setIntention(profile.intention);
      setBio(profile.bio || '');
      if (
        profile.ageDisplayMode === 'hidden' ||
        profile.ageDisplayMode === 'show_calculated_age'
      ) {
        setAgeDisplayMode(profile.ageDisplayMode);
      }
      setIsPublished(Boolean(profile.isPublished));
      setIsPaused(Boolean(profile.isPaused));
      setPhotos(profile.photos || []);

      if (Array.isArray(profile.interests)) {
        setSelectedInterests(
          profile.interests.map((i: any) =>
            typeof i === 'string' ? i : i.interest?.name || i.name,
          ),
        );
      }

      if (Array.isArray(profile.promptAnswers)) {
        setPromptAnswers(
          profile.promptAnswers.map((pa: any) => ({
            id: pa.id,
            promptId: pa.promptId,
            promptText: pa.prompt?.promptText || pa.promptText || '',
            answerText: pa.answerText,
          })),
        );
      }

      if (prefs) {
        setPreferences({
          minAge: typeof prefs.minAge === 'number' ? prefs.minAge : 18,
          maxAge: typeof prefs.maxAge === 'number' ? prefs.maxAge : 35,
          allowedProgrammes: Array.isArray(prefs.allowedProgrammes)
            ? prefs.allowedProgrammes
            : Object.keys(PROGRAMME_LABELS),
          maxDistanceKm: prefs.maxDistanceKm ?? null,
          showInDiscovery: prefs.showInDiscovery !== false,
        });
      }
      setIsProfileDirty(false);
    } catch (err: any) {
      if (!hasWarmProfile) {
        setHydrateError(err?.message || 'Unable to load your profile right now.');
      }
    } finally {
      setIsHydratingProfile(false);
    }
  }, []);

  useEffect(() => {
    if (user?.id) {
      void hydrateProfile();
    }
  }, [user?.id, hydrateProfile]);

  // Preserve exact completion calculation rules
  const completionReport = useMemo(() => {
    const checks = [
      {
        key: 'name',
        label: 'Authentic display name',
        done: Boolean(displayName && displayName !== 'Member'),
      },
      {
        key: 'bio',
        label: 'Personal bio (at least 20 chars)',
        done: Boolean(bio && bio.trim().length >= 20),
      },
      {
        key: 'location',
        label: 'City & State coarse location',
        done: Boolean(locationCity && locationState),
      },
      {
        key: 'photo',
        label: 'At least 1 portrait photograph',
        done: photos.length > 0,
      },
      {
        key: 'interests',
        label: 'At least 3 personal interests',
        done: selectedInterests.length >= 3,
      },
      {
        key: 'prompts',
        label: 'At least 1 conversation prompt',
        done: promptAnswers.length >= 1,
      },
      {
        key: 'verification',
        label: '18+ and IITM BS Student verification',
        done: Boolean(
          user?.eligibility?.ageStatus === 'approved' &&
            user?.eligibility?.studentStatus === 'approved',
        ),
      },
    ];
    const completedCount = checks.filter((c) => c.done).length;
    const percentage = Math.round((completedCount / checks.length) * 100);
    return { checks, completedCount, total: checks.length, percentage };
  }, [
    displayName,
    bio,
    locationCity,
    locationState,
    photos,
    selectedInterests,
    promptAnswers,
    user?.eligibility,
  ]);

  const toggleInterest = (interestName: string) => {
    setSelectedInterests((prev) => {
      if (prev.includes(interestName)) {
        setIsProfileDirty(true);
        setSaveError(null);
        return prev.filter((i) => i !== interestName);
      }
      if (prev.length >= MAX_INTERESTS_SELECTED) {
        setSaveError(`Maximum of ${MAX_INTERESTS_SELECTED} personal interests can be selected.`);
        return prev;
      }
      setIsProfileDirty(true);
      setSaveError(null);
      return [...prev, interestName];
    });
  };

  const handleSaveProfile = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setSaveError(null);
    setSaveFeedback(null);

    const trimmed = displayName.trim();
    if (!trimmed || isPrivateIdentifierLike(trimmed)) {
      setSaveError(
        'Display name must be valid text and cannot contain roll numbers, emails, or account IDs.',
      );
      return;
    }

    if (!locationCity.trim() || !locationState.trim()) {
      setSaveError(
        'Please enter both City and State in Public Identity & Academics before saving.',
      );
      return;
    }

    if (bio.length > MAX_BIO_LENGTH) {
      setSaveError(`Biography cannot exceed ${MAX_BIO_LENGTH} characters.`);
      return;
    }

    setIsSaving(true);
    try {
      const updated = await api.updateProfile({
        displayName: trimmed,
        bio: bio.trim(),
        termOrYear: currentTerm.trim(),
        locationCity: locationCity.trim(),
        locationState: locationState.trim(),
        intention: intention.trim(),
        ageDisplayMode,
        interests: selectedInterests,
        promptAnswers: promptAnswers
          .filter((pa) => pa.answerText.trim().length > 0)
          .map((pa) => ({
            promptId: pa.promptId,
            promptText: pa.promptText,
            answerText: pa.answerText.trim(),
          })),
      });
      setCachedQuery('profile:me', updated);
      invalidateQueryKey('discover:');
      setIsProfileDirty(false);
      await Promise.all([refreshUser(), hydrateProfile()]);
      setSaveFeedback('Profile and interests saved cleanly.');
      setTimeout(() => setSaveFeedback(null), 4000);
    } catch (err: any) {
      setSaveError(err.message || 'Failed to update profile.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleSavePreferences = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setSaveError(null);
    setSaveFeedback(null);

    if (preferences.minAge < 18) {
      setSaveError('Minimum age preference cannot be below the 18+ adult boundary.');
      return;
    }
    if (preferences.minAge > preferences.maxAge) {
      setSaveError('Minimum age cannot be greater than maximum age.');
      return;
    }

    setIsSaving(true);
    try {
      await api.updatePreferences(preferences);
      setSaveFeedback('Private dating preferences saved cleanly.');
      setTimeout(() => setSaveFeedback(null), 3500);
    } catch (err: any) {
      setSaveError(err.message || 'Failed to update preferences.');
    } finally {
      setIsSaving(false);
    }
  };

  const performPhotoUpload = async (file: File) => {
    setSaveError(null);
    setSaveFeedback(null);
    setFailedUploadFile(null);

    if (!supportedImageMimes.includes(file.type.toLowerCase())) {
      const labels = supportedImageMimes
        .map((m) => m.replace('image/', '').toUpperCase())
        .join(', ');
      setSaveError(`Unsupported photo format. Allowed: ${labels}.`);
      return;
    }
    if (file.size > MAX_PHOTO_BYTES) {
      setSaveError('Portrait file size exceeds 10 MB limit.');
      return;
    }
    if (photos.length >= MAX_PROFILE_PHOTOS) {
      setSaveError(`Maximum of ${MAX_PROFILE_PHOTOS} portrait photographs allowed per profile.`);
      return;
    }

    setIsUploadingPhoto(true);
    setUploadProgress(15);
    try {
      const presign = await api.presignPhoto({
        filename: file.name,
        mimeType: file.type,
        fileSizeBytes: file.size,
      });
      setUploadProgress(45);

      if (presign.uploadUrl) {
        await api.uploadToPresignedUrl(presign.uploadUrl, file);
      }
      setUploadProgress(80);

      await api.addPhoto({
        s3Key: presign.s3Key,
        mimeType: file.type,
        isPrimary: photos.length === 0,
      });
      setUploadProgress(100);

      await hydrateProfile();
      setSaveFeedback('Portrait photograph securely stored in private R2 vault.');
      setTimeout(() => setSaveFeedback(null), 4000);
    } catch (err: any) {
      const errMessage = err.message || 'Portrait upload failed.';
      setFailedUploadFile({ file, error: errMessage });
      setSaveError(errMessage);
    } finally {
      setIsUploadingPhoto(false);
      setUploadProgress(null);
    }
  };

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    e.target.value = '';
    const mime = file.type.toLowerCase();
    if (mime === 'image/heic' || mime === 'image/heif') {
      await performPhotoUpload(file);
      return;
    }
    setPendingCropFile(file);
  };

  const handleSetPrimaryPhoto = async (photoId: string) => {
    setSaveError(null);
    try {
      await api.setPrimaryPhoto(photoId);
      await hydrateProfile();
      setSaveFeedback('Primary portrait updated.');
      setTimeout(() => setSaveFeedback(null), 3000);
    } catch (err: any) {
      setSaveError(err.message || 'Could not update primary portrait.');
    }
  };

  const handleMovePhoto = async (index: number, direction: 'left' | 'right') => {
    if (
      (direction === 'left' && index === 0) ||
      (direction === 'right' && index === photos.length - 1)
    ) {
      return;
    }
    const newPhotos = [...photos];
    const targetIndex = direction === 'left' ? index - 1 : index + 1;
    const temp = newPhotos[index];
    newPhotos[index] = newPhotos[targetIndex];
    newPhotos[targetIndex] = temp;

    setPhotos(newPhotos);
    try {
      await api.reorderPhotos(newPhotos.map((p) => p.id));
      await hydrateProfile();
      setSaveFeedback('Photograph order updated.');
      setTimeout(() => setSaveFeedback(null), 2500);
    } catch (err: any) {
      setSaveError(err.message || 'Could not reorder photographs.');
      await hydrateProfile();
    }
  };

  const handleConfirmRemovePhoto = async () => {
    if (!photoToDelete || isDeletingPhoto) return;
    setIsDeletingPhoto(true);
    setSaveError(null);
    try {
      await api.removePhoto(photoToDelete.id);
      setPhotoToDelete(null);
      await hydrateProfile();
      setSaveFeedback('Photograph removed.');
      setTimeout(() => setSaveFeedback(null), 3000);
    } catch (err: any) {
      setPhotoToDelete(null);
      setSaveError(err.message || 'Could not remove photograph.');
    } finally {
      setIsDeletingPhoto(false);
    }
  };

  const handleTogglePublish = async (nextState: boolean) => {
    setSaveError(null);
    setSaveFeedback(null);
    setIsTogglingDiscovery(true);
    try {
      if (nextState) {
        await api.publishProfile({
          isPublished: true,
          acceptGuidelinesConsent: true,
        });
        if (!preferences.showInDiscovery) {
          await api.updatePreferences({ ...preferences, showInDiscovery: true });
          setPreferences((prev) => ({ ...prev, showInDiscovery: true }));
        }
        setSaveFeedback('Your profile is now live in Discover.');
      } else {
        await api.togglePublish(false);
        setSaveFeedback(
          'Discovery visibility paused. Active matches and conversations remain intact.',
        );
      }
      await hydrateProfile();
    } catch (err: any) {
      setSaveError(err.message || 'Could not update visibility state.');
    } finally {
      setIsTogglingDiscovery(false);
    }
  };

  const handleOpenPreview = async () => {
    setIsLoadingPreview(true);
    setSaveError(null);
    try {
      const data = await api.getProfilePreview();
      setPreviewData(data);
      setIsPreviewOpen(true);
    } catch (err: any) {
      setSaveError(err.message || 'Could not load public profile preview.');
    } finally {
      setIsLoadingPreview(false);
    }
  };

  const handleRevokeOtherSessions = async () => {
    setIsRevokingOthers(true);
    setSaveFeedback(null);
    setSaveError(null);
    try {
      await api.revokeOtherSessions();
      setSaveFeedback('All other active sessions have been safely signed out.');
      setTimeout(() => setSaveFeedback(null), 4000);
    } catch (err: any) {
      setSaveError(err.message || 'Could not revoke other sessions.');
    } finally {
      setIsRevokingOthers(false);
    }
  };

  const handleDeleteAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isDeletingAccount) return;
    setDeleteError(null);

    if (deleteConfirmPhrase.trim().toUpperCase() !== 'DELETE MY ACCOUNT') {
      setDeleteError('Type DELETE MY ACCOUNT exactly to confirm permanent deletion.');
      return;
    }

    setIsDeletingAccount(true);
    try {
      await api.deleteAccount({
        confirmPhrase: deleteConfirmPhrase.trim(),
        ...(deletePassword ? { password: deletePassword } : {}),
      });
      clearAllQueryCache();
      setIsDeleteModalOpen(false);
      window.location.href = '/login?deleted=1';
    } catch (err: any) {
      setDeleteError(err.message || 'Could not complete account deletion.');
    } finally {
      setIsDeletingAccount(false);
    }
  };

  const handleStartConnectGoogle = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (isConnectingGoogle) return;
    setConnectGoogleError(null);
    const hasPw = user?.hasPassword !== false;
    if (hasPw && !connectGooglePassword) {
      setConnectGoogleError('Enter your current password to confirm connecting Google.');
      return;
    }

    setIsConnectingGoogle(true);
    try {
      const res = await api.startGoogleAuth({
        intent: 'link',
        returnUrl: '/profile?tab=account',
        ...(hasPw ? { currentPassword: connectGooglePassword } : {}),
      });
      window.location.assign(res.authorizationUrl);
    } catch (err: any) {
      setConnectGoogleError(err?.message || 'Unable to begin Google connection.');
      setIsConnectingGoogle(false);
    }
  };

  const handleUnlinkGoogle = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isUnlinkingGoogle) return;
    setUnlinkGoogleError(null);
    if (!unlinkGooglePassword) {
      setUnlinkGoogleError('Enter your current password to disconnect Google.');
      return;
    }
    setIsUnlinkingGoogle(true);
    try {
      const res = await api.unlinkGoogleAccount(unlinkGooglePassword);
      await refreshUser();
      setIsUnlinkGoogleOpen(false);
      setUnlinkGooglePassword('');
      setSaveFeedback(res.message);
      setTimeout(() => setSaveFeedback(null), 4000);
    } catch (err: any) {
      setUnlinkGoogleError(err?.message || 'Could not disconnect Google account.');
    } finally {
      setIsUnlinkingGoogle(false);
    }
  };

  const handleSetAccountPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSettingPassword) return;
    setSetPasswordError(null);
    if (!newAccountPassword || newAccountPassword.length < 8) {
      setSetPasswordError('Password must be at least 8 characters long.');
      return;
    }
    if (newAccountPassword !== confirmNewPassword) {
      setSetPasswordError('Passwords do not match.');
      return;
    }

    setIsSettingPassword(true);
    try {
      const res = await api.setAccountPassword(newAccountPassword);
      await refreshUser();
      setIsSetPasswordOpen(false);
      setNewAccountPassword('');
      setConfirmNewPassword('');
      setSaveFeedback(res.message);
      setTimeout(() => setSaveFeedback(null), 4500);
    } catch (err: any) {
      setSetPasswordError(err?.message || 'Could not configure account password.');
    } finally {
      setIsSettingPassword(false);
    }
  };

  const primaryPhoto = photos.find((p) => p.isPrimary) || photos[0];
  const coarseLocationPreview = [locationCity.trim(), locationState.trim()]
    .filter(Boolean)
    .join(', ');
  const isEffectivelyPaused = isPaused || (isPublished && !preferences.showInDiscovery);
  const canPublishToDiscover = Boolean(
    displayName.trim() &&
      displayName.trim() !== 'Member' &&
      !isPrivateIdentifierLike(displayName.trim()) &&
      photos.length >= 1 &&
      user?.eligibility?.ageStatus === 'approved' &&
      user?.eligibility?.studentStatus === 'approved',
  );

  if (isHydratingProfile) {
    return (
      <div
        data-ui-theme="pixel-signal"
        className="flex-1 bg-[#070B16] text-[#F1F5FB] font-ui ps-container-shell pt-7 pb-24 sm:pt-9 md:pb-12 flex flex-col gap-6"
      >
        <div className="flex items-center gap-4 pb-5 border-b border-[#2B4266]">
          <Skeleton theme="pixel-signal" rounded="control" width="64px" height="64px" />
          <div className="flex flex-col gap-2">
            <Skeleton theme="pixel-signal" rounded="tight" width="140px" height="14px" />
            <Skeleton theme="pixel-signal" rounded="tight" width="240px" height="28px" />
          </div>
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-8 flex flex-col gap-5">
            <Skeleton theme="pixel-signal" rounded="panel" height="220px" />
            <Skeleton theme="pixel-signal" rounded="panel" height="220px" />
          </div>
          <div className="lg:col-span-4">
            <Skeleton theme="pixel-signal" rounded="panel" height="420px" />
          </div>
        </div>
      </div>
    );
  }

  if (hydrateError) {
    return (
      <div
        data-ui-theme="pixel-signal"
        className="flex-1 bg-[#070B16] text-[#F1F5FB] font-ui ps-container-shell py-12"
      >
        <IntervalEmptyComposition
          theme="pixel-signal"
          testId="profile-error-state"
          variant="paused"
          titleTag="h1"
          eyebrow="Service Interrupted"
          title="Could not load your profile"
          description={hydrateError}
          primaryAction={{
            label: 'Retry Loading Profile',
            onClick: () => void hydrateProfile(),
            variant: 'primary',
          }}
        />
      </div>
    );
  }

  const isPublicFocusedTab =
    activeTab === 'overview' ||
    activeTab === 'edit' ||
    activeTab === 'photos' ||
    activeTab === 'visibility';

  return (
    <div
      data-ui-theme="pixel-signal"
      className="flex-1 bg-[#070B16] text-[#F1F5FB] font-ui"
    >
      <div className="ps-container-shell pt-5 pb-24 sm:pt-7 md:pb-12 flex flex-col gap-6">
        {/* Header */}
        <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[#2B4266] pb-5">
          <div className="flex items-center gap-4 min-w-0">
            <div className="relative w-14 h-14 sm:w-16 sm:h-16 rounded-[8px] overflow-hidden bg-[#14213A] border border-[#48699B] flex items-center justify-center shrink-0">
              {primaryPhoto?.photoUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={primaryPhoto.photoUrl}
                  alt={displayName}
                  className="w-full h-full object-cover"
                />
              ) : (
                <span className="text-xl font-semibold text-[#6BB5FF]">
                  {displayName.charAt(0).toUpperCase() || 'M'}
                </span>
              )}
            </div>

            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2 mb-1">
                {user?.eligibility?.ageStatus === 'approved' &&
                  user?.eligibility?.studentStatus === 'approved' && (
                    <Badge theme="pixel-signal" variant="verified" size="sm">
                      Verified
                    </Badge>
                  )}
                <Badge
                  theme="pixel-signal"
                  variant={
                    isPublished && !isEffectivelyPaused
                      ? 'verified'
                      : isEffectivelyPaused
                        ? 'warning'
                        : 'neutral'
                  }
                  size="sm"
                >
                  {isPublished && !isEffectivelyPaused
                    ? 'Live in Discover'
                    : isEffectivelyPaused
                      ? 'Discovery Paused'
                      : 'Private Draft'}
                </Badge>
              </div>
              <h1 className="text-2xl sm:text-[1.85rem] font-semibold text-[#F1F5FB] tracking-[-0.02em] truncate">
                {displayName || 'Member'}
              </h1>
              <p className="text-[13px] sm:text-sm text-[#B6C3D6] mt-0.5 truncate">
                {PROGRAMME_LABELS[programmeFamily] || 'IITM BS Degree'} · {currentTerm}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <Button
              theme="pixel-signal"
              variant="secondary"
              size="sm"
              onClick={() => {
                if (!isLoadingPreview) void handleOpenPreview();
              }}
              aria-disabled={isLoadingPreview || undefined}
              leftIcon={<CompassIcon size={15} />}
              data-testid="open-peer-preview-btn"
            >
              {isLoadingPreview ? 'Loading...' : 'Peer Preview'}
            </Button>

            {isPublished && !isEffectivelyPaused ? (
              <Button
                theme="pixel-signal"
                variant="secondary"
                size="sm"
                onClick={() => handleTogglePublish(false)}
                disabled={isTogglingDiscovery}
                data-testid="header-pause-discovery-btn"
                className="!border-[#E6BC69]/55 !text-[#E6BC69] hover:!bg-[#2E2412]"
              >
                {isTogglingDiscovery ? 'Pausing...' : 'Pause Discovery'}
              </Button>
            ) : (
              <Button
                theme="pixel-signal"
                variant="primary"
                size="sm"
                onClick={() => handleTogglePublish(true)}
                disabled={isTogglingDiscovery || !canPublishToDiscover}
                data-testid="header-publish-discovery-btn"
              >
                {isTogglingDiscovery ? 'Publishing...' : 'Publish to Discover'}
              </Button>
            )}
          </div>
        </header>

        {/* Section Tabs */}
        <Tabs
          theme="pixel-signal"
          mobileWrap
          ariaLabel="Profile and account sections"
          activeTab={activeTab}
          onChange={(id) => {
            setActiveTab(id as ProfileTab);
            setSaveError(null);
            setSaveFeedback(null);
          }}
          tabs={[
            { id: 'overview', label: 'Overview' },
            { id: 'edit', label: 'Edit Profile' },
            { id: 'photos', label: 'Photos', badge: photos.length },
            { id: 'preferences', label: 'Preferences' },
            { id: 'visibility', label: 'Visibility' },
            { id: 'account', label: 'Account' },
          ]}
        />

        {/* Global Feedback Banners */}
        {saveFeedback && (
          <div
            role="status"
            data-testid="profile-global-feedback"
            className="px-4 py-3 rounded-[8px] bg-[#132B24] border border-[#77C5A1]/45 text-[#77C5A1] text-sm flex items-center gap-2.5"
          >
            <CheckIcon size={17} className="shrink-0" aria-hidden="true" />
            <span>{saveFeedback}</span>
          </div>
        )}
        {saveError && (
          <div
            role="alert"
            data-testid="profile-global-error"
            className="px-4 py-3 rounded-[8px] bg-[#34161D] border border-[#F07878]/45 text-[#F07878] text-sm flex items-center gap-2.5"
          >
            <XIcon size={17} className="shrink-0" aria-hidden="true" />
            <span>{saveError}</span>
          </div>
        )}

        {/* 12-Column Responsive Workspace */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Active Workspace Column */}
          <div className="lg:col-span-8 flex flex-col gap-6 min-w-0">
            {activeTab === 'overview' && (
              <ProfileOverviewSection
                completionReport={completionReport}
                isPublished={isPublished}
                isPaused={isEffectivelyPaused}
                programmeFamily={programmeFamily}
                onEditPublicCard={() => setActiveTab('edit')}
              />
            )}

            {activeTab === 'edit' && (
              <ProfileEditorSection
                displayName={displayName}
                programmeFamily={programmeFamily}
                currentTerm={currentTerm}
                locationCity={locationCity}
                locationState={locationState}
                ageDisplayMode={ageDisplayMode}
                intention={intention}
                bio={bio}
                selectedInterests={selectedInterests}
                catalogInterests={catalogInterests}
                promptAnswers={promptAnswers}
                catalogPrompts={catalogPrompts}
                isProfileDirty={isProfileDirty}
                isSaving={isSaving}
                saveError={saveError}
                saveFeedback={saveFeedback}
                saveActionBarRef={saveActionBarRef}
                onChangeDisplayName={(val) => {
                  setDisplayName(val);
                  setIsProfileDirty(true);
                }}
                onChangeTerm={(val) => {
                  setCurrentTerm(val);
                  setIsProfileDirty(true);
                }}
                onChangeCity={(val) => {
                  setLocationCity(val);
                  setIsProfileDirty(true);
                }}
                onChangeState={(val) => {
                  setLocationState(val);
                  setIsProfileDirty(true);
                }}
                onChangeAgeDisplayMode={(mode) => {
                  setAgeDisplayMode(mode);
                  setIsProfileDirty(true);
                }}
                onChangeIntention={(val) => {
                  setIntention(val);
                  setIsProfileDirty(true);
                }}
                onChangeBio={(val) => {
                  setBio(val);
                  setIsProfileDirty(true);
                }}
                onToggleInterest={toggleInterest}
                onAddPrompt={(promptObj) => {
                  if (!promptAnswers.some((pa) => pa.promptId === promptObj.id)) {
                    setPromptAnswers((prev) => [
                      ...prev,
                      {
                        promptId: promptObj.id,
                        promptText: promptObj.promptText,
                        answerText: '',
                      },
                    ]);
                    setIsProfileDirty(true);
                  }
                }}
                onChangePromptAnswer={(idx, val) => {
                  setPromptAnswers((prev) =>
                    prev.map((pa, i) => (i === idx ? { ...pa, answerText: val } : pa)),
                  );
                  setIsProfileDirty(true);
                }}
                onRemovePrompt={(idx) => {
                  setPromptAnswers((prev) => prev.filter((_, i) => i !== idx));
                  setIsProfileDirty(true);
                }}
                onSubmit={handleSaveProfile}
                onOpenPreview={handleOpenPreview}
              />
            )}

            {activeTab === 'photos' && (
              <PhotoManagerSection
                photos={photos}
                supportedImageMimes={supportedImageMimes}
                isUploadingPhoto={isUploadingPhoto}
                uploadProgress={uploadProgress}
                failedUploadFile={failedUploadFile}
                onUploadFileChange={handlePhotoUpload}
                onRetryFailedUpload={() => {
                  if (failedUploadFile) {
                    void performPhotoUpload(failedUploadFile.file);
                  }
                }}
                onDismissFailedUpload={() => {
                  setFailedUploadFile(null);
                  setSaveError(null);
                }}
                onSetPrimaryPhoto={(photoId) => void handleSetPrimaryPhoto(photoId)}
                onMovePhoto={(index, dir) => void handleMovePhoto(index, dir)}
                onRequestRemovePhoto={(photo) => setPhotoToDelete(photo)}
              />
            )}

            {activeTab === 'preferences' && (
              <PreferencesSection
                preferences={preferences}
                isSaving={isSaving}
                onChangeMinAge={(minAge) =>
                  setPreferences((prev) => ({ ...prev, minAge }))
                }
                onChangeMaxAge={(maxAge) =>
                  setPreferences((prev) => ({ ...prev, maxAge }))
                }
                onToggleProgramme={(code) =>
                  setPreferences((prev) => {
                    const exists = prev.allowedProgrammes.includes(code);
                    const next = exists
                      ? prev.allowedProgrammes.filter((c) => c !== code)
                      : [...prev.allowedProgrammes, code];
                    return { ...prev, allowedProgrammes: next };
                  })
                }
                onToggleInterestedIn={(gender) =>
                  setPreferences((prev) => {
                    const current = prev.interestedIn || [];
                    const exists = current.includes(gender);
                    const next = exists
                      ? current.filter((g) => g !== gender)
                      : [...current, gender];
                    return { ...prev, interestedIn: next };
                  })
                }
                onSelectEveryone={() =>
                  setPreferences((prev) => ({
                    ...prev,
                    interestedIn: ['WOMAN', 'MAN', 'NON_BINARY'],
                  }))
                }
                onToggleShowInDiscovery={(checked) =>
                  setPreferences((prev) => ({ ...prev, showInDiscovery: checked }))
                }
                onSubmit={handleSavePreferences}
              />
            )}

            {activeTab === 'visibility' && (
              <VisibilitySection
                isPublished={isPublished}
                isPaused={isEffectivelyPaused}
                photosCount={photos.length}
                canPublish={canPublishToDiscover}
                isTogglingDiscovery={isTogglingDiscovery}
                onTogglePublish={(next) => void handleTogglePublish(next)}
                onOpenPreview={() => void handleOpenPreview()}
              />
            )}

            {activeTab === 'account' && (
              <AccountSecuritySection
                accountEmail={user?.email}
                programmeFamily={programmeFamily}
                admissionYear={user?.eligibility?.admissionYear ?? null}
                entryTerm={user?.eligibility?.entryTerm ?? null}
                dobSource={user?.eligibility?.dobSource ?? null}
                credentialSource={user?.eligibility?.credentialSource ?? null}
                isRevokingOthers={isRevokingOthers}
                hasPassword={user?.hasPassword !== false}
                googleEnabled={googleEnabled}
                googleLinked={Boolean(user?.authMethods?.googleLinked)}
                googleEmailMasked={user?.authMethods?.googleEmailMasked || null}
                onRevokeOtherSessions={() => void handleRevokeOtherSessions()}
                onOpenConnectGoogle={() => {
                  setConnectGoogleError(null);
                  setConnectGooglePassword('');
                  setIsConnectGoogleOpen(true);
                }}
                onOpenUnlinkGoogle={() => {
                  setUnlinkGoogleError(null);
                  setUnlinkGooglePassword('');
                  setIsUnlinkGoogleOpen(true);
                }}
                onOpenSetPassword={() => {
                  setSetPasswordError(null);
                  setNewAccountPassword('');
                  setConfirmNewPassword('');
                  setIsSetPasswordOpen(true);
                }}
                onSignOut={() => void logout()}
                onOpenDeleteAccount={() => {
                  setDeleteError(null);
                  setDeletePassword('');
                  setDeleteConfirmPhrase('');
                  setIsDeleteModalOpen(true);
                }}
              />
            )}
          </div>

          {/* Right Sticky Context Rail (4 Cols Desktop): Public Preview for Public Tabs, Privacy Boundary for Private/Confidential Tabs */}
          <aside className="lg:col-span-4 lg:sticky lg:top-[84px] flex flex-col gap-5">
            {isPublicFocusedTab ? (
              <LiveDiscoverPreviewCard
                displayName={displayName}
                programmeFamily={programmeFamily}
                currentTerm={currentTerm}
                coarseLocationPreview={coarseLocationPreview}
                ageDisplayMode={ageDisplayMode}
                bio={bio}
                selectedInterests={selectedInterests}
                primaryPhoto={primaryPhoto}
              />
            ) : (
              <div
                data-testid="private-scope-rail-card"
                className="rounded-[12px] border border-[#2B4266] bg-[#0D172A] p-5 flex flex-col gap-3.5"
              >
                <div className="flex items-center gap-2 text-[#6BB5FF]">
                  <LockIcon size={15} aria-hidden="true" />
                  <span className="text-[11px] font-mono uppercase tracking-[0.1em]">
                    {activeTab === 'preferences'
                      ? 'Private Matching Scope'
                      : 'Confidential Account Scope'}
                  </span>
                </div>
                <p className="text-sm font-semibold text-[#F1F5FB]">
                  {activeTab === 'preferences'
                    ? 'Never shown on your public card'
                    : 'Isolated from discovery & peer APIs'}
                </p>
                <p className="text-xs text-[#B6C3D6] leading-relaxed">
                  {activeTab === 'preferences'
                    ? 'Your age range and programme preferences are evaluated server-side to compute reciprocal discovery compatibility. Other members cannot see or infer your filter bounds.'
                    : 'Your email address, birth date, roll number, and verification documents never appear in Peer Preview, Discover cards, Likes, Matches, or Chats.'}
                </p>
                <Button
                  theme="pixel-signal"
                  variant="secondary"
                  size="sm"
                  onClick={handleOpenPreview}
                  className="w-full"
                >
                  Inspect Public Peer Preview
                </Button>
              </div>
            )}
          </aside>
        </div>
      </div>

      {/* Dialogs */}
      <PeerPreviewDialog
        isOpen={isPreviewOpen}
        previewData={previewData}
        onClose={() => setIsPreviewOpen(false)}
      />

      <DeletePhotoDialog
        photo={photoToDelete}
        totalPhotos={photos.length}
        isPublished={isPublished && !isEffectivelyPaused}
        isDeleting={isDeletingPhoto}
        onCancel={() => setPhotoToDelete(null)}
        onConfirm={() => void handleConfirmRemovePhoto()}
      />

      <DeleteAccountDialog
        isOpen={isDeleteModalOpen}
        hasPassword={user?.hasPassword !== false}
        deletePassword={deletePassword}
        deleteConfirmPhrase={deleteConfirmPhrase}
        deleteError={deleteError}
        isDeletingAccount={isDeletingAccount}
        onClose={() => setIsDeleteModalOpen(false)}
        onChangePassword={setDeletePassword}
        onChangePhrase={setDeleteConfirmPhrase}
        onSubmit={handleDeleteAccount}
      />

      <ConnectGoogleDialog
        isOpen={isConnectGoogleOpen}
        hasPassword={user?.hasPassword !== false}
        currentPassword={connectGooglePassword}
        error={connectGoogleError}
        isSubmitting={isConnectingGoogle}
        onClose={() => setIsConnectGoogleOpen(false)}
        onChangePassword={setConnectGooglePassword}
        onSubmit={(e) => void handleStartConnectGoogle(e)}
      />

      <UnlinkGoogleDialog
        isOpen={isUnlinkGoogleOpen}
        googleEmailMasked={user?.authMethods?.googleEmailMasked || null}
        currentPassword={unlinkGooglePassword}
        error={unlinkGoogleError}
        isSubmitting={isUnlinkingGoogle}
        onClose={() => setIsUnlinkGoogleOpen(false)}
        onChangePassword={setUnlinkGooglePassword}
        onSubmit={(e) => void handleUnlinkGoogle(e)}
      />

      <SetAccountPasswordDialog
        isOpen={isSetPasswordOpen}
        newPassword={newAccountPassword}
        confirmPassword={confirmNewPassword}
        error={setPasswordError}
        isSubmitting={isSettingPassword}
        onClose={() => setIsSetPasswordOpen(false)}
        onChangeNewPassword={setNewAccountPassword}
        onChangeConfirmPassword={setConfirmNewPassword}
        onSubmit={(e) => void handleSetAccountPassword(e)}
      />

      <PhotoCropModal
        file={pendingCropFile}
        onCancel={() => setPendingCropFile(null)}
        onConfirm={(croppedFile) => {
          setPendingCropFile(null);
          void performPhotoUpload(croppedFile);
        }}
      />
    </div>
  );
}
