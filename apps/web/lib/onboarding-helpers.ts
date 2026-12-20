import { ProgrammeFamily } from '@saymyname/contracts';
import { isApprovedIitmBsEmail, normalizeInstitutionalEmail } from '@saymyname/validation';
import { appendSafeReturnUrl } from './return-path';

export type OnboardingViewStage =
  | 'register'
  | 'otp'
  | 'age'
  | 'student'
  | 'review'
  | 'profile'
  | 'suspended';

export type PathwayCode = 'foundation' | 'diploma' | 'degree';

export type StudentEvidenceDocType =
  | 'none'
  | 'student_enrolment_letter'
  | 'iitm_portal_screenshot'
  | 'term_fee_receipt';

export interface OnboardingStepMeta {
  index: number;
  num: string;
  label: string;
  shortLabel: string;
  stageKey: 'register' | 'otp' | 'age' | 'student' | 'profile';
}

export const STEP_META: readonly OnboardingStepMeta[] = [
  { index: 0, num: '01', label: 'Account', shortLabel: 'Acct', stageKey: 'register' },
  { index: 1, num: '02', label: 'Email OTP', shortLabel: 'Verify', stageKey: 'otp' },
  { index: 2, num: '03', label: 'Age 18+', shortLabel: '18+', stageKey: 'age' },
  { index: 3, num: '04', label: 'BS Track', shortLabel: 'Track', stageKey: 'student' },
  { index: 4, num: '05', label: 'Profile', shortLabel: 'Profile', stageKey: 'profile' },
] as const;

export const SMART_GOOGLE_STEP_META: readonly {
  index: number;
  num: string;
  label: string;
  shortLabel: string;
}[] = [
  { index: 0, num: '01', label: 'IITM Google', shortLabel: 'Google' },
  { index: 1, num: '02', label: 'Identity & Age', shortLabel: 'Identity' },
  { index: 2, num: '03', label: 'Profile', shortLabel: 'Profile' },
] as const;

export function resolveSmartGoogleStepIndex(stage: OnboardingViewStage): number {
  switch (stage) {
    case 'register':
    case 'otp':
      return 0;
    case 'age':
    case 'student':
    case 'review':
      return 1;
    case 'profile':
      return 2;
    case 'suspended':
    default:
      return 0;
  }
}

export const PROGRAMME_OPTIONS: readonly {
  value: ProgrammeFamily;
  label: string;
  summary: string;
}[] = [
  {
    value: ProgrammeFamily.DATA_SCIENCE_APPLICATIONS,
    label: 'BS in Data Science and Applications',
    summary: 'Approved IITM Non-Campus BS Track',
  },
  {
    value: ProgrammeFamily.ELECTRONIC_SYSTEMS,
    label: 'BS in Electronic Systems',
    summary: 'Approved IITM Non-Campus BS Track',
  },
  {
    value: ProgrammeFamily.AERONAUTICS_SPACE,
    label: 'BS in Aeronautics and Space Technology',
    summary: 'Approved IITM Non-Campus BS Track',
  },
  {
    value: ProgrammeFamily.MANAGEMENT_DATA_SCIENCE,
    label: 'BS in Management and Data Science',
    summary: 'Approved IITM Non-Campus BS Track',
  },
] as const;

export const PATHWAY_OPTIONS: readonly { value: PathwayCode; label: string }[] = [
  { value: 'foundation', label: 'Foundation Level' },
  { value: 'diploma', label: 'Diploma Level' },
  { value: 'degree', label: 'BS Degree Level' },
] as const;

export const EVIDENCE_TYPE_OPTIONS: readonly {
  value: StudentEvidenceDocType;
  label: string;
}[] = [
  { value: 'none', label: 'Verify via institutional email first (no upload now)' },
  { value: 'student_enrolment_letter', label: 'IITM BS Enrolment / Bonafide Letter' },
  { value: 'iitm_portal_screenshot', label: 'IITM Student Portal Dashboard Screenshot' },
  { value: 'term_fee_receipt', label: 'Current Term Fee Receipt (non-financial ref only)' },
] as const;

export type GenderIdentity = 'WOMAN' | 'MAN' | 'NON_BINARY';

export const GENDER_OPTIONS: readonly { value: GenderIdentity; label: string }[] = [
  { value: 'WOMAN', label: 'Woman' },
  { value: 'MAN', label: 'Man' },
  { value: 'NON_BINARY', label: 'Non-binary' },
] as const;

