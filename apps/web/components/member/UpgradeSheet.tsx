'use client';

import React, { useState } from 'react';
import {
  BILLING_PLAN_CATALOG,
  type BillingPlanCode,
} from '@saymyname/contracts';
import { Button, ModalSheet, SegmentedControl } from '../ui';

export interface UpgradeSheetProps {
  isOpen: boolean;
  onClose: () => void;
  billingEnabled: boolean;
  inRelationshipMode?: boolean;
  onStartCheckout: (planCode: BillingPlanCode) => Promise<void>;
}

type PlanTab = 'PLUS' | 'TOGETHER';

const PLUS_PLANS: readonly BillingPlanCode[] = ['PLUS_WEEKEND', 'PLUS_MONTHLY', 'PLUS_TERM'];
const TOGETHER_PLANS: readonly BillingPlanCode[] = ['TOGETHER_MONTHLY', 'TOGETHER_TERM'];

/**
 * Calm UpgradeSheet built on ModalSheet (member-ui-contract.md).
 * Strictly renders null when billingEnabled === false.
 * Zero dark patterns, zero countdown timers, single primary CTA ("Pay with UPI").
 */
export const UpgradeSheet: React.FC<UpgradeSheetProps> = ({
  isOpen,
  onClose,
  billingEnabled,
  inRelationshipMode = false,
  onStartCheckout,
}) => {
  const [tab, setTab] = useState<PlanTab>('PLUS');
  const [selectedPlan, setSelectedPlan] = useState<BillingPlanCode>('PLUS_TERM');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!billingEnabled || !isOpen) return null;

  const visiblePlans = tab === 'TOGETHER' ? TOGETHER_PLANS : PLUS_PLANS;

  const handlePay = async () => {
    setError(null);
    setBusy(true);
    try {
      await onStartCheckout(selectedPlan);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Unable to start UPI checkout.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <ModalSheet
      isOpen={isOpen}
      onClose={onClose}
      title={tab === 'TOGETHER' ? 'Together+' : 'SayMyName Plus'}
      description={
        tab === 'TOGETHER'
          ? 'One pass unlocks Together+ for both of you.'
          : 'Optional extras to save time. Core matching, chat, and calls stay free.'
      }
      maxWidth="md"
    >
      <div className="flex flex-col gap-5">
        {inRelationshipMode && (
          <SegmentedControl
            ariaLabel="Plan category"
            value={tab}
            onChange={(next) => {
              setTab(next);
              setSelectedPlan(next === 'TOGETHER' ? 'TOGETHER_TERM' : 'PLUS_TERM');
            }}
            options={[
              { value: 'PLUS', label: 'SayMyName Plus' },
              { value: 'TOGETHER', label: 'Together+' },
            ]}
          />
        )}

        <div className="flex flex-col gap-2.5">
          {visiblePlans.map((code) => {
            const plan = BILLING_PLAN_CATALOG[code];
            const active = selectedPlan === code;
            const rupees = Math.round(plan.amountPaise / 100);
            return (
              <button
                key={code}
                type="button"
                onClick={() => setSelectedPlan(code)}
                className={`w-full text-left p-4 rounded-[12px] border transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#2F7CF6] ${
                  active
                    ? 'bg-[#181C24] border-[#2F7CF6]/70'
                    : 'bg-[#0E1116] border-white/[0.07] hover:border-white/[0.14]'
                }`}
              >
                <div className="flex items-baseline justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <span className="text-[14.5px] font-semibold text-[#F0F1EE]">
                      {plan.label}
                    </span>
                    {plan.highlight && (
                      <span className="text-[11px] font-medium text-[#6DBE98]">
                        {plan.highlight}
                      </span>
                    )}
                  </div>
                  <span className="text-[16px] font-semibold text-[#F0F1EE] tabular-nums">
                    ₹{rupees}
                  </span>
                </div>
                <p className="text-[12.5px] text-[#A6B0BC] mt-1">{plan.summary}</p>
              </button>
            );
          })}
        </div>

        {error && (
          <p role="alert" className="text-[12.5px] text-[#E87171]">
            {error}
          </p>
        )}

        <Button
          theme="pixel-signal"
          variant="primary"
          size="lg"
          isLoading={busy}
          onClick={() => void handlePay()}
          className="w-full"
        >
          Pay with UPI
        </Button>

        <p className="text-[12px] text-[#6F7A87] text-center leading-relaxed">
          Cancel anytime in 1 click. Core matching, chat, and audio calls stay free.
        </p>
      </div>
    </ModalSheet>
  );
};

export default UpgradeSheet;
