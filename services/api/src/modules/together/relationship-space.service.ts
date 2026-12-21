import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { getDailyPromptForDay, getUtcDayKey } from './content/curated-bank';

@Injectable()
export class RelationshipSpaceService {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * Authoritative membership & active-space guard (BOLA-safe).
   * Never exposes or allows access once either partner exits Relationship Mode, unmatches, or blocks.
   */
  private async assertActiveMember(relationshipId: string, userId: string) {
    const prismaAny = this.prisma as any;
    const space = await prismaAny.relationshipSpace.findUnique({
      where: { id: relationshipId },
      include: { match: true },
    });

    if (!space) {
      throw new NotFoundException('Relationship space not found.');
    }
    if (space.status !== 'active' || space.match?.status !== 'active') {
      throw new ForbiddenException('This Relationship Mode space is no longer active.');
    }
    const isMember = space.match.userLowId === userId || space.match.userHighId === userId;
    if (!isMember) {
      throw new ForbiddenException('You are not a member of this Relationship Mode space.');
    }

    const partnerUserId =
      space.match.userLowId === userId ? space.match.userHighId : space.match.userLowId;

    return { space, partnerUserId };
  }

  async getSpaceOverview(relationshipId: string, userId: string, now: Date = new Date()) {
    const { space, partnerUserId } = await this.assertActiveMember(relationshipId, userId);
    const prismaAny = this.prisma as any;
    const utcDayKey = getUtcDayKey(now);
    const prompt = getDailyPromptForDay(utcDayKey);

    const [countdown, promptRows, memories, bucketItems, notes] = await Promise.all([
      prismaAny.relationshipCountdown.findUnique({ where: { relationshipId } }),
      prismaAny.dailyPromptResponse.findMany({ where: { relationshipId, utcDayKey } }),
      prismaAny.relationshipMemory.findMany({
        where: { relationshipId, deletedAt: null },
        orderBy: { memoryDate: 'desc' },
        take: 30,
      }),
      prismaAny.relationshipBucketItem.findMany({
        where: { relationshipId },
        orderBy: { createdAt: 'asc' },
      }),
      prismaAny.scheduledNote.findMany({
        where: { relationshipId },
        orderBy: { unlockAt: 'asc' },
      }),
    ]);

    const myResponse = (promptRows || []).find((r: any) => r.userId === userId) ?? null;
    const partnerResponse = (promptRows || []).find((r: any) => r.userId === partnerUserId) ?? null;
    const bothAnswered = Boolean(myResponse && partnerResponse);

    // Zero-surveillance reciprocity rule: partner's answer is hidden until BOTH submit
    const dailyPrompt = {
      utcDayKey,
      promptId: prompt.id,
      promptText: prompt.text,
      myAnswer: myResponse?.answerText ?? null,
      partnerAnswered: Boolean(partnerResponse),
      partnerAnswer: bothAnswered ? partnerResponse.answerText : null,
      unlocked: bothAnswered,
    };

    // Server-enforced Scheduled Note lock: recipient NEVER receives body before unlockAt
    const sanitizedNotes = (notes || []).map((n: any) => {
      const isUnlocked = now.getTime() >= new Date(n.unlockAt).getTime();
      const isAuthor = n.authorUserId === userId;
      return {
        id: n.id,
        title: n.title,
        authorIsMe: isAuthor,
        unlockAt: new Date(n.unlockAt).toISOString(),
        isUnlocked,
        body: isAuthor || isUnlocked ? n.body : null,
        openedAt: n.openedAt ? new Date(n.openedAt).toISOString() : null,
        createdAt: new Date(n.createdAt).toISOString(),
      };
    });

    return {
      relationshipId: space.id,
      status: space.status,
      activatedAt: space.activatedAt ? new Date(space.activatedAt).toISOString() : null,
      countdown: countdown
        ? {
            title: countdown.title,
            targetDate: new Date(countdown.targetDate).toISOString(),
          }
        : null,
      dailyPrompt,
      memories: (memories || []).map((m: any) => ({
        id: m.id,
        title: m.title,
        caption: m.caption ?? null,
        memoryDate: new Date(m.memoryDate).toISOString().slice(0, 10),
        isMine: m.authorUserId === userId,
        hasPhoto: Boolean(m.r2ObjectKey),
      })),
      bucketItems: (bucketItems || []).map((b: any) => ({
        id: b.id,
        title: b.title,
        isCompleted: Boolean(b.isCompleted),
        completedAt: b.completedAt ? new Date(b.completedAt).toISOString() : null,
      })),
      notes: sanitizedNotes,
    };
  }

