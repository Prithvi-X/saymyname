'use client';

import React, { useState } from 'react';
import type { BillingEntitlementsDto } from '@saymyname/contracts';
import { Button, SurfaceCard } from '../ui';

export interface MembershipBillingCardProps {
  entitlements: BillingEntitlementsDto | null;
  receipts?: Array<{
    id: string;
    planCode: string;
    amountPaise: number;
    status: string;
    paidAt: string | null;
  }>;
  onCancelSubscription: (subscriptionId: string) => Promise<void>;
  onOpenUpgrade: () => void;
}

/**
 * Clean Membership & Billing card for Profile → Account.
 * Strictly renders null when billingEnabled === false.
 * Zero nested boxes — hairline-divided rows + genuine 1-click cancel.
 */
export const MembershipBillingCard: React.FC<MembershipBillingCardProps> = ({
  entitlements,
  receipts = [],
  onCancelSubscription,
  onOpenUpgrade,
}) => {
  const [confirmCancelId, setConfirmCancelId] = useState<string | null>(null);
  const [cancelling, setCancelling] = useState(false);

  if (!entitlements || !entitlements.billingEnabled) return null;

  const activeSub = entitlements.activeSubscriptions[0] ?? null;

  const handleConfirmCancel = async (subId: string) => {
    setCancelling(true);
    try {
      await onCancelSubscription(subId);
      setConfirmCancelId(null);
    } finally {
      setCancelling(false);
    }
  };

  return (
    <SurfaceCard padding="md" className="flex flex-col gap-4">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-[16px] font-semibold text-[#F0F1EE]">
          Membership &amp; Billing
        </h2>
        {!activeSub && (
          <Button theme="pixel-signal" variant="secondary" size="sm" onClick={onOpenUpgrade}>
            View Plans
          </Button>
        )}
      </div>

      <div className="divide-y divide-white/[0.07]">
        <div className="py-3 flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="text-[13.5px] font-medium text-[#F0F1EE]">Current plan</p>
            <p className="text-[12px] text-[#6F7A87] mt-0.5">
              {activeSub
                ? `${activeSub.tier === 'TOGETHER_PLUS' ? 'Together+' : 'SayMyName Plus'} · Expires ${new Date(activeSub.expiresAt).toLocaleDateString()}`
                : 'Free (core matching, chat, and audio calls included)'}
            </p>
          </div>
          {activeSub && !activeSub.cancelAtPeriodEnd && (
            confirmCancelId === activeSub.id ? (
              <div className="flex items-center gap-2">
                <Button
                  theme="pixel-signal"
                  variant="ghost"
                  size="sm"
                  onClick={() => setConfirmCancelId(null)}
                  disabled={cancelling}
                >
                  Keep Plan
                </Button>
                <Button
                  theme="pixel-signal"
                  variant="secondary"
                  size="sm"
                  isLoading={cancelling}
                  onClick={() => void handleConfirmCancel(activeSub.id)}
                >
                  Confirm Cancel
                </Button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmCancelId(activeSub.id)}
                className="text-[12.5px] font-medium text-[#E87171] hover:underline"
              >
                Cancel Subscription
              </button>
            )
          )}
          {activeSub?.cancelAtPeriodEnd && (
            <span className="text-[12px] text-[#DFB360]">Cancels at period end</span>
          )}
        </div>

        <div className="py-3 flex items-center justify-between gap-2">
          <p className="text-[13.5px] font-medium text-[#F0F1EE]">Priority Notes balance</p>
          <span className="text-[13px] text-[#A6B0BC] tabular-nums">
            {entitlements.priorityNotesBalance}
          </span>
        </div>

        {receipts.length > 0 && (
          <div className="pt-3 space-y-2">
            <p className="text-[12px] font-medium text-[#6F7A87]">Recent receipts</p>
            {receipts.slice(0, 5).map((r) => (
              <div key={r.id} className="flex items-center justify-between text-[12.5px] text-[#A6B0BC]">
                <span>{r.planCode.replace(/_/g, ' ')}</span>
                <span className="tabular-nums">
                  ₹{Math.round(r.amountPaise / 100)} · {r.status}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </SurfaceCard>
  );
};

export default MembershipBillingCard;
