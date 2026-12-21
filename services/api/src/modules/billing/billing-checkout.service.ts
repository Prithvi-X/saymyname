import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import * as crypto from 'crypto';
import {
  BILLING_PLAN_CATALOG,
  type BillingPlanCode,
} from '@saymyname/contracts';
import { PrismaService } from '../../prisma/prisma.service';
import { assertBillingEnabledOrThrow } from './billing.config';
import { BillingEntitlementService } from './billing-entitlement.service';

@Injectable()
export class BillingCheckoutService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly entitlements: BillingEntitlementService,
  ) {}

  getCatalog() {
    return Object.values(BILLING_PLAN_CATALOG);
  }

  async createOrder(
    userId: string,
    input: {
      planCode: string;
      relationshipId?: string;
      idempotencyKey?: string;
    },
  ) {
    const cfg = assertBillingEnabledOrThrow();
    const spec = BILLING_PLAN_CATALOG[input.planCode as BillingPlanCode];
    if (!spec) {
      throw new BadRequestException(`Unknown billing plan code: ${input.planCode}`);
    }

    const idempotencyKey = (input.idempotencyKey || '').trim();
    if (!idempotencyKey || idempotencyKey.length < 8) {
      throw new BadRequestException('A valid Idempotency-Key header is required.');
    }

    const prismaAny = this.prisma as any;

    // Return existing order cleanly for idempotent retries
    const existing = await prismaAny.billingOrder.findUnique({
      where: { idempotencyKey },
    });
    if (existing) {
      if (existing.userId !== userId) {
        throw new ForbiddenException('Idempotency key belongs to another account.');
      }
      return {
        orderId: existing.id,
        providerOrderId: existing.providerOrderId,
        amountPaise: existing.amountPaise,
        currency: existing.currency,
        planCode: existing.planCode,
        keyId: cfg.razorpayKeyId,
      };
    }

    if (spec.tier === 'TOGETHER_PLUS') {
      if (!input.relationshipId) {
        throw new BadRequestException('Active relationshipId is required for Together+ checkout.');
      }
      const rel = await prismaAny.relationshipSpace?.findUnique?.({
        where: { id: input.relationshipId },
        include: { match: true },
      });
      if (
        !rel ||
        rel.status !== 'active' ||
        (rel.match?.userLowId !== userId && rel.match?.userHighId !== userId)
      ) {
        throw new ForbiddenException(
          'You must be an active member of this mutually activated Relationship Mode space.',
        );
      }
    }

    // Create Razorpay order server-side using authoritative catalog price (never trust client amount)
    const providerOrderId = await this.createProviderOrder(
      spec.amountPaise,
      spec.currency,
      `smn_${Date.now()}`,
      cfg.razorpayKeyId,
      cfg.razorpayKeySecret,
    );

    const created = await prismaAny.billingOrder.create({
      data: {
        userId,
        planCode: spec.code,
        amountPaise: spec.amountPaise,
        currency: spec.currency,
        status: 'CREATED',
        provider: 'RAZORPAY',
        providerOrderId,
        idempotencyKey,
        relationshipId: input.relationshipId || null,
      },
    });

    return {
      orderId: created.id,
      providerOrderId: created.providerOrderId,
      amountPaise: created.amountPaise,
      currency: created.currency,
      planCode: created.planCode,
      keyId: cfg.razorpayKeyId,
    };
  }

  private async createProviderOrder(
    amountPaise: number,
    currency: string,
    receipt: string,
    keyId: string | null,
    keySecret: string | null,
  ): Promise<string> {
    if (!keyId || !keySecret) {
      // Non-production synthetic fallback when keys are omitted in local tests
      return `order_synth_${crypto.randomBytes(8).toString('hex')}`;
    }

    const auth = Buffer.from(`${keyId}:${keySecret}`).toString('base64');
    const res = await fetch('https://api.razorpay.com/v1/orders', {
      method: 'POST',
      headers: {
        Authorization: `Basic ${auth}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ amount: amountPaise, currency, receipt }),
    });
    if (!res.ok) {
      throw new BadRequestException('Payment provider could not initialize the order.');
    }
    const data = (await res.json()) as { id?: string };
    if (!data?.id) {
      throw new BadRequestException('Payment provider returned an invalid order response.');
    }
    return data.id;
  }

  /**
   * Client-return signature verification (order_id|payment_id HMAC-SHA256).
   * Idempotent: if order is already PAID, returns success without double-granting.
   */
  async verifyOrderPayment(
    userId: string,
    orderId: string,
    input: { razorpayOrderId: string; razorpayPaymentId: string; razorpaySignature: string },
  ) {
    const cfg = assertBillingEnabledOrThrow();
    const prismaAny = this.prisma as any;

    const order = await prismaAny.billingOrder.findUnique({ where: { id: orderId } });
    if (!order || order.userId !== userId) {
      throw new NotFoundException('Billing order not found.');
    }
    if (order.providerOrderId !== input.razorpayOrderId) {
      throw new BadRequestException('Order reference mismatch.');
    }
    if (order.status === 'PAID') {
      return { status: 'PAID', alreadyProcessed: true };
    }

    if (!cfg.razorpayKeySecret) {
      throw new UnauthorizedException('Payment verification secret is not configured.');
    }

    const expected = crypto
      .createHmac('sha256', cfg.razorpayKeySecret)
      .update(`${input.razorpayOrderId}|${input.razorpayPaymentId}`)
      .digest('hex');

    if (!safeHexEqual(expected, input.razorpaySignature)) {
      throw new UnauthorizedException('Invalid payment signature.');
    }

    await this.markOrderPaidAndGrant(order.providerOrderId, input.razorpayPaymentId);
    return { status: 'PAID', alreadyProcessed: false };
  }

  async markOrderPaidAndGrant(providerOrderId: string, providerPaymentId: string): Promise<boolean> {
    const prismaAny = this.prisma as any;
    return prismaAny.$transaction(async (tx: any) => {
      const order = await tx.billingOrder.findUnique({
        where: { providerOrderId },
      });
      if (!order || order.status === 'PAID') {
        return false;
      }

      const now = new Date();
      await tx.billingOrder.update({
        where: { id: order.id },
        data: {
          status: 'PAID',
          providerPaymentId,
          paidAt: now,
        },
      });

      let partnerUserId: string | null = null;
      if (order.relationshipId) {
        const rel = await tx.relationshipSpace?.findUnique?.({
          where: { id: order.relationshipId },
          include: { match: true },
        });
        if (rel?.match) {
          partnerUserId =
            rel.match.userLowId === order.userId ? rel.match.userHighId : rel.match.userLowId;
        }
      }

      await this.entitlements.grantEntitlementForPaidOrder(
        tx,
        {
          id: order.id,
          userId: order.userId,
          planCode: order.planCode as BillingPlanCode,
          relationshipId: order.relationshipId,
        },
        partnerUserId,
        now,
      );

      return true;
    });
  }

  /**
   * 1-click cancel (BOLA-protected). Retains paid access until expiresAt.
   */
  async cancelSubscription(userId: string, subscriptionId: string) {
    const prismaAny = this.prisma as any;
    const sub = await prismaAny.userSubscription.findUnique({
      where: { id: subscriptionId },
    });
    if (!sub || sub.userId !== userId) {
      throw new NotFoundException('Subscription not found.');
    }
    if (sub.cancelAtPeriodEnd || sub.status === 'CANCELLED' || sub.status === 'EXPIRED') {
      return sub;
    }

    return prismaAny.userSubscription.update({
      where: { id: subscriptionId },
      data: {
        cancelAtPeriodEnd: true,
        status: 'CANCEL_AT_PERIOD_END',
        cancelledAt: new Date(),
      },
    });
  }

  async listReceipts(userId: string) {
    const prismaAny = this.prisma as any;
    const rows = await prismaAny.billingOrder.findMany({
      where: {
        userId,
        status: { in: ['PAID', 'REFUNDED'] },
      },
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        planCode: true,
        amountPaise: true,
        currency: true,
        status: true,
        paidAt: true,
        createdAt: true,
      },
    });
    return rows || [];
  }
}

export function safeHexEqual(a: string, b: string): boolean {
  if (!a || !b) return false;
  const bufA = Buffer.from(a, 'utf8');
  const bufB = Buffer.from(b, 'utf8');
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}
