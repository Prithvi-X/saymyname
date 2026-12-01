import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import test from 'node:test';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import ts from 'typescript';

const require = createRequire(import.meta.url);

interface LoadOptions {
  searchParams?: Record<string, string>;
  redirectMock?: (url: string) => never;
  lifecycleState?: string;
}

function loadModuleWithMocks<T = Record<string, unknown>>(
  relPathFromWeb: string,
  options: LoadOptions = {},
): T {
  const fullPath = path.resolve(process.cwd(), relPathFromWeb);
  const loadedModules = new Map<string, Record<string, unknown>>();
  const paramsMap = new URLSearchParams(options.searchParams || {});

  function compileAndLoad(filePath: string): Record<string, unknown> {
    if (loadedModules.has(filePath)) {
      return loadedModules.get(filePath)!;
    }

    const source = fs.readFileSync(filePath, 'utf8');
    const transpiled = ts.transpileModule(source, {
      fileName: filePath,
      compilerOptions: {
        module: ts.ModuleKind.CommonJS,
        jsx: ts.JsxEmit.React,
        esModuleInterop: true,
        target: ts.ScriptTarget.ES2022,
      },
    });

    const mod = { exports: {} as Record<string, unknown> };
    loadedModules.set(filePath, mod.exports);

    const localRequire = (specifier: string) => {
      if (specifier === 'next/link') {
        return {
          __esModule: true,
          default: ({ href, children, ...rest }: Record<string, unknown>) =>
            React.createElement('a', { href, ...rest }, children as React.ReactNode),
        };
      }
      if (specifier === 'next/navigation') {
        return {
          useRouter: () => ({ push: () => {}, replace: () => {} }),
          useSearchParams: () => paramsMap,
          redirect:
            options.redirectMock ||
            ((target: string) => {
              throw new Error(`REDIRECT:${target}`);
            }),
        };
      }
      if (specifier.endsWith('/auth-context') || specifier.endsWith('auth-context')) {
        return {
          useAuth: () => ({
            user: null,
            lifecycleState: options.lifecycleState || 'UNAUTHENTICATED',
            isLoading: false,
            refreshUser: async () => {},
            hydrateSessionUser: async () => null,
          }),
        };
      }
      if (specifier.startsWith('.')) {
        const base = path.resolve(path.dirname(filePath), specifier);
        const candidates = [
          `${base}.ts`,
          `${base}.tsx`,
          path.join(base, 'index.ts'),
          path.join(base, 'index.tsx'),
          base,
        ];
        const hit = candidates.find(
          (candidate) => fs.existsSync(candidate) && fs.statSync(candidate).isFile(),
        );
        if (hit) {
          if (hit.endsWith('.ts') || hit.endsWith('.tsx')) {
            return compileAndLoad(hit);
          }
          return require(hit);
        }
      }
      return require(specifier);
    };

    const fn = new Function('exports', 'require', 'module', transpiled.outputText);
    fn(mod.exports, localRequire, mod);
    return mod.exports;
  }

  return compileAndLoad(fullPath) as T;
}

const ARROW_REGEX = /[→←➜➝⟶]/;

