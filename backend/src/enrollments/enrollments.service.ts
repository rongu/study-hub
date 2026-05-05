import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Enrollment } from './enrollment.entity';
import { EnrollDto } from './dto/enroll.dto';

@Injectable()
export class EnrollmentsService {
  constructor(@InjectRepository(Enrollment) private readonly repo: Repository<Enrollment>) {}

  findByUser(userId: number) {
    return this.repo.find({ where: { userId } });
  }

  async enroll(dto: EnrollDto) {
    const existing = await this.repo.findOne({
      where: { userId: dto.userId, courseId: dto.courseId },
    });
    if (existing) throw new ConflictException('?? ghi danh kh?a h?c n?y');
    const created = this.repo.create({ ...dto, status: 'active' });
    return this.repo.save(created);
  }

  async unenroll(userId: number, courseId: number) {
    const item = await this.repo.findOne({ where: { userId, courseId } });
    if (!item) throw new NotFoundException('Ch?a ghi danh kh?a h?c n?y');
    await this.repo.remove(item);
    return { success: true };
  }

  async isEnrolled(userId: number, courseId: number) {
    const item = await this.repo.findOne({ where: { userId, courseId } });
    return !!item;
  }
}
