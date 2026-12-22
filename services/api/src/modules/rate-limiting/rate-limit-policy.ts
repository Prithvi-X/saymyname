import { SetMetadata } from '@nestjs/common';

export const RATE_LIMIT_POLICY_METADATA = 'smn:rate_limit_policy';
export const RATE_LIMIT_SKIP_METADATA = 'smn:rate_limit_skip';

export type RateLimitScope =
  | 'ip'
  | 'email'
  | 'ip_email'
  | 'account'
  | 'ip_account'
  | 'account_target'
  | 'reviewer';

export interface RateLimitRule {
  id: string;
  scope: RateLimitScope;
  limit: number;
  windowSec: number;
  targetParam?: string;
}

export interface RateLimitPolicyDefinition {
  name: RateLimitPolicyName;
  rules: RateLimitRule[];
  message?: string;
}

export type RateLimitPolicyName =
  | 'auth_login'
  | 'auth_register'
  | 'auth_verify_otp'
  | 'auth_resend_otp'
  | 'auth_forgot_password'
  | 'auth_reset_password'
  | 'auth_refresh'
  | 'auth_session_read'
  | 'auth_delete_account'
  | 'dating_like'
  | 'dating_pass'
  | 'dating_discover_read'
  | 'dating_read'
  | 'dating_unmatch'
  | 'messaging_send'
  | 'messaging_voice_note'
  | 'messaging_media_stream'
  | 'messaging_read'
  | 'realtime_ticket'
  | 'calling_invite'
  | 'calling_respond'
  | 'calling_token'
  | 'calling_read'
  | 'together_invite'
  | 'together_move'
  | 'together_relationship_propose'
  | 'together_write'
  | 'together_read'
  | 'billing_order'
  | 'billing_write'
  | 'billing_read'
  | 'profiles_presign'
  | 'profiles_write'
  | 'profiles_read'
  | 'verification_submit'
  | 'verification_presign'
  | 'verification_reviewer'
  | 'verification_read'
  | 'safety_report'
  | 'safety_block'
  | 'default_authenticated'
  | 'default_anonymous';

export const DEFAULT_RATE_LIMIT_POLICIES: Record<
  RateLimitPolicyName,
  RateLimitPolicyDefinition
