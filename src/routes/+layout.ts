import type { LayoutLoad } from './$types';
import { loadLocaleAsync } from '$lib/i18n/i18n-util.async';
import { getSeoForPath, getFullTitle } from '$lib/seo';

export const load: LayoutLoad = async ({ url, data }) => {
  const locale = data.locale;
  await loadLocaleAsync(locale);

  const { title, description } = getSeoForPath(url.pathname);
  return {
    locale,
    seo: {
      title: getFullTitle(title),
      description
    }
  };
};
