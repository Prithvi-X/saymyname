import { Module } from '@nestjs/common';
import { TogetherController } from './together.controller';
import { TogetherService } from './together.service';
import { RelationshipSpaceController } from './relationship-space.controller';
import { RelationshipSpaceService } from './relationship-space.service';
import { PrismaModule } from '../../prisma/prisma.module';
import { IdentityModule } from '../identity/identity.module';

@Module({
  imports: [PrismaModule, IdentityModule],
  controllers: [TogetherController, RelationshipSpaceController],
  providers: [TogetherService, RelationshipSpaceService],
  exports: [TogetherService, RelationshipSpaceService],
})
export class TogetherModule {}
