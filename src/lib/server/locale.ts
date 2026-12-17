import type { RequestEvent } from '@sveltejs/kit';
import { initAcceptLanguageHeaderDetector } from 'typesafe-i18n/detectors';
import type { Locales } from '#lib/i18n/i18n-types.ts';
import { baseLocale, detectLocale, isLocale } from '#lib/i18n/i18n-util.ts';

export const LOCALE_COOKIE = 'locale';

export function resolveLocale(event: RequestEvent): Locales {
  const fromCookie = event.cookies.get(LOCALE_COOKIE);
  if (fromCookie && isLocale(fromCookie)) {
    return fromCookie;
  }

  return detectLocale(initAcceptLanguageHeaderDetector(event.request));
}

export { baseLocale };
