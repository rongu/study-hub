import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  OneToMany,
  ManyToMany,
  JoinTable,
} from 'typeorm';
import { Session } from '../sessions/session.entity';
import { Lesson } from '../lessons/lesson.entity';
import { Category } from '../categories/category.entity';

@Entity('courses')
export class Course {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ length: 200 })
  titleVi: string;

  @Column({ length: 200, nullable: true })
  titleJa: string;

  @Column({ type: 'text', nullable: true })
  descriptionVi: string;

  @Column({ type: 'text', nullable: true })
  descriptionJa: string;

  @Column({ nullable: true, length: 500 })
  imageUrl: string;

  @Column({ default: 0 })
  videoCount: number;

  @Column()
  adminId: number;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;

  @OneToMany(() => Session, (s) => s.course, { cascade: true })
  sessions: Session[];

  @OneToMany(() => Lesson, (l) => l.course, { cascade: true })
  lessons: Lesson[];

  @ManyToMany(() => Category, (c) => c.courses, { cascade: false })
  @JoinTable({
    name: 'course_categories',
    joinColumn: { name: 'courseId', referencedColumnName: 'id' },
    inverseJoinColumn: { name: 'categoryId', referencedColumnName: 'id' },
  })
  categories: Category[];
}
