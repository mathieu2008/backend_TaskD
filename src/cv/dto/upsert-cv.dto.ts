import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  ArrayMaxSize, ArrayMinSize, IsArray, IsDateString, IsOptional,
  IsString, IsUUID, Length, MaxLength, ValidateNested,
} from 'class-validator';

export class ExperienceDto {
  @ApiProperty({ example: 'Stage API' }) @IsString() @Length(1, 120)
  name!: string;

  @ApiProperty({ example: '2025-01-01' }) @IsDateString()
  startDate!: string;

  @ApiPropertyOptional({ example: '2025-06-30', description: 'Vide = en cours' })
  @IsOptional() @IsDateString()
  endDate?: string;

  @ApiPropertyOptional({ example: 'Backend' }) @IsOptional() @IsString()
  activity?: string;
}

export class CvSkillDto {
  @ApiProperty() @IsUUID()
  skillId!: string;

  @ApiPropertyOptional({ example: 'Conception de schéma' }) @IsOptional() @IsString()
  context?: string;
}

export class UpsertCvDto {
  @ApiProperty({ example: 'Développeur fullstack' }) @IsString() @Length(1, 120)
  jobFunction!: string;

  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(2000)
  biography?: string;

  @ApiProperty({ type: [ExperienceDto] })
  @IsArray() @ArrayMinSize(1) @ArrayMaxSize(30) @ValidateNested({ each: true }) @Type(() => ExperienceDto)
  experiences!: ExperienceDto[];

  @ApiProperty({ type: [CvSkillDto] })
  @IsArray() @ArrayMinSize(1) @ArrayMaxSize(30) @ValidateNested({ each: true }) @Type(() => CvSkillDto)
  skills!: CvSkillDto[];
}