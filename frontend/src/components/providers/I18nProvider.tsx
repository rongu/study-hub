'use client';
import { useEffect } from 'react';
import { I18nextProvider } from 'react-i18next';
import i18n from '@/lib/i18n';

/**
 * Wraps children with the i18next provider.
 * Language starts as 'vi' on both server and client (no SSR/client mismatch).
 * After mount, reads localStorage and applies the user's saved language choice.
 */
export default function I18nProvider({ children }: { children: React.ReactNode }) {
  useEffect(() => {
    // Apply saved language preference AFTER mount (client-only, no SSR mismatch)
    try {
      const saved = localStorage.getItem('videohub_lang');
      if (saved && ['vi', 'ja', 'en'].includes(saved) && saved !== i18n.language) {
        i18n.changeLanguage(saved);
      }
    } catch {
      // localStorage might be blocked in some browser contexts
    }
  }, []);

  return <I18nextProvider i18n={i18n}>{children}</I18nextProvider>;
}
