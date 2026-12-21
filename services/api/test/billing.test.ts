import { describe, it, beforeEach } from 'node:test';
import * as assert from 'node:assert/strict';
import * as crypto from 'crypto';
import { ServiceUnavailableException, UnauthorizedException, NotFoundException } from '@nestjs/common';
import { BILLING_PLAN_CATALOG } from '@saymyname/contracts';
import { BillingEntitlementService } from '../src/modules/billing/billing-entitlement.service';
import { BillingCheckoutService } from '../src/modules/billing/billing-checkout.service';
import { BillingWebhookController } from '../src/modules/billing/billing-webhook.controller';

function makeInMemoryBillingPrisma() {
  const orders: any[] = [];
  const subs: any[] = [];
  const shares: any[] = [];
  const wallets = new Map<string, any>();
  const webhookEvents = new Map<string, any>();
  const relationships = new Map<string, any>();

  const tx: any = {
    billingOrder: {
      findUnique: async ({ where }: any) => {
        if (where.id) return orders.find((o) => o.id === where.id) ?? null;
        if (where.providerOrderId) return orders.find((o) => o.providerOrderId === where.providerOrderId) ?? null;
        if (where.idempotencyKey) return orders.find((o) => o.idempotencyKey === where.idempotencyKey) ?? null;
        return null;
      },
      findMany: async ({ where }: any) =>
        orders.filter(
          (o) =>
            o.userId === where.userId &&
            (!where.status?.in || where.status.in.includes(o.status)),
        ),
      create: async ({ data }: any) => {
        const row = { id: crypto.randomUUID(), createdAt: new Date(), ...data };
        orders.push(row);
        return row;
      },
      update: async ({ where, data }: any) => {
        const row = orders.find((o) => o.id === where.id);
        Object.assign(row, data);
        return row;
      },
      updateMany: async ({ where, data }: any) => {
        for (const o of orders) {
          if (
            (!where.providerOrderId || o.providerOrderId === where.providerOrderId) &&
            (!where.providerPaymentId || o.providerPaymentId === where.providerPaymentId) &&
            (!where.status || o.status === where.status)
          ) {
            Object.assign(o, data);
          }
        }
      },
    },
    userSubscription: {
      findUnique: async ({ where }: any) => subs.find((s) => s.id === where.id) ?? null,
      findMany: async ({ where }: any) =>
        subs.filter(
          (s) =>
            s.userId === where.userId &&
            (!where.status?.in || where.status.in.includes(s.status)) &&
            (!where.expiresAt?.gt || new Date(s.expiresAt) > where.expiresAt.gt),
        ),
      create: async ({ data }: any) => {
        const row = { id: crypto.randomUUID(), createdAt: new Date(), ...data };
        subs.push(row);
        return row;
      },
      update: async ({ where, data }: any) => {
        const row = subs.find((s) => s.id === where.id);
        Object.assign(row, data);
        return row;
      },
    },
    togetherEntitlementShare: {
      findFirst: async ({ where }: any) =>
        shares.find((sh) => {
          if (sh.beneficiaryUserId !== where.beneficiaryUserId) return false;
          if (where.active !== undefined && sh.active !== where.active) return false;
          if (where.subscription) {
            const sub = subs.find((s) => s.id === sh.subscriptionId);
            if (!sub) return false;
            if (!where.subscription.status.in.includes(sub.status)) return false;
            if (new Date(sub.expiresAt) <= where.subscription.expiresAt.gt) return false;
          }
          return true;
        }) ?? null,
      create: async ({ data }: any) => {
        const row = { id: crypto.randomUUID(), createdAt: new Date(), ...data };
        shares.push(row);
        return row;
      },
      updateMany: async ({ where, data }: any) => {
        for (const sh of shares) {
          if (
            (!where.relationshipId || sh.relationshipId === where.relationshipId) &&
            (where.active === undefined || sh.active === where.active)
          ) {
            Object.assign(sh, data);
          }
        }
      },
    },
    consumableWallet: {
      findUnique: async ({ where }: any) => wallets.get(where.userId) ?? null,
      upsert: async ({ where, create, update }: any) => {
        const cur = wallets.get(where.userId);
        if (!cur) {
          wallets.set(where.userId, { ...create });
          return wallets.get(where.userId);
        }
        if (update.priorityNotesBalance?.increment) {
          cur.priorityNotesBalance += update.priorityNotesBalance.increment;
        }
        return cur;
      },
    },
    billingWebhookEvent: {
      findUnique: async ({ where }: any) => webhookEvents.get(where.providerEventId) ?? null,
      create: async ({ data }: any) => {
        webhookEvents.set(data.providerEventId, { ...data });
        return data;
      },
      update: async ({ where, data }: any) => {
        const cur = webhookEvents.get(where.providerEventId);
        if (cur) Object.assign(cur, data);
        return cur;
      },
    },
    relationshipSpace: {
      findUnique: async ({ where }: any) => relationships.get(where.id) ?? null,
    },
    $transaction: async (fn: any) => fn(tx),
  };

  return { prisma: tx, orders, subs, shares, wallets, webhookEvents, relationships };
}

