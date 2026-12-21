/**
 * Server-authoritative Billing Plan Catalog (INR, paise).
 * Never trust client-submitted amounts or durations.
 */
export type BillingPlanCode =
  | 'NOTE_SINGLE'
  | 'NOTE_PACK_3'
  | 'PLUS_WEEKEND'
  | 'PLUS_MONTHLY'
  | 'PLUS_TERM'
  | 'TOGETHER_MONTHLY'
  | 'TOGETHER_TERM';

export type BillingTier = 'CONSUMABLE' | 'PLUS' | 'TOGETHER_PLUS';

export interface BillingPlanSpec {
  code: BillingPlanCode;
  tier: BillingTier;
  label: string;
  amountPaise: number;
  currency: 'INR';
  durationHours?: number;
  noteCredits?: number;
  summary: string;
  highlight?: string;
}

export const BILLING_PLAN_CATALOG: Record<BillingPlanCode, BillingPlanSpec> = {
  NOTE_SINGLE: {
    code: 'NOTE_SINGLE',
    tier: 'CONSUMABLE',
    label: '1 Priority Note',
    amountPaise: 2900,
    currency: 'INR',
    noteCredits: 1,
    summary: 'Add a thoughtful note when sending a Like.',
  },
  NOTE_PACK_3: {
    code: 'NOTE_PACK_3',
    tier: 'CONSUMABLE',
    label: '3 Priority Notes',
    amountPaise: 7900,
    currency: 'INR',
    noteCredits: 3,
    summary: 'Three Priority Notes to stand out calmly.',
  },
  PLUS_WEEKEND: {
    code: 'PLUS_WEEKEND',
    tier: 'PLUS',
    label: 'Weekend Pass',
    amountPaise: 4900,
    currency: 'INR',
    durationHours: 72,
    summary: '72 hours of Plus access.',
  },
  PLUS_MONTHLY: {
    code: 'PLUS_MONTHLY',
    tier: 'PLUS',
    label: 'Monthly',
    amountPaise: 14900,
    currency: 'INR',
    durationHours: 30 * 24,
    summary: '30 days of SayMyName Plus.',
  },
  PLUS_TERM: {
    code: 'PLUS_TERM',
    tier: 'PLUS',
    label: 'Term Pass',
    amountPaise: 34900,
    currency: 'INR',
    durationHours: 120 * 24,
    summary: '120 days (4-month IITM term) — ₹87/mo.',
    highlight: 'Best value',
  },
  TOGETHER_MONTHLY: {
    code: 'TOGETHER_MONTHLY',
    tier: 'TOGETHER_PLUS',
    label: 'Together+ Monthly',
    amountPaise: 19900,
    currency: 'INR',
    durationHours: 30 * 24,
    summary: 'One pass unlocks Together+ for both of you.',
  },
  TOGETHER_TERM: {
    code: 'TOGETHER_TERM',
    tier: 'TOGETHER_PLUS',
    label: 'Together+ Term Pass',
    amountPaise: 49900,
    currency: 'INR',
    durationHours: 120 * 24,
    summary: '120 days for both partners — ₹62/person/mo.',
    highlight: 'Best value',
  },
};

export const ALL_BILLING_PLAN_CODES = Object.keys(BILLING_PLAN_CATALOG) as BillingPlanCode[];

export interface BillingEntitlementsDto {
  billingEnabled: boolean;
  isPlusActive: boolean;
  isTogetherPlusActive: boolean;
  priorityNotesBalance: number;
  freeWeeklyAllowance: {
    noteAvailable: boolean;
    revealAvailable: boolean;
    rewindAvailable: boolean;
  };
  activeSubscriptions: Array<{
    id: string;
    planCode: BillingPlanCode;
    tier: string;
    status: string;
    expiresAt: string;
    cancelAtPeriodEnd: boolean;
  }>;
}
