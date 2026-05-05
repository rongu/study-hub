'use client';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import * as api from '@/lib/api';

export function useMyEnrollments(enabled = true) {
  return useQuery({
    queryKey: ['enrollments', 'my'],
    queryFn: api.getMyEnrollments,
    enabled,
  });
}

export function useUserEnrollments(userId: number | null) {
  return useQuery({
    queryKey: userId ? ['enrollments', 'user', userId] : ['enrollments', 'user', 'null'],
    queryFn: () => api.getUserEnrollments(userId as number),
    enabled: !!userId,
  });
}

export function useEnrollUser() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ userId, courseId }: { userId: number; courseId: number }) =>
      api.enrollUser(userId, courseId),
    onSuccess: (_, { userId }) => {
      qc.invalidateQueries({ queryKey: ['enrollments', 'user', userId] });
      qc.invalidateQueries({ queryKey: ['enrollments', 'my'] });
    },
  });
}

export function useUnenrollUser() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ userId, courseId }: { userId: number; courseId: number }) =>
      api.unenrollUser(userId, courseId),
    onSuccess: (_, { userId }) => {
      qc.invalidateQueries({ queryKey: ['enrollments', 'user', userId] });
      qc.invalidateQueries({ queryKey: ['enrollments', 'my'] });
    },
  });
}
