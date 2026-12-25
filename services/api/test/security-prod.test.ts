import { test, describe } from 'node:test';
import * as assert from 'node:assert';
import { CryptoService } from '../src/modules/identity/security/crypto.service';
import { ReviewerGuard } from '../src/modules/verification/reviewer.guard';
import { assertProductionAutoVerificationDisabled } from '../src/modules/verification/verification.adapters';
import { IdentityService } from '../src/modules/identity/identity.service';
import { VerificationService } from '../src/modules/verification/verification.service';
import { isCorsOriginAllowed, isSwaggerEnabled } from '../src/modules/platform/http-security';
import { resolveDiscoveryCursorSecret } from '../src/modules/dating/discovery-cursor';
import { MessagingService } from '../src/modules/messaging/messaging.service';
import { MessagingGateway } from '../src/modules/realtime/messaging.gateway';
import { RelationshipSpaceController } from '../src/modules/together/relationship-space.controller';
import { EligibilityGuard } from '../src/modules/identity/guards/eligibility.guard';
import { ValidationPipe } from '@nestjs/common';
import {
  UpsertCountdownDto,
  CreateScheduledNoteDto,
} from '../src/modules/together/dto/relationship-space.dto';
import { RegisterDeviceDto } from '../src/modules/notifications/dto/notifications.dto';
import { CreateBillingOrderDto } from '../src/modules/billing/dto/billing.dto';
import { VerificationController } from '../src/modules/verification/verification.controller';
import { RATE_LIMIT_POLICY_METADATA } from '../src/modules/rate-limiting/rate-limit-policy';
import { inspectMagicAudioSignature } from '../src/modules/messaging/audio-security';

