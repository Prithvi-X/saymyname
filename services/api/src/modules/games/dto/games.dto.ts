import {
  IsIn,
  IsInt,
  IsNotEmpty,
  IsObject,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
  Min,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import type { PlayGameType } from '../engines/game-engine.types';

export const SUPPORTED_PLAY_GAME_TYPES: PlayGameType[] = [
  'tic_tac_toe',
  'connect_four',
  'dots_and_boxes',
];

export class CreatePlayInvitationDto {
  @ApiProperty({ enum: SUPPORTED_PLAY_GAME_TYPES })
  @IsString()
  @IsIn(SUPPORTED_PLAY_GAME_TYPES)
  gameType!: PlayGameType;

  @ApiProperty({ description: 'Active mutual-match conversation UUID' })
  @IsUUID()
  conversationId!: string;
}

export class RespondPlayInvitationDto {
  @ApiProperty({ enum: ['accept', 'decline', 'cancel'] })
  @IsString()
  @IsIn(['accept', 'decline', 'cancel'])
  action!: 'accept' | 'decline' | 'cancel';
}

export class SubmitPlayMoveDto {
  @ApiProperty({ maxLength: 120 })
  @IsString()
  @IsNotEmpty()
  @MaxLength(120)
  clientMoveId!: string;

  @ApiProperty({ minimum: 0 })
  @IsInt()
  @Min(0)
  expectedStateVersion!: number;

  @ApiProperty({ description: 'Game-specific move payload validated server-side' })
  @IsObject()
  move!: Record<string, unknown>;
}

export class RematchPlaySessionDto {
  @ApiPropertyOptional({ enum: SUPPORTED_PLAY_GAME_TYPES })
  @IsOptional()
  @IsString()
  @IsIn(SUPPORTED_PLAY_GAME_TYPES)
  gameType?: PlayGameType;
}
