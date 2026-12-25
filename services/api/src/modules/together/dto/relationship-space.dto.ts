import {
  IsISO8601,
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class UpsertCountdownDto {
  @ApiProperty({ maxLength: 80 })
  @IsString()
  @IsNotEmpty()
  @MaxLength(80)
  title!: string;

  @ApiProperty({ example: '2026-12-31T00:00:00.000Z' })
  @IsISO8601()
  targetDate!: string;
}

export class SubmitDailyPromptDto {
  @ApiProperty({ maxLength: 400 })
  @IsString()
  @IsNotEmpty()
  @MaxLength(400)
  answerText!: string;
}

export class AddMemoryDto {
  @ApiProperty({ maxLength: 80 })
  @IsString()
  @IsNotEmpty()
  @MaxLength(80)
  title!: string;

  @ApiPropertyOptional({ maxLength: 300 })
  @IsOptional()
  @IsString()
  @MaxLength(300)
  caption?: string;

  @ApiProperty({ example: '2026-12-01' })
  @IsISO8601()
  memoryDate!: string;

  @ApiPropertyOptional({ maxLength: 300 })
  @IsOptional()
  @IsString()
  @MaxLength(300)
  r2ObjectKey?: string;
}

export class AddBucketItemDto {
  @ApiProperty({ maxLength: 120 })
  @IsString()
  @IsNotEmpty()
  @MaxLength(120)
  title!: string;
}

export class CreateScheduledNoteDto {
  @ApiProperty({ maxLength: 80 })
  @IsString()
  @IsNotEmpty()
  @MaxLength(80)
  title!: string;

  @ApiProperty({ maxLength: 1000 })
  @IsString()
  @IsNotEmpty()
  @MaxLength(1000)
  body!: string;

  @ApiProperty({ example: '2027-01-01T00:00:00.000Z' })
  @IsISO8601()
  unlockAt!: string;
}
