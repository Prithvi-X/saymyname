import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { PrismaModule } from './prisma/prisma.module';
import { HealthModule } from './modules/health/health.module';
import { SecurityModule } from './modules/identity/security/security.module';
import { VerificationModule } from './modules/verification/verification.module';
import { IdentityModule } from './modules/identity/identity.module';
import { ProfilesModule } from './modules/profiles/profiles.module';
import { DatingModule } from './modules/dating/dating.module';
import { MessagingModule } from './modules/messaging/messaging.module';
import { SafetyModule } from './modules/safety/safety.module';
import { CallingModule } from './modules/calling/calling.module';
import { TogetherModule } from './modules/together/together.module';
import { RealtimeModule } from './modules/realtime/realtime.module';
import { RateLimitingModule } from './modules/rate-limiting/rate-limiting.module';
import { RetentionModule } from './modules/retention/retention.module';
import { BillingModule } from './modules/billing/billing.module';
import { NotificationsModule } from './modules/notifications/notifications.module';
import { GamesModule } from './modules/games/games.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: ['.env.local', 'services/api/.env.local', '.env'],
    }),
    PrismaModule,
    SecurityModule,
    RateLimitingModule,
    RealtimeModule,
    VerificationModule,
    HealthModule,
    IdentityModule,
    ProfilesModule,
    DatingModule,
    MessagingModule,
    SafetyModule,
    CallingModule,
    TogetherModule,
    RetentionModule,
    BillingModule,
    NotificationsModule,
    GamesModule,
  ],
})
export class AppModule {}
