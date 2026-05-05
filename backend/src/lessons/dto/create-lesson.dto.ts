import { IsArray, IsEnum, IsInt, IsNotEmpty, IsOptional, IsString, MaxLength, Min } from 'class-validator';
import { LessonType } from '../lesson.entity';

export class CreateLessonDto {
  @IsInt()
  sessionId: number;

  @IsString()
  @IsNotEmpty()
  @MaxLength(300)
  title: string;

  @IsEnum(['video', 'quiz', 'text', 'custom', 'audio'])
  type: LessonType;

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
