import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
  Optional,
} from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { MatchAuthorizationService } from '../safety/match-authorization.service';
import { RealtimeEventBusService } from '../realtime/realtime-event-bus.service';
import { PushNotificationsService } from '../notifications/push-notifications.service';
import { getGameEngine, listPlayGameCatalog } from './engines/game-engine.registry';
import type { PlayGameType } from './engines/game-engine.types';
import {
  CreatePlayInvitationDto,
  RespondPlayInvitationDto,
  SubmitPlayMoveDto,
} from './dto/games.dto';

const INVITE_TTL_MS = 24 * 60 * 60 * 1000; // 24 hours

@Injectable()
export class GamesService {
  private readonly matchAuth: MatchAuthorizationService;

  constructor(
    private readonly prisma: PrismaService,
    @Optional() matchAuthService?: MatchAuthorizationService,
    @Optional() private readonly realtimeBus?: RealtimeEventBusService,
    @Optional() private readonly pushService?: PushNotificationsService,
  ) {
    this.matchAuth = matchAuthService ?? new MatchAuthorizationService(this.prisma);
  }

  getCatalog() {
    const quickMatchEnabled = process.env.PLAY_QUICK_MATCH_ENABLED === 'true';
    return {
      games: listPlayGameCatalog(),
      features: {
        directChallenge: true,
        quickMatch: quickMatchEnabled,
      },
    };
  }

  private async ensureCatalogEntry(tx: any, gameType: PlayGameType) {
    const catalogItem = listPlayGameCatalog().find((g) => g.gameType === gameType);
    if (!catalogItem) {
      throw new BadRequestException('Unsupported game type.');
    }
    const existing = await tx.gameCatalog.findUnique({ where: { gameKey: gameType } });
    if (existing) return existing;
    return tx.gameCatalog.create({
      data: {
        gameKey: gameType,
        title: catalogItem.title,
        description: catalogItem.description,
        minPlayers: 2,
        maxPlayers: 2,
        isActive: true,
      },
    });
  }

  async createInvitation(accountId: string, dto: CreatePlayInvitationDto) {
    const auth = await this.matchAuth.assertAuthorizedForConversation(accountId, dto.conversationId);
    const inviteeAccountId = auth.partnerAccountId;
    if (!inviteeAccountId || inviteeAccountId === accountId) {
      throw new ForbiddenException('Cannot invite yourself or an unavailable account.');
    }

    const prismaAny = this.prisma as any;
    const now = new Date();
    const expiresAt = new Date(now.getTime() + INVITE_TTL_MS);

    const invitation = await prismaAny.gameInvitation.create({
      data: {
        inviterAccountId: accountId,
        inviteeAccountId,
        gameType: dto.gameType,
        conversationId: dto.conversationId,
        status: 'pending',
        expiresAt,
      },
    });

    this.realtimeBus?.publishConversationEvent(
      dto.conversationId,
      'game.invitation.received',
      {
        invitationId: invitation.id,
        gameType: dto.gameType,
        conversationId: dto.conversationId,
        inviterAccountId: accountId,
        status: 'pending',
        expiresAt: expiresAt.toISOString(),
      },
      { recipientAccountIds: [accountId, inviteeAccountId] },
    );

    void this.pushService
      ?.sendToAccount(inviteeAccountId, {
        kind: 'game_invite',
        data: { conversationId: dto.conversationId },
      })
      .catch(() => undefined);

    return invitation;
  }

