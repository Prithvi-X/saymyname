import {
  APPROVED_IITM_BRANCH_PROGRAMME_DOMAINS,
  APPROVED_IITM_BS_EMAIL_DOMAINS,
  isApprovedIitmBsEmail,
  normalizeInstitutionalEmail,
} from './eligibility';

export const IITM_EMAIL_PARSER_VERSION = 'iitm-bs-v1' as const;
export const MIN_IITM_BS_ADMISSION_YEAR = 2020;

export type EntryTermStatus = 'verified' | 'provisional';

export interface EntryTermDefinition {
  entryTermCode: 'f1' | 'f2' | 'f3';
  entryTermName: 'January' | 'May' | 'September';
  status: EntryTermStatus;
}

export const IITM_ENTRY_TERM_MAP: Record<string, EntryTermDefinition> = {
  f1: { entryTermCode: 'f1', entryTermName: 'January', status: 'verified' },
  f2: { entryTermCode: 'f2', entryTermName: 'May', status: 'provisional' },
  f3: { entryTermCode: 'f3', entryTermName: 'September', status: 'provisional' },
};

export interface IitmProgrammeDomainInfo {
  programmeCode: 'ds' | 'es' | 'ae' | 'mg';
  programmeFamily:
    | 'data_science_applications'
    | 'electronic_systems'
    | 'aeronautics_space'
    | 'management_data_science';
  programmeName: string;
}

export interface IitmWorkspaceCheckResult {
  valid: boolean;
  email: string;
  emailDomain: string;
  hostedDomain: string | null;
  reasonCode:
    | 'ok'
    | 'invalid_email'
    | 'unapproved_email_domain'
    | 'missing_hosted_domain'
    | 'unapproved_hosted_domain'
    | 'hosted_domain_email_mismatch';
}

export interface ParsedIitmInstitutionalIdentity {
  validInstitutionalEmail: boolean;
  domain: string | null;
  programmeCode: 'ds' | 'es' | 'ae' | 'mg' | null;
  programmeFamily:
    | 'data_science_applications'
    | 'electronic_systems'
    | 'aeronautics_space'
    | 'management_data_science'
    | null;
  programmeName: string | null;
  programmeSource: 'institutional_email' | null;
  admissionYear: number | null;
  entryTermCode: 'f1' | 'f2' | 'f3' | null;
  entryTermName: 'January' | 'May' | 'September' | null;
  cohortSource: 'institutional_email' | null;
  parserVersion: typeof IITM_EMAIL_PARSER_VERSION;
  confidence: 'validated' | 'provisional' | 'domain_only' | 'unapproved';
  diagnostic: string | null;
  hasPrivateNumericSequence: boolean;
}

export function resolveProgrammeFromInstitutionalEmail(
  rawEmail: string,
): IitmProgrammeDomainInfo | null {
  const normalized = normalizeInstitutionalEmail(rawEmail);
  const parts = normalized.split('@');
  if (parts.length !== 2) return null;
  const domain = parts[1];
  if (!domain) return null;

  if (Object.prototype.hasOwnProperty.call(APPROVED_IITM_BRANCH_PROGRAMME_DOMAINS, domain)) {
    return APPROVED_IITM_BRANCH_PROGRAMME_DOMAINS[
      domain as keyof typeof APPROVED_IITM_BRANCH_PROGRAMME_DOMAINS
    ];
  }
  return null;
}

export function isApprovedIitmGoogleWorkspaceIdentity(params: {
  email: string;
  hd?: string | null;
  extraAllowedDomains?: readonly string[];
  extraAllowedHostedDomains?: readonly string[];
}): IitmWorkspaceCheckResult {
  const email = normalizeInstitutionalEmail(params.email || '');
  const parts = email.split('@');
  const emailDomain = parts.length === 2 ? parts[1] : '';

  if (!email || parts.length !== 2 || !emailDomain) {
    return {
      valid: false,
      email,
      emailDomain,
      hostedDomain: null,
      reasonCode: 'invalid_email',
    };
  }

  if (!isApprovedIitmBsEmail(email, params.extraAllowedDomains)) {
    return {
      valid: false,
      email,
      emailDomain,
      hostedDomain: params.hd ? String(params.hd).toLowerCase().trim() : null,
      reasonCode: 'unapproved_email_domain',
    };
  }

  const rawHd = typeof params.hd === 'string' ? params.hd.toLowerCase().trim() : '';
  if (!rawHd || /[\s@/\\]/.test(rawHd)) {
    return {
      valid: false,
      email,
      emailDomain,
      hostedDomain: null,
      reasonCode: 'missing_hosted_domain',
    };
  }

  const allowedHdSet = new Set<string>([
    ...APPROVED_IITM_BS_EMAIL_DOMAINS,
    ...(params.extraAllowedHostedDomains || [])
      .map((d) => String(d || '').toLowerCase().trim())
      .filter((d) => d.length > 0 && d.endsWith('study.iitm.ac.in')),
  ]);

  if (!allowedHdSet.has(rawHd)) {
    return {
      valid: false,
      email,
      emailDomain,
      hostedDomain: rawHd,
      reasonCode: 'unapproved_hosted_domain',
    };
  }

  // Hosted domain must be exact domain or governing parent study domain of the institutional email
  const isSameOrParentDomain = emailDomain === rawHd || emailDomain.endsWith(`.${rawHd}`);
  if (!isSameOrParentDomain) {
    return {
      valid: false,
      email,
      emailDomain,
      hostedDomain: rawHd,
      reasonCode: 'hosted_domain_email_mismatch',
    };
  }

  return {
    valid: true,
    email,
    emailDomain,
    hostedDomain: rawHd,
    reasonCode: 'ok',
  };
}

