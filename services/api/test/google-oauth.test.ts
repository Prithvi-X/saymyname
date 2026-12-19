import { describe, test } from 'node:test';
import * as assert from 'node:assert/strict';
import * as crypto from 'crypto';
import * as jose from 'jose';
import { AccountLifecycleState, ProgrammeFamily } from '@saymyname/contracts';
import {
  calculateAgeYearsInTimeZone,
  isApprovedIitmBsEmail,
  isApprovedIitmGoogleWorkspaceIdentity,
  parseIitmInstitutionalEmail,
} from '@saymyname/validation';
import { CryptoService } from '../src/modules/identity/security/crypto.service';
import { IdentityService } from '../src/modules/identity/identity.service';
import { GoogleOAuthService } from '../src/modules/identity/google-oauth.service';
import { VerificationService } from '../src/modules/verification/verification.service';
import {
  GoogleOAuthConfig,
  resolveGoogleOAuthConfig,
} from '../src/modules/identity/google-oauth.config';
import { verifyGoogleIdToken } from '../src/modules/identity/google-oidc-verifier';
import {
  fetchGoogleProfileBirthday,
  GOOGLE_BIRTHDAY_SCOPE,
  parseGooglePeopleBirthdaysResponse,
} from '../src/modules/identity/google-people.client';

const TEST_CLIENT_ID = '1234567890-saymyname-test.apps.googleusercontent.com';
const TEST_CLIENT_SECRET = 'synthetic-google-secret-never-real';
const TEST_REDIRECT_URI = 'http://localhost:3005/api/auth/google/callback';

function buildTestOAuthConfig(overrides: Partial<GoogleOAuthConfig> = {}): GoogleOAuthConfig {
  return {
    enabled: true,
    clientId: TEST_CLIENT_ID,
    clientSecret: TEST_CLIENT_SECRET,
    redirectUri: TEST_REDIRECT_URI,
    birthdayScopeEnabled: true,
    oauthHdHint: null,
    allowedDomains: [],
    allowedHostedDomains: [],
    provisionalTermsEnabled: false,
    configError: null,
    ...overrides,
  };
}

