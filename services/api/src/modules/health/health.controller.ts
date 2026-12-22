import { Controller, Get, ServiceUnavailableException } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse } from '@nestjs/swagger';
import { PrismaService } from '../../prisma/prisma.service';
import { isHeicDecodingSupported } from '../profiles/image-security';

@ApiTags('Health & System')
@Controller('health')
export class HealthController {
  constructor(private readonly prisma: PrismaService) {}

  @Get()
  @ApiOperation({ summary: 'Liveness health probe' })
  @ApiResponse({ status: 200, description: 'Service is operational' })
  check() {
    return {
      status: 'ok',
      service: 'saymyname-api',
      timestamp: new Date().toISOString(),
      version: '0.1.0',
      uptime: process.uptime(),
      capabilities: {
        heicDecoding: isHeicDecodingSupported(),
      },
    };
  }

  @Get('ready')
  @ApiOperation({ summary: 'Readiness health probe (PostgreSQL connectivity)' })
  @ApiResponse({ status: 200, description: 'Service dependencies are ready' })
  @ApiResponse({ status: 503, description: 'Required dependency unavailable' })
  async readiness() {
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