test('Phase 6 pure onboarding helpers enforce IITM BS rules, OTP format, and safe redirects', () => {
  const helpers = loadModuleWithMocks<{
    STEP_META: readonly { num: string; label: string }[];
    PROGRAMME_OPTIONS: readonly { value: string; label: string }[];
    PATHWAY_OPTIONS: readonly { value: string; label: string }[];
    resolveOnboardingStepIndex: (stage: string) => number;
    maskEmailForDisplay: (email: string) => string;
    validateRegisterInputs: (e: string, p: string, c: string) => { valid: boolean; error?: string };
    validateOtpInput: (o: string) => { valid: boolean; cleaned: string; error?: string };
    validateResetPasswordInputs: (
      t: string,
      p: string,
      c: string,
    ) => { valid: boolean; cleanedToken: string; error?: string };
    buildSafeOtpResumeHref: (email: string, rawReturn: string | null) => string;
  }>('lib/onboarding-helpers.ts');

  assert.equal(helpers.STEP_META.length, 5);
  assert.deepEqual(
    helpers.PROGRAMME_OPTIONS.map((p) => p.value),
    [
      'data_science_applications',
      'electronic_systems',
      'aeronautics_space',
      'management_data_science',
    ],
  );
  assert.deepEqual(
    helpers.PATHWAY_OPTIONS.map((p) => p.value),
    ['foundation', 'diploma', 'degree'],
  );

  assert.equal(helpers.resolveOnboardingStepIndex('register'), 0);
  assert.equal(helpers.resolveOnboardingStepIndex('otp'), 1);
  assert.equal(helpers.resolveOnboardingStepIndex('age'), 2);
  assert.equal(helpers.resolveOnboardingStepIndex('student'), 3);
  assert.equal(helpers.resolveOnboardingStepIndex('review'), 3);
  assert.equal(helpers.resolveOnboardingStepIndex('profile'), 4);

  assert.equal(helpers.maskEmailForDisplay('  24f10099@ds.study.iitm.ac.in '), '24***@ds.study.iitm.ac.in');

  assert.equal(helpers.validateRegisterInputs('member@gmail.com', 'ValidPass123', 'ValidPass123').valid, false);
  assert.equal(helpers.validateRegisterInputs('member@ds.study.iitm.ac.in', 'short', 'short').valid, false);
  assert.equal(
    helpers.validateRegisterInputs('member@ds.study.iitm.ac.in', 'ValidPass123', 'Different123').valid,
    false,
  );
  assert.equal(
    helpers.validateRegisterInputs('Member@ES.STUDY.IITM.AC.IN', 'ValidPass123', 'ValidPass123').valid,
    true,
  );

  assert.equal(helpers.validateOtpInput('12a45').valid, false);
  assert.deepEqual(helpers.validateOtpInput('48-29-10'), {
    valid: true,
    cleaned: '482910',
  });

  assert.equal(helpers.validateResetPasswordInputs('', 'ValidPass1234', 'ValidPass1234').valid, false);
  assert.equal(helpers.validateResetPasswordInputs('tok123', 'shortpass', 'shortpass').valid, false);
  assert.equal(
    helpers.validateResetPasswordInputs('tok123', 'ValidPass1234', 'Mismatch1234').valid,
    false,
  );
  assert.equal(
    helpers.validateResetPasswordInputs(' tok123 ', 'ValidPass1234', 'ValidPass1234').cleanedToken,
    'tok123',
  );

  // Blocks external open-redirect in returnUrl and keeps approved IITM email only
  assert.equal(
    helpers.buildSafeOtpResumeHref('user@study.iitm.ac.in', 'https://evil.example/steal'),
    '/onboarding?stage=otp&email=user%40study.iitm.ac.in',
  );
  assert.equal(
    helpers.buildSafeOtpResumeHref('user@gmail.com', '/matches'),
    '/onboarding?stage=otp&returnUrl=%2Fmatches',
  );
});

test('Migrated Login, Forgot Password, and Reset Password render Pixel Signal without Google OAuth or arrows', () => {
  const loginMod = loadModuleWithMocks<{ default: React.ComponentType }>(
    'app/login/page.tsx',
    { searchParams: { deleted: '1' } },
  );
  const loginHtml = renderToStaticMarkup(React.createElement(loginMod.default));
  assert.match(loginHtml, />Sign In<\/h2>/);
  assert.match(loginHtml, /Two identities\.(?:<!-- -->)?<br\s*\/?>One quiet interval\./);
  assert.match(loginHtml, /Your account has been permanently deleted\./);
  assert.match(loginHtml, /Forgot password\?/);
  assert.match(loginHtml, /Create an account/);
  assert.equal(loginHtml.includes('Google'), false, 'Production /login must never render Google OAuth');
  assert.equal(ARROW_REGEX.test(loginHtml), false);

  const forgotMod = loadModuleWithMocks<{ default: React.ComponentType }>(
    'app/forgot-password/page.tsx',
  );
  const forgotHtml = renderToStaticMarkup(React.createElement(forgotMod.default));
  assert.match(forgotHtml, /Reset your password/);
  assert.match(forgotHtml, /Send Reset Link/);
  assert.match(forgotHtml, /Back to Sign In/);
  assert.equal(ARROW_REGEX.test(forgotHtml), false);

  const resetWithoutToken = loadModuleWithMocks<{ default: React.ComponentType }>(
    'app/reset-password/page.tsx',
  );
  const resetNoTokHtml = renderToStaticMarkup(React.createElement(resetWithoutToken.default));
  assert.match(resetNoTokHtml, /Update account credentials/);
  assert.match(resetNoTokHtml, /Reset Token/);
  assert.match(resetNoTokHtml, /aria-label="Show password"/);
  assert.equal(ARROW_REGEX.test(resetNoTokHtml), false);

  const resetWithToken = loadModuleWithMocks<{ default: React.ComponentType }>(
    'app/reset-password/page.tsx',
    { searchParams: { token: 'sample-reset-token-123' } },
  );
  const resetTokHtml = renderToStaticMarkup(React.createElement(resetWithToken.default));
  assert.equal(resetTokHtml.includes('Paste the token from your reset email'), false);
});

