import type { LayoutLoad } from './$types';
import { loadLocaleAsync } from '#lib/i18n/i18n-util.async.ts';
import { setLocale } from '#lib/i18n/index.ts';
import { setFormatLocale } from '#lib/utils/format.ts';
import { getSeoForPath, getFullTitle } from '#lib/seo.ts';

export const load: LayoutLoad = async ({ url, data }) => {
  const locale = data.locale;
  await loadLocaleAsync(locale);
  setLocale(locale);
  setFormatLocale(locale);

  const { title, description } = getSeoForPath(url.pathname);
  return {
    locale,
    seo: {
      title: getFullTitle(title),
      description
    }
  };
};
