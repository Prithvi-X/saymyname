import {
  Body,
  Controller,
  Get,
  Headers,
  Param,
  ParseUUIDPipe,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../identity/guards/jwt-auth.guard';
import type { AuthenticatedRequest } from '../identity/guards/jwt-auth.guard';
import { BillingEntitlementService } from './billing-entitlement.service';
import { BillingCheckoutService } from './billing-checkout.service';
import { RateLimitPolicy } from '../rate-limiting/rate-limit-policy';
import { CreateBillingOrderDto, VerifyBillingOrderDto } from './dto/billing.dto';

@ApiTags('Billing')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('billing')
export class BillingController {
  constructor(
    private readonly entitlements: BillingEntitlementService,
    private readonly checkout: BillingCheckoutService,
  ) {}

  @Get('entitlements')
  @RateLimitPolicy('billing_read')
  getEntitlements(@Req() req: AuthenticatedRequest) {
    return this.entitlements.getEntitlements(req.user.sub);
  }

  @Get('catalog')
  @RateLimitPolicy('billing_read')
  getCatalog() {
    return { plans: this.checkout.getCatalog() };
  }

  @Post('orders')
  @RateLimitPolicy('billing_order')
  createOrder(
    @Req() req: AuthenticatedRequest,
    @Headers('idempotency-key') idempotencyKey: string,
    @Body() body: CreateBillingOrderDto,
  ) {
    return this.checkout.createOrder(req.user.sub, {
      planCode: body.planCode,
      relationshipId: body.relationshipId,
      idempotencyKey,
    });
  }

  @Post('orders/:orderId/verify')
  @RateLimitPolicy('billing_write')
  verifyOrder(
    @Req() req: AuthenticatedRequest,
    @Param('orderId', new ParseUUIDPipe()) orderId: string,
    @Body() body: VerifyBillingOrderDto,
  ) {
    return this.checkout.verifyOrderPayment(req.user.sub, orderId, body);
  }

  @Post('subscriptions/:id/cancel')
  @RateLimitPolicy('billing_write')
  cancelSubscription(
    @Req() req: AuthenticatedRequest,
    @Param('id', new ParseUUIDPipe()) id: string,
  ) {
    return this.checkout.cancelSubscription(req.user.sub, id);
  }

  @Get('receipts')
  @RateLimitPolicy('billing_read')
  getReceipts(@Req() req: AuthenticatedRequest) {
    return this.checkout.listReceipts(req.user.sub);
  }
}
