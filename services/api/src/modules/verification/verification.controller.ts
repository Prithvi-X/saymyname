import {
  Controller,
  Post,
  Get,
  Body,
  Param,
  Query,
  UseGuards,
  Req,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth, ApiHeader } from '@nestjs/swagger';
import { JwtAuthGuard, AuthenticatedRequest } from '../identity/guards/jwt-auth.guard';
import { VerificationService } from './verification.service';
import { ReviewerGuard } from './reviewer.guard';
import { RateLimitPolicy } from '../rate-limiting/rate-limit-policy';
import {
  SubmitAgeVerificationDto,
  SubmitStudentVerificationDto,
  PresignEvidenceUploadDto,
  ReviewerDecisionDto,
  ReviewerQueueQueryDto,
  PurgeAccountDto,
} from './dto/verification.dto';

@ApiTags('Verification & Eligibility Review')
@Controller('verification-cases')
export class VerificationController {
  constructor(private readonly verificationService: VerificationService) {}

  @Post('age')
  @RateLimitPolicy('verification_submit')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Submit 18+ age verification assertion via AgeVerificationAdapter' })
  submitAge(@Req() req: AuthenticatedRequest, @Body() dto: SubmitAgeVerificationDto) {
    return this.verificationService.submitAgeVerification(req.user.sub, dto);
  }

  @Post('evidence/presign')
  @RateLimitPolicy('verification_presign')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Presign private R2 upload for non-gov-ID IITM BS enrolment proof',
  })
  presignEvidence(@Req() req: AuthenticatedRequest, @Body() dto: PresignEvidenceUploadDto) {
    return this.verificationService.presignEvidenceUpload(req.user.sub, dto);
  }

  @Post('student')
  @RateLimitPolicy('verification_submit')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Submit IITM non-campus BS student enrolment verification case',
  })
  submitStudent(
    @Req() req: AuthenticatedRequest,
    @Body() dto: SubmitStudentVerificationDto,
  ) {
    return this.verificationService.submitStudentEnrolmentVerification(req.user.sub, dto);
  }

  @Get('me')
  @RateLimitPolicy('verification_read')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'List own verification cases (redacted status view)' })
  getMyCases(@Req() req: AuthenticatedRequest) {
    return this.verificationService.getMyCases(req.user.sub);
  }

  @Get('pending')
  @RateLimitPolicy('verification_reviewer')
  @UseGuards(ReviewerGuard)
  @ApiHeader({ name: 'x-smn-reviewer-key', required: true })
  @ApiHeader({ name: 'x-smn-reviewer-id', required: false })
  @ApiOperation({
    summary: 'List open manual verification queue cases for authorised reviewers (no external provider automation)',
  })
  getPendingQueue(@Req() req: any, @Query() query: ReviewerQueueQueryDto) {
    return this.verificationService.getPendingQueue(req.reviewerPrincipalId, query);
  }

  @Get('evidence/:evidenceId/url')
  @RateLimitPolicy('verification_reviewer')
  @UseGuards(ReviewerGuard)
  @ApiHeader({ name: 'x-smn-reviewer-key', required: true })
  @ApiHeader({ name: 'x-smn-reviewer-id', required: false })
  @ApiOperation({
    summary: 'Issue temporary 120s presigned read URL for uploaded non-gov-ID enrolment proof',
  })
  getEvidenceReadUrl(@Req() req: any, @Param('evidenceId') evidenceId: string) {
    return this.verificationService.getReviewerEvidenceReadUrl(
      evidenceId,
      req.reviewerPrincipalId,
    );
  }

  @Post(':id/decision')
  @RateLimitPolicy('verification_reviewer')
  @UseGuards(ReviewerGuard)
  @ApiHeader({ name: 'x-smn-reviewer-key', required: true })
  @ApiHeader({ name: 'x-smn-reviewer-id', required: false })
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Authorised human reviewer decision for a pending manual verification case',
  })
  decideCase(
    @Req() req: any,
    @Param('id') caseId: string,
    @Body() dto: ReviewerDecisionDto,
  ) {
    return this.verificationService.decideCase(req.reviewerPrincipalId, caseId, dto);
  }

  @Post('accounts/purge')
  @RateLimitPolicy('verification_reviewer')
  @UseGuards(ReviewerGuard)
  @ApiHeader({ name: 'x-smn-reviewer-key', required: true })
  @ApiHeader({ name: 'x-smn-reviewer-id', required: false })
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Permanently delete a single account and all relational history (likes, passes, matches, chats, reports, blocks, verification) so it can re-onboard fresh',
  })
  purgeAccount(@Req() req: any, @Body() dto: PurgeAccountDto) {
    return this.verificationService.purgeAccountForAdmin(req.reviewerPrincipalId, dto);
  }

  @Get('accounts')
  @RateLimitPolicy('verification_reviewer')
  @UseGuards(ReviewerGuard)
  @ApiHeader({ name: 'x-smn-reviewer-key', required: true })
  @ApiHeader({ name: 'x-smn-reviewer-id', required: false })
  @ApiOperation({
    summary: 'List live accounts with safe eligibility, profile status, and activity counts (no secrets, DOB, or message content)',
  })
  listAccounts(
    @Req() req: any,
    @Query('search') search?: string,
    @Query('status') status?: string,
    @Query('limit') limit?: string,
  ) {
    return this.verificationService.listAccountsForAdmin(req.reviewerPrincipalId, {
      search,
      status,
      limit,
    });
  }
}
