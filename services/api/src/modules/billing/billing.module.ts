import { Module, OnModuleInit } from '@nestjs/common';
import { PrismaModule } from '../../prisma/prisma.module';
import { assertBillingConfigValid } from './billing.config';
import { BillingEntitlementService } from './billing-entitlement.service';
import { BillingCheckoutService } from './billing-checkout.service';
import { BillingController } from './billing.controller';
import { BillingWebhookController } from './billing-webhook.controller';

@Module({
  imports: [PrismaModule],
  controllers: [BillingController, BillingWebhookController],
  providers: [BillingEntitlementService, BillingCheckoutService],
  exports: [BillingEntitlementService],
})
export class BillingModule implements OnModuleInit {
  onModuleInit() {
    assertBillingConfigValid();
  }
}
