'use client';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import * as api from '@/lib/api';

export function useUsers(search?: string) {
  return useQuery({
    queryKey: ['users', search ?? ''],
    queryFn: () => api.getUsers(search),
  });
}

export function useCreateUser() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (dto: { displayName: string; email: string; password: string }) =>
      api.createUser(dto),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['users'] }),
  });
}
