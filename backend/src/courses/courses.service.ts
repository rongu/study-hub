import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';
import { Course } from './course.entity';
import { Session } from '../sessions/session.entity';
import { Lesson } from '../lessons/lesson.entity';
import { Category } from '../categories/category.entity';
import { CreateCourseDto } from './dto/create-course.dto';
import { UpdateCourseDto } from './dto/update-course.dto';

@Injectable()
export class CoursesService {
  constructor(
    @InjectRepository(Course) private readonly repo: Repository<Course>,
    @InjectRepository(Session) private readonly sessionRepo: Repository<Session>,
    @InjectRepository(Lesson) private readonly lessonRepo: Repository<Lesson>,
    @InjectRepository(Category) private readonly categoryRepo: Repository<Category>,
  ) {}

  async findAll(categoryId?: number) {
    if (categoryId) {
      return this.repo
        .createQueryBuilder('course')
        .leftJoinAndSelect('course.categories', 'cat')
        .innerJoin(
          'course.categories',
          'filter',
          'filter.id = :categoryId',
          { categoryId },
        )
        .orderBy('course.createdAt', 'DESC')
        .getMany();
    }
    return this.repo.find({
      order: { createdAt: 'DESC' },
      relations: { categories: true },
    });
  }

  async findOne(id: number) {
    const course = await this.repo.findOne({
      where: { id },
      relations: { categories: true },
    });
    if (!course) throw new NotFoundException('Course not found');
    const sessions = await this.sessionRepo.find({
      where: { courseId: id },
      order: { orderIndex: 'ASC' },
    });
    const lessons = await this.lessonRepo.find({
      where: { courseId: id },
      order: { orderIndex: 'ASC' },
    });
    return { ...course, sessions, lessons };
  }

  private async resolveCategories(
    ids?: number[],
  ): Promise<Category[] | undefined> {
    if (ids === undefined) return undefined;
    if (ids.length === 0) return [];
    return this.categoryRepo.find({ where: { id: In(ids) } });
  }

  async create(dto: CreateCourseDto, adminId: number) {
    const { categoryIds, ...rest } = dto;
    const categories = await this.resolveCategories(categoryIds);
    const created = this.repo.create({
      ...rest,
      adminId,
      videoCount: 0,
      ...(categories ? { categories } : {}),
    });
    return this.repo.save(created);
  }

  async update(id: number, dto: UpdateCourseDto) {
    const course = await this.repo.findOne({
      where: { id },
      relations: { categories: true },
    });
    if (!course) throw new NotFoundException('Course not found');
    const { categoryIds, ...rest } = dto;
    Object.assign(course, rest);
    const categories = await this.resolveCategories(categoryIds);
    if (categories !== undefined) {
      course.categories = categories;
    }
    return this.repo.save(course);
  }

  async remove(id: number) {
    const course = await this.repo.findOne({ where: { id } });
    if (!course) throw new NotFoundException('Course not found');
    await this.repo.remove(course);
    return { success: true };
  }
}
