import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuthModule } from './auth/auth.module';
import { UsersModule } from './users/users.module';
import { CoursesModule } from './courses/courses.module';
import { SessionsModule } from './sessions/sessions.module';
import { LessonsModule } from './lessons/lessons.module';
import { EnrollmentsModule } from './enrollments/enrollments.module';
import { ProgressModule } from './progress/progress.module';
import { FilesModule } from './files/files.module';
import { CategoriesModule } from './categories/categories.module';
import { User } from './users/user.entity';
import { Course } from './courses/course.entity';
import { Session } from './sessions/session.entity';
import { Lesson } from './lessons/lesson.entity';
import { Enrollment } from './enrollments/enrollment.entity';
import { Progress } from './progress/progress.entity';
import { Category } from './categories/category.entity';

@Module({
  imports: [
    TypeOrmModule.forRoot({
      type: 'postgres',
      host: 'localhost',
      port: 5433,
      username: 'postgres',
      password: 'postgres',
      database: 'videohub_db',
      entities: [User, Course, Session, Lesson, Enrollment, Progress, Category],
      synchronize: true,
      logging: false,
      autoLoadEntities: true,
    }),
    AuthModule,
    UsersModule,
    CoursesModule,
    SessionsModule,
    LessonsModule,
    EnrollmentsModule,
    ProgressModule,
    FilesModule,
    CategoriesModule,
  ],
})
export class AppModule {}