test('Modular Onboarding components render all 5 stages cleanly with Pixel Signal parity', () => {
  const onboardingComponents = loadModuleWithMocks<{
    OnboardingProgress: React.ComponentType<{ currentStepIndex: number }>;
    StepAccountForm: React.ComponentType<Record<string, unknown>>;
    StepEmailOtpForm: React.ComponentType<Record<string, unknown>>;
    StepAgeForm: React.ComponentType<Record<string, unknown>>;
    StepStudentTrackForm: React.ComponentType<Record<string, unknown>>;
    StepVerificationReview: React.ComponentType<Record<string, unknown>>;
    StepProfileSetup: React.ComponentType<Record<string, unknown>>;
  }>('components/onboarding/index.ts');

  const progressHtml = renderToStaticMarkup(
    React.createElement(onboardingComponents.OnboardingProgress, { currentStepIndex: 2 }),
  );
  assert.match(progressHtml, /Step 03 of 05/);
  assert.match(progressHtml, /aria-current="step"/);

  const accountHtml = renderToStaticMarkup(
    React.createElement(onboardingComponents.StepAccountForm, {
      email: '',
      password: '',
      confirmPassword: '',
      displayName: '',
      error: null,
      notice: null,
      loading: false,
      loginHref: '/login',
      onEmailChange: () => {},
      onPasswordChange: () => {},
      onConfirmPasswordChange: () => {},
      onDisplayNameChange: () => {},
      onSubmit: () => {},
    }),
  );
  assert.match(accountHtml, /Create your account/);
  assert.match(accountHtml, /@ds\.study\.iitm\.ac\.in/);

  const otpHtml = renderToStaticMarkup(
    React.createElement(onboardingComponents.StepEmailOtpForm, {
      email: 'arjun@ds.study.iitm.ac.in',
      otp: '',
      devOtpHint: '654321',
      resendCooldown: 30,
      error: null,
      loading: false,
      canChangeEmail: true,
      onOtpChange: () => {},
      onResend: () => {},
      onSubmit: () => {},
      onChangeEmail: () => {},
    }),
  );
  assert.match(otpHtml, /ar\*\*\*@ds\.study\.iitm\.ac\.in/);
  assert.match(otpHtml, /654321/);
  assert.match(otpHtml, /Resend Code \(30s\)/);
  assert.match(otpHtml, /Change Email/);

  const ageHtml = renderToStaticMarkup(
    React.createElement(onboardingComponents.StepAgeForm, {
      dateOfBirth: '',
      error: null,
      loading: false,
      onDateOfBirthChange: () => {},
      onSubmit: () => {},
    }),
  );
  assert.match(ageHtml, /Confirm you are 18 or older/);
  assert.match(ageHtml, /Confirm Age/);

  const trackHtml = renderToStaticMarkup(
    React.createElement(onboardingComponents.StepStudentTrackForm, {
      programmeFamily: 'data_science_applications',
      pathwayCode: 'foundation',
      evidenceType: 'none',
      evidenceFile: null,
      error: null,
      loading: false,
      onProgrammeChange: () => {},
      onPathwayChange: () => {},
      onEvidenceTypeChange: () => {},
      onEvidenceFileChange: () => {},
      onSubmit: () => {},
    }),
  );
  assert.match(trackHtml, /BS in Data Science and Applications/);
  assert.match(trackHtml, /BS in Electronic Systems/);
  assert.match(trackHtml, /BS in Aeronautics and Space Technology/);
  assert.match(trackHtml, /BS in Management and Data Science/);
  assert.match(trackHtml, /Foundation Level/);

  const reviewHtml = renderToStaticMarkup(
    React.createElement(onboardingComponents.StepVerificationReview, {
      lifecycleState: 'VERIFICATION_NEEDS_INFORMATION',
      verificationSummary: { ageStatus: 'VERIFIED', studentStatus: 'NEEDS_INFORMATION' },
      verificationCases: [],
      error: null,
      loading: false,
      onRefresh: () => {},
      onResubmit: () => {},
    }),
  );
  assert.match(reviewHtml, /Additional Verification Details Required/);
  assert.match(reviewHtml, /Resubmit Details/);

  const profileHtml = renderToStaticMarkup(
    React.createElement(onboardingComponents.StepProfileSetup, {
      profileStep: 'photos',
      displayName: 'Ananya',
      bio: 'Long enough bio for readiness check passes twenty characters.',
      termOrYear: 'Diploma Term 1',
      locationCity: 'Pune',
      locationState: 'Maharashtra',
      intention: 'Long-term intentional relationship',
      selectedInterests: ['Chess', 'ML'],
      selectedPromptId: 'p1',
      promptAnswer: 'Filter coffee',
      photos: [],
      catalogInterests: [],
      catalogPrompts: [],
      allowedMimes: ['image/jpeg'],
      acceptGuidelinesConsent: true,
      programmeLabel: 'BS in Data Science and Applications',
      error: null,
      loading: false,
      uploadingPhoto: false,
      onProfileStepChange: () => {},
      onDisplayNameChange: () => {},
      onBioChange: () => {},
      onTermOrYearChange: () => {},
      onLocationCityChange: () => {},
      onLocationStateChange: () => {},
      onIntentionChange: () => {},
      onToggleInterest: () => {},
      onSelectedPromptIdChange: () => {},
      onPromptAnswerChange: () => {},
      onPhotoUpload: () => {},
      onRemovePhoto: () => {},
      onAcceptGuidelinesChange: () => {},
      onSaveDraft: () => {},
      onPublish: () => {},
    }),
  );
  assert.match(profileHtml, /Live Card Preview/);
  assert.match(profileHtml, /Save Draft/);
  assert.match(profileHtml, /disabled=""[^>]*>Publish Profile<\/button>|disabled[^>]*>Publish Profile<\/button>/);
  assert.equal(ARROW_REGEX.test(accountHtml + otpHtml + ageHtml + trackHtml + reviewHtml + profileHtml), false);
});

