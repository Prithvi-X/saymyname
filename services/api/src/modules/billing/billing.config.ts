import { ServiceUnavailableException } from '@nestjs/common';

export interface BillingRuntimeConfig {
  enabled: boolean;
  razorpayKeyId: string | null;
  razorpayKeySecret: string | null;
  razorpayWebhookSecret: string | null;
}

export function getBillingRuntimeConfig(): BillingRuntimeConfig {
  const enabled = String(process.env.BILLING_ENABLED || 'false').toLowerCase() === 'true';
  return {
    enabled,
    razorpayKeyId: process.env.RAZORPAY_KEY_ID || null,
    razorpayKeySecret: process.env.RAZORPAY_KEY_SECRET || null,
    razorpayWebhookSecret: process.env.RAZORPAY_WEBHOOK_SECRET || null,
  };
}

export function isBillingEnabled(): boolean {
  return getBillingRuntimeConfig().enabled;
}

/**
 * Fail-closed startup validation:
 * In production, BILLING_ENABLED=true without all Razorpay secrets aborts boot immediately.
 */
export function assertBillingConfigValid(): void {
  const cfg = getBillingRuntimeConfig();
  if (!cfg.enabled) return;

  const missing: string[] = [];
  if (!cfg.razorpayKeyId) missing.push('RAZORPAY_KEY_ID');
  if (!cfg.razorpayKeySecret) missing.push('RAZORPAY_KEY_SECRET');
  if (!cfg.razorpayWebhookSecret) missing.push('RAZORPAY_WEBHOOK_SECRET');

  if (missing.length > 0 && process.env.NODE_ENV === 'production') {
    throw new Error(
      `BILLING_ENABLED=true requires Razorpay secrets in production: ${missing.join(', ')}`,
    );
  }
}

export function assertBillingEnabledOrThrow(): BillingRuntimeConfig {
  const cfg = getBillingRuntimeConfig();
  if (!cfg.enabled) {
    throw new ServiceUnavailableException({
      code: 'BILLING_DISABLED',
      message: 'SayMyName billing is currently disabled. Core features remain free.',
    });
  }
  return cfg;
}