> = {
  auth_login: {
    name: 'auth_login',
    message: 'Too many sign-in attempts. Please wait before trying again.',
    rules: [
      { id: 'ip_burst', scope: 'ip', limit: 20, windowSec: 60 },
      { id: 'ip_email_vol', scope: 'ip_email', limit: 15, windowSec: 900 },
    ],
  },
  auth_register: {
    name: 'auth_register',
    message: 'Too many registration requests. Please try again later.',
    rules: [
      { id: 'ip_burst', scope: 'ip', limit: 5, windowSec: 900 },
      { id: 'email_burst', scope: 'email', limit: 3, windowSec: 900 },
      { id: 'ip_daily', scope: 'ip', limit: 20, windowSec: 86400 },
    ],
  },
  auth_verify_otp: {
    name: 'auth_verify_otp',
    message: 'Too many verification code attempts. Please try again later.',
    rules: [
      { id: 'ip_burst', scope: 'ip', limit: 10, windowSec: 900 },
      { id: 'email_burst', scope: 'email', limit: 8, windowSec: 900 },
    ],
  },
  auth_resend_otp: {
    name: 'auth_resend_otp',
    message: 'Verification code resend rate limit exceeded. Please wait before requesting another code.',
    rules: [
      { id: 'ip_burst', scope: 'ip', limit: 6, windowSec: 900 },
      { id: 'email_burst', scope: 'email', limit: 4, windowSec: 900 },
    ],
  },
  auth_forgot_password: {
    name: 'auth_forgot_password',
    message: 'Too many password reset requests. Please try again later.',
    rules: [
      { id: 'ip_burst', scope: 'ip', limit: 6, windowSec: 900 },
      { id: 'email_burst', scope: 'email', limit: 3, windowSec: 900 },
    ],
  },
  auth_reset_password: {
    name: 'auth_reset_password',
    message: 'Too many password reset submissions. Please try again later.',
    rules: [{ id: 'ip_burst', scope: 'ip', limit: 8, windowSec: 900 }],
  },
  auth_refresh: {
    name: 'auth_refresh',
    message: 'Too many session refresh requests. Please retry shortly.',
    rules: [{ id: 'ip_burst', scope: 'ip', limit: 30, windowSec: 60 }],
  },
  auth_session_read: {
    name: 'auth_session_read',
    message: 'Too many session status checks. Please slow down.',
    rules: [
      { id: 'acct_burst', scope: 'account', limit: 120, windowSec: 60 },
      { id: 'ip_burst', scope: 'ip', limit: 120, windowSec: 60 },
    ],
  },
  auth_delete_account: {
    name: 'auth_delete_account',
    message: 'Too many account deletion attempts. Please try again later.',
    rules: [
      { id: 'acct_burst', scope: 'account', limit: 5, windowSec: 900 },
      { id: 'ip_burst', scope: 'ip', limit: 8, windowSec: 900 },
    ],
  },

  dating_like: {
    name: 'dating_like',
    message: 'You are sending likes too quickly. Please pause briefly and try again.',
    rules: [
      { id: 'acct_min', scope: 'account', limit: 40, windowSec: 60 },
      { id: 'acct_hour', scope: 'account', limit: 250, windowSec: 3600 },
      { id: 'ip_min', scope: 'ip', limit: 60, windowSec: 60 },
    ],
  },
  dating_pass: {
    name: 'dating_pass',
    message: 'You are browsing profiles too quickly. Please pause briefly and try again.',
    rules: [
      { id: 'acct_min', scope: 'account', limit: 60, windowSec: 60 },
      { id: 'acct_hour', scope: 'account', limit: 400, windowSec: 3600 },
      { id: 'ip_min', scope: 'ip', limit: 90, windowSec: 60 },
    ],
  },
  dating_discover_read: {
    name: 'dating_discover_read',
    message: 'Too many Discover feed requests. Please wait a moment.',
    rules: [
      { id: 'acct_min', scope: 'account', limit: 60, windowSec: 60 },
      { id: 'ip_min', scope: 'ip', limit: 90, windowSec: 60 },
    ],
  },
  dating_read: {
    name: 'dating_read',
    message: 'Too many requests to matches and likes. Please wait a moment.',
    rules: [
      { id: 'acct_min', scope: 'account', limit: 90, windowSec: 60 },
      { id: 'ip_min', scope: 'ip', limit: 120, windowSec: 60 },
    ],
  },
  dating_unmatch: {
    name: 'dating_unmatch',
    message: 'Too many unmatch requests. Please wait a moment.',
    rules: [
      { id: 'acct_min', scope: 'account', limit: 15, windowSec: 60 },
      { id: 'ip_min', scope: 'ip', limit: 25, windowSec: 60 },
    ],
  },

  messaging_send: {
    name: 'messaging_send',
    message: 'You are sending messages too fast. Please wait a few seconds before sending again.',
    rules: [
      { id: 'acct_min', scope: 'account', limit: 30, windowSec: 60 },
      {
        id: 'acct_conv_min',
        scope: 'account_target',
        targetParam: 'id',
        limit: 15,
        windowSec: 60,
      },
      { id: 'ip_min', scope: 'ip', limit: 45, windowSec: 60 },
    ],
  },
  messaging_voice_note: {
    name: 'messaging_voice_note',
    message: 'Voice note upload rate limit exceeded. Please wait before sending another.',
    rules: [
      { id: 'acct_min', scope: 'account', limit: 10, windowSec: 60 },
      { id: 'ip_min', scope: 'ip', limit: 15, windowSec: 60 },
    ],
  },
  messaging_media_stream: {
    name: 'messaging_media_stream',
    message: 'Too many media requests. Please pause briefly.',
    rules: [
      { id: 'acct_min', scope: 'account', limit: 120, windowSec: 60 },
      { id: 'ip_min', scope: 'ip', limit: 150, windowSec: 60 },
    ],
  },
  messaging_read: {
    name: 'messaging_read',
    message: 'Too many messaging requests. Please slow down.',
    rules: [
      { id: 'acct_min', scope: 'account', limit: 120, windowSec: 60 },
      { id: 'ip_min', scope: 'ip', limit: 150, windowSec: 60 },
    ],
  },
  realtime_ticket: {
    name: 'realtime_ticket',
    message: 'Too many realtime connection attempts. Reconnecting shortly.',
    rules: [
      { id: 'acct_min', scope: 'account', limit: 20, windowSec: 60 },
      { id: 'ip_min', scope: 'ip', limit: 30, windowSec: 60 },
    ],
  },

  calling_invite: {
    name: 'calling_invite',
    message: 'Too many call invitations sent. Please wait before placing another call.',
    rules: [
      { id: 'acct_min', scope: 'account', limit: 6, windowSec: 60 },
      { id: 'acct_hour', scope: 'account', limit: 25, windowSec: 3600 },
      { id: 'ip_min', scope: 'ip', limit: 10, windowSec: 60 },
    ],
  },
  calling_respond: {
    name: 'calling_respond',
    message: 'Too many call responses. Please wait a moment.',
    rules: [
      { id: 'acct_min', scope: 'account', limit: 20, windowSec: 60 },
      { id: 'ip_min', scope: 'ip', limit: 30, windowSec: 60 },
    ],
  },
  calling_token: {
    name: 'calling_token',
    message: 'Too many call token requests. Please retry shortly.',
    rules: [
      { id: 'acct_min', scope: 'account', limit: 15, windowSec: 60 },
      { id: 'ip_min', scope: 'ip', limit: 20, windowSec: 60 },
    ],
  },
  calling_read: {
    name: 'calling_read',
    message: 'Too many call status requests. Please slow down.',
    rules: [
      { id: 'acct_min', scope: 'account', limit: 60, windowSec: 60 },
      { id: 'ip_min', scope: 'ip', limit: 90, windowSec: 60 },
    ],
  },

  together_invite: {
    name: 'together_invite',
    message: 'Too many activity invitations sent. Please wait before sending more.',
    rules: [
      { id: 'acct_min', scope: 'account', limit: 10, windowSec: 60 },
      { id: 'acct_hour', scope: 'account', limit: 30, windowSec: 3600 },
      { id: 'ip_min', scope: 'ip', limit: 20, windowSec: 60 },
    ],
  },
  together_move: {
    name: 'together_move',
    message: 'Too many game actions in a short period. Please slow down.',
    rules: [
      { id: 'acct_min', scope: 'account', limit: 60, windowSec: 60 },
      { id: 'ip_min', scope: 'ip', limit: 90, windowSec: 60 },
    ],
  },
  together_relationship_propose: {
    name: 'together_relationship_propose',
    message: 'Too many Relationship Mode proposals. Please wait before sending another.',
    rules: [
      { id: 'acct_15m', scope: 'account', limit: 5, windowSec: 900 },
      { id: 'acct_day', scope: 'account', limit: 15, windowSec: 86400 },
      { id: 'ip_15m', scope: 'ip', limit: 10, windowSec: 900 },
    ],
  },
  together_write: {
    name: 'together_write',
    message: 'Too many Together Space updates. Please pause briefly.',
    rules: [
      { id: 'acct_min', scope: 'account', limit: 30, windowSec: 60 },
      { id: 'ip_min', scope: 'ip', limit: 45, windowSec: 60 },
    ],
  },
  together_read: {
    name: 'together_read',
    message: 'Too many Together Space read requests. Please slow down.',
    rules: [
      { id: 'acct_min', scope: 'account', limit: 90, windowSec: 60 },
      { id: 'ip_min', scope: 'ip', limit: 120, windowSec: 60 },
    ],
  },

  billing_order: {
    name: 'billing_order',
    message: 'Too many checkout attempts. Please wait a moment before trying again.',
    rules: [
      { id: 'acct_min', scope: 'account', limit: 10, windowSec: 60 },
      { id: 'acct_hour', scope: 'account', limit: 30, windowSec: 3600 },
      { id: 'ip_min', scope: 'ip', limit: 15, windowSec: 60 },
    ],
  },
  billing_write: {
    name: 'billing_write',
    message: 'Too many billing requests. Please pause briefly.',
    rules: [
      { id: 'acct_min', scope: 'account', limit: 20, windowSec: 60 },
      { id: 'ip_min', scope: 'ip', limit: 30, windowSec: 60 },
    ],
  },
  billing_read: {
    name: 'billing_read',
    message: 'Too many billing status requests. Please slow down.',
    rules: [
      { id: 'acct_min', scope: 'account', limit: 60, windowSec: 60 },
      { id: 'ip_min', scope: 'ip', limit: 90, windowSec: 60 },
    ],
  },

  profiles_presign: {
    name: 'profiles_presign',
    message: 'Too many photo upload initializations. Please wait before uploading more.',
    rules: [
      { id: 'acct_15m', scope: 'account', limit: 15, windowSec: 900 },
      { id: 'ip_15m', scope: 'ip', limit: 25, windowSec: 900 },
    ],
  },
  profiles_write: {
    name: 'profiles_write',
    message: 'Too many profile updates. Please pause briefly.',
    rules: [
      { id: 'acct_min', scope: 'account', limit: 30, windowSec: 60 },
      { id: 'ip_min', scope: 'ip', limit: 45, windowSec: 60 },
    ],
  },
  profiles_read: {
    name: 'profiles_read',
    message: 'Too many profile view requests. Please slow down.',
    rules: [
      { id: 'acct_min', scope: 'account', limit: 90, windowSec: 60 },
      { id: 'ip_min', scope: 'ip', limit: 120, windowSec: 60 },
    ],
  },

  verification_submit: {
    name: 'verification_submit',
    message: 'Too many verification submissions. Please wait before submitting again.',
    rules: [
      { id: 'acct_hour', scope: 'account', limit: 10, windowSec: 3600 },
      { id: 'ip_hour', scope: 'ip', limit: 15, windowSec: 3600 },
    ],
  },
  verification_presign: {
    name: 'verification_presign',
    message: 'Too many verification document upload requests. Please try again later.',
    rules: [
      { id: 'acct_15m', scope: 'account', limit: 12, windowSec: 900 },
      { id: 'ip_15m', scope: 'ip', limit: 20, windowSec: 900 },
    ],
  },
  verification_reviewer: {
    name: 'verification_reviewer',
    message: 'Reviewer API rate limit exceeded. Please pause briefly.',
    rules: [
      { id: 'reviewer_min', scope: 'reviewer', limit: 60, windowSec: 60 },
      { id: 'ip_min', scope: 'ip', limit: 80, windowSec: 60 },
    ],
  },
  verification_read: {
    name: 'verification_read',
    message: 'Too many verification status requests. Please slow down.',
    rules: [
      { id: 'acct_min', scope: 'account', limit: 60, windowSec: 60 },
      { id: 'ip_min', scope: 'ip', limit: 90, windowSec: 60 },
    ],
  },

  safety_report: {
    name: 'safety_report',
    message: 'Safety report submission limit reached temporarily. Please try again later.',
    rules: [
      { id: 'acct_hour', scope: 'account', limit: 10, windowSec: 3600 },
      { id: 'ip_hour', scope: 'ip', limit: 15, windowSec: 3600 },
    ],
  },
  safety_block: {
    name: 'safety_block',
    message: 'Too many block actions in a short window. Please wait a moment.',
    rules: [
      { id: 'acct_15m', scope: 'account', limit: 30, windowSec: 900 },
      { id: 'ip_15m', scope: 'ip', limit: 45, windowSec: 900 },
    ],
  },

  default_authenticated: {
    name: 'default_authenticated',
    message: 'Too many requests. Please slow down.',
    rules: [
      { id: 'acct_min', scope: 'account', limit: 180, windowSec: 60 },
      { id: 'ip_min', scope: 'ip', limit: 240, windowSec: 60 },
    ],
  },
  default_anonymous: {
    name: 'default_anonymous',
    message: 'Too many requests from this network. Please slow down.',
    rules: [{ id: 'ip_min', scope: 'ip', limit: 60, windowSec: 60 }],
  },
};

