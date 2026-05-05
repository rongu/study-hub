import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Lesson } from './lesson.entity';
import { Course } from '../courses/course.entity';
import { Session } from '../sessions/session.entity';
import { CreateLessonDto } from './dto/create-lesson.dto';
import { UpdateLessonDto } from './dto/update-lesson.dto';

@Injectable()
export class LessonsService {
  constructor(
    @InjectRepository(Lesson) private readonly repo: Repository<Lesson>,
    @InjectRepository(Course) private readonly courseRepo: Repository<Course>,
    @InjectRepository(Session) private readonly sessionRepo: Repository<Session>,
  ) {}

  findByCourse(courseId: number) {
    return this.repo.find({
      where: { courseId },
      order: { orderIndex: 'ASC' },
    });
  }

  async create(courseId: number, dto: CreateLessonDto, adminId: number) {
    // BR-L07: auto-assign orderIndex = current count of lessons in this session.
    let orderIndex = dto.orderIndex;
    if (orderIndex === undefined || orderIndex === null) {
      orderIndex = await this.repo.count({ where: { courseId, sessionId: dto.sessionId } });
    }
    const created = this.repo.create({ ...dto, orderIndex, courseId, adminId });
    const saved = await this.repo.save(created);

    await this.courseRepo.increment({ id: courseId }, 'videoCount', 1);
    await this.sessionRepo.increment({ id: dto.sessionId }, 'videoCount', 1);

    return saved;
  }

  async update(id: number, dto: UpdateLessonDto) {
    const lesson = await this.repo.findOne({ where: { id } });
    if (!lesson) throw new NotFoundException('Lesson kh?ng t?n t?i');
    Object.assign(lesson, dto);
    return this.repo.save(lesson);
  }

  async remove(id: number) {
    const lesson = await this.repo.findOne({ where: { id } });
    if (!lesson) throw new NotFoundException('Lesson kh?ng t?n t?i');

    await this.repo.remove(lesson);
    await this.courseRepo.decrement({ id: lesson.courseId }, 'videoCount', 1);
    await this.sessionRepo.decrement({ id: lesson.sessionId }, 'videoCount', 1);

    return { success: true };
  }
}
