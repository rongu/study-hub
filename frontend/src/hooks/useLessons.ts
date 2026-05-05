'use client';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import * as api from '@/lib/api';
import type { CreateLessonDto } from '@/types';

export const lessonKeys = {
  byCourse: (courseId: number) => ['lessons', courseId] as const,
};

export function useLessons(courseId: number | null) {
  return useQuery({
    queryKey: courseId ? lessonKeys.byCourse(courseId) : ['lessons', 'null'],
    queryFn: () => api.getLessons(courseId as number),
    enabled: !!courseId,
  });
}

export function useCreateLesson(courseId: number) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (dto: CreateLessonDto) => api.createLesson(courseId, dto),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: lessonKeys.byCourse(courseId) });
      qc.invalidateQueries({ queryKey: ['courses'] });
    },
  });
}

export function useUpdateLesson(courseId: number) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, dto }: { id: number; dto: Partial<CreateLessonDto> }) =>
      api.updateLesson(courseId, id, dto),
    onSuccess: () => qc.invalidateQueries({ queryKey: lessonKeys.byCourse(courseId) }),
  });
}

export function useDeleteLesson(courseId: number) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => api.deleteLesson(courseId, id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: lessonKeys.byCourse(courseId) });
      qc.invalidateQueries({ queryKey: ['courses'] });
    },
  });
}
