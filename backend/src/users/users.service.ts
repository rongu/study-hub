import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import * as bcrypt from 'bcrypt';
import { User } from './user.entity';
import { CreateUserDto } from './dto/create-user.dto';

@Injectable()
export class UsersService {
  constructor(@InjectRepository(User) private readonly repo: Repository<User>) {}

  async findAll(search?: string): Promise<Partial<User>[]> {
    const qb = this.repo.createQueryBuilder('u').orderBy('u.createdAt', 'DESC');
    if (search) {
      qb.where('u.email LIKE :s OR u.displayName LIKE :s', { s: `%${search}%` });
    }
    const users = await qb.getMany();
    return users.map(({ password, ...rest }) => rest);
  }

  async findOne(id: number) {
    const user = await this.repo.findOne({ where: { id } });
    if (!user) throw new NotFoundException('User kh?ng t?n t?i');
    const { password, ...rest } = user;
    return rest;
  }

  async create(dto: CreateUserDto) {
    const existing = await this.repo.findOne({ where: { email: dto.email } });
    if (existing) throw new ConflictException('Email ?? t?n t?i');
    const hashed = await bcrypt.hash(dto.password, 10);
    const created = this.repo.create({ ...dto, password: hashed, role: 'student' });
    const saved = await this.repo.save(created);
    const { password, ...rest } = saved;
    return rest;
  }
}
