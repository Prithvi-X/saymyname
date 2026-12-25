import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Put,
  Req,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../identity/guards/jwt-auth.guard';
import type { AuthenticatedRequest } from '../identity/guards/jwt-auth.guard';
import { EligibilityGuard } from '../identity/guards/eligibility.guard';
import { RelationshipSpaceService } from './relationship-space.service';
import { RateLimitPolicy } from '../rate-limiting/rate-limit-policy';
import {
  AddBucketItemDto,
  AddMemoryDto,
  CreateScheduledNoteDto,
  SubmitDailyPromptDto,
  UpsertCountdownDto,
} from './dto/relationship-space.dto';

@ApiTags('Together Space')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, EligibilityGuard)
@Controller('together/relationships')
export class RelationshipSpaceController {
  constructor(private readonly spaceService: RelationshipSpaceService) {}

  @Get(':id/space')
  @RateLimitPolicy('together_read')
  getSpace(@Req() req: AuthenticatedRequest, @Param('id', new ParseUUIDPipe()) id: string) {
    return this.spaceService.getSpaceOverview(id, req.user.sub);
  }

  @Put(':id/countdown')
  @RateLimitPolicy('together_write')
  upsertCountdown(
    @Req() req: AuthenticatedRequest,
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() body: UpsertCountdownDto,
  ) {
    return this.spaceService.upsertCountdown(id, req.user.sub, body);
  }

  @Post(':id/daily-prompt')
  @RateLimitPolicy('together_write')
  submitDailyPrompt(
    @Req() req: AuthenticatedRequest,
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() body: SubmitDailyPromptDto,
  ) {
    return this.spaceService.submitDailyPrompt(id, req.user.sub, body.answerText);
  }

  @Post(':id/memories')
  @RateLimitPolicy('together_write')
  addMemory(
    @Req() req: AuthenticatedRequest,
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() body: AddMemoryDto,
  ) {
    return this.spaceService.addMemory(id, req.user.sub, body);
  }

  @Delete(':id/memories/:memoryId')
  @RateLimitPolicy('together_write')
  deleteMemory(
    @Req() req: AuthenticatedRequest,
    @Param('id', new ParseUUIDPipe()) id: string,
    @Param('memoryId', new ParseUUIDPipe()) memoryId: string,
  ) {
    return this.spaceService.deleteMemory(id, memoryId, req.user.sub);
  }

  @Post(':id/bucket-list')
  @RateLimitPolicy('together_write')
  addBucketItem(
    @Req() req: AuthenticatedRequest,
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() body: AddBucketItemDto,
  ) {
    return this.spaceService.addBucketItem(id, req.user.sub, body.title);
  }

  @Patch(':id/bucket-list/:itemId')
  @RateLimitPolicy('together_write')
  toggleBucketItem(
    @Req() req: AuthenticatedRequest,
    @Param('id', new ParseUUIDPipe()) id: string,
    @Param('itemId', new ParseUUIDPipe()) itemId: string,
  ) {
    return this.spaceService.toggleBucketItem(id, itemId, req.user.sub);
  }

  @Delete(':id/bucket-list/:itemId')
  @RateLimitPolicy('together_write')
  deleteBucketItem(
    @Req() req: AuthenticatedRequest,
    @Param('id', new ParseUUIDPipe()) id: string,
    @Param('itemId', new ParseUUIDPipe()) itemId: string,
  ) {
    return this.spaceService.deleteBucketItem(id, itemId, req.user.sub);
  }

  @Post(':id/notes')
  @RateLimitPolicy('together_write')
  createNote(
    @Req() req: AuthenticatedRequest,
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() body: CreateScheduledNoteDto,
  ) {
    return this.spaceService.createScheduledNote(id, req.user.sub, body);
  }

  @Get(':id/notes')
  @RateLimitPolicy('together_read')
  listNotes(@Req() req: AuthenticatedRequest, @Param('id', new ParseUUIDPipe()) id: string) {
    return this.spaceService.listScheduledNotes(id, req.user.sub);
  }
}
