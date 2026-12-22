import {
  Controller,
  Headers,
  HttpCode,
  HttpStatus,
  Post,
  Req,
  UnauthorizedException,
} from '@nestjs/common';
import * as crypto from 'crypto';
import type { Request } from 'express';
import { PrismaService } from '../../prisma/prisma.service';
import { getBillingRuntimeConfig } from './billing.config';
import { BillingCheckoutService, safeHexEqual } from './billing-checkout.service';
import { SkipRateLimit } from '../rate-limiting/rate-limit-policy';

@Controller('billing/webhooks')
export class BillingWebhookController {
  constructor(
    private readonly prisma: PrismaService,
    private readonly checkout: BillingCheckoutService,
  ) {}

  /**
   * Razorpay server-to-server webhook (exempt from user session auth).
   * Protected by raw-body HMAC-SHA256 signature verification + unique event idempotency.
   */
  @Post('razorpay')
  @SkipRateLimit()
  @HttpCode(HttpStatus.OK)
  async handleRazorpayWebhook(
    @Req() req: Request & { rawBody?: Buffer },
    @Headers('x-razorpay-signature') signature?: string,
    @Headers('x-razorpay-event-id') headerEventId?: string,
  ) {
    const cfg = getBillingRuntimeConfig();
    if (!cfg.enabled || !cfg.razorpayWebhookSecret) {
      throw new UnauthorizedException('Billing webhook endpoint is disabled or unconfigured.');
    }

    const rawBody = req.rawBody ? req.rawBody : Buffer.from(JSON.stringify(req.body || {}));
    const expectedSig = crypto
      .createHmac('sha256', cfg.razorpayWebhookSecret)
      .update(rawBody)
      .digest('hex');

    if (!signature || !safeHexEqual(expectedSig, signature)) {
      throw new UnauthorizedException('Invalid webhook signature.');
    }

    const payload = typeof req.body === 'object' && req.body ? req.body : JSON.parse(rawBody.toString('utf8'));
    const eventType = String(payload?.event || 'unknown');
    const providerEventId =
      headerEventId ||
      String(payload?.id || '') ||
      crypto.createHash('sha256').update(rawBody).digest('hex');
    const payloadHash = crypto.createHash('sha256').update(rawBody).digest('hex');

    const prismaAny = this.prisma as any;

    // Idempotency guard: if this exact event was already recorded, return 200 OK without re-granting
    const existingEvent = await prismaAny.billingWebhookEvent.findUnique({
      where: { providerEventId },
    });
    if (existingEvent) {
      return { received: true, duplicate: true };
    }

    await prismaAny.billingWebhookEvent.create({
      data: {
        provider: 'RAZORPAY',
        providerEventId,
        eventType,
        payloadHash,
        processedAt: null,
      },
    });

    if (eventType === 'payment.captured' || eventType === 'order.paid') {
      const paymentEntity = payload?.payload?.payment?.entity;
      const orderEntity = payload?.payload?.order?.entity;
      const providerOrderId = paymentEntity?.order_id || orderEntity?.id;
      const providerPaymentId = paymentEntity?.id || `pay_${providerEventId}`;
      if (providerOrderId) {
        await this.checkout.markOrderPaidAndGrant(providerOrderId, providerPaymentId);
      }
    } else if (eventType === 'payment.failed') {
      const providerOrderId = payload?.payload?.payment?.entity?.order_id;
      if (providerOrderId) {
        await prismaAny.billingOrder.updateMany({
          where: { providerOrderId, status: 'CREATED' },
          data: { status: 'FAILED' },
        });
      }
    } else if (eventType === 'refund.processed') {
      const providerPaymentId = payload?.payload?.refund?.entity?.payment_id;
      if (providerPaymentId) {
        await prismaAny.billingOrder.updateMany({
          where: { providerPaymentId },
          data: { status: 'REFUNDED' },
        });
      }
    }

    await prismaAny.billingWebhookEvent.update({
      where: { providerEventId },
      data: { processedAt: new Date() },
    });

    return { received: true, duplicate: false };
  }
}
