import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Post,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../identity/guards/jwt-auth.guard';
import type { AuthenticatedRequest } from '../identity/guards/jwt-auth.guard';
import { EligibilityGuard } from '../identity/guards/eligibility.guard';
import { RateLimitPolicy } from '../rate-limiting/rate-limit-policy';
import { GamesService } from './games.service';
import { MatchmakingService } from './matchmaking.service';
import {
  CreatePlayInvitationDto,
  RematchPlaySessionDto,
  RespondPlayInvitationDto,
  SubmitPlayMoveDto,
} from './dto/games.dto';
import type { PlayGameType } from './engines/game-engine.types';

@ApiTags('Play (Multiplayer Social Games)')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, EligibilityGuard)
@Controller('games')
export class GamesController {
  constructor(
    private readonly gamesService: GamesService,
    private readonly matchmakingService: MatchmakingService,
  ) {}

  @Post('quick-match/join')
  @RateLimitPolicy('together_invite')
  joinQuickMatch(
    @Req() req: AuthenticatedRequest,
    @Body() dto: RematchPlaySessionDto,
  ) {
    return this.matchmakingService.joinQueue(
      req.user.sub,
      (dto.gameType || 'tic_tac_toe') as PlayGameType,
    );
  }

  @Post('quick-match/leave')
  @RateLimitPolicy('together_write')
  leaveQuickMatch(@Req() req: AuthenticatedRequest) {
    return this.matchmakingService.leaveQueue(req.user.sub);
  }

  @Get('quick-match/status')
  @RateLimitPolicy('together_read')
  getQuickMatchStatus(@Req() req: AuthenticatedRequest) {
    return this.matchmakingService.getStatus(req.user.sub);
  }

  @Post('quick-match/:matchId/confirm')
  @RateLimitPolicy('together_write')
  confirmQuickMatch(
    @Req() req: AuthenticatedRequest,
    @Param('matchId', ParseUUIDPipe) matchId: string,
  ) {
    return this.matchmakingService.confirmMatch(req.user.sub, matchId);
  }

  @Post('quick-match/:matchId/decline')
  @RateLimitPolicy('together_write')
  declineQuickMatch(
    @Req() req: AuthenticatedRequest,
    @Param('matchId', ParseUUIDPipe) matchId: string,
  ) {
    return this.matchmakingService.declineMatch(req.user.sub, matchId);
  }

  @Get('catalog')
  @RateLimitPolicy('together_read')
  getCatalog() {
    return this.gamesService.getCatalog();
  }

  @Get('sessions')
  @RateLimitPolicy('together_read')
  listMySessions(@Req() req: AuthenticatedRequest) {
    return this.gamesService.listMySessions(req.user.sub);
  }

  @Post('invitations')
  @RateLimitPolicy('together_invite')
  createInvitation(
    @Req() req: AuthenticatedRequest,
    @Body() dto: CreatePlayInvitationDto,
  ) {
    return this.gamesService.createInvitation(req.user.sub, dto);
  }

  @Post('invitations/:invitationId/respond')
  @RateLimitPolicy('together_write')
  respondInvitation(
    @Req() req: AuthenticatedRequest,
    @Param('invitationId', ParseUUIDPipe) invitationId: string,
    @Body() dto: RespondPlayInvitationDto,
  ) {
    return this.gamesService.respondToInvitation(req.user.sub, invitationId, dto);
  }

  @Get('sessions/:sessionId')
  @RateLimitPolicy('together_read')
  getSession(
    @Req() req: AuthenticatedRequest,
    @Param('sessionId', ParseUUIDPipe) sessionId: string,
    @Query('afterSeq') afterSeq?: string,
  ) {
    const parsedSeq =
      afterSeq !== undefined && /^\d+$/.test(afterSeq) ? Number(afterSeq) : undefined;
    return this.gamesService.getSessionSnapshot(req.user.sub, sessionId, parsedSeq);
  }

  @Post('sessions/:sessionId/move')
  @RateLimitPolicy('together_move')
  submitMove(
    @Req() req: AuthenticatedRequest,
    @Param('sessionId', ParseUUIDPipe) sessionId: string,
    @Body() dto: SubmitPlayMoveDto,
  ) {
    return this.gamesService.submitMove(req.user.sub, sessionId, dto);
  }

  @Post('sessions/:sessionId/leave')
  @RateLimitPolicy('together_write')
  leaveSession(
    @Req() req: AuthenticatedRequest,
    @Param('sessionId', ParseUUIDPipe) sessionId: string,
  ) {
    return this.gamesService.leaveSession(req.user.sub, sessionId);
  }

  @Post('sessions/:sessionId/rematch')
  @RateLimitPolicy('together_invite')
  rematch(
    @Req() req: AuthenticatedRequest,
    @Param('sessionId', ParseUUIDPipe) sessionId: string,
    @Body() dto: RematchPlaySessionDto,
  ) {
    return this.gamesService.requestRematch(req.user.sub, sessionId, dto.gameType);
  }
}
