import { Body, Controller, Delete, Get, Put, Post, Req, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../identity/guards/jwt-auth.guard';
import type { AuthenticatedRequest } from '../identity/guards/jwt-auth.guard';
import { RateLimitPolicy } from '../rate-limiting/rate-limit-policy';
import { PushNotificationsService } from './push-notifications.service';

@ApiTags('Notifications')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('notifications')
export class NotificationsController {
  constructor(private readonly pushService: PushNotificationsService) {}

  @Post('devices')
  @RateLimitPolicy('default_authenticated')
  registerDevice(
    @Req() req: AuthenticatedRequest,
    @Body() body: { deviceToken: string; deviceOs: 'android' | 'ios'; appVersion?: string },
  ) {
    return this.pushService.registerDevice(req.user.sub, body);
  }

  @Delete('devices')
  @RateLimitPolicy('default_authenticated')
  deactivateDevice(
    @Req() req: AuthenticatedRequest,
    @Body() body: { deviceToken: string },
  ) {
    return this.pushService.deactivateDevice(req.user.sub, body.deviceToken);
  }

  @Get('preferences')
  @RateLimitPolicy('default_authenticated')
  getPreferences(@Req() req: AuthenticatedRequest) {
    return this.pushService.getPreferences(req.user.sub);
  }

  @Put('preferences')
  @RateLimitPolicy('default_authenticated')
  updatePreferences(
    @Req() req: AuthenticatedRequest,
    @Body()
    body: {
      pushEnabled?: boolean;
      soundEnabled?: boolean;
      quietHoursStart?: string | null;
      quietHoursEnd?: string | null;
    },
  ) {
    return this.pushService.updatePreferences(req.user.sub, body);
  }
}
