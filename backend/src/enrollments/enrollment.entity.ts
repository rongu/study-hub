import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  Unique,
} from 'typeorm';

export type EnrollmentStatus = 'active' | 'completed' | 'pending';

@Entity('enrollments')
@Unique(['userId', 'courseId'])
export class Enrollment {
  @PrimaryGeneratedColumn()
  id: number;

  @Column()
  userId: number;

  @Column()
  courseId: number;

  @Column({
    type: 'enum',
    enum: ['active', 'completed', 'pending'],
    default: 'active',
  })
  status: EnrollmentStatus;

  @CreateDateColumn()
  enrolledAt: Date;
}
