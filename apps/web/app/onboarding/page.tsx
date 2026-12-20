'use client';

import React, { Suspense, useCallback, useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  calculateAgeYears,
  isApprovedIitmBsEmail,
  isPrivateIdentifierLike,
  normalizeInstitutionalEmail,
  parseIitmInstitutionalEmail,
} from '@saymyname/validation';
import { resolveGoogleOAuthErrorMessage } from '../../lib/google-auth-helpers';
import { AccountLifecycleState, ProgrammeFamily } from '@saymyname/contracts';
import {
  IdentityRecognitionCard,
  OnboardingAlert,
  OnboardingProgress,
  StepAccountForm,
  StepAgeForm,
  StepEmailOtpForm,
  StepProfileSetup,
  StepStudentTrackForm,
  StepVerificationReview,
  type ProfileSubStep,
} from '../../components/onboarding';
import { LoginCanvas } from '../../components/auth';
import { PixelSignalField } from '../../components/pixel-signal/PixelSignalField';
import { PixelSignalMark } from '../../components/pixel-signal/PixelSignalMark';
import { PhotoCropModal } from '../../components/ui/PhotoCropModal';
import { api, type VerificationCaseSummary } from '../../lib/api';
import { useAuth } from '../../lib/auth-context';
import {
  INTENTION_OPTIONS,
  PROGRAMME_OPTIONS,
  resolveOnboardingStepIndex,
  resolveSmartGoogleStepIndex,
  validateOtpInput,
  validateRegisterInputs,
  type GenderIdentity,
  type OnboardingViewStage,
  type PathwayCode,
  type StudentEvidenceDocType,
} from '../../lib/onboarding-helpers';
import { appendSafeReturnUrl, resolveSafeReturnUrl } from '../../lib/return-path';

function OnboardingContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { user, lifecycleState, isLoading: authLoading, refreshUser } = useAuth();
  const rawReturn = searchParams.get('returnUrl');
  const loginHref = appendSafeReturnUrl('/login', rawReturn);

  const [view, setView] = useState<OnboardingViewStage>('register');
  const [error, setError] = useState<string | null>(() => {
    const msg = resolveGoogleOAuthErrorMessage(searchParams.get('oauth_error'));
    return msg || null;
  });
  const [notice, setNotice] = useState<string | null>(() =>
    searchParams.get('from') === 'signin'
      ? 'This Google account is not yet linked to a SayMyName account. Enter your IITM BS email below to register, or Sign In with your institutional email and password to connect Google in Account Security.'
      : null,
  );
  const [busy, setBusy] = useState(false);
  const [googleEnabled, setGoogleEnabled] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [googleSignupActive, setGoogleSignupActive] = useState(false);
  const [googleEmailHint, setGoogleEmailHint] = useState<string | null>(null);
  const [emailFormExpanded, setEmailFormExpanded] = useState(false);

  // Step 1 & 2: Register + OTP
  const [email, setEmail] = useState(searchParams.get('email') || '');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [regDisplayName, setRegDisplayName] = useState('');
  const [otp, setOtp] = useState('');
  const [cooldownSec, setCooldownSec] = useState(0);
  const [devOtpHint, setDevOtpHint] = useState<string | null>(null);

  // Step 3: Age screen
  const [dob, setDob] = useState('');

  // Step 4: Student enrolment case (non-gov-ID optional proof)
  const [programmeFamily, setProgrammeFamily] = useState<string>(
    ProgrammeFamily.DATA_SCIENCE_APPLICATIONS,
  );
  const [pathwayCode, setPathwayCode] = useState<PathwayCode>('foundation');
  const [evidenceType, setEvidenceType] = useState<StudentEvidenceDocType>('none');
  const [evidenceFile, setEvidenceFile] = useState<File | null>(null);
  const [cases, setCases] = useState<VerificationCaseSummary[]>([]);

  // Step 5: Profile Setup & R2 Portrait Upload
  const [profileStep, setProfileStep] = useState<ProfileSubStep>('basics');
  const [displayName, setDisplayName] = useState('');
  const [termOrYear, setTermOrYear] = useState('Foundation Level');
  const [locationCity, setLocationCity] = useState('');
  const [locationState, setLocationState] = useState('');
  const [intention, setIntention] = useState(INTENTION_OPTIONS[0]);
  const [gender, setGender] = useState<GenderIdentity | null>(null);
  const [showGenderOnProfile, setShowGenderOnProfile] = useState<boolean>(true);
  const [interestedIn, setInterestedIn] = useState<GenderIdentity[]>([]);
  const [bio, setBio] = useState('');
  const [selectedInterests, setSelectedInterests] = useState<string[]>([]);
  const [catalogInterests, setCatalogInterests] = useState<
    Array<{ id: string; name: string }>
  >([]);
  const [catalogPrompts, setCatalogPrompts] = useState<
    Array<{ id: string; promptText: string }>
  >([]);
  const [selectedPromptId, setSelectedPromptId] = useState('');
  const [promptAnswer, setPromptAnswer] = useState('');
  const [photos, setPhotos] = useState<
    Array<{ id: string; photoUrl: string | null; isPrimary: boolean }>
  >([]);
  const [supportedImageMimes, setSupportedImageMimes] = useState<string[]>([
    'image/jpeg',
    'image/png',
    'image/webp',
    'image/heic',
  ]);
  const [isUploadingPhoto, setIsUploadingPhoto] = useState(false);
  const [consentAccepted, setConsentAccepted] = useState(false);

  // Cooldown timer for OTP resend
  useEffect(() => {
    if (cooldownSec <= 0) return;
    const t = setTimeout(() => setCooldownSec((c) => Math.max(0, c - 1)), 1000);
    return () => clearTimeout(t);
  }, [cooldownSec]);

  // Google OAuth availability & pending Google signup reservation hydration
  useEffect(() => {
    if (authLoading || lifecycleState !== AccountLifecycleState.UNAUTHENTICATED) return;
    let cancelled = false;

    if (typeof api.getGoogleAuthStatus === 'function') {
      api
        .getGoogleAuthStatus()
        .then((res) => {
          if (!cancelled && res?.enabled) setGoogleEnabled(true);
        })
        .catch(() => null);
    }

    if (typeof api.getGoogleSignupStatus === 'function') {
      api
        .getGoogleSignupStatus()
        .then((status) => {
          if (cancelled) return;
          if (status?.active) {
            setGoogleSignupActive(true);
            setGoogleEmailHint(status.emailHint || null);
          } else if (searchParams.get('google') === '1') {
            setError(
              'Your Google onboarding session expired or could not be confirmed. Continue with Google again or register using your institutional email and password.',
            );
          }
        })
        .catch(() => null);
    }

    return () => {
      cancelled = true;
    };
  }, [authLoading, lifecycleState, searchParams]);

  const loadVerificationAndDraft = useCallback(async () => {
    try {
      const [caseList, catalog, profile] = await Promise.all([
        api.getVerificationCases().catch(() => []),
        api
          .getProfileCatalog()
          .catch(() => ({ interests: [], prompts: [], supportedImageMimes: undefined })),
        api.getProfile().catch(() => null),
      ]);
      setCases(caseList);
      setCatalogInterests(catalog.interests || []);
      setCatalogPrompts(catalog.prompts || []);
      if (Array.isArray(catalog.supportedImageMimes) && catalog.supportedImageMimes.length > 0) {
        setSupportedImageMimes(catalog.supportedImageMimes);
      }
      if (catalog.prompts?.[0]) {
        setSelectedPromptId((prev) => prev || catalog.prompts[0].id);
      }
      if (profile) {
        if (profile.displayName && profile.displayName !== 'Member') {
          setDisplayName(profile.displayName);
        }
        if (profile.termOrYear) setTermOrYear(profile.termOrYear);
        if (profile.locationCity) setLocationCity(profile.locationCity);
        if (profile.locationState) setLocationState(profile.locationState);
        if (profile.intention) setIntention(profile.intention);
        if (profile.bio) setBio(profile.bio);
        if (Array.isArray(profile.interests)) {
          setSelectedInterests(profile.interests.map((i) => i.interest.name));
        }
        if (Array.isArray(profile.promptAnswers) && profile.promptAnswers[0]) {
          setSelectedPromptId(profile.promptAnswers[0].promptId || '');
          setPromptAnswer(profile.promptAnswers[0].answerText || '');
        }
        setPhotos(profile.photos || []);
        setConsentAccepted(Boolean(profile.consentAcceptedAt));
      }
    } catch {
      // Initial draft hydration is best-effort
    }
  }, []);

  // Sync server-detected programmeFamily cleanly from institutional eligibility
  useEffect(() => {
    if (user?.eligibility?.programmeFamily) {
      setProgrammeFamily(user.eligibility.programmeFamily);
    }
  }, [user?.eligibility?.programmeFamily]);

  // Authoritative backend lifecycleState synchronization
  useEffect(() => {
    if (authLoading) return;
    const requestedStage = searchParams.get('stage');

    if (lifecycleState === AccountLifecycleState.ACTIVE_MEMBER) {
      const target = searchParams.get('returnUrl');
      const destination =
        target && target !== '/' ? resolveSafeReturnUrl(target, '/discover') : '/discover';
      if (typeof window !== 'undefined') {
        window.location.replace(destination);
      } else {
        router.replace(destination);
      }
      return;
    }

    if (lifecycleState === AccountLifecycleState.SUSPENDED) {
      setView('suspended');
      return;
    }

    if (lifecycleState === AccountLifecycleState.UNAUTHENTICATED) {
      if (requestedStage === 'otp' && email) {
        setView('otp');
      } else {
        setView((prev) => (prev === 'otp' ? 'otp' : 'register'));
      }
      return;
    }

    if (lifecycleState === AccountLifecycleState.EMAIL_PENDING) {
      setView('otp');
      return;
    }

    loadVerificationAndDraft();

    if (lifecycleState === AccountLifecycleState.AGE_VERIFICATION) {
      setView('age');
    } else if (lifecycleState === AccountLifecycleState.STUDENT_VERIFICATION) {
      setView('student');
    } else if (
      lifecycleState === AccountLifecycleState.VERIFICATION_PENDING ||
      lifecycleState === AccountLifecycleState.VERIFICATION_NEEDS_INFORMATION ||
      lifecycleState === AccountLifecycleState.VERIFICATION_REJECTED
    ) {
      setView('review');
    } else if (lifecycleState === AccountLifecycleState.PROFILE_INCOMPLETE) {
      setView('profile');
    }
  }, [authLoading, lifecycleState, router, searchParams, email, loadVerificationAndDraft]);

  const handleGoogleContinue = async () => {
    setError(null);
    setNotice(null);
    setGoogleLoading(true);
    try {
      const res = await api.startGoogleAuth({
        intent: 'signup',
        ...(rawReturn ? { returnUrl: rawReturn } : {}),
      });
      window.location.assign(res.authorizationUrl);
    } catch (err: unknown) {
      setError(
        err instanceof Error
          ? err.message
          : 'Google signup is unavailable right now. Continue with your IITM BS email and password.',
      );
      setGoogleLoading(false);
    }
  };

  const handleCancelGoogleSignup = async () => {
    setError(null);
    setNotice(null);
    await api.cancelGoogleSignup().catch(() => null);
    setGoogleSignupActive(false);
    setGoogleEmailHint(null);
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);

    if (googleSignupActive) {
      const normalizedEmail = normalizeInstitutionalEmail(email || '');
      if (!isApprovedIitmBsEmail(normalizedEmail)) {
        setError(
          'Phase 1 accepts approved IIT Madras BS study domains (@study.iitm.ac.in, @ds/es/ae/mg.study.iitm.ac.in) only.',
        );
        return;
      }
      if (regDisplayName.trim() && isPrivateIdentifierLike(regDisplayName)) {
        setError('Display name cannot be an email address or student roll number.');
        return;
      }

      setBusy(true);
      try {
        const res = await api.completeGoogleSignup({
          email: normalizedEmail,
          ...(regDisplayName.trim() ? { displayName: regDisplayName.trim() } : {}),
        });
        setGoogleSignupActive(false);
        setGoogleEmailHint(null);
        setEmail(normalizedEmail);
        setCooldownSec(res.cooldownSeconds || 60);
        setDevOtpHint(res.devOtp || null);
        setNotice(res.message);
        setView('otp');
      } catch (err: unknown) {
        if ((err as { code?: string } | null)?.code === 'OAUTH_STATE_INVALID') {
          setGoogleSignupActive(false);
          setGoogleEmailHint(null);
        }
        setError(err instanceof Error ? err.message : 'Could not complete Google registration.');
      } finally {
        setBusy(false);
      }
      return;
    }

    const validation = validateRegisterInputs(email, password, confirmPassword);
    if (!validation.valid || !validation.normalizedEmail) {
      setError(validation.error || 'Verify your account details.');
      return;
    }
    if (regDisplayName.trim() && isPrivateIdentifierLike(regDisplayName)) {
      setError('Display name cannot be an email address or student roll number.');
      return;
    }

    setBusy(true);
    try {
      const res = await api.register({
        email: validation.normalizedEmail,
        password,
        ...(regDisplayName.trim() ? { displayName: regDisplayName.trim() } : {}),
      });
      setEmail(validation.normalizedEmail);
      setCooldownSec(res.cooldownSeconds || 60);
      setDevOtpHint(res.devOtp || null);
      setNotice(res.message);
      setView('otp');
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Registration failed.');
    } finally {
      setBusy(false);
    }
  };

  const handleResendOtp = async () => {
    if (cooldownSec > 0) return;
    setError(null);
    setBusy(true);
    try {
      const res = await api.resendOtp(normalizeInstitutionalEmail(email));
      setCooldownSec(res.cooldownSeconds || 60);
      setDevOtpHint(res.devOtp || null);
      setNotice(res.message);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Could not resend code yet.');
    } finally {
      setBusy(false);
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);

    const otpCheck = validateOtpInput(otp);
    if (!otpCheck.valid) {
      setError(otpCheck.error || 'Enter a valid 6-digit code.');
      return;
    }

    setBusy(true);
    try {
      await api.verifyOtp({
        email: normalizeInstitutionalEmail(email),
        otp: otpCheck.cleaned,
      });
      setOtp('');
      setDevOtpHint(null);
      await refreshUser();
      setNotice('Email ownership confirmed. Proceed to the 18+ age check.');
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Verification code invalid or expired.');
    } finally {
      setBusy(false);
    }
  };

  const handleRetryGoogleBirthday = async () => {
    setError(null);
    setNotice(null);
    setGoogleLoading(true);
    try {
      const res = await api.startGoogleAuth({
        intent: 'birthday_retry',
        returnUrl: '/onboarding',
      });
      window.location.assign(res.authorizationUrl);
    } catch (err: unknown) {
      setError(
        err instanceof Error
          ? err.message
          : 'Could not connect to Google right now. Enter your date of birth below to continue.',
      );
      setGoogleLoading(false);
    }
  };

  const handleAgeSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);

    const calc = calculateAgeYears(dob);
    if (calc === null) {
      setError('Enter a valid calendar date of birth in YYYY-MM-DD format.');
      return;
    }

    setBusy(true);
    try {
      const res = await api.verifyAge({ dateOfBirth: dob });
      setNotice(res.message);
      await refreshUser();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Unable to verify age eligibility.');
      await refreshUser();
    } finally {
      setBusy(false);
    }
  };

  const handleStudentSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);
    setBusy(true);

    try {
      let evidenceObjectKey: string | undefined;
      let evidenceMimeType: string | undefined;
      let evidenceSizeBytes: number | undefined;

      if (evidenceType !== 'none' && evidenceFile) {
        const presign = await api.presignVerificationEvidence({
          evidenceType,
          mimeType: evidenceFile.type || 'application/pdf',
          fileSizeBytes: evidenceFile.size,
        });
        if (presign.uploadUrl) {
          await api.uploadToPresignedUrl(presign.uploadUrl, evidenceFile);
        }
        evidenceObjectKey = presign.s3Key;
        evidenceMimeType = evidenceFile.type;
        evidenceSizeBytes = evidenceFile.size;
      }

      const res = await api.verifyStudent({
        programmeFamily: lockedProgrammeFamily || programmeFamily,
        pathwayCode,
        ...(evidenceObjectKey
          ? {
              evidenceObjectKey,
              evidenceType,
              evidenceMimeType,
              evidenceSizeBytes,
            }
          : {}),
      });
      setNotice(res.message);
      await refreshUser();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Unable to submit student verification case.');
    } finally {
      setBusy(false);
    }
  };

  const handleSaveProfileDraft = async (nextStep?: ProfileSubStep, silent = false) => {
    setError(null);
    if (!silent) setNotice(null);

    if (displayName.trim() && isPrivateIdentifierLike(displayName)) {
      setError(
        'Public display name cannot contain roll numbers, email addresses, or account IDs.',
      );
      return false;
    }

    setBusy(true);
    try {
      await api.updateProfile({
        ...(displayName.trim() ? { displayName: displayName.trim() } : {}),
        bio: bio.trim(),
        termOrYear: termOrYear.trim(),
        locationCity: locationCity.trim(),
        locationState: locationState.trim(),
        intention,
        ...(gender ? { gender, showGenderOnProfile } : {}),
        interests: selectedInterests,
        promptAnswers:
          selectedPromptId && promptAnswer.trim()
            ? [{ promptId: selectedPromptId, answerText: promptAnswer.trim() }]
            : [],
      });
      if (interestedIn.length > 0) {
        await api.updatePreferences({ interestedIn });
      }
      if (!silent) {
        setNotice('Profile draft saved safely.');
      }
      await loadVerificationAndDraft();
      if (nextStep) {
        setProfileStep(nextStep);
      }
      return true;
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Unable to save draft.');
      return false;
    } finally {
      setBusy(false);
    }
  };

  const [pendingCropFile, setPendingCropFile] = useState<File | null>(null);

  const performPhotoUpload = async (file: File) => {
    setIsUploadingPhoto(true);
    try {
      const presign = await api.presignPhoto({
        filename: file.name,
        mimeType: file.type,
        fileSizeBytes: file.size,
      });

      if (presign.uploadUrl) {
        await api.uploadToPresignedUrl(presign.uploadUrl, file);
      }

      await api.addPhoto({
        s3Key: presign.s3Key,
        mimeType: file.type,
        isPrimary: photos.length === 0,
      });
      await loadVerificationAndDraft();
      setNotice('Portrait uploaded securely to private R2 storage.');
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Portrait upload failed.');
    } finally {
      setIsUploadingPhoto(false);
    }
  };

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(null);
    setNotice(null);

    const mime = file.type.toLowerCase();
    if (!supportedImageMimes.includes(mime)) {
      const labels = supportedImageMimes
        .map((m) => m.replace('image/', '').toUpperCase())
        .join(', ');
      setError(`Select a supported portrait photo (${labels}).`);
      e.target.value = '';
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      setError('Portrait file size must not exceed 10 MB.');
      e.target.value = '';
      return;
    }

    e.target.value = '';
    // Open interactive 4:5 crop & zoom modal for browser-decodable formats
    if (mime === 'image/heic' || mime === 'image/heif') {
      await performPhotoUpload(file);
      return;
    }
    setPendingCropFile(file);
  };

  const handleRemovePhoto = async (photoId: string) => {
    setError(null);
    setBusy(true);
    try {
      await api.removePhoto(photoId);
      await loadVerificationAndDraft();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Unable to remove photo.');
    } finally {
      setBusy(false);
    }
  };

  const handlePublish = async () => {
    setError(null);
    setNotice(null);

    const saved = await handleSaveProfileDraft(undefined, true);
    if (!saved) return;

    setBusy(true);
    try {
      await api.publishProfile({
        isPublished: true,
        acceptGuidelinesConsent: consentAccepted,
      });
      await refreshUser();
      if (typeof window !== 'undefined') {
        window.location.replace('/discover');
      } else {
        router.replace('/discover');
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Unable to publish profile yet.');
    } finally {
      setBusy(false);
    }
  };

  const toggleInterest = (name: string) => {
    setSelectedInterests((prev) =>
      prev.includes(name)
        ? prev.filter((x) => x !== name)
        : prev.length < 5
          ? [...prev, name]
          : prev,
    );
  };

  if (authLoading) {
    return (
      <div className="flex-1 min-h-full bg-[#070B16] flex items-center justify-center p-6 text-[13px] text-[#8797B0]">
        Checking account verification state...
      </div>
    );
  }

  if (lifecycleState === AccountLifecycleState.ACTIVE_MEMBER) {
    return (
      <div className="flex-1 min-h-full bg-[#070B16] flex flex-col items-center justify-center gap-3 p-6 text-[13px] text-[#8797B0]">
        <p>Opening Discover...</p>
        <a
          href="/discover"
          className="text-[#8CE7FF] hover:text-[#F1F5FB] underline ps-focus-ring rounded-[4px]"
        >
          Go to Discover
        </a>
      </div>
    );
  }

  if (lifecycleState !== AccountLifecycleState.UNAUTHENTICATED && view === 'register') {
    return (
      <div className="flex-1 min-h-full bg-[#070B16] flex items-center justify-center p-6 text-[13px] text-[#8797B0]">
        Loading your verification step...
      </div>
    );
  }

  const isSmartGoogleFlow = Boolean(
    user?.authMethods?.googleLinked ||
      user?.eligibility?.credentialSource === 'IITM_ISSUED_STUDENT_EMAIL',
  );
  const activeStepIdx = isSmartGoogleFlow
    ? resolveSmartGoogleStepIndex(view)
    : resolveOnboardingStepIndex(view);
  const needsInfo = lifecycleState === AccountLifecycleState.VERIFICATION_NEEDS_INFORMATION;
  const dobPerm = user?.eligibility?.dobPermissionStatus || null;
  const googleBirthdayFallbackMessage =
    isSmartGoogleFlow &&
    user?.eligibility?.ageStatus === 'not_started' &&
    dobPerm &&
    dobPerm !== 'granted'
      ? "We couldn't retrieve a complete birthday from your Google profile. Please enter your date of birth to continue."
      : null;
  const canRetryGoogleBirthday = Boolean(
    isSmartGoogleFlow &&
      user?.authMethods?.googleLinked &&
      user?.eligibility?.ageStatus === 'not_started' &&
      dobPerm !== 'denied',
  );
  const parsedUserEmail = user?.email ? parseIitmInstitutionalEmail(user.email) : null;
  const lockedProgrammeFamily = parsedUserEmail?.programmeFamily || null;
  const lockedEmailDomain = user?.email?.split('@')[1]?.toLowerCase() || null;
  const programmeLabel =
    PROGRAMME_OPTIONS.find((opt) => opt.value === (lockedProgrammeFamily || programmeFamily))
      ?.label || 'IITM BS Programme';

  const isUnifiedSignupCanvas =
    lifecycleState === AccountLifecycleState.UNAUTHENTICATED &&
    view === 'register' &&
    !googleSignupActive;

  if (isUnifiedSignupCanvas) {
    return (
      <LoginCanvas>
        <StepAccountForm
          email={email}
          password={password}
          confirmPassword={confirmPassword}
          displayName={regDisplayName}
          error={error}
          notice={notice}
          loading={busy}
          loginHref={loginHref}
          googleEnabled={googleEnabled}
          googleLoading={googleLoading}
          googleSignupActive={googleSignupActive}
          googleEmailHint={googleEmailHint}
          emailFormExpanded={emailFormExpanded}
          onToggleEmailForm={setEmailFormExpanded}
          onEmailChange={setEmail}
          onPasswordChange={setPassword}
          onConfirmPasswordChange={setConfirmPassword}
          onDisplayNameChange={setRegDisplayName}
          onGoogleContinue={handleGoogleContinue}
          onCancelGoogleSignup={() => void handleCancelGoogleSignup()}
          onSubmit={handleRegister}
        />
      </LoginCanvas>
    );
  }

  return (
    <div className="relative flex-1 min-h-full bg-[#070B16] text-[#F1F5FB] overflow-x-clip">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 overflow-hidden opacity-60"
      >
        <PixelSignalField
          variant="ambient"
          intensity="low"
          pixelScale="medium"
          pinkAccent="none"
        />
      </div>

      <div className="relative z-10 mx-auto w-full max-w-4xl py-6 sm:py-10 px-4 sm:px-6 lg:px-8">
        <header className="mb-6 rounded-[12px] border border-[#2B4266] bg-[#0D172A]/95 p-5 sm:p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="shrink-0 w-9 h-9 rounded-[8px] bg-[#0A1430] border border-[#2B4266] flex items-center justify-center">
                <PixelSignalMark variant="compact" size={22} centerTone="rose" decorative />
              </div>
              <div className="min-w-0">
                <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#8CE7FF]">
                  SayMyName · Phase 1 Onboarding
                </p>
                <h1 className="text-[18px] sm:text-[20px] font-display font-bold tracking-[-0.015em] text-[#F1F5FB] truncate">
                  Verified IITM BS Access
                </h1>
              </div>
            </div>
            <span className="text-[11px] font-mono text-[#8797B0] px-2.5 py-1 rounded-[6px] border border-[#2B4266] bg-[#070B16]">
              18+ Cohort Only
            </span>
          </div>

          {view !== 'suspended' ? (
            <OnboardingProgress
              currentStepIndex={activeStepIdx}
              mode={isSmartGoogleFlow ? 'smart-google' : 'standard'}
            />
          ) : null}
        </header>

        {/* Main Step Surface */}
        <div className="rounded-[12px] border border-[#2B4266] bg-[#0D172A]/95 shadow-[0_20px_48px_rgba(3,7,18,0.65)] p-5 sm:p-8">
          {isSmartGoogleFlow &&
          user?.emailVerified &&
          (view === 'age' || view === 'student' || view === 'review' || view === 'profile') ? (
            <IdentityRecognitionCard
              email={user.email}
              programmeFamily={user.eligibility?.programmeFamily}
              admissionYear={user.eligibility?.admissionYear}
              entryTerm={user.eligibility?.entryTerm}
              ageStatus={user.eligibility?.ageStatus}
              dobSource={user.eligibility?.dobSource}
              dobPermissionStatus={user.eligibility?.dobPermissionStatus}
              credentialSource={user.eligibility?.credentialSource}
              compact={view === 'profile'}
            />
          ) : null}
          {view === 'suspended' ? (
            <div className="space-y-4">
              <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-[#F07878]">
                Account Status
              </p>
              <h2 className="text-[22px] font-display font-bold text-[#F1F5FB]">
                Account Suspended
              </h2>
              <OnboardingAlert variant="danger">
                This account is currently suspended from accessing SayMyName Phase 1 capabilities.
              </OnboardingAlert>
            </div>
          ) : null}

          {view === 'register' ? (
            <StepAccountForm
              email={email}
              password={password}
              confirmPassword={confirmPassword}
              displayName={regDisplayName}
              error={error}
              notice={notice}
              loading={busy}
              loginHref={loginHref}
              googleEnabled={googleEnabled}
              googleLoading={googleLoading}
              googleSignupActive={googleSignupActive}
              googleEmailHint={googleEmailHint}
              emailFormExpanded={emailFormExpanded}
              onToggleEmailForm={setEmailFormExpanded}
              onEmailChange={setEmail}
              onPasswordChange={setPassword}
              onConfirmPasswordChange={setConfirmPassword}
              onDisplayNameChange={setRegDisplayName}
              onGoogleContinue={handleGoogleContinue}
              onCancelGoogleSignup={() => void handleCancelGoogleSignup()}
              onSubmit={handleRegister}
            />
          ) : null}

          {view === 'otp' ? (
            <StepEmailOtpForm
              email={email}
              otp={otp}
              devOtpHint={devOtpHint}
              resendCooldown={cooldownSec}
              error={error}
              notice={notice}
              loading={busy}
              canChangeEmail={lifecycleState === AccountLifecycleState.UNAUTHENTICATED}
              onOtpChange={setOtp}
              onResend={handleResendOtp}
              onSubmit={handleVerifyOtp}
              onChangeEmail={() => {
                setError(null);
                setNotice(null);
                setOtp('');
                setDevOtpHint(null);
                setView('register');
              }}
            />
          ) : null}

          {view === 'age' ? (
            <StepAgeForm
              dateOfBirth={dob}
              error={error}
              notice={notice}
              loading={busy}
              googleBirthdayFallbackMessage={googleBirthdayFallbackMessage}
              canRetryGoogleBirthday={canRetryGoogleBirthday}
              googleRetryLoading={googleLoading}
              onRetryGoogleBirthday={() => void handleRetryGoogleBirthday()}
              onDateOfBirthChange={setDob}
              onSubmit={handleAgeSubmit}
            />
          ) : null}

          {view === 'student' ? (
            <StepStudentTrackForm
              programmeFamily={lockedProgrammeFamily || programmeFamily}
              pathwayCode={pathwayCode}
              evidenceType={evidenceType}
              evidenceFile={evidenceFile}
              error={error}
              notice={notice}
              loading={busy}
              canReturnToReview={needsInfo}
              lockedProgrammeFamily={lockedProgrammeFamily}
              lockedEmailDomain={lockedEmailDomain}
              onProgrammeChange={setProgrammeFamily}
              onPathwayChange={setPathwayCode}
              onEvidenceTypeChange={setEvidenceType}
              onEvidenceFileChange={setEvidenceFile}
              onReturnToReview={() => setView('review')}
              onSubmit={handleStudentSubmit}
            />
          ) : null}

          {view === 'review' ? (
            <StepVerificationReview
              lifecycleState={lifecycleState}
              verificationSummary={user?.eligibility || null}
              verificationCases={cases}
              error={error}
              notice={notice}
              loading={busy}
              onRefresh={async () => {
                setError(null);
                setNotice(null);
                setBusy(true);
                try {
                  await refreshUser();
                  await loadVerificationAndDraft();
                } finally {
                  setBusy(false);
                }
              }}
              onResubmit={() => {
                setError(null);
                setNotice(null);
                setView('student');
              }}
            />
          ) : null}

          {view === 'profile' ? (
            <StepProfileSetup
              profileStep={profileStep}
              displayName={displayName}
              bio={bio}
              termOrYear={termOrYear}
              locationCity={locationCity}
              locationState={locationState}
              intention={intention}
              gender={gender}
              showGenderOnProfile={showGenderOnProfile}
              interestedIn={interestedIn}
              selectedInterests={selectedInterests}
              selectedPromptId={selectedPromptId}
              promptAnswer={promptAnswer}
              photos={photos}
              catalogInterests={catalogInterests}
              catalogPrompts={catalogPrompts}
              allowedMimes={supportedImageMimes}
              acceptGuidelinesConsent={consentAccepted}
              programmeLabel={programmeLabel}
              error={error}
              statusMessage={notice}
              loading={busy}
              uploadingPhoto={isUploadingPhoto}
              onProfileStepChange={setProfileStep}
              onDisplayNameChange={setDisplayName}
              onBioChange={setBio}
              onTermOrYearChange={setTermOrYear}
              onLocationCityChange={setLocationCity}
              onLocationStateChange={setLocationState}
              onIntentionChange={setIntention}
              onGenderChange={setGender}
              onShowGenderOnProfileChange={setShowGenderOnProfile}
              onToggleInterestedIn={(value) =>
                setInterestedIn((prev) =>
                  prev.includes(value) ? prev.filter((g) => g !== value) : [...prev, value],
                )
              }
              onSelectEveryone={() => setInterestedIn(['WOMAN', 'MAN', 'NON_BINARY'])}
              onToggleInterest={toggleInterest}
              onSelectedPromptIdChange={setSelectedPromptId}
              onPromptAnswerChange={setPromptAnswer}
              onPhotoUpload={handlePhotoUpload}
              onRemovePhoto={handleRemovePhoto}
              onAcceptGuidelinesChange={setConsentAccepted}
              onSaveDraft={(next) => {
                void handleSaveProfileDraft(next);
              }}
              onPublish={handlePublish}
            />
          ) : null}
        </div>
      </div>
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

export default function OnboardingPage() {
  return (
    <Suspense
      fallback={
        <div className="flex-1 min-h-full bg-[#070B16] flex items-center justify-center p-6 text-[13px] text-[#8797B0]">
          Loading onboarding workflow...
        </div>
      }
    >
      <OnboardingContent />
    </Suspense>
  );
}