describe('Phase 7 Billing & Server-Authoritative Entitlements', () => {
  beforeEach(() => {
    delete process.env.BILLING_ENABLED;
    delete process.env.RAZORPAY_KEY_ID;
    delete process.env.RAZORPAY_KEY_SECRET;
    delete process.env.RAZORPAY_WEBHOOK_SECRET;
  });

  it('BILLING_ENABLED=false disables checkout with 503 BILLING_DISABLED and leaves entitlements free', async () => {
    const db = makeInMemoryBillingPrisma();
    const ent = new BillingEntitlementService(db.prisma);
    const checkout = new BillingCheckoutService(db.prisma, ent);

    const status = await ent.getEntitlements('user-a');
    assert.equal(status.billingEnabled, false);
    assert.equal(status.freeWeeklyAllowance.noteAvailable, true);
    assert.equal(status.freeWeeklyAllowance.revealAvailable, true);

    await assert.rejects(
      () => checkout.createOrder('user-a', { planCode: 'PLUS_MONTHLY', idempotencyKey: 'idem-12345678' }),
      (err: unknown) => err instanceof ServiceUnavailableException,
    );
  });

  it('enforces server-authoritative catalog pricing, webhook HMAC, and strict idempotency', async () => {
    process.env.BILLING_ENABLED = 'true';
    process.env.RAZORPAY_WEBHOOK_SECRET = 'whsec_test_secret_1234567890';

    const db = makeInMemoryBillingPrisma();
    const ent = new BillingEntitlementService(db.prisma);
    const checkout = new BillingCheckoutService(db.prisma, ent);
    const webhook = new BillingWebhookController(db.prisma, checkout);

    const order = await checkout.createOrder('user-a', {
      planCode: 'NOTE_PACK_3',
      idempotencyKey: 'idem-notes-001',
    });
    assert.equal(order.amountPaise, BILLING_PLAN_CATALOG.NOTE_PACK_3.amountPaise);
    assert.equal(order.amountPaise, 7900);

    const bodyObj = {
      id: 'evt_001',
      event: 'payment.captured',
      payload: { payment: { entity: { id: 'pay_001', order_id: order.providerOrderId } } },
    };
    const rawBody = Buffer.from(JSON.stringify(bodyObj));
    const goodSig = crypto
      .createHmac('sha256', process.env.RAZORPAY_WEBHOOK_SECRET)
      .update(rawBody)
      .digest('hex');

    // Invalid HMAC rejected with 401
    await assert.rejects(
      () => webhook.handleRazorpayWebhook({ rawBody, body: bodyObj } as any, 'deadbeef', 'evt_001'),
      (err: unknown) => err instanceof UnauthorizedException,
    );

    // Valid webhook credits 3 notes once
    const first = await webhook.handleRazorpayWebhook(
      { rawBody, body: bodyObj } as any,
      goodSig,
      'evt_001',
    );
    assert.equal(first.duplicate, false);

    // Replaying exact same event does NOT double-credit
    const replay = await webhook.handleRazorpayWebhook(
      { rawBody, body: bodyObj } as any,
      goodSig,
      'evt_001',
    );
    assert.equal(replay.duplicate, true);

    const after = await ent.getEntitlements('user-a');
    assert.equal(after.priorityNotesBalance, 3);
  });

  it('Together+ unlocks both partners and cleanly revokes beneficiary on exit while keeping payer intact', async () => {
    process.env.BILLING_ENABLED = 'true';
    const db = makeInMemoryBillingPrisma();
    db.relationships.set('rel-1', {
      id: 'rel-1',
      status: 'active',
      match: { userLowId: 'payer', userHighId: 'partner' },
    });

    const ent = new BillingEntitlementService(db.prisma);
    const checkout = new BillingCheckoutService(db.prisma, ent);

    const order = await checkout.createOrder('payer', {
      planCode: 'TOGETHER_TERM',
      relationshipId: 'rel-1',
      idempotencyKey: 'idem-together-001',
    });
    await checkout.markOrderPaidAndGrant(order.providerOrderId, 'pay_tog_001');

    const payerBefore = await ent.getEntitlements('payer');
    const partnerBefore = await ent.getEntitlements('partner');
    assert.equal(payerBefore.isTogetherPlusActive, true);
    assert.equal(partnerBefore.isTogetherPlusActive, true);

    // Clean split when relationship ends
    await ent.revokeSharedTogetherEntitlement('rel-1', 'RELATIONSHIP_ENDED');

    const payerAfter = await ent.getEntitlements('payer');
    const partnerAfter = await ent.getEntitlements('partner');
    assert.equal(payerAfter.isTogetherPlusActive, true, 'Payer must retain remaining period');
    assert.equal(partnerAfter.isTogetherPlusActive, false, 'Beneficiary loses shared access immediately');
  });

  it('enforces BOLA protection on 1-click subscription cancellation', async () => {
    process.env.BILLING_ENABLED = 'true';
    const db = makeInMemoryBillingPrisma();
    const ent = new BillingEntitlementService(db.prisma);
    const checkout = new BillingCheckoutService(db.prisma, ent);

    const order = await checkout.createOrder('owner-a', {
      planCode: 'PLUS_MONTHLY',
      idempotencyKey: 'idem-sub-001',
    });
    await checkout.markOrderPaidAndGrant(order.providerOrderId, 'pay_sub_001');
    const subId = db.subs[0].id;

    // Another user cannot cancel owner-a's subscription
    await assert.rejects(
      () => checkout.cancelSubscription('attacker-b', subId),
      (err: unknown) => err instanceof NotFoundException,
    );

    // Owner cancels cleanly in 1 click (retains access until expiresAt)
    const cancelled = await checkout.cancelSubscription('owner-a', subId);
    assert.equal(cancelled.cancelAtPeriodEnd, true);
    assert.equal(cancelled.status, 'CANCEL_AT_PERIOD_END');

    const entAfter = await ent.getEntitlements('owner-a');
    assert.equal(entAfter.isPlusActive, true);
  });
});
