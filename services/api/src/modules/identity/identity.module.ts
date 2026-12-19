import { Module } from '@nestjs/common';
import { IdentityService } from './identity.service';
import { GoogleOAuthService } from './google-oauth.service';
import { IdentityController } from './identity.controller';
import { SecurityModule } from './security/security.module';
import { VerificationModule } from '../verification/verification.module';
import { MatchAccessModule } from '../safety/match-access.module';

@Module({
  imports: [SecurityModule, VerificationModule, MatchAccessModule],
  controllers: [IdentityController],
  providers: [IdentityService, GoogleOAuthService],
  exports: [IdentityService, GoogleOAuthService, SecurityModule, VerificationModule, MatchAccessModule],
})
export class IdentityModule {}
