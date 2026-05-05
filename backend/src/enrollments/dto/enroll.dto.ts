import { IsInt } from 'class-validator';

export class EnrollDto {
  @IsInt()
  userId: number;

  @IsInt()
  courseId: number;
}
