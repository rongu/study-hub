'use client';
import { useEffect, useState } from 'react';
import { getStoredUser } from '@/lib/auth';
import type { AppUser } from '@/types';

export function useCurrentUser() {
  const [user, setUser] = useState<AppUser | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setUser(getStoredUser());
    setLoading(false);
  }, []);

  return { user, loading };
}
