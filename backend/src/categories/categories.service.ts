import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Category } from './category.entity';
import { CreateCategoryDto } from './dto/create-category.dto';
import { UpdateCategoryDto } from './dto/update-category.dto';

@Injectable()
export class CategoriesService {
  constructor(
    @InjectRepository(Category) private readonly repo: Repository<Category>,
  ) {}

  findAll() {
    return this.repo.find({ order: { createdAt: 'ASC' } });
  }

  async findOne(id: number) {
    const c = await this.repo.findOne({ where: { id } });
    if (!c) throw new NotFoundException('Category not found');
    return c;
  }

  create(dto: CreateCategoryDto) {
    const created = this.repo.create({
      nameVi: dto.nameVi,
      nameJa: dto.nameJa ?? dto.nameVi,
      color: dto.color ?? 'blue',
      emoji: dto.emoji ?? '📚',
      descriptionVi: dto.descriptionVi,
      descriptionJa: dto.descriptionJa,
    });
    return this.repo.save(created);
  }

  async update(id: number, dto: UpdateCategoryDto) {
    const c = await this.findOne(id);
    Object.assign(c, dto);
    return this.repo.save(c);
  }

  async remove(id: number) {
    const c = await this.findOne(id);
    await this.repo.remove(c);
    return { success: true };
  }
}
