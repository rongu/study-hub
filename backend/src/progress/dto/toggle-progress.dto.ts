import { IsBoolean, IsInt } from 'class-validator';

export class ToggleProgressDto {
  @IsInt()
  lessonId: number;

  @IsInt()
  courseId: number;

  @IsBoolean()
  completed: boolean;
}
