import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  HttpException,
  HttpStatus,
  Injectable,
  Logger,
  OnModuleDestroy,
  OnModuleInit,
  Optional,
  ServiceUnavailableException,
  UnauthorizedException,
} from '@nestjs/common';
import * as crypto from 'crypto';
import Redis from 'ioredis';
import {
  calculateAgeYearsInTimeZone,
  isApprovedIitmGoogleWorkspaceIdentity,
  isPrivateIdentifierLike,
  normalizeInstitutionalEmail,
  parseIitmInstitutionalEmail,
} from '@saymyname/validation';
import { PrismaService } from '../../prisma/prisma.service';
import { CryptoService } from './security/crypto.service';
import { IdentityService } from './identity.service';
import { GoogleOAuthConfig, maskExternalEmail, resolveGoogleOAuthConfig } from './google-oauth.config';
import {
  exchangeGoogleAuthorizationCode,
  timingSafeHashEquals,
  VerifiedGoogleIdentity,
  verifyGoogleIdToken,
} from './google-oidc-verifier';
import {
  fetchGoogleProfileBirthday,
  GOOGLE_BIRTHDAY_SCOPE,
  GoogleBirthdayResult,
  hasBirthdayReadScope,
} from './google-people.client';
import {
  GoogleCompleteSignupDto,
  GoogleOAuthCallbackDto,
  GoogleUnlinkDto,
  SetAccountPasswordDto,
} from './dto/identity.dto';

const GOOGLE_AUTH_ENDPOINT = 'https://accounts.google.com/o/oauth2/v2/auth';
const OAUTH_TX_TTL_MS = 10 * 60 * 1000;
const OTP_EXPIRY_MS = 10 * 60 * 1000;
const OTP_COOLDOWN_MS = 60 * 1000;
const STEP_UP_WINDOW_MS = 15 * 60 * 1000;
const SAFE_RETURN_PREFIXES = ['/discover', '/likes', '/matches', '/chats', '/profile', '/onboarding'];

export interface GoogleOAuthTestAdapters {
  exchangeCode?: typeof exchangeGoogleAuthorizationCode;
  verifyIdToken?: typeof verifyGoogleIdToken;
  fetchBirthday?: typeof fetchGoogleProfileBirthday;
  getConfig?: () => GoogleOAuthConfig;
}

export function sanitizeOAuthReturnPath(raw?: string | null): string {
  if (!raw || typeof raw !== 'string') return '/discover';
  const trimmed = raw.trim();
  if (trimmed !== raw) return '/discover';
  if (!trimmed.startsWith('/') || trimmed.startsWith('//') || trimmed.includes('\\')) {
    return '/discover';
  }
  if (/[\u0000-\u001F\u007F]/.test(trimmed) || trimmed.length > 200) {
    return '/discover';
  }
  const pathOnly = trimmed.split('?')[0].split('#')[0].toLowerCase();
  const allowed = SAFE_RETURN_PREFIXES.some(
    (prefix) => pathOnly === prefix || pathOnly.startsWith(`${prefix}/`),
  );
  if (!allowed) return '/discover';
  try {
    const parsed = new URL(trimmed, 'https://saymyname.invalid');
    return parsed.origin === 'https://saymyname.invalid' ? trimmed : '/discover';
  } catch {
    return '/discover';
  }
}