function createGoogleOAuthMockPrisma() {
  const accounts: any[] = [];
  const eligibilities: any[] = [];
  const externalIdentities: any[] = [];
  const oauthTransactions: any[] = [];
  const otpChallenges: any[] = [];
  const appSessions: any[] = [];
  const verificationCases: any[] = [];
  const auditEvents: any[] = [];

  const hydrateAccount = (acc: any) => {
    if (!acc) return null;
    return {
      ...acc,
      eligibility: eligibilities.find((e) => e.accountId === acc.id) || null,
      profile: acc.profile || null,
      externalIdentities: externalIdentities.filter((ex) => ex.accountId === acc.id),
      sessions: appSessions
        .filter((s) => s.accountId === acc.id && !s.revokedAt)
        .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime()),
    };
  };

  const client: any = {
    state: {
      accounts,
      eligibilities,
      externalIdentities,
      oauthTransactions,
      otpChallenges,
      appSessions,
      verificationCases,
      auditEvents,
    },
    account: {
      findUnique: async ({ where }: any) => {
        const found = accounts.find(
          (a) => (where.id && a.id === where.id) || (where.email && a.email === where.email),
        );
        return hydrateAccount(found);
      },
      create: async ({ data }: any) => {
        if (accounts.some((a) => a.email === data.email)) {
          const err: any = new Error('Unique email');
          err.code = 'P2002';
          throw err;
        }
        const rec = {
          id: crypto.randomUUID(),
          authSubject: data.authSubject,
          email: data.email,
          passwordHash: data.passwordHash ?? null,
          emailVerifiedAt: data.emailVerifiedAt ?? null,
          emailVerificationMethod: data.emailVerificationMethod ?? null,
          accountStatus: data.accountStatus || 'registered',
          displayName: data.displayName ?? null,
          deletedAt: null,
          createdAt: new Date(),
          updatedAt: new Date(),
        };
        accounts.push(rec);
        if (data.eligibility?.create) {
          eligibilities.push({
            accountId: rec.id,
            ...data.eligibility.create,
          });
        }
        if (data.externalIdentities?.create) {
          await client.externalIdentity.create({
            data: {
              accountId: rec.id,
              ...data.externalIdentities.create,
            },
          });
        }
        return hydrateAccount(rec);
      },
      update: async ({ where, data }: any) => {
        const rec = accounts.find((a) => a.id === where.id);
        if (!rec) return null;
        const { eligibility, ...scalarData } = data;
        Object.assign(rec, scalarData, { updatedAt: new Date() });
        if (eligibility?.update) {
          const elig = eligibilities.find((e) => e.accountId === rec.id);
          if (elig) Object.assign(elig, eligibility.update);
        }
        return hydrateAccount(rec);
      },
    },
    accountEligibility: {
      findUnique: async ({ where }: any) =>
        eligibilities.find((e) => e.accountId === where.accountId) || null,
      create: async ({ data }: any) => {
        eligibilities.push(data);
        return data;
      },
      update: async ({ where, data }: any) => {
        const elig = eligibilities.find((e) => e.accountId === where.accountId);
        if (elig) Object.assign(elig, data);
        return elig;
      },
      upsert: async ({ where, create, update }: any) => {
        let elig = eligibilities.find((e) => e.accountId === where.accountId);
        if (!elig) {
          elig = { ...create };
          eligibilities.push(elig);
        } else {
          Object.assign(elig, update);
        }
        return elig;
      },
    },
    externalIdentity: {
      findUnique: async ({ where }: any) => {
        let hit: any = null;
        if (where.provider_providerSubject) {
          hit = externalIdentities.find(
            (e) =>
              e.provider === where.provider_providerSubject.provider &&
              e.providerSubject === where.provider_providerSubject.providerSubject,
          );
        } else if (where.accountId_provider) {
          hit = externalIdentities.find(
            (e) =>
              e.accountId === where.accountId_provider.accountId &&
              e.provider === where.accountId_provider.provider,
          );
        }
        if (!hit) return null;
        return {
          ...hit,
          account: hydrateAccount(accounts.find((a) => a.id === hit.accountId)),
        };
      },
      create: async ({ data }: any) => {
        const dupSub = externalIdentities.some(
          (e) => e.provider === data.provider && e.providerSubject === data.providerSubject,
        );
        const dupAcc = externalIdentities.some(
          (e) => e.accountId === data.accountId && e.provider === data.provider,
        );
        if (dupSub || dupAcc) {
          const err: any = new Error('Unique external identity violation');
          err.code = 'P2002';
          throw err;
        }
        const rec = {
          id: crypto.randomUUID(),
          createdAt: new Date(),
          updatedAt: new Date(),
          ...data,
        };
        externalIdentities.push(rec);
        return rec;
      },
      update: async ({ where, data }: any) => {
        const hit = externalIdentities.find((e) => e.id === where.id);
        if (hit) Object.assign(hit, data, { updatedAt: new Date() });
        return hit;
      },
      deleteMany: async ({ where }: any) => {
        let count = 0;
        for (let i = externalIdentities.length - 1; i >= 0; i--) {
          if (
            externalIdentities[i].accountId === where.accountId &&
            externalIdentities[i].provider === where.provider
          ) {
            externalIdentities.splice(i, 1);
            count += 1;
          }
        }
        return { count };
      },
    },
    oAuthTransaction: {
      findUnique: async ({ where }: any) =>
        oauthTransactions.find((t) => t.tokenHash === where.tokenHash) || null,
      create: async ({ data }: any) => {
        const rec = { id: crypto.randomUUID(), createdAt: new Date(), consumedAt: null, ...data };
        oauthTransactions.push(rec);
        return rec;
      },
      updateMany: async ({ where, data }: any) => {
        let count = 0;
        for (const tx of oauthTransactions) {
          if (tx.id === where.id && (where.consumedAt !== null || tx.consumedAt === null)) {
            Object.assign(tx, data);
            count += 1;
          }
        }
        return { count };
      },
    },
    verificationCase: {
      create: async ({ data }: any) => {
        const rec = { id: crypto.randomUUID(), createdAt: new Date(), ...data };
        verificationCases.push(rec);
        return rec;
      },
    },
    otpChallenge: {
      findFirst: async ({ where }: any) => {
        const matches = otpChallenges
          .filter(
            (c) =>
              c.email === where.email &&
              c.purpose === where.purpose &&
              (where.consumedAt !== null || c.consumedAt === null),
          )
          .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
        return matches[0] || null;
      },
      updateMany: async ({ where, data }: any) => {
        let count = 0;
        for (const c of otpChallenges) {
          if (c.email === where.email && c.purpose === where.purpose && c.consumedAt === null) {
            Object.assign(c, data);
            count += 1;
          }
        }
        return { count };
      },
      create: async ({ data }: any) => {
        const rec = { id: crypto.randomUUID(), createdAt: new Date(), consumedAt: null, ...data };
        otpChallenges.push(rec);
        return rec;
      },
      update: async ({ where, data }: any) => {
        const rec = otpChallenges.find((c) => c.id === where.id);
        if (rec) Object.assign(rec, data);
        return rec;
      },
    },
    appSession: {
      create: async ({ data }: any) => {
        const rec = { id: crypto.randomUUID(), createdAt: new Date(), revokedAt: null, ...data };
        appSessions.push(rec);
        return rec;
      },
      updateMany: async ({ where, data }: any) => {
        let count = 0;
        for (const s of appSessions) {
          if (s.accountId === where.accountId && s.revokedAt === null) {
            Object.assign(s, data);
            count += 1;
          }
        }
        return { count };
      },
    },
    auditEvent: {
      create: async ({ data }: any) => {
        auditEvents.push(data);
        return data;
      },
    },
    $transaction: async (fn: any) => fn(client),
  };

  return client;
}