export interface LoginFailureTrackerConfig {
  ipEmailLimit: number;
  ipEmailWindowSec: number;
  emailGlobalLimit: number;
  emailGlobalWindowSec: number;
}

export const DEFAULT_LOGIN_FAILURE_CONFIG: LoginFailureTrackerConfig = {
  ipEmailLimit: 5,
  ipEmailWindowSec: 900,
  emailGlobalLimit: 12,
  emailGlobalWindowSec: 3600,
};

/**
 * Resolves policy rules including optional environment variable overrides:
 * e.g. RATE_LIMIT_OVERRIDE_AUTH_LOGIN_IP_BURST_LIMIT=5 or RATE_LIMIT_POLICY_OVERRIDES JSON.
 */
export function resolvePolicyDefinition(
  policyName: RateLimitPolicyName,
  env: NodeJS.ProcessEnv = process.env,
): RateLimitPolicyDefinition {
  const base = DEFAULT_RATE_LIMIT_POLICIES[policyName];
  let jsonOverrides: Record<string, Partial<Record<string, { limit?: number; windowSec?: number }>>> = {};
  if (env.RATE_LIMIT_POLICY_OVERRIDES) {
    try {
      const parsed = JSON.parse(env.RATE_LIMIT_POLICY_OVERRIDES);
      if (parsed && typeof parsed === 'object') {
        jsonOverrides = parsed;
      }
    } catch {
      // Ignore malformed JSON override and keep safe defaults
    }
  }

  const rules = base.rules.map((rule) => {
    const envPrefix = `RATE_LIMIT_OVERRIDE_${policyName.toUpperCase()}_${rule.id.toUpperCase()}`;
    const envLimitRaw = env[`${envPrefix}_LIMIT`];
    const envWindowRaw = env[`${envPrefix}_WINDOW_SEC`];
    const jsonRule = jsonOverrides[policyName]?.[rule.id];

    const parsedLimit = Number(envLimitRaw ?? jsonRule?.limit);
    const parsedWindow = Number(envWindowRaw ?? jsonRule?.windowSec);

    return {
      ...rule,
      limit: Number.isInteger(parsedLimit) && parsedLimit > 0 ? parsedLimit : rule.limit,
      windowSec:
        Number.isInteger(parsedWindow) && parsedWindow > 0 ? parsedWindow : rule.windowSec,
    };
  });

  return {
    ...base,
    rules,
  };
}

export const RateLimitPolicy = (policyName: RateLimitPolicyName) =>
  SetMetadata(RATE_LIMIT_POLICY_METADATA, policyName);

export const SkipRateLimit = () => SetMetadata(RATE_LIMIT_SKIP_METADATA, true);