@Injectable()
export class GoogleOAuthService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(GoogleOAuthService.name);
  private redis: Redis | null = null;
  private readonly memoryRateBuckets = new Map<string, { count: number; resetAt: number }>();

  constructor(
    private readonly prisma: PrismaService,
    private readonly crypto: CryptoService,
    private readonly identityService: IdentityService,
    @Optional() private readonly adapters?: GoogleOAuthTestAdapters,
  ) {
    this.initRedisLimiter();
  }

  onModuleInit() {
    const cfg = this.getConfig();
    if (cfg.configError) {
      this.logger.error(cfg.configError);
      throw new Error(cfg.configError);
    }
  }

  async onModuleDestroy() {
    if (this.redis) {
      await this.redis.quit().catch(() => null);
      this.redis = null;
    }
  }

  private getConfig(): GoogleOAuthConfig {
    return this.adapters?.getConfig ? this.adapters.getConfig() : resolveGoogleOAuthConfig();
  }

  private initRedisLimiter() {
    const url = (process.env.REDIS_URL || '').trim();
    const host = (process.env.REDIS_HOST || '').trim();
    const port = (process.env.REDIS_PORT || '6379').trim();
    const password = (process.env.REDIS_PASSWORD || '').trim();
    const resolved = url || (host ? `redis://${password ? `:${encodeURIComponent(password)}@` : ''}${host}:${port}` : '');
    if (!resolved) return;

    try {
      this.redis = new Redis(resolved, {
        lazyConnect: true,
        maxRetriesPerRequest: 1,
        enableReadyCheck: true,
      });
      this.redis.on('error', () => {
        // Silent downgrade to bounded local fallback when Redis is unreachable
      });
    } catch {
      this.redis = null;
    }
  }

  private async enforceRateLimit(bucketKey: string, limit: number, windowSeconds: number) {
    const fullKey = `smn:oauth:rl:${bucketKey}`;
    if (this.redis) {
      try {
        if (this.redis.status === 'wait') {
          await this.redis.connect();
        }
        const count = await this.redis.incr(fullKey);
        if (count === 1) {
          await this.redis.expire(fullKey, windowSeconds);
        }
        if (count > limit) {
          throw new HttpException(
            {
              code: 'OAUTH_RATE_LIMITED',
              message: 'Too many Google authentication attempts. Please wait a few minutes and try again.',
            },
            HttpStatus.TOO_MANY_REQUESTS,
          );
        }
        return;
      } catch (err) {
        if (err instanceof HttpException) throw err;
      }
    }

    const now = Date.now();
    if (this.memoryRateBuckets.size > 5000) {
      for (const [k, entry] of this.memoryRateBuckets.entries()) {
        if (entry.resetAt <= now) this.memoryRateBuckets.delete(k);
      }
    }
    const existing = this.memoryRateBuckets.get(fullKey);
    if (!existing || existing.resetAt <= now) {
      this.memoryRateBuckets.set(fullKey, { count: 1, resetAt: now + windowSeconds * 1000 });
      return;
    }
    existing.count += 1;
    if (existing.count > limit) {
      throw new HttpException(
        {
          code: 'OAUTH_RATE_LIMITED',
          message: 'Too many Google authentication attempts. Please wait a few minutes and try again.',
        },
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }
  }

  getStatus() {
    const cfg = this.getConfig();
    return {
      enabled: cfg.enabled,
      provider: 'google' as const,
    };
  }

  async startOAuth(params: {
    dto: {
      intent: 'signin' | 'signup' | 'link' | 'birthday_retry';
      returnUrl?: string;
      currentPassword?: string;
    };
    clientKey: string;
    actorAccountId?: string;
  }) {
    const cfg = this.getConfig();
    if (!cfg.enabled) {
      throw new ServiceUnavailableException({
        code: 'GOOGLE_CONFIG_ERROR',
        message: 'Google authentication is not enabled in this environment.',
      });
    }

    await this.enforceRateLimit(`start:${params.clientKey}`, 20, 600);

    const intent = params.dto.intent;
    const returnPath = sanitizeOAuthReturnPath(params.dto.returnUrl);

    if (intent === 'link' || intent === 'birthday_retry') {
      if (!params.actorAccountId) {
        throw new UnauthorizedException('Authentication is required before continuing with IITM Google.');
      }
      await this.enforceRateLimit(`${intent}:${params.actorAccountId}`, 10, 900);

      let account: any;
      try {
        account = await this.prisma.account.findUnique({
          where: { id: params.actorAccountId },
          include: {
            eligibility: true,
            externalIdentities: { where: { provider: 'google' } },
            sessions: {
              where: { revokedAt: null },
              orderBy: { createdAt: 'desc' },
              take: 1,
            },
          },
        });
      } catch {
        throw new ServiceUnavailableException(
          'Authentication service is temporarily unavailable. Check database connectivity.',
        );
      }

      if (!account || account.deletedAt || account.accountStatus === 'suspended') {
        throw new ForbiddenException('Account unavailable for IITM Google verification.');
      }

      if (intent === 'link') {
        if (account.externalIdentities && account.externalIdentities.length > 0) {
          throw new ConflictException({
            code: 'ACCOUNT_HAS_GOOGLE',
            message: 'A Google identity is already connected to your account.',
          });
        }

        if (account.passwordHash) {
          if (!params.dto.currentPassword) {
            throw new BadRequestException(
              'Enter your current password to authorize connecting an IITM Google account.',
            );
          }
          const ok = await this.crypto.verifyPasswordAsync(
            params.dto.currentPassword,
            account.passwordHash,
          );
          if (!ok) {
            throw new UnauthorizedException('Current password did not match.');
          }
        } else {
          const latestSession = account.sessions?.[0];
          if (
            !latestSession ||
            Date.now() - new Date(latestSession.createdAt).getTime() > STEP_UP_WINDOW_MS
          ) {
            throw new ForbiddenException(
              'Recent sign-in required before connecting an external identity.',
            );
          }
        }
      } else {
        if (!account.externalIdentities || account.externalIdentities.length === 0) {
          throw new BadRequestException('No linked IITM Google account found for birthday retry.');
        }
        if (account.eligibility?.ageStatus === 'rejected') {
          throw new ForbiddenException('Under-18 accounts are ineligible for Phase 1 access.');
        }
        if (account.eligibility?.ageStatus === 'approved' && account.eligibility?.dateOfBirth) {
          throw new ConflictException('Age eligibility is already completed for this account.');
        }
      }
    }

    const state = this.crypto.generateOpaqueToken();
    const nonce = this.crypto.generateOpaqueToken();
    const txBindingToken = crypto.randomBytes(24).toString('hex');
    const codeVerifier = crypto.randomBytes(32).toString('base64url');
    const codeChallenge = crypto
      .createHash('sha256')
      .update(codeVerifier)
      .digest('base64url');

    const expiresAt = new Date(Date.now() + OAUTH_TX_TTL_MS);

    try {
      await this.prisma.oAuthTransaction.create({
        data: {
          kind: 'oidc_auth',
          provider: 'google',
          intent,
          tokenHash: this.crypto.sha256(state),
          bindingHash: this.crypto.sha256(txBindingToken),
          nonceHash: this.crypto.sha256(nonce),
          codeVerifier,
          returnPath,
          actorAccountId:
            intent === 'link' || intent === 'birthday_retry' ? params.actorAccountId : null,
          expiresAt,
        },
      });
    } catch {
      throw new ServiceUnavailableException(
        'Could not initialize Google authentication transaction. Please try again.',
      );
    }

    const shouldRequestBirthday =
      cfg.birthdayScopeEnabled && (intent === 'signup' || intent === 'birthday_retry');
    const scope = shouldRequestBirthday
      ? `openid email ${GOOGLE_BIRTHDAY_SCOPE}`
      : 'openid email';

    const authParams = new URLSearchParams({
      client_id: cfg.clientId,
      redirect_uri: cfg.redirectUri,
      response_type: 'code',
      scope,
      state,
      nonce,
      code_challenge: codeChallenge,
      code_challenge_method: 'S256',
      prompt: intent === 'birthday_retry' ? 'consent' : 'select_account',
      ...(cfg.oauthHdHint ? { hd: cfg.oauthHdHint } : {}),
    });

    return {
      authorizationUrl: `${GOOGLE_AUTH_ENDPOINT}?${authParams.toString()}`,
      txBindingToken,
      expiresInSeconds: 600,
    };
  }

  async handleCallback(params: {
    dto: GoogleOAuthCallbackDto;
    clientKey: string;
    expectedLinkAccountId?: string;
  }) {
    const cfg = this.getConfig();
    if (!cfg.enabled) {
      throw new ServiceUnavailableException({
        code: 'GOOGLE_CONFIG_ERROR',
        message: 'Google authentication is not enabled in this environment.',
      });
    }

    await this.enforceRateLimit(`callback:${params.clientKey}`, 25, 600);

    const rawState = (params.dto.state || '').trim();
    const rawBinding = (params.dto.txBindingToken || '').trim();
    if (!rawState || !rawBinding) {
      throw new UnauthorizedException({
        code: 'OAUTH_STATE_INVALID',
        message: 'Google sign-in session expired or state could not be verified. Please retry.',
      });
    }

    const now = new Date();
    const stateHash = this.crypto.sha256(rawState);

    let txRecord: any = null;
    let consumedOk = false;
    let savedCodeVerifier: string | null = null;
    try {
      txRecord = await this.prisma.oAuthTransaction.findUnique({
        where: { tokenHash: stateHash },
      });

      if (
        txRecord &&
        txRecord.kind === 'oidc_auth' &&
        !txRecord.consumedAt &&
        txRecord.expiresAt > now
      ) {
        savedCodeVerifier = txRecord.codeVerifier || null;
        const updateRes = await this.prisma.oAuthTransaction.updateMany({
          where: { id: txRecord.id, consumedAt: null },
          data: { consumedAt: now, codeVerifier: null },
        });
        consumedOk = updateRes.count === 1;
      }
    } catch {
      throw new ServiceUnavailableException(
        'Authentication service unavailable while verifying OAuth state.',
      );
    }

    if (!txRecord || !consumedOk || !txRecord.bindingHash || !txRecord.nonceHash) {
      throw new UnauthorizedException({
        code: 'OAUTH_STATE_INVALID',
        message: 'This Google sign-in request has already been used or expired. Please try again.',
      });
    }

    if (!timingSafeHashEquals(rawBinding, txRecord.bindingHash)) {
      throw new UnauthorizedException({
        code: 'OAUTH_TX_MISMATCH',
        message: 'Browser session verification failed for this Google sign-in attempt.',
      });
    }

    if (params.dto.error) {
      if (params.dto.error === 'access_denied') {
        throw new BadRequestException({
          code: 'OAUTH_CANCELLED',
          message: 'Google sign-in was cancelled before completion.',
        });
      }
      throw new BadRequestException({
        code: 'GOOGLE_PROVIDER_UNAVAILABLE',
        message: 'Google sign-in could not be completed. Please try again.',
      });
    }

    const rawCode = (params.dto.code || '').trim();
    if (!rawCode || !savedCodeVerifier) {
      throw new UnauthorizedException({
        code: 'GOOGLE_CODE_INVALID',
        message: 'Google authorization code missing or invalid.',
      });
    }

    if (
      (txRecord.intent === 'link' || txRecord.intent === 'birthday_retry') &&
      (!params.expectedLinkAccountId || params.expectedLinkAccountId !== txRecord.actorAccountId)
    ) {
      throw new UnauthorizedException({
        code: 'OAUTH_TX_MISMATCH',
        message: 'Authenticated account does not match this Google verification request.',
      });
    }

    const exchangeFn = this.adapters?.exchangeCode ?? exchangeGoogleAuthorizationCode;
    const verifyFn = this.adapters?.verifyIdToken ?? verifyGoogleIdToken;
    const fetchBirthdayFn = this.adapters?.fetchBirthday ?? fetchGoogleProfileBirthday;

    const { idToken, accessToken, grantedScope } = await exchangeFn({
      code: rawCode,
      codeVerifier: savedCodeVerifier,
      clientId: cfg.clientId,
      clientSecret: cfg.clientSecret,
      redirectUri: cfg.redirectUri,
    });

    const verified: VerifiedGoogleIdentity = await verifyFn({
      idToken,
      clientId: cfg.clientId,
      expectedNonceHash: txRecord.nonceHash,
    });

    const workspaceCheck = isApprovedIitmGoogleWorkspaceIdentity({
      email: verified.email,
      hd: verified.hd,
      extraAllowedDomains: cfg.allowedDomains,
      extraAllowedHostedDomains: cfg.allowedHostedDomains,
    });

    if (!workspaceCheck.valid) {
      await this.prisma.auditEvent
        .create({
          data: {
            actorId: txRecord.actorAccountId || null,
            action: 'identity.google_rejected_non_institutional',
            resourceType: 'oauth_transaction',
            metadata: {
              reasonCode: workspaceCheck.reasonCode,
              intent: txRecord.intent || 'signin',
            },
          },
        })
        .catch(() => null);

      throw new ForbiddenException({
        code: 'INSTITUTIONAL_GOOGLE_REQUIRED',
        message:
          'SayMyName accepts official IIT Madras BS Google Workspace accounts (@*.study.iitm.ac.in) only. Personal Gmail and campus/faculty accounts are not eligible.',
      });
    }

    const parsedIdentity = parseIitmInstitutionalEmail(verified.email, {
      enableProvisionalTerms: cfg.provisionalTermsEnabled,
      extraAllowedDomains: cfg.allowedDomains,
      referenceDate: now,
    });

    if (txRecord.intent === 'link') {
      return this.completeAccountLinking({
        accountId: txRecord.actorAccountId,
        verified,
        parsedIdentity,
        returnPath: sanitizeOAuthReturnPath(txRecord.returnPath),
      });
    }

    if (txRecord.intent === 'birthday_retry') {
      const birthdayResult: GoogleBirthdayResult = hasBirthdayReadScope(grantedScope)
        ? await fetchBirthdayFn({ accessToken, grantedScope, referenceDate: now })
        : { permissionStatus: 'denied', dateOfBirth: null };

      return this.completeBirthdayRetry({
        accountId: txRecord.actorAccountId,
        verified,
        birthdayResult,
        now,
        returnPath: sanitizeOAuthReturnPath(txRecord.returnPath),
      });
    }

    const linkedIdentity = await this.prisma.externalIdentity
      .findUnique({
        where: {
          provider_providerSubject: {
            provider: 'google',
            providerSubject: verified.sub,
          },
        },
        include: {
          account: {
            include: {
              eligibility: true,
              profile: true,
              externalIdentities: { where: { provider: 'google' } },
            },
          },
        },
      })
      .catch(() => null);

    if (linkedIdentity?.account) {
      let account = linkedIdentity.account;
      if (account.deletedAt || account.accountStatus === 'suspended') {
        throw new ForbiddenException({
          code: 'ACCOUNT_SUSPENDED',
          message: 'This account is suspended or closed.',
        });
      }

      await this.prisma.externalIdentity
        .update({
          where: { id: linkedIdentity.id },
          data: {
            lastUsedAt: now,
            providerEmail: verified.email,
            providerEmailVerified: true,
            hostedDomain: verified.hd,
          },
        })
        .catch(() => null);

      // Conservatively backfill only genuinely missing provenance metadata; never weaken or overwrite verified state.
      const existingEligibility = account.eligibility;
      const backfillData: Record<string, any> = {};
      if (existingEligibility) {
        if (!existingEligibility.programmeFamily && parsedIdentity.programmeFamily) {
          backfillData.programmeFamily = parsedIdentity.programmeFamily;
          backfillData.programmeSource = parsedIdentity.programmeSource;
        }
        if (
          !existingEligibility.admissionYear &&
          parsedIdentity.admissionYear &&
          parsedIdentity.entryTermName
        ) {
          backfillData.admissionYear = parsedIdentity.admissionYear;
          backfillData.entryTerm = parsedIdentity.entryTermName;
          backfillData.cohortSource = parsedIdentity.cohortSource;
          backfillData.emailParserVersion = parsedIdentity.parserVersion;
        }
        // ADR-028 Hybrid A+C: unblock existing 18+ accounts previously stuck in manual age review
        if (
          existingEligibility.ageStatus === 'pending' &&
          existingEligibility.dobSource === 'USER_DECLARED_DOB' &&
          existingEligibility.dateOfBirth
        ) {
          const existingDobIso = new Date(existingEligibility.dateOfBirth).toISOString().slice(0, 10);
          const existingAge = calculateAgeYearsInTimeZone(existingDobIso, 'Asia/Kolkata', now);
          if (existingAge !== null && existingAge >= 18) {
            backfillData.ageStatus = 'approved';
            backfillData.ageVerifiedAt = existingEligibility.ageVerifiedAt || now;
          }
        }
        const effectiveAgeApproved =
          existingEligibility.ageStatus === 'approved' || backfillData.ageStatus === 'approved';
        if (
          (existingEligibility.studentStatus === 'not_started' ||
            existingEligibility.studentStatus === 'pending') &&
          existingEligibility.ageStatus !== 'rejected' &&
          (existingEligibility.programmeFamily || parsedIdentity.programmeFamily)
        ) {
          backfillData.studentStatus = 'approved';
          backfillData.studentVerifiedAt = now;
          backfillData.credentialSource = 'IITM_ISSUED_STUDENT_EMAIL';
          backfillData.credentialVerifiedAt = now;
        }
        const effectiveStudentApproved =
          existingEligibility.studentStatus === 'approved' ||
          backfillData.studentStatus === 'approved';
        if (effectiveAgeApproved && effectiveStudentApproved && !existingEligibility.discoveryEligible) {
          backfillData.discoveryEligible = true;
          backfillData.verifiedAt = existingEligibility.verifiedAt || now;
          backfillData.verifiedBy =
            existingEligibility.verifiedBy ||
            (backfillData.ageStatus === 'approved' ? 'USER_DECLARED_DOB' : 'IITM_ISSUED_STUDENT_EMAIL');
        }
      }

      if (Object.keys(backfillData).length > 0 || !account.emailVerifiedAt) {
        const promoteActive =
          (backfillData.discoveryEligible === true ||
            (existingEligibility?.ageStatus === 'approved' &&
              existingEligibility?.studentStatus === 'approved')) &&
          account.accountStatus !== 'suspended' &&
          !account.deletedAt;

        if (backfillData.ageStatus === 'approved') {
          await this.prisma.verificationCase
            .updateMany({
              where: {
                accountId: account.id,
                checkType: 'age',
                status: 'pending',
              },
              data: { status: 'approved', decidedAt: now },
            })
            .catch(() => null);
        }

        if (backfillData.studentStatus === 'approved') {
          await this.prisma.verificationCase
            .updateMany({
              where: {
                accountId: account.id,
                checkType: 'student_enrolment',
                status: 'pending',
              },
              data: { status: 'approved', decidedAt: now },
            })
            .catch(() => null);
        }

        account = await this.prisma.account
          .update({
            where: { id: account.id },
            data: {
              ...(!account.emailVerifiedAt
                ? {
                    emailVerifiedAt: now,
                    emailVerificationMethod:
                      account.emailVerificationMethod || 'google_workspace_oidc',
                  }
                : {}),
              ...(promoteActive
                ? { accountStatus: 'active' }
                : account.accountStatus === 'registered'
                  ? { accountStatus: 'pending_verification' }
                  : {}),
              ...(Object.keys(backfillData).length > 0
                ? {
                    eligibility: {
                      update: backfillData,
                    },
                  }
                : {}),
            },
            include: {
              eligibility: true,
              profile: true,
              externalIdentities: { where: { provider: 'google' } },
            },
          })
          .catch(() => account);
      }

      await this.prisma.auditEvent
        .create({
          data: {
            actorId: account.id,
            action: 'identity.google_signin',
            resourceType: 'account',
            resourceId: account.id,
            metadata: { provider: 'google', hd: verified.hd },
          },
        })
        .catch(() => null);

      const issued = await this.identityService.issueAuthenticatedSessionForAccount(
        account,
        'Signed in cleanly with IITM Google.',
      );

      return {
        outcome: 'authenticated' as const,
        returnPath: sanitizeOAuthReturnPath(txRecord.returnPath),
        ...issued,
      };
    }

    // Verified IITM Google Workspace identity matching an existing account's institutional email:
    // auto-link atomically only when no different Google `sub` is already bound to that account.
    const existingAccountByEmail = await this.prisma.account
      .findUnique({
        where: { email: verified.email },
        include: {
          eligibility: true,
          profile: true,
          externalIdentities: { where: { provider: 'google' } },
        },
      })
      .catch(() => null);

    if (existingAccountByEmail) {
      if (existingAccountByEmail.deletedAt || existingAccountByEmail.accountStatus === 'suspended') {
        throw new ForbiddenException({
          code: 'ACCOUNT_SUSPENDED',
          message: 'This institutional account is closed or suspended.',
        });
      }

      const existingGoogle = existingAccountByEmail.externalIdentities?.[0];
      if (existingGoogle && existingGoogle.providerSubject !== verified.sub) {
        throw new ConflictException({
          code: 'ACCOUNT_HAS_GOOGLE',
          message: 'This SayMyName account is already linked to a different Google identity.',
        });
      }

      let linkedAccount = existingAccountByEmail;
      if (!existingGoogle) {
        const existingElig = existingAccountByEmail.eligibility;
        const autoLinkEligData: Record<string, any> = {};
        if (existingElig) {
          if (
            parsedIdentity.programmeFamily &&
            (!existingElig.programmeFamily ||
              (existingElig.studentStatus !== 'approved' &&
                existingElig.programmeFamily !== parsedIdentity.programmeFamily))
          ) {
            autoLinkEligData.programmeFamily = parsedIdentity.programmeFamily;
            autoLinkEligData.programmeSource = parsedIdentity.programmeSource;
          }
          if (
            !existingElig.admissionYear &&
            parsedIdentity.admissionYear &&
            parsedIdentity.entryTermName
          ) {
            autoLinkEligData.admissionYear = parsedIdentity.admissionYear;
            autoLinkEligData.entryTerm = parsedIdentity.entryTermName;
            autoLinkEligData.cohortSource = parsedIdentity.cohortSource;
            autoLinkEligData.emailParserVersion = parsedIdentity.parserVersion;
          }
          if (
            (existingElig.studentStatus === 'not_started' ||
              existingElig.studentStatus === 'pending') &&
            existingElig.ageStatus !== 'rejected' &&
            (parsedIdentity.programmeFamily || existingElig.programmeFamily)
          ) {
            autoLinkEligData.studentStatus = 'approved';
            autoLinkEligData.studentVerifiedAt = now;
            autoLinkEligData.credentialSource = 'IITM_ISSUED_STUDENT_EMAIL';
            autoLinkEligData.credentialVerifiedAt = now;
            if (existingElig.ageStatus === 'approved') {
              autoLinkEligData.discoveryEligible = true;
              autoLinkEligData.verifiedAt = existingElig.verifiedAt || now;
              autoLinkEligData.verifiedBy =
                existingElig.verifiedBy || 'IITM_ISSUED_STUDENT_EMAIL';
            }
          }
        }

        const promoteActive =
          (autoLinkEligData.discoveryEligible === true ||
            (existingElig?.ageStatus === 'approved' &&
              existingElig?.studentStatus === 'approved')) &&
          existingAccountByEmail.accountStatus !== 'suspended' &&
          !existingAccountByEmail.deletedAt;

        try {
          linkedAccount = await this.prisma.$transaction(async (tx) => {
            const createdIdentity = await tx.externalIdentity.create({
              data: {
                accountId: existingAccountByEmail.id,
                provider: 'google',
                providerSubject: verified.sub,
                providerEmail: verified.email,
                providerEmailVerified: true,
                hostedDomain: verified.hd,
                linkedAt: now,
                lastUsedAt: now,
              },
            });

            if (autoLinkEligData.studentStatus === 'approved') {
              await tx.verificationCase
                .updateMany({
                  where: {
                    accountId: existingAccountByEmail.id,
                    checkType: 'student_enrolment',
                    status: 'pending',
                  },
                  data: { status: 'approved', decidedAt: now },
                })
                .catch(() => null);
            }

            if (!existingAccountByEmail.emailVerifiedAt || Object.keys(autoLinkEligData).length > 0) {
              return tx.account.update({
                where: { id: existingAccountByEmail.id },
                data: {
                  ...(!existingAccountByEmail.emailVerifiedAt
                    ? {
                        emailVerifiedAt: now,
                        emailVerificationMethod:
                          existingAccountByEmail.emailVerificationMethod || 'google_workspace_oidc',
                      }
                    : {}),
                  ...(promoteActive
                    ? { accountStatus: 'active' }
                    : existingAccountByEmail.accountStatus === 'registered'
                      ? { accountStatus: 'pending_verification' }
                      : {}),
                  ...(Object.keys(autoLinkEligData).length > 0
                    ? {
                        eligibility: {
                          update: autoLinkEligData,
                        },
                      }
                    : {}),
                },
                include: {
                  eligibility: true,
                  profile: true,
                  externalIdentities: { where: { provider: 'google' } },
                },
              });
            }

            return {
              ...existingAccountByEmail,
              externalIdentities: [createdIdentity],
            };
          });
        } catch (err: any) {
          if (err?.code === 'P2002') {
            throw new ConflictException({
              code: 'ACCOUNT_HAS_GOOGLE',
              message: 'This account is already connected to a Google identity. Please retry signing in.',
            });
          }
          throw err;
        }
      }

      await this.prisma.auditEvent
        .create({
          data: {
            actorId: linkedAccount.id,
            action: 'identity.google_autolink_signin',
            resourceType: 'account',
            resourceId: linkedAccount.id,
            metadata: { provider: 'google', hd: verified.hd },
          },
        })
        .catch(() => null);

      const issued = await this.identityService.issueAuthenticatedSessionForAccount(
        linkedAccount,
        'Signed in cleanly with IITM Google.',
      );

      return {
        outcome: 'authenticated' as const,
        returnPath: sanitizeOAuthReturnPath(txRecord.returnPath),
        ...issued,
      };
    }

    const birthdayResult: GoogleBirthdayResult = hasBirthdayReadScope(grantedScope)
      ? await fetchBirthdayFn({ accessToken, grantedScope, referenceDate: now })
      : {
          permissionStatus:
            cfg.birthdayScopeEnabled && txRecord.intent === 'signup' ? 'denied' : 'not_requested',
          dateOfBirth: null,
        };

    const calculatedAge = birthdayResult.dateOfBirth
      ? calculateAgeYearsInTimeZone(birthdayResult.dateOfBirth, 'Asia/Kolkata', now)
      : null;

    let parsedDobDate: Date | null = null;
    if (birthdayResult.dateOfBirth) {
      const m = birthdayResult.dateOfBirth.match(/^(\d{4})-(\d{2})-(\d{2})$/);
      if (m) {
        parsedDobDate = new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3])));
      }
    }

    const isUnder18 = calculatedAge !== null && calculatedAge < 18;
    const isAdultFromGoogle = calculatedAge !== null && calculatedAge >= 18;
    const ageStatus = isUnder18 ? 'rejected' : isAdultFromGoogle ? 'approved' : 'not_started';
    const dobSource = birthdayResult.dateOfBirth ? 'GOOGLE_PROFILE_BIRTHDAY' : null;
    const studentAutoApproved = !isUnder18 && parsedIdentity.programmeFamily !== null;
    const studentStatus = studentAutoApproved ? 'approved' : 'not_started';
    const bothApproved = ageStatus === 'approved' && studentStatus === 'approved';
    const nextReturnPath =
      txRecord.intent === 'signup' || !bothApproved
        ? '/onboarding'
        : sanitizeOAuthReturnPath(txRecord.returnPath);

    let createdAccount: any;
    try {
      createdAccount = await this.prisma.$transaction(async (tx) => {
        const account = await tx.account.create({
          data: {
            authSubject: `iitm_${this.crypto.sha256(verified.email).substring(0, 16)}`,
            email: verified.email,
            passwordHash: null,
            emailVerifiedAt: now,
            emailVerificationMethod: 'google_workspace_oidc',
            accountStatus: bothApproved ? 'active' : 'pending_verification',
            displayName: null,
            externalIdentities: {
              create: {
                provider: 'google',
                providerSubject: verified.sub,
                providerEmail: verified.email,
                providerEmailVerified: true,
                hostedDomain: verified.hd,
                linkedAt: now,
                lastUsedAt: now,
              },
            },
            eligibility: {
              create: {
                ageStatus,
                studentStatus,
                programmeFamily: parsedIdentity.programmeFamily,
                programmeSource: parsedIdentity.programmeSource,
                pathwayCode: null,
                admissionYear: parsedIdentity.admissionYear,
                entryTerm: parsedIdentity.entryTermName,
                cohortSource: parsedIdentity.cohortSource,
                emailParserVersion: parsedIdentity.parserVersion,
                dateOfBirth: parsedDobDate,
                dobSource,
                dobPermissionStatus: birthdayResult.permissionStatus,
                credentialSource: studentAutoApproved ? 'IITM_ISSUED_STUDENT_EMAIL' : null,
                credentialVerifiedAt: studentAutoApproved ? now : null,
                discoveryEligible: bothApproved,
                ageVerifiedAt: isAdultFromGoogle ? now : null,
                studentVerifiedAt: studentAutoApproved ? now : null,
                verifiedAt: bothApproved ? now : null,
                verifiedBy: bothApproved ? 'IITM_ISSUED_STUDENT_EMAIL' : null,
              },
            },
          },
          include: {
            eligibility: true,
            profile: true,
            externalIdentities: { where: { provider: 'google' } },
          },
        });

        if (isUnder18) {
          await tx.verificationCase.create({
            data: {
              accountId: account.id,
              checkType: 'age',
              providerCode: 'google_profile_birthday',
              status: 'rejected',
              reasonCode: 'under_minimum_age',
              reviewedAt: now,
              decidedAt: now,
              rejectionReason:
                'Google profile birth date does not meet the strict 18+ minimum age requirement.',
            },
          });
          await tx.auditEvent.create({
            data: {
              actorId: account.id,
              action: 'verification.age_rejected_under18',
              resourceType: 'verification_case',
              metadata: { checkType: 'age', dobSource: 'GOOGLE_PROFILE_BIRTHDAY' },
            },
          });
        } else if (isAdultFromGoogle) {
          await tx.verificationCase.create({
            data: {
              accountId: account.id,
              checkType: 'age',
              providerCode: 'google_profile_birthday',
              status: 'approved',
              reviewedAt: now,
              decidedAt: now,
            },
          });
        }

        if (studentAutoApproved) {
          await tx.verificationCase.create({
            data: {
              accountId: account.id,
              checkType: 'student_enrolment',
              providerCode: 'iitm_issued_student_email',
              status: 'approved',
              reviewedAt: now,
              decidedAt: now,
            },
          });
        }

        await tx.auditEvent.create({
          data: {
            actorId: account.id,
            action: 'identity.google_smart_signup',
            resourceType: 'account',
            resourceId: account.id,
            metadata: {
              provider: 'google',
              hd: verified.hd,
              programmeFamily: parsedIdentity.programmeFamily,
              admissionYear: parsedIdentity.admissionYear,
              entryTerm: parsedIdentity.entryTermName,
              parserVersion: parsedIdentity.parserVersion,
              dobPermissionStatus: birthdayResult.permissionStatus,
              dobSource,
              credentialSource: studentAutoApproved ? 'IITM_ISSUED_STUDENT_EMAIL' : null,
            },
          },
        });

        return account;
      });
    } catch (err: any) {
      if (err instanceof HttpException) throw err;
      if (err?.code === 'P2002') {
        throw new ConflictException({
          code: 'GOOGLE_ALREADY_LINKED',
          message: 'This Google account or institutional email is already registered on SayMyName.',
        });
      }
      throw new ServiceUnavailableException(
        'Could not initialize your institutional account right now. Please try again.',
      );
    }

    const issued = await this.identityService.issueAuthenticatedSessionForAccount(
      createdAccount,
      isUnder18
        ? 'Account does not meet the 18+ minimum age requirement.'
        : 'IITM Google identity recognised.',
    );

    return {
      outcome: 'authenticated' as const,
      returnPath: nextReturnPath,
      ...issued,
    };
  }

  private async completeBirthdayRetry(params: {
    accountId: string;
    verified: VerifiedGoogleIdentity;
    birthdayResult: GoogleBirthdayResult;
    now: Date;
    returnPath: string;
  }) {
    const account = await this.prisma.account
      .findUnique({
        where: { id: params.accountId },
        include: {
          eligibility: true,
          profile: true,
          externalIdentities: { where: { provider: 'google' } },
        },
      })
      .catch(() => null);

    if (!account || account.deletedAt || account.accountStatus === 'suspended') {
      throw new ForbiddenException({
        code: 'ACCOUNT_SUSPENDED',
        message: 'Account unavailable.',
      });
    }

    const linkedGoogle = account.externalIdentities?.[0];
    if (!linkedGoogle || linkedGoogle.providerSubject !== params.verified.sub) {
      throw new ForbiddenException({
        code: 'OAUTH_TX_MISMATCH',
        message: 'Use the same linked IITM Google account to retrieve your birthday.',
      });
    }

    if (account.eligibility?.ageStatus === 'rejected') {
      throw new ForbiddenException({
        code: 'UNDER_MINIMUM_AGE',
        message: 'Under-18 accounts are ineligible for Phase 1 access.',
      });
    }

    if (account.eligibility?.ageStatus === 'approved' && account.eligibility?.dateOfBirth) {
      const issued = await this.identityService.issueAuthenticatedSessionForAccount(
        account,
        'Age eligibility already completed.',
      );
      return {
        outcome: 'authenticated' as const,
        returnPath: params.returnPath,
        ...issued,
      };
    }

    const calculatedAge = params.birthdayResult.dateOfBirth
      ? calculateAgeYearsInTimeZone(params.birthdayResult.dateOfBirth, 'Asia/Kolkata', params.now)
      : null;

    let parsedDobDate: Date | null = null;
    if (params.birthdayResult.dateOfBirth) {
      const m = params.birthdayResult.dateOfBirth.match(/^(\d{4})-(\d{2})-(\d{2})$/);
      if (m) {
        parsedDobDate = new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3])));
      }
    }

    const isUnder18 = calculatedAge !== null && calculatedAge < 18;
    const isAdultFromGoogle = calculatedAge !== null && calculatedAge >= 18;
    const nextAgeStatus = isUnder18 ? 'rejected' : isAdultFromGoogle ? 'approved' : 'not_started';
    const nextDobSource = params.birthdayResult.dateOfBirth ? 'GOOGLE_PROFILE_BIRTHDAY' : null;
    const studentApproved = !isUnder18 && account.eligibility?.studentStatus === 'approved';
    const nextDiscoveryEligible = isAdultFromGoogle && studentApproved;

    const updated = await this.prisma.$transaction(async (tx) => {
      await tx.accountEligibility.upsert({
        where: { accountId: account.id },
        create: {
          accountId: account.id,
          ageStatus: nextAgeStatus,
          studentStatus: account.eligibility?.studentStatus || 'not_started',
          dateOfBirth: parsedDobDate,
          dobSource: nextDobSource,
          dobPermissionStatus: params.birthdayResult.permissionStatus,
          discoveryEligible: nextDiscoveryEligible,
          ageVerifiedAt: isAdultFromGoogle ? params.now : null,
          verifiedAt: nextDiscoveryEligible ? params.now : null,
          verifiedBy: nextDiscoveryEligible ? 'IITM_ISSUED_STUDENT_EMAIL' : null,
        },
        update: {
          ageStatus: nextAgeStatus,
          dateOfBirth: parsedDobDate ?? account.eligibility?.dateOfBirth ?? null,
          dobSource: nextDobSource ?? account.eligibility?.dobSource ?? null,
          dobPermissionStatus: params.birthdayResult.permissionStatus,
          discoveryEligible: nextDiscoveryEligible,
          ageVerifiedAt: isAdultFromGoogle ? params.now : account.eligibility?.ageVerifiedAt ?? null,
          verifiedAt: nextDiscoveryEligible ? params.now : account.eligibility?.verifiedAt ?? null,
          verifiedBy: nextDiscoveryEligible
            ? account.eligibility?.verifiedBy || 'IITM_ISSUED_STUDENT_EMAIL'
            : account.eligibility?.verifiedBy ?? null,
        },
      });

      const nextAccount = await tx.account.update({
        where: { id: account.id },
        data: {
          accountStatus: nextDiscoveryEligible ? 'active' : 'pending_verification',
        },
        include: {
          eligibility: true,
          profile: true,
          externalIdentities: { where: { provider: 'google' } },
        },
      });

      if (isUnder18) {
        await tx.verificationCase.create({
          data: {
            accountId: account.id,
            checkType: 'age',
            providerCode: 'google_profile_birthday',
            status: 'rejected',
            reasonCode: 'under_minimum_age',
            reviewedAt: params.now,
            decidedAt: params.now,
            rejectionReason:
              'Google profile birth date does not meet the strict 18+ minimum age requirement.',
          },
        });
      } else if (isAdultFromGoogle) {
        await tx.verificationCase.create({
          data: {
            accountId: account.id,
            checkType: 'age',
            providerCode: 'google_profile_birthday',
            status: 'approved',
            reviewedAt: params.now,
            decidedAt: params.now,
          },
        });
      }

      return nextAccount;
    });

    const issued = await this.identityService.issueAuthenticatedSessionForAccount(
      updated,
      isAdultFromGoogle
        ? '18+ age eligibility verified from your IITM Google profile.'
        : 'Could not retrieve a complete birthday from Google. Enter your date of birth to continue.',
    );

    return {
      outcome: 'authenticated' as const,
      returnPath: params.returnPath,
      ...issued,
    };
  }

  private async completeAccountLinking(params: {
    accountId: string;
    verified: VerifiedGoogleIdentity;
    parsedIdentity: ReturnType<typeof parseIitmInstitutionalEmail>;
    returnPath: string;
  }) {
    const now = new Date();
    try {
      await this.prisma.$transaction(async (tx) => {
        const account = await tx.account.findUnique({
          where: { id: params.accountId },
          include: {
            eligibility: true,
            externalIdentities: { where: { provider: 'google' } },
          },
        });
        if (!account || account.deletedAt || account.accountStatus === 'suspended') {
          throw new ForbiddenException({
            code: 'ACCOUNT_SUSPENDED',
            message: 'Account unavailable for Google linking.',
          });
        }

        if (normalizeInstitutionalEmail(account.email) !== params.verified.email) {
          throw new ConflictException({
            code: 'GOOGLE_EMAIL_MISMATCH',
            message:
              'Connect the IITM Google account matching your registered SayMyName institutional email address.',
          });
        }

        const existingBySubject = await tx.externalIdentity.findUnique({
          where: {
            provider_providerSubject: {
              provider: 'google',
              providerSubject: params.verified.sub,
            },
          },
        });

        if (existingBySubject && existingBySubject.accountId !== account.id) {
          throw new ConflictException({
            code: 'GOOGLE_ALREADY_LINKED',
            message: 'This Google account is already linked to another SayMyName account.',
          });
        }

        const existingForAccount = account.externalIdentities?.[0];
        if (existingForAccount && existingForAccount.providerSubject !== params.verified.sub) {
          throw new ConflictException({
            code: 'ACCOUNT_HAS_GOOGLE',
            message: 'Your account already has a different Google identity connected.',
          });
        }

        if (existingBySubject) {
          await tx.externalIdentity.update({
            where: { id: existingBySubject.id },
            data: {
              lastUsedAt: now,
              providerEmail: params.verified.email,
              providerEmailVerified: true,
              hostedDomain: params.verified.hd,
            },
          });
        } else {
          await tx.externalIdentity.create({
            data: {
              accountId: account.id,
              provider: 'google',
              providerSubject: params.verified.sub,
              providerEmail: params.verified.email,
              providerEmailVerified: true,
              hostedDomain: params.verified.hd,
              linkedAt: now,
              lastUsedAt: now,
            },
          });
        }

        if (account.eligibility) {
          const backfill: Record<string, any> = {};
          if (!account.eligibility.programmeFamily && params.parsedIdentity.programmeFamily) {
            backfill.programmeFamily = params.parsedIdentity.programmeFamily;
            backfill.programmeSource = params.parsedIdentity.programmeSource;
          }
          if (
            !account.eligibility.admissionYear &&
            params.parsedIdentity.admissionYear &&
            params.parsedIdentity.entryTermName
          ) {
            backfill.admissionYear = params.parsedIdentity.admissionYear;
            backfill.entryTerm = params.parsedIdentity.entryTermName;
            backfill.cohortSource = params.parsedIdentity.cohortSource;
            backfill.emailParserVersion = params.parsedIdentity.parserVersion;
          }
          if (Object.keys(backfill).length > 0) {
            await tx.accountEligibility.update({
              where: { accountId: account.id },
              data: backfill,
            });
          }
        }

        await tx.auditEvent.create({
          data: {
            actorId: account.id,
            action: 'identity.google_linked',
            resourceType: 'external_identity',
            resourceId: account.id,
            metadata: { provider: 'google', hd: params.verified.hd },
          },
        });
      });
    } catch (err: any) {
      if (err instanceof HttpException) throw err;
      if (err?.code === 'P2002') {
        throw new ConflictException({
          code: 'GOOGLE_ALREADY_LINKED',
          message: 'This Google account is already connected to another SayMyName account.',
        });
      }
      throw new ServiceUnavailableException('Unable to link Google identity cleanly right now.');
    }

    return {
      outcome: 'linked' as const,
      linked: true,
      returnPath: params.returnPath,
      googleEmailMasked: maskExternalEmail(params.verified.email),
    };
  }

  async getSignupReservationStatus(rawToken: string) {
    if (!rawToken || typeof rawToken !== 'string') {
      return { active: false as const };
    }
    const tokenHash = this.crypto.sha256(rawToken.trim());
    const now = new Date();
    const record = await this.prisma.oAuthTransaction
      .findUnique({ where: { tokenHash } })
      .catch(() => null);

    if (
      !record ||
      record.kind !== 'google_signup_pending' ||
      record.consumedAt ||
      record.expiresAt <= now
    ) {
      return { active: false as const };
    }

    return {
      active: true as const,
      emailHint: maskExternalEmail(record.providerEmail),
      initiatedIntent: record.intent || 'signup',
    };
  }

  async completeGoogleSignup(params: { dto: GoogleCompleteSignupDto; clientKey: string }) {
    await this.enforceRateLimit(`complete_signup:${params.clientKey}`, 10, 600);

    if (!this.identityService.validateIitmEmail(params.dto.email)) {
      throw new BadRequestException(
        'Phase 1 requires an approved IIT Madras non-campus BS study email (@study.iitm.ac.in, @ds.study.iitm.ac.in, @es.study.iitm.ac.in, @ae.study.iitm.ac.in, or @mg.study.iitm.ac.in).',
      );
    }

    const normalizedEmail = normalizeInstitutionalEmail(params.dto.email);
    const sanitizedDisplayName =
      params.dto.displayName &&
      params.dto.displayName.trim().length > 0 &&
      !isPrivateIdentifierLike(params.dto.displayName)
        ? params.dto.displayName.trim().slice(0, 50)
        : null;

    const now = new Date();
    const reservationHash = this.crypto.sha256(params.dto.signupReservationToken.trim());
    const reservation = await this.prisma.oAuthTransaction
      .findUnique({ where: { tokenHash: reservationHash } })
      .catch(() => null);

    if (
      !reservation ||
      reservation.kind !== 'google_signup_pending' ||
      reservation.consumedAt ||
      reservation.expiresAt <= now ||
      !reservation.providerSubject
    ) {
      throw new UnauthorizedException({
        code: 'OAUTH_STATE_INVALID',
        message: 'Your Google onboarding session expired. Please authenticate with Google again.',
      });
    }

    const existingGoogle = await this.prisma.externalIdentity
      .findUnique({
        where: {
          provider_providerSubject: {
            provider: 'google',
            providerSubject: reservation.providerSubject,
          },
        },
      })
      .catch(() => null);

    if (existingGoogle) {
      throw new ConflictException({
        code: 'GOOGLE_ALREADY_LINKED',
        message: 'This Google account is already connected to a SayMyName account. Sign in with Google instead.',
      });
    }

    const existingAccount = await this.prisma.account
      .findUnique({
        where: { email: normalizedEmail },
        include: { externalIdentities: { where: { provider: 'google' } } },
      })
      .catch(() => null);

    if (
      existingAccount &&
      (existingAccount.emailVerifiedAt || existingAccount.accountStatus === 'active')
    ) {
      throw new ConflictException(
        'An account already exists with this institutional email. Please sign in and connect Google from Account Security.',
      );
    }

    if (
      existingAccount &&
      existingAccount.externalIdentities &&
      existingAccount.externalIdentities.some(
        (id: any) => id.providerSubject !== reservation.providerSubject,
      )
    ) {
      throw new ConflictException(
        'This institutional email already has an active registration with another identity. Complete OTP or use Forgot Password.',
      );
    }

    const latestChallenge = await this.prisma.otpChallenge
      .findFirst({
        where: { email: normalizedEmail, purpose: 'email_verification' },
        orderBy: { createdAt: 'desc' },
      })
      .catch(() => null);

    if (latestChallenge && Date.now() - latestChallenge.lastSentAt.getTime() < OTP_COOLDOWN_MS) {
      const waitSec = Math.ceil(
        (OTP_COOLDOWN_MS - (Date.now() - latestChallenge.lastSentAt.getTime())) / 1000,
      );
      throw new HttpException(
        `Please wait ${waitSec} seconds before requesting another verification code.`,
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }

    const otp = this.identityService.generateOtpCode();
    const codeHash = this.crypto.hashChallengeCode(otp, normalizedEmail, 'email_verification');
    const otpExpiresAt = new Date(now.getTime() + OTP_EXPIRY_MS);

    try {
      await this.prisma.$transaction(async (tx) => {
        const claimed = await tx.oAuthTransaction.updateMany({
          where: { id: reservation.id, consumedAt: null },
          data: { consumedAt: now },
        });
        if (claimed.count !== 1) {
          throw new ConflictException('This Google onboarding step has already been submitted.');
        }

        const account = existingAccount
          ? await tx.account.update({
              where: { id: existingAccount.id },
              data: {
                displayName: sanitizedDisplayName ?? existingAccount.displayName,
                accountStatus: 'registered',
              },
            })
          : await tx.account.create({
              data: {
                authSubject: `iitm_${this.crypto.sha256(normalizedEmail).substring(0, 16)}`,
                email: normalizedEmail,
                passwordHash: null,
                emailVerifiedAt: null,
                accountStatus: 'registered',
                displayName: sanitizedDisplayName,
                eligibility: {
                  create: {
                    ageStatus: 'not_started',
                    studentStatus: 'not_started',
                    discoveryEligible: false,
                  },
                },
              },
            });

        await tx.externalIdentity.create({
          data: {
            accountId: account.id,
            provider: 'google',
            providerSubject: reservation.providerSubject!,
            providerEmail: reservation.providerEmail,
            providerEmailVerified: Boolean(reservation.providerEmailVerified),
            linkedAt: now,
            lastUsedAt: now,
          },
        });

        await tx.otpChallenge.updateMany({
          where: { email: normalizedEmail, purpose: 'email_verification', consumedAt: null },
          data: { consumedAt: now },
        });

        await tx.otpChallenge.create({
          data: {
            accountId: account.id,
            email: normalizedEmail,
            purpose: 'email_verification',
            codeHash,
            attempts: 0,
            maxAttempts: 5,
            expiresAt: otpExpiresAt,
            lastSentAt: now,
          },
        });

        await tx.auditEvent.create({
          data: {
            actorId: account.id,
            action: 'identity.google_signup_started',
            resourceType: 'account',
            resourceId: account.id,
            metadata: { provider: 'google' },
          },
        });
      });
    } catch (err: any) {
      if (err instanceof HttpException) throw err;
      if (err?.code === 'P2002') {
        throw new ConflictException(
          'This Google identity or institutional email is already linked to another registration.',
        );
      }
      throw new ServiceUnavailableException('Unable to complete Google registration right now.');
    }

    await this.identityService.dispatchOtpEmail(normalizedEmail, otp);

    return {
      message: 'Verification code dispatched to your institutional IITM BS email address.',
      email: normalizedEmail,
      cooldownSeconds: 60,
      ...(this.identityService.isDevOtpExposed() ? { devOtp: otp } : {}),
    };
  }

  async unlinkGoogle(params: { accountId: string; dto: GoogleUnlinkDto }) {
    await this.enforceRateLimit(`unlink:${params.accountId}`, 10, 900);

    const account = await this.prisma.account
      .findUnique({
        where: { id: params.accountId },
        include: { externalIdentities: { where: { provider: 'google' } } },
      })
      .catch(() => null);

    if (!account || account.deletedAt || account.accountStatus === 'suspended') {
      throw new UnauthorizedException('Account unavailable.');
    }

    if (!account.externalIdentities || account.externalIdentities.length === 0) {
      throw new BadRequestException('No Google account is currently connected.');
    }

    if (!account.passwordHash) {
      throw new BadRequestException(
        'Set an account password in Account Security before disconnecting Google so you do not lose access.',
      );
    }

    const passwordMatches = await this.crypto.verifyPasswordAsync(
      params.dto.currentPassword,
      account.passwordHash,
    );
    if (!passwordMatches) {
      throw new UnauthorizedException('Current password did not match.');
    }

    await this.prisma.$transaction(async (tx) => {
      await tx.externalIdentity.deleteMany({
        where: { accountId: account.id, provider: 'google' },
      });
      await tx.auditEvent.create({
        data: {
          actorId: account.id,
          action: 'identity.google_unlinked',
          resourceType: 'account',
          resourceId: account.id,
        },
      });
    });

    return {
      unlinked: true,
      message: 'Google sign-in has been disconnected. Continue signing in with your institutional email and password.',
    };
  }

  async setAccountPassword(params: { accountId: string; dto: SetAccountPasswordDto }) {
    await this.enforceRateLimit(`set_password:${params.accountId}`, 6, 900);

    const account = await this.prisma.account
      .findUnique({
        where: { id: params.accountId },
        include: {
          sessions: {
            where: { revokedAt: null },
            orderBy: { createdAt: 'desc' },
            take: 1,
          },
          externalIdentities: { where: { provider: 'google' } },
        },
      })
      .catch(() => null);

    if (!account || account.deletedAt || account.accountStatus === 'suspended') {
      throw new UnauthorizedException('Account unavailable.');
    }

    if (!account.emailVerifiedAt) {
      throw new ForbiddenException('Verify your institutional email before setting a password.');
    }

    if (account.passwordHash) {
      throw new ConflictException(
        'A password is already configured for this account. Use Reset Password to change it.',
      );
    }

    const latestSession = account.sessions?.[0];
    const recentGoogleUse = account.externalIdentities?.[0]?.lastUsedAt;
    const nowMs = Date.now();
    const recentEnough =
      (latestSession && nowMs - new Date(latestSession.createdAt).getTime() <= STEP_UP_WINDOW_MS) ||
      (recentGoogleUse && nowMs - new Date(recentGoogleUse).getTime() <= STEP_UP_WINDOW_MS);

    if (!recentEnough) {
      throw new ForbiddenException(
        'For your security, sign in again with Google recently or use Reset Password via institutional email to set a local password.',
      );
    }

    const newHash = await this.crypto.hashPasswordAsync(params.dto.newPassword);

    await this.prisma.$transaction(async (tx) => {
      await tx.account.update({
        where: { id: account.id },
        data: { passwordHash: newHash },
      });
      await tx.auditEvent.create({
        data: {
          actorId: account.id,
          action: 'identity.password_established',
          resourceType: 'account',
          resourceId: account.id,
        },
      });
    });

    return {
      hasPassword: true,
      message:
        'Account password configured cleanly. You can now sign in with either Google or your institutional email and password.',
    };
  }
}
