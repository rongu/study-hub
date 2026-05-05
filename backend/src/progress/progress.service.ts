import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Progress } from './progress.entity';
import { Course } from '../courses/course.entity';
import { ToggleProgressDto } from './dto/toggle-progress.dto';

@Injectable()
export class ProgressService {
  constructor(
    @InjectRepository(Progress) private readonly repo: Repository<Progress>,
    @InjectRepository(Course) private readonly courseRepo: Repository<Course>,
  ) {}

  findByUserAndCourse(userId: number, courseId: number) {
    return this.repo.find({ where: { userId, courseId } });
  }

  async toggle(userId: number, dto: ToggleProgressDto) {
    let item = await this.repo.findOne({
      where: { userId, lessonId: dto.lessonId },
    });
    if (!item) {
      item = this.repo.create({
        userId,
        lessonId: dto.lessonId,
        courseId: dto.courseId,
        completed: dto.completed,
      });
    } else {
      item.completed = dto.completed;
    }
    return this.repo.save(item);
  }

  async summary(userId: number, courseId: number) {
    const completedCount = await this.repo.count({
      where: { userId, courseId, completed: true },
    });
    const course = await this.courseRepo.findOne({ where: { id: courseId } });
    const total = course?.videoCount ?? 0;
    const percent = total === 0 ? 0 : Math.round((completedCount / total) * 100);
    return { completedCount, total, percent };
  }
}
