import { Module } from '@nestjs/common';
import { SafetyModule } from '../safety/safety.module';
import { RealtimeModule } from '../realtime/realtime.module';
import { NotificationsModule } from '../notifications/notifications.module';
import { GamesController } from './games.controller';
import { GamesService } from './games.service';
import { MatchmakingService } from './matchmaking.service';

@Module({
  imports: [SafetyModule, RealtimeModule, NotificationsModule],
  controllers: [GamesController],
  providers: [GamesService, MatchmakingService],
  exports: [GamesService, MatchmakingService],
})
export class GamesModule {}