test('/register preserves safe onboarding redirect filtering and blocks open redirects', async () => {
  const redirects: string[] = [];
  const regMod = loadModuleWithMocks<{
    default: (ctx: { searchParams: Promise<Record<string, string | string[] | undefined>> }) => Promise<never>;
  }>('app/register/page.tsx', {
    redirectMock: (target: string) => {
      redirects.push(target);
      throw new Error(`REDIRECT:${target}`);
    },
  });

  await assert.rejects(
    regMod.default({
      searchParams: Promise.resolve({
        stage: 'otp',
        email: 'User@Study.IITM.ac.in',
        returnUrl: '/discover',
      }),
    }),
    /REDIRECT:\/onboarding\?stage=otp&email=User%40Study\.IITM\.ac\.in&returnUrl=%2Fdiscover/,
  );

  await assert.rejects(
    regMod.default({
      searchParams: Promise.resolve({
        email: 'bad@gmail.com',
        returnUrl: 'https://evil.example',
      }),
    }),
    /REDIRECT:\/onboarding\?email=bad%40gmail\.com$/,
  );

  assert.equal(redirects.length, 2);
});

test('Phase 6 production auth/onboarding sources contain no legacy Mineral Night tokens, arrows, or Google OAuth', () => {
  const phase6Files = [
    'app/login/page.tsx',
    'app/forgot-password/page.tsx',
    'app/reset-password/page.tsx',
    'app/onboarding/page.tsx',
    'components/auth/AuthSplitShell.tsx',
    'components/auth/LoginCanvas.tsx',
    'components/onboarding/OnboardingAlert.tsx',
    'components/onboarding/OnboardingProgress.tsx',
    'components/onboarding/StepAccountForm.tsx',
    'components/onboarding/StepEmailOtpForm.tsx',
    'components/onboarding/StepAgeForm.tsx',
    'components/onboarding/StepStudentTrackForm.tsx',
    'components/onboarding/StepVerificationReview.tsx',
    'components/onboarding/StepProfileSetup.tsx',
  ];

  for (const rel of phase6Files) {
    const src = fs.readFileSync(path.resolve(process.cwd(), rel), 'utf8');
    assert.equal(ARROW_REGEX.test(src), false, `Decorative arrow found in ${rel}`);
    assert.equal(src.includes('bg-iris'), false, `Legacy bg-iris found in ${rel}`);
    assert.equal(src.includes('text-chalk'), false, `Legacy text-chalk found in ${rel}`);
    assert.equal(src.includes('Continue with Google'), false, `Google OAuth placeholder found in ${rel}`);
  }
});