  async upsertCountdown(
    relationshipId: string,
    userId: string,
    input: { title: string; targetDate: string },
  ) {
    await this.assertActiveMember(relationshipId, userId);
    const title = (input.title || '').trim();
    if (!title || title.length > 80) {
      throw new BadRequestException('Countdown title must be 1–80 characters.');
    }
    const parsedDate = new Date(input.targetDate);
    if (Number.isNaN(parsedDate.getTime())) {
      throw new BadRequestException('Invalid target date.');
    }
    return (this.prisma as any).relationshipCountdown.upsert({
      where: { relationshipId },
      create: {
        relationshipId,
        title,
        targetDate: parsedDate,
        updatedByUserId: userId,
      },
      update: {
        title,
        targetDate: parsedDate,
        updatedByUserId: userId,
      },
    });
  }

  async submitDailyPrompt(
    relationshipId: string,
    userId: string,
    answerText: string,
    now: Date = new Date(),
  ) {
    const { partnerUserId } = await this.assertActiveMember(relationshipId, userId);
    const trimmed = (answerText || '').trim();
    if (!trimmed || trimmed.length > 400) {
      throw new BadRequestException('Answer must be 1–400 characters.');
    }
    const utcDayKey = getUtcDayKey(now);
    const prompt = getDailyPromptForDay(utcDayKey);
    const prismaAny = this.prisma as any;

    await prismaAny.dailyPromptResponse.upsert({
      where: {
        relationshipId_utcDayKey_userId: { relationshipId, utcDayKey, userId },
      },
      create: {
        relationshipId,
        utcDayKey,
        promptId: prompt.id,
        userId,
        answerText: trimmed,
      },
      update: { answerText: trimmed },
    });

    const partnerRow = await prismaAny.dailyPromptResponse.findUnique({
      where: {
        relationshipId_utcDayKey_userId: {
          relationshipId,
          utcDayKey,
          userId: partnerUserId,
        },
      },
    });

    return {
      utcDayKey,
      promptId: prompt.id,
      promptText: prompt.text,
      myAnswer: trimmed,
      partnerAnswered: Boolean(partnerRow),
      partnerAnswer: partnerRow ? partnerRow.answerText : null,
      unlocked: Boolean(partnerRow),
    };
  }

  async addMemory(
    relationshipId: string,
    userId: string,
    input: { title: string; caption?: string; memoryDate: string; r2ObjectKey?: string },
  ) {
    await this.assertActiveMember(relationshipId, userId);
    const title = (input.title || '').trim();
    if (!title || title.length > 80) {
      throw new BadRequestException('Memory title must be 1–80 characters.');
    }
    const parsedDate = new Date(input.memoryDate);
    if (Number.isNaN(parsedDate.getTime())) {
      throw new BadRequestException('Invalid memory date.');
    }
    return (this.prisma as any).relationshipMemory.create({
      data: {
        relationshipId,
        authorUserId: userId,
        title,
        caption: input.caption?.trim().slice(0, 300) || null,
        memoryDate: parsedDate,
        r2ObjectKey: input.r2ObjectKey || null,
      },
    });
  }

