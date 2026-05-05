import 'reflect-metadata';
import { DataSource } from 'typeorm';
import * as bcrypt from 'bcrypt';
import { User } from './users/user.entity';
import { Course } from './courses/course.entity';
import { Session } from './sessions/session.entity';
import { Lesson } from './lessons/lesson.entity';
import { Enrollment } from './enrollments/enrollment.entity';
import { Progress } from './progress/progress.entity';
import { Category } from './categories/category.entity';

const AppDataSource = new DataSource({
  type: 'postgres',
  host: 'localhost',
  port: 5433,
  username: 'postgres',
  password: 'postgres',
  database: 'videohub_db',
  entities: [User, Course, Session, Lesson, Enrollment, Progress, Category],
  synchronize: true,
  logging: false,
});

async function seedDatabase() {
  try {
    await AppDataSource.initialize();
    console.log('✅ Connected to database');

    // Clear existing data
    await AppDataSource.query(
      'TRUNCATE TABLE "progress", "enrollments", "lessons", "sessions", "course_categories", "categories", "courses", "users" RESTART IDENTITY CASCADE;',
    );
    console.log('✅ Cleared existing data');

    const hashed = await bcrypt.hash('password123', 10);

    // -- Users -----------------------------------------------------------
    const userRepo = AppDataSource.getRepository(User);
    const adminUser = await userRepo.save(
      userRepo.create({
        displayName: 'Admin VideoHub',
        email: 'admin@videohub.com',
        password: hashed,
        role: 'admin',
      }),
    );
    const student1 = await userRepo.save(
      userRepo.create({
        displayName: 'Nguyễn Văn A',
        email: 'student1@videohub.com',
        password: hashed,
        role: 'student',
      }),
    );
    const student2 = await userRepo.save(
      userRepo.create({
        displayName: 'Trần Thị B',
        email: 'student2@videohub.com',
        password: hashed,
        role: 'student',
      }),
    );
    const student3 = await userRepo.save(
      userRepo.create({
        displayName: 'Tanaka Yuki',
        email: 'student3@videohub.com',
        password: hashed,
        role: 'student',
      }),
    );
    console.log(`✅ Created 4 users`);

    // -- Categories ------------------------------------------------------
    const categoryRepo = AppDataSource.getRepository(Category);
    const catLanguage = await categoryRepo.save(
      categoryRepo.create({
        nameVi: 'Ngôn ngữ',
        nameJa: '語学',
        color: 'blue',
        emoji: '🗣️',
        descriptionVi: 'Khóa học ngôn ngữ',
      }),
    );
    const catProgramming = await categoryRepo.save(
      categoryRepo.create({
        nameVi: 'Lập trình',
        nameJa: 'プログラミング',
        color: 'green',
        emoji: '💻',
        descriptionVi: 'Khóa học lập trình',
      }),
    );
    const catFrontend = await categoryRepo.save(
      categoryRepo.create({
        nameVi: 'Frontend',
        nameJa: 'フロントエンド',
        color: 'purple',
        emoji: '🎨',
      }),
    );
    const catBeginner = await categoryRepo.save(
      categoryRepo.create({
        nameVi: 'Cơ bản',
        nameJa: '基礎',
        color: 'yellow',
        emoji: '🌱',
      }),
    );
    console.log(`✅ Created 4 categories`);

    // -- Courses ---------------------------------------------------------
    const courseRepo = AppDataSource.getRepository(Course);
    const course1 = await courseRepo.save(
      courseRepo.create({
        titleVi: 'Tiếng Nhật N5 - Cơ bản',
        titleJa: '日本語N5 - 基礎',
        descriptionVi:
          '## Khóa học Tiếng Nhật N5\n\nDành cho người mới bắt đầu. Học **bảng chữ cái**, từ vựng, ngữ pháp cơ bản.',
        descriptionJa: '日本語N5レベルの基礎コース。',
        imageUrl: 'https://placehold.co/600x400/1A73E8/FFFFFF?text=N5',
        videoCount: 0,
        adminId: adminUser.id,
      }),
    );
    const course2 = await courseRepo.save(
      courseRepo.create({
        titleVi: 'React 19 - Toàn diện',
        titleJa: 'React 19 完全ガイド',
        descriptionVi:
          '## Khóa học React 19\n\nHọc React Hooks, Server Components, Suspense và các kỹ thuật hiện đại.',
        imageUrl: 'https://placehold.co/600x400/49A3F1/FFFFFF?text=React',
        videoCount: 0,
        adminId: adminUser.id,
      }),
    );
    const course3 = await courseRepo.save(
      courseRepo.create({
        titleVi: 'TypeScript Master Class',
        descriptionVi:
          'Master TypeScript với generic, utility types, decorators và more.',
        imageUrl: 'https://placehold.co/600x400/4CAF50/FFFFFF?text=TS',
        videoCount: 0,
        adminId: adminUser.id,
      }),
    );
    console.log(`✅ Created 3 courses`);

    // Attach categories to courses (many-to-many)
    course1.categories = [catLanguage, catBeginner];
    course2.categories = [catProgramming, catFrontend];
    course3.categories = [catProgramming];
    await courseRepo.save([course1, course2, course3]);
    console.log(`✅ Linked categories to courses`);

    // -- Sessions --------------------------------------------------------
    const sessionRepo = AppDataSource.getRepository(Session);
    const c1s1 = await sessionRepo.save(
      sessionRepo.create({
        courseId: course1.id,
        title: 'Phần 1: Bảng chữ cái',
        orderIndex: 0,
        videoCount: 0,
      }),
    );
    const c1s2 = await sessionRepo.save(
      sessionRepo.create({
        courseId: course1.id,
        title: 'Phần 2: Từ vựng cơ bản',
        orderIndex: 1,
        videoCount: 0,
      }),
    );
    const c2s1 = await sessionRepo.save(
      sessionRepo.create({
        courseId: course2.id,
        title: 'Phần 1: Giới thiệu React',
        orderIndex: 0,
        videoCount: 0,
      }),
    );
    const c2s2 = await sessionRepo.save(
      sessionRepo.create({
        courseId: course2.id,
        title: 'Phần 2: Hooks',
        orderIndex: 1,
        videoCount: 0,
      }),
    );
    const c3s1 = await sessionRepo.save(
      sessionRepo.create({
        courseId: course3.id,
        title: 'Phần 1: TypeScript Basics',
        orderIndex: 0,
        videoCount: 0,
      }),
    );
    console.log(`✅ Created 5 sessions`);

    // -- Lessons ---------------------------------------------------------
    const lessonRepo = AppDataSource.getRepository(Lesson);
    const lessonsData = [
      {
        courseId: course1.id,
        sessionId: c1s1.id,
        title: 'Hiragana - Phần 1',
        type: 'video' as const,
        videoUrl: 'https://www.w3schools.com/html/mov_bbb.mp4',
        orderIndex: 0,
        adminId: adminUser.id,
      },
      {
        courseId: course1.id,
        sessionId: c1s1.id,
        title: 'Hiragana - Lý thuyết',
        type: 'text' as const,
        content:
          '# Hiragana\n\nHiragana (ひらがな) là bộ chữ mềm trong tiếng Nhật.\n\n- あ (a)\n- い (i)\n- う (u)\n- え (e)\n- お (o)',
        orderIndex: 1,
        adminId: adminUser.id,
      },
      {
        courseId: course1.id,
        sessionId: c1s2.id,
        title: 'Quiz từ vựng cơ bản',
        type: 'quiz' as const,
        quizData: JSON.stringify({
          questions: [
            {
              question: 'こんにちは nghĩa là gì?',
              answers: ['Xin chào', 'Tạm biệt', 'Cảm ơn', 'Xin lỗi'],
              correctIndex: 0,
            },
          ],
        }),
        orderIndex: 0,
        adminId: adminUser.id,
      },
      {
        courseId: course2.id,
        sessionId: c2s1.id,
        title: 'React là gì?',
        type: 'video' as const,
        videoUrl: 'https://www.w3schools.com/html/mov_bbb.mp4',
        orderIndex: 0,
        adminId: adminUser.id,
      },
      {
        courseId: course2.id,
        sessionId: c2s1.id,
        title: 'JSX cơ bản',
        type: 'text' as const,
        content:
          '# JSX\n\nJSX là cú pháp mở rộng cho JavaScript, cho phép viết HTML trong JS.\n\n```jsx\nconst el = <h1>Hello</h1>;\n```',
        orderIndex: 1,
        adminId: adminUser.id,
      },
      {
        courseId: course2.id,
        sessionId: c2s2.id,
        title: 'useState Hook',
        type: 'text' as const,
        content:
          '# useState\n\n```jsx\nconst [count, setCount] = useState(0);\n```',
        orderIndex: 0,
        adminId: adminUser.id,
      },
      {
        courseId: course2.id,
        sessionId: c2s2.id,
        title: 'useEffect Hook',
        type: 'video' as const,
        videoUrl: 'https://www.w3schools.com/html/mov_bbb.mp4',
        orderIndex: 1,
        adminId: adminUser.id,
      },
      {
        courseId: course3.id,
        sessionId: c3s1.id,
        title: 'Primitive Types',
        type: 'text' as const,
        content:
          '# Primitive Types\n\n- string\n- number\n- boolean\n- null\n- undefined',
        orderIndex: 0,
        adminId: adminUser.id,
      },
      {
        courseId: course3.id,
        sessionId: c3s1.id,
        title: 'Generic Quiz',
        type: 'quiz' as const,
        quizData: JSON.stringify({
          questions: [
            {
              question: 'Generic trong TypeScript dùng để làm gì?',
              answers: [
                'Tạo class',
                'Reuse component với nhiều type',
                'Compile code',
                'Tạo enum',
              ],
              correctIndex: 1,
            },
          ],
        }),
        orderIndex: 1,
        adminId: adminUser.id,
      },
    ];

    for (const data of lessonsData) {
      await lessonRepo.save(lessonRepo.create(data));
    }

    // Update videoCount on courses and sessions
    await courseRepo.update(course1.id, { videoCount: 3 });
    await courseRepo.update(course2.id, { videoCount: 4 });
    await courseRepo.update(course3.id, { videoCount: 2 });
    await sessionRepo.update(c1s1.id, { videoCount: 2 });
    await sessionRepo.update(c1s2.id, { videoCount: 1 });
    await sessionRepo.update(c2s1.id, { videoCount: 2 });
    await sessionRepo.update(c2s2.id, { videoCount: 2 });
    await sessionRepo.update(c3s1.id, { videoCount: 2 });
    console.log(`✅ Created ${lessonsData.length} lessons`);

    // -- Enrollments -----------------------------------------------------
    const enrollRepo = AppDataSource.getRepository(Enrollment);
    await enrollRepo.save([
      enrollRepo.create({ userId: student1.id, courseId: course1.id, status: 'active' }),
      enrollRepo.create({ userId: student1.id, courseId: course2.id, status: 'active' }),
      enrollRepo.create({ userId: student2.id, courseId: course2.id, status: 'active' }),
      enrollRepo.create({ userId: student3.id, courseId: course1.id, status: 'active' }),
      enrollRepo.create({ userId: student3.id, courseId: course3.id, status: 'active' }),
    ]);
    console.log(`✅ Created 5 enrollments`);

    // -- Progress (sample) -----------------------------------------------
    const allLessons = await lessonRepo.find();
    const progressRepo = AppDataSource.getRepository(Progress);
    const c1FirstLesson = allLessons.find((l) => l.courseId === course1.id);
    if (c1FirstLesson) {
      await progressRepo.save(
        progressRepo.create({
          userId: student1.id,
          courseId: course1.id,
          lessonId: c1FirstLesson.id,
          completed: true,
        }),
      );
    }

    console.log('\n✅ Database seeding completed successfully!');
    console.log('\n📋 Test accounts (password: password123):');
    console.log('   - admin@videohub.com (admin)');
    console.log('   - student1@videohub.com (student) → 2 courses');
    console.log('   - student2@videohub.com (student) → 1 course');
    console.log('   - student3@videohub.com (student) → 2 courses');
  } catch (error) {
    console.error('❌ Error seeding database:', error);
    process.exit(1);
  } finally {
    await AppDataSource.destroy();
  }
}

seedDatabase();