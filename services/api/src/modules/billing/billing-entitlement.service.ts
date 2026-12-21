import { Injectable } from '@nestjs/common';
import {
  BILLING_PLAN_CATALOG,
  type BillingEntitlementsDto,
  type BillingPlanCode,
} from '@saymyname/contracts';
import { PrismaService } from '../../prisma/prisma.service';
import { isBillingEnabled } from './billing.config';

export type TogetherRevokeReason =
  | 'RELATIONSHIP_ENDED'
  | 'UNMATCHED'
  | 'BLOCKED'
  | 'SUBSCRIPTION_EXPIRED';

export function getIsoWeekKey(now: Date = new Date()): string {
  const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
  const dayNum = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil(((d.getTime() - yearStart.getTime()) / 86_400_000 + 1) / 7);
  return `${d.getUTCFullYear()}-W${String(weekNo).padStart(2, '0')}`;
}

/**
 * Read-only entitlement interface exported to other modules (dating, profiles, together, safety).
 * Other modules MUST NOT write billing tables directly.
 */
@Injectable()
export class BillingEntitlementService {
  constructor(private readonly prisma: PrismaService) {}

  async getEntitlements(userId: string, now: Date = new Date()): Promise<BillingEntitlementsDto> {
    const billingEnabled = isBillingEnabled();
    const weekKey = getIsoWeekKey(now);

    if (!billingEnabled) {
      return {
        billingEnabled: false,
        isPlusActive: false,
        isTogetherPlusActive: false,
        priorityNotesBalance: 0,
        freeWeeklyAllowance: {
          noteAvailable: true,
          revealAvailable: true,
          rewindAvailable: true,
        },
        activeSubscriptions: [],
      };
    }

    const prismaAny = this.prisma as any;
    const [wallet, subs, activeShare] = await Promise.all([
      prismaAny.consumableWallet?.findUnique?.({ where: { userId } }) ?? Promise.resolve(null),
      prismaAny.userSubscription?.findMany?.({
        where: {
          userId,
          status: { in: ['ACTIVE', 'CANCEL_AT_PERIOD_END'] },
          expiresAt: { gt: now },
        },
        orderBy: { expiresAt: 'desc' },
      }) ?? Promise.resolve([]),
      prismaAny.togetherEntitlementShare?.findFirst?.({
        where: {
          beneficiaryUserId: userId,
          active: true,
          subscription: {
            status: { in: ['ACTIVE', 'CANCEL_AT_PERIOD_END'] },
            expiresAt: { gt: now },
          },
        },
      }) ?? Promise.resolve(null),
    ]);

    const activeSubs = Array.isArray(subs) ? subs : [];
    const hasPlusSub = activeSubs.some((s: any) => s.tier === 'PLUS');
    const hasTogetherSub = activeSubs.some((s: any) => s.tier === 'TOGETHER_PLUS');
    const isPlusActive = hasPlusSub || Boolean(wallet?.isFoundingMember);
    const isTogetherPlusActive = hasTogetherSub || Boolean(activeShare);

    return {
      billingEnabled: true,
      isPlusActive,
      isTogetherPlusActive,
      priorityNotesBalance: wallet?.priorityNotesBalance ?? 0,
      freeWeeklyAllowance: {
        noteAvailable: wallet?.freeNoteUsedWeekKey !== weekKey,
        revealAvailable: wallet?.freeRevealUsedWeekKey !== weekKey,
        rewindAvailable: wallet?.freeRewindUsedWeekKey !== weekKey,
      },
      activeSubscriptions: activeSubs.map((s: any) => ({
        id: s.id,
        planCode: s.planCode as BillingPlanCode,
        tier: s.tier,
        status: s.status,
        expiresAt: new Date(s.expiresAt).toISOString(),
        cancelAtPeriodEnd: Boolean(s.cancelAtPeriodEnd),
      })),
    };
  }

  /**
   * Idempotently grants a verified paid order's entitlement inside a DB transaction.
   * For TOGETHER_*, activates payer subscription AND creates an active share for the partner.
   */
  async grantEntitlementForPaidOrder(
    tx: any,
    order: {
      id: string;
      userId: string;
      planCode: BillingPlanCode;
      relationshipId?: string | null;
    },
    partnerUserId: string | null,
    now: Date = new Date(),
  ): Promise<void> {
    const spec = BILLING_PLAN_CATALOG[order.planCode];
    if (!spec) return;

    if (spec.tier === 'CONSUMABLE') {
      const credits = spec.noteCredits ?? 0;
      await tx.consumableWallet.upsert({
        where: { userId: order.userId },
        create: {
          userId: order.userId,
          priorityNotesBalance: credits,
        },
        update: {
          priorityNotesBalance: { increment: credits },
        },
      });
      return;
    }

    const durationMs = (spec.durationHours ?? 30 * 24) * 60 * 60 * 1000;
    const expiresAt = new Date(now.getTime() + durationMs);

    const sub = await tx.userSubscription.create({
      data: {
        userId: order.userId,
        planCode: order.planCode,
        tier: spec.tier,
        status: 'ACTIVE',
        startsAt: now,
        expiresAt,
        cancelAtPeriodEnd: false,
        sourceOrderId: order.id,
      },
    });

    if (spec.tier === 'TOGETHER_PLUS' && order.relationshipId && partnerUserId) {
      // Ensure no duplicate active share exists for this relationship
      await tx.togetherEntitlementShare.updateMany({
        where: { relationshipId: order.relationshipId, active: true },
        data: { active: false, revokedAt: now, revokeReason: 'SUBSCRIPTION_EXPIRED' },
      });
      await tx.togetherEntitlementShare.create({
        data: {
          subscriptionId: sub.id,
          relationshipId: order.relationshipId,
          payerUserId: order.userId,
          beneficiaryUserId: partnerUserId,
          active: true,
        },
      });
    }
  }

  /**
   * Safety-first clean split hook:
   * Immediately revokes the non-paying partner's shared Together+ entitlement when either
   * partner exits Relationship Mode, unmatches, or blocks. The payer keeps their remaining period.
   */
  async revokeSharedTogetherEntitlement(
    relationshipId: string,
    reason: TogetherRevokeReason,
    now: Date = new Date(),
  ): Promise<void> {
    const prismaAny = this.prisma as any;
    await prismaAny.togetherEntitlementShare?.updateMany?.({
      where: { relationshipId, active: true },
      data: {
        active: false,
        revokedAt: now,
        revokeReason: reason,
      },
    });
  }
}
