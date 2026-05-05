'use client';
import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import { vi } from '@/locales/vi';
import { ja } from '@/locales/ja';
import { en } from '@/locales/en';

// NOTE: Do NOT use LanguageDetector here.
// LanguageDetector reads localStorage which is unavailable on the server,
// causing SSR/client language mismatch -> React hydration error.
// Language switching is handled client-side in I18nProvider after mount.
if (!i18n.isInitialized) {
  i18n
    .use(initReactI18next)
    .init({
      resources: {
        vi: { translation: vi },
        ja: { translation: ja },
        en: { translation: en },
      },
      lng: 'vi', // Fixed initial language - both SSR and client start with 'vi'
      fallbackLng: 'vi',
      supportedLngs: ['vi', 'ja', 'en'],
      interpolation: { escapeValue: false },
      react: { useSuspense: false },
    });
}

export default i18n;
