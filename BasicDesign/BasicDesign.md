# TÀI LIỆU THIẾT KẾ CƠ BẢN (BASIC DESIGN DOCUMENT)

**D? ?n:** VideoHub – Nền tảng học trực tuyến (Online Learning Platform / LMS)  
**Phiên bản:** 1.0.0  
**Ngày tạo:** 2026-04-30  
**Người tạo:** AI Agent (aia-bd-agent)  
**Công nghệ:** React 19 + TypeScript + Vite + Firebase (Auth / Firestore / Storage) + Tailwind CSS  
**Chuẩn:** IPA External Design (外部設計)

---

## MỤC LỤC

1. [Phần 1: Screen List](#phần-1-screen-list)
2. [Phần 2: Sơ Đồ Luồng Di Chuyển Màn Hình](#phần-2-số-??-luồng-di-chuyển-mởn-hình)
3. [Phần 3: Screen Layout Design](#phần-3-screen-layout-design)
4. [Phần 4: UI Component Description](#phần-4-ui-component-description)
5. [Phần 5: Event Description](#phần-5-event-description)
6. [Phần 6: Data Structure Definition](#phần-6-data-structure-definition)
7. [Phần 7: CSV Layout Definition](#phần-7-csv-layout-definition)
8. [Phần 8: Basic Design Verification & Requirement Mapping](#phần-8-basic-design-verification--requirement-mapping)

---

## Phần 1: Screen List

### 1.1 Tổng Quan Hệ Thống

VideoHub l? nền tảng học trực tuyến với hai nhóm người dùng chính:
- **Guest (Khách)**: Chưa đăng nhập – có thể xem danh sách khóa học, chi tiết khóa học (? chế độ khđa)
- **Student (Học viên)**: Đã đăng nhập với role `student` ? xem về học các khđa ?? ghi danh
- **Admin (Quản trị viên)**: Đã đăng nhập với role `admin` ? quản lý toàn bộ hệ thống

### 1.2 Screen List

| Screen ID | Tên Màn Hình | Route | Role | Phân Cấp Menu | Chức Năng Chính |
|-----------|--------------|-------|------|---------------|-----------------|
| S-01 | Landing Page (Trang Chủ Công Khai) | `/` | Guest, Student, Admin | Root | **FR-01** Xem danh sách khóa học; **FR-02** Điều hướng Đăng nhập/Đăng ký; **FR-03** Xem thông tin liên hệ |
| S-02 | Login Page (Đăng Nhập) | `/login` | Guest | Root > đăng nhập | **FR-04** Đăng nhập bằng Email/Password; **FR-05** Hiển thị lỗi xác thực |
| S-03 | Register Page (Đăng Ký) | `/register` | Guest | Root > Tham gia | **FR-06** Đăng ký tài khoản mới với tên hiển thị, email, mật khẩu |
| S-04 | Home Page (Khóa Học Của Tôi) | `/home` | Student, Admin | Navbar > Khóa học của tôi | **FR-07** Xem danh sách khóa đã ghi danh; **FR-08** Hiển thị tiến độ học; **FR-09** Điều hướng vào khóa học |
| S-05 | Course Detail Page (Chi Tiết Khóa Học) | `/detail/:courseId` | Guest (xem hạn chế), Student, Admin | S-01 / S-04 > Card khóa học | **FR-10** Xem danh sách bài học; **FR-11** Xem nội dung bài (video/text/quiz/audio/custom); **FR-12** Đánh dấu hoàn thành; **FR-13** Làm bài Quiz inline; **FR-14** Xem từ vựng/ngữ pháp |
| S-06 | Admin Dashboard (Quản Trị) | `/admin` | Admin | Navbar > Quản trị | **FR-15** Quản lý khóa học (CRUD); **FR-16** Quản lý video/bài học (CRUD); **FR-17** Quản lý phiên học (Session CRUD); **FR-18** Quản lý học viên; **FR-19** Ghi danh/Hủy ghi danh học viên |
| S-06-A | Admin > Tab Quản Lý Khóa Học | `/admin` (tab=courses) | Admin | S-06 > Sidebar > Quản lý Khóa học | **FR-15, FR-16, FR-17** |
| S-06-B | Admin > Tab Quản Lý Học Viên | `/admin` (tab=users) | Admin | S-06 > Sidebar > Học viên | **FR-18, FR-19** |
| M-01 | Modal: Tạo / Sửa Khóa Học | Overlay trên S-06-A | Admin | S-06-A > Nút Tạo / Edit | **FR-15** Nhập tiêu đề (VI/JA), mô tả (markdown), ảnh bìa |
| M-02 | Modal: Tạo / Sửa Bài Học | Overlay trên S-06-A | Admin | S-06-A > Video Manager > Thêm Video | **FR-16** Chọn loại bài (video/text/quiz/audio/custom), LessonBuilder |
| M-03 | Modal: Quản Lý Session | Overlay trên M-02 | Admin | M-02 > Chọn Session | **FR-17** CRUD session, sắp xếp thứ tự |
| M-04 | Modal: Xác Nhận Xóa | Overlay trên S-06-A | Admin | S-06-A > Nút Xóa | **FR-15** Xác nhận xóa khóa học |
| M-05 | Modal: Tạo Tài Khoản Học Viên | Overlay trên S-06-B | Admin | S-06-B > Tạo tài khoản mới | **FR-18** Admin tạo tài khoản học viên mới |
| M-06 | Modal: Liên Hệ Ghi Danh | Overlay trên S-01 / S-05 | Guest, Student | S-01 / S-05 > Ghi danh ngay | **FR-03** Hướng dẫn liên hệ Admin |

---

## Phần 2: Sơ Đồ Luồng Di Chuyển Màn Hình

### 2.1 Luồng Tổng Thể (Mermaid Diagram)

```
[Browser] --> S-01 (Landing Page)
                |
    +-----------+------------------+
    |                              |
[Chưa đăng nhập]           [Đã đăng nhập]
    |                              |
    +---> S-02 (Login) <-----+     +---> S-04 (Home) [Student]
    |         |              |     +---> S-06 (Admin) [Admin]
    |    [Thành công]        |
    |         |              |
    |    [Role check]        |
    |         |              |
    |    [Student] --------> S-04 (Home)
    |    [Admin]  --------> S-06 (Admin)
    |
    +---> S-03 (Register)
              |
         [Thành công] --> S-02 (Login)
```

### 2.2 Luồng Chi Tiết

```
S-01 (Landing Page)
  ├─[Click card khóa học]──────────────────> S-05 (Course Detail)
  ├─[Click "đăng nhập"]───────────────────> S-02 (Login)
  ├─[Click "Tham gia"]────────────────────> S-03 (Register)
  ├─[Click "Khóa học của tôi" - logged in]─> S-04 (Home)
  ├─[Click "Ghi danh ngay" - not logged]──> S-02 (Login)
  └─[Click "Ghi danh ngay" - logged in]───> M-06 (Contact Modal)

S-02 (Login Page)
  ├─[đăng nhập thành công - Student]──────> S-04 (Home)
  ├─[đăng nhập thành công - Admin]────────> S-06 (Admin)
  └─[Click "đăng ký"]─────────────────────> S-03 (Register)

S-03 (Register Page)
  ├─[đăng ký thành công]──────────────────> S-02 (Login)
  └─[Click "đăng nhập"]───────────────────> S-02 (Login)

S-04 (Home Page)
  ├─[Click card khóa học]──────────────────> S-05 (Course Detail)
  ├─[Click "Khám phá"]────────────────────> S-01 (Landing)
  ├─[Click "Quản trị" - Admin only]────────> S-06 (Admin)
  └─[Click Logout]─────────────────────────> S-01 (Landing)

S-05 (Course Detail Page)
  ├─[Click "Quay lại"]────────────────────> S-01 (Landing) hoặc S-04
  ├─[Click bài học - enrolled]────────────> [Load nội dung bài học inline]
  ├─[Click bài học - not enrolled]────────> M-06 (Contact Modal) hoặc S-02
  └─[Click "Đánh dấu hoàn thành"]─────────> [Toggle progress - Firebase]

S-06 (Admin Dashboard)
  ├─[Tab: Quản lý Khóa học]───────────────> S-06-A
  │   ├─[Click "Tạo Khóa Học Mới"]────────> M-01 (Create Course Modal)
  │   ├─[Click Edit course]────────────────> M-01 (Edit Course Modal)
  │   ├─[Click Delete course]──────────────> M-04 (Confirm Delete Modal)
  │   └─[Click "Quản lý Video"]────────────> [Video Manager Panel]
  │       ├─[Click "Thêm Video"]───────────> M-02 (Create Video Modal)
  │       │   └─[Click "Chọn Session"]─────> M-03 (Session Manager Modal)
  │       └─[Click Edit video]────────────> M-02 (Edit Video Modal)
  ├─[Tab: Học viên]────────────────────────> S-06-B
  │   ├─[Click "Tạo tài khoản mới"]────────> M-05 (Create User Modal)
  │   └─[Click card khóa học của User]─────> [Toggle Enrollment]
  ├─[Click "Xem Trang Chủ"]───────────────> S-01 (Landing)
  └─[Click Logout]─────────────────────────> S-01 (Landing)
```

### 2.3 Auth Guard Rules

| Trang | Chưa login | Student | Admin |
|-------|-----------|---------|-------|
| S-01 | ? | ? | ? |
| S-02 | ? | ? → S-04 | ? → S-06 |
| S-03 | ? | ? → S-04 | ? → S-06 |
| S-04 | ? → S-01 | ? | ? |
| S-05 | ? (hạn chế) | ? | ? |
| S-06 | ? → S-01 | ? → S-04 | ? |

---

## Phần 3: Screen Layout Design

### S-01: Landing Page

```
┌──────────────────────────────────────────────────────────────────────────┐
│ NAVBAR (sticky, backdrop-blur, border-b)                                 │
│  ┌────────────────────┐         ┌──────┐  ┌───────────┐  ┌──────────┐  │
│  │ ? VIDEOHUB        │         │ ?VI │  │  đăng nhập│  │ Tham gia │  │
│  └────────────────────┘         └──────┘  └───────────┘  └──────────┘  │
│  [Khi ?? login: "Khóa học của tôi" + "đăng xuất"]                       │
├──────────────────────────────────────────────────────────────────────────┤
│ HERO SECTION (text-center, py-16)                                        │
│                                                                          │
│               THƯ VIỆN KHÓA HỌC                                         │
│         Khám phá lộ trình học tập chuyên nghiệp...                      │
│                                                                          │
├──────────────────────────────────────────────────────────────────────────┤
│ COURSE GRID (bg-gray-50, min-h-60vh)                                     │
│  ┌────────────────┐  ┌────────────────┐  ┌────────────────┐             │
│  │ [Course Image] │  │ [Course Image] │  │ [Course Image] │             │
│  │ 5 Bài học      │  │ 8 Bài học      │  │ 3 Bài học      │             │
│  ├────────────────┤  ├────────────────┤  ├────────────────┤             │
│  │ TÊN KHÓA HỌC  │  │ TÊN KHÓA HỌC  │  │ TÊN KHÓA HỌC  │             │
│  │ Mô tả ngắn... │  │ Mô tả ngắn... │  │ Mô tả ngắn... │             │
│  ├────────────────┤  ├────────────────┤  ├────────────────┤             │
│  │[Ghi danh]  →  │  │[?? tham gia] →│  │[Ghi danh]  →  │             │
│  └────────────────┘  └────────────────┘  └────────────────┘             │
├──────────────────────────────────────────────────────────────────────────┤
│ FOOTER: ? 2025 VideoHub. Học tập ?? vươn xa.                            │
└──────────────────────────────────────────────────────────────────────────┘
```

---

### S-02: Login Page

```
┌──────────────────────────────────────────────────────────────────────────┐
│ (Full-screen centered layout, bg-gray-50)                                │
│                                                                          │
│          ┌────────────────────────────────────────────┐                 │
│          │  [border-t-8 border-indigo-600]             │                 │
│          │                                             │                 │
│          │         ?  đăng nhập                       │                 │
│          │                                             │                 │
│          │  ┌─────────────────────────────────────┐   │                 │
│          │  │ ??  Email                            │   │                 │
│          │  └─────────────────────────────────────┘   │                 │
│          │  ┌─────────────────────────────────────┐   │                 │
│          │  │ ?  Mật khẩu                         │   │                 │
│          │  └─────────────────────────────────────┘   │                 │
│          │                                             │                 │
│          │  [? Error message (nếu có)]                │                 │
│          │                                             │                 │
│          │  ┌─────────────────────────────────────┐   │                 │
│          │  │      ? đăng nhập ngay              │   │                 │
│          │  └─────────────────────────────────────┘   │                 │
│          │                                             │                 │
│          │  Chưa có tài khoản? [đăng ký]             │                 │
│          │  ← Quay lại trang chủ                      │                 │
│          └────────────────────────────────────────────┘                 │
└──────────────────────────────────────────────────────────────────────────┘
```

---

### S-03: Register Page

```
┌──────────────────────────────────────────────────────────────────────────┐
│ (Full-screen centered layout, bg-gray-50)                                │
│                                                                          │
│          ┌────────────────────────────────────────────┐                 │
│          │  [border-t-8 border-green-600]              │                 │
│          │                                             │                 │
│          │         ?  đăng ký                         │                 │
│          │                                             │                 │
│          │  ┌─────────────────────────────────────┐   │                 │
│          │  │ ?  Tên hiển thị                     │   │                 │
│          │  └─────────────────────────────────────┘   │                 │
│          │  ┌─────────────────────────────────────┐   │                 │
│          │  │ ??  Email                            │   │                 │
│          │  └─────────────────────────────────────┘   │                 │
│          │  ┌─────────────────────────────────────┐   │                 │
│          │  │ ?  Mật khẩu (tối thiểu 6 k? từ)   │   │                 │
│          │  └─────────────────────────────────────┘   │                 │
│          │                                             │                 │
│          │  [? Error message (nếu có)]                │                 │
│          │                                             │                 │
│          │  ┌─────────────────────────────────────┐   │                 │
│          │  │      ? đăng ký ngay                │   │                 │
│          │  └─────────────────────────────────────┘   │                 │
│          │                                             │                 │
│          │  ?? có tài khoản? [đăng nhập]             │                 │
│          │  ← Quay lại trang chủ                      │                 │
│          └────────────────────────────────────────────┘                 │
└──────────────────────────────────────────────────────────────────────────┘
```

---

### S-04: Home Page (My Courses)

```
┌──────────────────────────────────────────────────────────────────────────┐
│ NAVBAR (sticky, bg-white, shadow-sm)                                     │
│ ? VIDEOHUB │        │[?] │[Admin-only: ?Admin]│[Khám phá]│ Tên │[?] │
├──────────────────────────────────────────────────────────────────────────┤
│ MAIN CONTENT (max-w-7xl, p-6)                                            │
│                                                                          │
│  KHÓA HỌC CỦA TÔI                                                       │
│  Bạn ?? ghi danh N khóa học.                                            │
│                                                                          │
│  [Case: Có khóa học]                                                     │
│  ┌────────────────┐  ┌────────────────┐  ┌────────────────┐             │
│  │ [Course Image] │  │ [Course Image] │  │ [Course Image] │             │
│  ├────────────────┤  ├────────────────┤  ├────────────────┤             │
│  │ TÊN KHÓA HỌC  │  │ TÊN KHÓA HỌC  │  │ TÊN KHÓA HỌC  │             │
│  │ TIẾN ĐỘ  45%  │  │ TIẾN ĐỘ  80%  │  │ TIẾN ĐỘ  10%  │             │
│  │ ????????????  │  │ ????????????  │  │ ????????????  │             │
│  │ Học tiếp  →   │  │ Học tiếp  →   │  │ Học tiếp  →   │             │
│  └────────────────┘  └────────────────┘  └────────────────┘             │
│                                                                          │
│  [Case: Chưa có khóa học]                                                │
│  ┌──────────────────────────────────────────────────────────────────┐   │
│  │  ?  Chưa có khóa học nào                                        │   │
│  │  Hủy khám phá thư viện ?? bắt đầu hình trênh học tập của bạn.   │   │
│  │  [Khám phá thư viện ngay]                                        │   │
│  └──────────────────────────────────────────────────────────────────┘   │
├──────────────────────────────────────────────────────────────────────────┤
│ FOOTER: ? 2025 VideoHub. Học tập ?? vươn xa.                            │
└──────────────────────────────────────────────────────────────────────────┘
```

---

### S-05: Course Detail Page

```
┌──────────────────────────────────────────────────────────────────────────┐
│ NAVBAR (sticky)                                                          │
│ [← Quay lại] │ ? VIDEOHUB │ Bài N / Total │[?]│ Progress% │          │
├────────────────────────────────────┬─────────────────────────────────────┤
│ SIDEBAR TRÁI (bài học) - 30%       │ NỘI DUNG BÀI HỌC - 70%             │
│ ┌────────────────────────────────┐ │ ┌─────────────────────────────────┐ │
│ │ Lộ trình học tập (? toggle)   │ │ │                                 │ │
│ ├────────────────────────────────┤ │ │  [VIDEO TYPE]                   │ │
│ │ ▼ Session 1: Có bạn           │ │ │  <video> / <iframe>             │ │
│ │   ? Bài 1: Giới thiệu        │ │ │                                 │ │
│ │   ?? Bài 2: Học từ vựng       │ │ │  [TEXT TYPE]                    │ │
│ │   ? Bài 3: Ngữ pháp           │ │ │  <Markdown rendered>            │ │
│ │ ▼ Session 2: Nâng cao         │ │ │                                 │ │
│ │   ? Bài 4: ...               │ │ │  [CUSTOM/BLOCK TYPE]            │ │
│ │                                │ │ │  Block 1:                       │ │
│ │ [Không ghi danh]               │ │ │    ? Mô tả                     │ │
│ │ "Liên hệ Admin ?? ghi danh"    │ │ │    ? Audio players             │ │
│ │ [? Liên hệ Admin]             │ │ │    ?? Hình ảnh                 │ │
│ └────────────────────────────────┘ │ │    ? Từ vựng (table)           │ │
│                                    │ │    ? Ngữ pháp                  │ │
│                                    │ │    ? Quiz inline               │ │
│                                    │ │                                 │ │
│                                    │ │  ─────────────────────────────  │ │
│                                    │ │  [? Đánh dấu đã học xong]     │ │
│                                    │ └─────────────────────────────────┘ │
└────────────────────────────────────┴─────────────────────────────────────┘
```

---

### S-06: Admin Dashboard

```
┌──────────────────────────────────────────────────────────────────────────┐
│                                                          ADMIN DASHBOARD │
├──────────────┬───────────────────────────────────────────────────────────┤
│ SIDEBAR      │ MAIN CONTENT                                              │
│ (w-64 fixed) │                                                           │
│ ┌──────────┐ │ [Tab: Quản lý Khóa học]                                  │
│ │ V VIDEO  │ │  ┌────────────────────────────────────────────────────┐  │
│ │   HUB    │ │  │ ? Tìm kiếm khóa học...    [+ Tạo Khóa Học Mới]  │  │
│ ├──────────┤ │  └────────────────────────────────────────────────────┘  │
│ │? Quản  │ │  ┌──────────┐  ┌──────────┐  ┌──────────┐              │
│ │  l?     │ │  │[Img]     │  │[Img]     │  │[Img]     │              │
│ │  Khđa   │ │  │CourseA   │  │CourseB   │  │CourseC   │              │
│ │  học    │ │  │[Edit][Del]│  │[Edit][Del]│  │[Edit][Del]│              │
│ ├──────────┤ │  │[Quản lý │  │[Quản lý │  │[Quản lý │              │
│ │? Học  │ │  │ Video]   │  │ Video]   │  │ Video]   │              │
│ │  viên  │ │  └──────────┘  └──────────┘  └──────────┘              │
│ ├──────────┤ │                                                           │
│ │? Xem  │ │ [Tab: Học viên]                                           │
│ │  Trang │ │  ┌────────────────────────────────────────────────────┐  │
│ │  chỉ   │ │  │ Header + [+ Tạo tài khoản mới]                     │  │
│ ├──────────┤ │  ├────────────────────┬───────────────────────────┤  │  │
│ │  ?    │ │  │ [User List]         │ [Course Enrollment Grid]   │  │  │
│ │ Admin  │ │  │ ? Tìm kiếm        │                            │  │  │
│ │ [?]   │ │  │ ─────────          │ CourseA [? Enrolled]      │  │  │
│ └──────────┘ │  │ User 1 >          │ CourseB [? Add]          │  │  │
│              │  │ User 2 >          │ CourseC [? Enrolled]      │  │  │
│              │  │ User 3 >          │                            │  │  │
│              │  └────────────────────┴───────────────────────────┘  │  │
│              │  └────────────────────────────────────────────────────┘  │
└──────────────┴───────────────────────────────────────────────────────────┘
```

---

### M-01: Modal Tạo/Sửa Khóa Học

```
┌──────────────────────────────────────────────────────────────────────────┐
│ ????? OVERLAY ???????????????????????????????????????????????????????? │
│ ?  ┌──────────────────────────────────────────────────────────────┐  ? │
│ ?  │ Tạo Khóa Học Mới / Chỉnh sửa Khóa Học           [? Close]  │  ? │
│ ?  ├──────────────────────────────────────────────────────────────┤  ? │
│ ?  │ TIÊU ĐỀ (VI) *  [________________________]                  │  ? │
│ ?  │ TIÊU ĐỀ (JA)    [________________________]                  │  ? │
│ ?  │ Mở Từ (VI) * [Tab: Soạn thảo | Xem trước]                  │  ? │
│ ?  │ ┌──────────────────────────────────────────────────────┐    │  ? │
│ ?  │ │ Markdown editor / Preview                            │    │  ? │
│ ?  │ └──────────────────────────────────────────────────────┘    │  ? │
│ ?  │ Mở Từ (JA)    [Tab: Soạn thảo | Xem trước]                  │  ? │
│ ?  │ ẢNH BÌA  [? Chọn file ảnh]  [Preview]                     │  ? │
│ ?  │                                                              │  ? │
│ ?  │ [Error message]                                              │  ? │
│ ?  │                          [Hủy]  [? Lưu Khóa Học]          │  ? │
│ ?  └──────────────────────────────────────────────────────────────┘  ? │
│ ????????????????????????????????????????????????????????????????????? │
└──────────────────────────────────────────────────────────────────────────┘
```

---

### M-02: Modal Tạo/Sửa Bài Học

```
┌──────────────────────────────────────────────────────────────────────────┐
│ ?  ┌──────────────────────────────────────────────────────────────┐  ? │
│ ?  │ Tạo Bài Học: [Tên Khóa Học]                      [? Close]  │  ? │
│ ?  ├──────────────────────────────────────────────────────────────┤  ? │
│ ?  │ Session: [? Chọn Session]                                   │  ? │
│ ?  │                                                              │  ? │
│ ?  │ LOẠI BÀI HỌC:                                               │  ? │
│ ?  │ [? Video] [? Lý thuyết] [? Quiz] [? Audio] [? Custom] │  ? │
│ ?  │                                                              │  ? │
│ ?  │ TIÊU ĐỀ * [________________________]                        │  ? │
│ ?  │                                                              │  ? │
│ ?  │ [Nội dung theo loại bài]                                    │  ? │
│ ?  │  - Video: [Upload file / Progress bar]                      │  ? │
│ ?  │  - Text:  [Markdown editor]                                 │  ? │
│ ?  │  - Quiz:  [JSON textarea]                                   │  ? │
│ ?  │  - Audio: [Upload audio + content]                         │  ? │
│ ?  │  - Custom: [LessonBuilder - block editor]                  │  ? │
│ ?  │                                                              │  ? │
│ ?  │                        [Hủy]  [? Lưu Bài Học]             │  ? │
│ ?  └──────────────────────────────────────────────────────────────┘  ? │
└──────────────────────────────────────────────────────────────────────────┘
```

---

## Phần 4: UI Component Description

### S-01: Landing Page ? Component Description

| Item ID | Item Name | Item Type | I/O | Data Type | Initial Value | Required | Max Length | Validation Rules | Mô tả |
|---------|-----------|-----------|-----|-----------|---------------|----------|-----------|-----------------|-------|
| S01-ITM-01 | Navbar Brand Logo | Button / Link | Output | - | - | - | - | - | Logo + tên "VIDEOHUB", click → navigate to `/` |
| S01-ITM-02 | Language Switcher | DropdownButton | Input/Output | string (vi/ja/en) | Ngôn ngữ trình duyệt | No | - | Enum: vi, ja, en | Chuyển đổi ngôn ngữ toàn ứng dụng |
| S01-ITM-03 | Login Button | Button | Input | - | - | No | - | - | Hiển thị khi chưa login; click → S-02 |
| S01-ITM-04 | Register Button | Button | Input | - | - | No | - | - | Hiển thị khi chưa login; click → S-03 |
| S01-ITM-05 | My Courses Button | Button | Input | - | - | No | - | Visible only when authenticated | Hiển thị khi ?? login; click → S-04 |
| S01-ITM-06 | Logout Button | Button | Input | - | - | No | - | Visible only when authenticated | Gửi Firebase signOut() |
| S01-ITM-07 | Hero Title | Label/H1 | Output | string (i18n) | `landing.hero_title` | - | - | - | Tiêu đề trang chủ, i18n key |
| S01-ITM-08 | Hero Subtitle | Label/P | Output | string (i18n) | `landing.hero_subtitle` | - | - | - | Mô tả ngắn, i18n key |
| S01-ITM-09 | Course Card Grid | List | Output | Course[] | [] | - | - | Subscribe to Firestore | Grid 3 cột (responsive), render danh sách khóa học |
| S01-ITM-10 | Course Card | Card | Output | Course | - | - | - | - | Hiển thị Ảnh bìa, tiêu đề, số bài học, mô tả |
| S01-ITM-11 | Enroll Button | Button | Input | - | - | No | - | - | Nếu chưa login → S-02; nếu ?? login → M-06 |
| S01-ITM-12 | Enrolled Badge | Badge | Output | boolean | false | - | - | - | Hiển thị "?? tham gia" khi isEnrolled=true |
| S01-ITM-13 | Detail Link | Link/Arrow | Input | - | - | No | - | - | Click anywhere on card → S-05 |
| S01-ITM-14 | Loading Spinner | Spinner | Output | boolean | true | - | - | - | Hiển thị khi đang fetch courses |
| S01-ITM-15 | Contact Modal Trigger | Button | Input | - | - | No | - | - | Mở M-06 khi user ?? login click "Ghi danh" |

---

### S-02: Login Page ? Component Description

| Item ID | Item Name | Item Type | I/O | Data Type | Initial Value | Required | Max Length | Validation Rules | Mô tả |
|---------|-----------|-----------|-----|-----------|---------------|----------|-----------|-----------------|-------|
| S02-ITM-01 | Email Input | TextField | Input | string | "" | Yes | 255 | Format email chuẩn RFC 5322; không được rỗng | Input email đăng nhập |
| S02-ITM-02 | Password Input | PasswordField | Input | string | "" | Yes | 128 | Tối thiểu 6 ký tự | Input mật khẩu |
| S02-ITM-03 | Login Button | Button | Input | - | - | - | - | Disabled khi loading=true | Submit form, gửi handleLogin() |
| S02-ITM-04 | Error Message | Alert | Output | string | null | No | - | Hiển thị khi error ≠ null | Thông báo lỗi Firebase Auth |
| S02-ITM-05 | Loading Indicator | Spinner | Output | boolean | false | - | - | - | Spinner trong nút khi đang xử lý |
| S02-ITM-06 | Register Link | Link | Input | - | - | No | - | - | Navigate → S-03 |
| S02-ITM-07 | Back to Home Link | Link | Input | - | - | No | - | - | Navigate → S-01 |

---

### S-03: Register Page ? Component Description

| Item ID | Item Name | Item Type | I/O | Data Type | Initial Value | Required | Max Length | Validation Rules | Mô tả |
|---------|-----------|-----------|-----|-----------|---------------|----------|-----------|-----------------|-------|
| S03-ITM-01 | Display Name Input | TextField | Input | string | "" | Yes | 100 | Không được rỗng | Tên hiển thị |
| S03-ITM-02 | Email Input | TextField | Input | string | "" | Yes | 255 | Format email | Input email |
| S03-ITM-03 | Password Input | PasswordField | Input | string | "" | Yes | 128 | Tối thiểu 6 ký tự (minLength=6) | Input mật khẩu |
| S03-ITM-04 | Register Button | Button | Input | - | - | - | - | Disabled khi loading=true | Submit form, gửi handleRegister() |
| S03-ITM-05 | Error Message | Alert | Output | string | null | No | - | - | Thông báo lỗi Firebase (email trọng, password yếu...) |
| S03-ITM-06 | Login Link | Link | Input | - | - | No | - | - | Navigate → S-02 |
| S03-ITM-07 | Back to Home Link | Link | Input | - | - | No | - | - | Navigate → S-01 |

---

### S-04: Home Page ? Component Description

| Item ID | Item Name | Item Type | I/O | Data Type | Initial Value | Required | Max Length | Validation Rules | Mô tả |
|---------|-----------|-----------|-----|-----------|---------------|----------|-----------|-----------------|-------|
| S04-ITM-01 | User Display Name | Label | Output | string | user.displayName | - | - | - | Tên user từ Firebase Auth |
| S04-ITM-02 | User Role Badge | Badge | Output | string | role | - | - | Enum: student/admin | Badge hiển thị role |
| S04-ITM-03 | Enrolled Courses Grid | List | Output | Course[] | [] | - | - | Filter theo enrollments | Danh sách khóa học ?? ghi danh |
| S04-ITM-04 | Course Progress Bar | ProgressBar | Output | number (0-100) | 0 | - | - | Tính từ completedCount/videoCount | Thanh tiến độ học |
| S04-ITM-05 | Progress Percentage | Label | Output | number | 0 | - | - | Làm trên theo Math.round | Hiển thị % hoàn thành |
| S04-ITM-06 | Continue Button | Button/Link | Input | - | - | No | - | - | Navigate → S-05 (course detail) |
| S04-ITM-07 | Explore Button | Button | Input | - | - | No | - | - | Navigate → S-01 (khi chưa có khóa học) |
| S04-ITM-08 | Admin Panel Button | Button | Input | - | - | No | - | Visible only when role=admin | Navigate → S-06 |
| S04-ITM-09 | Loading Spinner | Spinner | Output | boolean | true | - | - | - | Hiển thị khi đang fetch data |

---

### S-05: Course Detail Page ? Component Description

| Item ID | Item Name | Item Type | I/O | Data Type | Initial Value | Required | Max Length | Validation Rules | Mô tả |
|---------|-----------|-----------|-----|-----------|---------------|----------|-----------|-----------------|-------|
| S05-ITM-01 | Back Button | Button | Input | - | - | No | - | - | Navigate về trang trước |
| S05-ITM-02 | Progress Label | Label | Output | string | "0% hoàn thành" | - | - | - | Hiển thị % tiến độ khóa học |
| S05-ITM-03 | Sidebar Toggle (Mobile) | Button | Input | - | - | No | - | - | Toggle sidebar trên mobile |
| S05-ITM-04 | Session/Lesson Tree | TreeView | Output | Session[], Video[] | [] | - | - | Sắp xếp theo orderIndex | Cây phân cấp session → bài học |
| S05-ITM-05 | Lesson Item | ListItem | Input/Output | Video | - | - | - | - | Click → load nội dung; icon: ?/??/?/? |
| S05-ITM-06 | Mark Complete Button | Button | Input | - | - | No | - | - | Toggle videoProgress; disabled nếu chưa ghi danh |
| S05-ITM-07 | Video Player | VideoPlayer | Output | string (URL) | null | - | - | - | Hiển thị cho lesson type=video |
| S05-ITM-08 | Markdown Renderer | RichText | Output | string | "" | - | - | - | Render content markdown cho type=text |
| S05-ITM-09 | Quiz Block | QuizItem | Input/Output | BlockQuiz[] | [] | - | - | - | Hiển thị câu hỏi, nhận lđa chọn, kiểm tra ??p ?n |
| S05-ITM-10 | Audio Player | AudioPlayer | Output | BlockAudio[] | [] | - | - | - | HTML5 audio controls |
| S05-ITM-11 | Vocabulary Table | Table | Output | BlockVocabularyGroup[] | [] | - | - | Collapsible | Bảng từ vựng có thể thu gọn, TTS (Text-to-Speech) |
| S05-ITM-12 | Grammar Block | Card | Output | BlockGrammar[] | [] | - | - | - | Hiển thị cách dùng, giải thích, về d? |
| S05-ITM-13 | Expandable Image | Image | Output | BlockImage[] | [] | - | - | Có thể toggle ?n/hiện | Hình ảnh minh hđa có caption |
| S05-ITM-14 | Contact Modal Button | Button | Input | - | - | No | - | Visible if not enrolled | "Liên hệ Admin ?? ghi danh" → M-06 |
| S05-ITM-15 | Language Switcher | DropdownButton | Input/Output | string | browser lang | No | - | - | Đôi ngôn ngữ xem nội dung |

---

### S-06-A: Admin ? Course Management ? Component Description

| Item ID | Item Name | Item Type | I/O | Data Type | Initial Value | Required | Max Length | Validation Rules | Mô tả |
|---------|-----------|-----------|-----|-----------|---------------|----------|-----------|-----------------|-------|
| S06A-ITM-01 | Sidebar Nav | Navigation | Input | string (tab) | 'courses' | - | - | - | Chuyển giữa tab courses/users |
| S06A-ITM-02 | Course Search Input | TextField | Input | string | "" | No | 255 | - | Lúc danh sách khóa học theo tiêu đề |
| S06A-ITM-03 | Create Course Button | Button | Input | - | - | No | - | - | Mở M-01 (Create Course Modal) |
| S06A-ITM-04 | Course Card Grid | List | Output | Course[] | [] | - | - | Filter by searchTerm | Grid 3 cột các khóa học |
| S06A-ITM-05 | Edit Course Button | Button | Input | Course | - | No | - | - | Mở M-01 (Edit mode) với data khóa học |
| S06A-ITM-06 | Delete Course Button | Button | Input | Course | - | No | - | - | Mở M-04 (Confirm Delete) |
| S06A-ITM-07 | Manage Videos Button | Button | Input | Course | - | No | - | - | Mở Video Manager Panel bạn phải |
| S06A-ITM-08 | Video Manager Panel | Panel/Drawer | Output | Video[] | [] | - | - | - | Danh sách video theo khóa học |
| S06A-ITM-09 | Add Video Button | Button | Input | - | - | No | - | - | Mở M-02 (Create Video Modal) |
| S06A-ITM-10 | Edit Video Button | Button | Input | Video | - | No | - | - | Mở M-02 (Edit mode) |

---

### S-06-B: Admin ? User Management ? Component Description

| Item ID | Item Name | Item Type | I/O | Data Type | Initial Value | Required | Max Length | Validation Rules | Mô tả |
|---------|-----------|-----------|-----|-----------|---------------|----------|-----------|-----------------|-------|
| S06B-ITM-01 | User Search Input | TextField | Input | string | "" | No | 255 | - | Lúc danh sách user theo tên/email (max 10 kết quả) |
| S06B-ITM-02 | User List | ListBox | Input/Output | AppUser[] | [] | - | - | Top 10 filtered | Chọn user ?? xem/quản lý ghi danh |
| S06B-ITM-03 | Selected User Info | Card | Output | AppUser | null | - | - | - | Tên, email của user đang chọn |
| S06B-ITM-04 | Enrollment Counter | Badge | Output | string | "0/N KHÓA" | - | - | - | Số khđa ?? ghi danh / tên số khđa |
| S06B-ITM-05 | Course Enrollment Cards | CardGrid | Input/Output | Course[] + boolean[] | - | - | - | - | Mỗi card = 1 khóa học; click toggle ghi danh |
| S06B-ITM-06 | Enrolled Badge | Badge | Output | boolean | false | - | - | - | Hiển thị ? khi ?? ghi danh |
| S06B-ITM-07 | Create User Button | Button | Input | - | - | No | - | - | Mở M-05 (Create User Modal) |

---

### M-01: Create/Edit Course Modal ? Component Description

| Item ID | Item Name | Item Type | I/O | Data Type | Initial Value | Required | Max Length | Validation Rules | Mô tả |
|---------|-----------|-----------|-----|-----------|---------------|----------|-----------|-----------------|-------|
| M01-ITM-01 | Course Title (VI) | TextField | Input | string | "" | Yes | 200 | Không được rỗng | Tiêu đề tiếng Việt |
| M01-ITM-02 | Course Title (JA) | TextField | Input | string | "" | No | 200 | - | Tiêu đề tiếng Nhật |
| M01-ITM-03 | Description (VI) | Textarea (Markdown) | Input | string | "" | No | 5000 | Markdown support | Mô tả tiếng Việt, có preview tab |
| M01-ITM-04 | Description (JA) | Textarea (Markdown) | Input | string | "" | No | 5000 | Markdown support | Mô tả tiếng Nhật, có preview tab |
| M01-ITM-05 | Course Image Upload | FileInput | Input | File | null | No | 10MB | MIME: image/* | Upload Ảnh bìa khóa học |
| M01-ITM-06 | Image Preview | Image | Output | string (URL) | null | No | - | - | Xem trước ảnh trước khi lưu |
| M01-ITM-07 | Save Button | Button | Input | - | - | - | - | Disabled khi loading | Gửi addCourse() hoặc updateCourse() |
| M01-ITM-08 | Cancel Button | Button | Input | - | - | No | - | - | Đóng modal, không lưu |
| M01-ITM-09 | Error Message | Alert | Output | string | null | No | - | - | Thông báo lỗi |

---

### M-05: Create User Modal ? Component Description

| Item ID | Item Name | Item Type | I/O | Data Type | Initial Value | Required | Max Length | Validation Rules | Mô tả |
|---------|-----------|-----------|-----|-----------|---------------|----------|-----------|-----------------|-------|
| M05-ITM-01 | Display Name | TextField | Input | string | "" | Yes | 100 | Không được rỗng | Tên hiển thị của tài khoản mỗi |
| M05-ITM-02 | Email | TextField | Input | string | "" | Yes | 255 | Format email; Firebase kiểm tra trọng | Email tài khoản mỗi |
| M05-ITM-03 | Password | PasswordField | Input | string | "" | Yes | 128 | Tối thiểu 6 ký tự | Mật khẩu ban đầu |
| M05-ITM-04 | Create Button | Button | Input | - | - | - | - | Disabled khi processing | Gửi adminCreateUserAndProfile() |
| M05-ITM-05 | Error Alert | Alert | Output | string | null | No | - | - | Lỗi tạo user |

---

## Phần 5: Event Description

### S-01: Landing Page

---

**Screen ID:** S-01 | **Screen Name:** Landing Page

| Thông tin | Chi tiết |
|-----------|---------|
| **Event ID** | EVT-S01-001 |
| **Event Name** | onClickCourseCard |
| **Input** | courseId: string |
| **Validation** | courseId phải tồn tại trong danh sách courses |
| **Event Process** | 1. Ghi nhận courseId được click<br>2. Gửi `onNavigate('detail', courseId)`<br>3. Update URL thành `/detail/{courseId}`<br>4. Render S-05 (CourseDetailPage) |
| **Output** | Chuyển hướng đến S-05 |
| **Next Screen** | S-05 |

---

| Thông tin | Chi tiết |
|-----------|---------|
| **Event ID** | EVT-S01-002 |
| **Event Name** | onClickEnrollButton |
| **Input** | user: User hoặc null |
| **Validation** | - |
| **Event Process** | 1. Kiểm tra trạng thái đăng nhập<br>2. Nếu chưa login → navigate('login')<br>3. Nếu ?? login → setShowContactModal(true) → hiển thị M-06 |
| **Output** | Navigate S-02 hoặc hiển thị M-06 |
| **Next Screen** | S-02 (nếu chưa login) / M-06 (nếu ?? login) |

---

| Thông tin | Chi tiết |
|-----------|---------|
| **Event ID** | EVT-S01-003 |
| **Event Name** | onClickLogout |
| **Input** | - |
| **Validation** | User phải đang authenticated |
| **Event Process** | 1. Gửi `handleSignOut()` → Firebase signOut()<br>2. AuthStateChanged listener trigger → setUser(null)<br>3. Navigate về `/` (landing) |
| **Output** | đăng xuất thành công, redirect về Landing |
| **Next Screen** | S-01 (reload state) |

---

### S-02: Login Page

---

| Thông tin | Chi tiết |
|-----------|---------|
| **Event ID** | EVT-S02-001 |
| **Event Name** | onSubmitLoginForm |
| **Input** | email: string, password: string |
| **Validation** | 1. email không rỗng; 2. format email hợp lệ; 3. password không rỗng; 4. Firebase Auth validation |
| **Event Process** | 1. setLoading(true), setError(null)<br>2. Gửi `handleLogin(email, password)` → Firebase signInWithEmailAndPassword()<br>3. Nếu thành công: AuthStateChanged trigger → ??c role từ Firestore<br>4. Nếu role=admin → navigate('admin')<br>5. Nếu role=student → navigate('home')<br>6. Nếu lỗi: setError(message theo error code) |
| **Output** | Thành công → navigate tương ứng role; Lỗi → hiển thị error message |
| **Next Screen** | S-04 (student) / S-06 (admin) |

---

### S-03: Register Page

---

| Thông tin | Chi tiết |
|-----------|---------|
| **Event ID** | EVT-S03-001 |
| **Event Name** | onSubmitRegisterForm |
| **Input** | displayName: string, email: string, password: string |
| **Validation** | 1. displayName không rỗng; 2. email format hợp lệ; 3. password ? 6 k? từ; 4. Firebase kiểm tra email trọng |
| **Event Process** | 1. setLoading(true), setError(null)<br>2. Gửi `handleRegister(email, password, displayName)`<br>3. Firebase createUserWithEmailAndPassword()<br>4. Cập nhật displayName vềo Firebase Auth profile<br>5. Tạo document user trong Firestore với role='student'<br>6. Nếu thành công → navigate('login')<br>7. Nếu lỗi → setError(message) |
| **Output** | Tạo tài khoản thành công → navigate S-02; Lỗi → hiển thị lỗi |
| **Next Screen** | S-02 |

---

### S-04: Home Page

---

| Thông tin | Chi tiết |
|-----------|---------|
| **Event ID** | EVT-S04-001 |
| **Event Name** | onPageLoad |
| **Input** | userId: string |
| **Validation** | userId phải tồn tại (auth guard) |
| **Event Process** | 1. Subscribe `subscribeToUserEnrollments(userId)` → lấy danh sách courseId ?? ghi danh<br>2. Subscribe `subscribeToCourses()` → lấy tất cả courses<br>3. Subscribe `subscribeToAllUserProgress(userId)` → lấy map tiến độ {courseId: completedCount}<br>4. Filter courses theo enrollments<br>5. Tênh progress% = Math.round(completed/total * 100) |
| **Output** | Hiển thị danh sách khóa học ?? ghi danh với thanh tiến độ |
| **Next Screen** | - |

---

| Thông tin | Chi tiết |
|-----------|---------|
| **Event ID** | EVT-S04-002 |
| **Event Name** | onClickCourseCard |
| **Input** | courseId: string |
| **Validation** | course phải nằm trong enrolledCourses |
| **Event Process** | 1. Gửi `onNavigate('detail', courseId)` |
| **Output** | Navigate ??n S-05 |
| **Next Screen** | S-05 |

---

### S-05: Course Detail Page

---

| Thông tin | Chi tiết |
|-----------|---------|
| **Event ID** | EVT-S05-001 |
| **Event Name** | onSelectLesson |
| **Input** | video: Video |
| **Validation** | 1. Nếu user chưa ghi danh → chọn, hiển thị M-06 hoặc redirect S-02<br>2. video phải tồn tại trong danh sách |
| **Event Process** | 1. setSelectedVideo(video)<br>2. Scroll main content về đều<br>3. Render content theo video.type:<br>   - 'video': render VideoPlayer với video.videoUrl<br>   - 'text': render ReactMarkdown với video.content<br>   - 'quiz': render Quiz UI từ video.quizData (JSON parse)<br>   - 'audio': render AudioPlayer + Markdown content<br>   - 'custom': render LessonBlocks từ video.blockData |
| **Output** | Hiển thị nội dung bài học tương ứng |
| **Next Screen** | - |

---

| Thông tin | Chi tiết |
|-----------|---------|
| **Event ID** | EVT-S05-002 |
| **Event Name** | onToggleMarkComplete |
| **Input** | videoId: string, courseId: string, currentCompleted: boolean |
| **Validation** | 1. User phải ?? ghi danh<br>2. userId phải tồn tại |
| **Event Process** | 1. Gửi `toggleVideoProgress(userId, courseId, videoId, !currentCompleted)`<br>2. Nếu completed=true → setDoc vềo `users/{uid}/progress/{videoId}`<br>3. Nếu completed=false → deleteDoc<br>4. Listener cập nhật completedIds → tênh lỗi progress% |
| **Output** | Cập nhật icon bài học (?/?), cập nhật progress bar |
| **Next Screen** | - |

---

| Thông tin | Chi tiết |
|-----------|---------|
| **Event ID** | EVT-S05-003 |
| **Event Name** | onSubmitQuiz (Quiz Inline) |
| **Input** | selectedIndex: number, quiz: BlockQuiz |
| **Validation** | selectedIndex phải trong range [0, answers.length-1] |
| **Event Process** | 1. setSubmitted(true)<br>2. So sảnh selectedIndex với quiz.correctIndex<br>3. Hiển thị kết quả: động (xanh) / sai (??)<br>4. Nếu có explanation → hiển thị giải thích |
| **Output** | Highlight ??p ?n động/sai, hiển thị giải thích |
| **Next Screen** | - |

---

### S-06-A: Admin ? Course Management

---

| Thông tin | Chi tiết |
|-----------|---------|
| **Event ID** | EVT-S06A-001 |
| **Event Name** | onSaveCourse (Create/Update) |
| **Input** | title: {vi, ja}, description: {vi, ja}, imageFile: File|null, imageUrl: string |
| **Validation** | 1. title.vi không được rỗng<br>2. Nếu imageFile tồn tại: MIME phải l? image/*; kích thước ≤ 10MB |
| **Event Process** | **[Tạo mới]**<br>1. Nếu có imageFile → gửi uploadCourseImage() → nhận imageUrl từ Firebase Storage<br>2. Gửi addCourse({title: {vi, ja}, description: {vi, ja}, imageUrl, adminId})<br>3. Firestore từ tên videoCount=0, set timestamps<br>4. Đóng modal, refresh danh sách<br>**[Cập nhật]**<br>1. Nếu thay ảnh mỗi → upload ảnh mỗi trước<br>2. Gửi updateCourse(courseId, {title, description, imageUrl})<br>3. Đóng modal |
| **Output** | Course đặc tả/cập nhật, modal động, danh sách refresh realtime |
| **Next Screen** | S-06-A |

---

| Thông tin | Chi tiết |
|-----------|---------|
| **Event ID** | EVT-S06A-002 |
| **Event Name** | onConfirmDeleteCourse |
| **Input** | courseId: string |
| **Validation** | courseId phải tồn tại |
| **Event Process** | 1. Gửi `deleteCourse(courseId)` (batch delete)<br>2. Xóa tất cả video documents trong sub-collection<br>3. Xóa files trong Firebase Storage (Ảnh bìa, video files)<br>4. Xóa Course document<br>5. động M-04 |
| **Output** | Khóa học về toàn bộ dữ liệu liên quan bộ xóa vĩnh viễn |
| **Next Screen** | S-06-A |

---

| Thông tin | Chi tiết |
|-----------|---------|
| **Event ID** | EVT-S06A-003 |
| **Event Name** | onSaveVideo (Create/Update) |
| **Input** | sessionId, title, type (LessonType), content/videoUrl/audioUrl/blockData từy type, files: File[] |
| **Validation** | 1. sessionId không được rỗng ("Vui lầng chọn Session")<br>2. title không được rỗng<br>3. Nếu type=video: phải có file video<br>4. Nếu type=audio: phải có file audio |
| **Event Process** | 1. setUploading(true)<br>2. Nếu có file: uploadBytesResumable() → cập nhật progress bar<br>3. Sau khi upload xong: getDownloadURL()<br>4. Gửi addVideo() hoặc updateVideo() với Đây ?? data<br>5. onVideoCreated() → Đóng modal, refresh VideoList |
| **Output** | Bài học đặc tả/cập nhật, tự động cập nhật videoCount của Course về Session |
| **Next Screen** | S-06-A |

---

### S-06-B: Admin ? User Management

---

| Thông tin | Chi tiết |
|-----------|---------|
| **Event ID** | EVT-S06B-001 |
| **Event Name** | onCreateUser |
| **Input** | displayName: string, email: string, password: string |
| **Validation** | 1. displayName không rỗng; 2. email format hợp lệ; 3. password ? 6 k? từ; 4. Firebase check email trọng |
| **Event Process** | 1. Gửi adminCreateUserAndProfile() ? số dùng Firebase Secondary App<br>2. Secondary App tạo user Firebase Auth mở không logout admin hiện tại<br>3. updateProfile() với displayName<br>4. setDoc() vềo Firestore với role='student'<br>5. signOut() khỏi Secondary App<br>6. động M-05, reset form |
| **Output** | Tài khoản học viên mỗi đặc tả, xuất hiện trong danh sách |
| **Next Screen** | S-06-B |

---

| Thông tin | Chi tiết |
|-----------|---------|
| **Event ID** | EVT-S06B-002 |
| **Event Name** | onToggleEnrollment |
| **Input** | selectedUserId: string, courseId: string |
| **Validation** | selectedUserId phải được chọn; không đang processing |
| **Event Process** | 1. setIsProcessing(true)<br>2. Kiểm tra isCurrentlyEnrolled = userEnrollments.includes(courseId)<br>3. Nếu ?? ghi danh → gửi unenrollUser(userId, courseId) → deleteDoc<br>4. Nếu chưa ghi danh → gửi enrollUser(userId, courseId) → setDoc với status='active'<br>5. Listener từ cập nhật userEnrollments |
| **Output** | Ghi danh/Hủy ghi danh realtime, badge cập nhật ngay |
| **Next Screen** | - |

---

## Phần 6: Data Structure Definition

### 6.1 Bảng Quản Lý Data Structure List

| ID | Tên Cấu Trúc | Mục đích | Màn Hình Liên Quan | Firestore Path |
|----|-------------|---------|-------------------|---------------|
| DS-01 | Course | Thông tin khóa học | S-01, S-04, S-05, S-06-A | `artifacts/video-hub-prod-id/public/data/courses/{courseId}` |
| DS-02 | Session | Phân cấp chương/phiên học | S-05, M-03 | `.../courses/{courseId}/sessions/{sessionId}` |
| DS-03 | Video (Lesson) | Nội dung bài học | S-05, S-06-A, M-02 | `.../courses/{courseId}/videos/{videoId}` |
| DS-04 | AppUser | Thông tin người dùng | S-06-B, S-02, S-03 | `artifacts/video-hub-prod-id/public/data/users/{uid}` |
| DS-05 | Enrollment | Ghi danh học viên | S-01, S-04, S-05, S-06-B | `artifacts/video-hub-prod-id/public/data/enrollments/{userId_courseId}` |
| DS-06 | Progress | Tiến độ học của user | S-04, S-05 | `artifacts/video-hub-prod-id/users/{uid}/progress/{videoId}` |
| DS-07 | MultilingualField | Cấu trúc đa ngôn ngữ | Tất cả màn hình | Embedded trong Course, Video |
| DS-08 | LessonBlock | Block nội dung bài custom | S-05, M-02 | Embedded trong Video.blockData |

---

### 6.2 Chi Tiết Data Structure

#### DS-01: Course

```typescript
interface Course {
    id: string;                        // Document ID (auto-generated Firestore)
    title: MultilingualField;          // Tiêu đề đa ngôn ngữ (required)
    description: MultilingualField;    // Mô tả (markdown, required)
    createdAt: number;                 // Timestamp milliseconds
    updatedAt: number;                 // Timestamp milliseconds
    adminId: string;                   // UID của admin tạo
    videoCount: number;                // Tên số video (auto-maintained)
    imageUrl?: string;                 // URL Ảnh bìa (Firebase Storage hoặc placeholder)
}
```

**Validation Rules:**
- `title.vi`: Bắt buộc, từi đa 200 k? từ
- `title.ja`: Từy chọn, từi đa 200 k? từ
- `imageUrl`: Nếu không có → default placeholder `https://placehold.co/600x400/818CF8/FFFFFF?text=Course`
- `videoCount`: ?đặc tả động tên/giảm khi thêm/xóa Video

---

#### DS-02: Session

```typescript
interface Session {
    id: string;
    courseId: string;
    title: string;           // Tên chương/phiên học
    orderIndex: number;      // Thứ tự hiển thị (ascending)
    videoCount: number;      // Số bài trong session (auto-maintained)
    parentId: string | null; // H? tr? cấu trúc session lầng nhau
    createdAt: number;
}
```

**Validation Rules:**
- `title`: Bắt buộc, không rỗng
- `orderIndex`: Integer ? 0, dùng ?? sort
- `parentId`: null = session gốc; có giá trị = session con (sub-chapter)

---

#### DS-03: Video (Lesson)

```typescript
type LessonType = 'video' | 'quiz' | 'text' | 'custom' | 'audio';

interface Video {
    id: string;              // UUID v4 (pre-generated)
    courseId: string;        // Reference ??n Course
    sessionId: string;       // Reference ??n Session
    title: string;           // Tiêu đề bài học
    adminId: string;         // UID admin tạo
    createdAt: number;
    type?: LessonType;       // Loại bài học (default: 'video')
    videoUrl?: string;       // URL video (cho type='video')
    storagePath?: string;    // đường dẫn Storage (?? xóa file sau)
    contentừ: string;        // Nội dung text/markdown (type='text', 'audio')
    quizData?: string;       // JSON string quiz (type='quiz')
    audioUrl?: string;       // URL audio (type='audio')
    blockData?: LessonBlock[]; // Mảng blocks (type='custom')
}
```

---

#### DS-04: AppUser

```typescript
interface AppUser {
    uid: string;             // Firebase Auth UID
    displayName: string;     // Tên hiển thị
    email: string;           // Email đăng nhập
    role: 'admin' | 'student'; // Quyền truy cấp
    createdAt: number;       // Timestamp
}
```

**Validation Rules:**
- `role`: Enum `admin | student`; mục ?ảnh khi đăng ký = `student`
- Admin chế độ được set thủ công trong Firestore

---

#### DS-05: Enrollment

```typescript
interface Enrollment {
    userId: string;          // UID học viên
    courseId: string;        // ID khóa học
    status: 'active' | 'completed' | 'pending';
    enrolledAt: Date;        // Ngày ghi danh
}
// Document ID: `{userId}_{courseId}`
```

---

#### DS-06: Progress

```typescript
interface Progress {
    videoId: string;         // ID bài học ?? hoàn thành
    courseId: string;        // ID khóa học
    completed: boolean;      // Trạng thái hoàn thành
    updatedAt: Timestamp;
}
// Path: users/{uid}/progress/{videoId}
```

---

#### DS-07: MultilingualField

```typescript
interface LocalizedText {
    vi: string;    // Tiếng Việt (bắt buộc - ngôn ngữ gốc)
    ja?: string;   // Tiếng Nhật (từy chọn)
    en?: string;   // Tiếng Anh (từy chọn, ?? sau)
}

type MultilingualField = string | LocalizedText;
// H? tr? backward compatibility: có thể l? string đơn giản (data có)
```

**Helper function `tr_h(field)`:**
- Nhận `MultilingualField`
- Tr? về chuỗi ngôn ngữ hiện tại của i18n, fallback về `vi`

---

#### DS-08: LessonBlock (cho type='custom')

```typescript
interface LessonBlock {
    id: string;                         // UUID
    description?: string;               // Mô tả block (Markdown)
    audiosố: BlockAudio[];              // Danh sách audio
    imagesố: BlockImage[];              // Danh sách hình ảnh
    quizzesố: BlockQuiz[];              // Danh sách câu hỏi
    videosố: BlockVideo[];              // Danh sách video clip
    vocabularyGroupsố: BlockVocabularyGroup[]; // Nhóm từ vựng
    grammarsố: BlockGrammar[];          // điểm ngữ pháp
    grammarTitle?: string;
}

interface BlockQuiz {
    id: string;
    question: string;
    answers: string[];
    correctIndex: number;
    explanation?: string;
}

interface BlockVocabulary {
    id: string;
    word: string;            // Từ vựng (tiếng Anh/Nhật)
    ipa: string;             // Phiên âm IPA
    meaningVi: string;       // Nghđa tiếng Việt
    meaningJa: string;       // Nghđa tiếng Nhật
    note?: string;           // Ghi chú thêm
}

interface BlockGrammar {
    id: string;
    usage: string;           // Cách dùng
    explanationVi: string;   // Giải thích tiếng Việt
    explanationJa: string;   // Giải thích tiếng Nhật
    example: string;         // Câu về d?
}
```

---

## Phần 7: CSV Layout Definition

### 7.1 Bảng Quản Lý CSV Layout List

| CSV ID | Tên File | Loại | Event Liên Quan | Mởn Hình | Mở Từ |
|--------|---------|------|----------------|---------|-------|
| CSV-01 | users_export.csv | Export | EVT-S06B-EXPORT | S-06-B | Xuất danh sách học viên |
| CSV-02 | enrollments_export.csv | Export | EVT-S06B-ENROLL-EXPORT | S-06-B | Xuất danh sách ghi danh |
| CSV-03 | progress_export.csv | Export | EVT-S05-PROGRESS-EXPORT | S-05 / S-06 | Xuất tiến độ học viên |

> **Lưu ý:** Hệ thống hiện tại chưa implement chức năng Export CSV. Đây là định nghĩa layout cho tính năng tương lai. Cần bổ sung vềo roadmap phụt tri?n.

---

### 7.2 CSV Layout Definition

#### CSV-01: users_export.csv

**Mục đích:** Admin xuất danh sách tất cả học viên trong hệ thống

| STT | Field Name | Header Label | Data Type | Format | Required | Mở Từ |
|-----|-----------|-------------|---------|--------|----------|-------|
| 1 | uid | User ID | string | UUID | Yes | Firebase Auth UID |
| 2 | displayName | Tên hiển thị | string | text | Yes | Tên của học viên |
| 3 | email | Email | string | email | Yes | Email đăng nhập |
| 4 | role | Vai trò | string | enum: admin/student | Yes | Quyền trong hệ thống |
| 5 | createdAt | Ngày tạo | string | YYYY-MM-DD HH:mm:ss | Yes | Ngày đăng ký tài khoản |

**Sample:**
```
User ID,Tên hiển thị,Email,Vai trò,Ngày tạo
abc123,Nguyên Vền A,nguyenvana@email.com,student,2025-01-15 09:30:00
def456,Trên Th? B,tranthib@email.com,student,2025-02-20 14:00:00
```

---

#### CSV-02: enrollments_export.csv

**Mục đích:** Admin xuất danh sách ghi danh (ai học khđa nào)

| STT | Field Name | Header Label | Data Type | Format | Required | Mở Từ |
|-----|-----------|-------------|---------|--------|----------|-------|
| 1 | userId | User ID | string | UUID | Yes | Firebase Auth UID |
| 2 | userDisplayName | Tên học viên | string | text | Yes | Tên hiển thị |
| 3 | userEmail | Email | string | email | Yes | Email học viên |
| 4 | courseId | Course ID | string | UUID | Yes | ID khóa học |
| 5 | courseTitle | Tên khóa học | string | text | Yes | Tiêu đề khóa học (vi) |
| 6 | status | Trạng thái | string | enum: active/completed/pending | Yes | Trạng thái ghi danh |
| 7 | enrolledAt | Ngày ghi danh | string | YYYY-MM-DD HH:mm:ss | Yes | Ngày ghi danh |

---

#### CSV-03: progress_export.csv

**Mục đích:** Xuất báo cáo tiến độ học viên

| STT | Field Name | Header Label | Data Type | Format | Required | Mở Từ |
|-----|-----------|-------------|---------|--------|----------|-------|
| 1 | userId | User ID | string | UUID | Yes | Firebase Auth UID |
| 2 | userDisplayName | Tên học viên | string | text | Yes | - |
| 3 | courseId | Course ID | string | UUID | Yes | - |
| 4 | courseTitle | Tên khóa học | string | text | Yes | - |
| 5 | totalVideos | Tên bài học | number | integer | Yes | videoCount của Course |
| 6 | completedVideos | Bài ?? hoàn thành | number | integer | Yes | ?âm từ Progress docs |
| 7 | progressPercent | Tiến độ (%) | number | 0-100 (2 decimal) | Yes | completedVideos/totalVideos * 100 |
| 8 | lastUpdated | Cập nhật cuối | string | YYYY-MM-DD HH:mm:ss | No | Timestamp bài học cuối công |

---

## Phần 8: Basic Design Verification & Requirement Mapping

### 8.1 IPA External Design Checklist

#### A. Completeness (完全性)

| # | Tiêu chí IPA | Trạng thái | Ghi chú |
|---|-------------|-----------|--------|
| 1 | Tất cả màn hình được định nghĩa trong Screen List | ? | 6 màn hình chính + 6 modal |
| 2 | Luồng chuyển màn hình được mô tả Đây ?? | ? | Phần 2: Screen Transition |
| 3 | Layout design cho tất cả màn hình | ? | ASCII art từi Phần 3 |
| 4 | Component specification cho tất cả màn hình | ? | Phần 4 |
| 5 | Event description cho tất cả tương tác chính | ? | Phần 5 |
| 6 | Data structure definition | ? | Phần 6 - 8 DS |
| 7 | Validation rules được định nghĩa | ? | Trong tên Item/Event |
| 8 | Error handling được mô tả | ? | Error messages trong Events |
| 9 | CSV layout (nếu có import/export) | ?? | Chưa implement trong code; ?? định nghĩa layout tương lai |

#### B. Consistency (一貫性)

| # | Tiêu chí IPA | Trạng thái | Ghi chú |
|---|-------------|-----------|--------|
| 1 | ID màn hình nhất quán (S-01 ??n S-06) | ? | Dùng thàng nhật toàn document |
| 2 | Component ID nhất quán (SXX-ITM-XX) | ? | - |
| 3 | Event ID nhất quán (EVT-SXX-XXX) | ? | - |
| 4 | Data type nhất quán với TypeScript interfaces | ? | Map ??n actual code |
| 5 | i18n keys nhất quán với `src/locales/vi.ts` | ? | Verified against code |
| 6 | Auth Guard Rules nhất quán với App.tsx routing | ? | - |

#### C. Traceability (トレーサビリティ)

| Feature ID | Mô tả Feature | Screen | Event | Data Structure |
|-----------|-------------|--------|-------|---------------|
| FR-01 | Xem danh sách khóa học (public) | S-01 | EVT-S01-001 | DS-01 |
| FR-02 | Điều hướng Đăng nhập/Đăng ký | S-01 | EVT-S01-003 | - |
| FR-03 | Liên hệ ghi danh | S-01, S-05, M-06 | EVT-S01-002 | - |
| FR-04 | đăng nhập | S-02 | EVT-S02-001 | DS-04 |
| FR-05 | Xử lý lỗi authentication | S-02 | EVT-S02-001 | - |
| FR-06 | đăng ký tài khoản | S-03 | EVT-S03-001 | DS-04 |
| FR-07 | Xem khóa học ?? ghi danh | S-04 | EVT-S04-001 | DS-01, DS-05 |
| FR-08 | Hiển thị tiến độ học | S-04 | EVT-S04-001 | DS-06 |
| FR-09 | Điều hướng vào khóa học | S-04 | EVT-S04-002 | - |
| FR-10 | Xem danh sách bài học | S-05 | EVT-S05-001 | DS-02, DS-03 |
| FR-11 | Xem nội dung bài học (5 loại) | S-05 | EVT-S05-001 | DS-03, DS-08 |
| FR-12 | Đánh dấu hoàn thành bài | S-05 | EVT-S05-002 | DS-06 |
| FR-13 | Làm quiz inline | S-05 | EVT-S05-003 | DS-08 |
| FR-14 | Xem từ vựng/ngữ pháp | S-05 | EVT-S05-001 | DS-08 |
| FR-15 | Quản lý khóa học (CRUD) | S-06-A, M-01, M-04 | EVT-S06A-001, EVT-S06A-002 | DS-01 |
| FR-16 | Quản lý bài học (CRUD) | S-06-A, M-02 | EVT-S06A-003 | DS-03 |
| FR-17 | Quản lý Session | S-06-A, M-03 | - | DS-02 |
| FR-18 | Quản lý học viên | S-06-B, M-05 | EVT-S06B-001 | DS-04 |
| FR-19 | Ghi danh/Hủy ghi danh | S-06-B | EVT-S06B-002 | DS-05 |
| FR-20 | đa ngôn ngữ (vi/ja/en) | Tất cả | - | DS-07 |

---

### 8.2 Các điểm Cần Lưu ý / Rủi Ro

| # | điểm cần lưu ý | Mục ?? | ?? xuất |
|---|---------------|--------|--------|
| 1 | **Export CSV chưa implement**: Hệ thống chưa có chức năng xuất báo cáo | Medium | Bổ sung vềo backlog; xem CSV layout từi Phần 7 |
| 2 | **Session nesting**: H? tr? `parentId` những UI CourseDetail chỉ render 2 cấp | Low | Xác nhận yêu cầu có cần >2 cấp không |
| 3 | **Role admin set thủ công**: Không có UI ?? thay đổi role user (admin/student) | Medium | Cần nhưc thêm tính năng Đôi role trong S-06-B |
| 4 | **Video URL vs Upload**: Type 'video' h? tr? có upload trực tiếp về YouTube URL những UI chỉ có upload file | Low | Cần xác nhận yêu cầu h? tr? embed YouTube |
| 5 | **Enrollment thủ công**: Học viên không thứ tự ghi danh, phải qua Admin | High (UX) | Đây là thiết kế chức năng ? ? cần document r? trong user guide |
| 6 | **Progress data path**: Progress lưu ý `users/{uid}/progress/` (private path) những Enrollment ? `public/data/enrollments/` | Low | Firestore rules cần được cấu hình phụ hợp |
| 7 | **i18n title.ja fallback**: Nếu `title.ja` rỗng, `tr_h()` fallback về `title.vi` | Low | đảm bảo UX nhất quán cho user Nhật Bạn |
| 8 | **Mobile sidebar**: S-05 có sidebar toggle trên mobile những cần kiểm tra UX trên màn hình như | Low | Test trên các breakpoints: 375px, 768px, 1200px |

---

### 8.3 Coverage Summary

| Hạng mục | Tên số | ?? phụ trong BD | Từ l? |
|---------|--------|----------------|-------|
| Screens (chính) | 6 | 6 | 100% |
| Modals | 6 | 6 | 100% |
| Feature Requirements | 20 | 20 | 100% |
| Data Structures | 8 | 8 | 100% |
| Event Descriptions | 12+ | 12 | ~90% (minor events chưa mô tả) |
| CSV Layouts | 3 (tương lai) | 3 | 100% (?? định nghĩa) |

---

*Tài liệu này đặc tả dđa trên phần từch source code d? ?n VideoHub từi `src/` về tuỳn th? chuẩn IPA External Design (外部設計). Mỗi thay đổi yêu cầu cần được cập nhật động bộ vềo tài liệu này ?? đảm bảo tênh traceability.*
