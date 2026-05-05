import i18n from '@/lib/i18n';

/**
 * MultilingualField shape (per BasicDesign/require-language.md):
 *   - string (legacy data)  OR
 *   - { vi: string; ja?: string; en?: string }
 *
 * Resolves to the current i18n.language with fallback chain:
 *   ja  -> field.ja  || field.vi
 *   en  -> field.en  || field.vi
 *   vi  -> field.vi
 */
export interface LocalizedText {
  vi: string;
  ja?: string;
  en?: string;
}
export type MultilingualField = string | LocalizedText | undefined | null;

/**
 * tr_h (translate-helper) ? resolve a MultilingualField to a string for the
 * given language code. Defaults to current i18n.language.
 */
export function tr_h(content: MultilingualField, langCode?: string): string {
  if (content == null) return '';
  if (typeof content === 'string') return content;

  const lang = langCode ?? i18n.language ?? 'vi';

  if (lang === 'ja' && content.ja) return content.ja;
  if (lang === 'en' && content.en) return content.en;
  return content.vi ?? '';
}

/**
 * Adapter for the existing flat fields on the Course entity
 * (titleVi/titleJa, descriptionVi/descriptionJa). Picks the variant matching
 * the current language, falling back to the Vietnamese (canonical) value.
 */
export function trCoursePair(vi: string | undefined, ja?: string | null, langCode?: string): string {
  const lang = langCode ?? i18n.language ?? 'vi';
  if (lang === 'ja' && ja && ja.trim().length > 0) return ja;
  return vi ?? '';
}
