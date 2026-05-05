# VideoHub - Architecture Document

**Project:** VideoHub - Online Learning Platform (LMS)  
**Version:** 1.0.0  
**Stack:** Next.js 15 + NestJS 11 + MySQL 8.0  
**Design Reference:** `BasicDesign/BasicDesign.md`

---

## Table of Contents

1. [System Architecture Diagram](#1-system-architecture-diagram)
2. [Technology Stack](#2-technology-stack)
3. [Frontend Structure](#3-frontend-structure)
4. [Backend Structure](#4-backend-structure)
5. [Database Schema](#5-database-schema)
6. [Authentication Flow](#6-authentication-flow)
7. [File Management](#7-file-management)
8. [API Endpoints Reference](#8-api-endpoints-reference)
9. [Design System](#9-design-system)
10. [Development Environment](#10-development-environment)
11. [Seed Database](#11-seed-database)
12. [Screen Implementation Summary](#12-screen-implementation-summary-phase-1)

---

## 1. System Architecture Diagram

```mermaid
graph TB
    subgraph Client["Frontend (Port 3001)"]
        Next["Next.js 15 App Router"]
        MUI["Material-UI v7 + Tailwind v4"]
        RQ["TanStack Query v5"]
        Axios["Axios HTTP Client"]
    end

    subgraph Server["Backend (Port 3000)"]
        NestJS["NestJS 11"]
        JWT["JWT Auth Guard"]
        TypeORM["TypeORM 0.3"]
        Multer["Multer File Upload"]
    end

    subgraph Data["Data Layer"]
        MySQL[("MySQL 8.0\nPort 3306\nvideohub_db")]
        Files["Local File Storage\n./uploads/"]
    end

    Next --> Axios
    Axios -->|"REST API\nBearer Token"| NestJS
    NestJS --> JWT
    NestJS --> TypeORM
    NestJS --> Multer
    TypeORM --> MySQL
    Multer --> Files
    NestJS -->|"Static /uploads"| Client
```

### Request Flow

```
Browser
  |
  |-- GET /courses ------------> NestJS CoursesController
  |                                  |-- CoursesService.findAll()
  |                                  |-- TypeORM: SELECT * FROM courses
  |                                  |-- MySQL 8.0
  |<-- Course[] --------------------|
  |
  |-- POST /files/course-image --> FilesController
  |   (multipart/form-data)         |-- Multer diskStorage
  |                                  |-- Saved to ./uploads/course-images/
  |<-- { url: "/uploads/..." } -----|
```

---

## 2. Technology Stack

### 2.1 Frontend Dependencies

| Package | Version | Purpose |
|---------|---------|---------|
| `next` | 15.4.5 | App framework, App Router |
| `react` | 19.1.0 | UI rendering |
| `@mui/material` | ^7.2.0 | Component library (buttons, tables, modals) |
| `@mui/icons-material` | ^7.2.0 | Icon set |
| `@emotion/react` | ^11.14.0 | MUI styling engine |
| `@emotion/styled` | ^11.14.1 | MUI styled components |
| `tailwindcss` | ^4 | Utility CSS classes |
| `@tailwindcss/postcss` | ^4 | PostCSS plugin for Tailwind v4 |
| `@tanstack/react-query` | ^5.84.1 | Server state, cache, mutations |
| `@tanstack/react-query-devtools` | ^5.84.1 | Dev tools |
| `axios` | ^1.11.0 | HTTP client |
| `next-auth` | ^4.24.11 | Session/token management |
| `react-hook-form` | ^7.61.1 | Form state management |
| `@hookform/resolvers` | ^5.2.1 | Zod integration |
| `zod` | ^4.0.14 | Schema validation |

### 2.2 Backend Dependencies

| Package | Version | Purpose |
|---------|---------|---------|
| `@nestjs/common` | ^11.0.1 | NestJS core decorators |
| `@nestjs/core` | ^11.0.1 | NestJS runtime |
| `@nestjs/platform-express` | ^11.0.1 | Express adapter |
| `@nestjs/typeorm` | ^11.0.0 | TypeORM integration |
| `@nestjs/jwt` | - | JWT token sign/verify |
| `@nestjs/passport` | - | Auth strategy integration |
| `typeorm` | ^0.3.25 | ORM for MySQL |
| `mysql2` | ^3.6.0 | MySQL driver |
| `bcrypt` | ^5.1.0 | Password hashing |
| `exceljs` | ^4.4.0 | CSV/Excel export |
| `reflect-metadata` | ^0.2.2 | TypeScript decorators |
| `rxjs` | ^7.8.1 | NestJS reactive streams |

> **CRITICAL:** Do NOT install any library not listed above.

---

## 3. Frontend Structure

### 3.1 Directory Layout

```
frontend/
src/
  app/
    layout.tsx              # Root: QueryClientProvider + ThemeProvider
    globals.css             # Tailwind v4 import + Argon custom styles
    page.tsx                # S-01: Landing Page (public course list)
    login/page.tsx          # S-02: Login Page
    register/page.tsx       # S-03: Register Page
    home/page.tsx           # S-04: Home Page (enrolled courses)
    detail/[courseId]/
      page.tsx              # S-05: Course Detail + Lesson Viewer
    admin/
      page.tsx              # S-06: Admin Dashboard (tabs: courses / users)
  components/
    ui/                     # Generic reusable "dumb" components
      Navbar.tsx
      CourseCard.tsx
      ConfirmDialog.tsx
      LoadingSpinner.tsx
      ProgressBar.tsx
    features/               # Feature-specific "smart" components
      admin/
        VideoManager.tsx    # Session tree + lesson list panel
        SessionTreeNode.tsx # Recursive N-level session tree node
        CourseList.tsx      # S-06-A: Course CRUD grid
        UserManagement.tsx  # S-06-B: User + enrollment management
      lessons/
        LessonModal.tsx          # M-02: Create/Edit lesson modal
        CustomLessonBuilder.tsx  # Custom block editor
        CustomLessonRenderer.tsx # Custom block viewer with TTS
      courses/
        CourseModal.tsx     # M-01: Create/Edit course modal
        ContactModal.tsx    # M-06: Contact admin for enrollment
  hooks/                   # TanStack Query custom hooks
    useCourses.ts
    useSessions.ts
    useLessons.ts
    useProgress.ts
    useEnrollments.ts
    useUsers.ts
  lib/
    api.ts                 # Axios instance + all API call functions
  locales/
    en.ts
    vi.ts
    ja.ts
  middleware.ts            # Route protection + role-based redirects
  types/
    index.ts               # All TypeScript interfaces
tailwind.config.ts
postcss.config.mjs
```

### 3.2 Root Layout Setup

```typescript
// app/layout.tsx
'use client';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ThemeProvider, createTheme } from '@mui/material/styles';
import CssBaseline from '@mui/material/CssBaseline';
import './globals.css';

const queryClient = new QueryClient({
  defaultOptions: { queries: { staleTime: 1000 * 60 * 5, retry: 1 } },
});

const theme = createTheme({
  palette: {
    primary: { main: '#1A73E8', light: '#49A3F1' },
    success: { main: '#4CAF50' },
    warning: { main: '#FB8C00' },
    error: { main: '#F44336' },
  },
});

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="vi">
      <body>
        <QueryClientProvider client={queryClient}>
          <ThemeProvider theme={theme}>
            <CssBaseline />
            {children}
          </ThemeProvider>
        </QueryClientProvider>
      </body>
    </html>
  );
}
```

### 3.3 Tailwind CSS v4 Configuration

```css
/* globals.css - ONLY this import for Tailwind v4 */
@import "tailwindcss";

/* Argon Dashboard custom styles (standard CSS, NOT @apply) */
.argon-card {
  background: white;
  border-radius: 0.75rem;
  box-shadow: 0rem 0.25rem 0.375rem -0.0625rem rgba(0,0,0,0.1),
              0rem 0.125rem 0.25rem -0.0625rem rgba(0,0,0,0.06);
}

.argon-button-gradient {
  background: linear-gradient(135deg, #49A3F1 0%, #1A73E8 100%);
  color: white !important;
  border: none;
  font-weight: 500;
  padding: 8px 16px;
  border-radius: 0.5rem;
  transition: all 0.2s ease;
  cursor: pointer;
}

.argon-button-gradient:hover {
  box-shadow: 0 4px 12px rgba(26,115,232,0.4);
  transform: translateY(-1px);
}

.argon-sidebar {
  background: linear-gradient(195deg, #42424a 0%, #191919 100%);
  min-height: 100vh;
  width: 260px;
}
```

```typescript
// tailwind.config.ts
import type { Config } from 'tailwindcss';

const config: Config = {
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        'argon-blue': '#1A73E8',
        'argon-blue-light': '#49A3F1',
        'background-gray': '#F8F9FA',
      },
    },
  },
};
export default config;
```

```javascript
// postcss.config.mjs - DO NOT CHANGE
const config = { plugins: ["@tailwindcss/postcss"] };
export default config;
```

### 3.4 Route Protection (Middleware)

```typescript
// src/middleware.ts
import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

const PUBLIC_ROUTES = ['/', '/login', '/register'];
const DETAIL_ROUTE = /^\/detail\//;

export function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;
  const token = req.cookies.get('auth_token')?.value;

  if (PUBLIC_ROUTES.includes(pathname) || DETAIL_ROUTE.test(pathname)) {
    if (token && (pathname === '/login' || pathname === '/register')) {
      return NextResponse.redirect(new URL('/home', req.url));
    }
    return NextResponse.next();
  }

  if (!token) {
    return NextResponse.redirect(new URL('/login', req.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/', '/login', '/register', '/home', '/admin/:path*', '/detail/:path*'],
};
```

### 3.5 API Client (lib/api.ts)

```typescript
import axios from 'axios';
import type { Course, Session, Lesson, Enrollment, Progress, User,
  CreateCourseDto, CreateSessionDto, UpdateSessionDto,
  CreateLessonDto, CreateUserDto } from '../types';

const API_BASE = 'http://localhost:3000';

export const apiClient = axios.create({ baseURL: API_BASE });

apiClient.interceptors.request.use((config) => {
  const token = localStorage.getItem('auth_token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// Auth
export const login = (data: { username: string; password: string }) =>
  apiClient.post('/auth/login', data).then(r => r.data);
export const register = (data: { username: string; email: string; password: string; displayName: string }) =>
  apiClient.post('/auth/register', data).then(r => r.data);

// Courses
export const getCourses = () => apiClient.get<Course[]>('/courses').then(r => r.data);
export const getCourse = (id: number) => apiClient.get<Course>(`/courses/${id}`).then(r => r.data);
export const createCourse = (dto: CreateCourseDto) => apiClient.post<Course>('/courses', dto).then(r => r.data);
export const updateCourse = (id: number, dto: Partial<CreateCourseDto>) =>
  apiClient.put<Course>(`/courses/${id}`, dto).then(r => r.data);
export const deleteCourse = (id: number) => apiClient.delete(`/courses/${id}`).then(r => r.data);

// Sessions
export const getSessions = (courseId: number) =>
  apiClient.get<Session[]>(`/sessions?courseId=${courseId}`).then(r => r.data);
export const createSession = (dto: CreateSessionDto) =>
  apiClient.post<Session>('/sessions', dto).then(r => r.data);
export const updateSession = (id: number, dto: UpdateSessionDto) =>
  apiClient.put<Session>(`/sessions/${id}`, dto).then(r => r.data);
export const deleteSession = (id: number) => apiClient.delete(`/sessions/${id}`).then(r => r.data);

// Lessons
export const getLessons = (sessionId: number) =>
  apiClient.get<Lesson[]>(`/lessons?sessionId=${sessionId}`).then(r => r.data);
export const getLessonsByCourse = (courseId: number) =>
  apiClient.get<Lesson[]>(`/lessons?courseId=${courseId}`).then(r => r.data);
export const createLesson = (dto: CreateLessonDto) =>
  apiClient.post<Lesson>('/lessons', dto).then(r => r.data);
export const updateLesson = (id: number, dto: Partial<CreateLessonDto>) =>
  apiClient.put<Lesson>(`/lessons/${id}`, dto).then(r => r.data);
export const deleteLesson = (id: number) => apiClient.delete(`/lessons/${id}`).then(r => r.data);

// Enrollments
export const getEnrollments = (userId: number) =>
  apiClient.get<Enrollment[]>(`/enrollments?userId=${userId}`).then(r => r.data);
export const enroll = (dto: { userId: number; courseId: number }) =>
  apiClient.post<Enrollment>('/enrollments', dto).then(r => r.data);
export const unenroll = (id: number) => apiClient.delete(`/enrollments/${id}`).then(r => r.data);

// Progress
export const getProgress = (userId: number, courseId: number) =>
  apiClient.get<Progress[]>(`/progress?userId=${userId}&courseId=${courseId}`).then(r => r.data);
export const toggleProgress = (dto: { lessonId: number; courseId: number }) =>
  apiClient.post<Progress>('/progress/toggle', dto).then(r => r.data);

// Users (Admin)
export const getUsers = () => apiClient.get<User[]>('/users').then(r => r.data);
export const createUser = (dto: CreateUserDto) => apiClient.post<User>('/users', dto).then(r => r.data);
export const deleteUser = (id: number) => apiClient.delete(`/users/${id}`).then(r => r.data);

// File uploads
export const uploadCourseImage = (file: File) => {
  const fd = new FormData(); fd.append('file', file);
  return apiClient.post<{ url: string }>('/files/course-image', fd,
    { headers: { 'Content-Type': 'multipart/form-data' } }).then(r => r.data);
};
export const uploadLessonVideo = (file: File) => {
  const fd = new FormData(); fd.append('file', file);
  return apiClient.post<{ url: string }>('/files/lesson-video', fd,
    { headers: { 'Content-Type': 'multipart/form-data' } }).then(r => r.data);
};
export const uploadLessonAudio = (file: File) => {
  const fd = new FormData(); fd.append('file', file);
  return apiClient.post<{ url: string }>('/files/lesson-audio', fd,
    { headers: { 'Content-Type': 'multipart/form-data' } }).then(r => r.data);
};
export const uploadLessonImage = (file: File) => {
  const fd = new FormData(); fd.append('file', file);
  return apiClient.post<{ url: string }>('/files/lesson-image', fd,
    { headers: { 'Content-Type': 'multipart/form-data' } }).then(r => r.data);
};
```
### 3.6 TypeScript Types (types/index.ts)

```typescript
export type UserRole = 'admin' | 'student';
export type LessonType = 'video' | 'audio' | 'text' | 'quiz' | 'custom';
export type EnrollmentStatus = 'active' | 'completed' | 'pending';

export interface User {
  id: number; username: string; email: string;
  displayName: string; role: UserRole; createdAt: string;
}

export interface Course {
  id: number; titleVi: string; titleJa?: string;
  descriptionVi?: string; descriptionJa?: string;
  imageUrl?: string; videoCount: number;
  createdAt: string; updatedAt: string;
}

export interface Session {
  id: number; courseId: number; parentId?: number | null;
  title: string; orderIndex: number; videoCount: number; createdAt: string;
}

export interface Lesson {
  id: number; sessionId: number; courseId: number;
  title: string; type: LessonType;
  content?: string; videoUrl?: string; audioUrl?: string;
  blockData?: LessonBlock; orderIndex: number;
  createdAt: string; updatedAt: string;
}

export interface Enrollment {
  id: number; userId: number; courseId: number;
  status: EnrollmentStatus; enrolledAt: string;
  user?: User; course?: Course;
}

export interface Progress {
  id: number; userId: number; lessonId: number;
  courseId: number; completed: boolean; updatedAt: string;
}

// Custom Lesson Block Types
export interface LessonBlock {
  id: string; description?: string;
  videos?: BlockVideo[]; audios?: BlockAudio[];
  images?: BlockImage[]; quizzes?: BlockQuiz[];
  vocabularyGroups?: BlockVocabularyGroup[];
  grammars?: BlockGrammar[]; grammarTitle?: string;
  // Legacy migration fields
  vocabularies?: BlockVocabulary[]; vocabularyListTitle?: string;
}

export interface BlockVideo { id: string; url: string; name: string; }
export interface BlockAudio { id: string; url: string; name: string; }
export interface BlockImage { id: string; url: string; caption?: string; isSpoiler: boolean; }

export interface BlockQuiz {
  id: string; question: string; answers: string[];
  correctIndex: number; explanation?: string;
}

export interface BlockVocabulary {
  id: string; word: string; ipa: string;
  meaningVi: string; meaningJa: string; note?: string;
}

export interface BlockVocabularyGroup {
  id: string; title: string; vocabularies: BlockVocabulary[];
}

export interface BlockGrammar {
  id: string; usage: string;
  explanationVi: string; explanationJa: string; example: string;
}

// DTOs
export interface CreateCourseDto {
  titleVi: string; titleJa?: string;
  descriptionVi?: string; descriptionJa?: string; imageUrl?: string;
}
export interface CreateSessionDto {
  courseId: number; title: string; orderIndex: number; parentId?: number | null;
}
export interface UpdateSessionDto { title?: string; orderIndex?: number; }
export interface CreateLessonDto {
  sessionId: number; courseId: number; title: string; type: LessonType;
  content?: string; videoUrl?: string; audioUrl?: string;
  blockData?: LessonBlock; orderIndex?: number;
}
export interface CreateUserDto {
  username: string; email: string; password: string; displayName: string;
}
```

---

## 4. Backend Structure

### 4.1 Directory Layout

```
backend/src/
  app.module.ts             # Root module: TypeORM + all feature modules
  main.ts                   # Bootstrap: port 3000, CORS, static assets
  auth/
    auth.module.ts
    auth.controller.ts      # POST /auth/login, /auth/register
    auth.service.ts         # bcrypt compare, JWT sign
    jwt.strategy.ts         # Passport JWT strategy
    jwt-auth.guard.ts       # JwtAuthGuard
    roles.guard.ts          # RolesGuard: checks req.user.role
    roles.decorator.ts      # @Roles('admin') decorator
    dto/
      login.dto.ts
      register.dto.ts
  users/
    users.module.ts
    users.controller.ts     # GET /users, POST /users, DELETE /users/:id
    users.service.ts
    user.entity.ts
    dto/create-user.dto.ts
  courses/
    courses.module.ts
    courses.controller.ts   # CRUD /courses (GET public, others Admin)
    courses.service.ts
    course.entity.ts
    dto/
      create-course.dto.ts
      update-course.dto.ts
  sessions/
    sessions.module.ts
    sessions.controller.ts  # GET /sessions?courseId=, CRUD
    sessions.service.ts     # findByCourse(), cascade delete (recursive children)
    session.entity.ts       # parentId: self-referencing
    dto/
      create-session.dto.ts
      update-session.dto.ts
  lessons/
    lessons.module.ts
    lessons.controller.ts   # GET /lessons?sessionId= or ?courseId=, CRUD
    lessons.service.ts
    lesson.entity.ts        # blockData: JSON column
    dto/
      create-lesson.dto.ts
      update-lesson.dto.ts
  enrollments/
    enrollments.module.ts
    enrollments.controller.ts
    enrollments.service.ts
    enrollment.entity.ts
  progress/
    progress.module.ts
    progress.controller.ts  # GET /progress?userId=&courseId=, POST /toggle
    progress.service.ts     # toggle(): upsert or delete
    progress.entity.ts
  files/
    files.module.ts
    files.controller.ts     # POST endpoints for each upload type
  seed-database.ts          # Database seeding script
uploads/                    # Static file storage (git-ignored)
  course-images/
  lesson-videos/
  lesson-audios/
  lesson-images/
```

### 4.2 Main Bootstrap

```typescript
// main.ts
import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import { NestExpressApplication } from '@nestjs/platform-express';
import { AppModule } from './app.module';
import { join } from 'path';

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule);
  app.enableCors({ origin: 'http://localhost:3001', credentials: true });
  app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }));
  app.useStaticAssets(join(__dirname, '..', 'uploads'), { prefix: '/uploads' });
  await app.listen(3000);
}
bootstrap();
```

### 4.3 App Module (hardcoded DB config)

```typescript
// app.module.ts
TypeOrmModule.forRoot({
  type: 'mysql',
  host: 'localhost',
  port: 3306,
  username: 'root',
  password: 'root',
  database: 'videohub_db',
  autoLoadEntities: true,
  synchronize: true,   // Development only
  logging: false,
})
```

---

## 5. Database Schema

### 5.1 Entity Relationship Diagram

```mermaid
erDiagram
    users {
        int id PK
        varchar username UK
        varchar email UK
        varchar password_hash
        varchar display_name
        enum role
        datetime created_at
        datetime updated_at
    }
    courses {
        int id PK
        varchar title_vi
        varchar title_ja
        text description_vi
        text description_ja
        varchar image_url
        int video_count
        datetime created_at
        datetime updated_at
    }
    sessions {
        int id PK
        int course_id FK
        int parent_id FK
        varchar title
        int order_index
        datetime created_at
    }
    lessons {
        int id PK
        int session_id FK
        int course_id FK
        varchar title
        enum type
        text content
        varchar video_url
        varchar audio_url
        json block_data
        int order_index
        datetime created_at
        datetime updated_at
    }
    enrollments {
        int id PK
        int user_id FK
        int course_id FK
        enum status
        datetime enrolled_at
    }
    progress {
        int id PK
        int user_id FK
        int lesson_id FK
        int course_id FK
        boolean completed
        datetime updated_at
    }

    users ||--o{ enrollments : "enrolls"
    courses ||--o{ enrollments : "has"
    users ||--o{ progress : "tracks"
    lessons ||--o{ progress : "tracked by"
    courses ||--o{ sessions : "contains"
    sessions ||--o{ sessions : "parent of (N-level)"
    sessions ||--o{ lessons : "contains"
    courses ||--o{ lessons : "belongs to"
```

### 5.2 TypeORM Entities

#### user.entity.ts
```typescript
export enum UserRole { ADMIN = 'admin', STUDENT = 'student' }

@Entity('users')
export class User {
  @PrimaryGeneratedColumn() id: number;
  @Column({ unique: true, length: 100 }) username: string;
  @Column({ unique: true, length: 255 }) email: string;
  @Column({ name: 'password_hash', length: 255 }) password: string;
  @Column({ name: 'display_name', length: 100 }) displayName: string;
  @Column({ type: 'enum', enum: UserRole, default: UserRole.STUDENT }) role: UserRole;
  @CreateDateColumn({ name: 'created_at' }) createdAt: Date;
  @UpdateDateColumn({ name: 'updated_at' }) updatedAt: Date;
}
```

#### course.entity.ts
```typescript
@Entity('courses')
export class Course {
  @PrimaryGeneratedColumn() id: number;
  @Column({ name: 'title_vi', length: 255 }) titleVi: string;
  @Column({ name: 'title_ja', length: 255, nullable: true }) titleJa: string;
  @Column({ name: 'description_vi', type: 'text', nullable: true }) descriptionVi: string;
  @Column({ name: 'description_ja', type: 'text', nullable: true }) descriptionJa: string;
  @Column({ name: 'image_url', length: 500, nullable: true }) imageUrl: string;
  @Column({ name: 'video_count', default: 0 }) videoCount: number;
  @CreateDateColumn({ name: 'created_at' }) createdAt: Date;
  @UpdateDateColumn({ name: 'updated_at' }) updatedAt: Date;
}
```

#### session.entity.ts
```typescript
@Entity('sessions')
export class Session {
  @PrimaryGeneratedColumn() id: number;
  @Column({ name: 'course_id' }) courseId: number;
  @Column({ name: 'parent_id', nullable: true }) parentId: number | null;
  @Column({ length: 255 }) title: string;
  @Column({ name: 'order_index', default: 0 }) orderIndex: number;
  @CreateDateColumn({ name: 'created_at' }) createdAt: Date;
}
```

#### lesson.entity.ts
```typescript
export enum LessonType { VIDEO='video', AUDIO='audio', TEXT='text', QUIZ='quiz', CUSTOM='custom' }

@Entity('lessons')
export class Lesson {
  @PrimaryGeneratedColumn() id: number;
  @Column({ name: 'session_id' }) sessionId: number;
  @Column({ name: 'course_id' }) courseId: number;
  @Column({ length: 255 }) title: string;
  @Column({ type: 'enum', enum: LessonType }) type: LessonType;
  @Column({ type: 'text', nullable: true }) content: string;
  @Column({ name: 'video_url', length: 500, nullable: true }) videoUrl: string;
  @Column({ name: 'audio_url', length: 500, nullable: true }) audioUrl: string;
  @Column({ name: 'block_data', type: 'json', nullable: true }) blockData: object;
  @Column({ name: 'order_index', default: 0 }) orderIndex: number;
  @CreateDateColumn({ name: 'created_at' }) createdAt: Date;
  @UpdateDateColumn({ name: 'updated_at' }) updatedAt: Date;
}
```

#### enrollment.entity.ts
```typescript
export enum EnrollmentStatus { ACTIVE='active', COMPLETED='completed', PENDING='pending' }

@Entity('enrollments')
export class Enrollment {
  @PrimaryGeneratedColumn() id: number;
  @Column({ name: 'user_id' }) userId: number;
  @Column({ name: 'course_id' }) courseId: number;
  @Column({ type: 'enum', enum: EnrollmentStatus, default: EnrollmentStatus.ACTIVE }) status: EnrollmentStatus;
  @CreateDateColumn({ name: 'enrolled_at' }) enrolledAt: Date;
}
```

#### progress.entity.ts
```typescript
@Entity('progress')
export class Progress {
  @PrimaryGeneratedColumn() id: number;
  @Column({ name: 'user_id' }) userId: number;
  @Column({ name: 'lesson_id' }) lessonId: number;
  @Column({ name: 'course_id' }) courseId: number;
  @Column({ default: false }) completed: boolean;
  @UpdateDateColumn({ name: 'updated_at' }) updatedAt: Date;
}
```

---

## 6. Authentication Flow

### 6.1 Strategy

```
No SSO / External Auth - Username + Password only (Hackathon speed)

Login:
  POST /auth/login { username, password }
    -> bcrypt.compare(password, user.password_hash)
    -> JWT sign { sub: user.id, role, displayName } secret: 'videohub_jwt_secret_2025'
    -> return { access_token, user: { id, role, displayName, email } }

Client stores token:
  localStorage.setItem('auth_token', token)
  document.cookie = 'auth_token=...' (for middleware)

Protected routes:
  Authorization: Bearer <token>
    -> JwtAuthGuard -> JwtStrategy.validate()
    -> inject req.user = { id, role, displayName }
    -> RolesGuard checks @Roles('admin') if present
```

### 6.2 JWT Strategy

```typescript
// auth/jwt.strategy.ts
@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor() {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      secretOrKey: 'videohub_jwt_secret_2025',
    });
  }
  async validate(payload: { sub: number; role: string; displayName: string }) {
    return { id: payload.sub, role: payload.role, displayName: payload.displayName };
  }
}
```

### 6.3 Route Access Matrix

| Route | Guest | Student | Admin |
|-------|-------|---------|-------|
| `GET /` | YES | YES | YES |
| `GET /detail/:id` | YES (limited) | YES | YES |
| `/home` | NO -> /login | YES | YES |
| `/admin` | NO -> /login | NO -> /home | YES |
| `GET /courses` | YES | YES | YES |
| `POST /courses` | NO | NO | YES |
| `GET /enrollments` | NO | YES (own) | YES |
| `POST /progress/toggle` | NO | YES | YES |

---

## 7. File Management

### 7.1 Upload Configuration

```typescript
// files/files.controller.ts - pattern for each endpoint
const storageConfig = (folder: string) => diskStorage({
  destination: `./uploads/${folder}`,
  filename: (req, file, cb) => {
    cb(null, `${Date.now()}-${Math.round(Math.random()*1e9)}${extname(file.originalname)}`);
  },
});

@Post('course-image')
@UseInterceptors(FileInterceptor('file', {
  storage: storageConfig('course-images'),
  limits: { fileSize: 10 * 1024 * 1024 },         // 10MB
  fileFilter: (req, file, cb) => {
    if (!file.mimetype.startsWith('image/')) return cb(new Error('Images only'), false);
    cb(null, true);
  },
}))
uploadCourseImage(@UploadedFile() file: Express.Multer.File) {
  return { url: `/uploads/course-images/${file.filename}` };
}
```

| Upload Type | Endpoint | Max Size | Allowed MIME |
|------------|---------|---------|-------------|
| Course image | `POST /files/course-image` | 10MB | image/* |
| Lesson video | `POST /files/lesson-video` | 200MB | video/* |
| Lesson audio | `POST /files/lesson-audio` | 50MB | audio/* |
| Lesson image | `POST /files/lesson-image` | 10MB | image/* |

### 7.2 File Access URL Pattern

```
Stored at:  backend/uploads/course-images/1749001234-123456789.jpg
Served at:  http://localhost:3000/uploads/course-images/1749001234-123456789.jpg
Frontend:   <img src={`http://localhost:3000${course.imageUrl}`} />
```

---

## 8. API Endpoints Reference

### Authentication
| Method | Path | Auth | Body / Response |
|--------|------|------|----------------|
| POST | `/auth/login` | Public | `{username,password}` -> `{access_token, user}` |
| POST | `/auth/register` | Public | `{username,email,password,displayName}` -> `{access_token, user}` |

### Courses
| Method | Path | Auth | Notes |
|--------|------|------|-------|
| GET | `/courses` | Public | All courses |
| GET | `/courses/:id` | Public | Single course |
| POST | `/courses` | Admin | Create |
| PUT | `/courses/:id` | Admin | Update |
| DELETE | `/courses/:id` | Admin | Cascade sessions + lessons |

### Sessions
| Method | Path | Auth | Notes |
|--------|------|------|-------|
| GET | `/sessions?courseId=` | JWT | Flat array, build tree on frontend |
| POST | `/sessions` | Admin | `{courseId, title, orderIndex, parentId?}` |
| PUT | `/sessions/:id` | Admin | `{title?, orderIndex?}` |
| DELETE | `/sessions/:id` | Admin | Cascade delete all descendants recursively |

### Lessons
| Method | Path | Auth | Notes |
|--------|------|------|-------|
| GET | `/lessons?sessionId=` | JWT | Lessons in a session |
| GET | `/lessons?courseId=` | JWT | All lessons in course |
| POST | `/lessons` | Admin | Any lesson type |
| PUT | `/lessons/:id` | Admin | Update lesson |
| DELETE | `/lessons/:id` | Admin | Delete lesson |

### Enrollments
| Method | Path | Auth | Notes |
|--------|------|------|-------|
| GET | `/enrollments?userId=` | JWT | User's enrollments |
| GET | `/enrollments` | Admin | All enrollments |
| POST | `/enrollments` | Admin | `{userId, courseId}` |
| DELETE | `/enrollments/:id` | Admin | Remove enrollment |

### Progress
| Method | Path | Auth | Notes |
|--------|------|------|-------|
| GET | `/progress?userId=&courseId=` | JWT | Course progress |
| POST | `/progress/toggle` | JWT | `{lessonId, courseId}` toggle done/undone |

### Users (Admin Only)
| Method | Path | Auth | Notes |
|--------|------|------|-------|
| GET | `/users` | Admin | All users |
| POST | `/users` | Admin | Create student account |
| DELETE | `/users/:id` | Admin | Delete user |

### Files (Admin Only)
| Method | Path | Max Size |
|--------|------|---------|
| POST | `/files/course-image` | 10MB |
| POST | `/files/lesson-video` | 200MB |
| POST | `/files/lesson-audio` | 50MB |
| POST | `/files/lesson-image` | 10MB |

---

## 9. Design System

### 9.1 Argon Dashboard Color Palette

| Name | Hex | Tailwind | Usage |
|------|-----|---------|-------|
| Background | `#F8F9FA` | `bg-background-gray` | Page background |
| White | `#FFFFFF` | `bg-white` | Cards, tables |
| Primary Text | `#344767` | `text-gray-700` | Titles, main text |
| Secondary Text | `#7B809A` | `text-gray-500` | Descriptions, labels |
| Primary Blue | `#1A73E8` | `text-argon-blue` | Actions, links, gradient end |
| Focus Blue | `#49A3F1` | `text-argon-blue-light` | Gradient start |
| Success | `#4CAF50` | `text-green-500` | Success states |
| Warning | `#FB8C00` | `text-orange-500` | Warnings |
| Error | `#F44336` | `text-red-500` | Errors |
| Border | `#E9ECEF` | `border-gray-200` | Dividers |

> Use `gray` NOT `grey` in all Tailwind classes.

### 9.2 Layout Architecture

```
Desktop Layout (Admin S-06):
+---------------------+-------------------------------------------+
| argon-sidebar 260px |  Main Content (flex-1, bg-background-gray)|
| dark gradient bg    |  +---------------------------------------+ |
|                     |  | argon-card p-6 mb-4                   | |
| VIDEOHUB Logo       |  | [Page Header: title + action button]  | |
|                     |  +---------------------------------------+ |
| > Course Mgmt       |  +---------------------------------------+ |
| > Students          |  | argon-card                            | |
|                     |  | [Data Table / Content]                | |
| [User at bottom]    |  +---------------------------------------+ |
+---------------------+-------------------------------------------+

Page Header pattern (Box NOT Grid):
<Box className="flex justify-between items-center mb-4">
  <Typography variant="h5" className="text-gray-700 font-semibold">
    Course Management
  </Typography>
  <Button className="argon-button-gradient">Add Course</Button>
</Box>
```

### 9.3 Styling Rules

```tsx
// CORRECT
<Box className="argon-card p-6">
  <Box className="flex justify-between items-center">
    <Typography variant="h6" className="text-gray-700 font-semibold">Title</Typography>
    <Button className="argon-button-gradient text-white">Action</Button>
  </Box>
</Box>

// WRONG: Grid for simple layout, sx for Tailwind-able properties
<Grid container sx={{ backgroundColor: '#F8F9FA', padding: '24px' }}>
```

---

## 10. Development Environment

### 10.1 Docker Compose (MySQL 8.0 Only)

```yaml
# docker-compose.yml
version: '3.8'

services:
  mysql:
    image: mysql:8.0
    container_name: videohub_mysql
    restart: unless-stopped
    environment:
      MYSQL_ROOT_PASSWORD: root
      MYSQL_DATABASE: videohub_db
    ports:
      - "3306:3306"
    volumes:
      - mysql_data:/var/lib/mysql
    command: --default-authentication-plugin=mysql_native_password

volumes:
  mysql_data:
```

> Only MySQL service. No phpMyAdmin, no Redis, no other services.

### 10.2 Local Development Commands

```bash
# 1. Start MySQL
docker compose up -d

# 2. Backend (NestJS) - port 3000
cd backend
yarn install
yarn start:dev

# 3. Seed database
cd backend
npx ts-node src/seed-database.ts

# 4. Frontend (Next.js) - port 3001
cd frontend
yarn install
yarn dev
```

### 10.3 Port Summary

| Service | Port |
|---------|------|
| Next.js Frontend | 3001 |
| NestJS Backend | 3000 |
| MySQL | 3306 |

---

## 11. Seed Database

```typescript
// src/seed-database.ts
import 'reflect-metadata';
import { DataSource } from 'typeorm';
import * as bcrypt from 'bcrypt';
import { User, UserRole } from './users/user.entity';
import { Course } from './courses/course.entity';
import { Session } from './sessions/session.entity';
import { Lesson, LessonType } from './lessons/lesson.entity';
import { Enrollment, EnrollmentStatus } from './enrollments/enrollment.entity';

const AppDataSource = new DataSource({
  type: 'mysql',
  host: 'localhost',
  port: 3306,
  username: 'root',
  password: 'root',
  database: 'videohub_db',
  entities: [User, Course, Session, Lesson, Enrollment],
  synchronize: true,
  logging: false,
});

async function seedDatabase() {
  await AppDataSource.initialize();

  await AppDataSource.query('SET FOREIGN_KEY_CHECKS = 0;');
  await AppDataSource.getRepository(Enrollment).clear();
  await AppDataSource.getRepository(Lesson).clear();
  await AppDataSource.getRepository(Session).clear();
  await AppDataSource.getRepository(Course).clear();
  await AppDataSource.getRepository(User).clear();
  await AppDataSource.query('SET FOREIGN_KEY_CHECKS = 1;');

  const hashedPassword = await bcrypt.hash('password123', 10);
  const userRepo = AppDataSource.getRepository(User);

  const admin = await userRepo.save(userRepo.create({
    username: 'admin', email: 'admin@videohub.com',
    password: hashedPassword, displayName: 'Administrator', role: UserRole.ADMIN,
  }));
  const student1 = await userRepo.save(userRepo.create({
    username: 'student1', email: 'student1@example.com',
    password: hashedPassword, displayName: 'Nguyen Van A', role: UserRole.STUDENT,
  }));
  const student2 = await userRepo.save(userRepo.create({
    username: 'student2', email: 'student2@example.com',
    password: hashedPassword, displayName: 'Tran Thi B', role: UserRole.STUDENT,
  }));

  const courseRepo = AppDataSource.getRepository(Course);
  const course1 = await courseRepo.save(courseRepo.create({
    titleVi: 'Tieng Nhat Co Ban N5', titleJa: 'Japanese Basic N5',
    descriptionVi: 'Khoa hoc tieng Nhat co ban cho nguoi moi bat dau.',
    videoCount: 0,
  }));
  const course2 = await courseRepo.save(courseRepo.create({
    titleVi: 'Tieng Anh Giao Tiep', titleJa: 'English Conversation',
    descriptionVi: 'Nang cao ky nang giao tiep tieng Anh hang ngay.',
    videoCount: 0,
  }));

  const sessionRepo = AppDataSource.getRepository(Session);
  const ch1 = await sessionRepo.save(sessionRepo.create({
    courseId: course1.id, parentId: null, title: 'Chapter 1: Introduction', orderIndex: 1,
  }));
  const sec1_1 = await sessionRepo.save(sessionRepo.create({
    courseId: course1.id, parentId: ch1.id, title: 'Lesson 1: Hiragana', orderIndex: 1,
  }));
  const sec1_2 = await sessionRepo.save(sessionRepo.create({
    courseId: course1.id, parentId: ch1.id, title: 'Lesson 2: Katakana', orderIndex: 2,
  }));
  const ch2 = await sessionRepo.save(sessionRepo.create({
    courseId: course1.id, parentId: null, title: 'Chapter 2: Basic Vocabulary', orderIndex: 2,
  }));
  await sessionRepo.save(sessionRepo.create({
    courseId: course2.id, parentId: null, title: 'Unit 1: Greetings', orderIndex: 1,
  }));

  const lessonRepo = AppDataSource.getRepository(Lesson);
  await lessonRepo.save(lessonRepo.create({
    sessionId: sec1_1.id, courseId: course1.id,
    title: 'Video: Hiragana Introduction', type: LessonType.VIDEO, orderIndex: 1,
  }));
  await lessonRepo.save(lessonRepo.create({
    sessionId: sec1_1.id, courseId: course1.id,
    title: 'Practice: Write Hiragana', type: LessonType.TEXT,
    content: '# Hiragana Practice\n\nWrite the following characters:\n- a, i, u, e, o\n- ka, ki, ku, ke, ko',
    orderIndex: 2,
  }));
  await lessonRepo.save(lessonRepo.create({
    sessionId: sec1_2.id, courseId: course1.id,
    title: 'Video: Katakana Introduction', type: LessonType.VIDEO, orderIndex: 1,
  }));

  const enrollRepo = AppDataSource.getRepository(Enrollment);
  await enrollRepo.save(enrollRepo.create({ userId: student1.id, courseId: course1.id, status: EnrollmentStatus.ACTIVE }));
  await enrollRepo.save(enrollRepo.create({ userId: student2.id, courseId: course1.id, status: EnrollmentStatus.ACTIVE }));
  await enrollRepo.save(enrollRepo.create({ userId: student1.id, courseId: course2.id, status: EnrollmentStatus.ACTIVE }));

  await courseRepo.update(course1.id, { videoCount: 3 });

  console.log('Database seeding completed!');
  console.log('Accounts: admin/password123, student1/password123, student2/password123');
  await AppDataSource.destroy();
}

seedDatabase().catch(console.error);
```

---

## 12. Screen Implementation Summary (Phase 1)

| Screen ID | Route | Key Features |
|-----------|-------|-------------|
| S-01 | `/` | Course grid, enroll button, guest access |
| S-02 | `/login` | Username/password, role-based redirect (student->home, admin->admin) |
| S-03 | `/register` | Self-registration as student |
| S-04 | `/home` | Enrolled courses + progress bars (completedCount/videoCount) |
| S-05 | `/detail/[courseId]` | Session tree, lesson viewer: video/audio/text/quiz/custom |
| S-06 | `/admin` | Tab1: Course CRUD + VideoManager; Tab2: User + Enrollment management |

| Modal | Trigger | Purpose |
|-------|---------|---------|
| M-01 | S-06 > Add/Edit Course | Course CRUD (titleVi, titleJa, description, image upload) |
| M-02 | S-06 > Add/Edit Lesson | Lesson CRUD (all 5 types, LessonBuilder for custom) |
| M-03 | M-02 > Session selector | Session tree management |
| M-04 | S-06 > Delete button | Confirm delete course/lesson |
| M-05 | S-06-B > Create account | Admin creates student account |
| M-06 | S-01/S-05 > Enroll | Contact modal for non-enrolled guests |

### Key Component Responsibilities

| Component | Responsibility |
|-----------|---------------|
| `SessionTreeNode.tsx` | Recursive N-level tree; mutual exclusion (children OR lessons, not both); inline rename; move up/down within siblings |
| `VideoManager.tsx` | Uses `buildSessionTree()` from SessionTreeNode; 5 mutations: create/update/delete/swap session, delete lesson |
| `CustomLessonBuilder.tsx` | Block editor: vocab groups (bulk import), grammar, quiz, audio/image/video clips, clipboard copy/paste |
| `CustomLessonRenderer.tsx` | Block viewer: TTS via Web Speech API (ja-JP/en-US auto-detect), collapsible vocabulary, expandable images |
| `LessonModal.tsx` | Only leaf sessions (no children) in dropdown; breadcrumb path display |