  async respondToInvitation(
    accountId: string,
    invitationId: string,
    dto: RespondPlayInvitationDto,
  ) {
    const prismaAny = this.prisma as any;
    const invite = await prismaAny.gameInvitation.findUnique({ where: { id: invitationId } });
    if (!invite) {
      throw new NotFoundException('Game invitation not found.');
    }

    if (invite.inviterAccountId !== accountId && invite.inviteeAccountId !== accountId) {
      throw new ForbiddenException('You are not a participant in this game invitation.');
    }

    if (invite.status !== 'pending') {
      throw new ConflictException(`Invitation is already ${invite.status}.`);
    }

    const now = new Date();
    if (new Date(invite.expiresAt).getTime() <= now.getTime()) {
      await prismaAny.gameInvitation.update({
        where: { id: invitationId },
        data: { status: 'expired', respondedAt: now },
      });
      throw new ConflictException('Game invitation has expired.');
    }

    if (dto.action === 'cancel') {
      if (invite.inviterAccountId !== accountId) {
        throw new ForbiddenException('Only the sender can cancel this invitation.');
      }
      const updated = await prismaAny.gameInvitation.update({
        where: { id: invitationId },
        data: { status: 'cancelled', respondedAt: now },
      });
      return { invitation: updated, session: null };
    }

    if (invite.inviteeAccountId !== accountId) {
      throw new ForbiddenException('Only the recipient can accept or decline this invitation.');
    }

    if (dto.action === 'decline') {
      const updated = await prismaAny.gameInvitation.update({
        where: { id: invitationId },
        data: { status: 'declined', respondedAt: now },
      });
      return { invitation: updated, session: null };
    }

    // Accept: re-verify conversation/match/block authorization before creating session
    if (invite.conversationId) {
      await this.matchAuth.assertAuthorizedForConversation(accountId, invite.conversationId);
    }

    const gameType = invite.gameType as PlayGameType;
    const engine = getGameEngine(gameType);
    const initialState = engine.createInitialState([invite.inviterAccountId, invite.inviteeAccountId]);

    const txFn = typeof prismaAny.$transaction === 'function'
      ? (fn: (tx: any) => Promise<any>) => prismaAny.$transaction(fn)
      : (fn: (tx: any) => Promise<any>) => fn(prismaAny);

    const { invitation, session } = await txFn(async (tx: any) => {
      const catalogRow = await this.ensureCatalogEntry(tx, gameType);
      const createdSession = await tx.gameSession.create({
        data: {
          conversationId: invite.conversationId,
          originConversationId: invite.conversationId,
          gameId: catalogRow.id,
          gameType,
          mode: 'direct',
          sessionStatus: 'active',
          currentTurnAccountId: initialState.currentTurnAccountId,
          stateVersion: 0,
          currentState: initialState,
          startedAt: now,
          members: {
            create: [
              { accountId: invite.inviterAccountId, role: 'player', score: 0 },
              { accountId: invite.inviteeAccountId, role: 'player', score: 0 },
            ],
          },
        },
        include: { members: true },
      });

      const updatedInvite = await tx.gameInvitation.update({
        where: { id: invitationId },
        data: {
          status: 'accepted',
          gameSessionId: createdSession.id,
          respondedAt: now,
        },
      });

      return { invitation: updatedInvite, session: createdSession };
    });

    if (invite.conversationId) {
      this.realtimeBus?.publishConversationEvent(
        invite.conversationId,
        'game.session.started',
        {
          sessionId: session.id,
          gameType,
          conversationId: invite.conversationId,
          currentTurnAccountId: session.currentTurnAccountId,
          stateVersion: 0,
        },
        { recipientAccountIds: [invite.inviterAccountId, invite.inviteeAccountId] },
      );
    }

    return { invitation, session };
  }

  async listMySessions(accountId: string) {
    const prismaAny = this.prisma as any;
    const [memberships, pendingInvitations] = await Promise.all([
      prismaAny.gameSessionMember.findMany({
        where: { accountId },
        include: {
          session: {
            include: { members: true, game: true },
          },
        },
        orderBy: { joinedAt: 'desc' },
        take: 40,
      }),
      prismaAny.gameInvitation.findMany({
        where: {
          status: 'pending',
          OR: [{ inviterAccountId: accountId }, { inviteeAccountId: accountId }],
        },
        orderBy: { createdAt: 'desc' },
        take: 20,
      }),
    ]);

    const sessions = memberships
      .map((m: any) => m.session)
      .filter((s: any) => Boolean(s));

    return {
      activeSessions: sessions.filter((s: any) => s.sessionStatus === 'active'),
      recentSessions: sessions.filter((s: any) => s.sessionStatus !== 'active'),
      pendingInvitations,
    };
  }

  async getSessionSnapshot(accountId: string, sessionId: string, afterSeq?: number) {
    const prismaAny = this.prisma as any;
    const session = await prismaAny.gameSession.findUnique({
      where: { id: sessionId },
      include: { members: true, game: true },
    });
    if (!session) {
      throw new NotFoundException('Game session not found.');
    }
    const isMember = Array.isArray(session.members)
      ? session.members.some((m: any) => m.accountId === accountId)
      : false;
    if (!isMember) {
      throw new ForbiddenException('You are not a participant in this game session.');
    }

    let missedMoves: any[] = [];
    if (typeof afterSeq === 'number' && Number.isInteger(afterSeq) && afterSeq >= 0) {
      if (typeof prismaAny.gameMove?.findMany === 'function') {
        missedMoves = await prismaAny.gameMove.findMany({
          where: {
            gameSessionId: sessionId,
            sequence: { gt: afterSeq },
          },
          orderBy: { sequence: 'asc' },
        });
      }
    }

    return { session, missedMoves };
  }

