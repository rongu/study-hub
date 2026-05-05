'use client';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import * as api from '@/lib/api';
import type { CreateSessionDto } from '@/types';

export const sessionKeys = {
  byCourse: (courseId: number) => ['sessions', courseId] as const,
};

export function useSessions(courseId: number | null) {
  return useQuery({
    queryKey: courseId ? sessionKeys.byCourse(courseId) : ['sessions', 'null'],
    queryFn: () => api.getSessions(courseId as number),
    enabled: !!courseId,
  });
}

export function useCreateSession(courseId: number) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (dto: CreateSessionDto) => api.createSession(courseId, dto),
    onSuccess: () => qc.invalidateQueries({ queryKey: sessionKeys.byCourse(courseId) }),
  });
}

export function useUpdateSession(courseId: number) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, dto }: { id: number; dto: Partial<CreateSessionDto> }) =>
      api.updateSession(courseId, id, dto),
    onSuccess: () => qc.invalidateQueries({ queryKey: sessionKeys.byCourse(courseId) }),
  });
}

export function useSwapSessionOrder(courseId: number) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (pair: { a: { id: number; orderIndex: number }; b: { id: number; orderIndex: number } }) => {
      // Two-step swap; race condition acceptable for hackathon scope (BR-S03).
      await api.updateSession(courseId, pair.a.id, { orderIndex: pair.b.orderIndex });
      await api.updateSession(courseId, pair.b.id, { orderIndex: pair.a.orderIndex });
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: sessionKeys.byCourse(courseId) }),
  });
}

export function useDeleteSession(courseId: number) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => api.deleteSession(courseId, id),
    onSuccess: () => qc.invalidateQueries({ queryKey: sessionKeys.byCourse(courseId) }),
  });
}
