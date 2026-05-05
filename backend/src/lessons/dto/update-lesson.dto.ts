import { IsArray, IsEnum, IsInt, IsOptional, IsString, MaxLength, Min } from 'class-validator';
import { LessonType } from '../lesson.entity';

export class UpdateLessonDto {
  @IsOptional()
  @IsInt()
  sessionId?: number;

  @IsOptional()
  @IsString()
  @MaxLength(300)
  title?: string;

  @IsOptional()
  @IsEnum(['video', 'quiz', 'text', 'custom', 'audio'])
  type?: LessonType;

  @IsOptional()
  @IsString()
  videoUrl?: string;

  @IsOptional()
  @IsString()
  storagePath?: string;

  @IsOptional()
  @IsString()
  content?: string;

  @IsOptional()
  @IsString()
  quizData?: string;

  @IsOptional()
  @IsString()
  audioUrl?: string;

  @IsOptional()
  @IsArray()
  blockData?: any[];

  @IsOptional()
  @IsInt()
  @Min(0)
  orderIndex?: number;
}
