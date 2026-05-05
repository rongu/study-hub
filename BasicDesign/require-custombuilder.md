# DETAILED SPEC ? CUSTOM LESSON BUILDER
## (Tài liệu Đặc tả Chi tiết ? LessonBuilder Tab "Tương tác")

**D? ?n:** VideoHub  
**Phiên bản:** 1.0.0  
**Ngày tạo:** 2026-05-01  
**Phạm vi:** `src/components/Admin/LessonBuilder.tsx` + render phđa user từi `src/pages/CourseDetailPage.tsx`  
**Loại bài học:** `type = 'custom'` trong CreateVideoForm

---

## MỤC LỤC

1. [Tổng Quan & Vị Trí Trong Hệ Thống](#1-tên-quan--về-tr?-trong-h?-thàng)
2. [Data Structure – Định Nghĩa Kiểu Dữ Liệu](#2-data-structure--định-nghđa-kiểu-dữ-liệu)
3. [LessonBlock – Đơn Vị Cấu Trúc Cơ Bản](#3-lessonblock--??n-về-câu-trực-có-bạn)
4. [Component 1: Audio Upload](#4-component-1-audio-upload)
5. [Component 2: Video Clip Upload](#5-component-2-video-clip-upload)
6. [Component 3: Image Upload (Spoiler)](#6-component-3-image-upload-spoiler)
7. [Component 4: Vocabulary Groups (Bảng từ vựng)](#7-component-4-vocabulary-groups-bảng-từ-vựng)
8. [Component 5: Grammar (Ngữ pháp)](#8-component-5-grammar-ng?-phụp)
9. [Component 6: Inline Quiz (Quiz nhanh)](#9-component-6-inline-quiz-quiz-nhanh)
10. [Bulk Import – Nhập Hàng Loạt](#10-bulk-import--nhập-hàng-loạt)
11. [Clipboard Copy & Paste – Sao Chép Giữa Blocks](#11-clipboard-copy--paste--sao-chỉp-giữa-blocks)
12. [Upload Logic – Xử Lý Upload Media](#12-upload-logic--x?-l?-upload-media)
13. [Legacy Data Migration](#13-legacy-data-migration)
14. [User View – Render Phía Học Viên](#14-user-view--render-phđa-học-viên)
15. [Luồng Sự Kiện (Event Flow) Toàn Bộ](#15-luồng-số-kiến-event-flow-toàn-bộ)
16. [Storage Path & Firestore Mapping](#16-storage-path--firestore-mapping)

---

## 1. Tổng Quan & Vị Trí Trong Hệ Thống

### 1.1 LessonBuilder là gì?

`LessonBuilder` l? một editor đa phương tiện (multi-media editor) được những vềo tab **"Tương tác"** (type=`custom`) của `CreateVideoForm`. N? cho phụp Admin xây dựng bài học bảng cách ghợp nhiều **"Block nội dung"** lỗi với nhau, mỗi block có thể chưa nhiều loại media khác nhau.

### 1.2 Vị Trí Trong Luồng Admin

```
AdminDashboard
  └── CreateVideoForm (Modal)
        └── Tab: "Tương tác" (type=custom)
              ├── Input: Tiêu đề bài học (textTitle)
              └── LessonBuilder (component ??c lớp)
                    ├── Block 1 → [audio, video, image, vocab, grammar, quiz]
                    ├── Block 2 → [...]
                    └── Block N → [...]
```

### 1.3 Props Interface

```typescript
interface LessonBuilderProps {
    courseId: string;   // ID khóa học (dùng cho Storage path)
    lessonId: string;   // = draftVideoId từ CreateVideoForm (pre-generated UUID)
    initialBlocksố: LessonBlock[];  // Khi EDIT: truyền blockData từ video hiện tại
    onChange: (blocks: LessonBlock[]) => void;  // Callback Đây blocks lần form cha
}
```

### 1.4 Dữ Liệu được Lưu ý đều

Toàn bộ `LessonBlock[]` được serialize về lưu vềo **`video.blockData`** trong Firestore khi `addVideo()` hoặc `updateVideo()` được gửi.

---

## 2. Data Structure – Định Nghĩa Kiểu Dữ Liệu

### 2.1 Sơ đồ quan h?

```
Video (Firestore doc)
  └── blockData: LessonBlock[]
        └── LessonBlock
              ├── id: string (UUID)
              ├── description?: string
              ├── audiosố: BlockAudio[]
              ├── videosố: BlockVideo[]
              ├── imagesố: BlockImage[]
              ├── vocabularyGroupsố: BlockVocabularyGroup[]
              │     └── BlockVocabularyGroup
              │           ├── id, title
              │           └── vocabularies: BlockVocabulary[]
              ├── grammarsố: BlockGrammar[]
              ├── grammarTitle?: string
              └── quizzesố: BlockQuiz[]
```

### 2.2 Interface Definitions (TypeScript)

```typescript
// Kiểu block media đơn giản
interface BlockAudio {
    id: string;
    url: string;      // Firebase Storage download URL
    name: string;     // Tên file gốc
}

interface BlockVideo {
    id: string;
    url: string;      // Firebase Storage download URL
    name: string;     // Tên file gốc
}

interface BlockImage {
    id: string;
    url: string;      // Firebase Storage download URL
    caption?: string; // Tiêu đề hiển thị trên header toggle
    isSpoiler?: boolean; // true = ?n mục ?ảnh khi user xem
}

// Từ vựng ??n
interface BlockVocabulary {
    id: string;
    word: string;       // Từ / cụm từ
    ipa: string;        // Phiên âm (VD: /??p.?l/)
    meaningVi: string;  // Nghđa tiếng Việt
    meaningJa: string;  // Nghđa tiếng Nhật
    note?: string;      // Ghi chú thêm
}

// Nhóm từ vựng (nhiều bảng trong 1 block)
interface BlockVocabularyGroup {
    id: string;
    title?: string;                  // VD: "động từ", "Danh từ"
    vocabularies: BlockVocabulary[];
}

// Ngữ pháp
interface BlockGrammar {
    id: string;
    usage: string;          // Cách dùng/Tên cấu trúc (VD: "V + ing")
    explanationVi: string;  // Giải thích tiếng Việt
    explanationJa: string;  // Giải thích tiếng Nhật
    example: string;        // Về d? (h? tr? \n → xuống dòng)
}

// Quiz inline trong block
interface BlockQuiz {
    id: string;
    question: string;
    answers: string[];      // Mảng các ??p ?n
    correctIndex: number;   // Index (0-based) của ??p ?n động
    explanation?: string;   // Giải thích hiển thị sau khi submit
}

// Block tên hợp
interface LessonBlock {
    id: string;
    description?: string;               // Mô tả / hướng dẫn (Markdown)
    audiosố: BlockAudio[];
    videosố: BlockVideo[];
    imagesố: BlockImage[];
    vocabularyGroupsố: BlockVocabularyGroup[];
    grammarsố: BlockGrammar[];
    grammarTitle?: string;              // Tiêu đề section ngữ pháp
    quizzesố: BlockQuiz[];
    // DEPRECATED fields (legacy support only):
    vocabulariesố: BlockVocabulary[];   // Không dùng nđa, từ migrate
    vocabularyListTitle?: string;       // Không dùng nđa, từ migrate
}
```

---

## 3. LessonBlock – Đơn Vị Cấu Trúc Cơ Bản

### 3.1 Block l? g??

Mỗi **Block** l? một "phần" (section) của bài học. Một bài custom gồm nhiều blocks xếp theo thứ tự thêm vềo (không drag-drop).

```
┌──────────────────────────────────────────────────────────────────────┐
│  [description textarea]  ...mô tả block / hướng dẫn...     [? xóa] │
├─────────────┬─────────────┬─────────────────────────────────────────┤
│  ? Audio   │  ? Video   │  ? Hình ảnh                            │
│  [list]     │  [list]     │  [preview + spoiler checkbox]            │
│  [upload]   │  [upload]   │  [upload]                                │
├─────────────┴─────────────┴─────────────────────────────────────────┤
│  ? Từ vựng (Nhiều bảng)                   col-span-2               │
│  ┌────────────────────────────────────────────────────────────────┐ │
│  │  [Nhóm 1: tiêu đề] [Copy] [Trash]                             │ │
│  │  ┌────────────────────────────────────────────────────────┐   │ │
│  │  │ Word/IPA | Meaning | Note | ?                          │   │ │
│  │  └────────────────────────────────────────────────────────┘   │ │
│  │  [+ Thêm 1 từ]  [Paste Markdown]                              │ │
│  └────────────────────────────────────────────────────────────────┘ │
│  [+ Tạo bảng từ vựng mỗi]  [? Paste bảng]                         │
├─────────────────────────────────────────────────────────────────────┤
│  ? Cấu trúc Ngữ pháp                        col-span-3             │
│  [tiêu đề ngữ pháp input]                      [Copy]               │
│  ┌────────────────────────────────────────────────────────────────┐ │
│  │ Usage | Giải thích | Về d? | ?                                │ │
│  └────────────────────────────────────────────────────────────────┘ │
│  [+ Thêm Ngữ pháp]  [Nhập nhiều]  [? Paste]                       │
├─────────────────────────────────────────────────────────────────────┤
│  ? Quiz Nhanh                                                        │
│  [danh sách câu hỏi]                                                 │
│  [+ Thêm câu hỏi]                                                    │
└──────────────────────────────────────────────────────────────────────┘
```

### 3.2 Block Management

| Thao từc | Trigger | Hành vi |
|---------|---------|--------|
| **Thêm block** | Nút "? Thêm Block nội dung" (đều form) | Tạo block rỗng mỗi, append vềo cuối mảng `blocks[]` |
| **Xóa block** | Icon ? gốc phải của block | `window.confirm("Bạn có chức muốn xóa phần này không?")` → `blocks.filter(b => b.id !== blockId)` |
| **Chỉnh sửa mô tả** | `textarea` (2 rows) trong block | `updateBlockField(blockId, 'description', value)` ngay lớp từc (realtime) |
| **Sắp xếp** | Không có | Thứ tự = thứ tự append, không có drag-drop |

### 3.3 Empty State

Khi `blocks.length === 0`:
```
┌──────────────────────────────────────────────┐
│  (chưa có nội dung)                          │  ← border-dashed, text-center
└──────────────────────────────────────────────┘
```

Submit trong CreateVideoForm số fail với error: **"Bài học chưa có nội dung nào."**

---

## 4. Component 1: Audio Upload

### 4.1 Layout (trong block)

```
┌─────────────────────────────────┐
│ ? AUDIO                        │
│ ─────────────────────────────── │
│ [tên-file-1.mp3]            [?] │
│ [tên-file-2.wav]            [?] │
│                                 │
│ [? Upload Audio (dashed)]       │
└─────────────────────────────────┘
```

### 4.2 Spec Chi Tiết

| Thuộc tênh | Giá trị |
|-----------|---------|
| **Section header** | `? AUDIO` (uppercase, gray-400) |
| **File input** | `accept="audio/*"`, ?n (`className="hidden"`) |
| **Trigger** | Label bao ngoài (`<label>`) ? click anywhere trong ? dashed ?? chọn file |
| **Multiple** | ? Không (single file mỗi lần) |
| **Upload ngay** | ? Ngay khi chọn file → `handleUpload(file, 'audio', blockId)` |
| **Loading state** | Nút chuyển thành spinner `<Loader2 animate-spin>` khi `uploading=true` |
| **Disabled khi** | `uploading === true` (toàn bộ form, không chỉ 1 block) |

### 4.3 Sau Upload Thành Cầng

```typescript
const newAudio: BlockAudio = {
    id: uuidv4(),           // ID mỗi
    name: file.name,        // Tên file gốc
    url: downloadURL        // Firebase Storage URL
};
// Append vềo block.audios[]
updateBlockField(blockId, 'audios', [...(block.audios || []), newAudio]);
```

### 4.4 Xóa Audio

Click **?** bạn cầnh tên file → `removeSubItem(blockId, 'audios', audio.id)`:
- **Lưu ý**: Chỉ xóa khỏi state local (không xóa file trên Firebase Storage)

### 4.5 Hiển Thị Phđa User (AudioBlockItem)

```
┌────────────────────────────────────────────────────────────────────┐
│  ?  [tên-file.mp3]          [━━━━━━━━━━━━○━━━━━] ? ??  audio   │
│      (Volume2 icon)           (HTML5 audio controls - nodownload)   │
└────────────────────────────────────────────────────────────────────┘
```

- Container: `bg-indigo-50`, `border-indigo-100`, `rounded-xl`
- Audio controls: `controlsList="nodownload"` → ?n nút từi về
- Tên file: truncated, `font-bold text-indigo-900`

---

## 5. Component 2: Video Clip Upload

### 5.1 Layout (trong block)

```
┌─────────────────────────────────┐
│ ? VIDEO                        │
│ ─────────────────────────────── │
│ [clip-intro.mp4]            [?] │
│ [demo-scene.mov]            [?] │
│                                 │
│ [? Upload Video (pink dashed)]  │
└─────────────────────────────────┘
```

### 5.2 Spec Chi Tiết

| Thuộc tênh | Giá trị |
|-----------|---------|
| **File input** | `accept="video/*"`, ?n, single file |
| **Màu sốc** | Pink (phần biết với tab Video lesson) |
| **Upload ngay** | ? → `handleUpload(file, 'video', blockId)` |
| **Loading** | Spinner khi `uploading=true` |

> **Phần biết với type=`video` (lesson):** Video ? Đây là **clip ngắn bạn trong block**, không phải toàn bộ bài học. N? không được track progress, không có iframe embed.

### 5.3 Sau Upload Thành Cầng

```typescript
const newVideo: BlockVideo = {
    id: uuidv4(),
    name: file.name,
    url: downloadURL
};
updateBlockField(blockId, 'videos', [...(block.videos || []), newVideo]);
```

### 5.4 Hiển Thị Phđa User

```html
<video controls className="w-full rounded-lg shadow">
    <source src={video.url} />
</video>
<p>{video.name}</p>
```

Render trong `renderCustomContent()` → vựng lớp `block.videos[]`

---

## 6. Component 3: Image Upload (Spoiler)

### 6.1 Layout (trong block)

```
┌─────────────────────────────────────┐
│ ? HÌNH ẢNH                         │
│ ─────────────────────────────────── │
│ ┌───────────────────────┐           │
│ │  [preview 96px]       │  [?]      │
│ └───────────────────────┘           │
│ ? Che ảnh này (spoiler)             │
│                                     │
│ [? Upload ảnh (blue dashed)]        │
└─────────────────────────────────────┘
```

### 6.2 Spec Chi Tiết

| Thuộc tênh | Giá trị |
|-----------|---------|
| **File input** | `accept="image/*"`, single |
| **Preview** | `<img>` trong card, `h-24 object-contain bg-white` |
| **Xóa** | Nút ? absolute top-right của card (`-top-2 -right-2`) |
| **Upload ngay** | ? → `handleUpload(file, 'image', blockId)` |

### 6.3 Spoiler Checkbox

| State | Mô tả |
|-------|-------|
| `isSpoiler = false` (default) | ảnh hiển thị mở ngay khi user vềo bài |
| `isSpoiler = true` | ảnh bộ ?n (collapsed) mục ?ảnh, user phải click ?? expand |

**Toggle:** `toggleImageSpoiler(blockId, imageId, currentStatus)`:
```typescript
const newImages = block.images.map(img =>
    img.id === imageId
        ? { ...img, isSpoiler: !currentStatus }
        : img
);
updateBlockField(blockId, 'images', newImages);
```

**Caption:** Hiện từi không có UI nhập caption ? Admin (caption l? string rỗng `''`). Caption được hiển thị ? user view nếu có giá trị.

### 6.4 Hiển Thị Phđa User (ExpandableImage)

```
┌────────────────────────────────────────────────────────────────────┐
│  [Tiêu đề / caption]                                  [━] hoặc [+] │  ← header, bg-slate-800
├────────────────────────────────────────────────────────────────────┤
│                                                                     │  ← (nếu isExpanded=true)
│                      [hình ảnh]                                     │
│                                                                     │
└────────────────────────────────────────────────────────────────────┘
```

| Logic | Hành vi |
|-------|--------|
| `isSpoiler=true` | `isDefaultHidden=true` → `isExpanded` bắt đầu = `false` |
| `isSpoiler=false` | `isDefaultHidden=false` → `isExpanded` bắt đầu = `true` |
| Có `caption` | Header hiển thị text caption; nếu collapsed thêm `"(?? thu gắn)"` |
| Không có `caption` | Header hiển thị gốch ngang (handle) ?? user kéo |
| Nút toggle | `[━]` khi expanded, `[+]` khi collapsed |
| Animation | `animate-in fade-in slide-in-from-top-1 duration-300` |

---

## 7. Component 4: Vocabulary Groups (Bảng từ vựng)

> Đây là component phọc tập nhật trong LessonBuilder ? h? tr? nhiều bảng từ vựng (multi-group) trong một block.

### 7.1 Layout Tổng Thể (chiâm `col-span-2`)

```
┌───────────────────────────────────────────────────────────────────────────┐
│ ? Từ VềNG (NHIỀU BẢNG)                                                   │
│ ─────────────────────────────────────────────────────────────────────────  │
│  ┌─────────────────────────────────────────────────────────────────────┐  │
│  │  [Tiêu đề nhóm 1...]              [Copy ?]  [Trash ?]            │  │
│  │  ┌─────────────────────────────────────────────────────────────┐   │  │
│  │  │ Word/IPA        │ Meaning          │ Note        │ ?        │   │  │
│  │  ├─────────────────┼──────────────────┼─────────────┼──────────┤   │  │
│  │  │ apple  /ap/     │ ?? Tạo ?? リンゴ│ Danh từ    │  ?       │   │  │
│  │  │ ...             │ ...              │ ...         │  ?       │   │  │
│  │  └─────────────────────────────────────────────────────────────┘   │  │
│  │  [+ Thêm 1 từ]                [Paste Markdown]                      │  │
│  └─────────────────────────────────────────────────────────────────────┘  │
│                                                                            │
│  [+ Tạo bảng từ vựng mỗi]               [? Paste bảng]                   │
└────────────────────────────────────────────────────────────────────────────┘
```

### 7.2 VocabularyGroup CRUD

#### 7.2.1 Tạo Group Mỗi

| Thao từc | Chi tiết |
|---------|---------|
| **Trigger** | Nút "? Tạo bảng từ vựng mỗi" (dashed, `border-gray-300`) |
| **Action** | `addVocabularyGroup(blockId)` |
| **State mỗi** | `{ id: uuidv4(), title: '', vocabularies: [] }` |
| **Append** | Vềo cuối `block.vocabularyGroups[]` |

#### 7.2.2 Đôi Tiêu đề Group

| Thao từc | Chi tiết |
|---------|---------|
| **UI** | `<input type="text" placeholder="Tiêu đề bảng này (VD: động từ)...">` |
| **Style** | `border-b border-indigo-200`, không có border xung quanh |
| **Action** | `updateGroupTitle(blockId, groupId, newTitle)` ? realtime onChange |

#### 7.2.3 Xóa Group

| Thao từc | Chi tiết |
|---------|---------|
| **Trigger** | Icon ? bạn phải tiêu đề group |
| **Confirm** | `window.confirm("Xóa bảng từ vựng này?")` |
| **Action** | `removeVocabularyGroup(blockId, groupId)` → filter group khỏi `vocabularyGroups[]` |

### 7.3 Vocabulary Item CRUD

#### 7.3.1 Thêm 1 Từ (prompt dialogs)

| Prompt | Câu hỏi | Bắt buộc |
|-------|---------|:-------:|
| 1 | `"Nhập từ vựng (Word):"` | ? (cancel → abort) |
| 2 | `"Nhập phiên âm (IPA):" ""` | ? |
| 3 | `"Nghđa Tiếng Việt:" ""` | ? |
| 4 | `"Nghđa Tiếng Nhật:" ""` | ? |
| 5 | `"Ghi chú (Note):" ""` | ? |

**Action:** `addVocabToGroup(blockId, groupId)` → tạo `BlockVocabulary` mỗi append vềo group

#### 7.3.2 Xóa Từ

Click **?** bạn phải hàng → `removeVocabFromGroup(blockId, groupId, vocabId)`

### 7.4 Vocabulary Table Render (Admin)

| Cột | Nội dung | Width |
|-----|---------|-------|
| **Word/IPA** | `vocab.word` (bold indigo) + `/vocab.ipa/` (gray, text-10px, mono) | auto |
| **Meaning** | ?? `vocab.meaningVi` + ?? `vocab.meaningJa` | auto |
| **Note** | `vocab.note` (italic gray) | auto |
| **?** | Nút xóa | 6px |

**Table container:** `max-h-48 overflow-y-auto` (scroll khi nhiều từ)

### 7.5 User View ? VocabularySection

```
┌────────────────────────────────────────────────────────────────────┐
│  ?  VOCABULARY (5 words)                                    [+]  │  ← header bg-blue-500, cursor-pointer
├────────────────────────────────────────────────────────────────────┤
│  Word / IPA          │ Meaning              │ Note                 │  ← (khi expanded)
├──────────────────────┼──────────────────────┼──────────────────────┤
│  apple  ?           │ ?? Tạo              │ Danh từ             │
│  /??p.?l/            │                      │                      │
│  ─────────────────────────────────────────────────────────────────│
│  run    ?           │ ?? Chạy             │ động từ             │
│  /rʌn/               │ ?? 走る             │                      │
└────────────────────────────────────────────────────────────────────┘
```

| Logic | Hành vi |
|-------|--------|
| **Default state** | Collapsed (`isExpanded = false`) |
| **Hiển thị VI** | Khi `i18n.language === 'vi'` hoặc `'en'` |
| **Hiển thị JA** | Khi `i18n.language === 'ja'` |
| **Fallback** | Nếu không có nghđa theo ngôn ngữ hiện tại → hiển thị nghđa cần lỗi |
| **TTS** | Icon ? cầnh mỗi từ → `SpeechSynthesisUtterance(vocab.word)` |
| **TTS language detect** | Regex Unicode: có k? từ Nhật → `lang='ja-JP'`; cần lỗi → `lang='en-US'` |
| **TTS rate** | `utterance.rate = 0.9` (chậm hơn bạnh thường) |
| **Tiêu đề section** | `group.title` nếu có, fallback: `"Vocabulary ({n})"` |

---

## 8. Component 5: Grammar (Ngữ pháp)

### 8.1 Layout (chiâm `col-span-3`, toàn chiểu ngang)

```
┌────────────────────────────────────────────────────────────────────────┐
│ ? CẤU TRÚC NGỮ PHÁP                                     [Copy ?]   │
│ [Tiêu đề ngữ pháp (VD: Thứ hiện tại ??n)...]                          │
│ ─────────────────────────────────────────────────────────────────────  │
│ ┌──────────────────────────────────────────────────────────────────┐   │
│ │ Cách dùng │ Giải thích                  │ Về d?          │ #    │   │
│ ├───────────┼─────────────────────────────┼────────────────┼──────┤   │
│ │ S + V(s)  │ ?? Diễn từ thời quen      │ I go to school │  ?   │   │
│ │           │ ?? 習慣や事実を表す         │ every day.     │      │   │
│ └──────────────────────────────────────────────────────────────────┘   │
│ [+ Thêm Ngữ pháp]  [Nhập nhiều]  [? Paste]                           │
└────────────────────────────────────────────────────────────────────────┘
```

### 8.2 Grammar CRUD

#### 8.2.1 Thêm 1 Item (prompt dialogs)

| Prompt | Câu hỏi | Bắt buộc |
|-------|---------|:-------:|
| 1 | `"Mục đích số dùng (Usage):"` | ? (cancel → abort) |
| 2 | `"Giải thích Tiếng Việt:" ""` | ? |
| 3 | `"Giải thích Tiếng Nhật:" ""` | ? |
| 4 | `"Về d? (Example):" ""` | ? |

**Action:** `addGrammar(blockId)` → append `BlockGrammar` vềo `block.grammars[]`

#### 8.2.2 Xóa Item

Click **?** bạn phải hàng → `removeSubItem(blockId, 'grammars', item.id)`

#### 8.2.3 Tiêu đề Section

`<input>` → `updateBlockField(blockId, 'grammarTitle', value)` ? lưu vềo `block.grammarTitle`

### 8.3 Grammar Table Render (Admin)

| Cột | Nội dung | Width |
|-----|---------|-------|
| **Cách dùng** | `grammar.usage` (bold indigo) | 25% |
| **Giải thích** | ?? `explanationVi` + ?? `explanationJa` | 25% |
| **Ví dụ** | `dangerouslySetInnerHTML` ? `\n` → `<br/>` (font-mono, bg-gray-50) | 33% |
| **?** | Nút xóa | 8px |

**Table container:** `overflow-x-auto`, `min-w-[600px]` ? scroll ngang nếu màn hình như

### 8.4 User View ? GrammarSection

```
┌────────────────────────────────────────────────────────────────────┐
│  ?  THỨ HIỆN TừI ??N (3 explain)                           [+]  │  ← header bg-orange-50
├────────────────────────────────────────────────────────────────────┤
│  Usage      │ Explanation              │ Example                   │  ← (khi expanded)
├─────────────┼──────────────────────────┼───────────────────────────┤
│  S + V(s)   │ ?? Diễn từ thời quen   │ ┌──────────────────────┐ │
│             │ ?? 習慣を表す           │ │ I go to school.      │ │
│             │                          │ │ She works here.      │ │
│             │                          │ └──────────────────────┘ │
└────────────────────────────────────────────────────────────────────┘
```

| Logic | Hành vi |
|-------|--------|
| **Default state** | Collapsed (`isExpanded = false`) |
| **Header color** | `bg-orange-50`, icon BookOpen màu orange-600 |
| **Hiển thị VI/JA** | Tương từ VocabularySection |
| **Fallback** | Nếu không có nghđa theo ngôn ngữ hiện tại → hiển thị nghđa cần lỗi |
| **Example render** | `whitespace-pre-line` trong `bg-gray-50 rounded border font-mono` |
| **Tiêu đề** | `block.grammarTitle` nếu có, fallback: `"Grammar"` |

---

## 9. Component 6: Inline Quiz (Quiz nhanh)

### 9.1 Layout (trong block)

```
┌─────────────────────────────────────┐
│ ? QUIZ NHANH                        │
│ ─────────────────────────────────── │
│ [What is the correct formở]     [?] │
│ [Choose the best answer]        [?] │
│                                     │
│ [+ Thêm câu hỏi (orange dashed)]   │
└─────────────────────────────────────┘
```

> Danh sách chỉ hiển thị `question` text (truncated, line-clamp-2). Admin không th? edit sau khi tạo ? phải xóa về tạo lỗi.

### 9.2 Tạo Quiz Item (prompt dialogs)

| Prompt | Câu hỏi | Bắt buộc | Ghi chú |
|-------|---------|:-------:|--------|
| 1 | `"Nhập câu hỏi:"` | ? | Cancel → abort |
| 2 | `"Nhập các ??p ?n (ngăn cách bằng dấu phẩy):"` | ? | Cancel → abort; split by `,` |
| 3 | `"Chọn ??p ?n động (1-{n}):" "1"` | ? | 1-based; convert: `correctIndex = parseInt(str) - 1` |
| ? | (explanation không có trong prompt) | ? | Mục ?ảnh `explanation: ''` |

**Validation sơ đồp ?n động:**
```typescript
correctIndex = (correctIndex >= 0 && correctIndex < answers.length)
    ? correctIndex
    : 0; // fallback về 0 nếu nhập sai
```

### 9.3 Xóa Quiz Item

Click **?** bạn cầnh → `removeSubItem(blockId, 'quizzes', quizId)`

> ?? Hiện từi **không có UI edit** quiz ?? tạo. Phải xóa về tạo lỗi.

### 9.4 User View ? InlineQuizItem

```
┌────────────────────────────────────────────────────────────────────┐
│  [Q.1]  What is the past tense of "go"?                            │
│                                                                     │
│  ○ goed                                                            │
│  ● went     ← (khi chọn: highlight indigo)                         │
│  ○ gone                                                            │
│                                                                     │
│  [KIỂM TRA]    ← (hiện khi ?? chọn, ?n sau submit)                │
├────────────────────────────────────────────────────────────────────┤
│  ? đúng rồi!                                   ← bg-green-50       │
│  (explanation text nếu có)                                         │
└────────────────────────────────────────────────────────────────────┘
```

| State | Màu nút ??p ?n |
|-------|---------------|
| Chưa submit, chưa chọn | `border-gray-300 hover:bg-gray-100` |
| Chưa submit, đang chọn | `border-indigo-600 bg-indigo-50 text-indigo-900` |
| ?? submit ? ??p ?n động | `bg-green-100 border-green-500 text-green-800` |
| ?? submit ? ??p ?n sai ?? chọn | `bg-red-100 border-red-500 text-red-800` |
| ?? submit ? các ??p ?n cần lỗi | `border-gray-200 opacity-50` |

**Nút submit:** Hiển thị khi `!submitted && selected !== null`. Text: `t('detail.quiz.check')` (i18n)

**Sau submit:**
- Hiển thị kết quả: `đúng rồi!` (green) hoặc `Sai rồi.` (red)
- Nếu có `explanation` → hiển thị bạn dưới kết quả
- **Không có Retry** ? user phải reload trang ?? làm lỗi

---

## 10. Bulk Import – Nhập Hàng Loạt

### 10.1 Bulk Import Từ Vựng

**Trigger:** Nút **"Paste Markdown"** trong mỗi VocabularyGroup

**UI khi active:**
```
┌──────────────────────────────────────────────────────────────────────┐
│ PASTE MARKDOWN VềO BẢNG "động từ"        Word | IPA | VN | JP | Note │  ← header
│ ┌────────────────────────────────────────────────────────────────┐   │
│ │ Apple | /ap/ | Tạo | ...  | Note                              │   │  ← textarea font-mono
│ │ Run | /rʌn/ | Chạy | 走る |                                   │   │
│ └────────────────────────────────────────────────────────────────┘   │
│ [Hủy]                                    [Lưu vềo bảng]              │
└──────────────────────────────────────────────────────────────────────┘
```

**State quản lý:**
```typescript
const [activeBulk, setActiveBulk] = useState<{
    blockId: string;
    groupId?: string;    // Nếu có = bulk vocab ccho group này
    type?: 'grammar';    // Nếu có = bulk grammar
} | null>(null);
const [bulkText, setBulkText] = useState('');
```

**Parse Logic (handleBulkImport ? vocab):**

```
Input format: Word | IPA | meaningVi | meaningJa | Note

Cho mỗi line:
  1. Trim, bộ | đều/cuối dùng: line.trim().replace(/^\||\|$/g, '')
  2. Nếu dùng rỗng → skip
  3. Split theo '|', trim tên phần
  4. parts[0] (word) bắt buộc; nếu rỗng → skip
  5. parts[1..4] optional, default ''
  6. Tạo BlockVocabulary mỗi với id = uuidv4()
```

**Kết quả:** Append tất cả từ mỗi vềo `group.vocabularies[]` (không replace, chỉ thêm)

---

### 10.2 Bulk Import Ngữ Pháp

**Trigger:** Nút **"Nhập nhiều"** trong Grammar section

**UI khi active:**
```
┌──────────────────────────────────────────────────────────────────────┐
│ NHẬP MARKDOWN (GRAMMAR)        Usage | VN | JP | Example             │  ← header
│ ┌────────────────────────────────────────────────────────────────┐   │
│ │ Thời quen | Diễn từ hành động lớp lỗi | 繰り返す動作 | ...    │   │  ← textarea, rows=5
│ └────────────────────────────────────────────────────────────────┘   │
│ [Hủy]                                    [Lưu Grammar]               │
└──────────────────────────────────────────────────────────────────────┘
```

**Parse Logic (handleBulkImport ? grammar):**

```
Input format: Usage | explanationVi | explanationJa | Example

Cho mỗi line:
  1. Trim, bộ | đều/cuối
  2. Nếu dùng rỗng → skip
  3. Split theo '|', trim tên phần
  4. parts[0] (usage) bắt buộc; nếu rỗng → skip
  5. parts[1..3] optional, default ''
  6. Tạo BlockGrammar mỗi với id = uuidv4()
```

**Kết quả:** Append vềo `block.grammars[]`

---

### 10.3 động Bulk UI

Sau khi `handleBulkImport()` thành công: `setActiveBulk(null)`, `setBulkText('')`  
Click Hủy: `setActiveBulk(null)` (không xóa data ?? nhập vềo form)

---

## 11. Clipboard Copy & Paste – Sao Chép Giữa Blocks

### 11.1 Hàng Số Clipboard Type

```typescript
const CLIPBOARD_TYPES = {
    VOCAB_GROUP: 'VIDEO_HUB_VOCAB_GROUP',
    GRAMMAR_LIST: 'VIDEO_HUB_GRAMMAR_LIST'
};
```

### 11.2 Copy VocabularyGroup

**Trigger:** Icon ? (Copy) bạn phải tiêu đề group

```typescript
// Payload lưu vềo clipboard:
{
    "type": "VIDEO_HUB_VOCAB_GROUP",
    "data": {
        "id": "...",
        "title": "động từ",
        "vocabularies": [...]
    }
}
```

**Thông báo:** `alert("?? copy bảng từ vựng!")` sau khi thành công

### 11.3 Paste VocabularyGroup

**Trigger:** Icon ? (ClipboardPaste) ? dưới công khu vềc Vocabulary

```typescript
// Validation flow:
1. ??c clipboard text
2. JSON.parse → nếu lỗi: alert("Clipboard không chưa dữ liệu hợp lệ!...")
3. Check parsed.type === CLIPBOARD_TYPES.VOCAB_GROUP
   → nếu sai: alert("Dữ liệu trong clipboard không phải l? Bảng từ vựng (Có thể bạn đang copy Ngữ pháp?).")
4. Tạo group mỗi:
   {
       id: uuidv4(),                       // ID mỗi
       title: sourceGroup.title + " (Copy)",
       vocabularies: sourceGroup.vocabularies.map(v => ({
           ...v,
           id: uuidv4()                    // IDs mỗi cho tên từ
       }))
   }
5. Append vềo block.vocabularyGroups[]
```

### 11.4 Copy Grammar List

**Trigger:** Icon ? (Copy) ? header section Grammar

```typescript
// Payload:
{
    "type": "VIDEO_HUB_GRAMMAR_LIST",
    "data": [...BlockGrammar[]]
}
```

**Thông báo:** `alert("?? copy danh sách ngữ pháp!")`

### 11.5 Paste Grammar List

**Trigger:** Icon ? (ClipboardPaste) trong actions của Grammar section

```typescript
// Validation:
1. ??c clipboard text
2. JSON.parse → nếu lỗi: alert(...)
3. Check parsed.type === CLIPBOARD_TYPES.GRAMMAR_LIST
   → nếu sai: alert("Dữ liệu trong clipboard không phải l? Danh sách ngữ pháp.")
4. Map tất cả grammar với IDs mỗi: newGrammars = sourceGrammars.map(g => ({ ...g, id: uuidv4() }))
5. Append vềo block.grammars[] (không replace ? chỉ thêm)
```

### 11.6 Bảng Tên Hợp Clipboard

| Thao từc | Source | Destination | Kết quả |
|---------|--------|------------|--------|
| Copy VocabGroup | Nhóm từ vựng có thể | Clipboard | JSON với type marker |
| Paste VocabGroup | Clipboard | Bất kỳ block nào | Nhóm mỗi + "(Copy)", IDs reset |
| Copy GrammarList | Toàn bộ grammar của block | Clipboard | JSON array với type marker |
| Paste GrammarList | Clipboard | Bất kỳ block nào | Append vềo grammar list, IDs reset |
| Paste sai type | Clipboard (sai loại) | ? | Alert thông báo lỗi loại dữ liệu |
| Clipboard rỗng/invalid | ? | ? | Alert thông báo dữ liệu không hợp lệ |

---

## 12. Upload Logic – Xử Lý Upload Media

### 12.1 Hàm `handleUpload`

```typescript
const handleUpload = async (
    file: File,
    type: 'audio' | 'image' | 'video',
    blockId: string
): Promise<void>
```

### 12.2 Storage Path

```
artifacts/video-hub-prod-id/assets/{courseId}/{lessonId}/{uuid}_{filename}
```

Về d?:
```
artifacts/video-hub-prod-id/assets/abc123/def456/7f2a1b3c_audio_lesson1.mp3
artifacts/video-hub-prod-id/assets/abc123/def456/9e4c2d5f_image_vocab.jpg
```

- `courseId` = prop từ CreateVideoForm
- `lessonId` = `draftVideoId` = pre-generated UUID (tạo lúc mở form)
- `{uuid}` = `uuidv4()` mỗi mỗi lần upload (trênh conflict)

### 12.3 Upload Flow

```
1. setUploading(true)  ← Block toàn bộ upload buttons
2. storageRef = ref(storage, filePath)
3. uploadTask = uploadBytesResumable(storageRef, file)
4. Chỉ complete (không hiện progress % ? Đây ? khác với CreateVideoForm)
5. downloadURL = await getDownloadURL(uploadTask.snapshot.ref)
6. Tạo Block item mỗi (BlockAudio/BlockImage/BlockVideo) với URL
7. Append vềo block's array
8. setUploading(false)
```

### 12.4 Lỗi Upload

```typescript
catch (error) {
    console.error("Upload failed:", error);
    alert("Upload thất bại!");
    setUploading(false);
}
```

### 12.5 Sharing State `uploading`

`uploading` l? **1 state dùng chung** cho toàn bộ LessonBuilder:
- Khi 1 file đang upload → TừT Có nút upload của tất cả blocks bộ disable
- Nút upload hiển thị `<Loader2 className="animate-spin">` thay về icon `<UploadCloud>`

---

## 13. Legacy Data Migration

### 13.1 Vấn đề

Data có (trước khi có feature VocabularyGroups) lưu từ vựng trực tiếp trong `block.vocabularies[]` về `block.vocabularyListTitle`:

```json
// DATA Có (legacy):
{
    "id": "...",
    "vocabularies": [{ "word": "apple", ... }],
    "vocabularyListTitle": "Từ vựng bài 1"
}

// DATA MởI (current):
{
    "id": "...",
    "vocabularyGroups": [{
        "id": "new-uuid",
        "title": "Từ vựng bài 1",
        "vocabularies": [{ "word": "apple", ... }]
    }]
}
```

### 13.2 Hàm `migrateBlocks`

Chạy một lần trong `useState` initializer:

```typescript
const migrateBlocks = (blocks: LessonBlock[]) => {
    return blocks.map(b => {
        const hasLegacyVocab = b.vocabularies && b.vocabularies.length > 0;
        const hasGroups = b.vocabularyGroups && b.vocabularyGroups.length > 0;

        if (hasLegacyVocab && !hasGroups) {
            // Tạo 1 group mục ?ảnh từ legacy data
            return {
                ...b,
                vocabularies: [],           // Xóa legacy field
                vocabularyListTitle: '',    // Xóa legacy field
                vocabularyGroups: [{
                    id: uuidv4(),
                    title: b.vocabularyListTitle || 'Từ vựng (Default)',
                    vocabularies: b.vocabularies || []
                }]
            };
        }

        if (!b.vocabularyGroups) {
            return { ...b, vocabularyGroups: [] }; // đảm bảo field tồn tại
        }

        return b;
    });
};
```

**Thời điểm chạy:** `useState<LessonBlock[]>(migrateBlocks(initialBlocks))` ? chỉ chạy 1 lần khi component mount.

**Lưu ý:** Migration chỉ ? frontend state. Data trong Firestore chưa được cập nhật cho ??n khi user save.

---

## 14. User View – Render Phía Học Viên

### 14.1 Hàm Render `renderCustomContent`

Trong `CourseDetailPage.tsx`, khi `selectedVideo.type === 'custom'`:

```typescript
const renderCustomContent = () => {
    if (!selectedVideo?.blockData) return <p>No content</p>;

    return (
        <div>
            {selectedVideo.blockData.map((block, blockIndex) => (
                <div key={block.id} className="mb-12">
                    {/* Description */}
                    {block.description && <ReactMarkdown>...</ReactMarkdown>}

                    {/* Video clips */}
                    {block.videosố.map(v => <video controls>...))}

                    {/* Vocabulary Groups */}
                    {block.vocabularyGroupsố.map(group => (
                        <VocabularySection
                            key={group.id}
                            vocabularies={group.vocabularies}
                            title={group.title}
                        />
                    ))}

                    {/* Grammar */}
                    {block.grammars && block.grammars.length > 0 && (
                        <GrammarSection
                            grammars={block.grammars}
                            title={block.grammarTitle}
                        />
                    )}

                    {/* Audio items */}
                    {block.audiosố.map(a => <AudioBlockItem ... />)}

                    {/* Images */}
                    {block.imagesố.map(img => (
                        <ExpandableImage
                            url={img.url}
                            caption={img.caption}
                            isDefaultHidden={img.isSpoiler}
                        />
                    ))}

                    {/* Inline Quizzes */}
                    {block.quizzesố.map((q, idx) => (
                        <InlineQuizItem quiz={q} index={idx} />
                    ))}
                </div>
            ))}

            {/* Mark Complete Button */}
            <button onClick={() => handleMarkComplete(videoId, true)}>
                Đánh dấu hoàn thành
            </button>
        </div>
    );
};
```

### 14.2 Th? Từ Render Có ?ảnh

Trong mỗi block, thứ tự render l? **có ?ảnh** (không phụ thuộc vềo thứ tự user thêm vềo):

| # | Thành phần | Component |
|---|-----------|----------|
| 1 | `block.description` | `<ReactMarkdown>` ? `prose prose-purple prose-lg` |
| 2 | `block.videos[]` | `<video controls>` + tên file |
| 3 | `block.vocabularyGroups[]` | `<VocabularySection>` (collapsed) |
| 4 | `block.grammars[]` | `<GrammarSection>` (collapsed) |
| 5 | `block.audios[]` | `<AudioBlockItem>` |
| 6 | `block.images[]` | `<ExpandableImage>` |
| 7 | `block.quizzes[]` | `<InlineQuizItem>` |

### 14.3 Nút Đánh Dấu Hoàn Thành

Hiển thị ? cuối toàn bộ `renderCustomContent()`, **sau tất cả blocks**:

| State | Style | Action |
|-------|-------|--------|
| Chưa hoàn thành | `bg-purple-600 hover:bg-purple-700 text-white` | Click → `toggleVideoProgress(userId, courseId, videoId, true)` |
| ?? hoàn thành | `bg-green-100 text-green-700 cursor-default` + `<CheckCircle2>` + "?? hoàn thành" | Click không có tác dụng |

---

## 15. Luồng Sự Kiện (Event Flow) Toàn Bộ

### 15.1 Tạo Bài Custom (Admin)

```
1. Admin chọn type="custom" trong CreateVideoForm
   ├── LessonBuilder mount với initialBlocks=[]
   └── migrateBlocks([]) = []

2. Admin click "Thêm Block nội dung"
   └── addBlock() → blocks = [{ id: uuid, audios:[], ... }]

3. Admin nhập description (textarea)
   └── updateBlockField(blockId, 'description', value)

4. Admin upload audio file
   ├── onChange → handleUpload(file, 'audio', blockId)
   ├── setUploading(true) → buttons disabled
   ├── uploadBytesResumable → Firebase Storage
   ├── getDownloadURL
   ├── updateBlockField(blockId, 'audios', [..., newAudio])
   └── setUploading(false)

5. Admin tạo vocab group → thêm từ → (bulk import hoặc 1-1)
   └── updateBlockField(blockId, 'vocabularyGroups', newGroups)

6. Admin tạo grammar → (bulk import hoặc 1-1)
   └── updateBlockField(blockId, 'grammars', newGrammars)

7. Admin click Submit trong CreateVideoForm
   ├── validate: selectedSessionId, textTitle, lessonBlocks.length > 0
   └── addVideo(courseId, sessionId, title, '', storageFolderPath, adminId,
               draftVideoId, 'custom', '', '', lessonBlocks)
         └── Firestore: doc set với blockData = lessonBlocks

8. onChange callback → CreateVideoForm nhận blocks mỗi
   └── setLessonBlocks(blocks)
```

### 15.2 Edit Bài Custom (Admin)

```
1. Admin click Edit video trong VideoList
   └── openVideoForm với initialVideo = video

2. CreateVideoForm mount với isEditing=true
   └── LessonBuilder mount với initialBlocks = initialVideo.blockData

3. migrateBlocks(initialBlocks) chạy:
   ├── Nếu legacy vocab → convert sang vocabularyGroups
   └── Nếu không có vocabularyGroups → thêm field rỗng

4. Admin thực hiện chỉnh sửa...

5. Admin click Submit
   └── updateVideo(courseId, draftVideoId, { ...commonData, blockData: lessonBlocks })
```

### 15.3 User Xem Bài Custom

```
1. User chọn bài custom trong Roadmap sidebar

2. CourseDetailPage render renderCustomContent()
   └── Map qua video.blockData[]

3. Mỗi block: render 7 thành phần theo thứ tự có ?ảnh
   ├── VocabularySection + GrammarSection: collapsed mục ?ảnh
   └── ExpandableImage: collapsed nếu isSpoiler=true

4. User mở VocabularySection → expand
   └── Hiển thị bảng với TTS button cho mỗi từ

5. User nhận TTS ?
   ├── window.speechSynthesis.cancel()
   ├── new SpeechSynthesisUtterance(vocab.word)
   ├── Detect ngôn ngữ bảng Unicode regex
   └── speechSynthesis.speak(utterance)

6. User tr? lỗi InlineQuizItem
   ├── Chọn ??p ?n → setSelected(idx)
   ├── Click "Kiểm tra" → setSubmitted(true)
   └── Highlight kết quả + hiện explanation

7. User click "Đánh dấu hoàn thành"
   └── toggleVideoProgress(userId, courseId, videoId, true)
         └── setDoc(progressPath) → useUserProgress listener
               └── completedVideoIds update → progress bar update
```

---

## 16. Storage Path & Firestore Mapping

### 16.1 Storage Paths

| Media type | Path |
|-----------|------|
| Audio trong block | `artifacts/video-hub-prod-id/assets/{courseId}/{lessonId}/{uuid}_{filename}` |
| Video clip trong block | `artifacts/video-hub-prod-id/assets/{courseId}/{lessonId}/{uuid}_{filename}` |
| Image trong block | `artifacts/video-hub-prod-id/assets/{courseId}/{lessonId}/{uuid}_{filename}` |

> Tất cả assets của một custom lesson đều được gom vềo công 1 folder `{courseId}/{lessonId}/`.

### 16.2 Firestore Mapping

| Field | Path trong Firestore | Type |
|-------|---------------------|------|
| blockData | `artifacts/video-hub-prod-id/public/data/courses/{courseId}/videos/{videoId}.blockData` | `LessonBlock[]` |
| storagePath | `...videos/{videoId}.storagePath` | `string` (folder path, không phải file) |

### 16.3 Lưu ý Khi Xóa Video Custom

Khi `deleteVideo(courseId, sessionId, videoId, storagePath)`:
- `storagePath` = `artifacts/video-hub-prod-id/assets/{courseId}/{lessonId}` (folder)
- `deleteObject(ref(storage, storagePath))` trên **folder** số fail (Firebase không h? tr? xóa folder)
- Code có `catch` ?? bỏ qua lỗi này: `console.warn("Could not delete object at path (might be a folder)")`
- **Kết quả:** Video doc bộ xóa khỏi Firestore, những **files media trong Storage vền cần** ? cần xử lý cleanup riêng nếu cần

---

*Tài liệu này đặc tả hợp 100% từ source code trực tiếp:*
- *`src/components/Admin/LessonBuilder.tsx`*
- *`src/pages/CourseDetailPage.tsx` (InlineQuizItem, ExpandableImage, AudioBlockItem, VocabularySection, GrammarSection)*
- *`src/services/firebase/videos.ts` (LessonBlock interfaces, addVideo)*
