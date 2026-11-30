import { Global, Module } from '@nestjs/common';
import { APP_FILTER, APP_GUARD } from '@nestjs/core';
import { RateLimitExceptionFilter } from './rate-limit-exception.filter';
import { RateLimitGuard } from './rate-limiting.guard';
import { RateLimitKeyService } from './rate-limit-key.service';
import { RateLimitingService } from './rate-limiting.service';

@Global()
@Module({
  providers: [
    RateLimitKeyService,
    RateLimitingService,
    {
      provide: APP_GUARD,
      useClass: RateLimitGuard,
    },
    {
      provide: APP_FILTER,
      useClass: RateLimitExceptionFilter,
    },
  ],
  exports: [RateLimitKeyService, RateLimitingService],
})
export class RateLimitingModule {}
