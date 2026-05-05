# DETAILED SPEC – SESSION TREE MANAGEMENT
## (Tài liệu Đặc tả Chi tiết – Quản lý Cây Session/Chương)

**Dự án:** VideoHub  
**Phiên bản:** 1.0.0  
**Ngày tạo:** 2026-05-01  
**Phạm vi:**
- `src/components/Admin/SessionManagerForm.tsx` – Modal quản lý
- `src/components/Admin/SessionNode.tsx` – Component đệ quy node
- `src/services/firebase/sessions.ts` – Firestore service layer
- `src/hooks/useCourseSessions.ts` – Hook subscribe realtime

---

## MỤC LỤC

1. [Tổng Quan & Vai Trò Trong Hệ Thống](#1-tổng-quan--vai-trò-trong-hệ-thống)
2. [Data Structure & Firestore Schema](#2-data-structure--firestore-schema)
3. [Cấu Trúc Cây 2 Cấp – Quy Tắc Hierarchy](#3-cấu-trúc-cây-2-cấp--quy-tắc-hierarchy)
4. [Build Tree Algorithm – Thuật Toán Xây Cây](#4-build-tree-algorithm--thuật-toán-xây-cây)
5. [Business Rules – Ràng Buộc Nghiệp Vụ Trọng Yếu](#5-business-rules--ràng-buộc-nghiệp-vụ-trọng-yếu)
6. [SessionManagerForm – Modal UI Spec](#6-sessionmanagerform--modal-ui-spec)
7. [SessionNode – Component Đệ Quy](#7-sessionnode--component-đệ-quy)
8. [Operation 1: Tạo Session Gốc (Root)](#8-operation-1-tạo-session-gốc-root)
9. [Operation 2: Tạo Session Con (Child)](#9-operation-2-tạo-session-con-child)
10. [Operation 3: Đổi Tên Session (Update)](#10-operation-3-đổi-tên-session-update)
11. [Operation 4: Di Chuyển Thứ Tự (Move Up/Down)](#11-operation-4-di-chuyển-thứ-tự-move-updown)
12. [Operation 5: Xóa Session (Cascade Delete)](#12-operation-5-xóa-session-cascade-delete)
13. [Operation 6: Chọn Session (Select)](#13-operation-6-chọn-session-select)
14. [Realtime Subscription – useCourseSessions](#14-realtime-subscription--usecoursesessions)
15. [Edge Cases & Lỗi Thường Gặp](#15-edge-cases--lỗi-thường-gặp)
16. [Event Flow – Luồng Sự Kiện Đầy Đủ](#16-event-flow--luồng-sự-kiện-đầy-đủ)

---

## 1. Tổng Quan & Vai Trò Trong Hệ Thống

### 1.1 Mục Đích

`SessionManagerForm` là một **modal toàn màn hình** cho phép Admin xây dựng và chỉnh sửa **cây bài học (course outline)** của một khóa học. Mỗi Session là một "Chương" hoặc "Phần" có thể chứa Videos (bài học) hoặc Sub-sessions (chương con).

### 1.2 Vị Trí Trong Hệ Thống

```
AdminDashboard
  ├── CourseCard → [Quản lý Sessions] → mở SessionManagerForm
  │                                           ↓
  │                                     Tạo/Sửa cây sessions
  │
  └── CreateVideoForm (modal con)
        └── [Chọn Session] → mở SessionManagerForm (chế độ select)
                                           ↓
                                     Click vào session → close modal
                                                       → set selectedSessionId
```

### 1.3 Hai Chế Độ Sử Dụng

| Chế độ | Trigger | onSessionSelected | Mục đích |
|--------|---------|-------------------|----------|
| **Manage** | Từ AdminDashboard | (không dùng) | Chỉ quản lý cây sessions |
| **Select** | Từ CreateVideoForm | Set sessionId vào form cha | Chọn session để gắn video mới |

### 1.4 Tầm Quan Trọng

- **Là xương sống của khóa học**: Mọi video phải thuộc về một session (`sessionId` bắt buộc)
- **Ảnh hưởng đến User View**: Cây hiện ở Roadmap sidebar trong CourseDetailPage
- **Ảnh hưởng tracking**: `videoCount` của session/course được auto-update khi add/delete video
- **Cascade delete**: Xóa session → mất toàn bộ videos + files trong Storage (không hoàn tác)

---

## 2. Data Structure & Firestore Schema

### 2.1 Session Interface

```typescript
interface Session {
    id: string;                  // Auto-generated Firestore doc ID
    courseId: string;            // Khóa học sở hữu session
    title: string;               // Tên chương (string đơn, KHÔNG đa ngôn ngữ)
    orderIndex: number;          // Thứ tự trong cùng cấp (0-based, ascending)
    videoCount: number;          // Số video trực tiếp trong session (auto-update)
    parentId: string | null;     // null = root; string = ID của session cha
    createdAt: number;           // Timestamp ms
}
```

### 2.2 Firestore Path

```
artifacts/video-hub-prod-id/public/data/courses/{courseId}/sessions/{sessionId}
```

Path constants được centralize trong `src/services/firebase/config.ts`:
```typescript
getSessionsCollectionRef(courseId) → CollectionReference<DocumentData>
```

### 2.3 Document Fields Trong Firestore

```json
{
    "courseId": "abc123",
    "title": "Chương 1: Giới thiệu",
    "orderIndex": 0,
    "videoCount": 5,
    "parentId": null,
    "createdAt": Timestamp,
    "updatedAt": Timestamp
}
```

> **Lưu ý:** `id` không được lưu trong document fields – nó là Firestore doc ID, được gán khi load (`{ id: d.id, ...d.data() }`).

### 2.4 Extended Type cho UI – `SessionNodeStructure`

```typescript
interface SessionNodeStructure extends Session {
    children: SessionNodeStructure[];   // Mảng con đệ quy
    videos?: any[];                     // Optional, cho VideoList
}
```

> Type này được build runtime, không lưu vào Firestore.

---

## 3. Cấu Trúc Cây 2 Cấp – Quy Tắc Hierarchy

### 3.1 Cấp Tối Đa: 2 Levels

```
Level 0 (Root)
├── parentId: null
├── Icon: BookOpen 📖 (màu indigo-600)
└── Có thể chứa:
        ├── Videos[] trực tiếp (TRỪ KHI có session con)
        └── Children[] (Level 1)

    Level 1 (Child)
    ├── parentId: string (ID của root)
    ├── Icon: Folder 📁 (màu amber-500)
    └── Chỉ chứa:
            └── Videos[] (KHÔNG được tạo Level 2)
```

### 3.2 Tại Sao Không Có Level 3+?

- UI `SessionNode` chỉ render đệ quy nhưng nút "Thêm chương con" trong child node bị disable thông qua `canAddChild` rule
- Giữ UX đơn giản: quá sâu sẽ khó navigate
- Roadmap sidebar phía user cũng chỉ render flat 2 cấp

### 3.3 Phân Loại Trạng Thái Session

| Trạng thái | Điều kiện | Hành vi |
|-----------|-----------|---------|
| **Empty** | `videoCount = 0` AND `children.length = 0` | Có thể: thêm video, thêm con; isSelectable |
| **Has Videos** | `videoCount > 0` AND `children.length = 0` | Có thể: thêm video; isSelectable; KHÔNG thể thêm con |
| **Has Children** | `videoCount = 0` AND `children.length > 0` | KHÔNG thể: thêm video trực tiếp; KHÔNG isSelectable; có thể thêm con |
| **Hybrid (cấm)** | `videoCount > 0` AND `children.length > 0` | ⚠️ **KHÔNG được phép xảy ra** – ràng buộc UI |

> Trạng thái Hybrid không được tạo bởi UI vì: (1) `canAddChild = videoCount === 0` chặn thêm con khi đã có video; (2) Khi đã có con thì session không `isSelectable` → CreateVideoForm không cho gắn video vào.

---

## 4. Build Tree Algorithm – Thuật Toán Xây Cây

### 4.1 Hàm `buildSessionTree`

```typescript
const buildSessionTree = (sessions: Session[]): SessionNodeStructure[] => {
    const sessionMap: Map<string, SessionNodeStructure> = new Map();
    
    // BƯỚC 1: Tạo map id → node với children rỗng
    sessions.forEach(session => 
        sessionMap.set(session.id, { ...session, children: [], videos: [] })
    );
    
    // BƯỚC 2: Xây quan hệ cha-con
    const tree: SessionNodeStructure[] = [];
    sessionMap.forEach(node => {
        if (node.parentId && sessionMap.has(node.parentId)) {
            sessionMap.get(node.parentId)!.children.push(node);
        } else {
            tree.push(node);  // root nodes
        }
    });
    
    // BƯỚC 3: Sort đệ quy theo orderIndex
    const sortNodes = (nodes: SessionNodeStructure[]) => {
        nodes.sort((a, b) => a.orderIndex - b.orderIndex);
        nodes.forEach(node => {
            if (node.children.length > 0) sortNodes(node.children);
        });
    };
    sortNodes(tree);
    
    return tree;
};
```

### 4.2 Đặc Điểm Quan Trọng

| Đặc điểm | Mô tả |
|---------|------|
| **Time complexity** | O(n log n) – do sort |
| **Orphan handling** | Nếu `parentId` không tồn tại trong map → node được treat như root (push vào tree) |
| **Sort timing** | Sort xảy ra **ngay khi build tree**, không phải lúc render |
| **Memoization** | Trong SessionManagerForm dùng `useMemo(() => buildSessionTree(sessions), [sessions])` |
| **Realtime update** | Mỗi khi `subscribeToSessions` callback fire → `sessions` state đổi → `sessionTree` rebuild tự động |

### 4.3 Ví Dụ Input/Output

**Input (`sessions[]`):**
```json
[
    { "id": "s1", "title": "C2", "orderIndex": 1, "parentId": null },
    { "id": "s2", "title": "C1", "orderIndex": 0, "parentId": null },
    { "id": "s3", "title": "C2.B", "orderIndex": 1, "parentId": "s1" },
    { "id": "s4", "title": "C2.A", "orderIndex": 0, "parentId": "s1" }
]
```

**Output (sorted tree):**
```
[
  { id: "s2", title: "C1", orderIndex: 0, children: [] },
  { id: "s1", title: "C2", orderIndex: 1, children: [
      { id: "s4", title: "C2.A", orderIndex: 0, children: [] },
      { id: "s3", title: "C2.B", orderIndex: 1, children: [] }
  ]}
]
```

---

## 5. Business Rules – Ràng Buộc Nghiệp Vụ Trọng Yếu

### 5.1 Bảng Tổng Hợp Rules

| ID | Rule | Code Logic | Hậu quả khi vi phạm |
|----|------|-----------|---------------------|
| **BR-S01** | `canAddChild = (videoCount === 0)` | `SessionNode.tsx:51` | Nút ➕ Add Child bị ẩn |
| **BR-S02** | `isSelectable = videoCount > 0 \|\| children.length === 0` | `SessionNode.tsx:50` | Click vào session không trigger `onSessionSelected` |
| **BR-S03** | Session con không thể có cháu (max 2 levels) | UI rule (không có level 2 trong render) | — (UI không cho phép) |
| **BR-S04** | `orderIndex` chỉ swap, không re-index | `swapSessionOrder()` | Có thể có gaps trong sequence (vd: 0,2,5) – không sao |
| **BR-S05** | Move chỉ trong siblings (cùng parentId) | `handleMoveSession.filter(s => s.parentId === session.parentId)` | Không thể move qua cấp |
| **BR-S06** | Delete cascade: con + videos + storage files | `deleteSession()` | Không hoàn tác |
| **BR-S07** | Sessions sort by `orderIndex` ascending | Firestore query `orderBy('orderIndex', 'asc')` + buildTree sort | Thứ tự hiển thị nhất quán |
| **BR-S08** | Title không rỗng (trim required) | `if (!newTitle.trim()) return` | Submit/blur không lưu |
| **BR-S09** | Khi rename session đang selected → cập nhật label form cha | `if (sessionId === selectedSessionId) onSessionSelected(...)` | Tránh hiển thị tên cũ |
| **BR-S10** | Khi delete session đang selected → reset selection | `if (sessionId === selectedSessionId) onSessionSelected('', '')` | Tránh state lỗi |

### 5.2 Sơ Đồ Quyết Định Cho Một Session

```
                    ┌───────────────────┐
                    │  Session State    │
                    └────────┬──────────┘
                             │
            ┌────────────────┼────────────────┐
            ▼                ▼                ▼
       videoCount>0    children.len>0      cả hai = 0
            │                │                │
            ▼                ▼                ▼
    canAddChild=false   canAddChild=false  canAddChild=true
    isSelectable=true   isSelectable=false isSelectable=true
            │                │                │
            ▼                ▼                ▼
    [+ Add Child] ẩn    Click không có   Cả 2 đều OK
    Click → select       tác dụng         (empty session)
```

---

## 6. SessionManagerForm – Modal UI Spec

### 6.1 Layout Tổng Thể

```
╔════════════════════════════════════════════════════════════════════╗  ← Backdrop bg-gray-900/80, z-100
║  ┌──────────────────────────────────────────────────────────────┐  ║
║  │  📚 QUẢN LÝ SESSION                                  [X]    │  ║  ← Header (gray-50)
║  │  Khóa học: [Course Title]                                    │  ║
║  ├──────────────────────────────────────────────────────────────┤  ║
║  │  [Nhập tên Session gốc...........] [+ Tạo Session]          │  ║  ← Body top: form add root
║  ├──────────────────────────────────────────────────────────────┤  ║
║  │  ┌──────────────────────────────────────────────────────┐    │  ║
║  │  │ 📖 Chương 1: Giới thiệu       (5 video)  [▲▼ ➕✏🗑] │   │  ║  ← scrollable list
║  │  │   📁 Bài 1.1                                         │    │  ║
║  │  │   📁 Bài 1.2                                         │    │  ║
║  │  │ 📖 Chương 2: ...                                     │    │  ║
║  │  └──────────────────────────────────────────────────────┘    │  ║
║  ├──────────────────────────────────────────────────────────────┤  ║
║  │                                              [Đóng]          │  ║  ← Footer
║  └──────────────────────────────────────────────────────────────┘  ║
╚════════════════════════════════════════════════════════════════════╝
```

### 6.2 Specs Chi Tiết

| Element | Class/Spec |
|---------|-----------|
| **Outer wrapper** | `fixed inset-0 z-[100] bg-gray-900/80 backdrop-blur-sm flex items-center justify-center p-4` |
| **Modal box** | `max-w-[95vw] h-[90vh] flex flex-col` |
| **Animation** | `animate-in zoom-in-95 duration-200` |
| **Header** | `bg-gray-50`, icon `<Layers>` indigo, title "QUẢN LÝ SESSION" uppercase tracking-tight |
| **Add form input** | Border-2 gray-200 → focus:border-indigo-500, autoFocus=true |
| **Add button** | `bg-indigo-600 hover:bg-indigo-700`, disabled khi `loading \|\| !newSessionTitle.trim()` |
| **List container** | `flex-grow overflow-y-auto bg-gray-50 p-6 custom-scrollbar` |
| **Empty state** | Icon `<BookOpen size=64>` + text "Chưa có Session nào." |
| **Footer button** | "Đóng" – `bg-gray-900 hover:bg-black` |

### 6.3 State Quản Lý (SessionManagerForm)

| State | Type | Mục đích |
|-------|------|---------|
| `sessions` | `Session[]` | Từ hook `useCourseSessions(courseId)` – realtime |
| `isLoadingSessions` | `boolean` | Hook loading state |
| `errorSessions` | `string \| null` | Hook error state |
| `newSessionTitle` | `string` | Input thêm root session |
| `loading` | `boolean` | Đang xử lý CRUD operation (cả modal) |
| `error` | `string \| null` | Lỗi từ operation cụ thể |
| `sessionTree` | `SessionNodeStructure[]` | Memo từ `buildSessionTree(sessions)` |

### 6.4 Props Interface

```typescript
interface SessionManagerFormProps {
    courseId: string;
    courseTitle: string;
    onClose: () => void;
    onSessionSelected: (sessionId: string, sessionTitle: string) => void;
    selectedSessionId: string | null;  // Highlight session nào đang được chọn từ form cha
}
```

---

## 7. SessionNode – Component Đệ Quy

### 7.1 Layout Một Node

```
┌─────────────────────────────────────────────────────────────────────┐
│  [▼]  📖  Chương 1: Giới thiệu  [5 video badge]   [▲▼] [➕] [✏] [🗑] │  ← Row chính
└─────────────────────────────────────────────────────────────────────┘
   │
   ├── [Add Child Form khi isAddingChild=true – dạng inline indented]
   │
   └── [Recursive children render khi isExpanded=true]
       └─── 📁 Bài 1.1   ...
       └─── 📁 Bài 1.2   ...
```

### 7.2 Visual Variations

| Trường hợp | Visual |
|-----------|--------|
| **Selected** | `bg-indigo-100 border-indigo-400 shadow-sm` + icon `<CheckCircle>` |
| **Default** | `bg-white hover:bg-gray-50 border-gray-100` |
| **Có videoCount** | Badge xanh: `[5 video]` (`bg-green-50 border-green-100`) |
| **Đang edit title** | Input `border-b-2 border-indigo-500`, autoFocus |
| **Indent** | `paddingLeft: ${level * 20}px` |

### 7.3 Action Buttons

```
┌──────────┬───────────┬─────────┬──────────┬─────────┐
│  ▲▼ Move │ ➕ Add Child│ ✏ Edit  │ 🗑 Delete │ Title   │
├──────────┼───────────┼─────────┼──────────┼─────────┤
│  Always  │ canAddChild│ Always  │ Always   │ Click → │
│  visible │ = true     │ visible │ visible  │ select  │
└──────────┴───────────┴─────────┴──────────┴─────────┘
        opacity-60 hover:opacity-100
```

### 7.4 State Component Local

| State | Type | Default | Mục đích |
|-------|------|--------|---------|
| `isExpanded` | `boolean` | `true` | Hiện/ẩn children |
| `isAddingChild` | `boolean` | `false` | Hiển thị inline form thêm con |
| `newChildTitle` | `string` | `''` | Title của child sắp tạo |
| `isEditing` | `boolean` | `false` | Đang rename |
| `editTitle` | `string` | `session.title` | Buffer khi rename |
| `showDeleteModal` | `boolean` | `false` | Hiển thị ConfirmDeleteModal |

### 7.5 Computed Values

```typescript
const isSelectable = session.videoCount > 0 || session.children.length === 0;
const canAddChild = session.videoCount === 0;
const IconComponent = level === 0 ? BookOpen : Folder;
const isSelected = session.id === selectedSessionId;
```

### 7.6 Props Interface (Đầy Đủ)

```typescript
interface SessionNodeProps {
    session: Session & { children: SessionNodeProps['session'][] };
    courseId: string;
    level: number;             // 0 = root, 1 = child
    loading: boolean;          // Disable buttons khi parent đang xử lý
    selectedSessionId: string | null;
    onSessionSelected: (sessionId: string, sessionTitle: string) => void;
    onDelete: (sessionId: string) => Promise<void>;
    onUpdate: (sessionId: string, newTitle: string) => Promise<void>;
    onAddChild: (parentId: string, title: string, orderIndex: number) => Promise<void>;
    onMove: (session: Session, direction: 'up' | 'down') => Promise<void>;
    isFirst: boolean;          // Disable nút ▲
    isLast: boolean;           // Disable nút ▼
}
```

---

## 8. Operation 1: Tạo Session Gốc (Root)

### 8.1 Trigger

Form ở body top của SessionManagerForm:
```
[Nhập tên Session gốc...] [+ Tạo Session]
```

### 8.2 Validation

| Check | Action nếu fail |
|-------|----------------|
| `newSessionTitle.trim() !== ''` | Submit button disabled |
| `loading === false` | Button disabled, spinner |

### 8.3 Logic

```typescript
const handleAddRootSession = async (e: FormEvent) => {
    e.preventDefault();
    if (!newSessionTitle.trim()) return;
    setLoading(true);
    setError(null);
    try {
        // orderIndex = số lượng root sessions hiện có
        const currentRootCount = sessions.filter(s => s.parentId === null).length;
        await addSession(courseId, newSessionTitle.trim(), currentRootCount, null);
        setNewSessionTitle('');
    } catch (err) {
        setError("Lỗi tạo Session gốc.");
    } finally {
        setLoading(false);
    }
};
```

### 8.4 Firestore Service: `addSession`

```typescript
export async function addSession(
    courseId: string,
    title: string,
    orderIndex: number,
    parentId: string | null = null
): Promise<void> {
    const sessionRef = doc(getSessionsCollectionRef(courseId));  // Auto ID
    const batch = writeBatch(getFirestoreDb());
    batch.set(sessionRef, {
        courseId, title, orderIndex,
        videoCount: 0,           // Khởi tạo = 0
        parentId,                // null cho root
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
    });
    await batch.commit();
}
```

### 8.5 Side Effects

- ❌ KHÔNG cập nhật `Course.videoCount` (vì chưa có video)
- ✅ Subscription `useCourseSessions` tự động fire callback → `sessions` state update → tree rebuild
- ✅ Input clear: `setNewSessionTitle('')`

---

## 9. Operation 2: Tạo Session Con (Child)

### 9.1 Trigger

Click nút ➕ (Plus) trên row của session cha → `isAddingChild = true` → render inline form indented bên dưới row.

### 9.2 UI Inline Form

```
┌──────────────────────────────────────────────────────────────┐
│  📖 Chương 1                                  ▲▼ ➕ ✏ 🗑    │
├──────────────────────────────────────────────────────────────┤
│     ┌──────────────────────────────────────────────────────┐ │
│     │ [Tên chương con mới...] [💾 Save] [✕ Cancel]        │ │  ← inline form
│     └──────────────────────────────────────────────────────┘ │
└──────────────────────────────────────────────────────────────┘
```

Style: `bg-indigo-50 rounded-lg`, `style={{ marginLeft: 'calc({paddingLeft} + 24px)' }}`

### 9.3 Điều Kiện Hiển Thị

```typescript
{canAddChild && (
    <button onClick={() => setIsAddingChild(!isAddingChild)} ...>
        <Plus size={18}/>
    </button>
)}
```

→ Nút ➕ chỉ render khi `canAddChild = (videoCount === 0)`. Session đã có video không thể thêm con.

### 9.4 Logic Submit

```typescript
const handleAddChildSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newChildTitle.trim() || loading) return;
    try {
        await onAddChild(
            session.id,                  // parentId
            newChildTitle,
            session.children.length      // orderIndex = số con hiện có
        );
        setNewChildTitle('');
        setIsAddingChild(false);
        setIsExpanded(true);             // Auto expand sau khi tạo
    } catch (error) {
        console.error("Lỗi thêm Session con:", error);
    }
};
```

### 9.5 Parent Handler (SessionManagerForm)

```typescript
const handleAddChildSession = useCallback(async (
    parentId: string,
    title: string,
    orderIndex: number
) => {
    setLoading(true);
    try {
        await addSession(courseId, title.trim(), orderIndex, parentId);
    } catch (err) {
        setError("Lỗi tạo Session con.");
    } finally {
        setLoading(false);
    }
}, [courseId]);
```

### 9.6 Side Effects

- ✅ Auto expand cha sau khi tạo (`setIsExpanded(true)`)
- ✅ Clear input và đóng inline form
- ✅ Subscription update tree → con mới hiển thị ở cuối list children

---

## 10. Operation 3: Đổi Tên Session (Update)

### 10.1 Trigger

Click icon ✏ (Edit) trên row → `isEditing = true` → input thay thế title display.

### 10.2 UI Inline Edit

```
┌──────────────────────────────────────────────────────────────┐
│  [▼] 📖 [Chương 1: Giới thiệu_____________] [💾 Save]       │
└──────────────────────────────────────────────────────────────┘
```

Input: `border-b-2 border-indigo-500 bg-transparent focus:outline-none`, `autoFocus`

### 10.3 Submit Triggers

| Sự kiện | Hành vi |
|---------|--------|
| `Enter` keypress | Gọi `handleUpdateSubmit()` |
| `Blur` (mất focus) | Gọi `handleUpdateSubmit()` |
| Click 💾 | Gọi `handleUpdateSubmit()` |

### 10.4 Validation Logic

```typescript
const handleUpdateSubmit = async () => {
    // Skip nếu: rỗng / không đổi / đang loading
    if (!editTitle.trim() || editTitle === session.title || loading) {
        setIsEditing(false);
        return;
    }
    try {
        await onUpdate(session.id, editTitle);
        setIsEditing(false);
    } catch (error) {
        console.error("Lỗi cập nhật tên Session:", error);
    }
};
```

### 10.5 Parent Handler (Side Effect Quan Trọng)

```typescript
const handleUpdateSession = useCallback(async (sessionId: string, newTitle: string) => {
    if (!newTitle.trim()) return;
    setLoading(true);
    try {
        await updateSession(courseId, sessionId, newTitle.trim());
        // [QUAN TRỌNG] Nếu đang là session selected → cập nhật label form cha
        if (sessionId === selectedSessionId) {
            onSessionSelected(sessionId, newTitle.trim());
        }
    } catch (err) {
        setError("Lỗi cập nhật Session.");
    } finally {
        setLoading(false);
    }
}, [courseId, selectedSessionId, onSessionSelected]);
```

### 10.6 Firestore Service

```typescript
export async function updateSession(
    courseId: string,
    sessionId: string,
    newTitle: string
): Promise<void> {
    const sRef = doc(getSessionsCollectionRef(courseId), sessionId);
    await updateDoc(sRef, {
        title: newTitle,
        updatedAt: serverTimestamp()
    });
}
```

> **Lưu ý:** Chỉ update field `title` và `updatedAt`. KHÔNG ảnh hưởng `videoCount`, `orderIndex`, `parentId`.

---

## 11. Operation 4: Di Chuyển Thứ Tự (Move Up/Down)

### 11.1 Trigger

Cụm 2 nút ▲▼ ở góc phải row, ngăn cách với các action khác bằng `border-r border-gray-200`.

```
[▲]   ← Move Up
[▼]   ← Move Down
```

### 11.2 Disabled States

| Nút | Disabled khi |
|-----|--------------|
| **▲ Up** | `isFirst === true` (đã ở vị trí đầu siblings) |
| **▼ Down** | `isLast === true` (đã ở vị trí cuối siblings) |
| **Cả hai** | `loading === true` |

Visual: `disabled:opacity-30 disabled:hover:text-gray-400`

### 11.3 `isFirst` / `isLast` Computation

Được tính ở component cha (SessionManagerForm và bên trong SessionNode khi render children):

```typescript
{sessionTree.map((session, index) => (
    <SessionNode
        ...
        isFirst={index === 0}
        isLast={index === sessionTree.length - 1}
    />
))}

// Trong children render:
{session.children.map((child, index) => (
    <SessionNode
        ...
        isFirst={index === 0}
        isLast={index === session.children.length - 1}
    />
))}
```

### 11.4 Logic `handleMoveSession`

```typescript
const handleMoveSession = useCallback(async (
    session: Session,
    direction: 'up' | 'down'
) => {
    setLoading(true);
    try {
        // 1. Lấy danh sách siblings (cùng parentId), sort theo orderIndex
        const siblings = sessions
            .filter(s => s.parentId === session.parentId)
            .sort((a, b) => a.orderIndex - b.orderIndex);
        
        const currentIndex = siblings.findIndex(s => s.id === session.id);
        if (currentIndex === -1) return;
        
        // 2. Xác định target index để swap
        const targetIndex = direction === 'up'
            ? currentIndex - 1
            : currentIndex + 1;
        
        // 3. Boundary check
        if (targetIndex >= 0 && targetIndex < siblings.length) {
            const targetSession = siblings[targetIndex];
            
            // 4. Swap orderIndex giữa 2 sessions
            await swapSessionOrder(courseId,
                { id: session.id, orderIndex: session.orderIndex },
                { id: targetSession.id, orderIndex: targetSession.orderIndex }
            );
        }
    } catch (err) {
        console.error(err);
        setError("Lỗi di chuyển vị trí.");
    } finally {
        setLoading(false);
    }
}, [courseId, sessions]);
```

### 11.5 Firestore Service `swapSessionOrder`

```typescript
export async function swapSessionOrder(
    courseId: string,
    session1: { id: string, orderIndex: number },
    session2: { id: string, orderIndex: number }
): Promise<void> {
    const db = getFirestoreDb();
    const batch = writeBatch(db);
    
    const s1Ref = doc(getSessionsCollectionRef(courseId), session1.id);
    const s2Ref = doc(getSessionsCollectionRef(courseId), session2.id);
    
    // Hoán đổi orderIndex
    batch.update(s1Ref, { orderIndex: session2.orderIndex, updatedAt: serverTimestamp() });
    batch.update(s2Ref, { orderIndex: session1.orderIndex, updatedAt: serverTimestamp() });
    
    await batch.commit();
}
```

### 11.6 Đặc Điểm Quan Trọng

| Đặc điểm | Mô tả |
|---------|------|
| **Atomic** | Dùng `writeBatch` → 2 update đồng thời, không có inconsistent state |
| **Phạm vi** | Chỉ swap giữa siblings cùng `parentId` |
| **Không re-index** | Nếu siblings có orderIndex `[0, 2, 5]`, sau swap 0↔2 → `[2, 0, 5]` (vẫn sort đúng) |
| **Không cross-level** | Không thể move một root xuống thành con của session khác |
| **Realtime** | Sau commit, subscription fire → tree rebuild → UI cập nhật ngay |

---

## 12. Operation 5: Xóa Session (Cascade Delete)

### 12.1 Trigger

Click 🗑 (Trash2) trên row → mở `ConfirmDeleteModal`.

### 12.2 Confirm Modal

```
╔══════════════════════════════════════════════════════════════════╗
║  ⚠️ Xác nhận xóa chương?                                          ║
║  ─────────────────────────────────────────────────────────────── ║
║  Bạn có chắc chắn muốn xóa chương "Chương 1"?                    ║
║  Mọi nội dung bên trong cũng sẽ bị xóa bỏ.                       ║
║                                                                   ║
║                                  [Hủy]      [Xác nhận xóa]       ║
╚══════════════════════════════════════════════════════════════════╝
```

```typescript
<ConfirmDeleteModal
    isOpen={showDeleteModal}
    onClose={() => setShowDeleteModal(false)}
    onConfirm={handleConfirmDelete}
    title="Xác nhận xóa chương?"
    description={`Bạn có chắc chắn muốn xóa chương "${session.title}"? Mọi nội dung bên trong cũng sẽ bị xóa bỏ.`}
    isProcessing={loading}
/>
```

### 12.3 Logic `handleDeleteSession` (SessionManagerForm)

```typescript
const handleDeleteSession = useCallback(async (sessionId: string) => {
    setLoading(true);
    try {
        await deleteSession(courseId, sessionId);
        // Reset selection nếu session đang selected bị xóa
        if (sessionId === selectedSessionId) {
            onSessionSelected('', '');
        }
    } catch (err) {
        setError("Lỗi xóa Session.");
    } finally {
        setLoading(false);
    }
}, [courseId, selectedSessionId, onSessionSelected]);
```

### 12.4 Firestore Service `deleteSession` – Cascade Logic

```typescript
export const deleteSession = async (courseId: string, sessionId: string): Promise<void> => {
    const db = getFirestoreDb();
    const storage = getFirebaseStorage();
    const batch = writeBatch(db);
    const storagePathsToDelete: string[] = [];
    
    // BƯỚC 1: Lấy toàn bộ sessions và videos của course (1 lần read)
    const allSessionsSnap = await getDocs(getSessionsCollectionRef(courseId));
    const allVideosSnap = await getDocs(getVideosCollectionRef(courseId));
    
    const allSessions = allSessionsSnap.docs.map(d => ({ id: d.id, ...d.data() } as Session));
    const allVideos = allVideosSnap.docs.map(d => ({ id: d.id, ...d.data() } as any));
    
    // BƯỚC 2: Đệ quy thu thập tất cả session IDs cần xóa (con cháu)
    const idsToDelete = new Set<string>();
    const collect = (id: string) => {
        idsToDelete.add(id);
        allSessions.filter(s => s.parentId === id).forEach(c => collect(c.id));
    };
    collect(sessionId);
    
    // BƯỚC 3: Batch delete tất cả session docs
    idsToDelete.forEach(id =>
        batch.delete(doc(getSessionsCollectionRef(courseId), id))
    );
    
    // BƯỚC 4: Batch delete tất cả video docs thuộc các sessions trên + thu thập storagePath
    let deletedVideoCount = 0;
    allVideos.forEach(v => {
        if (idsToDelete.has(v.sessionId)) {
            batch.delete(doc(getVideosCollectionRef(courseId), v.id));
            deletedVideoCount++;
            if (v.storagePath) storagePathsToDelete.push(v.storagePath);
        }
    });
    
    // BƯỚC 5: Cập nhật videoCount của Course (giảm)
    batch.update(getCourseDocRef(courseId), {
        videoCount: increment(-deletedVideoCount),
        updatedAt: serverTimestamp()
    });
    
    // BƯỚC 6: Commit batch (atomic)
    await batch.commit();
    
    // BƯỚC 7: Xóa files Storage (parallel, ignore errors)
    await Promise.all(
        storagePathsToDelete.map(p =>
            deleteObject(ref(storage, p)).catch(() => {})
        )
    );
};
```

### 12.5 Cascade Effects

| Bị xóa | Cách xóa |
|--------|---------|
| Session target | `batch.delete(sessionRef)` |
| Tất cả sub-sessions (đệ quy) | `batch.delete(sessionRef)` cho từng id trong `idsToDelete` |
| Tất cả videos trong các sessions trên | `batch.delete(videoRef)` |
| Files Firebase Storage | `deleteObject()` parallel sau commit |
| Course `videoCount` | `increment(-deletedVideoCount)` |

### 12.6 Lưu Ý & Risk

| Vấn đề | Mô tả |
|--------|------|
| **Read trước batch** | `getDocs` trên toàn collection sessions/videos – có chi phí với khóa học lớn |
| **Storage delete fail** | `.catch(() => {})` swallow lỗi → file rác có thể tồn lại trong Storage |
| **Custom lesson storagePath** | Là folder, `deleteObject()` sẽ fail → blockData files (audio/image) trong custom lesson không tự xóa |
| **Không hoàn tác** | KHÔNG có undo. Confirm modal là protect cuối cùng |
| **`updatedAt` của course** | Được cập nhật để re-trigger subscriptions |

---

## 13. Operation 6: Chọn Session (Select)

### 13.1 Trigger

Click vào row của session (vào title hoặc icon, không phải buttons).

### 13.2 Logic Selectable

```typescript
const isSelectable = session.videoCount > 0 || session.children.length === 0;

<div
    className={`flex items-center flex-grow overflow-hidden ${
        isSelectable ? 'cursor-pointer' : 'cursor-default'
    }`}
    onClick={() => isSelectable && onSessionSelected(session.id, session.title)}
>
```

### 13.3 Visual Feedback Khi Selected

| Element | Style |
|---------|-------|
| **Row** | `bg-indigo-100 border-indigo-400 shadow-sm` |
| **Title** | `font-bold text-indigo-700` (thay vì `text-gray-700 font-medium`) |
| **Icon trailing** | Hiện `<CheckCircle size=16 text-indigo-600>` cuối row |

### 13.4 Behavior Khi `!isSelectable`

- Cursor: `cursor-default` (không phải pointer)
- Click không trigger anything
- Áp dụng cho session có cả `videoCount === 0` AND `children.length > 0` (parent thuần túy)

### 13.5 Tích Hợp Với CreateVideoForm

Sau khi `onSessionSelected(id, title)` được gọi từ form cha:

```typescript
// Trong CreateVideoForm:
onSessionSelected={(id, title) => {
    setSelectedSessionId(id);
    setSelectedSessionTitle(title);
    setSessionManagerData(null);  // Đóng SessionManagerForm modal
}}
```

---

## 14. Realtime Subscription – useCourseSessions

### 14.1 Hook Signature

```typescript
export const useCourseSessions = (courseId: string | null): [
    Session[],
    boolean,
    string | null
] => {
    const [sessions, setSessions] = useState<Session[]>([]);
    const [loading, setLoading] = useState<boolean>(true);
    const [error, setError] = useState<string | null>(null);
    
    useEffect(() => {
        if (!courseId) {
            setSessions([]);
            setLoading(false);
            return;
        }
        
        setLoading(true);
        setError(null);
        
        const unsubscribe = subscribeToSessions(courseId, (fetchedSessions) => {
            setSessions(fetchedSessions);
            setLoading(false);
        });
        
        return () => unsubscribe();
    }, [courseId]);
    
    return [sessions, loading, error];
};
```

### 14.2 `subscribeToSessions` (Service)

```typescript
export const subscribeToSessions = (
    courseId: string,
    callback: (sessions: Session[]) => void
): (() => void) => {
    const q = query(
        getSessionsCollectionRef(courseId),
        orderBy('orderIndex', 'asc')
    );
    
    return onSnapshot(q, (snapshot) => {
        const sessions = snapshot.docs.map(d => ({
            id: d.id,
            ...d.data(),
            createdAt: d.data().createdAt?.toMillis() || Date.now(),
        } as Session));
        callback(sessions);
    });
};
```

### 14.3 Đặc Điểm Realtime

| Đặc điểm | Mô tả |
|---------|------|
| **Server-side sort** | Firestore query sort theo `orderIndex` ASC (đảm bảo flat list đã sort) |
| **Auto rebuild tree** | Mỗi callback fire → `sessions` state update → `useMemo` rebuild `sessionTree` |
| **Auto cleanup** | `useEffect` return unsubscribe khi unmount hoặc `courseId` đổi |
| **Multi-tab sync** | Nếu 2 admin cùng edit → Firestore realtime đồng bộ giữa các tab |
| **createdAt convert** | Firestore Timestamp → `toMillis()` (number) |

---

## 15. Edge Cases & Lỗi Thường Gặp

### 15.1 Bảng Edge Cases

| # | Tình huống | Hành vi hiện tại |
|---|-----------|------------------|
| 1 | Title chỉ có whitespace | `if (!title.trim()) return` → không lưu |
| 2 | Submit khi đang `loading` | Button disabled, click không có tác dụng |
| 3 | Move session duy nhất ở cấp | `isFirst=true && isLast=true` → cả 2 nút disabled |
| 4 | Delete session đang được selected | Auto reset selection → `onSessionSelected('', '')` |
| 5 | Rename session đang selected | Auto cập nhật label hiển thị form cha |
| 6 | Click vào parent có children | KHÔNG select, không có hành vi (isSelectable=false) |
| 7 | Add child khi đã có video | Nút ➕ không hiển thị (canAddChild=false) |
| 8 | Orphan session (parentId không tồn tại) | Treat như root, hiển thị ở level 0 |
| 9 | Network lỗi khi swap | Một bên có thể update thành công, một bên fail – nhưng do batch nên atomic, không lỗi này |
| 10 | Delete cascade với khóa học lớn (>1000 video) | `getDocs` toàn collection có thể chậm; Firestore batch giới hạn 500 ops → có thể fail |
| 11 | Storage delete file fail | `.catch(() => {})` swallow → file rác trong Storage |
| 12 | Custom lesson storagePath là folder | `deleteObject` fail → assets trong block không tự xóa |

### 15.2 Limitations Hiện Tại

| Hạn chế | Mô tả |
|---------|------|
| **Không drag-drop** | Move chỉ qua nút ▲▼, không drag |
| **Không bulk operations** | Không thể xóa/move nhiều session cùng lúc |
| **Không undo** | Mọi thao tác immediate, không có history |
| **Không preview** | Admin không xem được session ở user view ngay trong form |
| **Title không multilingual** | Chỉ có 1 string `title` (khác với `Course.title` đa ngôn ngữ) |
| **Không re-parent** | Không thể chuyển session từ parent A sang parent B |
| **Max 2 levels enforce ở UI only** | Nếu data có level 3+ → vẫn render được nhưng UI không hỗ trợ tạo |

---

## 16. Event Flow – Luồng Sự Kiện Đầy Đủ

### 16.1 Tạo Khóa Học Mới + Sessions

```
1. Admin tạo Course mới (CreateCourseForm)
   └── Course doc được tạo, sessions empty

2. Admin click "Quản lý Sessions" trên CourseCard
   └── SessionManagerForm mở
   └── useCourseSessions(courseId) start subscribe
         └── onSnapshot → sessions = []
         └── loading = false
         └── Empty state UI hiển thị

3. Admin nhập "Chương 1" → Click "+Tạo Session"
   ├── handleAddRootSession(e)
   ├── currentRootCount = 0
   ├── addSession(courseId, "Chương 1", 0, null)
   │     └── Firestore batch.set → commit
   │     └── onSnapshot fire → sessions = [{ ..., title: "Chương 1", orderIndex: 0 }]
   │     └── sessionTree rebuild
   │     └── UI render row mới
   └── newSessionTitle = ''  (input clear)

4. Admin click ➕ trên row "Chương 1"
   ├── isAddingChild = true → inline form hiển thị
   ├── Admin nhập "Bài 1.1" → submit
   ├── handleAddChildSubmit
   ├── onAddChild("ch1-id", "Bài 1.1", 0)
   ├── addSession(courseId, "Bài 1.1", 0, "ch1-id")
   │     └── Firestore commit
   │     └── onSnapshot fire → tree rebuild
   ├── isExpanded = true (auto expand)
   └── isAddingChild = false (close form)

5. Admin tạo "Bài 1.2", "Bài 1.3" tương tự...
   └── orderIndex = 1, 2 (auto từ children.length)

6. Admin nhận ra "Bài 1.3" cần lên trước "Bài 1.2"
   ├── Click ▲ trên "Bài 1.3"
   ├── handleMoveSession({ id: "b13", orderIndex: 2 }, 'up')
   ├── siblings = [b11(0), b12(1), b13(2)]
   ├── currentIndex = 2, targetIndex = 1, target = b12
   ├── swapSessionOrder(courseId, {b13: 2}, {b12: 1})
   │     └── batch update → b13.orderIndex=1, b12.orderIndex=2
   └── tree rebuild → b11, b13, b12

7. Admin click ✏ trên "Chương 1" → đổi thành "Phần 1: Mở đầu"
   ├── isEditing = true
   ├── Nhập text → blur
   ├── handleUpdateSubmit → onUpdate("ch1-id", "Phần 1: Mở đầu")
   ├── updateSession(courseId, "ch1-id", "Phần 1: Mở đầu")
   │     └── Firestore updateDoc title + updatedAt
   │     └── onSnapshot fire → tree rebuild
   └── Nếu "ch1-id" === selectedSessionId → onSessionSelected("ch1-id", "Phần 1: Mở đầu")

8. Admin tạo video trong "Bài 1.1" (qua CreateVideoForm)
   └── addVideo cập nhật b11.videoCount = 1

9. Admin quay lại SessionManagerForm
   ├── Row "Bài 1.1" hiển thị badge [1 video]
   ├── canAddChild = false → nút ➕ ẩn
   └── isSelectable = true (videoCount > 0)
```

### 16.2 Xóa Cascade Một Chương Lớn

```
1. Admin click 🗑 trên "Chương 1" (có 2 con: Bài 1.1, Bài 1.2)
   └── Bài 1.1 có 3 video, Bài 1.2 có 2 video

2. ConfirmDeleteModal hiển thị
   └── "Bạn có chắc chắn muốn xóa chương 'Chương 1'? Mọi nội dung bên trong cũng sẽ bị xóa bỏ."

3. Admin click "Xác nhận"
   ├── setShowDeleteModal(false)
   ├── handleConfirmDelete → onDelete("ch1-id")
   └── handleDeleteSession("ch1-id")
         └── deleteSession(courseId, "ch1-id")
               ├── getDocs(sessions) → all 3 sessions
               ├── getDocs(videos) → all 5 videos
               ├── collect("ch1-id"):
               │     idsToDelete = {"ch1-id", "b11-id", "b12-id"}
               ├── batch.delete × 3 sessions
               ├── batch.delete × 5 videos (sessionId in idsToDelete)
               │     storagePathsToDelete.push(× 5 paths)
               ├── batch.update(course, { videoCount: increment(-5) })
               ├── batch.commit() ← ATOMIC
               └── Promise.all(deleteObject × 5).catch(()=>{})

4. Subscription onSnapshot fire (sessions + course)
   ├── sessions = [] → tree rebuild → empty state
   └── Course.videoCount giảm 5

5. Nếu "ch1-id" === selectedSessionId
   └── onSessionSelected('', '') → form cha reset selection
```

### 16.3 Chọn Session Từ CreateVideoForm

```
1. Admin trong CreateVideoForm → click "Nhấn để chọn Session"
   └── sessionManagerData = { courseId, courseTitle }
   └── SessionManagerForm mở (chế độ Select)

2. Admin browse cây
   ├── Click parent có children → KHÔNG select (isSelectable=false)
   ├── Click leaf node → onSessionSelected("leaf-id", "Bài 1.1")
   └── CreateVideoForm:
         ├── setSelectedSessionId("leaf-id")
         ├── setSelectedSessionTitle("Bài 1.1")
         └── setSessionManagerData(null) ← đóng modal

3. CreateVideoForm hiển thị card "✅ Đã chọn: Bài 1.1" + link "Thay đổi"
4. Admin tiếp tục nhập content + Submit
```

---

*Tài liệu này được tổng hợp 100% từ source code:*
- *`src/components/Admin/SessionManagerForm.tsx`*
- *`src/components/Admin/SessionNode.tsx`*
- *`src/components/Admin/ConfirmDeleteModal.tsx`*
- *`src/services/firebase/sessions.ts`*
- *`src/hooks/useCourseSessions.ts`*