describe('IITM Smart Identity, OIDC, Email Parser & Birthday Verification Tests', () => {
  test('Feature configuration gate remains safely disabled unless complete & valid', () => {
    assert.deepEqual(
      resolveGoogleOAuthConfig({ NODE_ENV: 'production' } as NodeJS.ProcessEnv),
      {
        enabled: false,
        clientId: '',
        clientSecret: '',
        redirectUri: '',
        birthdayScopeEnabled: false,
        oauthHdHint: null,
        allowedDomains: [],
        allowedHostedDomains: [],
        provisionalTermsEnabled: false,
        configError: null,
      },
    );

    const missingCreds = resolveGoogleOAuthConfig({
      NODE_ENV: 'production',
      GOOGLE_OAUTH_ENABLED: 'true',
    } as NodeJS.ProcessEnv);
    assert.equal(missingCreds.enabled, false);
    assert.match(missingCreds.configError || '', /missing required environment variable/i);

    const httpInProd = resolveGoogleOAuthConfig({
      NODE_ENV: 'production',
      GOOGLE_OAUTH_ENABLED: 'true',
      GOOGLE_OAUTH_CLIENT_ID: TEST_CLIENT_ID,
      GOOGLE_OAUTH_CLIENT_SECRET: TEST_CLIENT_SECRET,
      GOOGLE_OAUTH_REDIRECT_URI: 'http://saymyname.in/api/auth/google/callback',
    } as NodeJS.ProcessEnv);
    assert.equal(httpInProd.enabled, false);
    assert.match(httpInProd.configError || '', /HTTPS in production/);

    const validLocal = resolveGoogleOAuthConfig({
      NODE_ENV: 'development',
      GOOGLE_OAUTH_ENABLED: 'true',
      GOOGLE_OAUTH_CLIENT_ID: TEST_CLIENT_ID,
      GOOGLE_OAUTH_CLIENT_SECRET: TEST_CLIENT_SECRET,
      GOOGLE_OAUTH_REDIRECT_URI: TEST_REDIRECT_URI,
    } as NodeJS.ProcessEnv);
    assert.equal(validLocal.enabled, true);
    assert.equal(validLocal.birthdayScopeEnabled, true);
    assert.equal(validLocal.configError, null);
  });

  test('verifyGoogleIdToken enforces signature, iss, aud, exp, nonce, sub, email_verified, and returns hd', async () => {
    const { publicKey, privateKey } = await jose.generateKeyPair('RS256');
    const wrongKeys = await jose.generateKeyPair('RS256');
    const jwk = await jose.exportJWK(publicKey);
    jwk.kid = 'google-key-1';
    jwk.alg = 'RS256';
    jwk.use = 'sig';
    const localJwks = jose.createLocalJWKSet({ keys: [jwk] });

    const nonce = 'nonce-secret-123';
    const expectedNonceHash = crypto.createHash('sha256').update(nonce).digest('hex');
    const nowSec = Math.floor(Date.now() / 1000);

    const signToken = async (
      claims: Record<string, any>,
      signingKey = privateKey,
      kid = 'google-key-1',
    ) =>
      new jose.SignJWT(claims)
        .setProtectedHeader({ alg: 'RS256', kid })
        .setIssuedAt(claims.iat ?? nowSec)
        .setExpirationTime(claims.exp ?? nowSec + 300)
        .sign(signingKey);

    const validJwt = await signToken({
      iss: 'https://accounts.google.com',
      aud: TEST_CLIENT_ID,
      azp: TEST_CLIENT_ID,
      sub: 'google-sub-1001',
      email: '26F1001842@ds.study.iitm.ac.in',
      email_verified: true,
      hd: 'DS.study.iitm.ac.in',
      nonce,
    });

    const verified = await verifyGoogleIdToken({
      idToken: validJwt,
      clientId: TEST_CLIENT_ID,
      expectedNonceHash,
      jwks: localJwks,
      nowSeconds: nowSec,
    });
    assert.deepEqual(verified, {
      sub: 'google-sub-1001',
      email: '26f1001842@ds.study.iitm.ac.in',
      emailVerified: true,
      hd: 'ds.study.iitm.ac.in',
    });

    const cases: Array<{ label: string; jwtPromise: Promise<string>; expectedCode: RegExp }> = [
      {
        label: 'invalid signature',
        jwtPromise: signToken(
          {
            iss: 'https://accounts.google.com',
            aud: TEST_CLIENT_ID,
            sub: 'google-sub-1001',
            email: '26f1001842@ds.study.iitm.ac.in',
            email_verified: true,
            nonce,
          },
          wrongKeys.privateKey,
        ),
        expectedCode: /GOOGLE_TOKEN_INVALID|could not be verified/i,
      },
      {
        label: 'wrong issuer',
        jwtPromise: signToken({
          iss: 'https://evil.example',
          aud: TEST_CLIENT_ID,
          sub: 'google-sub-1001',
          email: '26f1001842@ds.study.iitm.ac.in',
          email_verified: true,
          nonce,
        }),
        expectedCode: /GOOGLE_TOKEN_INVALID|could not be verified/i,
      },
      {
        label: 'wrong audience',
        jwtPromise: signToken({
          iss: 'https://accounts.google.com',
          aud: 'other-client.apps.googleusercontent.com',
          sub: 'google-sub-1001',
          email: '26f1001842@ds.study.iitm.ac.in',
          email_verified: true,
          nonce,
        }),
        expectedCode: /GOOGLE_TOKEN_INVALID|could not be verified/i,
      },
      {
        label: 'expired token',
        jwtPromise: signToken({
          iss: 'https://accounts.google.com',
          aud: TEST_CLIENT_ID,
          sub: 'google-sub-1001',
          email: '26f1001842@ds.study.iitm.ac.in',
          email_verified: true,
          nonce,
          exp: nowSec - 600,
        }),
        expectedCode: /GOOGLE_TOKEN_INVALID|could not be verified/i,
      },
      {
        label: 'invalid nonce',
        jwtPromise: signToken({
          iss: 'https://accounts.google.com',
          aud: TEST_CLIENT_ID,
          sub: 'google-sub-1001',
          email: '26f1001842@ds.study.iitm.ac.in',
          email_verified: true,
          nonce: 'wrong-nonce',
        }),
        expectedCode: /nonce/i,
      },
      {
        label: 'missing subject',
        jwtPromise: signToken({
          iss: 'https://accounts.google.com',
          aud: TEST_CLIENT_ID,
          email: '26f1001842@ds.study.iitm.ac.in',
          email_verified: true,
          nonce,
        }),
        expectedCode: /subject/i,
      },
      {
        label: 'unverified email',
        jwtPromise: signToken({
          iss: 'https://accounts.google.com',
          aud: TEST_CLIENT_ID,
          sub: 'google-sub-1001',
          email: '26f1001842@ds.study.iitm.ac.in',
          email_verified: false,
          nonce,
        }),
        expectedCode: /must be verified/i,
      },
      {
        label: 'mismatched azp',
        jwtPromise: signToken({
          iss: 'https://accounts.google.com',
          aud: TEST_CLIENT_ID,
          azp: 'rogue-azp',
          sub: 'google-sub-1001',
          email: '26f1001842@ds.study.iitm.ac.in',
          email_verified: true,
          nonce,
        }),
        expectedCode: /authorized party/i,
      },
    ];

    for (const testCase of cases) {
      await assert.rejects(
        verifyGoogleIdToken({
          idToken: await testCase.jwtPromise,
          clientId: TEST_CLIENT_ID,
          expectedNonceHash,
          jwks: localJwks,
          nowSeconds: nowSec,
        }),
        testCase.expectedCode,
        `Expected failure for ${testCase.label}`,
      );
    }
  });

  test('IITM Institutional Workspace check and Email Parser infer programme, year 2026 & January term cleanly', () => {
    const parsedDs = parseIitmInstitutionalEmail('26f1001842@ds.study.iitm.ac.in', {
      referenceDate: new Date('2026-12-17T08:00:00Z'),
    });
    assert.equal(parsedDs.validInstitutionalEmail, true);
    assert.equal(parsedDs.programmeCode, 'ds');
    assert.equal(parsedDs.programmeFamily, ProgrammeFamily.DATA_SCIENCE_APPLICATIONS);
    assert.equal(parsedDs.programmeName, 'BS in Data Science and Applications');
    assert.equal(parsedDs.admissionYear, 2026);
    assert.equal(parsedDs.entryTermCode, 'f1');
    assert.equal(parsedDs.entryTermName, 'January');
    assert.equal(parsedDs.confidence, 'validated');
    assert.equal(parsedDs.hasPrivateNumericSequence, true);
    // Sequence number is never exposed anywhere in parsed output
    assert.equal(JSON.stringify(parsedDs).includes('001842'), false);

    // Other approved programme domains
    assert.equal(
      parseIitmInstitutionalEmail('25f1000123@es.study.iitm.ac.in', {
        referenceDate: new Date('2026-12-17T08:00:00Z'),
      }).programmeFamily,
      ProgrammeFamily.ELECTRONIC_SYSTEMS,
    );
    assert.equal(
      parseIitmInstitutionalEmail('26f1000234@ae.study.iitm.ac.in', {
        referenceDate: new Date('2026-12-17T08:00:00Z'),
      }).programmeFamily,
      ProgrammeFamily.AERONAUTICS_SPACE,
    );
    assert.equal(
      parseIitmInstitutionalEmail('26f1000345@mg.study.iitm.ac.in', {
        referenceDate: new Date('2026-12-17T08:00:00Z'),
      }).programmeFamily,
      ProgrammeFamily.MANAGEMENT_DATA_SCIENCE,
    );

    // Provisional term f2 remains unset unless provisional terms flag is enabled
    const f2Default = parseIitmInstitutionalEmail('25f2000111@ds.study.iitm.ac.in', {
      referenceDate: new Date('2026-12-17T08:00:00Z'),
    });
    assert.equal(f2Default.programmeFamily, ProgrammeFamily.DATA_SCIENCE_APPLICATIONS);
    assert.equal(f2Default.admissionYear, null);
    assert.equal(f2Default.diagnostic, 'provisional_term_code');

    const f2Provisional = parseIitmInstitutionalEmail('25f2000111@ds.study.iitm.ac.in', {
      enableProvisionalTerms: true,
      referenceDate: new Date('2026-12-17T08:00:00Z'),
    });
    assert.equal(f2Provisional.admissionYear, 2025);
    assert.equal(f2Provisional.entryTermName, 'May');
    assert.equal(f2Provisional.confidence, 'provisional');

    // Unknown local-part keeps programme detection without inventing cohort
    const unknownPrefix = parseIitmInstitutionalEmail('scholar.name@ds.study.iitm.ac.in', {
      referenceDate: new Date('2026-12-17T08:00:00Z'),
    });
    assert.equal(unknownPrefix.validInstitutionalEmail, true);
    assert.equal(unknownPrefix.programmeFamily, ProgrammeFamily.DATA_SCIENCE_APPLICATIONS);
    assert.equal(unknownPrefix.admissionYear, null);
    assert.equal(unknownPrefix.entryTermName, null);

    // Out-of-range admission year rejected safely
    const futureYear = parseIitmInstitutionalEmail('99f1001842@ds.study.iitm.ac.in', {
      referenceDate: new Date('2026-12-17T08:00:00Z'),
    });
    assert.equal(futureYear.admissionYear, null);
    assert.equal(futureYear.diagnostic, 'admission_year_out_of_range');

    // Workspace hd checks
    assert.equal(
      isApprovedIitmGoogleWorkspaceIdentity({
        email: '26f1001842@ds.study.iitm.ac.in',
        hd: 'study.iitm.ac.in',
      }).valid,
      true,
    );
    assert.equal(
      isApprovedIitmGoogleWorkspaceIdentity({
        email: '26f1001842@ds.study.iitm.ac.in',
        hd: 'ds.study.iitm.ac.in',
      }).valid,
      true,
    );
    assert.equal(
      isApprovedIitmGoogleWorkspaceIdentity({
        email: 'student@gmail.com',
        hd: 'study.iitm.ac.in',
      }).valid,
      false,
    );
    assert.equal(
      isApprovedIitmGoogleWorkspaceIdentity({
        email: '26f1001842@ds.study.iitm.ac.in',
        hd: null,
      }).reasonCode,
      'missing_hosted_domain',
    );
    assert.equal(
      isApprovedIitmGoogleWorkspaceIdentity({
        email: '26f1001842@ds.study.iitm.ac.in',
        hd: 'es.study.iitm.ac.in',
      }).reasonCode,
      'hosted_domain_email_mismatch',
    );
    assert.equal(isApprovedIitmBsEmail('user@evilstudy.iitm.ac.in'), false);
    assert.equal(isApprovedIitmBsEmail('user@smail.iitm.ac.in'), false);
  });

  test('Google People API birthday validator & IST 18+ age boundaries handle complete, partial, invalid, conflicting, and denied responses', async () => {
    const refIst = new Date('2026-12-17T08:00:00Z'); // 2026-12-17 in IST

    // Complete profile birthday
    assert.deepEqual(
      parseGooglePeopleBirthdaysResponse(
        {
          birthdays: [
            { metadata: { source: { type: 'PROFILE' } }, date: { year: 2005, month: 8, day: 14 } },
          ],
        },
        refIst,
      ),
      { permissionStatus: 'granted', dateOfBirth: '2005-08-14' },
    );

    // Partial dates rejected cleanly
    assert.equal(
      parseGooglePeopleBirthdaysResponse(
        { birthdays: [{ metadata: { source: { type: 'PROFILE' } }, date: { year: 0, month: 8, day: 14 } }] },
        refIst,
      ).permissionStatus,
      'partial',
    );
    assert.equal(
      parseGooglePeopleBirthdaysResponse(
        { birthdays: [{ metadata: { source: { type: 'PROFILE' } }, date: { year: 2005, month: 0, day: 14 } }] },
        refIst,
      ).permissionStatus,
      'partial',
    );
    assert.equal(
      parseGooglePeopleBirthdaysResponse(
        { birthdays: [{ metadata: { source: { type: 'PROFILE' } }, date: { year: 2005, month: 8, day: 0 } }] },
        refIst,
      ).permissionStatus,
      'partial',
    );

    // Invalid calendar leap date
    assert.equal(
      parseGooglePeopleBirthdaysResponse(
        { birthdays: [{ metadata: { source: { type: 'PROFILE' } }, date: { year: 2003, month: 2, day: 29 } }] },
        refIst,
      ).permissionStatus,
      'invalid',
    );

    // Wrong source (CONTACT only) ignored
    assert.equal(
      parseGooglePeopleBirthdaysResponse(
        { birthdays: [{ metadata: { source: { type: 'CONTACT' } }, date: { year: 2002, month: 4, day: 10 } }] },
        refIst,
      ).permissionStatus,
      'wrong_source',
    );

    // Conflicting profile birthdays
    assert.equal(
      parseGooglePeopleBirthdaysResponse(
        {
          birthdays: [
            { metadata: { source: { type: 'PROFILE' } }, date: { year: 2002, month: 4, day: 10 } },
            { metadata: { source: { type: 'PROFILE' } }, date: { year: 2003, month: 5, day: 11 } },
          ],
        },
        refIst,
      ).permissionStatus,
      'conflicting',
    );

    // Denied scope and People API failure fallback cleanly
    const denied = await fetchGoogleProfileBirthday({
      accessToken: 'tok',
      grantedScope: 'openid email',
    });
    assert.equal(denied.permissionStatus, 'denied');

    const failedApi = await fetchGoogleProfileBirthday({
      accessToken: 'tok',
      grantedScope: `openid email ${GOOGLE_BIRTHDAY_SCOPE}`,
      fetchImpl: async () => new Response('error', { status: 503 }),
    });
    assert.equal(failedApi.permissionStatus, 'unavailable');

    // Exact 18th birthday boundary in Asia/Kolkata IST (2026-12-17 IST = 2026-12-16T18:30:00Z)
    const justAtIstMidnight = new Date('2026-12-16T18:31:00Z');
    assert.equal(calculateAgeYearsInTimeZone('2008-12-17', 'Asia/Kolkata', justAtIstMidnight), 18);
    assert.equal(calculateAgeYearsInTimeZone('2008-12-18', 'Asia/Kolkata', justAtIstMidnight), 17);
  });

  test('Smart IITM Google signup auto-verifies email, programme, cohort, credential, and 18+ birthday; falls back to manual DOB when denied; blocks personal Gmail & under-18', async () => {
    const prisma = createGoogleOAuthMockPrisma();
    const cryptoSvc = new CryptoService();
    const verSvc = new VerificationService(prisma);
    const idSvc = new IdentityService(prisma, cryptoSvc, verSvc);

    // Existing account with same email to verify IITM Google auto-link sign-in & conflict protection
    const existingAcc = await prisma.account.create({
      data: {
        authSubject: 'existing-sub',
        email: 'existing.peer@ds.study.iitm.ac.in',
        passwordHash: cryptoSvc.hashPassword('ExistingPass123!'),
        emailVerifiedAt: new Date(),
        accountStatus: 'active',
        eligibility: {
          create: { ageStatus: 'approved', studentStatus: 'approved', discoveryEligible: true },
        },
      },
    });

    let mockTokenResp = {
      idToken: 'id-tok',
      accessToken: 'access-tok',
      grantedScope: `openid email ${GOOGLE_BIRTHDAY_SCOPE}`,
    };
    let mockIdentity: any = {
      sub: 'iitm-sub-001',
      email: '26f1001842@ds.study.iitm.ac.in',
      emailVerified: true,
      hd: 'study.iitm.ac.in',
    };
    let mockBirthday: any = {
      permissionStatus: 'granted',
      dateOfBirth: '2004-06-15',
    };

    const googleSvc = new GoogleOAuthService(prisma, cryptoSvc, idSvc, {
      getConfig: () => buildTestOAuthConfig({ oauthHdHint: 'study.iitm.ac.in' }),
      exchangeCode: async ({ codeVerifier }) => {
        assert.ok(codeVerifier.length >= 43);
        return mockTokenResp;
      },
      verifyIdToken: async () => mockIdentity,
      fetchBirthday: async () => mockBirthday,
    });

    // 1. Personal Gmail rejected at institutional boundary
    const sPersonal = await googleSvc.startOAuth({
      dto: { intent: 'signup', returnUrl: 'https://evil.example/steal' },
      clientKey: 'ip-1',
    });
    const personalAuthUrl = new URL(sPersonal.authorizationUrl);
    assert.ok(personalAuthUrl.searchParams.get('scope')?.includes(GOOGLE_BIRTHDAY_SCOPE));
    assert.equal(personalAuthUrl.searchParams.get('hd'), 'study.iitm.ac.in');
    mockIdentity = {
      sub: 'gmail-sub-999',
      email: 'student@gmail.com',
      emailVerified: true,
      hd: null,
    };
    await assert.rejects(
      googleSvc.handleCallback({
        dto: {
          code: 'code-gmail',
          state: personalAuthUrl.searchParams.get('state')!,
          txBindingToken: sPersonal.txBindingToken,
        },
        clientKey: 'ip-1',
      }),
      /official IIT Madras BS Google Workspace accounts/i,
    );

    // 2. Verified IITM Google Workspace identity matching an existing unlinked account auto-links & signs in cleanly
    mockIdentity = {
      sub: 'unseen-sub-for-existing',
      email: existingAcc.email,
      emailVerified: true,
      hd: 'ds.study.iitm.ac.in',
    };
    const sMergeCheck = await googleSvc.startOAuth({
      dto: { intent: 'signin' },
      clientKey: 'ip-1',
    });
    const autoLinkRes: any = await googleSvc.handleCallback({
      dto: {
        code: 'code-merge',
        state: new URL(sMergeCheck.authorizationUrl).searchParams.get('state')!,
        txBindingToken: sMergeCheck.txBindingToken,
      },
      clientKey: 'ip-1',
    });
    assert.equal(autoLinkRes.outcome, 'authenticated');
    assert.equal(autoLinkRes.account.email, existingAcc.email);
    assert.equal(autoLinkRes.account.authMethods?.googleLinked, true);

    // 2b. A different Google `sub` matching the same email is rejected once already linked
    mockIdentity = {
      sub: 'conflicting-sub-for-existing',
      email: existingAcc.email,
      emailVerified: true,
      hd: 'ds.study.iitm.ac.in',
    };
    const sConflictCheck = await googleSvc.startOAuth({
      dto: { intent: 'signin' },
      clientKey: 'ip-1',
    });
    await assert.rejects(
      googleSvc.handleCallback({
        dto: {
          code: 'code-merge-conflict',
          state: new URL(sConflictCheck.authorizationUrl).searchParams.get('state')!,
          txBindingToken: sConflictCheck.txBindingToken,
        },
        clientKey: 'ip-1',
      }),
      /already linked to a different Google identity/i,
    );

    // 3. Full Smart IITM Google Signup with complete birthday -> jumps directly to PROFILE_INCOMPLETE!
    mockIdentity = {
      sub: 'iitm-sub-smart-26',
      email: '26f1001842@ds.study.iitm.ac.in',
      emailVerified: true,
      hd: 'study.iitm.ac.in',
    };
    mockBirthday = { permissionStatus: 'granted', dateOfBirth: '2004-06-15' };
    const sSmart = await googleSvc.startOAuth({
      dto: { intent: 'signup' },
      clientKey: 'ip-1',
    });
    const smartRes: any = await googleSvc.handleCallback({
      dto: {
        code: 'code-smart',
        state: new URL(sSmart.authorizationUrl).searchParams.get('state')!,
        txBindingToken: sSmart.txBindingToken,
      },
      clientKey: 'ip-1',
    });
    assert.equal(smartRes.outcome, 'authenticated');
    assert.equal(smartRes.lifecycleState, AccountLifecycleState.PROFILE_INCOMPLETE);
    assert.equal(smartRes.account.email, '26f1001842@ds.study.iitm.ac.in');
    assert.equal(smartRes.account.eligibility.programmeFamily, ProgrammeFamily.DATA_SCIENCE_APPLICATIONS);
    assert.equal(smartRes.account.eligibility.admissionYear, 2026);
    assert.equal(smartRes.account.eligibility.entryTerm, 'January');
    assert.equal(smartRes.account.eligibility.ageStatus, 'approved');
    assert.equal(smartRes.account.eligibility.studentStatus, 'approved');
    assert.equal(smartRes.account.eligibility.dobSource, 'GOOGLE_PROFILE_BIRTHDAY');
    assert.equal(smartRes.account.eligibility.credentialSource, 'IITM_ISSUED_STUDENT_EMAIL');
    assert.equal(smartRes.account.eligibility.discoveryEligible, true);
    assert.equal(smartRes.account.eligibility.dateOfBirth, undefined, 'DOB must be redacted from API DTOs');

    // 4. Denied birthday scope -> still verifies email, programme & student credential cleanly, routes to AGE_VERIFICATION fallback
    mockIdentity = {
      sub: 'iitm-sub-denied-dob',
      email: '25f1000222@es.study.iitm.ac.in',
      emailVerified: true,
      hd: 'study.iitm.ac.in',
    };
    mockTokenResp = { idToken: 'id-tok-2', accessToken: 'a2', grantedScope: 'openid email' };
    const sFallback = await googleSvc.startOAuth({
      dto: { intent: 'signup' },
      clientKey: 'ip-2',
    });
    const fallbackRes: any = await googleSvc.handleCallback({
      dto: {
        code: 'code-fallback',
        state: new URL(sFallback.authorizationUrl).searchParams.get('state')!,
        txBindingToken: sFallback.txBindingToken,
      },
      clientKey: 'ip-2',
    });
    assert.equal(fallbackRes.outcome, 'authenticated');
    assert.equal(fallbackRes.lifecycleState, AccountLifecycleState.AGE_VERIFICATION);
    assert.equal(fallbackRes.account.eligibility.studentStatus, 'approved');
    assert.equal(fallbackRes.account.eligibility.programmeFamily, ProgrammeFamily.ELECTRONIC_SYSTEMS);
    assert.equal(fallbackRes.account.eligibility.dobPermissionStatus, 'denied');
    assert.equal(fallbackRes.account.eligibility.discoveryEligible, false);

    // 5. Under-18 Google birthday -> permanently blocks dating capabilities in VERIFICATION_REJECTED
    mockIdentity = {
      sub: 'iitm-sub-minor',
      email: '26f1009999@ae.study.iitm.ac.in',
      emailVerified: true,
      hd: 'study.iitm.ac.in',
    };
    mockTokenResp = {
      idToken: 'id-tok-3',
      accessToken: 'a3',
      grantedScope: `openid email ${GOOGLE_BIRTHDAY_SCOPE}`,
    };
    mockBirthday = { permissionStatus: 'granted', dateOfBirth: '2011-05-01' };
    const sMinor = await googleSvc.startOAuth({
      dto: { intent: 'signup' },
      clientKey: 'ip-3',
    });
    const minorRes: any = await googleSvc.handleCallback({
      dto: {
        code: 'code-minor',
        state: new URL(sMinor.authorizationUrl).searchParams.get('state')!,
        txBindingToken: sMinor.txBindingToken,
      },
      clientKey: 'ip-3',
    });
    assert.equal(minorRes.lifecycleState, AccountLifecycleState.VERIFICATION_REJECTED);
    assert.equal(minorRes.account.eligibility.ageStatus, 'rejected');
    assert.equal(minorRes.account.eligibility.discoveryEligible, false);

    // 6. Returning IITM Google user signs in directly without re-running onboarding or People API
    let birthdayCallCount = 0;
    const googleSigninOnlySvc = new GoogleOAuthService(prisma, cryptoSvc, idSvc, {
      getConfig: () => buildTestOAuthConfig(),
      exchangeCode: async () => ({ idToken: 'id-ret', accessToken: 'a-ret', grantedScope: 'openid email' }),
      verifyIdToken: async () => ({
        sub: 'iitm-sub-smart-26',
        email: '26f1001842@ds.study.iitm.ac.in',
        emailVerified: true,
        hd: 'study.iitm.ac.in',
      }),
      fetchBirthday: async () => {
        birthdayCallCount += 1;
        return { permissionStatus: 'granted', dateOfBirth: '2004-06-15' };
      },
    });
    const sReturn = await googleSigninOnlySvc.startOAuth({
      dto: { intent: 'signin' },
      clientKey: 'ip-1',
    });
    const returnRes: any = await googleSigninOnlySvc.handleCallback({
      dto: {
        code: 'code-return',
        state: new URL(sReturn.authorizationUrl).searchParams.get('state')!,
        txBindingToken: sReturn.txBindingToken,
      },
      clientKey: 'ip-1',
    });
    assert.equal(returnRes.outcome, 'authenticated');
    assert.equal(birthdayCallCount, 0);
  });

  test('Explicit authenticated linking requires matching institutional IITM Google account, password step-up, and blocks cross-account linking', async () => {
    const prisma = createGoogleOAuthMockPrisma();
    const cryptoSvc = new CryptoService();
    const idSvc = new IdentityService(prisma, cryptoSvc, new VerificationService(prisma));

    const accA = await prisma.account.create({
      data: {
        authSubject: 'sub-a',
        email: 'usera@ds.study.iitm.ac.in',
        passwordHash: cryptoSvc.hashPassword('PassA#2026'),
        emailVerifiedAt: new Date(),
        accountStatus: 'active',
        eligibility: {
          create: { ageStatus: 'approved', studentStatus: 'approved', discoveryEligible: true },
        },
      },
    });
    const accB = await prisma.account.create({
      data: {
        authSubject: 'sub-b',
        email: 'userb@ds.study.iitm.ac.in',
        passwordHash: cryptoSvc.hashPassword('PassB#2026'),
        emailVerifiedAt: new Date(),
        accountStatus: 'active',
        eligibility: {
          create: { ageStatus: 'approved', studentStatus: 'approved', discoveryEligible: true },
        },
      },
    });

    const googleSvc = new GoogleOAuthService(prisma, cryptoSvc, idSvc, {
      getConfig: () => buildTestOAuthConfig(),
      exchangeCode: async () => ({
        idToken: 'link-id-token',
        accessToken: 'link-access',
        grantedScope: 'openid email',
      }),
      verifyIdToken: async () => ({
        sub: 'google-sub-iitm-usera',
        email: 'usera@ds.study.iitm.ac.in',
        emailVerified: true,
        hd: 'ds.study.iitm.ac.in',
      }),
    });

    // Wrong step-up password rejected
    await assert.rejects(
      googleSvc.startOAuth({
        dto: { intent: 'link', currentPassword: 'wrong' },
        clientKey: 'ip-a',
        actorAccountId: accA.id,
      }),
      /did not match/i,
    );

    // Mismatched actorAccountId on callback fails closed
    const linkStartA = await googleSvc.startOAuth({
      dto: { intent: 'link', currentPassword: 'PassA#2026' },
      clientKey: 'ip-a',
      actorAccountId: accA.id,
    });
    await assert.rejects(
      googleSvc.handleCallback({
        dto: {
          code: 'c1',
          state: new URL(linkStartA.authorizationUrl).searchParams.get('state')!,
          txBindingToken: linkStartA.txBindingToken,
        },
        clientKey: 'ip-b',
        expectedLinkAccountId: accB.id,
      }),
      /does not match/i,
    );

    // Valid callback links IITM Google sub to User A
    const linkStartA2 = await googleSvc.startOAuth({
      dto: { intent: 'link', currentPassword: 'PassA#2026' },
      clientKey: 'ip-a',
      actorAccountId: accA.id,
    });
    const linkedA: any = await googleSvc.handleCallback({
      dto: {
        code: 'c2',
        state: new URL(linkStartA2.authorizationUrl).searchParams.get('state')!,
        txBindingToken: linkStartA2.txBindingToken,
      },
      clientKey: 'ip-a',
      expectedLinkAccountId: accA.id,
    });
    assert.equal(linkedA.linked, true);
    assert.equal(linkedA.googleEmailMasked, 'us***@ds.study.iitm.ac.in');

    // User B trying to link User A's email/Google sub is blocked by email mismatch or duplicate link
    const linkStartB = await googleSvc.startOAuth({
      dto: { intent: 'link', currentPassword: 'PassB#2026' },
      clientKey: 'ip-b',
      actorAccountId: accB.id,
    });
    await assert.rejects(
      googleSvc.handleCallback({
        dto: {
          code: 'c3',
          state: new URL(linkStartB.authorizationUrl).searchParams.get('state')!,
          txBindingToken: linkStartB.txBindingToken,
        },
        clientKey: 'ip-b',
        expectedLinkAccountId: accB.id,
      }),
      /matching your registered SayMyName institutional email|already linked/i,
    );
  });
});
