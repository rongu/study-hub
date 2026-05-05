# TÀI LIỆU YÊU CẦU CHI TIẾT — QUẢN LÝ KHOÁ HỌC, SESSION & BÀI HỌC
## (Course / Session / Lesson Management — Detailed Requirements)

**Dự án:** VideoHub
**Phiên bản:** 2.0.0 (SQL/REST Edition)
**Cập nhật:** 2026-05-01
**Phạm vi:** Trang Admin (`/admin`) — quản lý Course, Session, Lesson; Trang chi tiết khoá học (`/detail/:id`) cho học viên.

> **Thay đổi v2.0:** Toàn bộ tầng dữ liệu chuyển từ Firebase Firestore + Firebase Storage sang **MySQL 8 + TypeORM + REST API (NestJS)**. File upload dùng **multer disk storage** (thư mục cục bộ `backend/uploads/`). Tài liệu này là **single source of truth** cho UI/Logic/API hiện hành.

---

## MỤC LỤC

1. [Kiến trúc Dữ liệu](#1-kiến-trúc-dữ-liệu)
2. [Session Management — Cấu trúc Index Rõ ràng](#2-session-management)
3. [Lesson Types & Lesson CRUD](#3-lesson-types--lesson-crud)
4. [File Upload (multer)](#4-file-upload-multer)
5. [REST API Surface](#5-rest-api-surface)
6. [UI Admin — Trang Quản lý](#6-ui-admin)
7. [UI Học viên — CourseDetailPage](#7-ui-học-viên)
8. [Business Rules](#8-business-rules)

---

## 1. Kiến trúc Dữ liệu

### 1.1 Entity Relationship

```
Course (1) ──< Session (N) ──< Lesson (N)
   │                                │
   └────────────< Lesson (N) <──────┘   (lesson có cả courseId + sessionId — denormalized cho query nhanh)
```

### 1.2 Bảng `courses`

| Cột | Kiểu | Ghi chú |
|-----|------|---------|
| `id` | INT PK auto | |
| `titleVi` | VARCHAR(200) | Bắt buộc (canonical) |
| `titleJa` | VARCHAR(200) NULL | Tuỳ chọn |
| `descriptionVi`, `descriptionJa` | TEXT NULL | Markdown |
| `imageUrl` | VARCHAR(500) NULL | URL ảnh bìa (multer) |
| `videoCount` | INT default 0 | Tổng số lesson trong khoá; tăng/giảm khi CRUD lesson |
| `adminId` | INT FK users | Người tạo |
| `createdAt`, `updatedAt` | DATETIME | TypeORM auto |

### 1.3 Bảng `sessions`

| Cột | Kiểu | Ghi chú |
|-----|------|---------|
| `id` | INT PK auto | |
| `courseId` | INT FK CASCADE | |
| `title` | VARCHAR(200) | Tên chương |
| `orderIndex` | INT default 0 | **Khoá sắp xếp & hiển thị thứ tự (case index)**. Bắt đầu từ 0. |
| `videoCount` | INT default 0 | Số lesson trực tiếp; tăng/giảm khi CRUD lesson |
| `parentId` | INT NULL | **Reserved (Phase-2)**. Hiện tại flat structure: luôn `null`. |
| `createdAt` | DATETIME | |

### 1.4 Bảng `lessons`

| Cột | Kiểu | Ghi chú |
|-----|------|---------|
| `id` | INT PK auto | |
| `courseId`, `sessionId` | INT FK CASCADE | Cả hai cùng lưu để query phẳng |
| `title` | VARCHAR(300) | |
| `type` | ENUM('video','quiz','text','custom','audio') | |
| `videoUrl` | VARCHAR(500) NULL | URL multer (vd `http://localhost:3000/uploads/lesson-videos/{filename}`) |
| `storagePath` | VARCHAR(500) NULL | Đường dẫn tương đối để xoá file (vd `uploads/lesson-videos/{filename}`) |
| `audioUrl` | VARCHAR(500) NULL | URL audio (multer) |
| `content` | TEXT NULL | Markdown cho `text`; transcript kèm cho `audio` |
| `quizData` | TEXT NULL | Chuỗi JSON cho `quiz` |
| `blockData` | JSON NULL | **Reserved (Phase-2 LessonBuilder)** — Phase-1 không dùng |
| `orderIndex` | INT default 0 | Thứ tự bài trong session |
| `adminId` | INT FK users | |
| `createdAt` | DATETIME | |

---

## 2. Session Management

### 2.1 Cấu trúc Index Rõ ràng (Case Index)

**Yêu cầu cốt lõi:** Mỗi session trong một khoá học phải có **chỉ mục hiển thị 1-based rõ ràng** dựa trên `orderIndex` (0-based ở DB). UI luôn hiển thị nhãn `Session #N: <title>` để người dùng dễ tham chiếu.

| Vị trí UI | Nhãn hiển thị | Nguồn dữ liệu |
|-----------|---------------|---------------|
| Header session trong VideoManager | `Session #{idx+1}: {title}` | `orderIndex+1` sau khi sort tăng dần |
| Modal tạo session mới | `Tạo Session #{nextIndex}: ...` (preview prefix) | `sessions.length + 1` |
| Sidebar lộ trình (LessonSidebar) | `Session #{idx+1}: {title}` | `orderIndex+1` |
| Combobox chọn session trong LessonModal | `#{idx+1} — {title}` | `orderIndex+1` |

**Logic tính `nextIndex` khi tạo:**
```
nextOrderIndex = sessions.length    // 0-based, tự động vào cuối
nextDisplayIndex = sessions.length + 1   // 1-based, dùng cho UI
```

### 2.2 CRUD Sessions

| Thao tác | Endpoint | Body | Trả về |
|----------|----------|------|--------|
| Liệt kê | `GET /courses/:courseId/sessions` | – | `Session[]` (sort `orderIndex` ASC) |
| Tạo mới | `POST /courses/:courseId/sessions` (admin) | `{ title, orderIndex }` | `Session` |
| Đổi tên / sửa | `PATCH /courses/:courseId/sessions/:id` (admin) | `{ title?, orderIndex? }` | `Session` |
| Xoá | `DELETE /courses/:courseId/sessions/:id` (admin) | – | `{ success: true }` |

> **Cascade khi xoá:** Quan hệ TypeORM `onDelete: 'CASCADE'` từ `sessions` → `lessons` đảm bảo tất cả lesson trong session bị xoá cùng. **Lưu ý:** File trong `uploads/` không tự xoá theo (Phase-2 sẽ thêm hook `AfterRemove` để dọn file).

### 2.3 Move Up / Move Down (Sắp xếp lại Case Index)

| Thao tác | Hành vi |
|----------|---------|
| Move Up | Hoán đổi `orderIndex` của session hiện tại với session liền trước. Nút **disabled** khi `idx === 0`. |
| Move Down | Hoán đổi với session liền sau. **Disabled** khi `idx === sessions.length - 1`. |
| Cài đặt | Frontend gọi `PATCH /sessions/:a` và `PATCH /sessions/:b` với giá trị orderIndex hoán đổi (2 round-trip). |

> **Tại sao 2 PATCH thay vì 1 endpoint swap:** Giữ surface API tối thiểu cho hackathon; race condition giữa 2 admin sửa đồng thời được chấp nhận trong phạm vi cuộc thi.

### 2.4 SessionModal — Form Tạo Session

| Thành phần | Giá trị / Quy tắc |
|------------|-------------------|
| Tiêu đề modal | `Tạo Session #{nextDisplayIndex}` |
| Input `title` | Bắt buộc, `trim().length > 0`; `MaxLength=200` |
| Hidden field `orderIndex` | Tự động = `nextOrderIndex` (số session hiện có) |
| Helper text | "Session sẽ được thêm vào cuối danh sách (Case Index #{nextDisplayIndex})." |
| Submit | POST → invalidate query `['sessions', courseId]` → đóng modal |

### 2.5 SessionNode trong VideoManager (header session)

```
┌──────────────────────────────────────────────────────────┐
│ Session #{idx+1}: {title}      [▲] [▼] [✏️ rename] [🗑]  │
│ {videoCount} bài học                                     │
└──────────────────────────────────────────────────────────┘
```

| Phần tử | Trạng thái |
|---------|-----------|
| `[▲]` Move Up | disabled khi `idx === 0` |
| `[▼]` Move Down | disabled khi `idx === sessions.length - 1` |
| Rename inline | (Phase-2) — hiện tại sửa qua PATCH thủ công |
| Xoá | confirm dialog → DELETE → invalidate query |

---

## 3. Lesson Types & Lesson CRUD

### 3.1 Bảng tổng hợp 5 loại

| Type | Label VI | Trường bắt buộc | File upload | Ghi chú |
|------|----------|------------------|-------------|---------|
| `video` | Video | `videoUrl` | `video/*` (≤500MB) | Lesson video chuẩn (player HTML5) |
| `audio` | Audio | `audioUrl` | `audio/*` (≤50MB) | Có thể kèm transcript Markdown trong `content` |
| `text` | Lý thuyết | `content` | – | Markdown thuần |
| `quiz` | Quiz | `quizData` | – | Chuỗi JSON định dạng `{questions:[{question,answers,correctIndex}]}` |
| `custom` | Tổng hợp | `blockData` (mảng block) | `image/*` (≤10MB) qua `/files/upload/lesson-image` | Block builder: mô tả Markdown + ảnh + audio + bảng từ vựng + ngữ pháp + quiz. Xem mục 9. |

### 3.2 CRUD Lessons

| Thao tác | Endpoint | Body | Trả về |
|----------|----------|------|--------|
| Liệt kê | `GET /courses/:courseId/lessons` | – | `Lesson[]` |
| Tạo | `POST /courses/:courseId/lessons` (admin) | `CreateLessonDto` | `Lesson` |
| Sửa | `PATCH /courses/:courseId/lessons/:id` (admin) | `Partial<CreateLessonDto>` | `Lesson` |
| Xoá | `DELETE /courses/:courseId/lessons/:id` (admin) | – | `{ success: true }` |

**Side effects khi tạo lesson:**
- `Course.videoCount += 1`
- `Session.videoCount += 1`

**Side effects khi xoá lesson:**
- `Course.videoCount -= 1`
- `Session.videoCount -= 1`
- File trên `uploads/` chưa được xoá tự động (TODO Phase-2).

### 3.3 Auto-assign `orderIndex` khi tạo Lesson

| Khi | `orderIndex` được gán |
|-----|----------------------|
| Frontend không truyền | Backend tính `lessons.filter(l => l.sessionId === dto.sessionId).length` (đặt cuối session) |
| Frontend truyền cụ thể | Dùng giá trị truyền vào (cho move/reorder ở Phase-2) |

---

## 4. File Upload (multer)

| Endpoint | Thư mục đích | MIME filter | Giới hạn | Trả về |
|----------|--------------|-------------|----------|--------|
| `POST /files/upload/course-image` | `./uploads/course-images/` | `image/*` | 10 MB | `{ url, filename }` |
| `POST /files/upload/lesson-video` | `./uploads/lesson-videos/` | `video/*` | 500 MB | `{ url, storagePath, filename }` |
| `POST /files/upload/lesson-audio` | `./uploads/lesson-audios/` | `audio/*` | 50 MB | `{ url, filename }` |

**Filename pattern:** `{Date.now()}-{originalname-sanitized}`. Sanitization: thay tất cả ký tự không `[a-zA-Z0-9.\-_]` thành `_`.

**Phục vụ tĩnh:** NestJS `main.ts` dùng `app.useStaticAssets(join(__dirname, '..', 'uploads'), { prefix: '/uploads/' })`. Browser truy cập `http://localhost:3000/uploads/lesson-videos/{filename}` trực tiếp.

**Authorization:** Tất cả `POST /files/upload/*` yêu cầu JWT + role `admin`.

---

## 5. REST API Surface

### 5.1 Auth Headers

```
Authorization: Bearer <JWT>
```

### 5.2 Endpoint matrix (Phase-1)

| Resource | GET list | GET one | POST | PATCH | DELETE |
|----------|:-------:|:-------:|:----:|:-----:|:------:|
| `/courses` | public | public | admin | admin | admin |
| `/courses/:id/sessions` | public | – | admin | admin | admin |
| `/courses/:id/lessons` | public | – | admin | admin | admin |
| `/users` | admin | – | admin | – | – |
| `/enrollments` | jwt-self | – | admin | – | admin |
| `/progress` | jwt-self | – | jwt-self | – | – |
| `/files/upload/*` | – | – | admin | – | – |

---

## 6. UI Admin

### 6.1 CourseManagement (`/admin`, tab `Courses`)

- Grid 3 cột (xs:1 / sm:2 / lg:3) các `CourseCard`.
- Thanh search + nút "Tạo mới" mở `CourseModal`.
- Mỗi card có nút Edit / Delete / Manage (mở `VideoManager`).

### 6.2 VideoManager — Quản lý Session & Lesson trong 1 khoá học

**Header:**
- Nút Back, tiêu đề `Lesson Management: {course title (i18n)}`, subtitle `{videoCount} lessons | {sessions.length} sessions`.
- 2 nút action: `Add Session` (mở SessionModal) và `Add Lesson` (mở LessonModal).

**Empty state:** Khi `sessions.length === 0`, hiển thị card "No sessions yet…" + nút `Create Session`.

**Danh sách session (sort theo orderIndex ASC):**

```
┌─────────────────────────────────────────────────────┐
│ Session #1: Mở đầu                  [▲][▼][🗑]      │
│ 3 lessons                                           │
├─────────────────────────────────────────────────────┤
│ [VIDEO] Bài 1: Giới thiệu      [✏️][🗑]            │
│ [TEXT]  Bài 2: Lý thuyết       [✏️][🗑]            │
│ [QUIZ]  Bài 3: Kiểm tra        [✏️][🗑]            │
└─────────────────────────────────────────────────────┘
```

| Yêu cầu hiển thị | Cách thực hiện |
|------------------|---------------|
| Numbered prefix | `t('admin_videos.session_prefix', {n: idx+1})` → `Session #{n}` |
| Move Up/Down arrows | Nút icon `KeyboardArrowUp/Down`, gọi `swapSessionOrder(a, b)` |
| Disable arrows | `idx === 0` ẩn ▲; `idx === last` ẩn ▼ |
| Lesson type badge | Chip màu theo `TYPE_COLORS` (đã có) |

### 6.3 SessionModal — Tạo Session với Case Index

```
┌─────────────────────────────────────┐
│  Tạo Session #4                  ✕  │
├─────────────────────────────────────┤
│  Tiêu đề *                          │
│  ┌───────────────────────────────┐  │
│  │ Tên chương …                  │  │
│  └───────────────────────────────┘  │
│  ℹ Session sẽ được thêm vào cuối   │
│    danh sách (Case Index #4).       │
│                                     │
│  [ Hủy ]   [ Tạo Session ]          │
└─────────────────────────────────────┘
```

| Field | Giá trị |
|-------|---------|
| `nextOrderIndex` (prop) | `sessions.length` (truyền từ VideoManager) |
| `nextDisplayIndex` (computed) | `nextOrderIndex + 1` |
| `title` (state) | TextField, autoFocus |
| Submit body | `{ title: title.trim(), orderIndex: nextOrderIndex }` |

### 6.4 LessonModal

(Đã refactor i18n.) Bổ sung:
- Combobox `Session *` hiển thị `#{idx+1} — {title}` (sort theo orderIndex ASC).
- Khi tạo mới: `dto.orderIndex = lessons.filter(l => l.sessionId === sessionId).length` (FE tính, BE accept). Nếu FE bỏ trống, BE sẽ tính lại.

---

## 7. UI Học viên — CourseDetailPage

(Tham khảo `frontend/src/app/detail/[id]/page.tsx`.)

### 7.1 Enrollment Guard

| Trạng thái | Hành vi |
|-----------|---------|
| Chưa đăng nhập | Lock icon + CTA "Đăng nhập" |
| Đã đăng nhập, chưa enroll | Hiển thị bài đầu tiên (preview), bài còn lại lock; CTA "Liên hệ Admin" |
| Đã enroll | Xem đầy đủ, có nút "Đánh dấu hoàn thành" |
| Admin | Bypass — luôn xem đầy đủ |

### 7.2 LessonSidebar — Roadmap

- Nhóm theo Session, hiển thị tiêu đề `Session #{idx+1}: {title}`.
- Lesson item: icon theo type, check tròn xanh nếu đã `completed`.

### 7.3 LessonContent — 5 Renderer

| Type | Renderer |
|------|----------|
| `video` | `<video controls src={videoUrl}>` |
| `audio` | `<audio controls src={audioUrl}>` + Markdown(`content`) |
| `text` | Markdown(`content`) |
| `quiz` | Parse `quizData` → render `QuizBlock` cho mỗi câu hỏi |
| `custom` | `CustomLessonRenderer`: lặp `blockData[]`, mỗi block render mô tả Markdown + ảnh + audio + bảng từ vựng + card ngữ pháp + `QuizBlock` |

### 7.4 Progress Tracking

- Endpoint: `POST /progress/toggle` body `{ lessonId, courseId, completed }`.
- Lưu vào bảng `progress(userId, lessonId, courseId, completed, updatedAt)`.
- Hook `useMyProgress(courseId)` cache key `['progress', courseId]`.
- Tỉ lệ hoàn thành: `Math.round(completedCount / course.videoCount * 100)`.

---

## 8. Business Rules

### 8.1 Session

| # | Rule |
|---|------|
| BR-S01 | `orderIndex` 0-based, hiển thị 1-based (`Session #{n+1}`). |
| BR-S02 | Tạo mới luôn append cuối: `orderIndex = sessions.length`. |
| BR-S03 | Move Up/Down chỉ hoán đổi `orderIndex` giữa 2 session liền kề. |
| BR-S04 | Xoá session → cascade xoá lesson (TypeORM onDelete CASCADE). |
| BR-S05 | Phase-1 không dùng `parentId` (luôn `null`). |

### 8.2 Lesson

| # | Rule |
|---|------|
| BR-L01 | `type='video'` bắt buộc `videoUrl`. |
| BR-L02 | `type='audio'` bắt buộc `audioUrl`. |
| BR-L03 | `type='text'` bắt buộc `content`. |
| BR-L04 | `type='quiz'` bắt buộc `quizData` parse được JSON. |
| BR-L05 | `type='custom'` Phase-2: lưu mảng `blockData` (JSON) gồm các section đa thành phần (mô tả, ảnh, audio, từ vựng, ngữ pháp, quiz). Xem mục 9. |
| BR-L06 | Tạo / xoá lesson tự động cập nhật `videoCount` của Course & Session. |
| BR-L07 | `orderIndex` mặc định = số lesson hiện có trong session. |

### 8.3 File

| # | Rule |
|---|------|
| BR-F01 | Upload chỉ admin. |
| BR-F02 | MIME filter strict theo từng endpoint. |
| BR-F03 | Filename = `{timestamp}-{sanitized}`; không cho phép trùng. |
| BR-F04 | File cũ không tự xoá khi cập nhật/xoá lesson (Phase-2). |

---

*Tham chiếu code:*
- Backend: `backend/src/sessions/`, `backend/src/lessons/`, `backend/src/files/files.controller.ts`
- Frontend: `frontend/src/components/features/admin/VideoManager.tsx`, `frontend/src/components/features/sessions/SessionModal.tsx`, `frontend/src/components/features/lessons/LessonModal.tsx`, `frontend/src/components/features/lessons/LessonSidebar.tsx`
- Hooks: `frontend/src/hooks/useSessions.ts`, `useLessons.ts`
---

## 9. Custom Lesson — Block Builder (Phase-2)

### 9.1 Mục đích

	ype='custom' cho phép admin tạo bài học **tổng hợp**, gồm nhiều **section (block)** được sắp thứ tự. Mỗi block có thể chứa: mô tả Markdown, ảnh minh hoạ, audio, bảng từ vựng, card ngữ pháp, và câu hỏi quiz. Toàn bộ dữ liệu lưu trong cột `lessons.blockData` (JSON).

### 9.2 Schema TypeScript

`frontend/src/types/index.ts` — đã có sẵn:

\\\	s
interface LessonBlock {
  id: string;
  description?: string;            // Markdown
  audios?: BlockAudio[];           // { id, url, label }
  images?: BlockImage[];           // { id, url, caption, visible }
  vocabularyGroups?: BlockVocabularyGroup[];   // { id, title, items: BlockVocabulary[] }
  grammars?: BlockGrammar[];       // { id, usage, explanationVi, explanationJa, example }
  grammarTitle?: string;
  quizzes?: BlockQuiz[];           // { id, question, answers[], correctIndex, explanation }
}
\\\

### 9.3 CustomLessonBuilder (Admin)

Component: `frontend/src/components/features/lessons/CustomLessonBuilder.tsx`

Hiển thị trong `LessonModal` khi `type === 'custom'`:

| Hành vi | Mô tả |
|---------|-------|
| Add Block | Thêm 1 block rỗng vào cuối mảng. Tiêu đề block hiển thị `Block #{idx+1}`. |
| Move Up / Move Down | Hoán đổi vị trí 2 block liền kề (giống Session). |
| Delete Block | Xoá block (có confirm inline). |
| Description | TextField multiline (Markdown). |
| Images | Upload qua `/files/upload/lesson-image` → push vào `images[]`; cho phép thêm caption + remove. |
| Audios | Upload qua `/files/upload/lesson-audio` → push vào `audios[]`; cho phép thêm label + remove. |
| Vocabulary | Bảng nhập `word / ipa / meaningVi / meaningJa / note`; nút Add Row / Remove Row. |
| Grammar | List card với `usage / explanationVi / explanationJa / example`; nút Add / Remove. |
| Quiz | List câu hỏi với `question / answers[] / correctIndex / explanation`; nút Add / Remove. |

### 9.4 CustomLessonRenderer (Học viên)

Component: `frontend/src/components/features/lessons/CustomLessonRenderer.tsx`

Lặp `blockData[]`; mỗi block render theo thứ tự:

1. Header `Section #{idx+1}`.
2. `description` (Markdown).
3. `images[]` (filter `visible !== false`) → grid 2 cột MUI `<img>` + caption.
4. `audios[]` → `<audio controls>` + label.
5. `vocabularyGroups[]` → MUI Table (Word / IPA / VI / JA / Note).
6. `grammars[]` → Card MUI: usage làm tiêu đề, dưới là explanationVi/Ja + example.
7. `quizzes[]` → tái sử dụng `QuizBlock`.

### 9.5 File Upload bổ sung

| Endpoint | Đích | MIME | Giới hạn | Trả về |
|----------|------|------|---------|--------|
| `POST /files/upload/lesson-image` | `./uploads/lesson-images/` | `image/*` | 10 MB | `{ url, filename }` |

Đăng ký trong `backend/src/files/files.controller.ts` (cùng mẫu các endpoint khác).

### 9.6 Validation

| # | Rule |
|---|------|
| BR-C01 | `blockData` luôn là mảng (có thể rỗng). |
| BR-C02 | Mỗi `LessonBlock.id` duy nhất trong cùng lesson (FE sinh bằng `crypto.randomUUID()`). |
| BR-C03 | `BlockQuiz.correctIndex ∈ [0, answers.length)`. |
| BR-C04 | Khi gửi DTO: backend không validate cấu trúc bên trong `blockData` (cột JSON tự do). |