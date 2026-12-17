import { Controller, Get, Optional } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse } from '@nestjs/swagger';
import { isHeicDecodingSupported } from '../profiles/image-security';
import { SkipRateLimit } from '../rate-limiting/rate-limit-policy';
import { RateLimitingService } from '../rate-limiting/rate-limiting.service';

@ApiTags('Health & System')
@Controller('health')
export class HealthController {
  constructor(
    @Optional() private readonly rateLimitingService?: RateLimitingService,
  ) {}

  @Get()
  @SkipRateLimit()
  @ApiOperation({ summary: 'Liveness and readiness health probe' })
  @ApiResponse({ status: 200, description: 'Service is operational' })
  async check() {
    const rateLimiting = this.rateLimitingService
      ? await this.rateLimitingService.checkHealth()
      : { enabled: false, store: 'memory' as const, ready: false, status: 'unavailable' as const };

    return {
      status: 'ok',
      service: 'saymyname-api',
      timestamp: new Date().toISOString(),
      version: '0.1.0',
      uptime: process.uptime(),
      capabilities: {
        heicDecoding: isHeicDecodingSupported(),
      },
      rateLimiting,
    };
  }
}
