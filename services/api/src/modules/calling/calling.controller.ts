import {
  Controller,
  Post,
  Get,
  Param,
  Body,
  UseGuards,
  Request,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { JwtAuthGuard } from '../identity/guards/jwt-auth.guard';
import { EligibilityGuard } from '../identity/guards/eligibility.guard';
import { RateLimitPolicy } from '../rate-limiting/rate-limit-policy';
import { CallingService } from './calling.service';
import {
  CallInviteDto,
  CallRespondDto,
  CallStateTransitionDto,
} from './dto/calling.dto';

@ApiTags('Calling (Phase 4.1 Audio-Only)')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, EligibilityGuard)
@Controller('calling')
export class CallingController {
  constructor(private readonly callingService: CallingService) {}

  @Post('invite')
  @RateLimitPolicy('calling_invite')
  @ApiOperation({ summary: 'Initiate 1:1 LiveKit audio-only call invitation' })
  async inviteCall(@Request() req: any, @Body() dto: CallInviteDto) {
    return this.callingService.inviteCall(req.user?.sub ?? req.user?.id, dto);
  }

  @Post('call-sessions/invite')
  @RateLimitPolicy('calling_invite')
  @ApiOperation({ summary: 'Initiate 1:1 LiveKit audio-only call invitation (alias)' })
  async inviteCallAlias(@Request() req: any, @Body() dto: CallInviteDto) {
    return this.callingService.inviteCall(req.user?.sub ?? req.user?.id, dto);
  }

  @Get('incoming')
  @RateLimitPolicy('calling_read')
  @ApiOperation({ summary: 'Get fresh unexpired incoming call invites for the signed-in user' })
  async getIncomingCalls(@Request() req: any) {
    return this.callingService.getPendingIncomingCalls(req.user?.sub ?? req.user?.id);
  }

  @Get('conversations/:conversationId/active')
  @RateLimitPolicy('calling_read')
  @ApiOperation({ summary: 'Get active or ringing call session for a conversation' })
  async getActiveCall(
    @Request() req: any,
    @Param('conversationId') conversationId: string,
  ) {
    return this.callingService.getActiveCallForConversation(
      req.user?.sub ?? req.user?.id,
      conversationId,
    );
  }

  @Get('conversations/:conversationId/history')
  @RateLimitPolicy('calling_read')
  @ApiOperation({ summary: 'Get recent call history for a conversation (up to 50 sessions)' })
  async getCallHistory(
    @Request() req: any,
    @Param('conversationId') conversationId: string,
  ) {
    return this.callingService.getCallHistoryForConversation(
      req.user?.sub ?? req.user?.id,
      conversationId,
    );
  }

  @Post(':callId/respond')
  @RateLimitPolicy('calling_respond')
  @ApiOperation({ summary: 'Respond to call invitation (accept, decline, busy, cancel)' })
  async respondToCall(
    @Request() req: any,
    @Param('callId') callId: string,
    @Body() dto: CallRespondDto,
  ) {
    return this.callingService.respondToCall(req.user?.sub ?? req.user?.id, callId, dto);
  }

  @Post(':callId/token')
  @RateLimitPolicy('calling_token')
  @ApiOperation({ summary: 'Issue fresh short-lived audio-only LiveKit token for accepted/active call' })
  async issueJoinToken(@Request() req: any, @Param('callId') callId: string) {
    return this.callingService.issueJoinToken(req.user?.sub ?? req.user?.id, callId);
  }

  @Post(':callId/state')
  @RateLimitPolicy('calling_respond')
  @ApiOperation({ summary: 'Update non-terminal call connection state (ringing, connecting, active, reconnecting)' })
  async updateCallState(
    @Request() req: any,
    @Param('callId') callId: string,
    @Body() dto: CallStateTransitionDto,
  ) {
    return this.callingService.updateCallState(req.user?.sub ?? req.user?.id, callId, dto);
  }

  @Post(':callId/end')
  @RateLimitPolicy('calling_respond')
  @ApiOperation({ summary: 'Hang up and terminate active or ringing call' })
  async endCall(@Request() req: any, @Param('callId') callId: string) {
    return this.callingService.endCall(req.user?.sub ?? req.user?.id, callId);
  }

  @Get(':callId')
  @RateLimitPolicy('calling_read')
  @ApiOperation({ summary: 'Get call session details' })
  async getCallSession(@Request() req: any, @Param('callId') callId: string) {
    return this.callingService.getCallSession(req.user?.sub ?? req.user?.id, callId);
  }
}