export const INTERESTED_IN_OPTIONS: readonly { value: GenderIdentity; label: string }[] = [
  { value: 'WOMAN', label: 'Women' },
  { value: 'MAN', label: 'Men' },
  { value: 'NON_BINARY', label: 'Non-binary' },
] as const;

export const INTENTION_OPTIONS: readonly string[] = [
  'Long-term relationship',
  'Open to long-term',
  'Short-term dating',
  'Still figuring it out',
  'Friends first',
] as const;

export const PRONOUN_PRESETS: readonly string[] = [
  'she/her',
  'he/him',
  'they/them',
  'she/they',
  'he/they',
] as const;

/**
 * Maps an active OnboardingViewStage cleanly into the 0..4 horizontal step index.
 * Manual verification review lives inside Step 04 (`index 3`).
 */
export function resolveOnboardingStepIndex(stage: OnboardingViewStage): number {
  switch (stage) {
    case 'register':
      return 0;
    case 'otp':
      return 1;
    case 'age':
      return 2;
    case 'student':
    case 'review':
      return 3;
    case 'profile':
      return 4;
    case 'suspended':
    default:
      return 0;
  }
}

/**
 * Masks an institutional email lightly for non-leaky UI confirmation banners.
 */
export function maskEmailForDisplay(rawEmail: string): string {
  const normalized = normalizeInstitutionalEmail(rawEmail || '');
  const atIdx = normalized.indexOf('@');
  if (atIdx <= 0) return '';
  const local = normalized.slice(0, atIdx);
  const domain = normalized.slice(atIdx + 1);
  if (!domain) return '';
  const prefix = local.slice(0, Math.min(2, local.length));
  return `${prefix}***@${domain}`;
}

export function validateRegisterInputs(
  rawEmail: string,
  password: string,
  confirmPassword: string,
): { valid: boolean; normalizedEmail?: string; error?: string } {
  const normalizedEmail = normalizeInstitutionalEmail(rawEmail || '');
  if (!isApprovedIitmBsEmail(normalizedEmail)) {
    return {
      valid: false,
      error:
        'Phase 1 accepts approved IIT Madras BS study domains (@study.iitm.ac.in, @ds.study.iitm.ac.in, @es.study.iitm.ac.in, @ae.study.iitm.ac.in, @mg.study.iitm.ac.in) only.',
    };
  }
  if (!password || password.length < 8) {
    return {
      valid: false,
      error: 'Password must be at least 8 characters long.',
    };
  }
  if (password !== confirmPassword) {
    return {
      valid: false,
      error: 'Passwords do not match.',
    };
  }
  return { valid: true, normalizedEmail };
}

export function validateOtpInput(rawOtp: string): {
  valid: boolean;
  cleaned: string;
  error?: string;
} {
  const cleaned = (rawOtp || '').replace(/\D/g, '').slice(0, 6);
  if (cleaned.length !== 6) {
    return {
      valid: false,
      cleaned,
      error: 'Enter the 6-digit verification code from your inbox.',
    };
  }
  return { valid: true, cleaned };
}

export function validateResetPasswordInputs(
  rawToken: string,
  newPassword: string,
  confirmPassword: string,
): { valid: boolean; cleanedToken: string; error?: string } {
  const cleanedToken = (rawToken || '').trim();
  if (!cleanedToken) {
    return {
      valid: false,
      cleanedToken,
      error: 'Reset token is missing. Please use the link from your email or paste the token.',
    };
  }
  if (!newPassword || newPassword.length < 10) {
    return {
      valid: false,
      cleanedToken,
      error: 'New password must be at least 10 characters long.',
    };
  }
  if (newPassword !== confirmPassword) {
    return {
      valid: false,
      cleanedToken,
      error: 'Passwords do not match.',
    };
  }
  return { valid: true, cleanedToken };
}

export function buildSafeOtpResumeHref(rawEmail: string, rawReturn: string | null): string {
  const normalized = normalizeInstitutionalEmail(rawEmail || '');
  const params = new URLSearchParams();
  params.set('stage', 'otp');
  if (isApprovedIitmBsEmail(normalized)) {
    params.set('email', normalized);
  }
  return appendSafeReturnUrl(`/onboarding?${params.toString()}`, rawReturn);
}
