import axios from 'axios';
import type {
  AppUser,
  AuthResponse,
  Course,
  CreateCourseDto,
  CreateLessonDto,
  CreateSessionDto,
  Enrollment,
  Lesson,
  LoginDto,
  Progress,
  ProgressSummary,
  RegisterDto,
  Session,
  UpdateCourseDto,
} from '@/types';

const api = axios.create({
  baseURL: 'http://localhost:3000',
  headers: { 'Content-Type': 'application/json' },
});

// Attach JWT on every request
api.interceptors.request.use((config) => {
  if (typeof window !== 'undefined') {
    const token = localStorage.getItem('auth_token');
    if (token) config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err.response?.status === 401 && typeof window !== 'undefined') {
      localStorage.removeItem('auth_token');
      localStorage.removeItem('auth_user');
      document.cookie = 'auth_token=; path=/; max-age=0';
      document.cookie = 'user_role=; path=/; max-age=0';
      if (!window.location.pathname.startsWith('/login')) {
        window.location.href = '/login';
      }
    }
    return Promise.reject(err);
  },
);

// === Auth ===
export const login = (dto: LoginDto) =>
  api.post<AuthResponse>('/auth/login', dto).then((r) => r.data);

export const register = (dto: RegisterDto) =>
  api.post<AuthResponse>('/auth/register', dto).then((r) => r.data);

export const me = () => api.get<AppUser>('/auth/me').then((r) => r.data);

// === Courses ===
export const getCourses = () => api.get<Course[]>('/courses').then((r) => r.data);
export const getCourse = (id: number) => api.get<Course>(`/courses/${id}`).then((r) => r.data);
export const createCourse = (dto: CreateCourseDto) =>
  api.post<Course>('/courses', dto).then((r) => r.data);
export const updateCourse = (id: number, dto: UpdateCourseDto) =>
  api.patch<Course>(`/courses/${id}`, dto).then((r) => r.data);
export const deleteCourse = (id: number) =>
  api.delete<{ success: boolean }>(`/courses/${id}`).then((r) => r.data);

// === Sessions ===
export const getSessions = (courseId: number) =>
  api.get<Session[]>(`/courses/${courseId}/sessions`).then((r) => r.data);
export const createSession = (courseId: number, dto: CreateSessionDto) =>
  api.post<Session>(`/courses/${courseId}/sessions`, dto).then((r) => r.data);
export const updateSession = (courseId: number, id: number, dto: Partial<CreateSessionDto>) =>
  api.patch<Session>(`/courses/${courseId}/sessions/${id}`, dto).then((r) => r.data);
export const deleteSession = (courseId: number, id: number) =>
  api.delete<{ success: boolean }>(`/courses/${courseId}/sessions/${id}`).then((r) => r.data);

// === Lessons ===
export const getLessons = (courseId: number) =>
  api.get<Lesson[]>(`/courses/${courseId}/lessons`).then((r) => r.data);
export const createLesson = (courseId: number, dto: CreateLessonDto) =>
  api.post<Lesson>(`/courses/${courseId}/lessons`, dto).then((r) => r.data);
export const updateLesson = (courseId: number, id: number, dto: Partial<CreateLessonDto>) =>
  api.patch<Lesson>(`/courses/${courseId}/lessons/${id}`, dto).then((r) => r.data);
export const deleteLesson = (courseId: number, id: number) =>
  api.delete<{ success: boolean }>(`/courses/${courseId}/lessons/${id}`).then((r) => r.data);

// === Users (admin) ===
export const getUsers = (search?: string) =>
  api.get<AppUser[]>('/users', { params: { search } }).then((r) => r.data);
export const createUser = (dto: { displayName: string; email: string; password: string }) =>
  api.post<AppUser>('/users', dto).then((r) => r.data);

// === Enrollments ===
export const getMyEnrollments = () =>
  api.get<Enrollment[]>('/enrollments/my').then((r) => r.data);
export const getUserEnrollments = (userId: number) =>
  api.get<Enrollment[]>(`/enrollments/user/${userId}`).then((r) => r.data);
export const enrollUser = (userId: number, courseId: number) =>
  api.post<Enrollment>('/enrollments', { userId, courseId }).then((r) => r.data);
export const unenrollUser = (userId: number, courseId: number) =>
  api.delete<{ success: boolean }>(`/enrollments/${userId}/${courseId}`).then((r) => r.data);

// === Progress ===
export const getMyProgress = (courseId: number) =>
  api.get<Progress[]>(`/progress/my/${courseId}`).then((r) => r.data);
export const toggleProgress = (lessonId: number, courseId: number, completed: boolean) =>
  api.post<Progress>('/progress/toggle', { lessonId, courseId, completed }).then((r) => r.data);
export const getProgressSummary = (courseId: number) =>
  api.get<ProgressSummary>(`/progress/course/${courseId}/summary`).then((r) => r.data);

// === Files ===
export const uploadCourseImage = (file: File): Promise<{ url: string; filename: string }> => {
  const fd = new FormData();
  fd.append('file', file);
  return api
    .post('/files/upload/course-image', fd, { headers: { 'Content-Type': 'multipart/form-data' } })
    .then((r) => r.data);
};
export const uploadLessonVideo = (
  file: File,
): Promise<{ url: string; storagePath: string; filename: string }> => {
  const fd = new FormData();
  fd.append('file', file);
  return api
    .post('/files/upload/lesson-video', fd, { headers: { 'Content-Type': 'multipart/form-data' } })
    .then((r) => r.data);
};
export const uploadLessonAudio = (file: File): Promise<{ url: string; filename: string }> => {
  const fd = new FormData();
  fd.append('file', file);
  return api
    .post('/files/upload/lesson-audio', fd, { headers: { 'Content-Type': 'multipart/form-data' } })
    .then((r) => r.data);
};
export const uploadLessonImage = (file: File): Promise<{ url: string; filename: string }> => {
  const fd = new FormData();
  fd.append('file', file);
  return api
    .post('/files/upload/lesson-image', fd, { headers: { 'Content-Type': 'multipart/form-data' } })
    .then((r) => r.data);
};

export default api;
