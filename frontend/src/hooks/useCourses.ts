'use client';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import * as api from '@/lib/api';
import type { CreateCourseDto, UpdateCourseDto } from '@/types';

export const courseKeys = {
  all: ['courses'] as const,
  detail: (id: number) => ['courses', id] as const,
};

export function useCourses() {
  return useQuery({
    queryKey: courseKeys.all,
    queryFn: api.getCourses,
  });
}

export function useCourse(id: number | null) {
  return useQuery({
    queryKey: id ? courseKeys.detail(id) : ['courses', 'null'],
    queryFn: () => api.getCourse(id as number),
    enabled: !!id,
  });
}

export function useCreateCourse() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (dto: CreateCourseDto) => api.createCourse(dto),
    onSuccess: () => qc.invalidateQueries({ queryKey: courseKeys.all }),
  });
}

export function useUpdateCourse() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, dto }: { id: number; dto: UpdateCourseDto }) => api.updateCourse(id, dto),
    onSuccess: (_, { id }) => {
      qc.invalidateQueries({ queryKey: courseKeys.all });
      qc.invalidateQueries({ queryKey: courseKeys.detail(id) });
    },
  });
}

export function useDeleteCourse() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => api.deleteCourse(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: courseKeys.all }),
  });
}
