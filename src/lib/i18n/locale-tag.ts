import type { Locales } from './i18n-types';

/** BCP 47 tags for Intl (dates, numbers). */
export const localeToIntlTag: Record<Locales, string> = {
  en: 'en-US',
  ru: 'ru-RU'
};

export function toIntlLocaleTag(locale: Locales): string {
  return localeToIntlTag[locale];
}
