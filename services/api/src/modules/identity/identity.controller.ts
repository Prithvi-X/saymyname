import {
  Controller,
  Post,
  Get,
  Body,
  UseGuards,
  Req,
  HttpCode,
  HttpStatus,
  Optional,
} from '@nestjs/common';
import type { Request } from 'express';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
} from '@nestjs/swagger';
import { IdentityService } from './identity.service';
import { GoogleOAuthService } from './google-oauth.service';
import { CryptoService } from './security/crypto.service';
import {
  RegisterDto,
  LoginDto,
  VerifyOtpDto,
  ResendOtpDto,
  ForgotPasswordDto,
  ResetPasswordDto,
  AgeCheckDto,
  VerifyStudentDto,
  RefreshTokenDto,
  RevokeOtherSessionsDto,
  DeleteAccountDto,
  GoogleOAuthStartDto,
  GoogleLinkStartDto,
  GoogleOAuthCallbackDto,
  GoogleSignupStatusDto,
  GoogleCompleteSignupDto,
  GoogleUnlinkDto,
  SetAccountPasswordDto,
} from './dto/identity.dto';
import { Delete } from '@nestjs/common';
import { JwtAuthGuard, AuthenticatedRequest } from './guards/jwt-auth.guard';
import { RateLimitPolicy } from '../rate-limiting/rate-limit-policy';
import { RateLimitKeyService } from '../rate-limiting/rate-limit-key.service';

@ApiTags('Identity, Eligibility & Auth')
@Controller('identity')
export class IdentityController {
  constructor(
    private readonly identityService: IdentityService,
    private readonly googleOAuthService: GoogleOAuthService,
    private readonly cryptoService: CryptoService,
    @Optional() private readonly rateLimitKeyService?: RateLimitKeyService,
  ) {}

  private extractClientKey(req: any): string {
    const forwarded = req?.headers?.['x-forwarded-for'];
    const firstIp = typeof forwarded === 'string' ? forwarded.split(',')[0].trim() : '';
    const ip = firstIp || req?.ip || req?.socket?.remoteAddress || 'unknown';
    return this.cryptoService.sha256(String(ip)).slice(0, 16);
  }

  private extractOptionalAccountId(req: any): string | undefined {
    const authHeader = req?.headers?.['authorization'];
    if (typeof authHeader !== 'string' || !authHeader.startsWith('Bearer ')) {
      return undefined;
    }
    try {
      const payload = this.cryptoService.verifyJwt(authHeader.slice(7).trim());
      return payload?.sub;
    } catch {
      return undefined;
    }
  }