describe('Production Fail-Closed Security Safeguards', () => {
  test('CryptoService rejects weak or default JWT secret in production', () => {
    const prevEnv = process.env.NODE_ENV;
    const prevSecret = process.env.JWT_ACCESS_SECRET;
    try {
      process.env.NODE_ENV = 'production';
      process.env.JWT_ACCESS_SECRET = 'dev-synthetic-access-secret-do-not-use-in-prod';
      assert.throws(() => new CryptoService(), /JWT_ACCESS_SECRET must be set securely/);

      process.env.JWT_ACCESS_SECRET = 'too-short';
      assert.throws(() => new CryptoService(), /JWT_ACCESS_SECRET must be set securely/);
    } finally {
      process.env.NODE_ENV = prevEnv;
      if (prevSecret === undefined) delete process.env.JWT_ACCESS_SECRET;
      else process.env.JWT_ACCESS_SECRET = prevSecret;
    }
  });

  test('Production mode blocks synthetic auto-approval flag immediately', () => {
    const prevEnv = process.env.NODE_ENV;
    const prevFlag = process.env.SYNTHETIC_VERIFICATION_AUTO_APPROVE;
    try {
      process.env.NODE_ENV = 'production';
      process.env.SYNTHETIC_VERIFICATION_AUTO_APPROVE = 'true';
      assert.throws(
        () => assertProductionAutoVerificationDisabled(),
        (err: any) => err.status === 403 && err.message.includes('strictly disabled in production'),
      );
    } finally {
      process.env.NODE_ENV = prevEnv;
      if (prevFlag === undefined) delete process.env.SYNTHETIC_VERIFICATION_AUTO_APPROVE;
      else process.env.SYNTHETIC_VERIFICATION_AUTO_APPROVE = prevFlag;
    }
  });

  test('Production mode never returns devOtp even if EXPOSE_DEV_OTP=true', async () => {
    const prevEnv = process.env.NODE_ENV;
    const prevExpose = process.env.EXPOSE_DEV_OTP;
    const prevResend = process.env.RESEND_API_KEY;
    const prevSkip = process.env.SKIP_EMAIL_DISPATCH;
    try {
      process.env.NODE_ENV = 'production';
      process.env.EXPOSE_DEV_OTP = 'true';
      process.env.JWT_ACCESS_SECRET = 'prod-grade-secret-minimum-32-characters-long';
      process.env.SKIP_EMAIL_DISPATCH = 'true';
      delete process.env.RESEND_API_KEY;

      const cryptoSvc = new CryptoService();
      const tx: any = {
        account: {
          findUnique: async () => null,
          create: async (args: any) => ({ id: 'acc-p1', ...args.data }),
        },
        otpChallenge: {
          findFirst: async () => null,
          updateMany: async () => ({ count: 0 }),
          create: async (args: any) => ({ id: 'c1', ...args.data }),
        },
      };
      const mockPrisma: any = { ...tx, $transaction: async (cb: any) => cb(tx) };
      const ident = new IdentityService(
        mockPrisma,
        cryptoSvc,
        new VerificationService(mockPrisma),
      );
      const res = await ident.register({
        email: 'learner@study.iitm.ac.in',
        password: 'StrongPassword123!',
      });
      assert.strictEqual((res as any).devOtp, undefined);
    } finally {
      process.env.NODE_ENV = prevEnv;
      if (prevExpose === undefined) delete process.env.EXPOSE_DEV_OTP;
      else process.env.EXPOSE_DEV_OTP = prevExpose;
      if (prevResend === undefined) delete process.env.RESEND_API_KEY;
      else process.env.RESEND_API_KEY = prevResend;
      if (prevSkip === undefined) delete process.env.SKIP_EMAIL_DISPATCH;
      else process.env.SKIP_EMAIL_DISPATCH = prevSkip;
    }
  });

  test('ReviewerGuard fails closed when unconfigured or supplied wrong key', () => {
    const prevKey = process.env.REVIEWER_API_KEY;
    try {
      const guard = new ReviewerGuard();
      const mkCtx = (key?: string): any => ({
        switchToHttp: () => ({
          getRequest: () => ({ headers: key ? { 'x-smn-reviewer-key': key } : {} }),
        }),
      });

      delete process.env.REVIEWER_API_KEY;
      assert.throws(() => guard.canActivate(mkCtx('anything')), (e: any) => e.status === 403);

      process.env.REVIEWER_API_KEY = 'valid-reviewer-secret-key-min-16';
      assert.throws(() => guard.canActivate(mkCtx('wrong-key')), (e: any) => e.status === 403);
      assert.strictEqual(guard.canActivate(mkCtx('valid-reviewer-secret-key-min-16')), true);
    } finally {
      if (prevKey === undefined) delete process.env.REVIEWER_API_KEY;
      else process.env.REVIEWER_API_KEY = prevKey;
    }
  });

  test('Production CORS rejects arbitrary origins & Swagger /docs disables cleanly in production', () => {
    const prodEnv: any = {
      NODE_ENV: 'production',
      WEB_APP_URL: 'https://saymyname.in',
    };
    assert.strictEqual(isCorsOriginAllowed('https://saymyname.in', prodEnv), true);
    assert.strictEqual(isCorsOriginAllowed('https://www.saymyname.in', prodEnv), true);
    assert.strictEqual(isCorsOriginAllowed('http://saymyname.in', prodEnv), false);
    assert.strictEqual(isCorsOriginAllowed('https://evil.example.com', prodEnv), false);
    assert.strictEqual(isCorsOriginAllowed('https://random-preview.vercel.app', prodEnv), false);

    assert.strictEqual(isSwaggerEnabled(prodEnv), false);
    assert.strictEqual(isSwaggerEnabled({ ...prodEnv, ENABLE_SWAGGER_DOCS: 'true' }), true);
    assert.strictEqual(isSwaggerEnabled({ NODE_ENV: 'development' }), true);
  });

  test('resolveDiscoveryCursorSecret accepts JWT_ACCESS_SECRET in production and rejects dev defaults', () => {
    const prevEnv = process.env.NODE_ENV;
    const prevCursor = process.env.DISCOVERY_CURSOR_SECRET;
    const prevAccess = process.env.JWT_ACCESS_SECRET;
    const prevJwt = process.env.JWT_SECRET;
    try {
      process.env.NODE_ENV = 'production';
      delete process.env.DISCOVERY_CURSOR_SECRET;
      delete process.env.JWT_SECRET;
      process.env.JWT_ACCESS_SECRET = 'prod-grade-secret-minimum-32-characters-long';
      assert.strictEqual(
        resolveDiscoveryCursorSecret(),
        'prod-grade-secret-minimum-32-characters-long',
      );

      process.env.JWT_ACCESS_SECRET = 'dev-synthetic-access-secret-do-not-use-in-prod';
      assert.throws(() => resolveDiscoveryCursorSecret(), /Discovery cursor signing key/);
    } finally {
      process.env.NODE_ENV = prevEnv;
      if (prevCursor === undefined) delete process.env.DISCOVERY_CURSOR_SECRET;
      else process.env.DISCOVERY_CURSOR_SECRET = prevCursor;
      if (prevAccess === undefined) delete process.env.JWT_ACCESS_SECRET;
      else process.env.JWT_ACCESS_SECRET = prevAccess;
      if (prevJwt === undefined) delete process.env.JWT_SECRET;
      else process.env.JWT_SECRET = prevJwt;
    }
  });

  test('MessagingService upload token secret fails closed in production', () => {
    const prevEnv = process.env.NODE_ENV;
    const prevUpload = process.env.VOICE_UPLOAD_TOKEN_SECRET;
    const prevAccess = process.env.JWT_ACCESS_SECRET;
    try {
      process.env.NODE_ENV = 'production';
      delete process.env.VOICE_UPLOAD_TOKEN_SECRET;
      delete process.env.JWT_ACCESS_SECRET;
      assert.throws(() => new MessagingService({} as any), /VOICE_UPLOAD_TOKEN_SECRET/);

      process.env.VOICE_UPLOAD_TOKEN_SECRET = 'dev-synthetic-access-secret-do-not-use-in-prod';
      assert.throws(() => new MessagingService({} as any), /VOICE_UPLOAD_TOKEN_SECRET/);

      process.env.VOICE_UPLOAD_TOKEN_SECRET = 'prod-upload-token-secret-at-least-24-chars';
      assert.doesNotThrow(() => new MessagingService({} as any));
    } finally {
      process.env.NODE_ENV = prevEnv;
      if (prevUpload === undefined) delete process.env.VOICE_UPLOAD_TOKEN_SECRET;
      else process.env.VOICE_UPLOAD_TOKEN_SECRET = prevUpload;
      if (prevAccess === undefined) delete process.env.JWT_ACCESS_SECRET;
      else process.env.JWT_ACCESS_SECRET = prevAccess;
    }
  });

  test('RelationshipSpaceController enforces EligibilityGuard alongside JwtAuthGuard', () => {
    const guards = Reflect.getMetadata('__guards__', RelationshipSpaceController) || [];
    assert.ok(
      guards.includes(EligibilityGuard),
      'RelationshipSpaceController must enforce EligibilityGuard',
    );
  });

  test('MessagingGateway rejects disallowed browser Origin headers on WebSocket handshake', () => {
    const prevEnv = process.env.NODE_ENV;
    const prevWeb = process.env.WEB_APP_URL;
    try {
      process.env.NODE_ENV = 'production';
      process.env.WEB_APP_URL = 'https://saymyname.in';
      const gateway = new MessagingGateway({} as any, {} as any, {} as any);
      const sent: string[] = [];
      let closedCode: number | undefined;
      const fakeSocket: any = {
        readyState: 1,
        send: (msg: string) => sent.push(msg),
        close: (code: number) => {
          closedCode = code;
        },
        on: () => {},
      };
      gateway.handleConnection(fakeSocket, {
        url: '/ws/messaging',
        headers: { origin: 'https://evil.example.com' },
      } as any);
      assert.strictEqual(closedCode, 4403);
      assert.ok(sent.some((m) => m.includes('origin_not_allowed')));
    } finally {
      process.env.NODE_ENV = prevEnv;
      if (prevWeb === undefined) delete process.env.WEB_APP_URL;
      else process.env.WEB_APP_URL = prevWeb;
    }
  });

  test('DTO ValidationPipe rejects malformed payloads and extra ownership fields', async () => {
    const pipe = new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    });

    await assert.rejects(
      () =>
        pipe.transform(
          { title: '', targetDate: 'not-a-date', userId: 'spoofed-id' },
          { type: 'body', metatype: UpsertCountdownDto },
        ),
    );

    await assert.rejects(
      () =>
        pipe.transform(
          { title: 'Note', body: 'Hello', unlockAt: 'invalid', extraField: true },
          { type: 'body', metatype: CreateScheduledNoteDto },
        ),
    );

    await assert.rejects(
      () =>
        pipe.transform(
          { deviceToken: 'tok', deviceOs: 'windows' },
          { type: 'body', metatype: RegisterDeviceDto },
        ),
    );

    await assert.rejects(
      () =>
        pipe.transform(
          { planCode: 'together_plus', relationshipId: 'not-a-uuid' },
          { type: 'body', metatype: CreateBillingOrderDto },
        ),
    );

    const validCountdown = await pipe.transform(
      { title: 'Finals', targetDate: '2026-12-31T00:00:00.000Z' },
      { type: 'body', metatype: UpsertCountdownDto },
    );
    assert.strictEqual(validCountdown.title, 'Finals');
  });

  test('VerificationController admin endpoints declare verification_reviewer rate-limit policy', () => {
    const purgePolicy = Reflect.getMetadata(
      RATE_LIMIT_POLICY_METADATA,
      VerificationController.prototype.purgeAccount,
    );
    const listPolicy = Reflect.getMetadata(
      RATE_LIMIT_POLICY_METADATA,
      VerificationController.prototype.listAccounts,
    );
    assert.strictEqual(purgePolicy, 'verification_reviewer');
    assert.strictEqual(listPolicy, 'verification_reviewer');
  });

  test('inspectMagicAudioSignature rejects SVG, HTML, PDF, and PE/EXE payloads', () => {
    assert.throws(() =>
      inspectMagicAudioSignature(Buffer.from('<svg xmlns="http://www.w3.org/2000/svg">' + 'a'.repeat(64))),
    );
    assert.throws(() =>
      inspectMagicAudioSignature(Buffer.from('<html><script>alert(1)</script>' + 'a'.repeat(64))),
    );
    assert.throws(() =>
      inspectMagicAudioSignature(Buffer.from('%PDF-1.7' + 'a'.repeat(64))),
    );
    assert.throws(() =>
      inspectMagicAudioSignature(Buffer.concat([Buffer.from([0x4d, 0x5a]), Buffer.alloc(64)])),
    );
  });
});
