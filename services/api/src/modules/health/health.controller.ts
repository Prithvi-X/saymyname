import { Controller, Get, Optional, ServiceUnavailableException } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse } from '@nestjs/swagger';
import { PrismaService } from '../../prisma/prisma.service';
import { isHeicDecodingSupported } from '../profiles/image-security';
import { SkipRateLimit } from '../rate-limiting/rate-limit-policy';
import { RateLimitingService } from '../rate-limiting/rate-limiting.service';

@ApiTags('Health & System')
@Controller('health')
export class HealthController {
  constructor(
    @Optional() private readonly prisma?: PrismaService,
    @Optional() private readonly rateLimitingService?: RateLimitingService,
  ) {}

  @Get()
  @SkipRateLimit()
  @ApiOperation({ summary: 'Liveness health probe' })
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

  @Get('ready')
  @SkipRateLimit()
  @ApiOperation({ summary: 'Readiness health probe (PostgreSQL connectivity)' })
  @ApiResponse({ status: 200, description: 'Service dependencies are ready' })
  @ApiResponse({ status: 503, description: 'Required dependency unavailable' })
  async readiness() {
    if (!this.prisma) {
      throw new ServiceUnavailableException({
        status: 'not_ready',
        service: 'saymyname-api',
        timestamp: new Date().toISOString(),
        checks: {
          database: 'unconfigured',
        },
      });
    }
    try {
      await this.prisma.$queryRaw`SELECT 1`;
      return {
        status: 'ready',
        service: 'saymyname-api',
        timestamp: new Date().toISOString(),
        checks: {
          database: 'ok',
        },
      };
    } catch {
      throw new ServiceUnavailableException({
        status: 'not_ready',
        service: 'saymyname-api',
        timestamp: new Date().toISOString(),
        checks: {
          database: 'unavailable',
        },
      });
    }
  }
}