  async submitMove(accountId: string, sessionId: string, dto: SubmitPlayMoveDto) {
    const prismaAny = this.prisma as any;
    const txFn = typeof prismaAny.$transaction === 'function'
      ? (fn: (tx: any) => Promise<any>) => prismaAny.$transaction(fn)
      : (fn: (tx: any) => Promise<any>) => fn(prismaAny);

    const outcome = await txFn(async (tx: any) => {
      const session = await tx.gameSession.findUnique({
        where: { id: sessionId },
        include: { members: true },
      });
      if (!session) {
        throw new NotFoundException('Game session not found.');
      }

      const memberIds: string[] = (session.members || []).map((m: any) => m.accountId);
      if (!memberIds.includes(accountId)) {
        throw new ForbiddenException('You are not a participant in this game session.');
      }

      // Idempotency check on clientMoveId before mutating
      if (typeof tx.gameMove?.findUnique === 'function') {
        const existingMove = await tx.gameMove
          .findUnique({
            where: {
              gameSessionId_clientMoveId: {
                gameSessionId: sessionId,
                clientMoveId: dto.clientMoveId,
              },
            },
          })
          .catch(() => null);
        if (existingMove) {
          return { session, move: existingMove, duplicate: true };
        }
      }

      if (session.sessionStatus !== 'active') {
        throw new ConflictException(`Game session is already ${session.sessionStatus}.`);
      }

      const currentVersion = Number(session.stateVersion ?? 0);
      if (dto.expectedStateVersion !== currentVersion) {
        throw new ConflictException('Game state changed. Please resync before moving.');
      }

      const gameType = (session.gameType || session.currentState?.gameType) as PlayGameType;
      const engine = getGameEngine(gameType);
      const currentState = engine.restoreState(JSON.stringify(session.currentState));

      const validation = engine.validateMove(currentState, accountId, dto.move);
      if (validation.valid === false) {
        throw new BadRequestException(validation.reason);
      }

      const nextState = engine.applyMove(currentState, accountId, dto.move);
      const result = engine.determineOutcome(nextState);
      const nextVersion = currentVersion + 1;
      const now = new Date();
      const completed = result.status !== 'in_progress';

      const createdMove = await tx.gameMove.create({
        data: {
          gameSessionId: sessionId,
          sequence: nextVersion,
          accountId,
          clientMoveId: dto.clientMoveId,
          movePayload: dto.move,
          acceptedAt: now,
        },
      });

      const updatedSession = await tx.gameSession.update({
        where: { id: sessionId },
        data: {
          currentState: nextState,
          stateVersion: nextVersion,
          currentTurnAccountId: nextState.currentTurnAccountId,
          sessionStatus: completed ? 'completed' : 'active',
          result: completed ? result.status : null,
          winnerAccountId: result.winnerAccountId,
          completedAt: completed ? now : null,
        },
        include: { members: true },
      });

      return { session: updatedSession, move: createdMove, duplicate: false };
    });

    if (!outcome.duplicate && outcome.session.conversationId) {
      const eventName =
        outcome.session.sessionStatus === 'completed'
          ? 'game.session.completed'
          : 'game.state.updated';
      const recipients = (outcome.session.members || []).map((m: any) => m.accountId);
      this.realtimeBus?.publishConversationEvent(
        outcome.session.conversationId,
        eventName,
        {
          sessionId,
          stateVersion: outcome.session.stateVersion,
          currentTurnAccountId: outcome.session.currentTurnAccountId,
          status: outcome.session.sessionStatus,
          winnerAccountId: outcome.session.winnerAccountId,
          result: outcome.session.result,
        },
        { recipientAccountIds: recipients, version: outcome.session.stateVersion },
      );
    }

    return outcome;
  }

  async leaveSession(accountId: string, sessionId: string) {
    const prismaAny = this.prisma as any;
    const session = await prismaAny.gameSession.findUnique({
      where: { id: sessionId },
      include: { members: true },
    });
    if (!session) throw new NotFoundException('Game session not found.');
    const members: any[] = session.members || [];
    if (!members.some((m) => m.accountId === accountId)) {
      throw new ForbiddenException('You are not a participant in this game session.');
    }
    if (session.sessionStatus !== 'active') {
      return { session };
    }
    const other = members.find((m) => m.accountId !== accountId);
    const updated = await prismaAny.gameSession.update({
      where: { id: sessionId },
      data: {
        sessionStatus: 'completed',
        result: 'forfeited',
        winnerAccountId: other?.accountId ?? null,
        currentTurnAccountId: null,
        completedAt: new Date(),
      },
      include: { members: true },
    });
    return { session: updated };
  }

  async requestRematch(accountId: string, sessionId: string, gameTypeOverride?: PlayGameType) {
    const prismaAny = this.prisma as any;
    const session = await prismaAny.gameSession.findUnique({
      where: { id: sessionId },
      include: { members: true },
    });
    if (!session) throw new NotFoundException('Game session not found.');
    const members: any[] = session.members || [];
    if (!members.some((m) => m.accountId === accountId)) {
      throw new ForbiddenException('You are not a participant in this game session.');
    }
    const conversationId = session.originConversationId || session.conversationId;
    const gameType = (gameTypeOverride || session.gameType || 'tic_tac_toe') as PlayGameType;
    return this.createInvitation(accountId, { gameType, conversationId });
  }
}