  @Post('register')
  @RateLimitPolicy('auth_register')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Step 1: Register with approved IITM non-campus BS email & password',
  })
  @ApiResponse({ status: 200, description: 'Email verification OTP dispatched' })
  @ApiResponse({ status: 400, description: 'Invalid institutional email domain or payload' })
  register(@Body() dto: RegisterDto) {
    return this.identityService.register(dto);
  }

  @Post('login')
  @RateLimitPolicy('auth_login')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Member Login: Authenticate using verified institutional email & password',
  })
  @ApiResponse({ status: 200, description: 'Authenticated session returned' })
  @ApiResponse({ status: 401, description: 'Invalid email or password' })
  login(@Req() req: Request & { clientIp?: string }, @Body() dto: LoginDto) {
    const clientIp = req.clientIp || this.rateLimitKeyService?.extractClientIp(req);
    return this.identityService.login(dto, clientIp);
  }

  @Post('verify-otp')
  @RateLimitPolicy('auth_verify_otp')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Step 2: Verify 6-digit email OTP against persistent challenge and obtain session',
  })
  @ApiResponse({ status: 200, description: 'Email verified, session returned' })
  @ApiResponse({ status: 401, description: 'Invalid or expired verification code' })
  verifyOtp(@Body() dto: VerifyOtpDto) {
    return this.identityService.verifyOtp(dto);
  }

  @Post('resend-otp')
  @RateLimitPolicy('auth_resend_otp')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Resend email verification OTP respecting cooldown' })
  resendOtp(@Body() dto: ResendOtpDto) {
    return this.identityService.resendOtp(dto.email);
  }

  @Post('forgot-password')
  @RateLimitPolicy('auth_forgot_password')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Request password reset link for institutional email' })
  forgotPassword(@Body() dto: ForgotPasswordDto) {
    return this.identityService.forgotPassword(dto);
  }

  @Post('reset-password')
  @RateLimitPolicy('auth_reset_password')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Complete password reset using single-use token' })
  resetPassword(@Body() dto: ResetPasswordDto) {
    return this.identityService.resetPassword(dto);
  }

  @Post('age-check')
  @RateLimitPolicy('verification_submit')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Step 3: Submit 18+ age eligibility screen (pending verification review)',
  })
  @ApiResponse({ status: 200, description: 'Age case created and queued for review' })
  @ApiResponse({ status: 403, description: 'Under-18 rejected' })
  checkAge(@Req() req: AuthenticatedRequest, @Body() dto: AgeCheckDto) {
    return this.identityService.checkAge(req.user.sub, dto);
  }

  @Post('verify-student')
  @RateLimitPolicy('verification_submit')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Step 4: Submit IITM non-campus BS student enrolment verification case',
  })
  @ApiResponse({ status: 200, description: 'Student verification case queued for review' })
  @ApiResponse({ status: 400, description: 'Invalid programme track or pathway' })
  verifyStudent(@Req() req: AuthenticatedRequest, @Body() dto: VerifyStudentDto) {
    return this.identityService.verifyStudent(req.user.sub, dto);
  }

  @Post('refresh')
  @RateLimitPolicy('auth_refresh')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Rotate session tokens using refresh token' })
  @ApiResponse({ status: 200, description: 'New access and refresh tokens returned' })
  refreshToken(@Body() dto: RefreshTokenDto) {
    return this.identityService.refreshToken(dto);
  }

  @Post('logout')
  @RateLimitPolicy('auth_session_read')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Revoke active refresh token session' })
  logout(@Body() dto: RefreshTokenDto) {
    return this.identityService.logout(dto.refreshToken);
  }

  @Post('sessions/revoke-others')
  @RateLimitPolicy('auth_session_read')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Revoke all other active sessions for this account' })
  revokeOthers(@Req() req: AuthenticatedRequest, @Body() dto: RevokeOtherSessionsDto) {
    return this.identityService.revokeOtherSessions(req.user.sub, dto.currentRefreshToken);
  }

  @Get('me')
  @RateLimitPolicy('auth_session_read')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get current authenticated account, lifecycle state, and eligibility' })
  @ApiResponse({ status: 200, description: 'Account, lifecycleState, eligibility, and profile data' })
  getMe(@Req() req: AuthenticatedRequest) {
    return this.identityService.getMe(req.user.sub);
  }

  @Delete('me')
  @RateLimitPolicy('auth_delete_account')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Step-up self-service account deletion (30-day DPDP grace window before hard purge)' })
  @ApiResponse({ status: 200, description: 'Account deactivated, sessions/matches/calls revoked, purge scheduled' })
  deleteMe(@Req() req: AuthenticatedRequest, @Body() dto: DeleteAccountDto) {
    return this.identityService.deleteAccount(req.user.sub, dto);
  }

  // --- Google OAuth 2.0 + OIDC Authentication & Linking ---

  @Get('google/status')
  @ApiOperation({ summary: 'Check whether Google OAuth authentication is safely enabled' })
  getGoogleStatus() {
    return this.googleOAuthService.getStatus();
  }

  @Post('google/start')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Initiate Google OIDC Authorization Code + PKCE transaction for sign-in or sign-up' })
  startGoogleOAuth(@Req() req: any, @Body() dto: GoogleOAuthStartDto) {
    return this.googleOAuthService.startOAuth({
      dto,
      clientKey: this.extractClientKey(req),
    });
  }

  @Post('google/link/start')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Initiate step-up Google OIDC linking transaction for current member' })
  startGoogleLink(@Req() req: AuthenticatedRequest, @Body() dto: GoogleLinkStartDto) {
    return this.googleOAuthService.startOAuth({
      dto: {
        intent: 'link',
        returnUrl: dto.returnUrl || '/profile?tab=account',
        currentPassword: dto.currentPassword,
      },
      clientKey: this.extractClientKey(req),
      actorAccountId: req.user.sub,
    });
  }

  @Post('google/birthday/start')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Initiate incremental Google OAuth birthday authorization for missing-DOB institutional onboarding',
  })
  startGoogleBirthdayRetry(@Req() req: AuthenticatedRequest, @Body() dto: GoogleLinkStartDto) {
    return this.googleOAuthService.startOAuth({
      dto: {
        intent: 'birthday_retry',
        returnUrl: dto.returnUrl || '/onboarding',
      },
      clientKey: this.extractClientKey(req),
      actorAccountId: req.user.sub,
    });
  }

  @Post('google/callback')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Exchange Google OAuth authorization code and verify ID token server-side' })
  handleGoogleCallback(@Req() req: any, @Body() dto: GoogleOAuthCallbackDto) {
    return this.googleOAuthService.handleCallback({
      dto,
      clientKey: this.extractClientKey(req),
      expectedLinkAccountId: this.extractOptionalAccountId(req),
    });
  }

  @Post('google/signup-status')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Inspect pending Google onboarding reservation safely without leaking tokens' })
  getGoogleSignupStatus(@Body() dto: GoogleSignupStatusDto) {
    return this.googleOAuthService.getSignupReservationStatus(dto.signupReservationToken);
  }

  @Post('google/complete-signup')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Bind verified Google identity to approved IITM BS email and dispatch OTP' })
  completeGoogleSignup(@Req() req: any, @Body() dto: GoogleCompleteSignupDto) {
    return this.googleOAuthService.completeGoogleSignup({
      dto,
      clientKey: this.extractClientKey(req),
    });
  }

  @Post('google/unlink')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Unlink Google identity after verifying password remains configured' })
  unlinkGoogle(@Req() req: AuthenticatedRequest, @Body() dto: GoogleUnlinkDto) {
    return this.googleOAuthService.unlinkGoogle({
      accountId: req.user.sub,
      dto,
    });
  }

  @Post('credentials/set-password')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Set an institutional login password on an account created via Google' })
  setAccountPassword(@Req() req: AuthenticatedRequest, @Body() dto: SetAccountPasswordDto) {
    return this.googleOAuthService.setAccountPassword({
      accountId: req.user.sub,
      dto,
    });
  }
}
