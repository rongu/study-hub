# VideoHub - Hệ thống Quản lý Khóa học

Ứng dụng full-stack quản lý khóa học video, được phát triển cho cuộc thi hackathon.

## Tech Stack

- **Frontend**: Next.js 15 (App Router) + React 19 + Material-UI 7 + Tailwind CSS v4 + TanStack Query 5
- **Backend**: NestJS 11 + TypeORM + JWT Auth
- **Database**: PostgreSQL (port 5433)
- **Package manager**: yarn

## Yêu cầu

- Node.js 18+
- Yarn
- Docker Desktop (để chạy PostgreSQL)

## Khởi động nhanh

### 1. Khởi động PostgreSQL

```bash
docker-compose up -d
```

PostgreSQL sẽ chạy ở `localhost:5433` với:
- User: `postgres`
- Password: `postgres`
- Database: `videohub_db`

### 2. Backend (NestJS - port 3000)

```bash
cd backend
yarn install
yarn start:dev
```

Lần đầu chạy, TypeORM sẽ tự tạo các bảng (`synchronize: true`).

### 3. Seed dữ liệu mẫu

Mở terminal mới:

```bash
cd backend
npx ts-node src/seed-database.ts
```

### 4. Frontend (Next.js - port 3001)

Mở terminal mới:

```bash
cd frontend
yarn install
yarn dev
```

Truy cập: <http://localhost:3001>

## Tài khoản mẫu

Mật khẩu chung: `password123`

| Email | Vai trò |
|-------|---------|
| `admin@videohub.com` | Admin |
| `student1@videohub.com` | Học viên |
| `student2@videohub.com` | Học viên |
| `student3@videohub.com` | Học viên |

## Cấu trúc dự án

```
.
├── backend/              # NestJS API (port 3000)
│   ├── src/
│   │   ├── auth/         # Login, register, JWT strategy
│   │   ├── users/        # User mgmt (admin)
│   │   ├── courses/      # Course CRUD
│   │   ├── sessions/     # Session CRUD
│   │   ├── lessons/      # Lesson CRUD
│   │   ├── enrollments/  # Enrollment mgmt
│   │   ├── progress/     # Lesson progress tracking
│   │   ├── files/        # File upload (image/video/audio)
│   │   └── seed-database.ts
│   └── uploads/          # Uploaded files served at /uploads/*
├── frontend/             # Next.js (port 3001)
│   └── src/
│       ├── app/          # Pages (App Router)
│       ├── components/   # UI + feature components
│       ├── hooks/        # TanStack Query hooks
│       ├── lib/          # api.ts, auth.ts, theme.ts
│       ├── types/        # Shared TypeScript types
│       └── middleware.ts # Route protection
├── docs/
│   └── architecture.md
├── BasicDesign/
│   └── BasicDesign.md
└── docker-compose.yml
```

## Các trang chính

- `/` - Trang chủ (S-01): danh sách khóa học, modal liên hệ
- `/login` (S-02), `/register` (S-03)
- `/home` - Khóa học của tôi (S-04, yêu cầu đăng nhập)
- `/detail/:courseId` - Học bài (S-05)
- `/admin` - Bảng quản trị (S-06, chỉ Admin)
  - Tab Khóa học: CRUD khóa học, quản lý session & bài học
  - Tab Học viên: tạo tài khoản, ghi danh khóa học

## Ghi chú

- Cấu hình DB hardcode (host/user/pass) trong `backend/src/app.module.ts` và `seed-database.ts`.
- File upload lưu trong `backend/uploads/`, được serve tại `http://localhost:3000/uploads/*`.
- Frontend lưu JWT vào `localStorage` (cho axios) và cookies (cho Next.js middleware).