  async deleteMemory(relationshipId: string, memoryId: string, userId: string) {
    await this.assertActiveMember(relationshipId, userId);
    const prismaAny = this.prisma as any;
    const mem = await prismaAny.relationshipMemory.findUnique({ where: { id: memoryId } });
    if (!mem || mem.relationshipId !== relationshipId || mem.deletedAt) {
      throw new NotFoundException('Memory not found.');
    }
    if (mem.authorUserId !== userId) {
      throw new ForbiddenException('Only the author can delete this memory.');
    }
    return prismaAny.relationshipMemory.update({
      where: { id: memoryId },
      data: { deletedAt: new Date() },
    });
  }

  async addBucketItem(relationshipId: string, userId: string, title: string) {
    await this.assertActiveMember(relationshipId, userId);
    const clean = (title || '').trim();
    if (!clean || clean.length > 120) {
      throw new BadRequestException('Bucket list item must be 1–120 characters.');
    }
    return (this.prisma as any).relationshipBucketItem.create({
      data: {
        relationshipId,
        authorUserId: userId,
        title: clean,
        isCompleted: false,
      },
    });
  }

  async toggleBucketItem(relationshipId: string, itemId: string, userId: string) {
    await this.assertActiveMember(relationshipId, userId);
    const prismaAny = this.prisma as any;
    const item = await prismaAny.relationshipBucketItem.findUnique({ where: { id: itemId } });
    if (!item || item.relationshipId !== relationshipId) {
      throw new NotFoundException('Bucket list item not found.');
    }
    const next = !item.isCompleted;
    return prismaAny.relationshipBucketItem.update({
      where: { id: itemId },
      data: { isCompleted: next, completedAt: next ? new Date() : null },
    });
  }

  async deleteBucketItem(relationshipId: string, itemId: string, userId: string) {
    await this.assertActiveMember(relationshipId, userId);
    const prismaAny = this.prisma as any;
    const item = await prismaAny.relationshipBucketItem.findUnique({ where: { id: itemId } });
    if (!item || item.relationshipId !== relationshipId) {
      throw new NotFoundException('Bucket list item not found.');
    }
    await prismaAny.relationshipBucketItem.delete({ where: { id: itemId } });
    return { deleted: true };
  }

  async createScheduledNote(
    relationshipId: string,
    userId: string,
    input: { title: string; body: string; unlockAt: string },
    now: Date = new Date(),
  ) {
    const { partnerUserId } = await this.assertActiveMember(relationshipId, userId);
    const title = (input.title || '').trim();
    const body = (input.body || '').trim();
    if (!title || title.length > 80) {
      throw new BadRequestException('Note title must be 1–80 characters.');
    }
    if (!body || body.length > 1000) {
      throw new BadRequestException('Note body must be 1–1000 characters.');
    }
    const unlockAt = new Date(input.unlockAt);
    if (Number.isNaN(unlockAt.getTime()) || unlockAt.getTime() <= now.getTime()) {
      throw new BadRequestException('Scheduled unlock date must be in the future.');
    }
    return (this.prisma as any).scheduledNote.create({
      data: {
        relationshipId,
        authorUserId: userId,
        recipientUserId: partnerUserId,
        title,
        body,
        unlockAt,
      },
    });
  }

  async listScheduledNotes(relationshipId: string, userId: string, now: Date = new Date()) {
    await this.assertActiveMember(relationshipId, userId);
    const notes = await (this.prisma as any).scheduledNote.findMany({
      where: { relationshipId },
      orderBy: { unlockAt: 'asc' },
    });
    return (notes || []).map((n: any) => {
      const isUnlocked = now.getTime() >= new Date(n.unlockAt).getTime();
      const isAuthor = n.authorUserId === userId;
      return {
        id: n.id,
        title: n.title,
        authorIsMe: isAuthor,
        unlockAt: new Date(n.unlockAt).toISOString(),
        isUnlocked,
        body: isAuthor || isUnlocked ? n.body : null,
        openedAt: n.openedAt ? new Date(n.openedAt).toISOString() : null,
      };
    });
  }
}
