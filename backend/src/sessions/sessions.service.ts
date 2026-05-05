import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Session } from './session.entity';
import { CreateSessionDto } from './dto/create-session.dto';
import { UpdateSessionDto } from './dto/update-session.dto';

@Injectable()
export class SessionsService {
  constructor(@InjectRepository(Session) private readonly repo: Repository<Session>) {}

  findByCourse(courseId: number) {
    return this.repo.find({
      where: { courseId },
      order: { orderIndex: 'ASC' },
    });
  }

  async create(courseId: number, dto: CreateSessionDto) {
    const created = this.repo.create({ ...dto, courseId, videoCount: 0 });
    return this.repo.save(created);
  }

  async update(id: number, dto: UpdateSessionDto) {
    const item = await this.repo.findOne({ where: { id } });
    if (!item) throw new NotFoundException('Session kh?ng t?n t?i');
    Object.assign(item, dto);
    return this.repo.save(item);
  }

  async remove(id: number) {
    const item = await this.repo.findOne({ where: { id } });
    if (!item) throw new NotFoundException('Session kh?ng t?n t?i');
    // Cascade: collect this session + all descendants (recursive over parentId)
    const all = await this.repo.find({ where: { courseId: item.courseId } });
    const ids = new Set<number>();
    const collect = (rootId: number) => {
      ids.add(rootId);
      all.filter((s) => s.parentId === rootId).forEach((c) => collect(c.id));
    };
    collect(id);
    // Delete children first (Lesson FK CASCADE will drop related lessons)
    const targets = all.filter((s) => ids.has(s.id));
    await this.repo.remove(targets);
    return { success: true };
  }
}
