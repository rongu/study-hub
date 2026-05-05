import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  ManyToMany,
} from 'typeorm';
import { Course } from '../courses/course.entity';

export type CategoryColor =
  | 'blue'
  | 'green'
  | 'purple'
  | 'red'
  | 'yellow'
  | 'indigo'
  | 'pink'
  | 'orange';

@Entity('categories')
export class Category {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ length: 100 })
  nameVi: string;

  @Column({ length: 100, nullable: true })
  nameJa: string;

  @Column({ length: 20, default: 'blue' })
  color: CategoryColor;

  @Column({ length: 10, default: '📚' })
  emoji: string;

  @Column({ type: 'text', nullable: true })
  descriptionVi: string;

  @Column({ type: 'text', nullable: true })
  descriptionJa: string;

  @CreateDateColumn()
  createdAt: Date;

  @ManyToMany(() => Course, (c) => c.categories)
  courses: Course[];
}