/**
 * Deterministic IITM BS student email parser (e.g., 26f1001842@ds.study.iitm.ac.in).
 * Never extracts or exposes raw numeric identifier sequence values to DTOs or logs.
 */
export function parseIitmInstitutionalEmail(
  rawEmail: string,
  options?: {
    enableProvisionalTerms?: boolean;
    extraAllowedDomains?: readonly string[];
    referenceDate?: Date;
  },
): ParsedIitmInstitutionalIdentity {
  const normalized = normalizeInstitutionalEmail(rawEmail || '');
  if (!isApprovedIitmBsEmail(normalized, options?.extraAllowedDomains)) {
    return {
      validInstitutionalEmail: false,
      domain: null,
      programmeCode: null,
      programmeFamily: null,
      programmeName: null,
      programmeSource: null,
      admissionYear: null,
      entryTermCode: null,
      entryTermName: null,
      cohortSource: null,
      parserVersion: IITM_EMAIL_PARSER_VERSION,
      confidence: 'unapproved',
      diagnostic: 'unapproved_institutional_domain',
      hasPrivateNumericSequence: false,
    };
  }

  const [localPart, domain] = normalized.split('@');
  const programme = resolveProgrammeFromInstitutionalEmail(normalized);

  if (!programme) {
    return {
      validInstitutionalEmail: true,
      domain,
      programmeCode: null,
      programmeFamily: null,
      programmeName: null,
      programmeSource: null,
      admissionYear: null,
      entryTermCode: null,
      entryTermName: null,
      cohortSource: null,
      parserVersion: IITM_EMAIL_PARSER_VERSION,
      confidence: 'domain_only',
      diagnostic: 'root_domain_without_programme_subdomain',
      hasPrivateNumericSequence: false,
    };
  }

  // Expected IITM BS learner prefix format: YY + f + TermDigit + numeric sequence (4-10 digits)
  const match = localPart.match(/^(\d{2})(f\d)(\d{4,10})$/);
  if (!match) {
    return {
      validInstitutionalEmail: true,
      domain,
      programmeCode: programme.programmeCode,
      programmeFamily: programme.programmeFamily,
      programmeName: programme.programmeName,
      programmeSource: 'institutional_email',
      admissionYear: null,
      entryTermCode: null,
      entryTermName: null,
      cohortSource: null,
      parserVersion: IITM_EMAIL_PARSER_VERSION,
      confidence: 'domain_only',
      diagnostic: 'unrecognized_local_part_format',
      hasPrivateNumericSequence: false,
    };
  }

  const yy = Number(match[1]);
  const termCodeRaw = match[2];
  const fullYear = 2000 + yy;
  const referenceYear = (options?.referenceDate ?? new Date()).getUTCFullYear();
  const maxAllowedYear = referenceYear + 1;

  if (
    !Number.isInteger(fullYear) ||
    fullYear < MIN_IITM_BS_ADMISSION_YEAR ||
    fullYear > maxAllowedYear
  ) {
    return {
      validInstitutionalEmail: true,
      domain,
      programmeCode: programme.programmeCode,
      programmeFamily: programme.programmeFamily,
      programmeName: programme.programmeName,
      programmeSource: 'institutional_email',
      admissionYear: null,
      entryTermCode: null,
      entryTermName: null,
      cohortSource: null,
      parserVersion: IITM_EMAIL_PARSER_VERSION,
      confidence: 'domain_only',
      diagnostic: 'admission_year_out_of_range',
      hasPrivateNumericSequence: true,
    };
  }

  const termDef = IITM_ENTRY_TERM_MAP[termCodeRaw];
  if (!termDef) {
    return {
      validInstitutionalEmail: true,
      domain,
      programmeCode: programme.programmeCode,
      programmeFamily: programme.programmeFamily,
      programmeName: programme.programmeName,
      programmeSource: 'institutional_email',
      admissionYear: null,
      entryTermCode: null,
      entryTermName: null,
      cohortSource: null,
      parserVersion: IITM_EMAIL_PARSER_VERSION,
      confidence: 'domain_only',
      diagnostic: 'unknown_entry_term_code',
      hasPrivateNumericSequence: true,
    };
  }

  if (termDef.status === 'provisional' && !options?.enableProvisionalTerms) {
    return {
      validInstitutionalEmail: true,
      domain,
      programmeCode: programme.programmeCode,
      programmeFamily: programme.programmeFamily,
      programmeName: programme.programmeName,
      programmeSource: 'institutional_email',
      admissionYear: null,
      entryTermCode: null,
      entryTermName: null,
      cohortSource: null,
      parserVersion: IITM_EMAIL_PARSER_VERSION,
      confidence: 'domain_only',
      diagnostic: 'provisional_term_code',
      hasPrivateNumericSequence: true,
    };
  }

  return {
    validInstitutionalEmail: true,
    domain,
    programmeCode: programme.programmeCode,
    programmeFamily: programme.programmeFamily,
    programmeName: programme.programmeName,
    programmeSource: 'institutional_email',
    admissionYear: fullYear,
    entryTermCode: termDef.entryTermCode,
    entryTermName: termDef.entryTermName,
    cohortSource: 'institutional_email',
    parserVersion: IITM_EMAIL_PARSER_VERSION,
    confidence: termDef.status === 'verified' ? 'validated' : 'provisional',
    diagnostic: null,
    hasPrivateNumericSequence: true,
  };
}
