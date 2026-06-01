import type { Locales } from './i18n-types';

/** Language names in their own language (endonyms), not translated by UI locale. */
export const localeEndonyms: Record<Locales, string> = {
  en: 'English',
  ru: 'Русский'
};

export function getLocaleEndonym(locale: Locales): string {
  return localeEndonyms[locale];
}
