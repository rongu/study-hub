# TÀI LIỆU YÊU CẦU ĐA NGÔN NGỮ (MULTILANGUAGE REQUIREMENTS)

**D? ?n:** VideoHub  
**Phiên bản tài liệu:** 1.0.0  
**Ngày tạo:** 2026-05-01  
**Phạm vi:** Toàn bộ hệ thống ? UI strings, nội dung khóa học, bảng từ vựng, bảng ngữ pháp

---

## MỤC LỤC

1. [Tổng Quan Kiến Trúc Đa Ngôn Ngữ](#1-tên-quan-kiến-trực-đa-ngôn-ngữ)
2. [Layer 1 – UI String Translation (i18next)](#2-layer-1--ui-string-translation-i18next)
3. [Layer 2 – Nội Dung Khóa Học (MultilingualField)](#3-layer-2--nội-dung-khđa-học-multilingualfield)
4. [Layer 3 – Bảng Từ Vựng (VocabularySection)](#4-layer-3--bảng-từ-vựng-vocabularysection)
5. [Layer 4 – Bảng Ngữ Pháp (GrammarSection)](#5-layer-4--bảng-ng?-phụp-grammarsection)
6. [Bulk Import Markdown – Định Nghĩa Format](#6-bulk-import-markdown--định-nghĩa-format)
7. [Logic Hiển Thị Theo Ngôn Ngữ (Display Logic)](#7-logic-hiện-th?-theo-ngôn-ngữ-display-logic)
8. [Các Trường Chưa Đa Ngôn Ngữ (Gaps)](#8-các-trường-chưa-đa-ngôn-ngữ-gaps)
9. [Admin Input Requirements](#9-admin-input-requirements)
10. [Checklist Kiểm Tra Đa Ngôn Ngữ](#10-checklist-kiểm-tra-đa-ngôn-ngữ)

---

## 1. Tổng Quan Kiến Trúc Đa Ngôn Ngữ

Hệ thống VideoHub số dùng **hai lớp (layer) xử lý đa ngôn ngữ ??c lớp nhau**:

```
┌─────────────────────────────────────────────────────────────────────┐
│                     HỆ THỐNG ĐA NGÔN NGỮ                           │
│                                                                     │
│  LAYER 1: UI Strings                LAYER 2?4: Nội dung bài học    │
│  ┌───────────────────────────┐      ┌───────────────────────────┐  │
│  │  i18next + react-i18next  │      │   Firestore Data Fields   │  │
│  │  src/locales/vi.ts        │      │   MultilingualField        │  │
│  │  src/locales/ja.ts        │      │   BlockVocabulary          │  │
│  │  src/locales/en.ts        │      │   BlockGrammar             │  │
│  │                           │      │                            │  │
│  │  Ngôn ngữ h? tr?:         │      │  Ngôn ngữ h? tr?:         │  │
│  │  ? vi (Tiếng Việt) - gốc │      │  ? vi (bắt buộc)         │  │
│  │  ? ja (Tiếng Nhật)       │      │  ? ja (từy chọn)         │  │
│  │  ?? en (đăng ký những    │      │  ?? en (cấu trúc có sốn, │  │
│  │     không expose UI)       │      │     chưa dùng)            │  │
│  └───────────────────────────┘      └───────────────────────────┘  │
│                                                                     │
│  Trigger:  LanguageSwitcher (toggle VN ? JA)                       │
│  State:    i18n.language ('vi' | 'ja')                             │
│  Helper:   tr_h(field) ? resolve MultilingualField → string        │
└─────────────────────────────────────────────────────────────────────┘
```

### Các ngôn ngữ trong hệ thống

| Mở | Tên | Trạng thái | Ghi chú |
|----|-----|-----------|--------|
| `vi` | Tiếng Việt | ? Hoạt động ? Ngôn ngữ gốc | Bắt buộc trong mỗi trường dữ liệu; fallback khi không có ngôn ngữ khác |
| `ja` | Tiếng Nhật | ? Hoạt động | Từy chọn; fallback về `vi` nếu không có |
| `en` | Tiếng Anh | ?? Đã đăng ký những không expose | File `en.ts` tồn tại; `LocalizedText.en` có trong interface; LanguageSwitcher chỉ toggle VI/JA |

### LanguageSwitcher ? Hành vi thọc từ

**File:** `src/components/common/LanguageSwitcher.tsx`

```typescript
// Logic toggle hiện tại:
const newLang = currentLang === 'vi' ? 'ja' : 'vi';
// ?? EN không th? chọn từ UI
// ?? Nếu browser detect EN → getLabel() trả về 'VN', click số sang 'ja'
```

**Hiển thị nhận:**
| `i18n.language` | Label hiển thị | Click → Chuyển sang |
|----------------|----------------|---------------------|
| `vi` | `VN` | `ja` |
| `ja` | `JA` | `vi` |
| `en` (hoặc khác) | `VN` | `ja` |

---

## 2. Layer 1 – UI String Translation (i18next)

### 2.1 Cấu Hình

**File:** `src/i18n.ts`

```typescript
i18n
  .use(LanguageDetector)      // Từ động detect ngôn ngữ browser
  .use(initReactI18next)
  .init({
    resources: { vi, en, ja },
    fallbackLng: 'vi',        // Luôn fallback về Tiếng Việt
    interpolation: { escapeValue: false }
  });
```

### 2.2 Bảng Đây ?? Các Key i18n

Tất cả keys hiện có trong `src/locales/vi.ts`, `ja.ts`, `en.ts`:

#### Namespace: `nav`

| Key | VI | JA | EN | Màn hình số dùng |
|-----|----|----|-----|-----------------|
| `nav.home` | Trang chủ | ホーム | Home | S-04 Navbar |
| `nav.my_courses` | Khóa học của tôi | マイコース | My Courses | S-01, S-04 Navbar |
| `nav.explore` | Khám phá | 探索 | Explore | S-04 Navbar |
| `nav.login` | đăng nhập | ログイン | Login | S-01 Navbar |
| `nav.register` | Tham gia | 登録 | Join | S-01 Navbar |
| `nav.logout` | đăng xuất | ログアウト | Logout | S-01, S-04 Navbar |
| `nav.admin` | Quản trị | 管理 | Admin | S-04 Navbar (Admin only) |

#### Namespace: `landing`

| Key | VI | JA | EN | Màn hình |
|-----|----|----|-----|---------|
| `landing.hero_title` | Thư viện khóa học | コースライブラリ | Course Library | S-01 Hero |
| `landing.hero_subtitle` | Khám phá l? trênh... | プロフェッショナルな... | Discover professional... | S-01 Hero |
| `landing.enroll_now` | Ghi danh ngay | 今すぐ登録 | Enroll Now | S-01 Card |
| `landing.participated` | ?? tham gia | 参加済み | Enrolled | S-01 Card badge |
| `landing.detail` | Chi tiết | 詳細 | Details | S-01 Card arrow |
| `landing.lessons` | Bài học | レッスン | Lessons | S-01, S-05 |

#### Namespace: `home`

| Key | VI | JA | EN | Ghi chú |
|-----|----|----|-----|--------|
| `home.welcome_title` | KHÓA HỌC CỦA TừI | マイコース | MY COURSES | S-04 Header |
| `home.enrolled_msg` | Bạn ?? ghi danh {{count}} khóa học. | {{count}} コースに登録しています。 | You have enrolled in {{count}} courses. | **`{{count}}`** = số khđa |
| `home.progress` | Tiến độ | 進捗 | Progress | S-04 Card |
| `home.continue` | Học tiếp | 続ける | Continue | S-04 Card button |
| `home.no_course` | Chưa có khóa học nào | コースはまだありません | No courses yet | S-04 Empty state |
| `home.explore_btn` | Khám phá thư viện ngay | ライブラリを探索 | Explore Library Now | S-04 Empty CTA |

#### Namespace: `footer`

| Key | VI | JA | EN |
|-----|----|----|-----|
| `footer.slogan` | VideoHub. Học tập ?? vươn xa. | VideoHub. 学びのための学習。 | VideoHub. Learning for growth. |

#### Namespace: `detail`

| Key | VI | JA | EN | Ghi chú |
|-----|----|----|-----|--------|
| `detail.back` | Quay lại | 戻る | Back | S-05 Navbar |
| `detail.completed_percent` | {{percent}}% hoàn thành | {{percent}}% 完了 | {{percent}}% completed | **`{{percent}}`** = số % |
| `detail.locked_title` | Bài học ?? bộ khđa | レッスンはロックされています | Lesson Locked | S-05 Locked state |
| `detail.locked_desc` | Khóa học này chưa được ghi danh... | このコースは登録されていません... | This course is not enrolled... | S-05 Locked |
| `detail.contact_admin_btn` | Liên hệ Admin ?? ghi danh | 管理者に連絡して登録 | Contact Admin to Enroll | S-05 CTA |
| `detail.login_register_btn` | đăng nhập Đã đăng ký | ログインして登録 | Login to Register | S-05 Guest CTA |
| `detail.lesson_counter` | Bài {{current}} / {{total}} | レッスン {{current}} / {{total}} | Lesson {{current}} / {{total}} | **`{{current}}`, `{{total}}`** |
| `detail.roadmap` | Lộ trình học tập | 学習パス | Learning Path | S-05 Sidebar title |
| `detail.select_lesson_msg` | Chọn bài học ?? bắt đầu... | 始めるレッスンを選択してください... | Select a lesson to start... | S-05 Empty state |
| `detail.interactive_lesson` | Bài học tương tác | インタラクティブレッスン | Interactive Lesson | S-05 Custom type label |
| `detail.audio_lesson` | Bài học Audio | オーディオレッスン | Audio Lesson | S-05 Audio type label |
| `detail.theory_lesson` | Bài giảng lý thuyết | 理論レッスン | Theory Lesson | S-05 Text type label |
| `detail.content_updating` | đang cập nhật... | 更新中... | Updating... | S-05 Loading state |
| `detail.mark_complete` | Đánh dấu đã học xong | 完了としてマーク | Mark as Completed | S-05 Progress button |
| `detail.completed` | ?? hoàn thành | 完了 | Completed | S-05 Completed badge |
| `detail.register_modal_title` | đăng ký học tập | 学習登録 | Enrollment | M-06 title |
| `detail.register_modal_desc` | Vui lầng liên hệ Admin... | これらのレッスンのアクセス権を... | Please contact Admin... | M-06 body |
| `detail.close` | động | 閉じる | Close | M-06 button |

#### Namespace: `detail.quiz`

| Key | VI | JA | EN | Ghi chú |
|-----|----|----|-----|--------|
| `detail.quiz.question` | Câu {{index}} | 問題 {{index}} | Question {{index}} | **`{{index}}`** = số thứ tự |
| `detail.quiz.check` | Kiểm tra | 確認 | Check | InlineQuiz button |
| `detail.quiz.correct` | Chính xác! | 正解！ | Correct! | InlineQuiz result |
| `detail.quiz.incorrect` | Chưa động! | 不正解！ | Incorrect! | InlineQuiz result |
| `detail.quiz.result` | Kết quả | 結果 | Result | QuizView result header |
| `detail.quiz.correct_count` | động {{percent}}% câu hỏi | 正解率 {{percent}}% | Correct {{percent}}% | **`{{percent}}`** = % |
| `detail.quiz.retry` | Làm lỗi bài | リトライ | Retry | QuizView button |
| `detail.quiz.submit` | Nộp bài | 送出 | Submit | QuizView button |
| `detail.quiz.next` | Tiếp theo | 次へ | Next | QuizView navigation |
| `detail.quiz.prev` | Trước | 前へ | Previous | QuizView navigation |

#### Namespace: `detail.image`

| Key | VI | JA | EN | Ghi chú |
|-----|----|----|-----|--------|
| `detail.image.caption_default` | Hình ảnh minh hđa | イラスト | Illustration | ExpandableImage fallback |
| `detail.image.collapsed` | đang thu gắn | 折りたたみ | Collapsed | ExpandableImage hint |
| `detail.image.expand_tooltip` | Mở rỗng | 拡大 | Expand | Button title |
| `detail.image.collapse_tooltip` | Thu gắn | 縮小 | Collapse | Button title |

### 2.3 Quy Từc Số Dùng i18n Trong Code

```tsx
// ? động ? Số dùng hook useTranslation
const { t, i18n } = useTranslation();
<button>{t('nav.login')}</button>

// ? động ? Interpolation với tham số
<p>{t('home.enrolled_msg', { count: enrolledCourses.length })}</p>
<span>{t('detail.completed_percent', { percent: progressPercentage })}</span>

// ? động ? ??c ngôn ngữ hiện tại ?? phần nhậnh logic
const showVi = i18n.language === 'vi' || i18n.language === 'en';
const showJa = i18n.language === 'ja';
```

---

## 3. Layer 2 – Nội Dung Khóa Học (MultilingualField)

### 3.1 Định Nghĩa Type

**File:** `src/services/firebase/config.ts`

```typescript
export interface LocalizedText {
    vi: string;    // Tiếng Việt (BẮT BUỘC ? l? ngôn ngữ gốc)
    ja?: string;   // Tiếng Nhật (từy chọn)
    en?: string;   // Tiếng Anh (d? phầng, chưa expose UI)
}

// H? tr? backward compatibility với data có l? string đơn giản
export type MultilingualField = string | LocalizedText;
```

### 3.2 Các Trường Dùng MultilingualField

| Trường | Kiểu | Required `vi` | Có `ja` | Ghi chú |
|--------|------|:---:|:---:|--------|
| `Course.title` | `MultilingualField` | ? | ? | Admin nhập 2 input riêng VI/JA |
| `Course.description` | `MultilingualField` | ? | ? | Markdown editor, 2 tab VI/JA |
| `Video.title` | `string` | ? | ? | **Chỉ một ngôn ngữ** ? không phải MultilingualField |
| `Video.content` | `string` | - | ? | Markdown text, một ngôn ngữ |
| `Session.title` | `string` | ? | ? | Chỉ một ngôn ngữ |

### 3.3 Hàm Helper `tr_h()`

**File:** `src/services/firebase/i18nHelper.ts`

```typescript
export const tr_h = (content: MultilingualField | undefined, langCode?: string): string => {
    if (!content) return "";

    // Case 1: Data có (string) → trả về nguyên gốc (không phần biết ngôn ngữ)
    if (typeof content === 'string') {
        return content;
    }

    // Case 2: Data mỗi (LocalizedText object)
    const currentLang = langCode || i18n.language;

    if (currentLang === 'ja' && content.ja) return content.ja;
    if (currentLang === 'en' && content.en) return content.en;

    // Fallback: Luôn trả về Tiếng Việt
    return content.vi || "";
};
```

**Bảng kết quả `tr_h()` theo tình huống:**

| Dữ liệu | `i18n.language` | Kết quả |
|---------|----------------|--------|
| `"Tiêu đề"` (string có) | bất kỳ | `"Tiêu đề"` |
| `{ vi: "Khđa A", ja: "コースA" }` | `vi` | `"Khđa A"` |
| `{ vi: "Khđa A", ja: "コースA" }` | `ja` | `"コースA"` |
| `{ vi: "Khđa A", ja: "" }` | `ja` | `"Khđa A"` (fallback vi) |
| `{ vi: "Khđa A" }` | `ja` | `"Khđa A"` (fallback vi) |
| `{ vi: "Khđa A", en: "Course A" }` | `en` | `"Course A"` |
| `undefined` | bất kỳ | `""` |

### 3.4 Quy Từc Lưu Vềo Firestore (Admin)

Khi Admin tạo/sửa khóa học (`CreateCourseForm.tsx`):

```typescript
const courseData = {
    title: {
        vi: title,           // Bắt buộc ? không được rỗng
        ja: titleJa || title // Fallback: nếu JA rỗng → dùng VI
    } as MultilingualField,
    description: {
        vi: desc,
        ja: descJa || desc  // Fallback tương tự
    } as MultilingualField,
};
```

> **?? Lưu ý quan trọng:** Khi `ja` rỗng, hệ thống tự động fallback bảng cách copy giá trị `vi` vềo `ja` lúc lưu. điều này có nghđa l? user Nhật số thủy nội dung Tiếng Việt thay vị tríng.

---

## 4. Layer 3 – Bảng Từ Vựng (VocabularySection)

### 4.1 Cấu Trúc Dữ Liệu

**File:** `src/services/firebase/videos.ts`

```typescript
export interface BlockVocabulary {
    id: string;
    word: string;          // Từ vựng chính (VD: "apple", "食べる") ? KHÔNG phần biết ngôn ngữ
    ipa: string;           // Phiên âm IPA ? KHÔNG phần biết ngôn ngữ
    meaningVi: string;     // Nghđa Tiếng Việt
    meaningJa: string;     // Nghđa Tiếng Nhật
    note?: string;         // Ghi chú bổ sung ? KHÔNG phần biết ngôn ngữ
}

export interface BlockVocabularyGroup {
    id: string;
    title?: string;        // Tiêu đề nhóm từ vựng ? string ??n (không đa ngôn ngữ)
    vocabularies: BlockVocabulary[];
}
```

### 4.2 Logic Hiển Thị Theo Ngắn Ng?

**File:** `src/pages/CourseDetailPage.tsx` ? component `VocabularySection`

```typescript
const showVi = i18n.language === 'vi' || i18n.language === 'en';
const showJa = i18n.language === 'ja';
```

**Bảng hiển thị các cột theo ngôn ngữ:**

| Cột | `i18n.language = 'vi'` | `i18n.language = 'ja'` | `i18n.language = 'en'` |
|-----|:---:|:---:|:---:|
| `word` (từ vựng) | ? Luôn hiển thị | ? Luôn hiển thị | ? Luôn hiển thị |
| `ipa` (phiên âm) | ? Luôn hiển thị | ? Luôn hiển thị | ? Luôn hiển thị |
| `meaningVi` | ? Hiển thị | ? ?n (tr? khi không có `meaningJa`) | ? Hiển thị |
| `meaningJa` | ? ?n (tr? khi không có `meaningVi`) | ? Hiển thị | ? ?n |
| `note` (ghi chú) | ? Luôn hiển thị | ? Luôn hiển thị | ? Luôn hiển thị |
| Text-to-Speech (?) | ? Luôn có | ? Luôn có | ? Luôn có |

**Logic fallback cho cột Meaning:**
```tsx
// Hiển thị meaningVi nếu: đang xem VI/EN HOẶC không có meaningJa
{(showVi || !vocab.meaningJa) && vocab.meaningVi && (
    <div>?? {vocab.meaningVi}</div>
)}

// Hiển thị meaningJa nếu: đang xem JA HOẶC không có meaningVi
{(showJa || !vocab.meaningVi) && vocab.meaningJa && (
    <div>?? {vocab.meaningJa}</div>
)}
```

### 4.3 Tính Năng Text-to-Speech (TTS)

```typescript
const handleSpeak = (text: string, e: React.MouseEvent) => {
    const utterance = new SpeechSynthesisUtterance(text);
    
    // Auto-detect ngôn ngữ của từ vựng dđa trên k? từ Unicode
    const isJapanese = /[\u3000-\u303f\u3040-\u309f\u30a0-\u30ff\uff00-\uff9f\u4e00-\u9faf\u3400-\u4dbf]/.test(text);
    utterance.lang = isJapanese ? 'ja-JP' : 'en-US';
    utterance.rate = 0.9;
    
    window.speechSynthesis.speak(utterance);
};
```

> **Lưu ý:** TTS dùng `en-US` cho tất cả từ không phải Kanji/Hiragana/Katakana. Từ Tiếng Việt công sơ đồ được ??c bảng giọng `en-US`.

### 4.4 Header Bảng Từ Vựng (Không Dịch)

| Cột | Text công trong code | Ghi chú |
|-----|---------------------|--------|
| Cột 1 | `"Word / IPA"` | ? Hard-coded tiếng Anh ? không qua i18n |
| Cột 2 | `"Meaning"` | ? Hard-coded tiếng Anh |
| Cột 3 | `"Note"` | ? Hard-coded tiếng Anh |

> **?? Gap:** Header bảng từ vựng dùng text công Tiếng Anh. Nếu cần dịch sang VI/JA cần thêm i18n keys.

---

## 5. Layer 4 – Bảng Ngữ Pháp (GrammarSection)

### 5.1 Cấu Trúc Dữ Liệu

**File:** `src/services/firebase/videos.ts`

```typescript
export interface BlockGrammar {
    id: string;
    usage: string;           // Cách dùng / Pattern ? KHÔNG phần biết ngôn ngữ
    explanationVi: string;   // Giải thích Tiếng Việt
    explanationJa: string;   // Giải thích Tiếng Nhật
    example: string;         // Câu về d? ? KHÔNG phần biết ngôn ngữ (thường l? EN/JA)
}
```

**Trường `grammarTitle`** trong `LessonBlock`:
```typescript
interface LessonBlock {
    grammarTitle?: string;   // Tiêu đề block ngữ pháp ? string ??n, không đa ngôn ngữ
    grammarsố: BlockGrammar[];
}
```

### 5.2 Logic Hiển Thị Theo Ngắn Ng?

**File:** `src/pages/CourseDetailPage.tsx` ? component `GrammarSection`

```typescript
const showVi = i18n.language === 'vi' || i18n.language === 'en';
const showJa = i18n.language === 'ja';
```

**Bảng hiển thị các cột theo ngôn ngữ:**

| Cột | `i18n.language = 'vi'` | `i18n.language = 'ja'` | Ghi chú |
|-----|:---:|:---:|--------|
| `usage` (cách dùng) | ? Luôn hiển thị | ? Luôn hiển thị | Không phần biết ngôn ngữ |
| `explanationVi` | ? Hiển thị | ? ?n (tr? khi không có `explanationJa`) | Fallback tương tự Vocab |
| `explanationJa` | ? ?n (tr? khi không có `explanationVi`) | ? Hiển thị | |
| `example` (về d?) | ? Luôn hiển thị | ? Luôn hiển thị | Dùng `<br/>` cho xuống dòng |

**Logic fallback cho cột Explanation (giọng VocabularySection):**
```tsx
{(showVi || !grammar.explanationJa) && grammar.explanationVi && (
    <div>?? {grammar.explanationVi}</div>
)}
{(showJa || !grammar.explanationVi) && grammar.explanationJa && (
    <div>?? {grammar.explanationJa}</div>
)}
```

### 5.3 Header Bảng Ngữ Pháp

| Cột | Text trong code | Ngôn ngữ | Trạng thái |
|-----|----------------|---------|-----------|
| Cột 1 | `"Usage"` | Tiếng Anh | ? Hard-coded |
| Cột 2 | `"Explanation"` | Tiếng Anh | ? Hard-coded |
| Cột 3 | `"Example"` | Tiếng Anh | ? Hard-coded |

**Trong Admin LessonBuilder:**
| Cột | Text trong code |
|-----|----------------|
| Cột 1 | `"Cách dùng (Usage)"` |
| Cột 2 | `"Giải thích"` |
| Cột 3 | `"Về d? (Example)"` |

> **?? Gap:** Header trong view (CourseDetailPage) dùng tiếng Anh hard-coded. Admin view dùng tiếng Việt hard-coded.

---

## 6. Bulk Import Markdown – Định Nghĩa Format

### 6.1 Format Import Từ Vựng (Vocabulary)

**Kích hoạt từi:** Admin → LessonBuilder → Vocabulary Group → "Paste Markdown"  
**File xử lý:** `src/components/Admin/LessonBuilder.tsx` ? hàm `handleBulkImport()`

#### ?ảnh dùng (Markdown Table hoặc pipe-separated):

```
Word | IPA | meaningVi | meaningJa | Note
```

**Quy từc parse:**
1. Mỗi dùng = 1 từ vựng
2. Từch theo k? từ `|` (pipe)
3. Trim whitespace ? đều/cuối mỗi phần
4. Từ động bỏ qua `|` ? đều về cuối dùng (format markdown table)
5. Nếu thiếu cột → ?? rỗng `""`

#### Ví dụ hợp lệ:

**Format 1 ? Plain pipe-separated:**
```
apple | /??p.?l/ | Tạo | リンゴ | Trái cây
run | /rʌn/ | Chạy | 走る |
beautiful | /?bju?.từ.f?l/ | Đẹp | 美しい | Tính từ
```

**Format 2 ? Markdown table (có `|` đều/cuối dùng):**
```
| apple | /??p.?l/ | Tạo | リンゴ | Trái cây |
| run | /rʌn/ | Chạy | 走る | |
```

**Format 3 ? Bỏ qua header dùng đều:**
```
Word | IPA | VN | JP | Note
apple | /??p.?l/ | Tạo | リンゴ | Trái cây
```
> ?? Dùng header `"Word | IPA | VN | JP | Note"` sơ đồ được parse như một từ vựng (word="Word"). Nên xóa header trước khi paste.

#### Mapping cột → trường dữ liệu:

| Vị trí | Tên cột (gửi ?) | Trường `BlockVocabulary` | Bắt buộc |
|:---:|---|---|:---:|
| 1 | Word | `word` | ? |
| 2 | IPA | `ipa` | ? |
| 3 | Nghđa Tiếng Việt | `meaningVi` | ? |
| 4 | Nghđa Tiếng Nhật | `meaningJa` | ? |
| 5 | Note | `note` | ? |

> Cột 1 (`word`) l? bắt buộc ? dùng không có word số bộ bỏ qua.

---

### 6.2 Format Import Ngữ Pháp (Grammar)

**Kích hoạt từi:** Admin → LessonBuilder → Grammar → "Nhập nhiều"  
**File xử lý:** `src/components/Admin/LessonBuilder.tsx` ? hàm `handleBulkImport()` (case grammar)

#### ?ảnh dùng:

```
Usage | explanationVi | explanationJa | Example
```

**Ví dụ hợp lệ:**
```
S + V(s/es) + O | Diễn từ hành động lớp lỗi | 繰り返す動作を表す | I usually get up at 6AM.
S + be + Adj | Mô tả trạng thái | 状態を表す | She is beautiful.
S + will + V | Diễn từ tương lai | 未来を表す | I will go tomorrow.
```

**Multiline example** ? dùng `\n` trong trường example:
```
S + V(s/es) + O | Diễn từ hành động lớp lỗi | 繰り返す動作を表す | I usually get up at 6AM.
I always drink coffee.
She often reads books.
```
> ?? Multiline trong textarea được render bảng `dangerouslySetInnerHTML` với `replace(/\n/g, '<br/>')`.

#### Mapping cột → trường dữ liệu:

| Vị trí | Tên cột (gửi ?) | Trường `BlockGrammar` | Bắt buộc |
|:---:|---|---|:---:|
| 1 | Usage / Pattern | `usage` | ? |
| 2 | Giải thích VI | `explanationVi` | ? |
| 3 | Giải thích JA | `explanationJa` | ? |
| 4 | Example | `example` | ? |

> Cột 1 (`usage`) l? bắt buộc ? dùng không có usage số bộ bỏ qua.

---

### 6.3 Copy & Paste Giữa Các Block

**Tính năng:** Admin có thể Copy toàn bộ một Vocabulary Group hoặc Grammar List về Paste vềo Block khác.

**Format clipboard (JSON nội bộ):**
```json
// Vocabulary Group
{
    "type": "VIDEO_HUB_VOCAB_GROUP",
    "data": {
        "id": "...",
        "title": "Tên nhóm",
        "vocabularies": [ /* BlockVocabulary[] */ ]
    }
}

// Grammar List
{
    "type": "VIDEO_HUB_GRAMMAR_LIST",
    "data": [ /* BlockGrammar[] */ ]
}
```

**Validation khi Paste:**
- Nếu clipboard không phải JSON hợp lệ → alert lỗi
- Nếu `type` không khợp (VD: paste grammar vềo vocab) → alert cảnh báo
- Khi paste VocabGroup → tự động thêm suffix `" (Copy)"` vềo title
- Khi paste Grammar → tạo ID mỗi cho tên item

---

## 7. Logic Hiển Thị Theo Ngôn Ngữ (Display Logic)

### 7.1 Luồng Tổng Thể

```
User click LanguageSwitcher
        │
        ▼
i18n.changeLanguage('vi' | 'ja')
        │
        ├─────────────────────────────────────────────┐
        │                                             │
        ▼                                             ▼
[UI Strings từ Đôi]                    [Content render Đôi]
t('nav.login') → "đăng nhập" / "ログイン"    tr_h(course.title) → VI / JA
                                        VocabularySection → showVi/showJa
                                        GrammarSection → showVi/showJa
```

### 7.2 Bảng Tên Hợp: Trường Nào Đôi Khi Chuyển Ngắn Ng?

| Thành phần | Đôi khi chuyển VI/JA | Có chỉ |
|-----------|:---:|-------|
| Tất cả nhận UI (nút, label, thông báo) | ? | `t()` từ i18next |
| `Course.title` | ? | `tr_h(course.title)` |
| `Course.description` | ? | `tr_h(course.description)` |
| `Video.title` | ? | `string` ??n ? không Đôi |
| `Session.title` | ? | `string` ??n ? không Đôi |
| Cột `meaningVi` / `meaningJa` trong bảng từ vựng | ? | `showVi` / `showJa` logic |
| Cột `explanationVi` / `explanationJa` trong bảng ngữ pháp | ? | `showVi` / `showJa` logic |
| `BlockVocabulary.word` | ? | Luôn hiển thị |
| `BlockVocabulary.ipa` | ? | Luôn hiển thị |
| `BlockVocabulary.note` | ? | Luôn hiển thị |
| `BlockGrammar.usage` | ? | Luôn hiển thị |
| `BlockGrammar.example` | ? | Luôn hiển thị |
| `block.description` (Markdown) | ? | `string` ??n |
| `BlockAudio.name` | ? | `string` ??n |
| `BlockImage.caption` | ? | `string` ??n |
| `BlockQuiz.question` | ? | `string` ??n ? chỉ 1 ngôn ngữ |
| `BlockQuiz.answers[]` | ? | `string[]` ??n |
| Header bảng Vocab (Word/IPA/Meaning/Note) | ? | Hard-coded tiếng Anh |
| Header bảng Grammar (Usage/Explanation/Example) | ? | Hard-coded tiếng Anh |
| Tiêu đề nhóm Vocab (`BlockVocabularyGroup.title`) | ? | `string` ??n |
| Tiêu đề ngữ pháp (`LessonBlock.grammarTitle`) | ? | `string` ??n |

---

## 8. Các Trường Chưa Đa Ngôn Ngữ (Gaps)

Đây là danh sách các trường hiện tại **chưa h? tr? đa ngôn ngữ** về ?? xuất cải thiện:

### 8.1 Nội Dung Bài Học (Critical)

| Trường | Kiểu hiện tại | Vấn đề | ?? xuất |
|--------|-------------|--------|--------|
| `Video.title` | `string` | Người dùng JA thủy tiêu đề VI | Đôi sang `MultilingualField` |
| `Video.content` | `string` | Nội dung text/audio chỉ 1 ngôn ngữ | Đôi sang `MultilingualField` |
| `Session.title` | `string` | Tên chương chỉ 1 ngôn ngữ | Đôi sang `MultilingualField` |

### 8.2 Block Content (Medium)

| Trường | Kiểu hiện tại | Vấn đề | ?? xuất |
|--------|-------------|--------|--------|
| `LessonBlock.description` | `string` (Markdown) | Mô tả block chỉ 1 ngôn ngữ | Đôi sang `{ vi: string, ja?: string }` |
| `BlockVocabularyGroup.title` | `string` | Tiêu đề nhóm từ vựng chỉ 1 ngôn ngữ | Đôi sang `MultilingualField` |
| `LessonBlock.grammarTitle` | `string` | Tiêu đề section ngữ pháp chỉ 1 ngôn ngữ | Đôi sang `MultilingualField` |
| `BlockImage.caption` | `string` | Caption ảnh chỉ 1 ngôn ngữ | Đôi sang `{ vi?: string, ja?: string }` |

### 8.3 Quiz (Low ? kh? Đôi về quiz data l? JSON string)

| Trường | Kiểu hiện tại | Vấn đề | ?? xuất |
|--------|-------------|--------|--------|
| `BlockQuiz.question` | `string` | Câu hỏi chỉ 1 ngôn ngữ | Đôi sang `MultilingualField` (phọc tập) |
| `BlockQuiz.answers[]` | `string[]` | ??p ?n chỉ 1 ngôn ngữ | Đôi sang `MultilingualField[]` (phọc tập) |
| `Video.quizData` | `string` (JSON) | Toàn bộ quiz dữ liệu l? JSON string | Cần re-define format |

### 8.4 UI Strings Chưa Qua i18n (Low)

| Vị trí | Text hard-coded | ?? xuất key i18n |
|--------|----------------|-----------------|
| CourseDetailPage ? VocabularySection header | `"Word / IPA"`, `"Meaning"`, `"Note"` | `vocab.col_word`, `vocab.col_meaning`, `vocab.col_note` |
| CourseDetailPage ? GrammarSection header | `"Usage"`, `"Explanation"`, `"Example"` | `grammar.col_usage`, `grammar.col_explanation`, `grammar.col_example` |
| CourseDetailPage ? Audio lesson | `"Nội dung chi tiết"` | `detail.audio_content_label` |
| GrammarSection count | `"explain"` trong `({grammars.length} explain)` | `grammar.count_label` |
| VocabularySection count | `"words"` trong `({vocabularies.length} words)` | `vocab.count_label` |

---

## 9. Admin Input Requirements

### 9.1 Form Tạo/Sửa Khóa Học (CreateCourseForm)

| Trường | Ngôn ngữ | Bắt buộc | Fallback | Validation |
|--------|---------|:---:|--------|-----------|
| Tiêu đề (VI) | Tiếng Việt | ? | ? | Không rỗng |
| Tiêu đề (JA) | Tiếng Nhật | ? | Dùng giá trị VI | ? |
| Mô tả (VI) | Tiếng Việt (Markdown) | ? | ? | Không rỗng |
| Mô tả (JA) | Tiếng Nhật (Markdown) | ? | Dùng giá trị VI | ? |

**UI Layout:** 2 cột song song (VI bạn trái, JA bạn phải). Mỗi cột có tab "Soạn thảo" / "Xem trước" (Markdown preview).

### 9.2 Form Tạo/Sửa Bài Học (CreateVideoForm)

| Trường | Ngôn ngữ | Bắt buộc | Ghi chú |
|--------|---------|:---:|--------|
| Tiêu đề bài học | 1 ngôn ngữ (VI hoặc JA) | ? | Admin từ chọn nhập bảng ngôn ngữ nào |
| Nội dung (text type) | 1 ngôn ngữ | ? | Markdown |
| Nội dung transcript (audio type) | 1 ngôn ngữ | ? | Markdown |
| Quiz JSON | 1 ngôn ngữ | - | JSON string |

### 9.3 LessonBuilder ? Nhập Liệu Từ Vựng

**Nhập tên từ (prompt):**
```
1. Word       → prompt("Nhập từ vựng (Word):")
2. IPA        → prompt("Nhập phiên âm (IPA):", "")
3. meaningVi  → prompt("Nghđa Tiếng Việt:", "")
4. meaningJa  → prompt("Nghđa Tiếng Nhật:", "")
5. note       → prompt("Ghi chú (Note):", "")
```

**Nhập hàng loạt (Bulk Markdown):**
```
Format: Word | IPA | meaningVi | meaningJa | Note
Về d?:  apple | /??p.?l/ | Tạo | リンゴ | Danh từ
```

### 9.4 LessonBuilder ? Nhập Liệu Ngữ Pháp

**Nhập tên mục (prompt):**
```
1. usage         → prompt("Mục đích số dùng (Usage):")
2. explanationVi → prompt("Giải thích Tiếng Việt:", "")
3. explanationJa → prompt("Giải thích Tiếng Nhật:", "")
4. example       → prompt("Về d? (Example):", "")
```

**Nhập hàng loạt (Bulk Markdown):**
```
Format: Usage | explanationVi | explanationJa | Example
Về d?:  S + V(s/es) | Thứ hiện tại ??n | 現在形 | She reads books.
```

---

## 10. Checklist Kiểm Tra Đa Ngôn Ngữ

### 10.1 Kiểm Tra Layer 1 ? UI Strings

| # | Kiểm tra | Cách kiểm tra | Kết quả mong Đôi |
|---|---------|-------------|-----------------|
| 1 | Tất cả text UI có qua `t()` không | Từm string hard-coded trong JSX | Chỉ cần text admin/hard-coded |
| 2 | Chuyển sang JA → UI labels Đôi | Click LanguageSwitcher | Tất cả label Đôi sang tiếng Nhật |
| 3 | i18n fallback khi key thiếu | Xóa 1 key trong `ja.ts` | Hiển thị text tiếng Việt |
| 4 | Interpolation `{{count}}` hoạt động | Vềo S-04 có 2 khóa học | Hiển thị "Bạn ?? ghi danh 2 khóa học." |

### 10.2 Kiểm Tra Layer 2 ? Course Content

| # | Kiểm tra | Cách kiểm tra | Kết quả mong Đôi |
|---|---------|-------------|-----------------|
| 5 | Course.title hiển thị động ngôn ngữ | Tạo khđa có title VI về JA, chuyển ngôn ngữ | Title Đôi theo ngôn ngữ |
| 6 | Fallback khi `ja` rỗng | Tạo khđa chỉ có VI, xem ? mode JA | Hiển thị title VI |
| 7 | Data có (string) vền hiển thị | Xem khóa học data có | `tr_h()` trả về nguyên gốc |
| 8 | Course.description markdown render động | Nhập markdown cho có VI về JA | Markdown render theo ngôn ngữ |

### 10.3 Kiểm Tra Layer 3 ? Vocabulary

| # | Kiểm tra | Cách kiểm tra | Kết quả mong Đôi |
|---|---------|-------------|-----------------|
| 9 | meaningVi hiển thị ? mode VI | Xem bài custom ? mode VI | Chỉ hiện ?? + nghđa VI |
| 10 | meaningJa hiển thị ? mode JA | Xem bài custom ? mode JA | Chỉ hiện ?? + nghđa JA |
| 11 | Fallback khi không có meaningJa | Tạo vocab chỉ có meaningVi, xem ? JA | Hiển thị meaningVi |
| 12 | TTS nhận diễn tiếng Nhật | Nhận ? trên từ Japanese | Phụt âm động giọng `ja-JP` |
| 13 | Bulk import từ vựng động format | Paste 5 dùng `word\|ipa\|vi\|ja\|note` | 5 từ được thêm động |
| 14 | Bulk import bỏ qua dùng rỗng | Có dùng trọng trong bulk text | Không tạo từ rỗng |

### 10.4 Kiểm Tra Layer 4 ? Grammar

| # | Kiểm tra | Cách kiểm tra | Kết quả mong Đôi |
|---|---------|-------------|-----------------|
| 15 | explanationVi hiển thị ? mode VI | Xem ngữ pháp ? mode VI | Chỉ hiện ?? + giải thích VI |
| 16 | explanationJa hiển thị ? mode JA | Xem ngữ pháp ? mode JA | Chỉ hiện ?? + giải thích JA |
| 17 | `usage` về `example` luôn hiển thị | Chuyển ngôn ngữ | Không thay đổi |
| 18 | Bulk import ngữ pháp | Paste `usage\|vi\|ja\|example` | Import động |
| 19 | Copy/Paste Grammar giữa blocks | Copy grammar → mở block khác → Paste | Grammar được clone với ID mỗi |

### 10.5 Kiểm Tra Copy-Paste Clipboard

| # | Kiểm tra | Kết quả mong Đôi |
|---|---------|-----------------|
| 20 | Paste dữ liệu không phải JSON | Alert: "Clipboard không chưa dữ liệu hợp lệ" |
| 21 | Paste Grammar vềo ? Vocabulary | Alert: "Dữ liệu trong clipboard không phải Bảng từ vựng" |
| 22 | Paste Vocabulary vềo ? Grammar | Alert: "Dữ liệu trong clipboard không phải Danh sách ngữ pháp" |
| 23 | Paste VocabGroup thành công | Group mỗi được thêm với suffix "(Copy)", ID mỗi |

---

## Phụ Lục: Sơ đồ Luồng Dữ Liệu Đa Ngôn Ngữ

```
ADMIN NHẬP                    FIRESTORE                     USER XEM
─────────────────────────────────────────────────────────────────────

[CreateCourseForm]
  titleVI + titleJA    ──?  course.title: {vi, ja}  ──?  tr_h() → VI hoặc JA
  descVI + descJA      ──?  course.description:{vi,ja}──?  tr_h() → VI hoặc JA

[CreateVideoForm]
  title (string)       ──?  video.title: string     ──?  video.title (không Đôi)
  content (markdown)   ──?  video.content: string   ──?  video.content (không Đôi)

[LessonBuilder ? Vocabulary]
  word                 ──?  vocab.word              ──?  Luôn hiển thị
  ipa                  ──?  vocab.ipa               ──?  Luôn hiển thị
  meaningVI (prompt)   ──?  vocab.meaningVi         ──?  Hiện nếu lang=vi|en
  meaningJA (prompt)   ──?  vocab.meaningJa         ──?  Hiện nếu lang=ja
  note                 ──?  vocab.note              ──?  Luôn hiển thị

[LessonBuilder ? Grammar]
  usage                ──?  grammar.usage           ──?  Luôn hiển thị
  explanationVI        ──?  grammar.explanationVi   ──?  Hiện nếu lang=vi|en
  explanationJA        ──?  grammar.explanationJa   ──?  Hiện nếu lang=ja
  example              ──?  grammar.example         ──?  Luôn hiển thị

[Bulk Import Vocab]
  "word|ipa|vi|ja|note"──?  vocab.{word,ipa,vi,ja,note}──? (xem trên)

[Bulk Import Grammar]
  "usage|vi|ja|example"──?  grammar.{usage,vi,ja,example}──? (xem trên)
```

---

*Tài liệu này đặc tả hợp từ phần từch trực tiếp source code từi: `src/i18n.ts`, `src/locales/`, `src/services/firebase/config.ts`, `src/services/firebase/i18nHelper.ts`, `src/services/firebase/videos.ts`, `src/components/common/LanguageSwitcher.tsx`, `src/components/Admin/LessonBuilder.tsx`, `src/components/Admin/CreateCourseForm.tsx`, `src/pages/CourseDetailPage.tsx`.*


---

## 11. Ph盻･ L盻･c 窶・M盻・R盻冢g Khoﾃ｡ I18n cho Admin & Lesson UI (v1.1)

**C蘯ｭp nh蘯ｭt:** B盻・sung cﾃ｡c namespace cho admin dashboard, modal qu蘯｣n lﾃｽ khoﾃ｡ h盻皇, session, lesson vﾃ quiz ﾄ妥｣ ﾄ柁ｰ盻｣c i18n-hoﾃ｡ hoﾃn toﾃn (lo蘯｡i b盻・hardcoded Vietnamese).

### 11.1 Namespaces ﾄ柁ｰ盻｣c thﾃｪm

| Namespace | M盻･c ﾄ妥ｭch | Component |
|-----------|----------|-----------|
| `app_title` | Tiﾃｪu ﾄ黛ｻ・`<title>` HTML (top-level key) | `app/layout.tsx` |
| `admin_courses` | Trang qu蘯｣n lﾃｽ khoﾃ｡ h盻皇 | `CourseManagement.tsx` |
| `admin_users` | Trang qu蘯｣n lﾃｽ h盻皇 viﾃｪn + ghi danh | `UserManagement.tsx` |
| `admin_create_user` | Modal t蘯｡o tﾃi kho蘯｣n h盻皇 viﾃｪn | `CreateUserModal.tsx` |
| `admin_videos` | Trang qu蘯｣n lﾃｽ session/bﾃi h盻皇 c盻ｧa m盻冲 khoﾃ｡ | `VideoManager.tsx` |
| `lesson_modal` | Modal t蘯｡o / s盻ｭa bﾃi h盻皇 (Video/Text/Quiz/Audio/Custom) | `LessonModal.tsx` |
| `lesson` | Pane hi盻ハ th盻・n盻冓 dung bﾃi h盻皇 | `LessonContent.tsx`, `LessonSidebar.tsx` |
| `quiz` | Kh盻訴 quiz (submit / correct / retry) | `QuizBlock.tsx` |
| `session_modal` | Modal t蘯｡o session m盻嬖 | `SessionModal.tsx` |
| `confirm` | Default labels cho `ConfirmDialog` | `ConfirmDialog.tsx` |

### 11.2 Khoﾃ｡ cﾃｳ interpolation params

| Khoﾃ｡ | Params | Vﾃｭ d盻･ VN |
|------|--------|----------|
| `admin_courses.delete_message` | `{{title}}` | B蘯｡n cﾃｳ ch蘯ｯc mu盻創 xoﾃ｡ khoﾃ｡ h盻皇 "{{title}}"? ... |
| `admin_users.enrolled_count` | `{{enrolled}}, {{total}}` | {{enrolled}}/{{total}} khoﾃ｡ |
| `admin_users.lessons_count` | `{{count}}` | {{count}} bﾃi h盻皇 |
| `admin_videos.title` | `{{course}}` | Qu蘯｣n lﾃｽ bﾃi h盻皇: {{course}} |
| `admin_videos.subtitle` | `{{count}}, {{sessions}}` | {{count}} bﾃi h盻皇 ﾂｷ {{sessions}} sessions |
| `admin_videos.session_lessons` | `{{count}}` | {{count}} bﾃi h盻皇 |
| `admin_videos.delete_lesson_msg` | `{{title}}` | Xoﾃ｡ bﾃi "{{title}}"? |
| `admin_videos.delete_session_msg` | `{{title}}` | Xoﾃ｡ session "{{title}}"? T蘯･t c蘯｣ bﾃi h盻皇... |

### 11.3 Quy ﾆｰ盻嫩 s盻ｭ d盻･ng

1. **Tﾃｪn khoﾃ｡ h盻皇 hi盻ハ th盻・trong i18n message:** dﾃｹng `trCoursePair(course.titleVi, course.titleJa, i18n.language)` ﾄ黛ｻ・ch盻肱 variant theo ngﾃｴn ng盻ｯ hi盻㌻ t蘯｡i trﾆｰ盻嫩 khi nhﾃｺng vﾃo `t('...', { course: ... })`.
2. **Interpolation params:** truy盻］ object thu蘯ｧn `{ count: n }`, khﾃｴng pre-format thﾃnh string 盻・caller.
3. **Default labels c盻ｧa `ConfirmDialog`:** khﾃｴng truy盻］ `confirmText` thﾃｬ component t盻ｱ dﾃｹng `t('confirm.delete')`. Nﾃｺt Cancel vﾃ label loading (`t('confirm.processing')`) cﾅｩng ﾄ黛ｻ皇 tr盻ｱc ti蘯ｿp t盻ｫ namespace `confirm`.
4. **Lesson type labels (`lesson_modal.type_*`):** TYPES array ph蘯｣i khai bﾃ｡o bﾃｪn trong component, dﾃｹng `useMemo([t])` ﾄ黛ｻ・re-tﾃｭnh khi ﾄ黛ｻ品 ngﾃｴn ng盻ｯ.

### 11.4 Coverage check

T蘯｡i th盻拱 ﾄ訴盻ノ v1.1, l盻㌻h ki盻ノ tra `[\u00C0-\u1EF9]` regex trﾃｪn toﾃn b盻・`frontend/src` (lo蘯｡i tr盻ｫ `locales/`) tr蘯｣ v盻・**0 kﾃｽ t盻ｱ ti蘯ｿng Vi盻㏄**, xﾃ｡c nh蘯ｭn toﾃn b盻・UI ﾄ妥｣ ﾄ柁ｰ盻｣c i18n-hoﾃ｡.