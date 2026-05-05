import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  ManyToOne,
  JoinColumn,
} from 'typeorm';
import { Course } from '../courses/course.entity';
import { Session } from '../sessions/session.entity';

export type LessonType = 'video' | 'quiz' | 'text' | 'custom' | 'audio';

@Entity('lessons')
export class Lesson {
  @PrimaryGeneratedColumn()
  id: number;

  @Column()
  courseId: number;

  @Column()
  sessionId: number;

  @Column({ length: 300 })
  title: string;

  @Column({
    type: 'enum',
    enum: ['video', 'quiz', 'text', 'custom', 'audio'],
    default: 'video',
  })
  type: LessonType;

  @Column({ nullable: true, length: 500 })
  videoUrl: string;

  @Column({ nullable: true, length: 500 })
  storagePath: string;

  @Column({ type: 'text', nullable: true })
  content: string;

  @Column({ type: 'text', nullable: true })
  quizData: string;

  @Column({ nullable: true, length: 500 })
  audioUrl: string;

  @Column({ type: 'json', nullable: true })
  blockData: any;

  @Column({ default: 0 })
  orderIndex: number;

  @Column()
  adminId: number;

  @CreateDateColumn()
  createdAt: Date;

  @ManyToOne(() => Course, (c) => c.lessons, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'courseId' })
  course: Course;

  @ManyToOne(() => Session, (s) => s.lessons, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'sessionId' })
  session: Session;
}
