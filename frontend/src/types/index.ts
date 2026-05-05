// === Auth ===
export interface LoginDto { email: string; password: string; }
export interface RegisterDto { displayName: string; email: string; password: string; }
export type UserRole = 'admin' | 'student';
export interface AppUser {
  id: number;
  displayName: string;
  email: string;
  role: UserRole;
  createdAt: string;
}
export interface AuthResponse { accessToken: string; user: AppUser; }

// === Course ===
export interface Course {
  id: number;
  titleVi: string;
  titleJa?: string;
  descriptionVi?: string;
  descriptionJa?: string;
  imageUrl?: string;
  videoCount: number;
  adminId: number;
  createdAt: string;
  updatedAt: string;
  sessions?: Session[];
  lessons?: Lesson[];
}
export interface CreateCourseDto {
  titleVi: string;
  titleJa?: string;
  descriptionVi?: string;
  descriptionJa?: string;
  imageUrl?: string;
}
export type UpdateCourseDto = Partial<CreateCourseDto>;

// === Session ===
export interface Session {
  id: number;
  courseId: number;
  title: string;
  orderIndex: number;
  videoCount: number;
  parentId?: number | null;
  createdAt: string;
}
export interface CreateSessionDto {
  title: string;
  orderIndex: number;
  parentId?: number;
}

// === Lesson ===
export type LessonType = 'video' | 'quiz' | 'text' | 'custom' | 'audio';
export interface Lesson {
  id: number;
  courseId: number;
  sessionId: number;
  title: string;
  type: LessonType;
  videoUrl?: string;
  storagePath?: string;
  content?: string;
  quizData?: string;
  audioUrl?: string;
  blockData?: LessonBlock[];
  orderIndex: number;
  adminId: number;
  createdAt: string;
}
export interface CreateLessonDto {
  sessionId: number;
  title: string;
  type: LessonType;
  videoUrl?: string;
  storagePath?: string;
  content?: string;
  quizData?: string;
  audioUrl?: string;
  blockData?: LessonBlock[];
  orderIndex?: number;
}

// === Enrollment ===
export type EnrollmentStatus = 'active' | 'completed' | 'pending';
export interface Enrollment {
  id: number;
  userId: number;
  courseId: number;
  status: EnrollmentStatus;
  enrolledAt: string;
}

// === Progress ===
export interface Progress {
  id: number;
  userId: number;
  lessonId: number;
  courseId: number;
  completed: boolean;
  updatedAt: string;
}
export interface ProgressSummary {
  completedCount: number;
  total: number;
  percent: number;
}

// === LessonBlocks ===
export interface LessonBlock {
  id: string;
  description?: string;
  audios?: BlockAudio[];
  videos?: BlockVideo[];
  images?: BlockImage[];
  quizzes?: BlockQuiz[];
  vocabularyGroups?: BlockVocabularyGroup[];
  grammars?: BlockGrammar[];
  grammarTitle?: string;
  // Legacy (pre-vocabularyGroups) ? auto-migrated on load
  vocabularies?: BlockVocabulary[];
  vocabularyListTitle?: string;
}
export interface BlockQuiz {
  id: string;
  question: string;
  answers: string[];
  correctIndex: number;
  explanation?: string;
}
export interface BlockAudio { id: string; url: string; name: string; }
export interface BlockVideo { id: string; url: string; name: string; }
export interface BlockImage { id: string; url: string; caption?: string; isSpoiler?: boolean; }
export interface BlockVocabularyGroup { id: string; title?: string; vocabularies: BlockVocabulary[]; }
export interface BlockVocabulary {
  id: string;
  word: string;
  ipa: string;
  meaningVi: string;
  meaningJa: string;
  note?: string;
}
export interface BlockGrammar {
  id: string;
  usage: string;
  explanationVi: string;
  explanationJa: string;
  example: string;
}

// === Quiz data structure (for type='quiz') ===
export interface QuizData {
  questions: BlockQuiz[];
}
