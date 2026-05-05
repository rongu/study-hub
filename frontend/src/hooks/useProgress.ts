'use client';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import * as api from '@/lib/api';

export function useMyProgress(courseId: number | null) {
  return useQuery({
    queryKey: courseId ? ['progress', 'my', courseId] : ['progress', 'my', 'null'],
    queryFn: () => api.getMyProgress(courseId as number),
    enabled: !!courseId,
  });
}

export function useProgressSummary(courseId: number | null) {
  return useQuery({
    queryKey: courseId ? ['progress', 'summary', courseId] : ['progress', 'summary', 'null'],
    queryFn: () => api.getProgressSummary(courseId as number),
    enabled: !!courseId,
  });
}

export function useToggleProgress(courseId: number) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ lessonId, completed }: { lessonId: number; completed: boolean }) =>
      api.toggleProgress(lessonId, courseId, completed),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['progress', 'my', courseId] });
      qc.invalidateQueries({ queryKey: ['progress', 'summary', courseId] });
    },
  });
}
